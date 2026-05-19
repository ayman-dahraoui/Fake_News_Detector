import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Image as ImageIcon, X, Loader2, AlertCircle } from 'lucide-react'
import { extractOCR } from '../lib/api'
import { cn } from '../lib/utils'

interface OCRUploadProps {
  onTextExtracted: (text: string) => void
}

export default function OCRUpload({ onTextExtracted }: OCRUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const ACCEPTED = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']
  const MAX_SIZE = 10 * 1024 * 1024

  const processFile = useCallback(async (file: File) => {
    setError(null)

    if (!ACCEPTED.includes(file.type)) {
      setError('Format non supporté. Utilisez PNG, JPEG ou WEBP')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('Fichier trop volumineux (max 10 Mo)')
      return
    }

    // Preview
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)

    // OCR
    setLoading(true)
    try {
      const { extracted_text } = await extractOCR(file)
      onTextExtracted(extracted_text)
    } catch (err: any) {
      setError(err?.response?.data?.detail ?? 'Erreur lors de l\'extraction OCR')
    } finally {
      setLoading(false)
    }
  }, [onTextExtracted])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [processFile])

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  const clear = () => {
    setPreview(null)
    setError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="wait">
        {!preview ? (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={cn(
              'relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200',
              isDragging
                ? 'border-brand-500 bg-brand-500/10'
                : 'border-white/15 hover:border-brand-500/50 hover:bg-white/5'
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={onFileChange}
            />
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center">
                <Upload size={18} className="text-brand-400" />
              </div>
              <div>
                <p className="text-sm text-white/60">
                  Glissez une image ou <span className="text-brand-400 font-medium">parcourez</span>
                </p>
                <p className="text-xs text-white/30 mt-0.5">PNG, JPEG, WEBP — max 10 Mo</p>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative rounded-xl overflow-hidden border border-white/10"
          >
            <img src={preview} alt="Preview" className="w-full max-h-40 object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="flex items-center gap-2 text-white text-sm">
                  <Loader2 size={16} className="animate-spin text-brand-400" />
                  Extraction OCR…
                </div>
              </div>
            )}

            <button
              onClick={clear}
              className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 flex items-center justify-center text-white/70 hover:text-white hover:bg-black/80 transition-all"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 text-xs text-cyber-red bg-cyber-red/10 border border-cyber-red/20 rounded-lg px-3 py-2"
        >
          <AlertCircle size={13} />
          {error}
        </motion.div>
      )}
    </div>
  )
}

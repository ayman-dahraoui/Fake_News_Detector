import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, ChevronDown, Copy, Check } from 'lucide-react'

interface RapportSectionProps {
  rapport: string
}

export default function RapportSection({ rapport }: RapportSectionProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(rapport)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <FileText size={16} className="text-brand-400" />
          <span className="text-sm font-semibold text-white/70 uppercase tracking-wider font-mono">
            Rapport complet IA
          </span>
        </div>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={16} className="text-white/40" />
        </motion.div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="px-5 pb-5">
              <div className="relative">
                <pre className="text-xs text-white/60 font-mono leading-relaxed whitespace-pre-wrap bg-black/30 rounded-xl p-4 border border-white/5 max-h-80 overflow-y-auto">
                  {rapport}
                </pre>
                <button
                  onClick={handleCopy}
                  className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/50 hover:text-white transition-all"
                  title="Copier le rapport"
                >
                  {copied ? <Check size={13} className="text-cyber-green" /> : <Copy size={13} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

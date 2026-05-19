import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap, Loader2, AlertCircle, RefreshCw, Lightbulb,
  ChevronDown, ChevronUp, Image as ImageIcon, Clock,
} from 'lucide-react'
import { analyzeClam } from '../lib/api'
import { saveToHistory } from '../lib/history'
import { formatDuration } from '../lib/utils'
import type { AnalyseResult, PipelineStep } from '../types'
import PipelineProgress from '../components/PipelineProgress'
import VerdictCard from '../components/VerdictCard'
import SourcesList from '../components/SourcesList'
import RapportSection from '../components/RapportSection'
import OCRUpload from '../components/OCRUpload'

const EXAMPLE_CLAIMS = [
  'La terre est plate et les scientifiques nous cachent la vérité',
  'Le vaccin COVID-19 contient des micropuces de surveillance',
  'Les abeilles sont en voie d\'extinction à cause des pesticides',
]

const PIPELINE_STEP_NAMES = ['Recherche', 'NLP', 'Vérification', 'Score', 'Verdict']

export default function AnalyzePage() {
  const [claim, setClaim]           = useState('')
  const [loading, setLoading]       = useState(false)
  const [result, setResult]         = useState<AnalyseResult | null>(null)
  const [error, setError]           = useState<string | null>(null)
  const [activeStep, setActiveStep] = useState(-1)
  const [showOCR, setShowOCR]       = useState(false)
  const [validationMsg, setValidationMsg] = useState<string | null>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const charCount = claim.length
  const MAX_CHARS = 1000

  // Simulate step progression while loading
  useEffect(() => {
    if (loading) {
      setActiveStep(0)
      let step = 0
      intervalRef.current = setInterval(() => {
        step = Math.min(step + 1, PIPELINE_STEP_NAMES.length - 1)
        setActiveStep(step)
      }, 3500)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
      setActiveStep(-1)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [loading])

  const validate = (): boolean => {
    if (!claim.trim()) {
      setValidationMsg('Veuillez saisir une affirmation à vérifier')
      return false
    }
    if (claim.trim().length < 10) {
      setValidationMsg('L\'affirmation doit contenir au moins 10 caractères')
      return false
    }
    setValidationMsg(null)
    return true
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!validate()) return

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await analyzeClam(claim)
      setResult(data)
      saveToHistory(data)
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 200)
    } catch (err: any) {
      if (err?.code === 'ECONNABORTED' || err?.code === 'ERR_NETWORK' || err?.message?.includes('Network Error')) {
        setError('Backend inaccessible. Lancez le serveur FastAPI : python -m uvicorn api.main:app --port 8000 --reload')
      } else if (err?.response?.status === 500) {
        setError(`Erreur serveur : ${err?.response?.data?.detail ?? 'Erreur interne. Vérifiez les logs du backend.'}`)
      } else if (err?.response?.status === 422) {
        setError(err?.response?.data?.detail ?? 'Requête invalide.')
      } else {
        setError(err?.response?.data?.detail ?? err?.message ?? 'Erreur lors de l\'analyse. Veuillez réessayer.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = () => {
    setError(null)
    handleSubmit()
  }

  const loadingSteps: PipelineStep[] = PIPELINE_STEP_NAMES.map((name, i) => ({
    name,
    status: i < activeStep ? 'completed' : i === activeStep ? 'active' : 'pending',
    duration_ms: 0,
  }))

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-mono mb-5">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
            Powered by LangGraph + GPT-4o-mini
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-3">
            <span className="gradient-text">Détecteur de</span>
            <br />
            <span className="text-white">Fake News IA</span>
          </h1>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            Vérifiez n'importe quelle affirmation en quelques secondes grâce à notre pipeline IA multi-agents.
          </p>
        </motion.div>

        {/* Input form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="glass-card p-6 mb-6"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Textarea */}
            <div className="relative">
              <textarea
                value={claim}
                onChange={(e) => {
                  setClaim(e.target.value.slice(0, MAX_CHARS))
                  setValidationMsg(null)
                }}
                placeholder="Entrez une affirmation à vérifier… ex: La terre est plate"
                rows={3}
                disabled={loading}
                className="input-cyber pr-16"
                aria-label="Affirmation à vérifier"
              />
              <div className={`absolute bottom-3 right-3 text-xs font-mono ${charCount > MAX_CHARS * 0.9 ? 'text-cyber-orange' : 'text-white/25'}`}>
                {charCount}/{MAX_CHARS}
              </div>
            </div>

            {/* Validation message */}
            <AnimatePresence>
              {validationMsg && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 text-xs text-cyber-orange"
                >
                  <AlertCircle size={13} />
                  {validationMsg}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Actions row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center justify-center gap-2 flex-1 sm:flex-none sm:px-8"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Analyse en cours…
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    Analyser
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowOCR(!showOCR)}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 text-sm font-medium transition-all"
              >
                <ImageIcon size={15} />
                OCR Image
                {showOCR ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>
          </form>

          {/* OCR section */}
          <AnimatePresence>
            {showOCR && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-4 overflow-hidden"
              >
                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs text-white/40 mb-3">
                    Uploadez une capture d'écran — le texte sera extrait automatiquement
                  </p>
                  <OCRUpload onTextExtracted={(text) => { setClaim(text); setShowOCR(false) }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Example claims */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb size={13} className="text-cyber-orange" />
            <span className="text-xs text-white/40 font-mono">Exemples à tester</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_CLAIMS.map((ex, i) => (
              <button
                key={i}
                onClick={() => { setClaim(ex); setValidationMsg(null) }}
                disabled={loading}
                className="text-xs px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:bg-white/10 hover:border-brand-500/30 transition-all duration-200 text-left"
              >
                {ex.length > 55 ? ex.slice(0, 55) + '…' : ex}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Loading pipeline */}
        <AnimatePresence>
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6"
            >
              <PipelineProgress steps={loadingSteps} isLoading={true} activeStep={activeStep} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 p-4 rounded-xl bg-cyber-red/10 border border-cyber-red/30 flex items-start gap-3"
            >
              <AlertCircle size={18} className="text-cyber-red shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-cyber-red font-medium">Erreur d'analyse</p>
                <p className="text-xs text-white/60 mt-1">{error}</p>
              </div>
              <button
                onClick={handleRetry}
                className="flex items-center gap-1.5 text-xs text-white/60 hover:text-white px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-all shrink-0"
              >
                <RefreshCw size={12} />
                Réessayer
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              ref={resultsRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-5"
            >
              {/* Duration badge */}
              <div className="flex items-center gap-2 text-xs text-white/30 font-mono">
                <Clock size={12} />
                Analyse complétée en {formatDuration(result.duration_ms)}
              </div>

              {/* Verdict */}
              <VerdictCard result={result} />

              {/* Pipeline steps (completed) */}
              <PipelineProgress steps={result.pipeline_steps} isLoading={false} />

              {/* Sources */}
              <SourcesList sources={result.sources} />

              {/* Rapport */}
              {result.rapport && <RapportSection rapport={result.rapport} />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

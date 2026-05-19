import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, Loader2, Search, Brain, ShieldCheck, BarChart2, Gavel } from 'lucide-react'
import { cn, formatDuration } from '../lib/utils'
import type { PipelineStep } from '../types'

const STEP_ICONS = [Search, Brain, ShieldCheck, BarChart2, Gavel]
const STEP_DESCRIPTIONS = [
  'Recherche web via Tavily',
  'Analyse NLP des sources',
  'Vérification croisée',
  'Calcul du score',
  'Génération du verdict',
]

interface PipelineProgressProps {
  steps: PipelineStep[]
  isLoading: boolean
  activeStep?: number
}

export default function PipelineProgress({ steps, isLoading, activeStep = -1 }: PipelineProgressProps) {
  const displaySteps = steps.length > 0
    ? steps
    : ['Recherche', 'NLP', 'Vérification', 'Score', 'Verdict'].map((name, i) => ({
        name,
        status: isLoading && i === activeStep ? 'active' as const
               : isLoading && i < activeStep  ? 'completed' as const
               : 'pending' as const,
        duration_ms: 0,
      }))

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider font-mono">
          Pipeline IA
        </h3>
      </div>

      <div className="relative">
        {/* Connector line */}
        <div className="absolute left-5 top-5 bottom-5 w-px bg-white/10" />

        <div className="space-y-3">
          {displaySteps.map((step, i) => {
            const Icon = STEP_ICONS[i] ?? ShieldCheck
            const isActive    = step.status === 'active' || (isLoading && i === activeStep)
            const isCompleted = step.status === 'completed'
            const isFailed    = step.status === 'failed'
            const isPending   = !isActive && !isCompleted && !isFailed

            return (
              <motion.div
                key={step.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="relative flex items-center gap-4"
              >
                {/* Step icon */}
                <div
                  className={cn(
                    'relative z-10 w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-300',
                    isActive    && 'step-active animate-glow-pulse',
                    isCompleted && 'step-completed',
                    isFailed    && 'step-failed',
                    isPending   && 'step-pending'
                  )}
                >
                  {isActive && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {isCompleted && <Check size={16} />}
                  {isFailed    && <X size={16} />}
                  {isPending   && <Icon size={16} />}
                </div>

                {/* Step info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn(
                      'text-sm font-semibold',
                      isActive    && 'text-brand-300',
                      isCompleted && 'text-cyber-green',
                      isFailed    && 'text-cyber-red',
                      isPending   && 'text-white/30'
                    )}>
                      {step.name}
                    </span>
                    {isCompleted && step.duration_ms > 0 && (
                      <span className="text-xs text-white/30 font-mono shrink-0">
                        {formatDuration(step.duration_ms)}
                      </span>
                    )}
                    {isActive && (
                      <span className="text-xs text-brand-400 font-mono animate-pulse shrink-0">
                        en cours…
                      </span>
                    )}
                  </div>
                  <p className={cn(
                    'text-xs mt-0.5',
                    isPending ? 'text-white/20' : 'text-white/40'
                  )}>
                    {STEP_DESCRIPTIONS[i]}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

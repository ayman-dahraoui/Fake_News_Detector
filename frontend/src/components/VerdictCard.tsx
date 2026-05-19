import { motion } from 'framer-motion'
import { CheckCircle2, XCircle, AlertCircle, TrendingUp, AlertTriangle, Zap } from 'lucide-react'
import { cn, getVerdictColor, getVerdictBg, getConfidenceColor, cleanVerdictLabel } from '../lib/utils'
import CircularScore from './CircularScore'
import type { AnalyseResult } from '../types'

interface VerdictCardProps {
  result: AnalyseResult
}

function VerdictIcon({ verdict }: { verdict: string }) {
  const v = verdict.toUpperCase()
  if (v.includes('VRAI') || v.includes('✅'))
    return <CheckCircle2 className="text-cyber-green" size={48} />
  if (v.includes('FAUX') || v.includes('❌'))
    return <XCircle className="text-cyber-red" size={48} />
  return <AlertCircle className="text-cyber-orange" size={48} />
}

export default function VerdictCard({ result }: VerdictCardProps) {
  const {
    verdict, score_pourcentage, niveau_confiance, explication,
    clickbait_detected, manipulation_detected, clickbait_score, manipulation_score,
    stats,
  } = result

  const verdictLabel = cleanVerdictLabel(verdict)

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn('glass-card p-6 border', getVerdictBg(verdict))}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Verdict icon + label */}
        <div className="flex flex-col items-center gap-2">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', bounce: 0.4, delay: 0.2 }}
          >
            <VerdictIcon verdict={verdict} />
          </motion.div>
          <div className="text-center">
            <div className={cn('text-2xl font-black tracking-wide', getVerdictColor(verdict))}>
              {verdictLabel || verdict}
            </div>
            <div className={cn('text-xs font-semibold mt-1', getConfidenceColor(niveau_confiance))}>
              Confiance {niveau_confiance}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-24 bg-white/10" />

        {/* Score */}
        <div className="flex justify-center">
          <CircularScore score={score_pourcentage} />
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-24 bg-white/10" />

        {/* Stats */}
        {stats && (
          <div className="flex-1 grid grid-cols-3 gap-3">
            {[
              { label: 'Confirment', value: stats.nb_confirme, color: 'text-cyber-green' },
              { label: 'Contredisent', value: stats.nb_contredit, color: 'text-cyber-red' },
              { label: 'Neutres', value: stats.nb_neutre, color: 'text-white/50' },
            ].map(({ label, value, color }) => (
              <div key={label} className="text-center p-3 rounded-xl bg-white/5">
                <div className={cn('text-2xl font-bold', color)}>{value}</div>
                <div className="text-xs text-white/40 mt-1">{label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explanation */}
      {explication && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-5 p-4 rounded-xl bg-white/5 border border-white/10"
        >
          <p className="text-sm text-white/70 leading-relaxed">{explication}</p>
        </motion.div>
      )}

      {/* Warning badges */}
      {(clickbait_detected || manipulation_detected) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-4 flex flex-wrap gap-2"
        >
          {clickbait_detected && (
            <span className="badge badge-orange">
              <Zap size={11} />
              Clickbait détecté
            </span>
          )}
          {manipulation_detected && (
            <span className="badge badge-red">
              <AlertTriangle size={11} />
              Manipulation émotionnelle détectée
            </span>
          )}
        </motion.div>
      )}

      {/* Clickbait & Manipulation bars */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        <ScoreBar label="Score Clickbait" value={clickbait_score} color="#f59e0b" />
        <ScoreBar label="Manipulation émotionnelle" value={manipulation_score} color="#ef4444" />
      </motion.div>
    </motion.div>
  )
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs text-white/50">{label}</span>
        <span className="text-xs font-mono font-semibold" style={{ color }}>{value}%</span>
      </div>
      <div className="progress-bar">
        <motion.div
          className="progress-fill"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.7 }}
        />
      </div>
    </div>
  )
}

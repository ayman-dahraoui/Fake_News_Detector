import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { History, Trash2, Trash, Filter, ChevronRight, AlertTriangle } from 'lucide-react'
import { getHistory, deleteEntry, clearHistory, filterByVerdict, getVerdictType } from '../lib/history'
import { getVerdictColor, getVerdictBg, formatDate, truncate, cn } from '../lib/utils'
import type { AnalyseEntry, VerdictType } from '../types'
import VerdictCard from '../components/VerdictCard'
import SourcesList from '../components/SourcesList'
import RapportSection from '../components/RapportSection'

type FilterType = 'ALL' | VerdictType

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'Tous', value: 'ALL' },
  { label: '✅ Vrai', value: 'VRAI' },
  { label: '❌ Faux', value: 'FAUX' },
  { label: '⚠️ Incertain', value: 'INCERTAIN' },
]

export default function HistoryPage() {
  const [history, setHistory]         = useState<AnalyseEntry[]>([])
  const [filter, setFilter]           = useState<FilterType>('ALL')
  const [selected, setSelected]       = useState<AnalyseEntry | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    setHistory(getHistory())
  }, [])

  const filtered = filterByVerdict(history, filter)

  const handleDelete = (id: string) => {
    deleteEntry(id)
    setHistory(getHistory())
    if (selected?.id === id) setSelected(null)
  }

  const handleClearAll = () => {
    clearHistory()
    setHistory([])
    setSelected(null)
    setConfirmClear(false)
  }

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8"
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              <History size={20} className="text-brand-400" />
              <h1 className="text-2xl font-bold text-white">Historique</h1>
            </div>
            <p className="text-white/40 text-sm">{history.length} analyse{history.length !== 1 ? 's' : ''} enregistrée{history.length !== 1 ? 's' : ''}</p>
          </div>

          {history.length > 0 && (
            <div>
              {!confirmClear ? (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyber-red/10 border border-cyber-red/20 text-cyber-red text-sm hover:bg-cyber-red/20 transition-all"
                >
                  <Trash size={14} />
                  Effacer l'historique
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/50">Confirmer ?</span>
                  <button onClick={handleClearAll} className="px-3 py-1.5 rounded-lg bg-cyber-red text-white text-xs font-semibold hover:bg-red-600 transition-all">
                    Oui, effacer
                  </button>
                  <button onClick={() => setConfirmClear(false)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/60 text-xs hover:bg-white/20 transition-all">
                    Annuler
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2 mb-6 flex-wrap"
        >
          <Filter size={13} className="text-white/30" />
          {FILTERS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200',
                filter === value
                  ? 'bg-brand-500/30 border border-brand-500/50 text-brand-300'
                  : 'bg-white/5 border border-white/10 text-white/50 hover:text-white/80 hover:bg-white/10'
              )}
            >
              {label}
            </button>
          ))}
        </motion.div>

        {/* Empty state */}
        {history.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-12 text-center"
          >
            <History size={40} className="text-white/20 mx-auto mb-4" />
            <p className="text-white/40 text-sm">Aucune analyse dans l'historique</p>
            <p className="text-white/25 text-xs mt-1">Lancez votre première analyse depuis la page Analyser</p>
          </motion.div>
        )}

        {/* List + Detail layout */}
        {history.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            {/* List */}
            <div className="lg:col-span-2 space-y-2">
              {filtered.length === 0 ? (
                <div className="glass-card p-6 text-center text-white/40 text-sm">
                  Aucune analyse pour ce filtre
                </div>
              ) : (
                filtered.map((entry, i) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => setSelected(entry)}
                    className={cn(
                      'group relative glass-card p-4 cursor-pointer transition-all duration-200',
                      selected?.id === entry.id
                        ? 'border-brand-500/40 bg-brand-500/5'
                        : 'hover:border-white/20 hover:bg-white/5'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white/80 font-medium leading-snug">
                          {truncate(entry.claim, 70)}
                        </p>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className={cn('text-xs font-bold', getVerdictColor(entry.verdict))}>
                            {entry.verdict.replace(/[✅❌⚠️]/g, '').trim() || entry.verdict}
                          </span>
                          <span className="text-xs text-white/30 font-mono">
                            {entry.score_pourcentage}%
                          </span>
                          <span className="text-xs text-white/25">
                            {formatDate(entry.timestamp)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(entry.id) }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-white/30 hover:text-cyber-red hover:bg-cyber-red/10 transition-all"
                          title="Supprimer"
                        >
                          <Trash2 size={13} />
                        </button>
                        <ChevronRight size={14} className={cn(
                          'text-white/20 transition-colors',
                          selected?.id === entry.id && 'text-brand-400'
                        )} />
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Detail panel */}
            <div className="lg:col-span-3">
              <AnimatePresence mode="wait">
                {selected ? (
                  <motion.div
                    key={selected.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    {/* Claim header */}
                    <div className="glass-card p-4">
                      <p className="text-xs text-white/40 font-mono mb-1">Affirmation analysée</p>
                      <p className="text-sm text-white/80 leading-relaxed">"{selected.claim}"</p>
                      <p className="text-xs text-white/25 mt-2 font-mono">{formatDate(selected.timestamp)}</p>
                    </div>

                    {selected.full_result ? (
                      <>
                        <VerdictCard result={selected.full_result} />
                        <SourcesList sources={selected.full_result.sources} />
                        {selected.full_result.rapport && (
                          <RapportSection rapport={selected.full_result.rapport} />
                        )}
                      </>
                    ) : (
                      <div className="glass-card p-6 text-center text-white/40 text-sm">
                        Détails complets non disponibles pour cette entrée
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="glass-card p-12 text-center h-full flex flex-col items-center justify-center"
                  >
                    <ChevronRight size={32} className="text-white/15 mb-3" />
                    <p className="text-white/30 text-sm">Sélectionnez une analyse pour voir les détails</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

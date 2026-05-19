import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { BarChart3, TrendingUp, CheckCircle2, XCircle, AlertCircle, Activity } from 'lucide-react'
import { getHistory, getVerdictType } from '../lib/history'
import { getScoreColor } from '../lib/utils'
import {
  PieChart as PC, Pie as P, Cell as C,
  BarChart as BC, Bar as B, XAxis as XA, YAxis as YAx,
  Tooltip as T, ResponsiveContainer as RC,
} from 'recharts'

function StatCard({
  icon: Icon, label, value, color, delay = 0,
}: {
  icon: React.ElementType; label: string; value: number | string; color: string; delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-card p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-white/40 font-mono uppercase tracking-wider">{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}20` }}>
          <Icon size={16} style={{ color }} />
        </div>
      </div>
      <div className="text-3xl font-black text-white">{value}</div>
    </motion.div>
  )
}

const VERDICT_COLORS = {
  VRAI:     '#10b981',
  FAUX:     '#ef4444',
  INCERTAIN:'#f59e0b',
}

export default function DashboardPage() {
  const history = getHistory()

  const stats = useMemo(() => {
    const total = history.length
    const vrai  = history.filter(e => getVerdictType(e.verdict) === 'VRAI').length
    const faux  = history.filter(e => getVerdictType(e.verdict) === 'FAUX').length
    const incertain = history.filter(e => getVerdictType(e.verdict) === 'INCERTAIN').length
    const avgScore = total > 0
      ? Math.round(history.reduce((s, e) => s + e.score_pourcentage, 0) / total)
      : 0

    // Pie data
    const pieData = [
      { name: 'Vrai',     value: vrai,     color: VERDICT_COLORS.VRAI },
      { name: 'Faux',     value: faux,     color: VERDICT_COLORS.FAUX },
      { name: 'Incertain',value: incertain, color: VERDICT_COLORS.INCERTAIN },
    ].filter(d => d.value > 0)

    // Bar data — last 7 days
    const days: { date: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      const start = new Date(d); start.setHours(0, 0, 0, 0)
      const end   = new Date(d); end.setHours(23, 59, 59, 999)
      const count = history.filter(e => e.timestamp >= start.getTime() && e.timestamp <= end.getTime()).length
      days.push({ date: key, count })
    }

    return { total, vrai, faux, incertain, avgScore, pieData, barData: days }
  }, [history])

  const hasEnoughData = history.length >= 2

  const tooltipStyle = {
    backgroundColor: '#0a0f1e',
    border: '1px solid rgba(139,92,246,0.3)',
    borderRadius: '8px',
    color: '#f1f5f9',
    fontSize: '12px',
  }

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 size={20} className="text-brand-400" />
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          </div>
          <p className="text-white/40 text-sm">Statistiques de vos analyses fact-checking</p>
        </motion.div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Activity}      label="Total analyses"  value={stats.total}    color="#8b5cf6" delay={0} />
          <StatCard icon={CheckCircle2}  label="Vrai"            value={stats.vrai}     color="#10b981" delay={0.05} />
          <StatCard icon={XCircle}       label="Faux"            value={stats.faux}     color="#ef4444" delay={0.1} />
          <StatCard icon={AlertCircle}   label="Incertain"       value={stats.incertain} color="#f59e0b" delay={0.15} />
        </div>

        {/* Average score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-5 mb-8"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-cyber-blue" />
              <span className="text-sm font-semibold text-white/70">Score de fiabilité moyen</span>
            </div>
            <span
              className="text-2xl font-black"
              style={{ color: getScoreColor(stats.avgScore) }}
            >
              {stats.avgScore}%
            </span>
          </div>
          <div className="progress-bar">
            <motion.div
              className="progress-fill"
              style={{ background: getScoreColor(stats.avgScore) }}
              initial={{ width: 0 }}
              animate={{ width: `${stats.avgScore}%` }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.4 }}
            />
          </div>
        </motion.div>

        {/* Charts */}
        {!hasEnoughData ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <BarChart3 size={40} className="text-white/20 mx-auto mb-4" />
            <p className="text-white/40 text-sm">Effectuez au moins 2 analyses pour voir les statistiques</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie chart */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-6"
            >
              <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider font-mono mb-5">
                Répartition des verdicts
              </h3>
              <RC width="100%" height={220}>
                <PC>
                  <P
                    data={stats.pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.pieData.map((entry, i) => (
                      <C key={i} fill={entry.color} />
                    ))}
                  </P>
                  <T
                    contentStyle={tooltipStyle}
                    formatter={(value: number, name: string) => [`${value} analyse${value > 1 ? 's' : ''}`, name]}
                  />
                </PC>
              </RC>
              {/* Legend */}
              <div className="flex justify-center gap-4 mt-2">
                {stats.pieData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-xs text-white/50">{d.name} ({d.value})</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Bar chart */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 }}
              className="glass-card p-6"
            >
              <h3 className="text-sm font-semibold text-white/60 uppercase tracking-wider font-mono mb-5">
                Analyses — 7 derniers jours
              </h3>
              <RC width="100%" height={220}>
                <BC data={stats.barData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                  <XA dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAx tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <T contentStyle={tooltipStyle} cursor={{ fill: 'rgba(139,92,246,0.1)' }} />
                  <B dataKey="count" name="Analyses" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                </BC>
              </RC>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { VerdictType } from '../types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getVerdictColor(verdict: string): string {
  const v = verdict.toUpperCase()
  if (v.includes('VRAI') || v.includes('✅')) return 'text-cyber-green'
  if (v.includes('FAUX') || v.includes('❌')) return 'text-cyber-red'
  return 'text-cyber-orange'
}

export function getVerdictBg(verdict: string): string {
  const v = verdict.toUpperCase()
  if (v.includes('VRAI') || v.includes('✅')) return 'bg-cyber-green/10 border-cyber-green/30'
  if (v.includes('FAUX') || v.includes('❌')) return 'bg-cyber-red/10 border-cyber-red/30'
  return 'bg-cyber-orange/10 border-cyber-orange/30'
}

export function getScoreColor(score: number): string {
  if (score >= 67) return '#10b981' // green
  if (score >= 34) return '#f59e0b' // orange
  return '#ef4444' // red
}

export function getScoreLabel(score: number): string {
  if (score >= 67) return 'Fiable'
  if (score >= 34) return 'Modéré'
  return 'Non fiable'
}

export function getConfidenceColor(niveau: string): string {
  if (niveau === 'élevé') return 'text-cyber-green'
  if (niveau === 'moyen') return 'text-cyber-orange'
  return 'text-cyber-red'
}

export function getFiabiliteColor(fiabilite: string): string {
  if (fiabilite === 'haute') return 'badge-green'
  if (fiabilite === 'moyenne') return 'badge-orange'
  return 'badge-red'
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

export function truncate(str: string, max: number): string {
  if (str.length <= max) return str
  return str.slice(0, max) + '…'
}

export function getVerdictEmoji(verdict: string): string {
  const v = verdict.toUpperCase()
  if (v.includes('VRAI') || v.includes('✅')) return '✅'
  if (v.includes('FAUX') || v.includes('❌')) return '❌'
  return '⚠️'
}

export function cleanVerdictLabel(verdict: string): string {
  return verdict.replace(/[✅❌⚠️]/g, '').trim()
}

import type { AnalyseEntry, AnalyseResult, VerdictType } from '../types'

const STORAGE_KEY = 'fnd_analysis_history'
const MAX_ENTRIES = 100

export function getHistory(): AnalyseEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as AnalyseEntry[]
  } catch {
    return []
  }
}

export function saveToHistory(result: AnalyseResult): AnalyseEntry {
  const entry: AnalyseEntry = {
    id: crypto.randomUUID(),
    claim: result.claim,
    verdict: result.verdict,
    score_pourcentage: result.score_pourcentage,
    niveau_confiance: result.niveau_confiance,
    timestamp: Date.now(),
    sources_count: result.sources?.length ?? 0,
    full_result: result,
  }

  const history = getHistory()
  const updated = [entry, ...history].slice(0, MAX_ENTRIES)

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // localStorage full — remove oldest half
    const trimmed = updated.slice(0, Math.floor(MAX_ENTRIES / 2))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  }

  return entry
}

export function deleteEntry(id: string): void {
  const history = getHistory().filter((e) => e.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export function filterByVerdict(history: AnalyseEntry[], filter: VerdictType | 'ALL'): AnalyseEntry[] {
  if (filter === 'ALL') return history
  return history.filter((e) => {
    const v = e.verdict.toUpperCase()
    if (filter === 'VRAI') return v.includes('VRAI') || v.includes('TRUE') || v.includes('✅')
    if (filter === 'FAUX') return v.includes('FAUX') || v.includes('FALSE') || v.includes('❌')
    if (filter === 'INCERTAIN') return v.includes('INCERTAIN') || v.includes('⚠️')
    return true
  })
}

export function getVerdictType(verdict: string): VerdictType {
  const v = verdict.toUpperCase()
  if (v.includes('VRAI') || v.includes('TRUE') || v.includes('✅')) return 'VRAI'
  if (v.includes('FAUX') || v.includes('FALSE') || v.includes('❌')) return 'FAUX'
  return 'INCERTAIN'
}

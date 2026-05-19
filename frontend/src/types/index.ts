export interface Source {
  site: string
  title: string
  content?: string
  score: number
  fiabilite?: 'haute' | 'moyenne' | 'faible'
}

export interface PipelineStep {
  name: string
  status: 'pending' | 'active' | 'completed' | 'failed'
  duration_ms: number
}

export interface AnalyseResult {
  claim: string
  sources: Source[]
  analyse: {
    resume?: {
      nb_confirme: number
      nb_contredit: number
      nb_neutre: number
    }
    confirme?: Source[]
    contredit?: Source[]
    neutre?: Source[]
  }
  score_fiabilite: number
  score_pourcentage: number
  verdict: string
  niveau_confiance: 'élevé' | 'moyen' | 'faible'
  explication: string
  rapport: string
  clickbait_score: number
  manipulation_score: number
  clickbait_detected: boolean
  manipulation_detected: boolean
  pipeline_steps: PipelineStep[]
  duration_ms: number
  stats?: {
    total_sources: number
    nb_confirme: number
    nb_contredit: number
    nb_neutre: number
  }
}

export interface AnalyseEntry {
  id: string
  claim: string
  verdict: string
  score_pourcentage: number
  niveau_confiance: string
  timestamp: number
  sources_count: number
  full_result?: AnalyseResult
}

export type VerdictType = 'VRAI' | 'FAUX' | 'INCERTAIN'
export type ThemeMode = 'dark' | 'light'

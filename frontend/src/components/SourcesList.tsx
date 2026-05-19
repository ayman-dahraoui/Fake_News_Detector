import { motion } from 'framer-motion'
import { ExternalLink, Globe, Star } from 'lucide-react'
import { cn, getFiabiliteColor, truncate } from '../lib/utils'
import type { Source } from '../types'

interface SourcesListProps {
  sources: Source[]
}

function getFiabiliteFromSite(site: string): 'haute' | 'moyenne' | 'faible' {
  const FIABLES = ['wikipedia.org', 'who.int', 'nasa.gov', 'nature.com', 'pubmed', 'reuters.com', 'lemonde.fr', 'bbc.com', 'franceinfo.fr', 'britannica.com']
  const FAIBLES = ['facebook.com', 'twitter.com', 'tiktok.com', 'forum', 'blog', 'wordpress', 'tumblr']
  const s = site.toLowerCase()
  if (FIABLES.some(f => s.includes(f))) return 'haute'
  if (FAIBLES.some(f => s.includes(f))) return 'faible'
  return 'moyenne'
}

function getDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return url
  }
}

export default function SourcesList({ sources }: SourcesListProps) {
  if (!sources || sources.length === 0) {
    return (
      <div className="glass-card p-6 text-center text-white/40 text-sm">
        Aucune source trouvée
      </div>
    )
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center gap-2 mb-5">
        <Globe size={16} className="text-cyber-blue" />
        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider font-mono">
          Sources consultées ({sources.length})
        </h3>
      </div>

      <div className="space-y-3">
        {sources.map((source, i) => {
          const fiabilite = source.fiabilite ?? getFiabiliteFromSite(source.site)
          const domain = getDomainFromUrl(source.site)
          const pertinence = Math.round((source.score ?? 0) * 100)

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.07 }}
              className="group flex items-start gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/8 border border-white/5 hover:border-white/10 transition-all duration-200"
            >
              {/* Index */}
              <div className="w-6 h-6 rounded-md bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-xs font-mono text-brand-400 shrink-0 mt-0.5">
                {i + 1}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white/80 leading-snug">
                      {truncate(source.title || domain, 80)}
                    </p>
                    <a
                      href={source.site}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-cyber-blue/70 hover:text-cyber-blue flex items-center gap-1 mt-0.5 transition-colors"
                    >
                      {truncate(domain, 40)}
                      <ExternalLink size={10} />
                    </a>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={cn('badge text-xs', getFiabiliteColor(fiabilite))}>
                      {fiabilite}
                    </span>
                    {pertinence > 0 && (
                      <div className="flex items-center gap-1 text-xs text-white/30">
                        <Star size={9} />
                        <span className="font-mono">{pertinence}%</span>
                      </div>
                    )}
                  </div>
                </div>

                {source.content && (
                  <p className="text-xs text-white/40 mt-1.5 leading-relaxed">
                    {truncate(source.content, 120)}
                  </p>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

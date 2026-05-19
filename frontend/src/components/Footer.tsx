import { ShieldCheck, AlertTriangle } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/5 py-6 px-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-white/30 text-xs">
          <ShieldCheck size={14} className="text-brand-500" />
          <span className="font-mono">FakeNewsDetector v1.0</span>
        </div>
        <div className="flex items-center gap-2 text-white/40 text-xs text-center">
          <AlertTriangle size={13} className="text-cyber-orange shrink-0" />
          <span>Ce rapport est généré par IA. Vérifiez toujours les sources directement.</span>
        </div>
        <div className="text-white/20 text-xs font-mono">
          Powered by LangGraph + GPT-4o
        </div>
      </div>
    </footer>
  )
}

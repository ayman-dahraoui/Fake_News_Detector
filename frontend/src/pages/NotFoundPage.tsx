import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, AlertTriangle } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <div className="text-8xl font-black gradient-text mb-4">404</div>
        <div className="flex items-center justify-center gap-2 text-white/50 mb-6">
          <AlertTriangle size={18} className="text-cyber-orange" />
          <span>Page introuvable</span>
        </div>
        <Link
          to="/"
          className="btn-primary inline-flex items-center gap-2"
        >
          <Home size={16} />
          Retour à l'accueil
        </Link>
      </motion.div>
    </div>
  )
}

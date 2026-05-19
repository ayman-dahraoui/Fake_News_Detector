import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, BarChart3, History, Sun, Moon, Zap } from 'lucide-react'
import { cn } from '../lib/utils'

interface NavbarProps {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
}

const navLinks = [
  { to: '/',          label: 'Analyser',   icon: Zap },
  { to: '/history',   label: 'Historique', icon: History },
  { to: '/dashboard', label: 'Dashboard',  icon: BarChart3 },
]

export default function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const { pathname } = useLocation()

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50 h-16"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-dark-900/80 backdrop-blur-xl border-b border-white/5" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-cyber-blue flex items-center justify-center shadow-glow-sm group-hover:shadow-glow-md transition-all duration-300">
              <ShieldCheck className="w-4.5 h-4.5 text-white" size={18} />
            </div>
            <div className="absolute -inset-1 bg-gradient-to-br from-brand-500 to-cyber-blue rounded-lg opacity-0 group-hover:opacity-20 blur transition-all duration-300" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-sm font-bold gradient-text">FakeNews</span>
            <span className="text-xs text-white/40 font-mono tracking-widest">DETECTOR</span>
          </div>
        </Link>

        {/* Nav links */}
        <div className="hidden sm:flex items-center gap-1">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const active = pathname === to
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  'relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                  active
                    ? 'text-white'
                    : 'text-white/50 hover:text-white/80 hover:bg-white/5'
                )}
              >
                {active && (
                  <motion.div
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-lg bg-brand-500/20 border border-brand-500/30"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <Icon size={15} className="relative z-10" />
                <span className="relative z-10">{label}</span>
              </Link>
            )
          })}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* API status dot */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
            <div className="w-1.5 h-1.5 rounded-full bg-cyber-green animate-pulse" />
            <span className="text-xs text-white/50 font-mono">API</span>
          </div>

          {/* Theme toggle */}
          <button
            onClick={onToggleTheme}
            className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all duration-200"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="sm:hidden absolute bottom-0 left-0 right-0 translate-y-full bg-dark-800/95 backdrop-blur-xl border-b border-white/5 flex">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 py-2 text-xs font-medium transition-colors',
                active ? 'text-brand-400' : 'text-white/40'
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </div>
    </motion.nav>
  )
}

import { useState, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ParticleBackground from './components/ParticleBackground'
import AnalyzePage from './pages/AnalyzePage'
import HistoryPage from './pages/HistoryPage'
import DashboardPage from './pages/DashboardPage'
import NotFoundPage from './pages/NotFoundPage'

function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1800)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-dark-900"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.4, duration: 0.8 }}
        className="flex flex-col items-center gap-4"
      >
        {/* Animated logo */}
        <div className="relative">
          <motion.div
            className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-cyber-blue flex items-center justify-center"
            animate={{ boxShadow: ['0 0 20px rgba(139,92,246,0.3)', '0 0 60px rgba(139,92,246,0.7)', '0 0 20px rgba(139,92,246,0.3)'] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
          </motion.div>
          <motion.div
            className="absolute -inset-3 rounded-3xl border border-brand-500/30"
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.2, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </div>

        <div className="text-center">
          <motion.div
            className="text-2xl font-black gradient-text"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            FakeNewsDetector
          </motion.div>
          <motion.div
            className="text-xs text-white/40 font-mono tracking-widest mt-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            AI FACT-CHECKING PLATFORM
          </motion.div>
        </div>

        {/* Loading bar */}
        <motion.div className="w-40 h-0.5 bg-white/10 rounded-full overflow-hidden mt-2">
          <motion.div
            className="h-full bg-gradient-to-r from-brand-500 to-cyber-blue rounded-full"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

export default function App() {
  const [theme, setTheme]     = useState<'dark' | 'light'>('dark')
  const [splash, setSplash]   = useState(true)
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark')

  return (
    <>
      <AnimatePresence>
        {splash && <SplashScreen key="splash" onDone={() => setSplash(false)} />}
      </AnimatePresence>

      {!splash && (
        <div className="relative min-h-screen flex flex-col">
          <ParticleBackground />

          {/* Ambient glow blobs */}
          <div className="fixed top-0 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="fixed bottom-1/4 right-1/4 w-80 h-80 bg-cyber-blue/8 rounded-full blur-3xl pointer-events-none" />

          <Navbar theme={theme} onToggleTheme={toggleTheme} />

          <main className="relative z-10 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <Routes location={location}>
                  <Route path="/"          element={<AnalyzePage />} />
                  <Route path="/history"   element={<HistoryPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="*"          element={<NotFoundPage />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer />
        </div>
      )}
    </>
  )
}

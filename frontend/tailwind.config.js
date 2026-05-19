/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f0ff',
          100: '#e0e0ff',
          200: '#c4b5fd',
          300: '#a78bfa',
          400: '#8b5cf6',
          500: '#7c3aed',
          600: '#6d28d9',
          700: '#5b21b6',
          800: '#4c1d95',
          900: '#2e1065',
        },
        cyber: {
          blue:   '#06b6d4',
          purple: '#8b5cf6',
          pink:   '#ec4899',
          green:  '#10b981',
          red:    '#ef4444',
          orange: '#f59e0b',
        },
        dark: {
          900: '#030712',
          800: '#0a0f1e',
          700: '#0f172a',
          600: '#1e293b',
          500: '#334155',
          400: '#475569',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':  'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'hero-gradient':   'linear-gradient(135deg, #030712 0%, #0a0f1e 40%, #1a0533 100%)',
        'card-gradient':   'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(6,182,212,0.05) 100%)',
        'glow-purple':     'radial-gradient(circle at center, rgba(139,92,246,0.3) 0%, transparent 70%)',
      },
      boxShadow: {
        'glow-sm':     '0 0 10px rgba(139,92,246,0.3)',
        'glow-md':     '0 0 20px rgba(139,92,246,0.4)',
        'glow-lg':     '0 0 40px rgba(139,92,246,0.5)',
        'glow-cyan':   '0 0 20px rgba(6,182,212,0.4)',
        'glow-green':  '0 0 20px rgba(16,185,129,0.4)',
        'glow-red':    '0 0 20px rgba(239,68,68,0.4)',
        'glass':       '0 8px 32px rgba(0,0,0,0.4)',
        'glass-hover': '0 16px 48px rgba(0,0,0,0.5)',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-slow':    'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow':     'spin 3s linear infinite',
        'float':         'float 6s ease-in-out infinite',
        'glow-pulse':    'glowPulse 2s ease-in-out infinite',
        'scan-line':     'scanLine 2s linear infinite',
        'gradient-x':    'gradientX 3s ease infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 10px rgba(139,92,246,0.3)' },
          '50%':      { boxShadow: '0 0 30px rgba(139,92,246,0.7)' },
        },
        scanLine: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        gradientX: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%':      { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
}

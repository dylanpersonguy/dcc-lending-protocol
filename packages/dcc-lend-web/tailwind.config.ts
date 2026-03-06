/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#7c5cfc',
          blue: '#6d9fff',
          mint: '#5cefd6',
        },
        surface: {
          DEFAULT: '#0a0a0f',
          card: 'rgba(255, 255, 255, 0.03)',
          'card-hover': 'rgba(255, 255, 255, 0.05)',
          raised: 'rgba(255, 255, 255, 0.06)',
        },
        accent: {
          green: '#10b981',
          'green-light': '#34d399',
          red: '#ef4444',
          'red-dark': '#dc2626',
          yellow: '#f59e0b',
          orange: '#f97316',
          blue: '#3b82f6',
          purple: '#a78bfa',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in-up': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in-up-1': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) 100ms both',
        'fade-in-up-2': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) 200ms both',
        'fade-in-up-3': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) 300ms both',
        'fade-in-up-4': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) 400ms both',
        'fade-in-up-5': 'fadeInUp 600ms cubic-bezier(0.16, 1, 0.3, 1) 500ms both',
        'fade-in': 'fadeIn 500ms ease-out both',
        'ambient': 'ambientShift 10s ease-in-out infinite',
        'ambient-slow': 'ambientShift 12s ease-in-out infinite',
        'ambient-fast': 'ambientShift 8s ease-in-out infinite',
        'float': 'float 3.5s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'shimmer': 'shimmer 800ms ease-out',
      },
      keyframes: {
        fadeInUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        ambientShift: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '0.5' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
      boxShadow: {
        'glow-purple': '0 0 30px rgba(124, 92, 252, 0.08)',
        'glow-purple-lg': '0 0 60px rgba(124, 92, 252, 0.12)',
        'glow-green': '0 0 8px rgba(16, 185, 129, 0.6)',
        'inner-glow': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
      },
    },
  },
  plugins: [],
};

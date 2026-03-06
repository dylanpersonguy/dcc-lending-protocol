/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#7c5cfc',
          'purple-light': '#9b85fd',
          blue: '#6d9fff',
          mint: '#5cefd6',
          pink: '#f472b6',
        },
        surface: {
          DEFAULT: '#0a0a0f',
          card: 'rgba(255, 255, 255, 0.03)',
          'card-hover': 'rgba(255, 255, 255, 0.05)',
          raised: 'rgba(255, 255, 255, 0.06)',
          overlay: 'rgba(10, 10, 15, 0.8)',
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
        'fade-in-up': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in-up-1': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) 80ms both',
        'fade-in-up-2': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) 160ms both',
        'fade-in-up-3': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) 240ms both',
        'fade-in-up-4': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) 320ms both',
        'fade-in-up-5': 'fadeInUp 700ms cubic-bezier(0.16, 1, 0.3, 1) 400ms both',
        'fade-in': 'fadeIn 500ms ease-out both',
        'fade-in-scale': 'fadeInScale 600ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-right': 'slideInRight 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'ambient': 'ambientDrift 20s ease-in-out infinite',
        'ambient-slow': 'ambientDrift 25s ease-in-out infinite reverse',
        'ambient-fast': 'ambientDrift 15s ease-in-out infinite',
        'float': 'float 3.5s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'shimmer': 'shimmer 800ms ease-out',
        'spin-slow': 'spin 3s linear infinite',
        'gradient-x': 'gradientShift 6s ease infinite',
        'border-glow': 'borderGlow 3s ease-in-out infinite',
      },
      keyframes: {
        fadeInUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        fadeInScale: {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(-12px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        ambientDrift: {
          '0%': { transform: 'translate(0, 0) scale(1)', opacity: '0.3' },
          '33%': { transform: 'translate(30px, -20px) scale(1.05)', opacity: '0.45' },
          '66%': { transform: 'translate(-20px, 15px) scale(0.95)', opacity: '0.35' },
          '100%': { transform: 'translate(0, 0) scale(1)', opacity: '0.3' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%) skewX(-15deg)' },
          '100%': { transform: 'translateX(100%) skewX(-15deg)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        borderGlow: {
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '0.6' },
        },
      },
      boxShadow: {
        'glow-purple': '0 0 30px rgba(124, 92, 252, 0.08)',
        'glow-purple-md': '0 0 40px rgba(124, 92, 252, 0.12)',
        'glow-purple-lg': '0 0 60px rgba(124, 92, 252, 0.15)',
        'glow-green': '0 0 8px rgba(16, 185, 129, 0.6)',
        'glow-mint': '0 0 30px rgba(92, 239, 214, 0.1)',
        'inner-glow': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
        'card-elevated': '0 8px 32px rgba(0, 0, 0, 0.3), inset 0 1px 0 0 rgba(255,255,255,0.04)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-brand': 'linear-gradient(135deg, #7c5cfc, #6d9fff, #5cefd6)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

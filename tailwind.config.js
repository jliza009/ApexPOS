/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#00C896',
          dim: '#00a87e',
          glow: 'rgba(0,200,150,0.25)',
          subtle: 'rgba(0,200,150,0.08)',
        },
        surface: {
          base: '#080d1a',
          DEFAULT: '#0c1220',
          card: '#101827',
          hover: '#141f35',
          input: '#0c1220',
          sidebar: '#070c17',
        },
        rag: {
          green: '#22c55e',
          'green-bg': 'rgba(34,197,94,0.12)',
          amber: '#f59e0b',
          'amber-bg': 'rgba(245,158,11,0.12)',
          red: '#ef4444',
          'red-bg': 'rgba(239,68,68,0.12)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.4)',
        glow: '0 0 30px rgba(0,200,150,0.25)',
        'glow-sm': '0 0 16px rgba(0,200,150,0.2)',
      },
      borderColor: {
        DEFAULT: 'rgba(255,255,255,0.07)',
        hover: 'rgba(255,255,255,0.12)',
      },
      animation: {
        'pulse-slow': 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'slide-up': 'slideUp 200ms ease',
        'slide-in-right': 'slideInRight 300ms ease',
        'fade-in': 'fadeIn 150ms ease',
      },
      keyframes: {
        slideUp: { from: { transform: 'translateY(20px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
        slideInRight: { from: { transform: 'translateX(100%)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
    },
  },
  plugins: [],
}

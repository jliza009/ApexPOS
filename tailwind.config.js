/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          dim: 'rgb(var(--brand-dim) / <alpha-value>)',
          glow: 'rgb(var(--brand) / 0.25)',
          subtle: 'rgb(var(--brand) / 0.10)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          dim: 'rgb(var(--accent-dim) / <alpha-value>)',
          soft: 'rgb(var(--accent) / 0.22)',
          fg: 'rgb(var(--accent-foreground) / <alpha-value>)',
        },
        surface: {
          base: 'rgb(var(--surface-base) / <alpha-value>)',
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          card: 'rgb(var(--surface-card) / <alpha-value>)',
          hover: 'rgb(var(--surface-hover) / <alpha-value>)',
          input: 'rgb(var(--surface-input) / <alpha-value>)',
          sidebar: 'rgb(var(--surface-sidebar) / <alpha-value>)',
        },
        slate: {
          100: 'rgb(var(--text-100) / <alpha-value>)',
          200: 'rgb(var(--text-200) / <alpha-value>)',
          300: 'rgb(var(--text-300) / <alpha-value>)',
          400: 'rgb(var(--text-400) / <alpha-value>)',
          500: 'rgb(var(--text-500) / <alpha-value>)',
          600: 'rgb(var(--text-600) / <alpha-value>)',
          700: 'rgb(var(--text-700) / <alpha-value>)',
          800: 'rgb(var(--text-800) / <alpha-value>)',
          900: 'rgb(var(--text-900) / <alpha-value>)',
        },
        rag: {
          green: 'rgb(var(--rag-green) / <alpha-value>)',
          'green-bg': 'rgb(var(--rag-green-bg) / var(--rag-green-bg-alpha))',
          amber: 'rgb(var(--rag-amber) / <alpha-value>)',
          'amber-bg': 'rgb(var(--rag-amber-bg) / var(--rag-amber-bg-alpha))',
          red: 'rgb(var(--rag-red) / <alpha-value>)',
          'red-bg': 'rgb(var(--rag-red-bg) / var(--rag-red-bg-alpha))',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        sidebar: 'var(--shadow-sidebar)',
        topbar: 'var(--shadow-topbar)',
        button: 'var(--shadow-button)',
        'button-sm': 'var(--shadow-button-sm)',
        pill: 'var(--shadow-pill)',
        modal: 'var(--shadow-modal)',
        glow: '0 0 28px rgb(var(--brand) / 0.28)',
        'glow-sm': '0 4px 14px rgb(var(--brand) / 0.22)',
      },
      borderColor: {
        DEFAULT: 'rgb(var(--border-soft) / 0.12)',
        hover: 'rgb(var(--border-strong) / 0.24)',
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

import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: {
          primary:   '#0d1117',
          secondary: '#161b22',
          tertiary:  '#1c2128',
          card:      '#21262d',
          hover:     '#2d333b',
        },
        border: {
          DEFAULT: '#30363d',
          subtle:  '#21262d',
          accent:  '#388bfd',
        },
        accent: {
          blue:   '#388bfd',
          cyan:   '#39d353',
          amber:  '#d29922',
          red:    '#f85149',
          green:  '#3fb950',
          purple: '#bc8cff',
        },
        risk: {
          safe:       '#3fb950',
          suspicious: '#d29922',
          high:       '#f85149',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'scan':       'scan 2s ease-in-out infinite',
        'fade-in':    'fadeIn 0.3s ease-out',
        'slide-up':   'slideUp 0.4s ease-out',
      },
      keyframes: {
        scan: {
          '0%,100%': { opacity: '0.4' },
          '50%':     { opacity: '1' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config

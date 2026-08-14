/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          900: '#0a0b0f',
          800: '#111318',
          700: '#191c24',
          600: '#21252f',
          500: '#2a2f3d',
          400: '#353c4e',
        },
        accent: {
          primary: '#6366f1',
          hover: '#4f52d9',
          glow: 'rgba(99,102,241,0.15)',
        },
        status: {
          approved: '#22c55e',
          rejected: '#ef4444',
          review: '#f59e0b',
          draft: '#6b7280',
          submitted: '#3b82f6',
          under_review: '#8b5cf6',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}

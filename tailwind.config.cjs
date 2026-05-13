/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './index.tsx',
    './App.tsx',
    './components/**/*.{ts,tsx}',
    './pages/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        wine: {
          50: '#fdf2f3',
          100: '#fce7e9',
          200: '#f8d2d7',
          300: '#f2aeb7',
          400: '#e9818f',
          500: '#dd5265',
          600: '#c9354b',
          700: '#a8283b',
          800: '#8c2535',
          900: '#762331',
          950: '#420f17'
        },
        poly: {
          maroon: '#8E2424'
        }
      },
      padding: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)'
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        'fade-out': {
          '0%, 85%': { opacity: '1' },
          '100%': { opacity: '0' }
        }
      },
      animation: {
        'fade-in': 'fade-in 220ms ease-out both',
        'fade-in-up': 'fade-in-up 260ms ease-out both',
        'fade-out': 'fade-out 2200ms ease-in-out both'
      }
    }
  },
  plugins: []
};

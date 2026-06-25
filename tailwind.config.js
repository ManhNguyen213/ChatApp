/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#e0eaff',
          200: '#c7d7fd',
          300: '#a5bafc',
          400: '#8193f8',
          500: '#6366f1',
          600: '#5348e8',
          700: '#4538d4',
          800: '#3830aa',
          900: '#312c86',
          950: '#1e1b4b',
        },
        surface: {
          50:  '#f8f9fc',
          100: '#f1f3f9',
          200: '#e2e7f0',
          300: '#c8d0e0',
          400: '#9aabc6',
          500: '#7487ab',
          600: '#5a6d91',
          700: '#485977',
          800: '#3d4c63',
          900: '#354054',
          950: '#0d1117',
        },
        dark: {
          900: '#0d1117',
          800: '#161b22',
          700: '#1c2128',
          600: '#21262d',
          500: '#30363d',
          400: '#3d444d',
          300: '#565d68',
          200: '#8b949e',
          100: '#b1bac4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s infinite',
        'blink': 'blink 1s step-end infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}

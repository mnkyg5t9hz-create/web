/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eefbf4',
          100: '#d6f5e3',
          200: '#b0eacc',
          300: '#7ddaad',
          400: '#47c389',
          500: '#25a96d',
          600: '#178957',
          700: '#146d48',
          800: '#13573b',
          900: '#114832',
          950: '#07281c',
        },
        accent: {
          50: '#fff5eb',
          100: '#ffe8d0',
          200: '#ffd0a1',
          300: '#ffb36a',
          400: '#ff9133',
          500: '#ff6f00',
          600: '#e55d00',
          700: '#bf4900',
          800: '#993b00',
          900: '#7a3200',
          950: '#421900',
        },
        dark: {
          50: '#f6f6f9',
          100: '#ededf1',
          200: '#d7d8e0',
          300: '#b4b6c5',
          400: '#8b8ea5',
          500: '#6d708c',
          600: '#575975',
          700: '#484a60',
          800: '#3d3e50',
          900: '#1a1b2e',
          950: '#0d0e1a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(37, 169, 109, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(37, 169, 109, 0.4)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

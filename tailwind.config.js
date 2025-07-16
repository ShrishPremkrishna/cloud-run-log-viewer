/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/**/*.{js,ts,jsx,tsx,html}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'estate': {
          'white': '#FFFFFF',
          'light-gray': '#F8F8F8',
          'primary': '#333333',
          'secondary': '#666666',
          'green-primary': '#34683D',
          'green-secondary': '#669966',
          'accent-red': '#DC2626',
          'accent-yellow': '#F59E0B',
          'accent-green': '#10B981',
          'border-light': '#E0E0E0',
          'border-medium': '#D1D5DB',
        },
        'estate-dark': {
          'white': '#0A0A0A',
          'light-gray': '#1A1A1A',
          'primary': '#FFFFFF',
          'secondary': '#B0B0B0',
          'green-primary': '#00FF41',
          'green-secondary': '#00CC33',
          'accent-red': '#FF4444',
          'accent-yellow': '#FFD700',
          'accent-green': '#00FF41',
          'border-light': '#333333',
          'border-medium': '#444444',
        }
      }
    },
  },
  plugins: [],
} 
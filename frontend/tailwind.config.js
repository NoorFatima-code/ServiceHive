/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#102A43',
        ink: '#183B56',
        orange: '#F47B45',
        sand: '#FBF8F4',
        mist: '#F1F5F7',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 18px 60px rgba(16, 42, 67, 0.10)',
        card: '0 8px 28px rgba(16, 42, 67, 0.08)',
      },
    },
  },
  plugins: [],
}

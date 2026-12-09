/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#FFD400', dark: '#E6BF00', light: '#FFF4BF' },
        ink: '#111111',
        route: '#2563EB',
        success: '#16A34A',
        danger: '#DC2626',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: { sheet: '0 -8px 30px rgba(17,17,17,0.12)' },
    },
  },
  plugins: [],
};

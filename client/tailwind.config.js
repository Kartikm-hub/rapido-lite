/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#FFD400', dark: '#E6BF00', soft: '#FFF6BF' },
        ink: { DEFAULT: '#111111', muted: '#52525B', faint: '#A1A1AA' },
        surface: { DEFAULT: '#FFFFFF', sunken: '#F5F5F2' },
        route: '#2563EB',
        success: '#16A34A',
        danger: '#DC2626',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { sheet: '0 -8px 32px rgba(17,17,17,0.12)' },
    },
  },
  plugins: [],
};

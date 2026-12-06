/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF7F2',
        sand: '#F3ECE2',
        blush: '#F9E6E8',
        ink: '#1C1917',
        muted: '#78716C',
        xmas: '#B91C1C',
        roseaccent: '#E11D48',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        studio: '0 20px 50px -20px rgba(28, 25, 23, 0.18)',
        card: '0 8px 24px -8px rgba(28, 25, 23, 0.08)',
      },
    },
  },
  plugins: [],
};

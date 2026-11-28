/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        boot: '#0A1A8C',
        term: '#4DFF7A',
        term2: '#9BE8B0',
        brand: { 900: '#2E073F', 600: '#7A1CAC', 100: '#EBD3F8' },
        win: '#140A26',
        cell: '#1D1038',
        cellHi: '#2A1650',
        ink: '#F5EEFF',
        ink2: '#C9B8E8',
        neon: { cyan: '#3DE6F0', pink: '#FF5FA2', lilac: '#B07CE0' },
        link: '#7DF3FF',
        sun: '#FFD36B',
        focus: '#FFE66B'
      },
      fontFamily: {
        display: ['Orbitron', 'sans-serif'],
        term: ['VT323', 'monospace'],
        body: ['"Space Grotesk"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 24px rgba(122,28,172,.5)'
      },
      keyframes: {
        blink: { '0%, 49%': { opacity: '1' }, '50%, 100%': { opacity: '0' } }
      },
      animation: {
        blink: 'blink 1s steps(1) infinite'
      }
    }
  },
  plugins: []
};

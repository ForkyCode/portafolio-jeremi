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
        hard: '6px 6px 0 #2E073F',
        glow: '0 0 24px rgba(122,28,172,.5)'
      },
      keyframes: {
        lineGrow: { '0%': { transform: 'scaleX(0)' }, '100%': { transform: 'scaleX(1)' } },
        crtOpen: { '0%': { transform: 'scaleY(.005)' }, '100%': { transform: 'scaleY(1)' } },
        flash: { '0%': { filter: 'brightness(2.5)' }, '100%': { filter: 'brightness(1)' } },
        gridMove: { '0%': { backgroundPosition: '0 0' }, '100%': { backgroundPosition: '0 64px' } },
        blink: { '0%, 49%': { opacity: '1' }, '50%, 100%': { opacity: '0' } },
        sunPulse: { '0%, 100%': { opacity: '.9' }, '50%': { opacity: '1' } }
      },
      animation: {
        lineGrow: 'lineGrow .25s ease-out both',
        crtOpen: 'crtOpen .3s cubic-bezier(.2,.9,.2,1) both',
        flash: 'flash .1s ease-out both',
        gridMove: 'gridMove 20s linear infinite',
        blink: 'blink 1s steps(1) infinite',
        sunPulse: 'sunPulse 8s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

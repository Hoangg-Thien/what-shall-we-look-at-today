/** @type {import('tailwindcss').Config} */
// Colours are CSS variables (src/styles/index.css) so the whole UI can switch
// between the default night-blue theme and red mode, which keeps the eyes
// dark-adapted outdoors. Always use these tokens, never raw colours.
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        night: v('night'),
        panel: v('panel'),
        raised: v('raised'),
        line: v('line'),
        ink: v('ink'),
        muted: v('muted'),
        faint: v('faint'),
        accent: v('accent'),
        glow: v('glow'),
        cloud: v('cloud'),
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
    },
  },
}

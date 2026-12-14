/** @type {import('tailwindcss').Config} */
// Night-vision palette: everything is a shade of dim red so the screen does not
// ruin dark adaptation outdoors. Do not introduce blue/green/white UI colours.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        night: '#0a0505',
        panel: '#140909',
        raised: '#1d0d0c',
        line: '#2e1513',
        ink: '#e3a29a',
        muted: '#a4645c',
        faint: '#6b3a35',
        accent: '#d9534f',
        glow: '#ff7a6e',
      },
      fontFamily: {
        body: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', '"SF Mono"', 'Menlo', 'monospace'],
      },
    },
  },
}

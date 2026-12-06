/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#090D16',
        panel: '#111827',
        line: '#1F2937',
        coral: '#F43F5E',
        cyan: '#38BDF8',
        jade: '#10B981',
        amber: '#F59E0B',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'canvas-bg': '#F7F5F0',
        'surface-card': '#FDFCF9',
        'surface-muted': '#EFECE6',
        'ink-primary': '#111111',
        'ink-secondary': '#4A4946',
        'signal-orange': '#FF5500',
        'orange-tint': '#FFF0E8',
        'border-hairline': '#D8D4CC',
        'on-primary': '#ffffff',
        brand: {
          50: '#FFF0E8',
          100: '#ffdbcf',
          500: '#FF5500',
          600: '#E04B00',
          900: '#111111',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cx: {
          bg: 'rgb(var(--cx-bg) / <alpha-value>)',
          surface: 'rgb(var(--cx-surface) / <alpha-value>)',
          'surface-raised': 'rgb(var(--cx-surface-raised) / <alpha-value>)',
          border: 'rgb(var(--cx-border) / <alpha-value>)',
          'border-subtle': 'rgb(var(--cx-border-subtle) / <alpha-value>)',
          text: 'rgb(var(--cx-text) / <alpha-value>)',
          'text-muted': 'rgb(var(--cx-text-muted) / <alpha-value>)',
          primary: 'rgb(var(--cx-primary) / <alpha-value>)',
          'primary-hover': 'rgb(var(--cx-primary-hover) / <alpha-value>)',
          'primary-contrast': 'rgb(var(--cx-primary-contrast) / <alpha-value>)',
          success: 'rgb(var(--cx-accent-success) / <alpha-value>)',
          danger: 'rgb(var(--cx-accent-danger) / <alpha-value>)',
          warning: 'rgb(var(--cx-accent-warning) / <alpha-value>)',
          ring: 'rgb(var(--cx-ring) / <alpha-value>)',
        },
        campus: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'cx-sm': 'var(--cx-shadow-sm)',
        'cx-md': 'var(--cx-shadow-md)',
        'cx-lg': 'var(--cx-shadow-lg)',
      },
    },
  },
  plugins: [],
}

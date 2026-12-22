/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        raised: 'rgb(var(--raised) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        good: 'rgb(var(--good) / <alpha-value>)',
        bad: 'rgb(var(--bad) / <alpha-value>)',
        link: 'rgb(var(--link) / <alpha-value>)',
        'row-hover': 'rgb(var(--row-hover) / <alpha-value>)',
        'row-active': 'rgb(var(--row-active) / <alpha-value>)',
        stat: 'rgb(var(--stat-bg) / <alpha-value>)',
      },
      // rem is 15px (src/styles/index.css): small text is 12px, normal text 14px
      fontSize: {
        xs: ['0.8rem', '1.1rem'],
        sm: ['0.9333rem', '1.3rem'],
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['Georgia', '"Palatino Linotype"', 'serif'],
      },
    },
  },
  plugins: [],
};

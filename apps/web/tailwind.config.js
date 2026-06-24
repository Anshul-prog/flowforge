/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces (darkest → lightest)
        ink: '#0A0A0F', // app background
        panel: '#0c0c12', // sidebar / toolbars
        card: '#111118', // cards / inputs background
        'card-2': '#13131c', // card hover
        hover: '#16161f', // row hover
        raised: '#1a1a26', // chips / secondary buttons
        line: '#1E1E2E', // borders
        'line-2': '#2a2a3e', // border hover
        // Text
        fg: '#F1F5F9',
        muted: '#94A3B8',
        faint: '#475569',
        // Brand (indigo)
        brand: {
          DEFAULT: '#6366F1',
          600: '#4F46E5',
          400: '#818cf8',
          300: '#a5b4fc',
        },
        violet: { DEFAULT: '#8B5CF6', node: '#A855F7' },
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: { tightish: '-0.01em' },
      keyframes: {
        dashFlow: { to: { strokeDashoffset: '-28' } },
        slideUp: {
          from: { transform: 'translateY(100%)', opacity: '0.4' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        slideInR: {
          from: { transform: 'translateX(24px)', opacity: '0' },
          to: { transform: 'translateX(0)', opacity: '1' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        blink: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0' } },
        glowPulse: { '0%,100%': { opacity: '0.35' }, '50%': { opacity: '0.7' } },
        spin: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        dashFlow: 'dashFlow 0.9s linear infinite',
        slideUp: 'slideUp 0.22s ease-out',
        slideInR: 'slideInR 0.18s ease-out',
        fadeIn: 'fadeIn 0.16s ease-out',
        blink: 'blink 1s step-end infinite',
        glowPulse: 'glowPulse 1.4s ease infinite',
        spin: 'spin 0.7s linear infinite',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
          950: '#0f172a',
        },
        status: {
          submitted: '#3b82f6',
          'ai-analysed': '#8b5cf6',
          'under-review': '#eab308',
          assigned: '#6366f1',
          'in-progress': '#f97316',
          awaiting: '#06b6d4',
          escalated: '#ef4444',
          resolved: '#22c55e',
          closed: '#6b7280',
          reopened: '#f59e0b',
          rejected: '#f43f5e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

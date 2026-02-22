/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        indigo: {
          900: '#1e1b4b',
          800: '#312e81',
          700: '#4338ca',
          600: '#4f46e5',
          500: '#6366f1',
        },
      },
    },
  },
  plugins: [],
}
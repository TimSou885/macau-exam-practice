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
        primary: {
          50: '#eef7f4',
          100: '#d6ede5',
          200: '#b1ddce',
          300: '#7fc5af',
          400: '#4da68d',
          500: '#2d8a73',
          600: '#216e5d',
          700: '#1c594c',
          800: '#1a483f',
          900: '#193c35',
        },
        accent: {
          /** 裝飾用；勿作正文色（淺底對比約 2.3:1，未達 AA） */
          gold: '#c9a227',
          red: '#c53030',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang HK"', '"PingFang TC"', '"Noto Sans CJK TC"', '"Noto Sans TC"', '"Microsoft JhengHei"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

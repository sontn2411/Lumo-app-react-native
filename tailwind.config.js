/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    './index.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './screens/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        app: {
          bg:      '#0F0B1E', // nền chính: đen tím đậm
          surface: '#1A1530', // nền card/surface: tím tối
          border:  '#2D2449', // viền nhẹ
          accent:  '#7C3AED', // tím nổi bật (purple-600)
          muted:   '#6B7280', // text mờ
        },
      },
    },
  },
  plugins: [],
};

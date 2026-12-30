/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0A2463',
        sky: '#BFDDEA',
        gold: '#F2B134',
        mist: '#EFF4F7',
        slate: '#4B5A7A',
        error: '#B3261E',
      },
    },
  },
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { nu: { DEFAULT: "#0a7a3b", dark: "#075c2c", light: "#e8f5ed" } },
      fontFamily: {
        arab: ["var(--font-amiri)", "serif"],
        quran: ["var(--font-quran)", "var(--font-amiri)", "serif"],
      },
    },
  },
  plugins: [],
};

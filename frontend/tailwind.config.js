/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Text colours come from CSS variables so the site is light-on-dark
        // on screen and dark-on-white when printed (see globals.css).
        paper: "#0B0D1A",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        slate: {
          DEFAULT: "rgb(var(--c-slate) / <alpha-value>)",
          light: "rgb(var(--c-slate-light) / <alpha-value>)",
        },
        brass: {
          DEFAULT: "#C9902C",
          light: "#E3A94A",
          dark: "rgb(var(--c-brass-dark) / <alpha-value>)",
        },
        jacaranda: {
          DEFAULT: "#8B7BF0",
          light: "#B9AEF5",
          dark: "rgb(var(--c-jacaranda-dark) / <alpha-value>)",
        },
        line: "rgb(var(--c-line) / 0.12)",
        panel: "rgba(255, 255, 255, 0.06)",
      },
      fontFamily: {
        display: ["Bricolage Grotesque Variable", "Bricolage Grotesque", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        body: ["Instrument Sans", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "12px",
        sm: "8px",
        md: "14px",
        sheet: "28px",
      },
    },
  },
  plugins: [],
};

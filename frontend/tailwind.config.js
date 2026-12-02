/** @type {import('tailwindcss').Config} */
module.exports = {
  // Hover effects only on devices that can hover. On iPhones a tap would
  // otherwise leave cards lifted and buttons lit after you've moved on.
  future: {
    hoverOnlyWhenSupported: true,
  },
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
        // Set by next/font in app/fonts.ts (includes a size-matched stand-in).
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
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

import localFont from "next/font/local";

// Self-hosted fonts (the @fontsource files; no request to Google). Loaded
// with next/font so they're preloaded and the stand-in font shown for a
// moment on a first visit is sized to match: text doesn't re-wrap or jump
// when the real font arrives (noticeable on iPhones). next/font only
// accepts literal values here, hence the repetition.
export const displayFont = localFont({
  src: "../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-display",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const bodyFont = localFont({
  src: [
    { path: "../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-body",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

// The SIRIUS wordmark.
export const markFont = localFont({
  src: "../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2",
  weight: "500",
  variable: "--font-mark",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

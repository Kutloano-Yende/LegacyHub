import type { Config } from "tailwindcss";

/**
 * LegacyHub — Harbor identity.
 *
 * Primary is Harbor, a deep blue-teal chosen for trust without corporate coldness.
 * Ember (terracotta) is an accent only: AI suggestions, the single call to action
 * per screen, and the active timeline node. Fynbos signals completion.
 *
 * The legacy `sage` and `coral` keys are retained and remapped onto the new
 * palette so existing class names keep working; prefer `harbor`, `ember` and
 * `fynbos` in new code.
 */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1e262a",
        cream: "#faf8f4",
        surface: "#ffffff",

        harbor: {
          50: "#f0f4f6", 100: "#e4ecef", 400: "#3e7186",
          500: "#2a5570", 600: "#1d3e52", 900: "#122a38",
        },
        ember: {
          50: "#f6e8da", 400: "#ce8259", 500: "#bc7047", 600: "#a15d39",
        },
        fynbos: {
          50: "#e8efe1", 400: "#7e9a72", 500: "#5c7a52", 600: "#4a6442",
        },

        // Legacy aliases — remapped onto the Harbor identity.
        sage: {
          50: "#f0f4f6", 100: "#e4ecef", 400: "#3e7186",
          500: "#2a5570", 600: "#1d3e52", 900: "#122a38",
        },
        coral: {
          50: "#f6e8da", 400: "#ce8259", 500: "#bc7047",
        },
      },
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "Iowan Old Style", "ui-serif", "Georgia", "serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        soft: "0 18px 60px rgba(18, 42, 56, 0.10)",
        card: "0 1px 2px rgba(18,42,56,.05), 0 8px 28px rgba(18,42,56,.06)",
        lift: "0 10px 30px -8px rgba(18,42,56,.16)",
      },
      borderRadius: { "4xl": "2rem" },
      transitionTimingFunction: { settle: "cubic-bezier(.22,1,.36,1)" },
    },
  },
  plugins: [],
} satisfies Config;

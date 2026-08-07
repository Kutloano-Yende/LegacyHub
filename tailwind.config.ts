import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1c2924", cream: "#f7f7f3", sage: { 50: "#f0f5f1", 100: "#e1ebe3", 400: "#779683", 500: "#5e7f6a", 600: "#496654", 900: "#263a30" },
        coral: { 50: "#fdf2ed", 400: "#e98f70", 500: "#db7858" }
      },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"], display: ["DM Sans", "Inter", "ui-sans-serif", "system-ui"] },
      boxShadow: { soft: "0 18px 60px rgba(31, 49, 40, 0.08)", card: "0 1px 2px rgba(20,32,27,.04), 0 8px 28px rgba(20,32,27,.05)" },
      borderRadius: { "4xl": "2rem" }
    }
  },
  plugins: []
} satisfies Config;

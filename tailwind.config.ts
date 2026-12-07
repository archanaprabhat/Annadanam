import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Leaf green from the brand mark.
        brand: {
          50: "#f2f9f3",
          100: "#e0f1e2",
          200: "#c2e4c6",
          300: "#94d09c",
          400: "#5fb46c",
          500: "#3a964b",
          600: "#2b7a3b",
          700: "#236332",
          800: "#1f4f2b",
          900: "#1b4125",
          950: "#0c2414",
        },
        paper: "#f7faf7",
        ink: "#111512",
        mute: "#5c6560",
        line: "#e3e9e3",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "var(--font-noto-malayalam)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "var(--font-instrument-serif)",
          "var(--font-noto-serif-malayalam)",
          "Georgia",
          "serif",
        ],
      },
      boxShadow: {
        soft: "0 1px 2px rgb(12 36 20 / 0.04), 0 10px 30px -18px rgb(12 36 20 / 0.16)",
        lift: "0 2px 4px rgb(12 36 20 / 0.05), 0 18px 40px -20px rgb(12 36 20 / 0.2)",
      },
      keyframes: {
        "rise-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "pin-pulse": {
          "0%": { transform: "scale(0.9)", opacity: "0.5" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
      },
      animation: {
        "rise-in": "rise-in 520ms cubic-bezier(0.23, 1, 0.32, 1) both",
        "pin-pulse": "pin-pulse 2.8s cubic-bezier(0.23, 1, 0.32, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;

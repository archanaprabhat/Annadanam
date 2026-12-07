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
        // Leaf green: the main brand colour, used for actions and the community band.
        brand: {
          50: "#f2f7f2",
          100: "#e1eee2",
          200: "#dce8dd",
          300: "#c2d6c6",
          400: "#9dba9f",
          500: "#6f8f78",
          600: "#4e6b55",
          700: "#3d5a46",
          800: "#2f4a38",
          900: "#263d2e",
          950: "#122016",
        },
        // Reserved for small festival accents later. Not used in the base UI.
        accent: {
          100: "#e8eef5",
          200: "#cbd9e7",
          300: "#a3b9d1",
          400: "#7694b3",
          500: "#4f7195",
          600: "#3d5a78",
          700: "#334c66",
        },
        // Leaf green is reserved for the logo and leaf marks, never UI text/CTAs.
        leaf: {
          50: "#f2f7f2",
          100: "#e1eee2",
          200: "#dce8dd",
          300: "#c2d6c6",
          500: "#4e6b55",
          600: "#3d5a46",
          700: "#2f4a38",
        },
        cream: {
          50: "#fbf7ee",
          100: "#f5ebdd",
          200: "#ede0cc",
          300: "#dfcba5",
        },
        paper: "#fbf7ef",
        surface: "#fffdf8",
        ink: "#221f1a",
        mute: "#6a6258",
        line: "#e8decd",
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

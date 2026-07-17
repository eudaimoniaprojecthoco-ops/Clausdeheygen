import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        arena: {
          bg: "#0a0505",
          panel: "#160a0a",
          gold: "#e8b94a",
          ember: "#ff4b2b",
          blood: "#8a0e0e",
          smoke: "#7a6f6f",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      backgroundImage: {
        "arena-glow":
          "radial-gradient(circle at 50% 0%, rgba(255,75,43,0.25), transparent 60%), radial-gradient(circle at 80% 100%, rgba(232,185,74,0.12), transparent 55%)",
      },
      boxShadow: {
        ember: "0 0 20px rgba(255,75,43,0.45)",
        gold: "0 0 20px rgba(232,185,74,0.35)",
      },
      keyframes: {
        pulseglow: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
        countup: {
          "0%": { transform: "translateY(4px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        pulseglow: "pulseglow 2s ease-in-out infinite",
        countup: "countup 0.25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;

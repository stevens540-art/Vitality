import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        ink: "var(--ink)",
        mist: "var(--mist)",
        leaf: "var(--leaf)",
        "leaf-deep": "var(--leaf-deep)",
        sun: "var(--sun)",
        clay: "var(--clay)",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-outfit)", "Segoe UI", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;

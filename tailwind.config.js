/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#08111f",
        panel: "#101c2e",
        line: "rgba(148, 163, 184, 0.16)",
        brand: "#8b5cf6",
        cyan: "#22d3ee",
      },
      boxShadow: {
        glow: "0 0 40px rgba(139, 92, 246, 0.16)",
      },
      backgroundImage: {
        "app-radial":
          "radial-gradient(circle at 12% 0%, rgba(99,102,241,.22), transparent 32%), radial-gradient(circle at 100% 20%, rgba(34,211,238,.10), transparent 28%)",
      },
    },
  },
  plugins: [],
};

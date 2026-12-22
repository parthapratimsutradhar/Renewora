/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#060a13",
        surface: {
          DEFAULT: "#0b1120",
          raised: "#111b2e",
          overlay: "#162033",
        },
        glass: {
          DEFAULT: "rgba(255,255,255,0.04)",
          border: "rgba(255,255,255,0.08)",
          hover: "rgba(255,255,255,0.07)",
        },
        brand: {
          DEFAULT: "#8b5cf6",
          light: "#a78bfa",
          dark: "#7c3aed",
          glow: "rgba(139,92,246,0.25)",
          subtle: "rgba(139,92,246,0.12)",
        },
        accent: {
          cyan: "#22d3ee",
          amber: "#f59e0b",
          emerald: "#34d399",
          rose: "#fb7185",
          blue: "#60a5fa",
        },
        text: {
          primary: "#f1f5f9",
          secondary: "#94a3b8",
          muted: "#64748b",
          inverse: "#0f172a",
        },
      },
      fontFamily: {
        sans: ["Segoe UI", "system-ui", "sans-serif"],
        display: ["Segoe UI", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-lg": ["2.25rem", { lineHeight: "1.15", fontWeight: "800" }],
        "display-md": ["1.75rem", { lineHeight: "1.2", fontWeight: "700" }],
        "display-sm": ["1.25rem", { lineHeight: "1.3", fontWeight: "700" }],
        "body-lg": ["1rem", { lineHeight: "1.5" }],
        "body-md": ["0.875rem", { lineHeight: "1.5" }],
        "body-sm": ["0.8125rem", { lineHeight: "1.5" }],
        "caption": ["0.75rem", { lineHeight: "1.4" }],
        "micro": ["0.6875rem", { lineHeight: "1.3" }],
      },
      boxShadow: {
        glow: "0 0 40px rgba(139,92,246,0.18)",
        "glow-sm": "0 0 20px rgba(139,92,246,0.12)",
        "glow-lg": "0 0 80px rgba(139,92,246,0.22)",
        glass: "0 8px 32px rgba(0,0,0,0.3)",
        card: "0 4px 24px rgba(0,0,0,0.2)",
        modal: "0 24px 80px rgba(0,0,0,0.5)",
      },
      backgroundImage: {
        "app-radial":
          "radial-gradient(ellipse at 12% 0%, rgba(139,92,246,0.15), transparent 50%), radial-gradient(ellipse at 100% 20%, rgba(34,211,238,0.08), transparent 40%)",
        "card-gradient":
          "linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(34,211,238,0.04) 100%)",
        "sidebar-gradient":
          "linear-gradient(180deg, #0e1629 0%, #0b1120 100%)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.35s ease-out",
        "slide-in-left": "slideInLeft 0.3s ease-out",
        "scale-in": "scaleIn 0.2s ease-out",
        "pulse-glow": "pulseGlow 2s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        slideInLeft: {
          from: { opacity: "0", transform: "translateX(-20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        scaleIn: {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(139,92,246,0.1)" },
          "50%": { boxShadow: "0 0 30px rgba(139,92,246,0.2)" },
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#14182B",
        surface: "#1E2440",
        "surface-alt": "#262C4D",
        "text-primary": "#F5F3EE",
        "text-muted": "#9AA0C3",
        accent: "#E8A33D",
        "accent-hover": "#F0B65C",
        success: "#6FCF97",
        danger: "#E8615D",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "heart-pop": {
          "0%": { transform: "scale(1)" },
          "35%": { transform: "scale(1.5)" },
          "60%": { transform: "scale(0.9)" },
          "100%": { transform: "scale(1)" },
        },
        "typing-dot": {
          "0%, 60%, 100%": { transform: "translateY(0)", opacity: "0.4" },
          "30%": { transform: "translateY(-2px)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "toast-in": {
          "0%": { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "heart-pop": "heart-pop 0.3s ease-out",
        "typing-dot": "typing-dot 1s ease-in-out infinite",
        shimmer: "shimmer 1.6s ease-in-out infinite",
        "toast-in": "toast-in 0.2s ease-out",
      },
    },
  },
  plugins: [],
};

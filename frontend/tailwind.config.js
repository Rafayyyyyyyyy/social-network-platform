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
    },
  },
  plugins: [],
};

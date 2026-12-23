import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        background: "#0B0B0C",
        foreground: "#FFFFFF",
        card: {
          DEFAULT: "#171719",
          foreground: "#FFFFFF",
        },
        raised: "#202023",
        popover: {
          DEFAULT: "#202023",
          foreground: "#FFFFFF",
        },
        primary: {
          DEFAULT: "#C6F432",
          foreground: "#0B0B0C",
        },
        secondary: {
          DEFAULT: "#202023",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#202023",
          foreground: "#A1A1AA",
        },
        accent: {
          DEFAULT: "#202023",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#FFFFFF",
        },
        warning: {
          DEFAULT: "#F59E0B",
          foreground: "#0B0B0C",
        },
        border: "#303034",
        input: "#303034",
        ring: "#C6F432",
      },
      borderRadius: {
        lg: "8px",
        md: "6px",
        sm: "4px",
      },
    },
  },
  plugins: [animate],
};

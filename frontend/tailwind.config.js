import typography from "@tailwindcss/typography";
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#ff4f5a",
        "primary-hover": "#ff7e86",
        "dark-bg": "#0f172a",
        "dark-bg-scrolled": "rgba(15, 23, 42, 0.95)",
        "dark-bg-hover": "#1e293b",
        "navy-blue": "#072b59",
        "text-primary": "#ffffff",
        "text-secondary": "#94a3b8",
        "text-muted": "#64748b",
        "text-dark": "#0f172a",
        "text-navy": "#032b53",
        "star-gold": "#ef9f27",
        "accent-cyan": "#38bdf8",
        "discount-purple": "#7c3aed",

        secondary: "#10B981",
        danger: "#EF4444",
        warning: "#F59E0B",
        // HomePage custom colors
        "ute-dark": "#021B33",
        "ute-darker": "#042C53",
        "ute-blue": "#378ADD",
        "ute-blue-dark": "#185FA5",
        "ute-blue-light": "#85B7EB",
        "ute-blue-lighter": "#CBE0F8",
        "ute-green": "#5DCAA5",
        "ute-bg": "#F4F6FA",
        "ute-border": "#E8ECF0",
        "ute-text": "#1A1A2E",
        "ute-text-dark": "#042C53",
        "ute-orange": "#EF9F27",
        "ute-red": "#FF5A5F",
      },
      fontFamily: {
        sans: ["'Be Vietnam Pro'", "system-ui", "sans-serif"],
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "dropdown-in": "dropdownIn 0.3s cubic-bezier(0.19, 1, 0.22, 1) forwards",
      },
      keyframes: {
        float: {
          "0%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(1deg)" },
          "100%": { transform: "translateY(0px) rotate(0deg)" },
        },
        dropdownIn: {
          from: {
            opacity: "0",
            transform: "scale(0.95) translateY(-8px)",
          },
          to: {
            opacity: "1",
            transform: "scale(1) translateY(0)",
          },
        },
      },
      fontSize: {
        "xs-custom": "10px",
        "sm-custom": "11px",
        "sm-custom-2": "11.5px",
        "base-custom": "12.5px",
        "base-custom-2": "13px",
        "base-custom-3": "13.5px",
        "base-custom-4": "14.5px",
        "base-custom-5": "15.5px",
        "lg-custom": "18px",
        "xl-custom": "24px",
        "4xl-custom": "44px",
      },
      backdropBlur: {
        xs: "4px",
      },
      boxShadow: {
        "ute-md": "0 4px 12px rgba(0, 0, 0, 0.02)",
        "ute-lg": "0 4px 15px rgba(0, 0, 0, 0.02)",
        "ute-xl": "0 20px 45px rgba(0, 0, 0, 0.25), 0 0 30px rgba(55, 138, 221, 0.15)",
        "ute-blue": "0 4px 10px rgba(55, 138, 221, 0.3)",
        "ute-blue-md": "0 6px 18px rgba(55, 138, 221, 0.4)",
        "ute-blue-lg": "0 10px 25px rgba(55, 138, 221, 0.6)",
      },
    },
  },
  plugins: [typography],
};

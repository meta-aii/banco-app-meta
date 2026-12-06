export default {
  content: ["./index.html", "./src/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        gilroy: [
          "Gilroy",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          '"Noto Sans"',
          "sans-serif",
          '"Apple Color Emoji"',
          '"Segoe UI Emoji"',
          '"Segoe UI Symbol"',
          '"Noto Color Emoji"',
        ],
      },
      colors: {
        brand: {
          yellow: {
            DEFAULT: "var(--brand-yellow)",
            hover: "var(--brand-yellow-hover)",
            soft: "var(--brand-yellow-soft)",
          },
          navy: {
            DEFAULT: "var(--brand-navy)",
            hover: "var(--brand-navy-hover)",
          },
          white: "var(--brand-white)",
          surface: "var(--brand-surface)",
          border: "var(--brand-border)",
          text: "var(--brand-text-main)",
          muted: "var(--brand-text-muted)",
          income: "var(--brand-income)",
          expense: "var(--brand-expense)",
          warning: "var(--brand-warning)",
        },
      },
    },
  },
  plugins: [],
};
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        whatsapp: {
          green: "#25D366",
          "green-dark": "#128C7E",
          "green-darker": "#075E54",
          teal: "#00BFA5",
          "teal-light": "#DCF8C6",
          "bg-primary": "#111B21",
          "bg-secondary": "#202C33",
          "bg-tertiary": "#2A3942",
          "bg-chat": "#0B141A",
          "text-primary": "#E9EDEF",
          "text-secondary": "#8696A0",
          "text-muted": "#667781",
          border: "#313D45",
          "sent-msg": "#005C4B",
          "received-msg": "#202C33",
          "input-bg": "#2A3942",
          "hover-bg": "#2A3942",
        },
      },
      spacing: {
        sidebar: "420px",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: { roma: { wine: "#650d1b", deep: "#26050b", gold: "#f2bd35", cream: "#f7f3ed" } },
    boxShadow: { editorial: "0 18px 55px rgba(38,5,11,.12)" },
    fontFamily: { sans: ["var(--font-inter)", "Arial", "sans-serif"], display: ["var(--font-oswald)", "Impact", "sans-serif"] }
  }},
  plugins: []
};
export default config;

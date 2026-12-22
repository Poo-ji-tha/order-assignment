/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  tailwind.config.ts file - Tailwind CSS settings - colours, fonts and files to scan
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}", // 👈 ADD THIS if needed
  ],

  theme: {
    extend: {
      fontFamily: {
        outfit: ["Outfit", "sans-serif"],
      },
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        surface2: "var(--surface2)",
        surface3: "var(--surface3)",

        border: "var(--border)",
        border2: "var(--border2)",

        accent: "var(--accent)",
        accent2: "var(--accent2)",
        accent3: "var(--accent3)",

        warn: "var(--warn)",
        danger: "var(--danger)",

        text: "var(--text)",
        text2: "var(--text2)",
        text3: "var(--text3)",

        teal: "var(--teal)",
        amber: "var(--amber)",
        purple: "var(--purple)",
        pink: "var(--pink)",
        // green: "var(--green)",
        blue: "var(--blue)",
      },

      borderRadius: {
        DEFAULT: "var(--radius)",
        sm: "var(--radius-sm)",
      },

      spacing: {
        sidebar: "var(--sidebar-w)",
        header: "var(--header-h)",
      },
    },
  },

  plugins: [],
};

export default config;

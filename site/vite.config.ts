import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site is served from the custom domain `helo.goodmanners.services`
// (see public/CNAME), so the base path is the domain root.
export default defineConfig({
  plugins: [react()],
  base: "/",
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2022",
  },
});

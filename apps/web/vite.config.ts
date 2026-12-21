import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "/",
  build: {
    manifest: "manifest.json",
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});

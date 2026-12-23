import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The Python server serves the built files, so the application starts with one command
  build: { outDir: "../src/api/static", emptyOutDir: true, chunkSizeWarningLimit: 700 },
  // While developing, the pages come from Vite and the data from the Python server
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});

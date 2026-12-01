import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({command}) => ({
  base: command === "build" ? "/static/web/" : "/",
  plugins: [react()],
  build: {license: true},
  server: {
    host: "127.0.0.1",
    strictPort: true,
    proxy: {
      "/api/": {
        target: process.env.RADAR_BACKEND_URL || "http://127.0.0.1:8000",
        // Django checks Origin against Host for CSRF.
        changeOrigin: false,
      },
    },
  },
}));

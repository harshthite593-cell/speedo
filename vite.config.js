import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.VITE_API_TARGET || "http://127.0.0.1:5000";
const proxy = {
  "/api": {
    target: apiTarget,
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy,
  },
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
    proxy,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("/three/")) return "three";
          if (id.includes("firebase") || id.includes("@firebase")) return "firebase";
          if (id.includes("leaflet") || id.includes("react-leaflet")) return "maps";
          if (id.includes("chart.js")) return "charts";
          if (id.includes("react-router")) return "router";
          if (id.includes("/react/") || id.includes("/react-dom/") || id.includes("/scheduler/")) {
            return "react";
          }
          return "vendor";
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    css: false,
    include: [
      "src/**/*.test.{js,jsx}",
      "backend/**/*.test.{js,cjs}",
      "*.test.js",
    ],
    exclude: ["node_modules/**", "dist/**", "firestore.rules.test.js"],
  },
});

import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, type CommonServerOptions } from "vite";
import Pages from "vite-plugin-pages";

import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const dockerComposeProxy: CommonServerOptions["proxy"] = {
  "/api/v1/payments": {
    target: process.env.VITE_PAYMENT_API_URL || "http://127.0.0.1:8005",
    changeOrigin: true,
  },
  "/api": {
    target: "http://host.docker.internal:80",
    changeOrigin: true,
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    Pages({
      dirs: "src/pages",
      importMode: (filepath) =>
        filepath.includes("docs.tsx") ? "async" : "sync",
    }),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "lucide-react",
      "cmdk",
      "class-variance-authority",
      "cn",
    ],
  },
  server: {
    allowedHosts: true,
    proxy: dockerComposeProxy,
  },
  preview: {
    proxy: dockerComposeProxy,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});

import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, type CommonServerOptions } from "vite";
import Pages from "vite-plugin-pages";

import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const dockerComposeProxy: CommonServerOptions["proxy"] = {
  "/api": {
    target: process.env.VITE_API_PROXY_TARGET ?? "http://localhost:80",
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
  server: { proxy: dockerComposeProxy },
  preview: {
    proxy: dockerComposeProxy,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});

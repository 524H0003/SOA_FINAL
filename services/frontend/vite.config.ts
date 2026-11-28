import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, type CommonServerOptions, type Plugin } from "vite";
import Pages from "vite-plugin-pages";

import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

/** In-memory dev-server endpoint so phone and laptop share state over Ngrok. */
function devStateSyncPlugin(): Plugin {
  let latestState: string | null = null;
  let version = 0;
  return {
    name: "dev-state-sync",
    /** Configures the Vite development server. */
    configureServer(server) {
      server.middlewares.use("/api/dev-state", (req, res, next) => {
        if (req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              version,
              state: latestState ? JSON.parse(latestState) : null,
            }),
          );
          return;
        }
        if (req.method === "POST") {
          const chunks: Buffer[] = [];
          req.on("data", (chunk: Buffer) => chunks.push(chunk));
          req.on("end", () => {
            const body = Buffer.concat(chunks).toString("utf8").trim();
            if (body.length > 0) {
              try {
                JSON.parse(body);
                latestState = body;
                version += 1;
              } catch {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false }));
                return;
              }
            }
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true, version }));
          });
          return;
        }
        next();
      });
    },
  };
}

const dockerComposeProxy: CommonServerOptions["proxy"] = {
  "/api/v1/payments": {
    target: process.env.VITE_PAYMENT_API_URL || "http://127.0.0.1:8004",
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
    devStateSyncPlugin(),
    react(),
    tailwindcss(),
    Pages({
      dirs: "src/pages",
      importMode: (filepath) =>
        filepath.includes("docs.tsx") ? "async" : "sync",
      onRoutesGenerated: (routes) =>
        routes.flatMap((route) => {
          if (
            (route.path === "ops" || route.path === "/ops") &&
            Array.isArray(route.children)
          ) {
            return route.children;
          }
          if (typeof route.path === "string") {
            return [
              { ...route, path: route.path.replace(/^(\/?)ops\//, "$1") },
            ];
          }
          return [route];
        }),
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

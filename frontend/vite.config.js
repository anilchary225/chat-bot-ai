import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const buildId = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || `local-${Date.now()}`;

function serveLegalPages(server) {
  server.middlewares.use((request, _response, next) => {
    const page = request.url?.match(/^\/(privacy|terms|data-deletion)\/?(\?.*)?$/);
    if (page && (request.method === "GET" || request.method === "HEAD")) {
      request.url = `/${page[1]}.html${page[2] ?? ""}`;
    }
    next();
  });
}

function deploymentVersion() {
  const body = JSON.stringify({ buildId });
  return {
    name: "zenoxi-deployment-version",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split("?")[0] !== "/version.json") return next();
        response.statusCode = 200;
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.setHeader("Cache-Control", "no-store, max-age=0, must-revalidate");
        response.end(body);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "version.json", source: body });
    },
  };
}

export default defineConfig({
  define: { __ZENOXI_BUILD_ID__: JSON.stringify(buildId) },
  plugins: [
    react(),
    deploymentVersion(),
    {
      name: "zenoxi-legal-pages",
      configureServer: serveLegalPages,
      configurePreviewServer: serveLegalPages,
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        notFound: fileURLToPath(new URL("./404.html", import.meta.url)),
      },
    },
  },
  server: { host: "127.0.0.1", port: 5173 }
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Vite builds the admin/app SPA (web/app.html). The static public site is
// generated afterwards by scripts/build-site.tsx into the same dist/ folder.
export default defineConfig({
  plugins: [react()],
  root: "web",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    // Written to dist/.vite/manifest.json; scripts/build-site.tsx reads the
    // island entry from it and then removes the folder.
    manifest: true,
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL("./web/app.html", import.meta.url)),
        island: fileURLToPath(new URL("./web/site/island.tsx", import.meta.url)),
      },
    },
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8787",
    },
  },
});

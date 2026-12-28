import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Separate loopback server without the application's API proxies.
export default defineConfig({
  server: { host: "127.0.0.1", port: 5197, strictPort: true },
  cacheDir: "node_modules/.vite-demo",
  plugins: [
    react(),
    {
      name: "local-shell-demo",
      apply: "serve",
      transformIndexHtml: {
        order: "pre",
        handler(html, { filename }) {
          if (filename.includes("/src/modules/")) return html;
          return html
            .replace("<title>", "<title>Локальное демо · ")
            .replace('src="/src/app/main.tsx"', 'src="/demo/main.ts"');
        },
      },
    },
  ],
});

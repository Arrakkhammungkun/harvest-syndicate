import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

export default defineConfig({
  root: "src/client",
  publicDir: "../../public",
  plugins: [preact()],
  build: { outDir: "../../dist/client", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:2567", "/ws": { target: "ws://localhost:2567", ws: true } } },
});

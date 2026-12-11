import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

export default defineConfig({
  root: "src/client",
  publicDir: "../../public", // runtime assets อยู่ที่ public/game/ (ดู README ในโฟลเดอร์)
  plugins: [preact()],
  build: { outDir: "../../dist/client", emptyOutDir: true },
  // คง Host เดิม (localhost:5173) → server เลือก redirect URI ของ Google Login เป็นที่อยู่ที่ผู้เล่นเปิดอยู่ (#37)
  server: { proxy: { "/api": { target: "http://localhost:2567", changeOrigin: false } } },
});

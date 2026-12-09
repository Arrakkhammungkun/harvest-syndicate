import { defineConfig } from "drizzle-kit";

try { process.loadEnvFile(); } catch { /* ไม่มี .env — ใช้ค่า default */ }

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "postgres://harvest:harvest@localhost:5432/harvest" },
});

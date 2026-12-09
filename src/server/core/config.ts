import { z } from "zod";

try { process.loadEnvFile(); } catch { /* ไม่มี .env — ใช้ค่า default */ }

export const config = z.object({
  PORT: z.coerce.number().default(2567),
  DATABASE_URL: z.string().default("postgres://harvest:harvest@localhost:5432/harvest"),
  WORLD_EPOCH: z.string().default("2026-01-01T00:00:00Z"),
}).parse(process.env);

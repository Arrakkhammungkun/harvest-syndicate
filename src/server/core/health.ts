import { sql } from "drizzle-orm";
import type { Router } from "express";
import type { Database } from "../db/types.js";

/**
 * `GET /health` (#43) — ให้ตัวคุม process/คนดูแลเช็กว่า server ยังดีอยู่
 * 200 = พร้อม · 503 = DB ไม่ตอบ หรือกำลังปิดตัว (หยุดส่งผู้เล่นใหม่มา)
 * ไม่บอกรายละเอียดภายใน (ชื่อ host/เวอร์ชัน/error) — แค่สถานะ
 */
export interface HealthDeps {
  db: () => Database;
  isShuttingDown: () => boolean;
  startedAt: number;
  now?: () => number;
  /** ให้ DB ตอบภายในกี่ ms (ค่าเทคนิค) */
  dbTimeoutMs?: number;
}

export function healthRoute(r: Router, deps: HealthDeps) {
  const now = deps.now ?? Date.now;
  r.get("/health", async (_req, res) => {
    const dbUp = await Promise.race([
      deps.db().execute(sql`select 1`).then(() => true, () => false),
      new Promise<boolean>((ok) => setTimeout(() => ok(false), deps.dbTimeoutMs ?? 2000).unref()),
    ]);
    const shuttingDown = deps.isShuttingDown();
    const ok = dbUp && !shuttingDown;
    res.status(ok ? 200 : 503).json({ ok, db: dbUp ? "up" : "down", shuttingDown, uptimeSec: Math.floor((now() - deps.startedAt) / 1000) });
  });
}

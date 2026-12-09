import { economyLedger, telemetryEvents } from "../db/schema/index.js";
import type { Tx } from "./tx.js";

/** ทุกการเปลี่ยนเงินต้องเรียกตัวนี้ใน Tx เดียวกับการเปลี่ยนยอดจริง (AGENTS.md ข้อ 5) */
export async function recordLedger(tx: Tx, e: { playerId: number | null; delta: number; reason: string }) {
  await tx.insert(economyLedger).values(e);
}

/** เหตุการณ์สำหรับรายงาน Meta รายสัปดาห์ — ส่ง tx ถ้าต้องให้ commit พร้อมธุรกรรมหลัก */
export async function logEvent(tx: Tx, e: { type: string; playerId?: number | null; payload?: unknown }) {
  await tx.insert(telemetryEvents).values({ type: e.type, playerId: e.playerId ?? null, payload: e.payload ?? null });
}

import { BALANCE } from "../shared/balance-config.js";

/** นาฬิกาโลกเก็บใน RAM (ไม่ใช้ Redis) — ยึดเวลาจริงจากจุดเริ่ม epoch เพื่อ restart แล้วไม่เพี้ยน */
const EPOCH = Date.parse(process.env.WORLD_EPOCH ?? "2026-01-01T00:00:00Z");

export function worldDay(now = Date.now()): number {
  return Math.floor((now - EPOCH) / (BALANCE.gameDayRealMinutes * 60_000));
}

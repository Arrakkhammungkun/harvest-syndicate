import { BALANCE } from "../../../shared/balance-config.js";
import { config } from "../../core/config.js";

/** นาฬิกาโลกคำนวณจาก epoch ไม่ต้องเก็บสถานะ — restart แล้วไม่เพี้ยน (docs/14) */
const EPOCH = Date.parse(config.WORLD_EPOCH);

export function worldDay(now = Date.now()): number {
  return Math.floor((now - EPOCH) / (BALANCE.gameDayRealMinutes * 60_000));
}

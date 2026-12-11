import { BALANCE } from "./balance-config.js";

/**
 * เพดานโดนขโมยต่อฟาร์ม (D1 · มติ docs/core/14 "Damage Cap" — ฐานเคาะ 2026-12-11)
 * นับเป็นจำนวนต้น: ขโมยต้นถัดไปได้ไหม เมื่อ `ready` = ต้นที่สุกพร้อมเก็บตอนนี้ · `stolen` = ต้นที่โดนขโมยสำเร็จในหน้าต่าง
 * ได้ถ้า stolen < ⌊ratio × (ready + stolen)⌋ (ปัดลง → สุกไม่ถึง 4 ต้นขโมยไม่ได้)
 */
export const theftCapAllows = (ready: number, stolen: number, ratio: number = BALANCE.theft.farmDamageCapRatio) =>
  stolen < Math.floor(ratio * (ready + stolen));

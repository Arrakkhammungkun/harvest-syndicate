import { db } from "../db/index.js";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * ธุรกรรมกลาง: ทุก Domain ที่แตะเงิน/ของ/ที่ดินต้องผ่านตัวนี้ (docs/19)
 * - แถวที่แย่งกัน (ตลาด, ประมูล, จำนำ) ให้ใช้ .for("update") ใน query
 * - retry เมื่อ deadlock/serialization failure
 */
export async function withTx<T>(fn: (tx: Tx) => Promise<T>, retries = 3): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.transaction(fn);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if ((code === "40P01" || code === "40001") && attempt < retries) continue;
      throw e;
    }
  }
}

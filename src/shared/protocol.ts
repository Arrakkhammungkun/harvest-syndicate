import { z } from "zod";

/**
 * สัญญา Client ↔ Server จุดเดียว (มติ docs/tech/19 ข้อ 0.7 · issue #39)
 *
 * - Client ส่ง message ชื่อ `<module>.<action>` + ซองข้อมูล `{ reqId, data }`
 * - Server ตอบ `ack` ทุกคำสั่ง: `{ reqId, name, ok, code? }` — `code` เป็น enum เท่านั้น
 *   ไม่ส่งข้อความ error ดิบ (FE แปล code เป็นข้อความเอง)
 * - Client ส่งแค่ "เจตนา" — server ตรวจระยะ/Stamina/cooldown เอง
 * - เพิ่ม message ใหม่: เพิ่มใน `ClientMessages` ด้านล่าง แล้วให้โมดูลฝั่ง server ใช้ schema จากที่นี่
 */

// ---------- ตัวช่วย Zod สำหรับตัวเลข (int, ไม่ติดลบ, มีขอบเขตเสมอ) ----------

/** จำนวนเต็มไม่ติดลบ ต้องระบุเพดานทุกครั้ง (กันส่งค่ามหาศาล/ทศนิยม/NaN) */
export const uint = (max: number) => z.number().int().min(0).max(max);
/** จำนวนเต็มตั้งแต่ 1 ขึ้นไป (เช่น จำนวนชิ้น) */
export const posInt = (max: number) => z.number().int().min(1).max(max);

/** reqId ที่ client ตั้งเอง ใช้จับคู่ ack — วนกลับได้ ไม่ต้องไม่ซ้ำตลอดไป */
export const ReqId = uint(0xffff_ffff);

/** ซองข้อมูลทุก message จาก client */
export const envelope = <T extends z.ZodType>(data: T) => z.object({ reqId: ReqId, data }).strict();

// ---------- รหัสผลลัพธ์ ----------

/**
 * รหัสใน ack — โมดูลเพิ่มรหัสของตัวเองที่นี่ (ขึ้นต้นด้วย id โมดูล เช่น "farming.not_tilled")
 * ห้ามใส่ข้อความ/ตัวเลขลงในรหัส
 */
export const AckCode = z.enum([
  "invalid_payload", //   รูปแบบผิด (Zod ไม่ผ่าน / ไม่มีซอง)
  "unknown_message", //   ชื่อ message ไม่มีในระบบ
  "rate_limited", //      ส่งถี่เกิน (ไม่ประมวลผล)
  "busy", //              คิวคำสั่งของผู้เล่นคนนี้เต็ม
  "not_allowed", //       ทำไม่ได้ในสถานะนี้ (ใช้ทั่วไป)
  "internal_error", //    server พัง — รายละเอียดอยู่ใน log ฝั่ง server เท่านั้น
  "ledger.insufficient_funds", // เงินไม่พอ (db/ledger.ts)
  // --- ทำฟาร์ม (#76) ---
  "farm.cooldown", //           กดถี่กว่าคูลดาวน์ Action (BALANCE.actions)
  "farm.out_of_range", //       ไม่ใช่ช่องตรงหน้า (รดน้ำ: หรือช่องที่ยืน)
  "farm.no_permission", //      ไม่ใช่แปลงของตัวเอง
  "farm.invalid_tile", //       ช่องทำแบบนี้ไม่ได้ (ไม่ใช่ที่ดิน/ทึบ/พรวนแล้ว/ยังไม่พรวน/มีพืช/ไม่มีพืช)
  "farm.invalid_item", //       ไอเทมใช้กับคำสั่งนี้ไม่ได้ (เช่น หว่านของที่ไม่ใช่เมล็ด, ปุ๋ยที่ยังไม่เปิด)
  "farm.no_item", //            ไม่มีไอเทมนั้นในกระเป๋า
  "farm.already_fertilized", // ช่องนี้ใส่ปุ๋ยรอบปลูกนี้แล้ว
  "farm.not_enough_stamina", // Stamina ไม่พอ
  "farm.not_ready", //          พืชยังไม่สุก
  "farm.backpack_full", //      กระเป๋าเต็ม เก็บเกี่ยวไม่ได้ (ไม่มีอะไรเปลี่ยน)
]);
export type AckCode = z.infer<typeof AckCode>;

// ---------- บัญชี/ล็อกอิน (#37) — HTTP `/api/auth/*`, `/api/character` ตอบ `{ ok, code? }` ----------

/** รหัสผลของ API บัญชี (HTTP) — client แปลเป็นข้อความเอง */
export const AccountCode = z.enum([
  "account.unauthenticated", //      ยังไม่ล็อกอิน / session หมดอายุ
  "account.bad_origin", //           เรียกจากเว็บที่ไม่ได้อยู่ในรายการ AUTH_ALLOWED_ORIGINS
  "account.google_not_configured", // server ยังไม่ได้ตั้ง GOOGLE_CLIENT_ID/SECRET
  "account.google_failed", //        ล็อกอิน Google ไม่สำเร็จ (state ผิด/หมดเวลา/แลก code ไม่ได้)
  "account.has_character", //        บัญชีนี้มีตัวละครแล้ว (1 บัญชี = 1 ตัวละคร)
  "account.no_character", //         ยังไม่มีตัวละคร (ต้องสร้างก่อนเข้าเกม)
  "account.invalid_name", //         ชื่อผิดรูปแบบ/ยาวสั้นเกิน
  "account.name_taken", //           ชื่อซ้ำกับคนอื่น
  "account.has_debt", //             ลบไม่ได้: ยังมีบิลค้าง
  "account.in_jail", //              ลบไม่ได้: ติดคุก
  "account.delete_cooldown", //      เพิ่งลบตัวละครไป ต้องรอก่อนลบอีก
  "invalid_payload",
]);
export type AccountCode = z.infer<typeof AccountCode>;

export const CharacterCreate = z.object({ name: z.string() }).strict();

/**
 * close code ตอน server ตัดการเชื่อมต่อห้อง (WebSocket 4000–4999)
 * - `replaced`: บัญชีเดียวกันเข้าจากแท็บ/เครื่องอื่น → อันเก่าถูกเตะ (มติ 19 ข้อ 0.4) อย่าต่อกลับเอง
 * - `characterDeleted`: ตัวละครถูกลบ
 * join ไม่ผ่าน (ยังไม่ล็อกอิน/ยังไม่มีตัวละคร) → `joinOrCreate` reject พร้อม code 4401/4403
 */
export const CloseCode = { replaced: 4100, characterDeleted: 4101 } as const;
export const JoinErrorCode = { unauthenticated: 4401, noCharacter: 4403, badOrigin: 4400 } as const;

/** คำตอบมาตรฐานทุกคำสั่ง · `reqId` เป็น null เมื่ออ่าน reqId จากซองไม่ได้ */
export const Ack = z.object({
  reqId: ReqId.nullable(),
  name: z.string(),
  ok: z.boolean(),
  code: AckCode.optional(),
});
export type Ack = z.infer<typeof Ack>;

/** ชื่อ message ฝั่ง server → client */
export const ServerMessages = { ack: "ack" } as const;

// ---------- message จาก client (รวมทุกโมดูลไว้ที่นี่) ----------

/** เพดานพิกัดช่องในแมป (กันค่ามหาศาล — ไม่ใช่ค่าเกม) */
export const MAP_MAX_TILES = 1023;
/** id ไอเทม เช่น `seed.spring.fast`, `fertilizer.compost` */
export const ItemId = z.string().max(64).regex(/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/);
const Tile = { tileX: uint(MAP_MAX_TILES), tileY: uint(MAP_MAX_TILES) };

/**
 * ทะเบียน message จาก client: ชื่อ → schema ของ `data`
 * ตอนนี้มีแค่ `dev.*` (ไว้ลองบนเครื่อง) — โมดูลจริงตัวแรก (movement/farming) เพิ่มที่นี่
 * ตัวอย่าง: `"farming.till": z.object({ tx: uint(MAP_MAX), ty: uint(MAP_MAX) })`
 */
export const ClientMessages = {
  /** เดิน: ส่งแค่ทิศ (-1/0/1) ตอนทิศเปลี่ยน — server ขยับเองทุก tick 20 Hz (docs/tech/19 ข้อ 0.7) */
  "movement.move": z.object({ dx: z.union([z.literal(-1), z.literal(0), z.literal(1)]), dy: z.union([z.literal(-1), z.literal(0), z.literal(1)]) }).strict(),
  /** ทำฟาร์ม (#76): ส่งช่องเป้าหมาย — server ตรวจว่าเป็นช่องตรงหน้าจริง (รดน้ำ: หรือช่องที่ยืน) */
  "farm.till": z.object(Tile).strict(),
  "farm.water": z.object(Tile).strict(),
  "farm.plant": z.object({ ...Tile, itemId: ItemId }).strict(),
  "farm.fertilize": z.object({ ...Tile, itemId: ItemId }).strict(),
  "farm.harvest": z.object(Tile).strict(),
  // --- dev เท่านั้น (ปิดเมื่อ NODE_ENV=production) — ใช้ลอง protocol บนเครื่อง: `pnpm try:protocol` ---
  "dev.echo": z.object({ n: uint(1000) }).strict(),
  "dev.fail": z.object({}).strict(),
  "dev.spend": z.object({ amount: posInt(1000) }).strict(),
} satisfies Record<string, z.ZodType>;
export type ClientMessageName = keyof typeof ClientMessages;

/** ชื่อ message ต้องเป็น `<module>.<action>` ตัวพิมพ์เล็ก */
export const MESSAGE_NAME = /^[a-z][a-z0-9]*\.[a-z][a-zA-Z0-9]*$/;

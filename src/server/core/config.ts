import { z } from "zod";

try { process.loadEnvFile(); } catch { /* ไม่มี .env — ใช้ค่า default */ }

export const config = z.object({
  PORT: z.coerce.number().default(2567),
  DATABASE_URL: z.string().default("postgres://harvest:harvest@localhost:5432/harvest"),
  /** ใช้ครั้งเดียวตอนสร้างโลกใหม่ (DB ว่าง) — ปกติไม่ต้องตั้ง: ใช้เวลาตัดรอบ 04:00 ล่าสุด · หลังจากนั้นอ่านจาก world_meta */
  WORLD_EPOCH: z.string().datetime({ offset: true }).optional(),
  // เดิน (#38) — ⚠️ ความเร็ว/กล่องชนยังไม่เคาะ: ค่าชั่วคราวให้ลองบนเครื่อง [จูน] ตอน playtest แล้วย้ายเข้า BALANCE เมื่อเคาะ
  MOVE_SPEED_TILES_PER_SEC: z.coerce.number().positive().default(4),
  MOVE_HITBOX_W_PX: z.coerce.number().positive().default(20),
  MOVE_HITBOX_H_PX: z.coerce.number().positive().default(12),
  /** แมป/จุดเกิดของผู้เล่นใหม่ (dev ไม่ตั้ง = dev-sandbox) */
  START_ZONE: z.string().optional(),
  START_SPAWN: z.string().default("start"),
  /** หลุดเน็ตแล้วรอกลับเข้าห้องได้กี่วินาที (ตัวละครค้างในโลก ขยับไม่ได้) [จูน] */
  RECONNECT_SECONDS: z.coerce.number().int().min(0).default(30),
  SCHEDULER_TICK_SECONDS: z.coerce.number().int().min(1).default(30),
  // ขีดจำกัดทางเทคนิค (กัน spam/payload ยักษ์ — ไม่ใช่ค่าบาลานซ์เกม) [จูน] ตามที่วัดจริง
  WS_MAX_PAYLOAD_BYTES: z.coerce.number().int().min(256).default(4096),
  CMD_RATE_PER_SEC: z.coerce.number().positive().default(20),
  CMD_BURST: z.coerce.number().int().min(1).default(40),
  CMD_QUEUE_MAX: z.coerce.number().int().min(1).default(16),
  /** รูปแบบ log (#43): json (production ค่าเริ่ม) / pretty (dev ค่าเริ่ม) — อ่านใน core/log.ts */
  LOG_FORMAT: z.enum(["json", "pretty"]).optional(),
  /** ปิด server: รอผู้เล่นออก + งานตามรอบจบได้นานสุดกี่วินาที แล้วบังคับปิด (ค่าเทคนิค) */
  SHUTDOWN_TIMEOUT_SECONDS: z.coerce.number().positive().default(10),
}).parse(process.env);

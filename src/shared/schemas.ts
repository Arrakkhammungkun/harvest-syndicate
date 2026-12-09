import { z } from "zod";

export const MoveInput = z.object({ x: z.number(), y: z.number() });
export type MoveInput = z.infer<typeof MoveInput>;

/** รูปแบบคำตอบมาตรฐานที่ server ส่งกลับทุกคำสั่ง (FE ใช้แสดงเหตุผลปฏิเสธ) */
export const Ack = z.object({ name: z.string(), ok: z.boolean(), error: z.string().optional() });
export type Ack = z.infer<typeof Ack>;

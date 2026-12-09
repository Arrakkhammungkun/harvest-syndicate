import { pgTable, serial, text, integer, bigint, timestamp, jsonb, index } from "drizzle-orm/pg-core";

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  cash: bigint("cash", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** ทุกการเข้า-ออกของเงินต้องมีแถวที่นี่ (ใช้ตรวจเงินเฟ้อ + กัน alt-account Q4) */
export const economyLedger = pgTable("economy_ledger", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => players.id),
  delta: bigint("delta", { mode: "number" }).notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("ledger_player_idx").on(t.playerId, t.createdAt)]);

/** เหตุการณ์สำหรับสรุป meta รายสัปดาห์ */
export const telemetryEvents = pgTable("telemetry_events", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  playerId: integer("player_id"),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("telemetry_type_idx").on(t.type, t.createdAt)]);

/** กันงานตามรอบ (บิล 24 ชม., ฟื้นราคา) รันซ้ำ/ตกหล่นหลัง restart */
export const schedulerState = pgTable("scheduler_state", {
  job: text("job").primaryKey(),
  lastRunAt: timestamp("last_run_at").notNull(),
});

/** กัน Client ส่งคำสั่งที่เปลี่ยนทรัพย์สินซ้ำ (ขาย/ซื้อ/โอน) */
export const idempotencyKeys = pgTable("idempotency_keys", {
  key: text("key").primaryKey(),
  playerId: integer("player_id"),
  result: jsonb("result"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

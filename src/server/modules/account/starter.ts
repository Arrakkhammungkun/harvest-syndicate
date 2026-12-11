import { and, eq } from "drizzle-orm";
import { BALANCE } from "../../../shared/balance-config.js";
import { seedItemId, toolItemId, WOOD_TOOL_SET, type Season } from "../../../shared/items.js";
import { changeCash } from "../../db/ledger.js";
import { economyLedger, inventoryItems } from "../../db/schema/index.js";
import type { Tx } from "../../db/types.js";

/**
 * ชุดเริ่มต้นตอนสร้างตัวละคร (#78 · มติ #64, docs/core/14 ข้อ 1.1)
 * - เครื่องมือไม้ครบชุด (`WOOD_TOOL_SET` 1 ชิ้น/ช่อง) + เมล็ดช่อง `BALANCE.starter.seedSlot` ของ **ฤดูตอนสร้าง** × `seedCount` + เงิน `coins`
 * - แจกแปลงว่างในแมปเริ่มต้น (เต็ม = ไม่ได้แปลง แต่ยังสร้างตัวละครได้)
 * - ทำใน Tx เดียวกับการสร้างตัวละคร · แจกซ้ำไม่ได้ (กุญแจ `starter:<playerId>` ใน ledger)
 * - ลบตัวละครแล้วสร้างใหม่ = playerId ใหม่ = ได้ชุดใหม่ (ของเก่าลบไปพร้อมตัวละคร) ตามมติลบตัวละคร (#37)
 * - ของตั้งต้นห้ามโอน/ขาย **ยังไม่เคาะ** → ไม่ล็อก
 */
export interface StarterDeps {
  /** ฤดู ณ เวลาที่สร้างตัวละคร */
  seasonAt: (nowMs: number) => Season;
  /** แจกแปลงใน Tx เดียวกัน (farm.assignPlotTx) */
  assignPlot: (tx: Tx, playerId: number, zone: string) => Promise<string | null>;
  zone: string;
}

export interface StarterResult { granted: boolean; plot: string | null; seedItemId: string }

export const starterKey = (playerId: number) => `starter:${playerId}`;

export async function grantStarterKit(tx: Tx, deps: StarterDeps, playerId: number, nowMs: number): Promise<StarterResult> {
  const seed = seedItemId(deps.seasonAt(nowMs), BALANCE.starter.seedSlot);
  const plot = await deps.assignPlot(tx, playerId, deps.zone); // มีแปลงแล้ว = คืนแปลงเดิม (เรียกซ้ำได้)

  const [already] = await tx.select({ id: economyLedger.id }).from(economyLedger).where(and(eq(economyLedger.playerId, playerId), eq(economyLedger.idempotencyKey, starterKey(playerId))));
  if (already) return { granted: false, plot, seedItemId: seed };

  await changeCash(tx, { playerId, delta: BALANCE.starter.coins, reason: "starter.kit", refType: "player", refId: String(playerId), idempotencyKey: starterKey(playerId) });
  const at = new Date(nowMs);
  const items = [
    ...WOOD_TOOL_SET.map((k) => ({ itemId: toolItemId(k), qty: 1 })),
    { itemId: seed, qty: BALANCE.starter.seedCount },
  ];
  await tx.insert(inventoryItems).values(items.map((it, slot) => ({ playerId, container: "backpack" as const, slot, ...it, star: null, agedAt: at, movedAt: at })));
  return { granted: true, plot, seedItemId: seed };
}

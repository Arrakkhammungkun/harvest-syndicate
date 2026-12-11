import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { BALANCE } from "../../../shared/balance-config.js";
import type { CastEnded, RaidAlert, RaidEnded } from "../../../shared/protocol.js";
import type { Facing } from "../../../shared/tilemap.js";
import { absenceSummary } from "../../db/events.js";
import { createMemoryDb } from "../../db/memory-db.js";
import { accounts, farmTiles, inventoryItems, players, theftEvents, weatherDays } from "../../db/schema/index.js";
import type { Database } from "../../db/types.js";
import { createFarm, type FarmAction } from "../farm/service.js";
import { standInFarmRules } from "../farm/stand-in-rules.js";
import { loadMaps } from "../movement/maps.js";
import { lastCutoff } from "../world/clock.js";
import { createTheft, type TheftBody } from "./service.js";

// dev-sandbox: แปลง "1" = ช่อง x 1–6, y 5–8 (โจร) · แปลง "2" = ช่อง x 13–18, y 9–11 (เหยื่อ)
const maps = loadMaps(undefined, { includeDev: true });
const TILE = 32;
const EPOCH = lastCutoff(Date.UTC(2026, 11, 10, 0, 0));
const MIN = 60_000, H = 60 * MIN;
const CAST = BALANCE.theft.castSecondsCrop * 1000;
const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
/** ยืนให้ช่องตรงหน้า = (tx, ty) */
const facingTo = (tx: number, ty: number, facing: Facing = "up"): TheftBody => {
  const [dx, dy] = DIR[facing];
  return { zone: "dev-sandbox", x: (tx - dx) * TILE + TILE / 2, y: (ty - dy + 1) * TILE, facing };
};

let db: Database, close: () => Promise<void>;
let thief: number, victim: number, thief2: number;
let farm: ReturnType<typeof createFarm>;
let theft: ReturnType<typeof createTheft>;
let now: number;
let sent: { to: number; type: string; p: RaidAlert | RaidEnded | CastEnded }[];
const bodies = new Map<number, TheftBody | null>();

const code = (p: Promise<unknown>) => p.then(() => "ok", (e) => e.code ?? String(e));
const farmAct = (playerId: number, action: FarmAction, tx: number, ty: number, itemId?: string) => {
  now += BALANCE.actions.cooldownSeconds * 1000;
  return farm.act(db, action, { playerId, body: facingTo(tx, ty), tileX: tx, tileY: ty, itemId }, now);
};
/** เหยื่อปลูกผักช่องเร็วตามช่องที่ให้ แล้วเดินเวลาจนสุก */
async function ripe(cols: number[], row = 10) {
  await db.insert(inventoryItems).values({ playerId: victim, container: "backpack", slot: 0, itemId: "seed.spring.fast", qty: cols.length });
  for (const x of cols) {
    await farmAct(victim, "till", x, row);
    await farmAct(victim, "water", x, row);
    await farmAct(victim, "plant", x, row, "seed.spring.fast");
  }
  now += BALANCE.crops.slots.fast.growRealMinutes * MIN + MIN;
}
const steal = (playerId: number, tx: number, ty = 10, body = facingTo(tx, ty)) => {
  now += BALANCE.actions.cooldownSeconds * 1000;
  bodies.set(playerId, body);
  return theft.start(db, { playerId, body, tileX: tx, tileY: ty }, now);
};
/** เดินเวลาแล้วรันงานที่ tick คืนมา (แทนคิวของห้อง) */
async function tickAt(t: number) {
  now = t;
  for (const j of theft.tick(now, (id) => bodies.get(id) ?? null)) await j.run(db);
}
const events = () => db.select().from(theftEvents).orderBy(theftEvents.id);
const bag = (p: number) => db.select().from(inventoryItems).where(and(eq(inventoryItems.playerId, p), eq(inventoryItems.container, "backpack")));
const stamina = async (p: number) => (await db.select().from(players).where(eq(players.id, p)))[0]!.stamina;
const tile = async (tx: number, ty: number) =>
  (await db.select().from(farmTiles).where(and(eq(farmTiles.zone, "dev-sandbox"), eq(farmTiles.tx, tx), eq(farmTiles.ty, ty))))[0];

beforeAll(async () => ({ db, close } = await createMemoryDb()));
afterAll(() => close());
beforeEach(async () => {
  await db.delete(players);
  await db.delete(accounts);
  [{ id: thief }] = await db.insert(players).values({ name: "โจร" }).returning({ id: players.id });
  [{ id: victim }] = await db.insert(players).values({ name: "เจ้าของ" }).returning({ id: players.id });
  [{ id: thief2 }] = await db.insert(players).values({ name: "โจรสอง" }).returning({ id: players.id });
  // บัญชีเก่าพอผ่านเกณฑ์ Q4 (อายุบัญชี ≥ antiAlt.minAccountAgeHours)
  const old = new Date(EPOCH - 24 * H);
  await db.insert(accounts).values([thief, victim, thief2].map((playerId, i) => ({ googleSub: `g${i}`, playerId, createdAt: old })));
  farm = createFarm({ maps, rules: standInFarmRules(), world: { epoch: EPOCH, worldSeed: 1 } });
  expect(await farm.assignPlot(db, thief, "dev-sandbox")).toBe("1");
  expect(await farm.assignPlot(db, victim, "dev-sandbox")).toBe("2");
  sent = [];
  bodies.clear();
  theft = createTheft({
    maps, farm,
    notify: {
      raidAlert: (to, p) => sent.push({ to, type: "raidAlert", p }),
      raidEnded: (to, p) => sent.push({ to, type: "raidEnded", p }),
      castEnded: (to, p) => sent.push({ to, type: "castEnded", p }),
    },
  });
  now = EPOCH + H;
  await db.delete(weatherDays);
  await db.insert(weatherDays).values([0, 1, 2, 3].map((day) => ({ day, kind: "sunny" as const })));
});

describe("ร่ายสำเร็จ", () => {
  it("เริ่มร่าย: หัก Stamina ทันที + เตือนเจ้าของโดยไม่บอกตัวโจร · ครบ 20 วิได้ทั้งต้น", async () => {
    await ripe([13, 14, 15, 16]);
    const { endsAt } = await steal(thief, 13);
    expect(endsAt).toBe(now + CAST);
    expect(await stamina(thief)).toBe(BALANCE.stamina.max - BALANCE.stamina.cost.stealCast);
    expect(sent).toEqual([{ to: victim, type: "raidAlert", p: { zone: "dev-sandbox", plot: "2", tileX: 13, tileY: 10, endsAt } }]);

    await tickAt(endsAt - 1);
    expect(theft.isCasting(thief)).toBe(true); // ยังไม่ครบเวลา
    await tickAt(endsAt);
    expect(theft.isCasting(thief)).toBe(false);

    expect((await bag(thief)).map((r) => r.itemId)).toEqual(["crop.spring.fast"]);
    expect((await tile(13, 10))!.cropId).toBeNull(); // ผักหายจากแปลงเหยื่อ
    const ev = await events();
    expect(ev).toHaveLength(1); // 1 แถวต่อการร่าย 1 ครั้ง
    expect(ev[0]).toMatchObject({ thiefId: thief, victimId: victim, target: "crop", outcome: "success", itemId: "crop.spring.fast", qty: 1 });
    expect(ev[0]!.value).toBeGreaterThan(0);
    expect(sent.slice(1).map((s) => [s.to, s.type, (s.p as RaidEnded).outcome])).toEqual([
      [victim, "raidEnded", "success"],
      [thief, "castEnded", "success"],
    ]);
    // เจ้าของออฟไลน์อยู่ → เห็นใน Absence Summary ตอนกลับมา
    const sum = await absenceSummary(db, victim, new Date(EPOCH));
    expect(sum.theft.crop).toMatchObject({ times: 1, qty: 1 });
  });
});

describe("ยกเลิก", () => {
  it("ขยับห่างเป้าเกิน 1 ช่อง = ยกเลิก · Stamina ไม่คืน · ผักยังอยู่", async () => {
    await ripe([13, 14, 15, 16]);
    await steal(thief, 13);
    bodies.set(thief, facingTo(13, 10)); // ยังอยู่ที่เดิม
    await tickAt(now + 100);
    expect(theft.isCasting(thief)).toBe(true);
    bodies.set(thief, { ...facingTo(13, 10), y: 13 * TILE }); // ถอยลงไป 2 ช่อง
    await tickAt(now + 100);
    expect(theft.isCasting(thief)).toBe(false);
    expect((await events()).map((e) => e.outcome)).toEqual(["outOfRange"]);
    expect(await stamina(thief)).toBe(BALANCE.stamina.max - BALANCE.stamina.cost.stealCast);
    expect((await tile(13, 10))!.cropId).toBe("crop.spring.fast");
    expect(sent.at(-1)).toMatchObject({ to: thief, type: "castEnded", p: { outcome: "outOfRange" } });
  });

  it("ขยับในระยะ 1 ช่อง (ทแยงก็นับ 1) ยังร่ายต่อได้ · หลุดเน็ต/ออก = ยกเลิก", async () => {
    await ripe([13, 14, 15, 16]);
    await steal(thief, 13);
    bodies.set(thief, { ...facingTo(14, 10), facing: "left" }); // ยืนทแยงขวาล่าง
    await tickAt(now + 100);
    expect(theft.isCasting(thief)).toBe(true);
    bodies.set(thief, { ...facingTo(13, 10), away: true });
    await tickAt(now + 100);
    expect((await events()).map((e) => e.outcome)).toEqual(["outOfRange"]);
  });

  it("ปล่อยปุ่มเอง = cancelled · ไม่ได้ร่ายอยู่ = theft.no_cast", async () => {
    await ripe([13, 14, 15, 16]);
    await steal(thief, 13);
    await theft.cancel(db, thief, now);
    expect((await events()).map((e) => e.outcome)).toEqual(["cancelled"]);
    expect(await code(theft.cancel(db, thief, now))).toBe("crime.no_cast");
  });

  it("เจ้าของเก็บไปก่อนร่ายจบ = interrupted (ไม่ได้อะไร)", async () => {
    await ripe([13, 14, 15, 16]);
    await steal(thief, 13);
    await farmAct(victim, "harvest", 13, 10);
    await tickAt(now + CAST);
    expect((await events()).map((e) => e.outcome)).toEqual(["interrupted"]);
    expect(await bag(thief)).toEqual([]);
  });
});

describe("ตรวจก่อนเริ่มร่าย (ไม่หัก Stamina ไม่เตือนใคร)", () => {
  it("แปลงตัวเอง · ยังไม่สุก · ช่องว่าง · ไม่ใช่ช่องตรงหน้า · ร่ายซ้อน", async () => {
    await ripe([13, 14, 15, 16]);
    await db.insert(inventoryItems).values({ playerId: thief, container: "backpack", slot: 0, itemId: "seed.spring.fast", qty: 1 });
    await farmAct(thief, "till", 2, 6);
    expect(await code(steal(thief, 2, 6))).toBe("crime.own_plot");
    expect(await code(steal(thief, 17))).toBe("farm.invalid_tile"); // ยังไม่พรวน/ไม่มีพืช
    await farmAct(victim, "till", 18, 10);
    await db.insert(inventoryItems).values({ playerId: victim, container: "backpack", slot: 1, itemId: "seed.spring.fast", qty: 1 });
    await farmAct(victim, "water", 18, 10);
    await farmAct(victim, "plant", 18, 10, "seed.spring.fast");
    expect(await code(steal(thief, 18))).toBe("farm.not_ready");
    expect(await code(steal(thief, 13, 10, facingTo(13, 11)))).toBe("farm.out_of_range");
    expect(await stamina(thief)).toBe(BALANCE.stamina.max - BALANCE.stamina.cost.till); // พรวนแปลงตัวเองเท่านั้น
    expect(sent).toEqual([]);
    await steal(thief, 13);
    expect(await code(steal(thief, 14))).toBe("crime.casting");
  });

  it("บัญชีใหม่กว่าเกณฑ์กันไอดีรอง = theft.new_account (นับจากบัญชี ไม่ใช่ตัวละคร)", async () => {
    await ripe([13, 14, 15, 16]);
    await db.update(accounts).set({ createdAt: new Date(now - BALANCE.antiAlt.minAccountAgeHours * H + MIN) }).where(eq(accounts.playerId, thief));
    expect(await code(steal(thief, 13))).toBe("crime.new_account");
  });

  it("ฟาร์มมีเกราะ = theft.shielded", async () => {
    await ripe([13, 14, 15, 16]);
    await db.update(players).set({ shieldUntil: new Date(now + H) }).where(eq(players.id, victim));
    expect(await code(steal(thief, 13))).toBe("crime.shielded");
  });
});

describe("เพดาน 25% ต่อฟาร์มต่อ 24 ชม. (ปัดลง · นับรวมโจรทุกคน)", () => {
  it("สุก 3 ต้น = ขโมยไม่ได้เลย · สุก 4 ต้น = ได้ 1 ต้น แล้วเต็ม", async () => {
    await ripe([13, 14, 15]);
    expect(await code(steal(thief, 13))).toBe("crime.capped");
    await ripe([16]);
    const { endsAt } = await steal(thief, 13);
    await tickAt(endsAt);
    expect(await code(steal(thief, 14))).toBe("crime.capped");
    expect(await code(steal(thief2, 14))).toBe("crime.capped"); // โจรคนอื่นก็ไม่ได้
  });

  it("โจร 2 คนเริ่มร่ายพร้อมกัน: คนแรกได้ · คนหลัง blocked ตอนจบ", async () => {
    await ripe([13, 14, 15, 16]);
    await steal(thief, 13);
    await steal(thief2, 14);
    await tickAt(now + CAST);
    expect((await events()).map((e) => [e.thiefId, e.outcome])).toEqual([[thief, "success"], [thief2, "blocked"]]);
    expect(sent.filter((s) => s.to === thief2 && s.type === "castEnded")).toEqual([{ to: thief2, type: "castEnded", p: { outcome: "blocked" } }]);
  });

  it("พ้น 24 ชม. ขโมยได้อีก", async () => {
    await ripe([13, 14, 15, 16]);
    const { endsAt } = await steal(thief, 13);
    await tickAt(endsAt);
    await ripe([17]); // สุก 4 + โดนไป 1 = ⌊1.25⌋ = 1 → เต็มแล้ว
    expect(await code(steal(thief, 14))).toBe("crime.capped");
    now = endsAt + BALANCE.theft.farmDamageCapWindowHours * H;
    expect(await code(steal(thief, 14))).toBe("ok");
  });
});

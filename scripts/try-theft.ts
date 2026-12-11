/**
 * ลองขโมยผักแบบร่าย (#83 ส่วน 1) — `pnpm try:theft`
 * DB ในหน่วยความจำ + แมป dev-sandbox (แปลง 1 = แดง, แปลง 2 = ขาว) · จำลองเวลาไปข้างหน้า (ไม่ต้องรอ 20 วิจริง)
 * ⚠️ Stamina/การโต/ดาว/กระเป๋า ยังเป็นกติกาตัวแทน (stand-in-rules.ts) จนกว่า #75/#51/#52/#77 จะ merge
 *    สิ่งที่ลองได้จริง: ระยะ, สิทธิ์, เพดาน 25%, เกณฑ์บัญชีใหม่, แจ้งเตือนเจ้าของ (ไม่บอกชื่อโจร), ยกเลิกเมื่อเดินหนี, บันทึกเหตุการณ์
 */
import { eq } from "drizzle-orm";
import { BALANCE } from "../src/shared/balance-config.js";
import type { Facing } from "../src/shared/tilemap.js";
import { absenceSummary } from "../src/server/db/events.js";
import { createMemoryDb } from "../src/server/db/memory-db.js";
import { accounts, inventoryItems, players, theftEvents, weatherDays } from "../src/server/db/schema/index.js";
import { createFarm, type FarmAction } from "../src/server/modules/farm/service.js";
import { standInFarmRules } from "../src/server/modules/farm/stand-in-rules.js";
import { loadMaps } from "../src/server/modules/movement/maps.js";
import { createTheft, type TheftBody } from "../src/server/modules/crime/service.js";
import { lastCutoff } from "../src/server/modules/world/clock.js";

const { db, close } = await createMemoryDb();
const maps = loadMaps(undefined, { includeDev: true });
const EPOCH = lastCutoff(Date.now());
const MIN = 60_000, H = 60 * MIN;
let now = EPOCH + H;
await db.insert(weatherDays).values([0, 1, 2].map((day) => ({ day, kind: "sunny" as const })));

const add = async (name: string, accountAgeH: number, i: number) => {
  const [{ id }] = await db.insert(players).values({ name }).returning({ id: players.id });
  await db.insert(accounts).values({ googleSub: `try-${i}`, playerId: id, createdAt: new Date(now - accountAgeH * H) });
  return id;
};
const red = await add("แดง", 48, 1), white = await add("ขาว", 48, 2), black = await add("ดำ", 48, 3);
const green = await add("เขียว", 1, 4); // บัญชีเพิ่งสร้าง 1 ชม.
const name = new Map([[red, "แดง"], [white, "ขาว"], [black, "ดำ"], [green, "เขียว"]]);

const farm = createFarm({ maps, rules: standInFarmRules(), world: { epoch: EPOCH, worldSeed: 1 } });
await farm.assignPlot(db, red, "dev-sandbox");
await farm.assignPlot(db, white, "dev-sandbox");
const inbox: string[] = [];
const alerts: object[] = [];
const theft = createTheft({
  maps, farm,
  notify: {
    raidAlert: (to, p) => { alerts.push(p); inbox.push(`📣 ถึง${name.get(to)}: มีคนกำลังขโมยแปลง ${p.plot} ช่อง (${p.tileX},${p.tileY})`); },
    raidEnded: (to, p) => inbox.push(`📣 ถึง${name.get(to)}: การขโมยช่อง (${p.tileX},${p.tileY}) จบ → ${p.outcome}`),
    swatted: (to) => inbox.push(`💥 ถึง${name.get(to)}: โดนหวด`),
    castEnded: (to, p) => inbox.push(`📨 ถึง${name.get(to)}: ร่ายจบ → ${p.outcome}${p.items ? ` ได้ ${p.items.map((s) => `${s.itemId} ${s.star}★ ×${s.count}`).join(" + ")}` : ""}`),
  },
});

const DIR: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const facingTo = (tx: number, ty: number, f: Facing = "up"): TheftBody => ({ zone: "dev-sandbox", x: (tx - DIR[f][0]) * 32 + 16, y: (ty - DIR[f][1] + 1) * 32, facing: f });
const bodies = new Map<number, TheftBody>();
const farmAct = (who: number, a: FarmAction, tx: number, ty: number, itemId?: string) =>
  farm.act(db, a, { playerId: who, body: facingTo(tx, ty), tileX: tx, tileY: ty, itemId }, (now += 600));
async function grow(tiles: [number, number][]) {
  await db.insert(inventoryItems).values({ playerId: white, container: "backpack", slot: tiles[0]![0], itemId: "seed.spring.fast", qty: tiles.length });
  for (const [x, y] of tiles) { await farmAct(white, "till", x, y); await farmAct(white, "water", x, y); await farmAct(white, "plant", x, y, "seed.spring.fast"); }
  now += BALANCE.crops.slots.fast.growRealMinutes * MIN + MIN;
}
const start = (who: number, tx: number, ty = 10) => {
  now += 600;
  bodies.set(who, facingTo(tx, ty));
  return theft.start(db, { playerId: who, body: facingTo(tx, ty), tileX: tx, tileY: ty }, now).then(() => "ok", (e) => e.code ?? String(e));
};
async function tickAt(t: number) {
  now = t;
  for (const j of theft.tick(now, (id) => bodies.get(id) ?? null)) await j.run(db);
}
const stamina = async (id: number) => (await db.select().from(players).where(eq(players.id, id)))[0]!.stamina ?? BALANCE.stamina.max;
const bag = async (id: number) => (await db.select().from(inventoryItems).where(eq(inventoryItems.playerId, id))).filter((r) => r.itemId.startsWith("crop.")).map((r) => `${r.itemId} ${r.star}★×${r.qty}`);
const flush = () => { for (const m of inbox.splice(0)) console.log(`      ${m}`); };

let pass = 0, fail = 0;
const check = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${label.padEnd(48)} ${typeof got === "string" ? got : JSON.stringify(got)}${ok ? "" : `   (ควรได้ ${JSON.stringify(want)})`}`);
  flush();
};
const CAST = BALANCE.theft.castSecondsCrop * 1000;

console.log(`ขาวปลูกผักช่องเร็ว 3 ต้นในแปลง 2 แล้วรอจนสุก · เวลาร่าย ${BALANCE.theft.castSecondsCrop} วิ · เพดาน ${BALANCE.theft.farmDamageCapRatio * 100}%/${BALANCE.theft.farmDamageCapWindowHours} ชม. (ปัดลง)\n`);
await grow([[13, 10], [14, 10], [15, 10]]);
check("1) สุก 3 ต้น → ⌊25%×3⌋ = 0 ขโมยไม่ได้", await start(red, 13), "crime.capped");
await grow([[16, 10], [17, 10], [18, 10], [13, 11], [14, 11]]);
console.log("   ขาวปลูกเพิ่มจนสุกรวม 8 ต้น → ขโมยได้ ⌊25%×8⌋ = 2 ต้นใน 24 ชม.");
check("2) แดงขโมยแปลงตัวเอง", await start(red, 3, 6), "crime.own_plot");
check("3) เขียว (บัญชีอายุ 1 ชม.) ขโมย", await start(green, 13), "crime.new_account");
check("4) ยืนผิดที่ (ช่องที่ขอไม่ใช่ช่องตรงหน้า)", await theft.start(db, { playerId: red, body: facingTo(13, 11), tileX: 13, tileY: 10 }, (now += 600)).then(() => "ok", (e) => e.code), "farm.out_of_range");
const st0 = await stamina(red);
check("5) แดงเริ่มร่ายที่ (13,10)", await start(red, 13), "ok");
check("6) Stamina แดงหักทันที", `${st0} → ${await stamina(red)}`, `${st0} → ${st0 - BALANCE.stamina.cost.stealCast}`);
check("7) แจ้งเตือนถึงขาวไม่มีข้อมูลตัวโจร", Object.keys(alerts.at(-1)!), ["zone", "plot", "tileX", "tileY", "endsAt"]);
const t5 = now;
await tickAt(t5 + CAST - 100);
check("8) ผ่านไป 19.9 วิ ยังร่ายอยู่", theft.isCasting(red), true);
await tickAt(t5 + CAST);
check("9) ครบ 20 วิ → แดงได้ผักทั้งต้น", await bag(red), ["crop.spring.fast 4★×1"]);

check("10) ดำเริ่มร่ายที่ (14,10)", await start(black, 14), "ok");
bodies.set(black, { ...facingTo(14, 10), y: 13 * 32 }); // ถอยออกไป 2 ช่อง
const st1 = await stamina(black);
await tickAt(now + 5_000);
check("11) ดำเดินหนีห่างเป้า 2 ช่อง → ยกเลิก", theft.isCasting(black), false);
check("12) ...Stamina ไม่คืน", await stamina(black), st1);
check("13) ดำร่ายใหม่ที่ (14,10) แล้วรอครบ", await start(black, 14), "ok");
await tickAt(now + CAST);
check("14) ดำได้ผัก (ต้นที่ 2 ของฟาร์มนี้)", await bag(black), ["crop.spring.fast 4★×1"]);
check("15) แดงจะเอาต้นที่ 3 → ฟาร์มขาวเต็มเพดานแล้ว", await start(red, 15), "crime.capped");

const ev = await db.select().from(theftEvents).orderBy(theftEvents.id);
check("16) บันทึกเหตุการณ์ (1 แถวต่อการร่าย)", ev.map((e) => `${name.get(e.thiefId)}:${e.outcome}`), ["แดง:success", "ดำ:outOfRange", "ดำ:success"]);
const sum = await absenceSummary(db, white, new Date(EPOCH));
check("17) ขาวกลับมาเห็นใน Absence Summary", sum.theft.crop, { times: 2, qty: 2, value: ev.reduce((v, e) => v + e.value, 0) });
now += BALANCE.theft.farmDamageCapWindowHours * H;
check("18) พ้น 24 ชม. แดงขโมยได้อีก", await start(red, 15), "ok");

console.log(`\nผล: ${fail ? "ไม่ผ่าน" : "ผ่าน"} ${pass}/${pass + fail}`);
await close();
process.exit(fail ? 1 : 0);

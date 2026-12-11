import { and, asc, count, eq, gt, inArray } from "drizzle-orm";
import { BALANCE } from "../../../shared/balance-config.js";
import { theftCapAllows } from "../../../shared/crime.js";
import { baseSellPrice, starMultiplier } from "../../../shared/items.js";
import type { CastEnded, RaidAlert, RaidEnded, TheftOutcome } from "../../../shared/protocol.js";
import { frontTile, plotAt, standingTile, type Facing, type GameMap, type TileXY } from "../../../shared/tilemap.js";
import { GameError } from "../../core/errors.js";
import { accounts, farmPlots, farmTiles, players, theftEvents } from "../../db/schema/index.js";
import { withTx } from "../../db/tx.js";
import type { Database, Tx } from "../../db/types.js";
import type { Farm } from "../farm/service.js";
import type { Stack } from "../farm/rules.js";

/**
 * ขโมยผักแบบร่าย (#83 ส่วนที่ 1 · D1) — มติ docs/game-design/09 ข้อ 1 + 2.3 · docs/core/14
 *
 * - เริ่มร่ายที่ช่องตรงหน้า (แปลงคนอื่น · ผักสุก) → หัก Stamina `stealCast` ทันที (ไม่คืน) → เตือนเจ้าของที่ออนไลน์ (ไม่บอกชื่อโจร)
 * - ครบ `castSecondsCrop` → server จบให้เอง: ได้ผลผลิตทั้งต้น (สุ่มดาวเหมือนเจ้าของเก็บเอง) ลงกระเป๋าโจร
 * - ขยับห่างเป้าเกิน `actions.rangeTiles` ช่อง (นับแบบช่องรอบตัว 8 ทิศ) / ย้ายแมป / หลุด = ยกเลิก
 * - เพดาน: ต้นที่โดนขโมยสำเร็จใน `farmDamageCapWindowHours` ต้องไม่เกิน ⌊ratio × (ต้นสุกตอนนี้ + ต้นที่โดนไปแล้ว)⌋
 *   นับรวมโจรทุกคน (มติ Q4 กันไอดีรองรุม) · ปัดลง → ฟาร์มที่สุกไม่ถึง 4 ต้นขโมยไม่ได้ (มติเจ้าของงาน 2026-12-11)
 * - เขียน `theft_events` 1 แถวต่อการร่าย 1 ครั้ง (ทุกผล) — Absence Summary ของเจ้าของอ่านจากตรงนี้
 *
 * **ลำดับล็อกแถว (กัน deadlock):** ช่องดิน `farm_tiles` → แถว `players` (หลายแถวเรียงตาม id) → กระเป๋า — ตรงกับ `farm.act` (ช่อง → Stamina)
 *   ขโมยสวนกัน (A ขโมย B ขณะ B ขโมย A) ล็อกผู้เล่นตามลำดับ id เหมือนกัน → ไม่ไขว้
 *
 * ไม่ผูก Colyseus: ห้องเกมส่งตำแหน่ง/เวลา/ช่องทางแจ้งเตือนเข้ามา → ทดสอบได้
 * การเขียน DB ทุกครั้ง (เริ่ม/จบ/ยกเลิก) ต้องเรียกผ่านคิวคำสั่งของโจร (CommandQueue) — ไม่ชนกับคำสั่งอื่นของโจรเอง
 */

export interface TheftBody { zone: string; x: number; y: number; facing: Facing; away?: boolean }

export interface TheftNotifier {
  raidAlert(victimId: number, p: RaidAlert): void;
  raidEnded(victimId: number, p: RaidEnded): void;
  castEnded(thiefId: number, p: CastEnded): void;
}

export interface TheftDeps {
  maps: Map<string, GameMap>;
  farm: Pick<Farm, "harvestTileTx" | "tileReadyTx" | "readyCountTx" | "spendStamina" | "cooldownLeft" | "markAction">;
  notify: TheftNotifier;
  /**
   * เกณฑ์ Q4 "ใช้ Stamina ผลิตจริง ≥ `antiAlt.minStaminaLast24h` ใน 24 ชม." — ยังไม่มีบันทึกการใช้ Stamina (#75)
   * ไม่ส่ง = ยังไม่ตรวจข้อนี้ (ตรวจแค่อายุบัญชี)
   */
  staminaUsedLast24h?: (tx: Tx, playerId: number, now: number) => Promise<number>;
}

interface Cast {
  victimId: number;
  zone: string;
  plot: string;
  tile: TileXY;
  endsAt: number;
  /** ส่งเข้าคิวไปจบ/ยกเลิกแล้ว — tick ห้ามส่งซ้ำ */
  busy: boolean;
}

/** งานที่ห้องเกมต้องรันผ่านคิวของโจร */
export interface TheftJob { thiefId: number; run: (db: Database) => Promise<void>; onSkipped: () => void }

const H = 3_600_000;
const fail = (code: ConstructorParameters<typeof GameError>[0]): never => { throw new GameError(code); };
const same = (a: TileXY, b: TileXY) => a.tx === b.tx && a.ty === b.ty;
/** ห่างกันกี่ช่อง (8 ทิศ — ทแยง 1 ช่องนับ 1) */
const tilesApart = (a: TileXY, b: TileXY) => Math.max(Math.abs(a.tx - b.tx), Math.abs(a.ty - b.ty));


export function createTheft(deps: TheftDeps) {
  const casts = new Map<number, Cast>();
  const castMs = BALANCE.theft.castSecondsCrop * 1000;

  async function stolenInWindow(tx: Tx, victimId: number, now: number) {
    const since = new Date(now - BALANCE.theft.farmDamageCapWindowHours * H);
    const [r] = await tx.select({ n: count() }).from(theftEvents).where(and(
      eq(theftEvents.victimId, victimId), eq(theftEvents.target, "crop"), eq(theftEvents.outcome, "success"), gt(theftEvents.createdAt, since)));
    return Number(r?.n ?? 0);
  }

  /** ล็อกแถวผู้เล่น (เรียงตาม id · หลังล็อกช่องดินแล้ว) + ตรวจเกราะของเหยื่อ */
  async function lockPlayers(tx: Tx, victimId: number, thiefId: number | null, now: number) {
    const ids = thiefId == null ? [victimId] : [victimId, thiefId];
    const rows = await tx.select({ id: players.id, shieldUntil: players.shieldUntil }).from(players)
      .where(inArray(players.id, ids)).orderBy(asc(players.id)).for("update");
    const v = rows.find((r) => r.id === victimId);
    if (!v) return fail("farm.invalid_tile");
    if (v.shieldUntil && v.shieldUntil.getTime() > now) fail("crime.shielded");
  }

  /** เพดาน (หลังล็อกแถวเหยื่อแล้ว — กันโจร 2 คนจบพร้อมกันแล้วผ่านเพดานทั้งคู่) */
  async function checkCap(tx: Tx, victimId: number, now: number) {
    if (!theftCapAllows(await deps.farm.readyCountTx(tx, victimId, now), await stolenInWindow(tx, victimId, now))) fail("crime.capped");
  }

  /** เกณฑ์กันไอดีรอง (Q4 · BALANCE.antiAlt) — อายุนับจากบัญชี ไม่ใช่ตัวละคร (ลบแล้วสร้างใหม่ไม่รีเซ็ต) */
  async function checkThief(tx: Tx, thiefId: number, now: number) {
    const [a] = await tx.select({ createdAt: accounts.createdAt }).from(accounts).where(eq(accounts.playerId, thiefId));
    if (!a || now - a.createdAt.getTime() < BALANCE.antiAlt.minAccountAgeHours * H) fail("crime.new_account");
    if (deps.staminaUsedLast24h && (await deps.staminaUsedLast24h(tx, thiefId, now)) < BALANCE.antiAlt.minStaminaLast24h) fail("crime.new_account");
  }

  const lockTile = (tx: Tx, c: { zone: string; tile: TileXY }) => tx.select().from(farmTiles)
    .where(and(eq(farmTiles.zone, c.zone), eq(farmTiles.tx, c.tile.tx), eq(farmTiles.ty, c.tile.ty))).for("update");

  const record = (db: Database | Tx, thiefId: number, c: Cast, outcome: TheftOutcome, now: number, got?: { itemId: string; qty: number; value: number }) =>
    db.insert(theftEvents).values({ thiefId, victimId: c.victimId, target: "crop", outcome, itemId: got?.itemId ?? null, qty: got?.qty ?? 0, value: got?.value ?? 0, createdAt: new Date(now) });

  function ended(thiefId: number, c: Cast, outcome: TheftOutcome, items?: Stack[]) {
    casts.delete(thiefId);
    deps.notify.raidEnded(c.victimId, { zone: c.zone, tileX: c.tile.tx, tileY: c.tile.ty, outcome });
    deps.notify.castEnded(thiefId, { outcome, ...(items ? { items: items.map((s) => ({ itemId: s.itemId, star: s.star, count: s.count })) } : {}) });
  }

  /** เริ่มร่าย — ล้ม = โยน GameError (ไม่หัก Stamina ไม่เตือนใคร) */
  async function start(db: Database, a: { playerId: number; body: TheftBody; tileX: number; tileY: number }, now: number) {
    if (casts.has(a.playerId)) fail("crime.casting");
    if (deps.farm.cooldownLeft(a.playerId, now)) fail("farm.cooldown");
    const map = deps.maps.get(a.body.zone) ?? fail("farm.invalid_tile");
    const t = { tx: a.tileX, ty: a.tileY };
    if (!same(t, frontTile(map, a.body, a.body.facing, BALANCE.actions.rangeTiles))) fail("farm.out_of_range");
    const plot = plotAt(map, t) ?? fail("farm.invalid_tile");

    const cast = await withTx(db, async (tx) => {
      const [p] = await tx.select({ ownerId: farmPlots.ownerId }).from(farmPlots).where(and(eq(farmPlots.zone, map.id), eq(farmPlots.plot, plot)));
      if (!p) return fail("farm.invalid_tile"); // แปลงว่าง ไม่มีเจ้าของ
      if (p.ownerId === a.playerId) fail("crime.own_plot");
      await checkThief(tx, a.playerId, now);
      const [tile] = await lockTile(tx, { zone: map.id, tile: t });
      await lockPlayers(tx, p.ownerId, a.playerId, now);
      if (!tile?.cropId) fail("farm.invalid_tile");
      if (!(await deps.farm.tileReadyTx(tx, tile!, now))) fail("farm.not_ready");
      await checkCap(tx, p.ownerId, now);
      await deps.farm.spendStamina(tx, a.playerId, "stealCast", now);
      return { victimId: p.ownerId, zone: map.id, plot, tile: t, endsAt: now + castMs, busy: false } satisfies Cast;
    });
    casts.set(a.playerId, cast);
    deps.farm.markAction(a.playerId, now);
    deps.notify.raidAlert(cast.victimId, { zone: cast.zone, plot: cast.plot, tileX: t.tx, tileY: t.ty, endsAt: cast.endsAt });
    return { endsAt: cast.endsAt };
  }

  /** ครบเวลา → เก็บทั้งต้นใส่กระเป๋าโจร (ตรวจเพดาน/ผักยังอยู่ไหมอีกรอบ) */
  async function finish(db: Database, thiefId: number, now: number) {
    const c = casts.get(thiefId);
    if (!c) return;
    let outcome: TheftOutcome = "success";
    let items: Stack[] | undefined;
    try {
      items = await withTx(db, async (tx) => {
        const [tile] = await lockTile(tx, c);
        await lockPlayers(tx, c.victimId, null, now);
        // ผักยังอยู่และสุกไหม (เจ้าของ/โจรคนอื่นเก็บไปก่อน = interrupted) แล้วค่อยดูเพดาน
        if (!tile || tile.ownerId !== c.victimId || !(await deps.farm.tileReadyTx(tx, tile, now))) return fail("farm.invalid_tile");
        await checkCap(tx, c.victimId, now);
        const got = await deps.farm.harvestTileTx(tx, tile, { starOwnerId: c.victimId, toPlayerId: thiefId }, now);
        const qty = got.reduce((n, s) => n + s.count, 0);
        const value = got.reduce((v, s) => v + Math.floor((baseSellPrice(s.itemId) ?? 0) * starMultiplier(s.star) * s.count), 0);
        await record(tx, thiefId, c, "success", now, { itemId: tile.cropId!, qty, value });
        return got;
      });
    } catch (e) {
      if (!(e instanceof GameError)) { casts.delete(thiefId); throw e; }
      outcome = e.code === "farm.backpack_full" ? "backpackFull"
        : e.code === "crime.capped" || e.code === "crime.shielded" ? "blocked"
        : "interrupted"; // ผักหาย/ยังไม่สุก (เจ้าของเก็บไปแล้ว)
      await record(db, thiefId, c, outcome, now);
    }
    ended(thiefId, c, outcome, items);
  }

  /** ยกเลิก (โจรปล่อยปุ่ม / ออกนอกระยะ / หวดไล่ใน #83 ส่วน 2) — Stamina ไม่คืน */
  async function stop(db: Database, thiefId: number, outcome: Exclude<TheftOutcome, "success" | "blocked" | "backpackFull">, now: number) {
    const c = casts.get(thiefId);
    if (!c) return fail("crime.no_cast");
    await record(db, thiefId, c, outcome, now);
    ended(thiefId, c, outcome);
  }

  /**
   * ทุก tick ของห้อง: คืนงานที่ต้องรันผ่านคิวของโจร — ครบเวลา = จบ · ห่างเป้า/ย้ายแมป/หลุด = ยกเลิก
   * `locate(playerId)` = ตำแหน่งตัวละครที่ server ตัดสิน (null = ไม่อยู่ในโลกแล้ว)
   */
  function tick(now: number, locate: (playerId: number) => TheftBody | null): TheftJob[] {
    const jobs: TheftJob[] = [];
    for (const [thiefId, c] of casts) {
      if (c.busy) continue;
      const body = locate(thiefId);
      const map = deps.maps.get(c.zone)!;
      const gone = !body || body.away || body.zone !== c.zone || tilesApart(standingTile(map, body), c.tile) > BALANCE.actions.rangeTiles;
      if (!gone && now < c.endsAt) continue;
      c.busy = true;
      jobs.push({
        thiefId,
        run: async (db) => {
          try { await (gone ? stop(db, thiefId, "outOfRange", now) : finish(db, thiefId, now)); }
          catch (e) {
            // พังแบบไม่คาดคิด (เช่น ตัวละครถูกลบกลางร่าย) — จบการร่ายและบอกทั้งสองฝั่ง ไม่ให้ UI ค้าง
            const c = casts.get(thiefId);
            if (c) ended(thiefId, c, "interrupted");
            throw e;
          }
        },
        onSkipped: () => { c.busy = false; }, // คิวเต็ม → ลองใหม่ tick หน้า
      });
    }
    return jobs;
  }

  return {
    start,
    cancel: (db: Database, thiefId: number, now: number) => stop(db, thiefId, "cancelled", now),
    /** ให้ส่วนหวดไล่ (#83 ส่วน 2) ตัดร่าย */
    interrupt: (db: Database, thiefId: number, now: number) => stop(db, thiefId, "interrupted", now),
    tick,
    isCasting: (thiefId: number) => casts.has(thiefId),
  };
}
export type Theft = ReturnType<typeof createTheft>;

import { boxOf, doorAt, step, type GameMap, type MoveIntent, type MoveParams } from "../../../shared/tilemap.js";
import type { PlayerState } from "../../../shared/state.js";

/**
 * เดินแบบ server ตัดสิน (มติ docs/tech/19 ข้อ 0.7 · #38)
 * client ส่งแค่ทิศ → เก็บเป็นเจตนา → ทุก tick (20 Hz) server ขยับ/ชน/เข้าประตูเอง
 * ไม่ผูก Colyseus (รับ PlayerState ที่เป็นแค่ object มี x,y,zone) — ทดสอบได้
 */
type Mover = Pick<PlayerState, "zone" | "x" | "y" | "facing" | "moving" | "away">;

export function createMovement(maps: Map<string, GameMap>, params: MoveParams, start: { zone: string; spawn: string }) {
  const startMap = maps.get(start.zone);
  if (!startMap?.spawns.has(start.spawn)) throw new Error(`movement: ไม่มีจุดเกิด ${start.zone}/${start.spawn}`);
  const intents = new Map<string, MoveIntent>();
  /** ตัวละครในโลก (id = sessionId) — ให้โมดูลอื่นอ่านตำแหน่งที่ server ตัดสิน เช่น ระยะ Action ฟาร์ม */
  const bodies = new Map<string, Mover>();
  const STOP: MoveIntent = { dx: 0, dy: 0 };

  const placeAt = (p: Mover, zone: string, spawn: string) => {
    const pos = maps.get(zone)!.spawns.get(spawn)!;
    p.zone = zone; p.x = pos.x; p.y = pos.y;
  };

  return {
    maps,
    /** แมปเริ่มต้น (แปลงฟาร์มของผู้เล่นใหม่ก็แจกในแมปนี้ — #78) */
    startZone: start.zone,
    /** ผู้เล่นใหม่ — วางที่จุดเกิด (ตำแหน่งล่าสุดจาก DB รอ auth #37) */
    spawn(p: Mover, id?: string) { placeAt(p, start.zone, start.spawn); if (id) bodies.set(id, p); },
    /** ตำแหน่ง/ทิศปัจจุบัน (ของจริงจาก server) — null = ไม่อยู่ในโลก */
    locate(id: string): Readonly<Mover> | null { return bodies.get(id) ?? null; },
    /** ออกจากโลกจริง */
    remove(id: string) { intents.delete(id); bodies.delete(id); },
    setIntent(id: string, i: MoveIntent) { intents.set(id, i); },
    stop(id: string) { intents.delete(id); },
    /** 1 tick: ขยับทุกคนตามเจตนา · ชนกำแพง/ขอบแมป · เหยียบประตู = ย้ายแมป */
    tick(players: Iterable<[string, Mover]>, dtMs: number) {
      for (const [id, p] of players) {
        const i = p.away ? STOP : intents.get(id) ?? STOP;
        p.moving = !!(i.dx || i.dy);
        if (!p.moving) continue;
        p.facing = i.dx ? (i.dx > 0 ? "right" : "left") : i.dy > 0 ? "down" : "up";
        const map = maps.get(p.zone);
        if (!map) continue;
        const next = step(map, p, i, dtMs, params);
        p.x = next.x; p.y = next.y;
        const d = doorAt(map, boxOf(p, params));
        if (d) placeAt(p, d.targetMap, d.targetSpawn);
      }
    },
  };
}
export type Movement = ReturnType<typeof createMovement>;

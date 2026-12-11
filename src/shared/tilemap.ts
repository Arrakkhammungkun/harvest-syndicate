/**
 * อ่านแมป Tiled (.tmj JSON) — ใช้ร่วม server (ตัดสินชน) และ client (ทำนายการเดิน)
 * กติกาแมป: public/game/README.md · เลเยอร์ `Collision` (tile layer: ช่องที่มี tile = ทึบ, หรือ object layer: สี่เหลี่ยม = ทึบ)
 * เลเยอร์ `Zones` (object layer): `type = spawn` (name = ชื่อจุด), `type = door` (properties targetMap, targetSpawn),
 * `type = plot` (name = เลขแปลง — สี่เหลี่ยมครอบช่องดินที่พรวนได้ของแปลงนั้น)
 */
export interface TiledProperty { name: string; type?: string; value: unknown }
export interface TiledObject { id: number; name?: string; type?: string; class?: string; x: number; y: number; width?: number; height?: number; properties?: TiledProperty[] }
export interface TiledLayer { name: string; type: "tilelayer" | "objectgroup" | "group" | "imagelayer"; data?: number[]; width?: number; height?: number; objects?: TiledObject[]; layers?: TiledLayer[] }
export interface TiledMap { width: number; height: number; tilewidth: number; tileheight: number; infinite?: boolean; layers: TiledLayer[]; properties?: TiledProperty[] }

export interface Rect { x: number; y: number; w: number; h: number }
export interface Door extends Rect { targetMap: string; targetSpawn: string }
export interface GameMap {
  id: string;
  /** ขนาดเป็นพิกเซล */
  widthPx: number;
  heightPx: number;
  tile: number;
  cols: number;
  rows: number;
  /** 1 = ทึบ (index = row * cols + col) */
  solid: Uint8Array;
  /** สี่เหลี่ยมทึบจาก object layer */
  solidRects: Rect[];
  spawns: Map<string, { x: number; y: number }>;
  doors: Door[];
  /** แปลงฟาร์ม: ชื่อ → สี่เหลี่ยม (พิกเซล) */
  plots: Map<string, Rect>;
  properties: Record<string, unknown>;
}

const props = (p?: TiledProperty[]) => Object.fromEntries((p ?? []).map((x) => [x.name, x.value]));
const kindOf = (o: TiledObject) => o.type || o.class || "";

function flatten(layers: TiledLayer[]): TiledLayer[] {
  return layers.flatMap((l) => (l.type === "group" ? flatten(l.layers ?? []) : [l]));
}

export function parseTiledMap(id: string, json: unknown): GameMap {
  const m = json as TiledMap;
  if (!m || !Array.isArray(m.layers) || !(m.width > 0) || !(m.height > 0)) throw new Error(`map ${id}: ไม่ใช่ไฟล์ Tiled .tmj`);
  if (m.infinite) throw new Error(`map ${id}: ไม่รองรับแมป infinite`);
  if (m.tilewidth !== m.tileheight) throw new Error(`map ${id}: tile ต้องเป็นสี่เหลี่ยมจัตุรัส`);
  const tile = m.tilewidth;
  const layers = flatten(m.layers);
  const solid = new Uint8Array(m.width * m.height);
  const solidRects: Rect[] = [];
  for (const l of layers.filter((x) => x.name === "Collision")) {
    if (l.type === "tilelayer") {
      if (!Array.isArray(l.data)) throw new Error(`map ${id}: Collision ต้องเก็บแบบ CSV/array (ไม่บีบอัด)`);
      l.data.forEach((gid, i) => { if (gid !== 0) solid[i] = 1; });
    } else if (l.type === "objectgroup") {
      for (const o of l.objects ?? []) if ((o.width ?? 0) > 0 && (o.height ?? 0) > 0) solidRects.push({ x: o.x, y: o.y, w: o.width!, h: o.height! });
    }
  }
  const spawns = new Map<string, { x: number; y: number }>();
  const doors: Door[] = [];
  const plots = new Map<string, Rect>();
  for (const l of layers.filter((x) => x.name === "Zones" && x.type === "objectgroup")) {
    for (const o of l.objects ?? []) {
      const p = props(o.properties);
      if (kindOf(o) === "spawn" && o.name) spawns.set(o.name, { x: o.x, y: o.y });
      if (kindOf(o) === "door") {
        if (typeof p.targetMap !== "string" || typeof p.targetSpawn !== "string") throw new Error(`map ${id}: door #${o.id} ต้องมี targetMap/targetSpawn`);
        doors.push({ x: o.x, y: o.y, w: o.width ?? tile, h: o.height ?? tile, targetMap: p.targetMap, targetSpawn: p.targetSpawn });
      }
      if (kindOf(o) === "plot") {
        if (!o.name || !((o.width ?? 0) > 0 && (o.height ?? 0) > 0)) throw new Error(`map ${id}: plot #${o.id} ต้องมีชื่อและขนาด`);
        if (plots.has(o.name)) throw new Error(`map ${id}: ชื่อแปลง "${o.name}" ซ้ำ`);
        plots.set(o.name, { x: o.x, y: o.y, w: o.width!, h: o.height! });
      }
    }
  }
  return { id, widthPx: m.width * tile, heightPx: m.height * tile, tile, cols: m.width, rows: m.height, solid, solidRects, spawns, doors, plots, properties: props(m.properties) };
}

const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** กล่องชนนี้ทับของทึบ/ขอบแมปไหม */
export function blocked(map: GameMap, box: Rect): boolean {
  if (box.x < 0 || box.y < 0 || box.x + box.w > map.widthPx || box.y + box.h > map.heightPx) return true;
  const c0 = Math.floor(box.x / map.tile), c1 = Math.floor((box.x + box.w - 1e-6) / map.tile);
  const r0 = Math.floor(box.y / map.tile), r1 = Math.floor((box.y + box.h - 1e-6) / map.tile);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (map.solid[r * map.cols + c]) return true;
  return map.solidRects.some((s) => overlap(box, s));
}

export const doorAt = (map: GameMap, box: Rect) => map.doors.find((d) => overlap(box, d));

// ---------- ช่อง (tile) ----------

export interface TileXY { tx: number; ty: number }
export type Facing = "up" | "down" | "left" | "right";
const FACING: Record<Facing, TileXY> = { up: { tx: 0, ty: -1 }, down: { tx: 0, ty: 1 }, left: { tx: -1, ty: 0 }, right: { tx: 1, ty: 0 } };

/** ช่องที่ยืนอยู่ — x,y คือกึ่งกลางเท้า (ขอบล่าง) จึงถอยขึ้นนิดเดียวก่อนปัด */
export const standingTile = (map: GameMap, b: Body): TileXY => ({ tx: Math.floor(b.x / map.tile), ty: Math.floor((b.y - 1e-3) / map.tile) });
/** ช่องตรงหน้าตามทิศที่หัน ห่าง `dist` ช่อง (Action ใช้ BALANCE.actions.rangeTiles) */
export function frontTile(map: GameMap, b: Body, facing: Facing, dist = 1): TileXY {
  const s = standingTile(map, b), d = FACING[facing];
  return { tx: s.tx + d.tx * dist, ty: s.ty + d.ty * dist };
}
export const inMap = (map: GameMap, t: TileXY) => t.tx >= 0 && t.ty >= 0 && t.tx < map.cols && t.ty < map.rows;
/** ช่องนี้ทึบไหม (Collision แบบ tile หรือ object ที่ทับช่อง) */
export const tileSolid = (map: GameMap, t: TileXY) =>
  !inMap(map, t) || map.solid[t.ty * map.cols + t.tx] === 1 || map.solidRects.some((s) => overlap(tileRect(map, t), s));
export const tileRect = (map: GameMap, t: TileXY): Rect => ({ x: t.tx * map.tile, y: t.ty * map.tile, w: map.tile, h: map.tile });
/** แปลงที่ช่องนี้อยู่ (นับจากกึ่งกลางช่อง) — null = ไม่ใช่ที่ดินฟาร์ม */
export function plotAt(map: GameMap, t: TileXY): string | null {
  const cx = (t.tx + 0.5) * map.tile, cy = (t.ty + 0.5) * map.tile;
  for (const [name, r] of map.plots) if (cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) return name;
  return null;
}

/** ทิศที่ client ส่ง (เจตนา) */
export interface MoveIntent { dx: -1 | 0 | 1; dy: -1 | 0 | 1 }
export interface Body { x: number; y: number }
export interface MoveParams { speedTilesPerSec: number; /** กล่องชนรอบเท้า (พิกเซล) — x,y ของ body = กึ่งกลางเท้า */ hitbox: { w: number; h: number } }

export const boxOf = (b: Body, p: MoveParams): Rect => ({ x: b.x - p.hitbox.w / 2, y: b.y - p.hitbox.h, w: p.hitbox.w, h: p.hitbox.h });

/**
 * ขยับ 1 tick แบบแยกแกน (ชนแล้วไถลตามกำแพงได้) · เดินทแยงความเร็วเท่าเดินตรง
 * ถ้าระยะต่อ tick ยาวกว่าครึ่ง tile แบ่งเป็นช่วงย่อย กันทะลุกำแพงบาง
 */
export function step(map: GameMap, b: Body, intent: MoveIntent, dtMs: number, p: MoveParams): Body {
  if (!intent.dx && !intent.dy) return b;
  const len = Math.hypot(intent.dx, intent.dy);
  const dist = (p.speedTilesPerSec * map.tile * dtMs) / 1000;
  const parts = Math.max(1, Math.ceil(dist / (map.tile / 2)));
  let { x, y } = b;
  for (let i = 0; i < parts; i++) {
    const vx = (intent.dx / len) * (dist / parts), vy = (intent.dy / len) * (dist / parts);
    x = slide(map, x, vx, (nx) => boxOf({ x: nx, y }, p));
    y = slide(map, y, vy, (ny) => boxOf({ x, y: ny }, p));
  }
  return { x, y };
}

/** ขยับแกนเดียว: ไปได้เต็มก็ไปเต็ม ไม่งั้นค้นหาระยะไกลสุดที่ไม่ชน (ชิดกำแพงพอดี ไม่ค้างห่าง) */
function slide(map: GameMap, from: number, v: number, box: (n: number) => Rect): number {
  if (!v) return from;
  if (!blocked(map, box(from + v))) return from + v;
  let lo = 0, hi = 1;
  for (let k = 0; k < 12; k++) {
    const mid = (lo + hi) / 2;
    if (blocked(map, box(from + v * mid))) hi = mid; else lo = mid;
  }
  return from + v * lo;
}

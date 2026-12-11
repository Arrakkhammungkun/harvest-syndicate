import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseTiledMap, type GameMap } from "../../../shared/tilemap.js";

/** โหลดแมป .tmj ทั้งหมดจาก public/game/maps (ไฟล์เดียวกับที่ client โหลด) — id = ชื่อไฟล์ */
export function loadMaps(dir = path.resolve("public/game/maps"), opts: { includeDev?: boolean } = {}): Map<string, GameMap> {
  const maps = new Map<string, GameMap>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".tmj")).sort()) {
    const m = parseTiledMap(f.replace(/\.tmj$/, ""), JSON.parse(readFileSync(path.join(dir, f), "utf8")));
    if (m.properties.devOnly && !opts.includeDev) continue;
    maps.set(m.id, m);
  }
  for (const m of maps.values())
    for (const d of m.doors) {
      const t = maps.get(d.targetMap);
      if (!t) throw new Error(`map ${m.id}: ประตูไป "${d.targetMap}" ที่ไม่มี`);
      if (!t.spawns.has(d.targetSpawn)) throw new Error(`map ${m.id}: ประตูไปจุด "${d.targetSpawn}" ที่ไม่มีใน ${t.id}`);
    }
  return maps;
}

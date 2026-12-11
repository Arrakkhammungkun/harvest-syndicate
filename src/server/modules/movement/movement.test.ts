import { describe, expect, it } from "vitest";
import { loadMaps } from "./maps.js";
import { createMovement } from "./service.js";

const P = { speedTilesPerSec: 4, hitbox: { w: 20, h: 12 } }; // ค่าทดสอบ
const maps = loadMaps(undefined, { includeDev: true });
const mk = () => ({ zone: "", x: 0, y: 0, facing: "down" as const, moving: false, away: false }) as { zone: string; x: number; y: number; facing: "up" | "down" | "left" | "right"; moving: boolean; away: boolean };

describe("movement (แมป dev)", () => {
  it("โหลดแมป dev + production ไม่โหลดแมป dev", () => {
    expect([...maps.keys()]).toEqual(["dev-house", "dev-sandbox"]);
    expect(loadMaps().size).toBe(0);
  });

  it("เกิดที่จุด start · ไม่มีเจตนา = ไม่ขยับ · ส่งทิศ = ขยับและหัน", () => {
    const m = createMovement(maps, P, { zone: "dev-sandbox", spawn: "start" });
    const p = mk();
    m.spawn(p);
    const start = { x: p.x, y: p.y };
    expect(start).toEqual(maps.get("dev-sandbox")!.spawns.get("start"));
    m.tick([["a", p]], 50);
    expect({ x: p.x, y: p.y, moving: p.moving }).toEqual({ ...start, moving: false });
    m.setIntent("a", { dx: 1, dy: 0 });
    m.tick([["a", p]], 50);
    expect(p.x).toBeGreaterThan(start.x);
    expect(p).toMatchObject({ facing: "right", moving: true });
  });

  it("เดินขึ้นไปชนประตูบ้าน → ย้ายเข้า dev-house · เดินลงประตูในบ้าน → กลับออกมาหน้าบ้าน", () => {
    const m = createMovement(maps, P, { zone: "dev-sandbox", spawn: "fromHouse" });
    const p = mk();
    m.spawn(p);
    m.setIntent("a", { dx: 0, dy: -1 });
    for (let i = 0; i < 40 && p.zone === "dev-sandbox"; i++) m.tick([["a", p]], 50);
    expect(p.zone).toBe("dev-house");
    m.setIntent("a", { dx: 0, dy: 1 });
    for (let i = 0; i < 40 && p.zone === "dev-house"; i++) m.tick([["a", p]], 50);
    expect(p.zone).toBe("dev-sandbox");
    expect({ x: p.x, y: p.y }).toEqual(maps.get("dev-sandbox")!.spawns.get("fromHouse"));
  });

  it("หลุดเน็ต (away) → หยุดขยับแม้มีเจตนาค้าง", () => {
    const m = createMovement(maps, P, { zone: "dev-sandbox", spawn: "start" });
    const p = mk();
    m.spawn(p);
    m.setIntent("a", { dx: 1, dy: 0 });
    p.away = true;
    const x = p.x;
    m.tick([["a", p]], 500);
    expect(p.x).toBe(x);
  });

  it("จุดเกิดไม่มีจริง → error ตอนบูต", () => {
    expect(() => createMovement(maps, P, { zone: "dev-sandbox", spawn: "nope" })).toThrow();
  });

  it("โดนหวด: กระเด็น 1 ช่อง · ชนรั้วหยุดชิดรั้ว · ปลายทางเป็นประตู = ไม่กระเด็น · ช้าลงถึงเวลาที่กำหนด", () => {
    const m = createMovement(maps, P, { zone: "dev-sandbox", spawn: "start" });
    const p = mk();
    m.spawn(p, "a");
    // ที่โล่ง: กระเด็นขวา 1 ช่องเต็ม
    Object.assign(p, { x: 144, y: 320 });
    expect(m.knockback("a", "right", 1)).toBe(true);
    expect({ x: p.x, y: p.y }).toEqual({ x: 176, y: 320 });
    // รั้ว (y 384–416) อยู่ใต้: ยืน y=380 กระเด็นลง → หยุดชิดรั้ว ไม่ทะลุ
    Object.assign(p, { x: 144, y: 380 });
    m.knockback("a", "down", 1);
    expect(p.y).toBeLessThanOrEqual(384);
    // ใต้ประตู (ประตู x 320–352, y 224–240): ยืน y=272 กระเด็นขึ้นไปทับประตู → ไม่ขยับ (กันวาร์ปเข้าบ้าน)
    Object.assign(p, { x: 336, y: 272 });
    expect(m.knockback("a", "up", 1)).toBe(false);
    expect({ x: p.x, y: p.y, zone: p.zone }).toEqual({ x: 336, y: 272, zone: "dev-sandbox" });
    // ช้า 50% ถึง t=1000: เดิน 50 ms ได้ครึ่งเดียว · หลังหมดเวลากลับปกติ
    Object.assign(p, { x: 144, y: 320 });
    m.slow("a", 0.5, 1000);
    m.setIntent("a", { dx: 1, dy: 0 });
    m.tick([["a", p]], 50, 500);
    const slowDx = p.x - 144;
    m.tick([["a", p]], 50, 1000);
    expect(p.x - 144 - slowDx).toBeCloseTo(slowDx * 2);
  });
});

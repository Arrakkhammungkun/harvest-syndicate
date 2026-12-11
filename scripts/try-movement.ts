/**
 * ลองเดินแบบ server ตัดสิน (#38) กับ server บนเครื่อง
 *   1) `pnpm dev` (แมป dev-sandbox / dev-house โหลดเฉพาะเครื่อง dev · เปิด DEV_LOGIN ให้)   2) `pnpm try:movement`
 * ล็อกอิน dev 2 บัญชี (ต้องล็อกอินก่อนเข้าห้อง — #37)
 */
import type { Room } from "@colyseus/sdk";
import { devClient } from "./lib/dev-login.js";

const { client } = await devClient("try-move-a", "ลองเดินA");
let a: Room = await client.joinOrCreate("town");
const b = await (await devClient("try-move-b", "ลองเดินB")).client.joinOrCreate("town"); // อีกคนไว้ดูว่าคนอื่นเห็นอะไร
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const me = () => (a.state as any).players.get(a.sessionId) as { zone: string; x: number; y: number; facing: string; away: boolean };
const seenByB = () => (b.state as any).players.get(a.sessionId) as { away: boolean; x: number; y: number } | undefined;
const pos = () => `${me().zone} (${Math.round(me().x)}, ${Math.round(me().y)}) หัน ${me().facing}`;
const acks: any[] = [];
a.onMessage("ack", (x) => acks.push(x));
let req = 1;
const move = (dx: number, dy: number) => a.send("movement.move", { reqId: req++, data: { dx, dy } });
const until = async (cond: () => boolean, ms = 4000) => { const t = Date.now(); while (!cond() && Date.now() - t < ms) await sleep(25); return cond(); };

let pass = 0, fail = 0;
const check = (label: string, ok: boolean, got: string) => { ok ? pass++ : fail++; console.log(`${ok ? "✅" : "❌"} ${label.padEnd(44)} ${got}`); };

await sleep(200);
const start = { ...me() };
check("เกิดที่จุด start ของ dev-sandbox", start.zone === "dev-sandbox", pos());

a.send("move", { x: 9999, y: 9999 });
await sleep(200);
check("ส่งตำแหน่งเองแบบเก่า (วาร์ป) → ไม่ขยับ", me().x === start.x && acks.at(-1)?.code === "unknown_message", `${pos()} · ack ${acks.at(-1)?.code}`);

move(1, 0); await sleep(1000); move(0, 0); await sleep(150);
const moved = me().x - start.x;
check("ส่งทิศขวา ~1 วินาที → server ขยับให้", moved > 32, `ขยับ ${Math.round(moved)} px (${(moved / 32).toFixed(1)} ช่อง) · ${pos()}`);
check("คนอื่นเห็นตำแหน่งเดียวกัน", Math.abs((seenByB()?.x ?? 0) - me().x) < 1, `B เห็น x=${Math.round(seenByB()?.x ?? -1)}`);

move(-1, 0); await sleep(3000); move(0, 0); await sleep(150);
check("เดินซ้ายยาวๆ → หยุดที่ขอบแมป ไม่หลุดออก", me().x >= 10 && me().x <= 11, pos());

// ไปหน้าประตูบ้าน (x≈336) แล้วเดินขึ้น
move(1, 0); await until(() => me().x >= 330); move(0, 0);
move(0, -1); const entered = await until(() => me().zone === "dev-house"); move(0, 0);
check("เดินขึ้นชนประตูบ้าน → เข้า dev-house", entered, pos());
move(0, 1); const out = await until(() => me().zone === "dev-sandbox"); move(0, 0);
check("เดินลงประตูในบ้าน → ออกมาหน้าบ้าน", out, pos());

const token = a.reconnectionToken;
a.reconnection.enabled = false;
const before = { x: me().x, y: me().y };
await a.leave(false); // หลุดเน็ต (ไม่ได้กดออก)
await sleep(400);
check("หลุดเน็ต → ตัวละครยังอยู่ในโลก (away)", seenByB()?.away === true, `B เห็น away=${seenByB()?.away}`);
a = await client.reconnect(token);
await sleep(300);
check("กลับมาเชื่อมต่อ → ตัวเดิม ตำแหน่งเดิม", !!seenByB() && seenByB()!.away === false && Math.abs(me().x - before.x) < 1, pos());

await a.leave();
await sleep(300);
check("กดออกจริง → ตัวละครหายจากโลก", seenByB() === undefined, `B เห็น ${seenByB() ? "ยังอยู่" : "หายแล้ว"}`);
await b.leave();
console.log(`\nสรุป: ผ่าน ${pass} ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);

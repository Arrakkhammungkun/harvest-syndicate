/**
 * ลองงานดูแล server (#43): /health · log JSON · ปิดแบบนุ่มนวล · DB ฟังแค่ localhost
 *   `pnpm try:ops` — สคริปต์เปิด server เอง (พอร์ต 2598, DB ในหน่วยความจำ) แล้วสั่งปิดด้วย SIGTERM · ไม่ต้องเปิดอะไรก่อน
 */
import { execFileSync, spawn } from "node:child_process";

const PORT = process.env.TRY_OPS_PORT ?? "2598";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (label: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${label.padEnd(44)} ${typeof got === "string" ? got : JSON.stringify(got)}${ok ? "" : `   (ควรได้ ${JSON.stringify(want)})`}`);
};

const lines: string[] = [];
// รัน node ตรง (ไม่ผ่าน npx) เพื่อให้ SIGTERM ถึง server จริง
const srv = spawn(process.execPath, ["--import", "tsx", "src/server/index.ts"], {
  env: { ...process.env, PORT, LOG_FORMAT: "json", DATABASE_URL: "postgres://x:x@127.0.0.1:1/x", SCHEDULER_TICK_SECONDS: "3600" },
  stdio: ["ignore", "pipe", "pipe"],
});
for (const s of [srv.stdout, srv.stderr]) s.on("data", (b: Buffer) => lines.push(...b.toString().split("\n").filter((l) => l.trim())));
const exited = new Promise<number | null>((r) => srv.on("exit", (code) => r(code)));

const health = () => fetch(`http://localhost:${PORT}/health`).then(async (r) => ({ status: r.status, ...(await r.json()) }), () => null);
let h: Awaited<ReturnType<typeof health>> = null;
for (let i = 0; i < 60 && !h; i++) { await sleep(500); h = await health(); }
if (!h) { console.error("server ไม่ขึ้น:\n" + lines.join("\n")); srv.kill("SIGKILL"); process.exit(1); }

check("1) GET /health ตอน server พร้อม", [h.status, h.ok, h.db, h.shuttingDown], [200, true, "up", false]);
const parsed = lines.map((l) => { try { return JSON.parse(l) as { level: string; msg: string; t: string }; } catch { return null; } });
check("2) log เป็น JSON ทุกบรรทัด", parsed.every((p) => p && p.t && p.level && p.msg) ? `${lines.length} บรรทัด JSON` : lines.find((_, i) => !parsed[i]), `${lines.length} บรรทัด JSON`);
check("3) log บอกว่าพร้อม + พอร์ต", parsed.some((p: any) => p?.msg === "Harvest Syndicate พร้อม" && String(p.port) === PORT), true);
check("4) ต่อ Postgres ไม่ได้ → เตือนเป็น level warn", parsed.some((p) => p?.level === "warn" && p.msg.includes("PGlite")), true);

const t0 = Date.now();
srv.kill("SIGTERM");
const code = await Promise.race([exited, sleep(15_000).then(() => "ค้าง")]);
check("5) SIGTERM → ปิดเองเรียบร้อย exit 0", code, 0);
const msgs = lines.map((l) => { try { return JSON.parse(l).msg as string; } catch { return ""; } });
check("6) log ลำดับการปิด", msgs.filter((m) => m === "กำลังปิด server" || m === "ปิด server เรียบร้อย"), ["กำลังปิด server", "ปิด server เรียบร้อย"]);
check("7) ปิดเสร็จภายใน 10 วิ", Date.now() - t0 < 10_000, true);
check("8) หลังปิด /health ต่อไม่ได้แล้ว", await health(), null);

try {
  const cfg = execFileSync("docker", ["compose", "config", "--format", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const ports = (JSON.parse(cfg).services.db.ports as { host_ip?: string; published: string }[]).map((p) => `${p.host_ip ?? "0.0.0.0"}:${p.published}`);
  check("9) docker-compose: DB ฟังแค่ localhost", ports, ["127.0.0.1:5432"]);
} catch {
  console.log("⏭️  9) ข้ามเช็ก docker-compose (ไม่มี docker ในเครื่อง)");
}

console.log(`\nผล: ผ่าน ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);

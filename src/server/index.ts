import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { config } from "./core/config.js";
import { healthRoute } from "./core/health.js";
import { colyseusLogger, log, logFormat } from "./core/log.js";
import { allJobs, allModules } from "./core/registry.js";
import { setRuntime } from "./core/runtime.js";
import { createScheduler } from "./core/scheduler.js";
import { openDatabase } from "./db/open.js";
import { registerAllModules } from "./modules/index.js";
import { calendar } from "./modules/world/clock.js";
import { initWorld } from "./modules/world/service.js";
import { TownRoom } from "./rooms/TownRoom.js";

registerAllModules();

// 1) DB + migration  2) สถานะโลก  3) scheduler  4) HTTP/WebSocket
const startedAt = Date.now();
const { db, kind, close: closeDb } = await openDatabase();
const world = await initWorld(db, { epochOverride: config.WORLD_EPOCH ? Date.parse(config.WORLD_EPOCH) : undefined });
setRuntime({ db, world });
const stopScheduler = createScheduler(db, world.epoch, allJobs(), (r) => {
  if (r.status === "done") log.info("job เสร็จ", { job: r.job, period: r.period });
  if (r.status === "failed") log.error("job พัง", { job: r.job, period: r.period, err: r.error });
}).start(config.SCHEDULER_TICK_SECONDS * 1000);

let shuttingDown = false;
const app = express();
healthRoute(app, { db: () => db, isShuttingDown: () => shuttingDown, startedAt });
const api = express.Router();
for (const m of allModules()) m.routes?.(api);
app.use("/api", api);
// error ที่ไม่ได้ดักใน /api → JSON 500 (ไม่ส่งหน้า HTML/stack ของ Express ออกไป) · รายละเอียดอยู่ใน log
app.use("/api", (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  log.error("API พัง", { err });
  if (!res.headersSent) res.status(500).json({ ok: false, code: "internal_error" });
});
app.use(express.static(path.resolve("dist/client")));

const httpServer = createServer(app);
const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer, maxPayload: config.WS_MAX_PAYLOAD_BYTES }),
  logger: colyseusLogger,
  greet: logFormat() !== "json", // ป้าย ASCII ของ Colyseus ไม่ใช่ JSON — โชว์เฉพาะ dev
});
gameServer.define("town", TownRoom);

/**
 * ปิดแบบนุ่มนวล (#43) — Colyseus ดัก SIGINT/SIGTERM ให้แล้ว: ก่อนปิด → ตัดผู้เล่นออกจากห้อง → หลังปิด → exit
 * ก่อนปิด: /health ตอบ 503 + หยุด scheduler (รองานรอบที่กำลังรันให้จบ ไม่ตัดกลาง Tx) · หลังปิด: ปิด DB pool
 * ค้างเกิน SHUTDOWN_TIMEOUT_SECONDS → บังคับปิด
 */
gameServer.onBeforeShutdown(async () => {
  shuttingDown = true;
  log.info("กำลังปิด server", { timeoutSec: config.SHUTDOWN_TIMEOUT_SECONDS });
  setTimeout(() => {
    log.error("ปิดไม่ทันเวลา บังคับปิด", { timeoutSec: config.SHUTDOWN_TIMEOUT_SECONDS });
    process.exit(1);
  }, config.SHUTDOWN_TIMEOUT_SECONDS * 1000).unref();
  await stopScheduler();
});
gameServer.onShutdown(async () => {
  await closeDb();
  log.info("ปิด server เรียบร้อย");
});

await gameServer.listen(config.PORT);
const cal = calendar(Date.now(), world.epoch);
log.info("Harvest Syndicate พร้อม", { port: config.PORT, modules: allModules().map((m) => m.id).join(","), db: kind });
log.info("เวลาโลก", { epoch: new Date(world.epoch).toISOString(), year: cal.year, month: cal.month, day: cal.dayOfMonth, season: cal.season });

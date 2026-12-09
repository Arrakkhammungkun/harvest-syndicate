import { createServer } from "node:http";
try { process.loadEnvFile(); } catch { /* ไม่มี .env — ใช้ค่า default */ }
import path from "node:path";
import express from "express";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { TownRoom } from "./TownRoom.js";
import { worldDay } from "./world.js";

const app = express();
app.get("/api/world", (_req, res) => { res.json({ day: worldDay() }); });
app.use(express.static(path.resolve("dist/client")));

const httpServer = createServer(app);
const gameServer = new Server({ transport: new WebSocketTransport({ server: httpServer }) });
gameServer.define("town", TownRoom);

const port = Number(process.env.PORT ?? 2567);
await gameServer.listen(port);
console.log(`Harvest Syndicate listening on :${port}`);

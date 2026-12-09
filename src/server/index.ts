import { createServer } from "node:http";
import path from "node:path";
import express from "express";
import { Server } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { config } from "./core/config.js";
import { allJobs, allModules } from "./core/registry.js";
import { startScheduler } from "./core/scheduler.js";
import { registerAllModules } from "./modules/index.js";
import { TownRoom } from "./TownRoom.js";

registerAllModules();

const app = express();
const api = express.Router();
for (const m of allModules()) m.routes?.(api);
app.use("/api", api);
app.use(express.static(path.resolve("dist/client")));

const httpServer = createServer(app);
const gameServer = new Server({ transport: new WebSocketTransport({ server: httpServer }) });
gameServer.define("town", TownRoom);

await gameServer.listen(config.PORT);
await startScheduler(allJobs());
console.log(`Harvest Syndicate listening on :${config.PORT} (modules: ${allModules().map((m) => m.id).join(", ")})`);

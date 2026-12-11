import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMemoryDb } from "../db/memory-db.js";
import type { Database } from "../db/types.js";
import { healthRoute, type HealthDeps } from "./health.js";

let db: Database, close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createMemoryDb()));
afterAll(() => close());

async function get(deps: Partial<HealthDeps>) {
  const app = express();
  healthRoute(app, { db: () => db, isShuttingDown: () => false, startedAt: 0, now: () => 90_500, ...deps });
  const s = createServer(app);
  await new Promise<void>((r) => s.listen(0, r));
  const r = await fetch(`http://localhost:${(s.address() as AddressInfo).port}/health`);
  s.close();
  return { status: r.status, body: await r.json() };
}

describe("/health (#43)", () => {
  it("DB ตอบ → 200", async () => {
    expect(await get({})).toEqual({ status: 200, body: { ok: true, db: "up", shuttingDown: false, uptimeSec: 90 } });
  });

  it("กำลังปิด server → 503 (ตัวคุม process หยุดส่งคนเข้า)", async () => {
    expect(await get({ isShuttingDown: () => true })).toMatchObject({ status: 503, body: { ok: false, db: "up", shuttingDown: true } });
  });

  it("DB พัง → 503 ไม่หลุดรายละเอียด error", async () => {
    const broken = { execute: () => Promise.reject(new Error("password authentication failed for user harvest")) } as unknown as Database;
    const r = await get({ db: () => broken });
    expect(r).toMatchObject({ status: 503, body: { ok: false, db: "down" } });
    expect(JSON.stringify(r.body)).not.toContain("password");
  });

  it("DB ค้าง → 503 ภายในเวลาที่กำหนด", async () => {
    const hung = { execute: () => new Promise(() => {}) } as unknown as Database;
    const t = Date.now();
    expect((await get({ db: () => hung, dbTimeoutMs: 100 })).body.db).toBe("down");
    expect(Date.now() - t).toBeLessThan(2000);
  });
});

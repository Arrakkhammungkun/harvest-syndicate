import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { schedulerState } from "../db/schema/index.js";
import type { JobDef } from "./module.js";

/** รันงานตามรอบ + จำเวลารันล่าสุดใน DB เพื่อไล่รอบที่ตกหล่นตอน restart */
export async function startScheduler(jobs: JobDef[]) {
  for (const job of jobs) {
    const [row] = await db.select().from(schedulerState).where(eq(schedulerState.job, job.id));
    const last = row?.lastRunAt.getTime();
    const missed = last ? Math.floor((Date.now() - last) / job.intervalMs) : 0;
    const tick = async (missedRuns: number) => {
      try { await job.run({ missedRuns }); } catch (e) { console.error(`[job ${job.id}]`, e); return; }
      const now = new Date();
      await db.insert(schedulerState).values({ job: job.id, lastRunAt: now })
        .onConflictDoUpdate({ target: schedulerState.job, set: { lastRunAt: now } });
    };
    if (missed > 0) void tick(missed);
    setInterval(() => void tick(0), job.intervalMs).unref();
  }
}

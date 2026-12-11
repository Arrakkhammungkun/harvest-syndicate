import { describe, expect, it } from "vitest";
import { createLogger, formatLog } from "./log.js";

const AT = new Date("2026-12-11T07:00:00Z");

describe("log (#43)", () => {
  it("json: 1 บรรทัด = 1 เหตุการณ์ มีเวลา/ระดับ/ข้อความ/ฟิลด์", () => {
    expect(JSON.parse(formatLog("json", "info", "job เสร็จ", { job: "market.billing", period: 3 }, AT))).toEqual({
      t: "2026-12-11T07:00:00.000Z", level: "info", msg: "job เสร็จ", job: "market.billing", period: 3,
    });
  });

  it("json: Error ถูกแปลงเป็น name/message/stack (ไม่หายเป็น {})", () => {
    const line = JSON.parse(formatLog("json", "error", "job พัง", { err: new Error("boom", { cause: new Error("db") }) }, AT));
    expect(line.err).toMatchObject({ name: "Error", message: "boom", cause: { message: "db" } });
    expect(line.err.stack).toContain("boom");
  });

  it("pretty: อ่านง่ายสำหรับ dev", () => {
    expect(formatLog("pretty", "warn", "ต่อ DB ไม่ได้", { reason: "ECONNREFUSED" })).toBe("⚠️  ต่อ DB ไม่ได้ reason=ECONNREFUSED");
    expect(formatLog("pretty", "info", "พร้อม", { port: 2567 })).toBe("พร้อม port=2567");
  });

  it("info ไป stdout · warn/error ไป stderr", () => {
    const out: [string, string][] = [];
    const l = createLogger("json", (level, line) => out.push([level, JSON.parse(line).msg]));
    l.info("a"); l.warn("b"); l.error("c");
    expect(out).toEqual([["info", "a"], ["warn", "b"], ["error", "c"]]);
  });
});

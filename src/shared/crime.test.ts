import { describe, expect, it } from "vitest";
import { theftCapAllows } from "./crime.js";

describe("theftCapAllows (เพดาน 25% ปัดลง)", () => {
  it("สุก 3 ต้น = ไม่ได้ · 4 ต้น = ได้ 1 · 8 ต้น = ได้ 2", () => {
    expect(theftCapAllows(3, 0)).toBe(false);
    expect(theftCapAllows(4, 0)).toBe(true);
    expect(theftCapAllows(3, 1)).toBe(false); // สุกเหลือ 3 + โดนไป 1 = ⌊1⌋ → เต็ม
    expect(theftCapAllows(8, 0)).toBe(true);
    expect(theftCapAllows(7, 1)).toBe(true);
    expect(theftCapAllows(6, 2)).toBe(false);
  });
});

import type { GameModule } from "../../core/module.js";
import { worldDay } from "./clock.js";

/** ตัวอย่างโมดูลขนาดเล็กที่สุด (Domain A: เวลา) — ใช้เป็นแม่แบบเวลาเพิ่ม Domain อื่น */
export const worldModule: GameModule = {
  id: "world",
  domain: "A",
  routes: (r) => { r.get("/world", (_req, res) => { res.json({ day: worldDay() }); }); },
};

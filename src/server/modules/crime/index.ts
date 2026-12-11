import { ClientMessages } from "../../../shared/protocol.js";
import { GameError } from "../../core/errors.js";
import type { GameModule, MessageContext } from "../../core/module.js";
import { runtime } from "../../core/runtime.js";
import { getFarm } from "../farm/index.js";
import { getMovement } from "../movement/index.js";
import { createTheft, type Theft, type TheftNotifier } from "./service.js";

/** ห้องเกมลงทะเบียนช่องทางส่งข้อความถึงผู้เล่นไว้ที่นี่ (ยังไม่มีห้อง = ไม่ส่ง) */
let notifier: TheftNotifier | null = null;
export const setTheftNotifier = (n: TheftNotifier) => void (notifier = n);

let theft: Theft | null = null;
export function getTheft(): Theft {
  return (theft ??= createTheft({
    maps: getMovement().maps,
    farm: getFarm(),
    notify: {
      raidAlert: (id, p) => notifier?.raidAlert(id, p),
      raidEnded: (id, p) => notifier?.raidEnded(id, p),
      castEnded: (id, p) => notifier?.castEnded(id, p),
    },
    // staminaUsedLast24h: รอบันทึกการใช้ Stamina (#75) — ตอนนี้ตรวจแค่อายุบัญชี
  }));
}

const who = (ctx: MessageContext) => {
  if (ctx.playerId == null) throw new GameError("not_allowed");
  return ctx.playerId;
};

/** Domain D: ขโมยผักแบบร่าย (#83 ส่วน 1) — หวดไล่/ของหล่น/Shipping Bin อยู่ในส่วน 2 */
export const crimeModule: GameModule = {
  id: "crime",
  domain: "D",
  messages: [
    {
      name: "crime.steal",
      schema: ClientMessages["crime.steal"],
      handler: async (ctx, d: { tileX: number; tileY: number }) => {
        const playerId = who(ctx);
        const body = getMovement().locate(ctx.sessionId);
        if (!body || body.away) throw new GameError("not_allowed");
        await getTheft().start(runtime().db, { playerId, body, ...d }, Date.now());
      },
    },
    {
      name: "crime.stealCancel",
      schema: ClientMessages["crime.stealCancel"],
      handler: (ctx) => getTheft().cancel(runtime().db, who(ctx), Date.now()),
    },
  ],
};

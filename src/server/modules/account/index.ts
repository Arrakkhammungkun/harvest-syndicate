import { config } from "../../core/config.js";
import type { GameModule } from "../../core/module.js";
import { runtime } from "../../core/runtime.js";
import { createAccounts, type Accounts } from "./service.js";

/** ห้องเกมลงทะเบียนตัวเตะผู้เล่นไว้ที่นี่ (ลบตัวละครระหว่างออนไลน์ → ตัดออกจากห้อง) */
let kickHook: ((playerId: number) => void) | null = null;
export const onCharacterDeleted = (fn: (playerId: number) => void) => void (kickHook = fn);

let accounts: Accounts | null = null;
export function getAccounts(): Accounts {
  return (accounts ??= createAccounts({
    db: () => runtime().db,
    config: {
      google: config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET ? { clientId: config.GOOGLE_CLIENT_ID, clientSecret: config.GOOGLE_CLIENT_SECRET } : undefined,
      redirectUris: config.GOOGLE_REDIRECT_URIS,
      allowedOrigins: config.AUTH_ALLOWED_ORIGINS,
      trustProxy: config.TRUST_PROXY,
      sessionTtlDays: config.SESSION_TTL_DAYS,
      devLogin: config.DEV_LOGIN,
      nameMin: config.CHARACTER_NAME_MIN,
      nameMax: config.CHARACTER_NAME_MAX,
      deleteCooldownHours: config.CHARACTER_DELETE_COOLDOWN_HOURS,
    },
    onCharacterDeleted: (id) => kickHook?.(id),
  }));
}

/** Domain G: บัญชี/ล็อกอิน/ตัวละคร (#37) — HTTP เท่านั้น ไม่มี message ในห้อง */
export const accountModule: GameModule = {
  id: "account",
  domain: "G",
  routes: (r) => getAccounts().routes(r),
};

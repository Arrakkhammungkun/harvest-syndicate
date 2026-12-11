import { createHash, randomBytes } from "node:crypto";

/**
 * Google Login แบบ Authorization Code + PKCE (ไม่ใช้ไลบรารีเพิ่ม)
 * ขอแค่ scope `openid` → ได้ `sub` (รหัสถาวรของบัญชี Google) อย่างเดียว ไม่ขออีเมล/ชื่อ/รูป
 *
 * id_token ได้มาจาก token endpoint ของ Google โดยตรงผ่าน HTTPS พร้อม client secret
 * → ตามเอกสาร Google ไม่ต้องตรวจลายเซ็น (https://developers.google.com/identity/openid-connect/openid-connect)
 * แต่ยังตรวจ iss / aud / exp ทุกครั้ง
 */
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export interface GoogleClient { clientId: string; clientSecret: string }
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export const b64url = (b: Buffer) => b.toString("base64url");
export const randomToken = (bytes = 32) => b64url(randomBytes(bytes));

export function pkcePair() {
  const verifier = randomToken(32);
  return { verifier, challenge: b64url(createHash("sha256").update(verifier).digest()) };
}

export function googleAuthUrl(g: GoogleClient, p: { redirectUri: string; state: string; challenge: string }): string {
  const u = new URL(GOOGLE_AUTH_URL);
  u.search = new URLSearchParams({
    client_id: g.clientId,
    redirect_uri: p.redirectUri,
    response_type: "code",
    scope: "openid",
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return u.toString();
}

/** แลก code → `sub` · โยน Error ถ้าไม่ผ่านข้อใดข้อหนึ่ง (ข้อความไว้ใน log เท่านั้น) */
export async function exchangeGoogleCode(g: GoogleClient, p: { code: string; redirectUri: string; verifier: string }, fetchImpl: FetchLike, nowMs: number): Promise<{ sub: string }> {
  const res = await fetchImpl(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: p.code,
      client_id: g.clientId,
      client_secret: g.clientSecret,
      redirect_uri: p.redirectUri,
      grant_type: "authorization_code",
      code_verifier: p.verifier,
    }).toString(),
  });
  if (!res.ok) throw new Error(`google token endpoint ${res.status}`);
  const body = (await res.json()) as { id_token?: unknown };
  if (typeof body.id_token !== "string") throw new Error("google: no id_token");
  return checkIdToken(body.id_token, g.clientId, nowMs);
}

export function checkIdToken(idToken: string, clientId: string, nowMs: number): { sub: string } {
  const part = idToken.split(".")[1];
  if (!part) throw new Error("id_token: bad format");
  const c = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { iss?: unknown; aud?: unknown; exp?: unknown; sub?: unknown };
  if (typeof c.iss !== "string" || !ISSUERS.includes(c.iss)) throw new Error("id_token: bad iss");
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(clientId)) throw new Error("id_token: bad aud");
  if (typeof c.exp !== "number" || c.exp * 1000 <= nowMs) throw new Error("id_token: expired");
  if (typeof c.sub !== "string" || !c.sub) throw new Error("id_token: no sub");
  return { sub: c.sub };
}

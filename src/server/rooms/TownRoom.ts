import { Room, Client, ServerError, type AuthContext } from "@colyseus/core";
import { CloseCode, JoinErrorCode, ServerMessages, type Ack } from "../../shared/protocol.js";
import { TownState, PlayerState } from "../../shared/state.js";
import { config } from "../core/config.js";
import { CommandQueue } from "../core/command-queue.js";
import { createDispatcher } from "../core/dispatch.js";
import type { MessageContext } from "../core/module.js";
import { RateLimiter } from "../core/rate-limit.js";
import { allMessages } from "../core/registry.js";
import { getAccounts, onCharacterDeleted } from "../modules/account/index.js";
import { getMovement } from "../modules/movement/index.js";

// คิวและ limiter ใช้ร่วมทุกห้อง — ผู้เล่นคนเดียวมีคิวเดียวแม้เปิดหลายห้อง/แท็บ
// สร้างตอนห้องแรกเปิด (หลัง registerAllModules) ไม่ใช่ตอน import
let shared: ReturnType<typeof createDispatcher> | undefined;
const dispatcher = () =>
  (shared ??= createDispatcher(allMessages(), {
    queue: new CommandQueue(config.CMD_QUEUE_MAX),
    globalLimiter: new RateLimiter({ ratePerSec: config.CMD_RATE_PER_SEC, burst: config.CMD_BURST }),
  }));

/** ห้องเดียวทั้งเมือง + ทุกฟาร์ม (มติ docs/tech/19 ข้อ 0.1) — ในอาคารแยกด้วย `PlayerState.zone` */
export class TownRoom extends Room<{ state: TownState }> {
  state = new TownState();
  patchRate = 50; // 20 Hz

  /** 1 บัญชี = 1 ตัวละคร = 1 การเชื่อมต่อ (มติ 19 ข้อ 0.4) */
  private byPlayer = new Map<number, Client>();
  /** การเชื่อมต่อที่รอต่อกลับ (หลุดเน็ต) — เข้าใหม่จากที่อื่นต้องยกเลิกอันนี้ ไม่งั้นตัวละครเงาค้าง */
  private waiting = new Map<number, ReturnType<Room["allowReconnection"]>>();
  /** sessionId ที่ server เตะเอง — onDrop ห้ามเปิดให้ต่อกลับ */
  private kicked = new Set<string>();

  private ctx(client: Client): MessageContext {
    return { sessionId: client.sessionId, playerId: (client.auth as { playerId?: number } | undefined)?.playerId ?? null };
  }

  /** ต้องล็อกอินและมีตัวละครแล้ว: token จาก `client.auth.token` (สคริปต์) หรือ cookie ของเบราว์เซอร์ (ต้องมาจาก origin ที่อนุญาต) */
  async onAuth(_client: Client, _options: unknown, context: AuthContext) {
    const a = await getAccounts().authenticate({ bearer: context.token, cookieHeader: context.headers.get("cookie"), origin: context.headers.get("origin") });
    if (!a.ok) throw new ServerError(a.code === "account.bad_origin" ? JoinErrorCode.badOrigin : JoinErrorCode.unauthenticated, a.code);
    if (a.playerId == null) throw new ServerError(JoinErrorCode.noCharacter, "account.no_character");
    return { playerId: a.playerId };
  }

  private kick(client: Client, code: number) {
    this.kicked.add(client.sessionId);
    client.leave(code);
  }

  onCreate() {
    onCharacterDeleted((playerId) => {
      const waiting = this.waiting.get(playerId);
      if (waiting) return void waiting.reject(false);
      const c = this.byPlayer.get(playerId);
      if (c) this.kick(c, CloseCode.characterDeleted);
    });
    const movement = getMovement();
    // เดินแบบ server ตัดสิน: ขยับทุก 50 ms ตามทิศที่ client ส่ง (`movement.move`)
    this.setSimulationInterval((dt) => movement.tick(this.state.players.entries(), dt), 50);

    // message ของโมดูลทั้งหมด (และชื่อที่ไม่รู้จัก รวม "move" แบบเก่าที่ส่งตำแหน่ง) เข้าทางเดียวกัน → ตอบ ack เสมอ
    this.onMessage("*", async (client, type, raw) => {
      const ack: Ack = await dispatcher().dispatch(String(type), this.ctx(client), raw);
      client.send(ServerMessages.ack, ack);
    });
  }

  onJoin(client: Client) {
    const playerId = this.ctx(client).playerId!;
    // เข้าจากแท็บ/เครื่องใหม่ → เตะอันเก่า (ทั้งที่ออนไลน์อยู่และที่รอต่อกลับ)
    // อันที่หลุดอยู่ (socket ปิดแล้ว) แค่ยกเลิกการรอ → Colyseus เรียก onLeave ให้ · อันที่ออนไลน์อยู่ต้องตัดสาย
    const old = this.byPlayer.get(playerId);
    const waiting = this.waiting.get(playerId);
    if (waiting) waiting.reject(false);
    else if (old && old !== client) this.kick(old, CloseCode.replaced);
    this.byPlayer.set(playerId, client);

    const p = new PlayerState();
    getMovement().spawn(p, client.sessionId);
    this.state.players.set(client.sessionId, p);
  }

  /** หลุดเน็ต: ตัวละครค้างในโลก (หยุดเดิน) รอกลับมาภายใน RECONNECT_SECONDS */
  onDrop(client: Client) {
    getMovement().stop(client.sessionId);
    const p = this.state.players.get(client.sessionId);
    if (p) p.away = true;
    const playerId = this.ctx(client).playerId!;
    if (config.RECONNECT_SECONDS > 0 && !this.kicked.has(client.sessionId)) {
      const r = this.allowReconnection(client, config.RECONNECT_SECONDS);
      this.waiting.set(playerId, r);
      r.then(() => this.waiting.delete(playerId), () => this.waiting.delete(playerId));
    }
    // ถูกเตะ/ปิดการรอ → ไม่เปิดให้ต่อกลับ Colyseus เรียก onLeave ต่อเอง
  }

  onReconnect(client: Client) {
    const p = this.state.players.get(client.sessionId);
    if (p) p.away = false;
    this.byPlayer.set(this.ctx(client).playerId!, client);
  }

  /** ออกจริง (กดออก หรือหมดเวลารอ) */
  onLeave(client: Client) {
    const playerId = this.ctx(client).playerId;
    if (playerId != null && this.byPlayer.get(playerId)?.sessionId === client.sessionId) this.byPlayer.delete(playerId);
    this.kicked.delete(client.sessionId);
    getMovement().remove(client.sessionId);
    this.state.players.delete(client.sessionId);
    // คิว/limiter ผูกกับ playerId (ใช้ร่วมทุกแท็บ) — ลบเมื่อไม่มีการเชื่อมต่อของผู้เล่นนี้เหลือแล้ว
    if (playerId == null || !this.byPlayer.has(playerId)) dispatcher().forget(this.ctx(client));
  }
}

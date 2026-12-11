import { Room, Client } from "@colyseus/core";
import { ServerMessages, type Ack } from "../../shared/protocol.js";
import { TownState, PlayerState } from "../../shared/state.js";
import { config } from "../core/config.js";
import { CommandQueue } from "../core/command-queue.js";
import { createDispatcher } from "../core/dispatch.js";
import type { MessageContext } from "../core/module.js";
import { RateLimiter } from "../core/rate-limit.js";
import { allMessages } from "../core/registry.js";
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

  private ctx(client: Client): MessageContext {
    return { sessionId: client.sessionId, playerId: null }; // TODO: ผูกบัญชีหลังทำ auth (#37)
  }

  onCreate() {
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
    const p = new PlayerState();
    getMovement().spawn(p, client.sessionId);
    this.state.players.set(client.sessionId, p);
  }

  /** หลุดเน็ต: ตัวละครค้างในโลก (หยุดเดิน) รอกลับมาภายใน RECONNECT_SECONDS */
  onDrop(client: Client) {
    getMovement().stop(client.sessionId);
    const p = this.state.players.get(client.sessionId);
    if (p) p.away = true;
    if (config.RECONNECT_SECONDS > 0) this.allowReconnection(client, config.RECONNECT_SECONDS);
  }

  onReconnect(client: Client) {
    const p = this.state.players.get(client.sessionId);
    if (p) p.away = false;
  }

  /** ออกจริง (กดออก หรือหมดเวลารอ) */
  onLeave(client: Client) {
    getMovement().remove(client.sessionId);
    this.state.players.delete(client.sessionId);
    dispatcher().forget(this.ctx(client));
  }
}

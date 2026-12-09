import { Room, Client } from "@colyseus/core";
import { Schema, MapSchema, type } from "@colyseus/schema";
import { MoveInput } from "../shared/schemas.js";

export class PlayerState extends Schema {
  @type("number") x = 0;
  @type("number") y = 0;
}
export class TownState extends Schema {
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
}

export class TownRoom extends Room<TownState> {
  onCreate() {
    this.setState(new TownState());
    this.setPatchRate(50); // 20 Hz
    this.onMessage("move", (client, raw) => {
      const parsed = MoveInput.safeParse(raw);
      const p = this.state.players.get(client.sessionId);
      if (parsed.success && p) { p.x = parsed.data.x; p.y = parsed.data.y; } // TODO: server-authoritative validation
    });
  }
  onJoin(client: Client) { this.state.players.set(client.sessionId, new PlayerState()); }
  onLeave(client: Client) { this.state.players.delete(client.sessionId); }
}

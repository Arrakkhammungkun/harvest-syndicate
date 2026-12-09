import Phaser from "phaser";
import { Client } from "colyseus.js";
import { render, h } from "preact";

class FarmScene extends Phaser.Scene {
  async create() {
    this.add.text(16, 16, "Harvest Syndicate — scaffold", { fontSize: "16px" });
    const client = new Client(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`);
    try { await client.joinOrCreate("town"); } catch { /* server not running */ }
  }
}

new Phaser.Game({ type: Phaser.AUTO, parent: "game", width: 800, height: 600, pixelArt: true, scene: FarmScene });
render(h("div", null, "UI overlay (Preact)"), document.getElementById("ui")!);

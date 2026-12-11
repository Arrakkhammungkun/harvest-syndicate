import { Schema, MapSchema, type } from "@colyseus/schema";

/**
 * State ที่ server sync ให้ client (20 Hz) — อยู่ใน shared เพื่อให้ client ได้ type เดียวกัน
 * กติกา: ใส่เฉพาะสิ่งที่ทุกคนในห้องเห็นได้ · ข้อมูลส่วนตัว (เงิน/กระเป๋า) ส่งผ่าน message แยก
 */
export class PlayerState extends Schema {
  /** แมป/โซนที่อยู่ (ห้องเดียวทั้งเมือง+ฟาร์ม · ในอาคาร = แมปแยก) — ตรงกับชื่อไฟล์ public/game/maps/<zone>.tmj */
  @type("string") zone = "";
  /** ตำแหน่งกึ่งกลางเท้า (พิกเซล) — server เป็นผู้ตัดสิน client ห้ามส่งมา */
  @type("number") x = 0;
  @type("number") y = 0;
  /** ทิศที่หัน (ไว้เล่นอนิเมชัน) */
  @type("string") facing: "up" | "down" | "left" | "right" = "down";
  @type("boolean") moving = false;
  /** หลุดการเชื่อมต่อ รอกลับมา (allowReconnection) */
  @type("boolean") away = false;
}

export class TownState extends Schema {
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
}

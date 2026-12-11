# src/client/ — เกมฝั่งเบราว์เซอร์ (Phaser 3 + Preact)

ตอนนี้มีแค่ `main.ts` (scaffold) — **FE ยังไม่เริ่ม** โครงด้านล่างคือที่วางไฟล์เมื่อเริ่มเฟส M1

| โฟลเดอร์ (สร้างเมื่อเริ่มใช้) | หน้าที่ |
| :--- | :--- |
| `scenes/` | Phaser Scene: `Boot` (โหลด asset), `World` (แมปกลางแจ้ง), การเปลี่ยนแมปเข้า/ออกอาคาร |
| `net/` | ตัวเชื่อม Colyseus + ส่ง `<module>.<action>` และรับ `ack` ตาม protocol ใน [`docs/tech/19`](../../docs/tech/19-tech-foundation.md) |
| `ui/` | Preact overlay (HUD, กระเป๋า, ตลาด, แชท) ฟอนต์ไทยปกติ |
| `systems/` | ระบบฝั่งจอ: กล้อง, Y-sort, แสงกลางวัน/กลางคืน, input |

**ล็อกอิน (#37):** ต้องล็อกอินก่อนเข้าห้อง — ปุ่ม Google = ลิงก์ไป `/api/auth/google` · server ตั้ง cookie `hs_session` ให้ เบราว์เซอร์แนบตอนต่อ WebSocket เอง (ต้องเปิดเกมจาก origin ใน `AUTH_ALLOWED_ORIGINS`) · เช็กสถานะด้วย `GET /api/auth/me` (ยังไม่มีตัวละคร → `POST /api/character`) · โดนตัดด้วย `CloseCode.replaced` = เข้าจากที่อื่น ห้ามต่อกลับเอง · `main.ts` ตอนนี้ยังไม่มีหน้าล็อกอิน จึงเข้าห้องไม่ได้จนกว่าจะเริ่ม FE

กติกา: Client ส่ง "เจตนา" ไม่ส่งผลลัพธ์ · ชนิดข้อมูลใช้ร่วมจาก `src/shared` · ห้ามคำนวณเงิน/ของเองฝั่ง Client

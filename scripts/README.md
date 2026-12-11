# scripts/ — สคริปต์เครื่องมือของทีม

| ไฟล์ (เพิ่มเมื่อเริ่มใช้) | หน้าที่ | เฟส |
| :--- | :--- | :--- |
| `sync-wiki.py` | สร้าง/อัปเดต [GitHub Wiki](https://github.com/eakkaphop-242/harvest-syndicate/wiki) จาก `docs/` + `README.md` (`--out <dir>` ดูตัวอย่าง, `--push` ส่งขึ้น Wiki) — Wiki เป็นสำเนาอ่านอย่างเดียว ห้ามแก้ในหน้าเว็บ | ใช้แล้ว |
| `make-cover.py` | สร้างภาพปก concept `docs/assets/cover-concept.svg` (pixel art 32px Hi-bit ชั่วคราว ไม่ใช่ Art Direction — ไม่ต้องลงอะไรเพิ่ม · ใส่ชื่อไฟล์ .png ต่อท้ายเพื่อดูตัวอย่าง ต้องมี Pillow) | ใช้แล้ว |
| `try-protocol.ts` | ลอง protocol กับ server บนเครื่อง (`pnpm dev` แล้ว `pnpm try:protocol`) — ใช้คำสั่ง `dev.*` ที่เปิดเฉพาะตอนไม่ใช่ production | ใช้แล้ว |
| `try-ledger.ts` | ลอง ledger (`pnpm try:ledger`): ให้เงิน, ตัดบิลซ้ำ 3 รอบพร้อมกัน, เงินไม่พอแล้ว Tx ยกเลิก, ตรวจบัญชี — ใช้ DB จริงถ้ามี ไม่งั้น PGlite · ลบผู้เล่นทดสอบเองตอนจบ | ใช้แล้ว |
| `try-world.ts` | ลองเวลาโลก (`pnpm try:world`): ปฏิทิน, อากาศ 1 ปีเกม, พยากรณ์, scheduler ไม่ทำซ้ำ + ไล่งวดที่ตกหล่นหลังปิด server — DB ในหน่วยความจำเสมอ (ไม่แตะโลกจริง) | ใช้แล้ว |
| `try-ops.ts` | ลองงานดูแล server (`pnpm try:ops`): เปิด server เอง (พอร์ต 2598, DB ในหน่วยความจำ) → `/health` → log เป็น JSON ทุกบรรทัด → SIGTERM ปิดเรียบร้อย exit 0 → เช็ก `docker-compose` ว่า DB ฟังแค่ localhost | ใช้แล้ว |
| `try-auth.ts` | ลองล็อกอินกับ server ที่เปิดอยู่ (`pnpm dev` แล้ว `pnpm try:auth`): ไม่ล็อกอิน/ไม่มีตัวละครเข้าห้องไม่ได้, สร้างตัวละคร 1 ตัว/บัญชี, เปิดแท็บที่ 2 แท็บแรกโดนเตะ, ลบตัวละครระหว่างออนไลน์, ออกจากระบบ · ใช้ปุ่มล็อกอิน dev (`DEV_LOGIN=1`) แทน Google | ใช้แล้ว |
| `lib/dev-login.ts` | ตัวช่วยล็อกอิน dev + สร้างตัวละครให้สคริปต์ try ที่ต้องเข้าห้อง (`try:movement`, `try:protocol`, `try:auth`) | ใช้แล้ว |
| `try-starter.ts` | ลองชุดเริ่มต้น (`pnpm try:starter`): สร้างตัวละครผ่าน API บัญชีจริง (DB ในหน่วยความจำ) → เครื่องมือไม้ 5 ชิ้น + เมล็ดตามฤดู ×8 + เงิน 50 + แปลง · แปลงเต็ม · แจกซ้ำไม่ได้ · ลบแล้วแปลงคืน · พรวน/หว่านเมล็ดจากชุด | ใช้แล้ว |
| `try-farm.ts` | ลอง Action ทำฟาร์ม (`pnpm try:farm`): แจกแปลง → พรวน/รด/หว่าน/ปุ๋ย/เก็บเกี่ยว และกรณีพลาดทุกรหัส ack (ระยะ, แปลงคนอื่น, คูลดาวน์, ไม่มีของ, ยังไม่สุก, Stamina) · กติกาพืช/Stamina/กระเป๋าเป็นตัวแทนจนกว่า #75/#51/#52/#77/#79 เสร็จ | ใช้แล้ว |
| `try-jobs.ts` | ลองงานตามรอบ (`pnpm try:jobs`): โยนผักลง Bin → ตัดรอบ 6 ชม. → ออฟไลน์มีบิลค้าง/โดนขโมย → Absence Summary · กติกาบิลเป็นกติกาทดสอบจนกว่า #80 เสร็จ | ใช้แล้ว |
| `try-movement.ts` | ลองเดิน (`pnpm dev` แล้ว `pnpm try:movement`): เกิดที่ start, กันวาร์ป, เดินชนขอบ, เข้า-ออกบ้านผ่านประตู, หลุดเน็ตแล้วกลับมาตัวเดิม, ออกจริงแล้วหาย — ใช้แมป dev | ใช้แล้ว |
| `seed.ts` | ใส่ข้อมูลตั้งต้นลง DB dev (พืช ไอเทม ผู้เล่นทดสอบ) | M1 |
| `weekly-meta.sql` | รายงาน Meta รายสัปดาห์จาก `economy_ledger` / `telemetry_events` | M2 |

สคริปต์ตรวจเอกสารอยู่ที่ `.agents/skills/spec-and-feature-sync/scripts/verify-docs.py` (รันผ่าน `pnpm verify-docs`)

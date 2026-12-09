# 19 — Backend Design (MVP V0.1: Server-Authoritative, Single Process, PostgreSQL)

ออกแบบ BE สำหรับขอบเขต MVP ที่เคาะแล้วใน `Q7`: **เดิน/ฟาร์ม + ปลูก-เก็บเกี่ยว (`B`) + เวลา 24/7 & บิล 24 ชม.จริง (`A`) + ตลาดผันผวนพื้นฐาน (`C1`) + ขโมยช้า/หวดไล่ (`D1/D3`) + Backpack/Shipping Bin (`B4`)**
สแตกตาม [`12-tech-stack-and-art-pipeline.md`](12-tech-stack-and-art-pipeline.md): Node/TS โปรเจกต์เดียว + Colyseus ฝัง + PostgreSQL ก้อนเดียว (ไม่มี Redis) — โค้ดตั้งต้นอยู่ใน `src/server`
FE จะออกแบบต่อจากเอกสารนี้ เพราะ FE เป็นแค่ตัวแสดงผลตาม Protocol ที่ BE กำหนด (หัวข้อ 6)

> สถานะ: ข้อเสนอสำหรับทีมรีวิว — ตัวเลขเกมทั้งหมดอ้างอิงจากเอกสารที่เคาะแล้ว (`09`, `14`, `15`, `17`) ไม่ได้คิดใหม่; จุดที่ยังไม่เคาะอยู่ในหัวข้อ 9

---

## 1. หลักการ

1. **Server เป็นผู้ตัดสินทุกอย่าง:** ตำแหน่ง ระยะ เวลา เงิน ของในคลัง ผลขโมย — Client ส่งแค่ "เจตนา (intent)" ห้ามส่งผลลัพธ์
2. **Lazy evaluation แทนการ tick ทุกอย่าง:** พืชโต/ของเน่า/เกราะ คำนวณจาก timestamp ตอนถูกอ่าน ไม่ต้องวนอัปเดตทั้งโลกทุก tick (ประหยัด CPU, restart แล้วไม่เพี้ยน)
3. **RAM เก็บเฉพาะของชั่วคราวและแคช:** ตำแหน่งผู้เล่น, channel ขโมยที่กำลังร่าย, แคชราคา; **ของที่เป็นทรัพย์สินต้องอยู่ใน Postgres เสมอ** และเขียนด้วย Transaction
4. **สูตรอยู่ใน `src/shared/` ที่เดียว** (`balance-config.ts` + ฟังก์ชันสูตร) ห้ามก๊อปแยก Client/Server (`AGENTS.md`)
5. **ทุกการเปลี่ยนเงิน = แถวใน `economy_ledger` + `telemetry_events`** ในทรานแซกชันเดียวกัน (ใช้ทำรายงาน Meta รายสัปดาห์และตรวจเงินเฟ้อ)

## 2. โครงโมดูล `src/server`

```text
src/server/
├── index.ts              # Express + Colyseus bootstrap, โหลด .env, เริ่ม scheduler
├── config.ts             # อ่านค่า env + validate ด้วย Zod
├── db/                   # schema.ts (Drizzle), index.ts (pool), tx.ts (helper withTx/retry)
├── rooms/                # TownRoom, FarmRoom (Colyseus) — เฉพาะ I/O + ตำแหน่ง/ระยะ
├── services/             # Domain logic ล้วน (ไม่รู้จัก Colyseus): farming, inventory, market, theft, billing
├── world/                # worldClock.ts, tilemap.ts (โหลด .tmj → collision grid), scheduler.ts
├── protocol/             # Zod schema ของ message C→S / S→C (re-export จาก src/shared)
├── auth/                 # session token, rate limit, alt-account hooks (Q4)
└── telemetry.ts          # logEvent(type, playerId, payload)
```
กฎ: **Room เรียก Service, Service เรียก DB** — Service ทดสอบได้โดยไม่ต้องมี WebSocket

## 3. Runtime

| ส่วน | หน้าที่ | ที่เก็บสถานะ |
| :--- | :--- | :--- |
| **WorldClock** | `worldDay = floor((now − EPOCH) / 40 นาที)` (ค่าเริ่ม 40 นาที/วัน, ปรับใน `balance-config`) | คำนวณจาก `WORLD_EPOCH` ไม่ต้องเก็บ |
| **Scheduler** | งานเป็นรอบ: (a) ขึ้นวันเกมใหม่ → ก้าวฟื้นราคาตลาด (`17`), (b) ทุก 24 ชม.จริง → ตัดรอบ Shipping Bin + บิล Upkeep/ภาษี, (c) ล้าง shield/channel ที่หมดอายุ | `scheduler_state` (เวลารันล่าสุด) กันรันซ้ำ/ตกหล่นหลัง restart — ถ้า server ดับคร่อมรอบ ต้องรันย้อนให้ครบ |
| **Market cache** | ราคาปัจจุบัน/แรงกดดันอุปทานต่อสินค้า (ทำ Integral Slippage ใน RAM ตาม `17`) | RAM + บันทึกลง `market_state` ทุกครั้งที่เปลี่ยน; boot แล้วโหลดคืน |
| **Rooms** | `TownRoom` (ศูนย์กลาง/ตลาด), `FarmRoom` (ฟาร์ม/แปลง) ที่ 20 Hz | ตำแหน่ง/ท่าทางชั่วคราวใน Colyseus State เท่านั้น |

MVP: 1 Process, 1 `TownRoom`, `FarmRoom` แบบ 1 ห้อง/กลุ่มแปลง (การแบ่ง Elastic Districts จริงรอ `Q3`) — ออกแบบให้ `roomId` ผูกกับ `districtId` เพื่อขยายภายหลังโดยไม่แก้ Service

## 4. โมเดลข้อมูล (Postgres / Drizzle)

มีแล้ว: `players`, `economy_ledger`, `telemetry_events` — เพิ่มสำหรับ MVP:

| ตาราง | คอลัมน์หลัก | หมายเหตุ |
| :--- | :--- | :--- |
| `accounts` | `id`, `token_hash`, `created_at`, `last_seen_at`, `flags jsonb` | ตัวตนล็อกอิน; `created_at` ใช้เป็นสัญญาณ Account Age ของ Q4 |
| `players` (ขยาย) | + `account_id`, `stamina`, `stamina_updated_at`, `backpack_slots`, `farm_id` | Stamina ฟื้นแบบ lazy จาก `stamina_updated_at` |
| `farms` | `id`, `owner_id`, `district_id`, `shield_until`, `hibernate_until` | `shield_until` = Post-Raid Shield (4–6 ชม.จริง นับตอนออฟไลน์), `hibernate_until` = Safe Hibernation (`A4`) |
| `plots` | `id`, `farm_id`, `x`, `y`, `crop_id`, `planted_at`, `watered_at`, `fertilizer` | โตจาก `planted_at`/`watered_at` + ฤดู — ไม่มี tick |
| `inventory_items` | `id`, `player_id`/`container_id`, `item_id`, `qty`, `quality`, `harvested_at` | ความสด (Fresh→Near-Expiry/Stale→Spoiled, 24–48 ชม.จริง) คำนวณจาก `harvested_at` |
| `containers` | `id`, `owner_id`, `kind` (`backpack`/`silo`/`barn`/`shipping_bin`), `slots` | ของใน `backpack/silo/barn` ปลอดขโมย, `shipping_bin` ถูกขโมยได้ (`15`) |
| `market_state` | `item_id`, `price_mult`, `supply_pressure`, `last_recovery_day`, `updated_at` | หนึ่งแถวต่อสินค้า; ล็อกด้วย `FOR UPDATE` ตอนขาย |
| `theft_events` | `id`, `thief_id`, `farm_id`, `target_kind`, `amount_value`, `started_at`, `completed_at`, `status` | นับ Damage Cap `25%`/`24 ชม.จริง` ต่อฟาร์มจากตารางนี้ |
| `scheduler_state` | `job`, `last_run_at` | กันรอบบิลซ้ำ/ตก |
| `idempotency_keys` | `key`, `player_id`, `result`, `created_at` | กัน Client ส่งคำสั่งเงินซ้ำ (ขาย/ซื้อ) |

Index สำคัญ: `economy_ledger(player_id, created_at)`, `telemetry_events(type, created_at)`, `theft_events(farm_id, started_at)`, `plots(farm_id)`, `inventory_items(container_id)`

## 5. Service & กติกาธุรกรรม

| Service | หน้าที่ | กติกา |
| :--- | :--- | :--- |
| **farming** | ปลูก/รดน้ำ/เก็บเกี่ยว | ตรวจระยะ+สิทธิ์เจ้าของ+Stamina; โต/เหี่ยวคำนวณจาก timestamp; เก็บเกี่ยวสร้าง `inventory_items.harvested_at = now` |
| **inventory** | ย้าย/ซื้อ/ทิ้ง, คำนวณความสด | ทุกการย้ายอยู่ใน Tx เดียว; ขีดจำกัดช่อง Backpack ตามระดับ |
| **market** | ขาย/ซื้อ, ตัดรอบ Shipping Bin | `SELECT … FOR UPDATE` แถว `market_state`; ใช้ Integral Slippage + Bulk Tax (`own_produced_credit`) ตาม `17`; เขียน ledger + telemetry ใน Tx เดียว; ขายหน้าบ้าน/Shipping Bin หักค่าสะดวก `10%` (เดินไปขายเอง `3%`) |
| **theft** | ร่ายขโมย → สำเร็จ/ถูกขัดจังหวะ | ดู 5.1 |
| **billing** | Upkeep/ภาษีทุก 24 ชม.จริง | รันจาก Scheduler; idempotent ด้วย `scheduler_state` |

**กฎ Tx กลาง (`db/tx.ts`):** `withTx(fn)` ใช้ isolation `READ COMMITTED` + `FOR UPDATE` ที่แถวที่แย่งกัน และ retry เมื่อ deadlock; คำสั่งเงินทุกตัวต้องมี `idempotency_key`; ห้ามเรียก Service อื่นที่เปิด Tx ซ้อนโดยไม่รับ `tx` เป็นพารามิเตอร์

### 5.1 ขโมยแบบช้า (Channeling) — ค่าจาก `09`
1. Client ส่ง `theft.start {targetId}` → Room ตรวจ **ระยะจากตำแหน่งที่ server รู้** + เป้าหมายถูกขโมยได้ (ผัก/Shipping Bin เท่านั้น — Silo/Barn/Backpack ห้าม) + เจ้าของไม่มี `shield_until`/`hibernate_until`
2. Room เก็บ channel ใน RAM (`thiefId`, `targetId`, `startedAt`, `duration`) — ผัก `20 วินาที`, Shipping Bin `45 วินาที` (ค่าใน `balance-config`) และ **ส่งแจ้งเตือนเจ้าของทันที** (ถ้าออนไลน์)
3. ขัดจังหวะเมื่อ: ผู้ร่ายขยับออกนอกระยะ, ถูกหวด (Knockback+Slow, `D3`), เจ้าของไล่ถึง
4. เมื่อครบเวลา → `theft.complete` ใน Tx: ตรวจ Damage Cap `25%` ของผลผลิตที่โตแล้วต่อฟาร์มต่อ 24 ชม.จริง (ผลรวมจาก `theft_events`), จำกัดจำนวนด้วยความจุ Backpack ของโจร, ย้ายของ, ถ้าถึงเพดาน → ตั้ง `shield_until = now + 4–6 ชม.`
5. ถ้า server ดับกลางร่าย → channel หายไปเฉยๆ (ไม่มีผลต่อทรัพย์สิน เพราะยังไม่ commit)

> นิยามฐานเพดาน `25%` (วัดตอนไหน/นับ Shipping Bin ไหม/เริ่มหน้าต่าง 24 ชม.เมื่อไร) ยังไม่เคาะ (`Q2`) — ออกแบบให้ฟังก์ชัน `computeDamageCapBase()` อยู่ใน `src/shared` เพื่อเปลี่ยนนิยามที่เดียว

### 5.2 ความสด & ของเน่า
`freshness(item, now)` ใน `src/shared`: `Fresh` (≤24 ชม.จริง) → `Near-Expiry/Stale` (≤48) → `Spoiled`; ราคาและเป็นวัตถุดิบอาหารสัตว์ (`1:1` vs `1.35:1`) อ่านจากฟังก์ชันนี้ ไม่เก็บสถานะแยก

## 6. Protocol (Client ↔ Server) — เป็นสัญญาให้ FE

Schema ทั้งหมดเป็น Zod ใน `src/shared/schemas.ts` ใช้ร่วมสองฝั่ง; ทุก message มี `seq` และ Server ตอบ `ack {seq, ok, error?}`

**Realtime (Colyseus):**
| ทิศทาง | Message | ข้อมูล |
| :--- | :--- | :--- |
| C→S | `input` | `{seq, dx, dy, sneak}` ที่ 20 Hz — **ส่งทิศทาง ไม่ส่งตำแหน่ง**; server จำกัดความเร็ว+ชนกำแพงจาก collision grid |
| C→S | `action` | `{type: till/water/plant/harvest/swing/...,  target}` |
| C→S | `theft.start` / `theft.cancel` | `{targetId}` |
| C→S | `market.sell` / `bin.put` | `{itemId, qty, idempotencyKey}` |
| S→C | State patch | `players{x,y,dir,anim}` ที่ 20 Hz (Colyseus delta) |
| S→C | `event` | `theft.alert`, `shield.on`, `inventory.changed`, `price.tick`, `world.day` |
| S→C | `ack` | ผลคำสั่ง + เหตุผลปฏิเสธ (ให้ UI ภาษาไทยแสดง) |

**REST (`/api`):** `POST /auth/guest` → token, `GET /me` (โปรไฟล์/ยอดเงิน), `GET /inventory`, `GET /market` (ราคา+แนวโน้มตอนนี้), `GET /world` (วันเกม/ฤดู)

## 7. Telemetry & Weekly Meta
บันทึก `telemetry_events.type`: `crop.harvest`, `market.sell` (item, qty, ราคาเฉลี่ย, slippage), `theft.start/complete/interrupted`, `shield.on`, `bill.paid`, `stamina.empty` พร้อม `payload`
รายงานรายสัปดาห์ = SQL View/สคริปต์ `scripts/weekly-meta.sql`: รายได้ต่อพืช, อัตรา ขโมยสำเร็จ vs ถูกขัด, เงินเข้า-ออกระบบ (จาก `economy_ledger`), พืชที่ราคาตกถึง floor — ใช้ปรับ `balance-config.ts`

## 8. ความปลอดภัย & กันโกง
- **Rate limit** ต่อ socket/ต่อบัญชี (input ≤ 25/วินาที, คำสั่งเงิน ≤ 5/วินาที); เกินให้ตัดการเชื่อมต่อ
- **Validate ทุก message ด้วย Zod** ก่อนเข้า Service; ปฏิเสธ field แปลก
- **ไม่เชื่อตำแหน่ง Client** (แก้ TODO ใน `TownRoom` ปัจจุบัน): ตรวจระยะจากตำแหน่ง server เสมอ
- **Alt-Account hooks (`Q4`):** เก็บ `accounts.created_at`, IP hash (ไม่เก็บ IP ดิบ), นับบัญชีต่อ IP; ตลาดผูก `own_produced_credit` และ Account Age ตาม `17` — ตัวเลข/นโยบายโอนของรอ `Q4`
- **ความลับ:** `DATABASE_URL`/secret ผ่าน env เท่านั้น ห้าม commit `.env`

## 9. ลำดับสร้าง & จุดที่ต้องให้ทีมเคาะ

**ลำดับ (แต่ละข้อเป็น PR แยก):**
1. `db/tx.ts` + migration ตารางหัวข้อ 4 + seed สินค้า/พืชตั้งต้นใน `src/shared`
2. Auth guest + `GET /me` + ผูก `session` เข้า Room (เลิกเชื่อ client)
3. Movement แบบ server-authoritative + tilemap collision
4. Farming + Inventory (ปลูก→โต lazy→เก็บเกี่ยว→ความสด)
5. Market (Integral Slippage จาก `17`) + Shipping Bin + Scheduler ตัดรอบ
6. Theft channeling + Damage Cap + Shield
7. Telemetry + `weekly-meta.sql`

**ต้องเคาะก่อนลงโค้ดข้อ 6:** นิยามฐานเพดาน `25%` และการนับ Shipping Bin (`Q2`); **ก่อนเปิดตลาดหลายผู้เล่น:** นโยบายกัน Alt-Account ขั้นต่ำ (`Q4`); **ก่อน Scale ห้องฟาร์ม:** Elastic Districts (`Q3`)

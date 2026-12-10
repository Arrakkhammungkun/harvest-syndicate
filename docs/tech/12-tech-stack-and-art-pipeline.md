# 12 — Web Browser 2D Tech Stack & Art Asset Pipeline (Less is More Edition)

เอกสารนี้ล็อกสถาปัตยกรรม **Web Browser 2D แบบ "Less is More"** — **โปรเจกต์เดียว, Process เดียว, Deploy ก้อนเดียว, และ Database ก้อนเดียว** เพื่อลดความซับซ้อนในการพัฒนาของทีม แต่ยังรองรับทั้งเกมที่มี **57 ระบบย่อย** และการเก็บสถิติ **สรุป Meta รายสัปดาห์ (Weekly Balance Report)**

---

## 1. สถาปัตยกรรม "Single Unified App" (ไม่ต้องแยก FE/BE, ตัด Redis ทิ้ง)

ใช้ **TypeScript + Node.js โปรเจกต์เดียว (`package.json` เดียว)** รันทั้งหน้าเว็บเกม, HTTP API, WebSocket, และ Game Loop ใน Process เดียวบน Port เดียว:

| ส่วนประกอบ | เทคโนโลยีที่เลือก | เหตุผลแบบ Less is More |
| :--- | :--- | :--- |
| **โครงสร้างโปรเจกต์** | **Single TS App (`src/shared`, `src/client`, `src/server`)** | ไม่ต้องแยก Repo หรือแยก Deploy FE/BE; แชร์ TypeScript/Zod schemas ข้ามฝั่งได้ทันที |
| **Game Engine (2D Client)** | **Phaser 3** (+ Vite build) | จัดการ Tilemap (`.tmj`), Camera, Y-Sorting, Day/Night Lighting, Animation ได้ไวกว่าเขียน Canvas เองหลายสัปดาห์ |
| **UI Overlay (HUD & Menus)** | **Preact (หรือ HTML/CSS เบาๆ)** | ไม่ต้องแบก Library UI หนักๆ; วาดหน้าต่างตลาด, ตารางภาษี/จำนำ, กระเป๋า และ **ฟอนต์ภาษาไทยคมชัด** ทับบน Canvas |
| **Server & Real-time Socket** | **Node.js + Express/Fastify + Colyseus** *(ฝังใน HTTP Server ตัวเดียวกัน)* | เสิร์ฟทั้งไฟล์เว็บ Static, REST API และ Authoritative WebSocket (`20 Hz`) บน Port เดียว (ไม่ติด CORS); ใช้ Colyseus จัดการ Room/Delta Sync/Reconnect แทนการเขียน Socket เอง 500+ บรรทัด |
| **Real-Time State & Clock** | **In-Memory RAM (ตัด Redis ออก!)** | ตำแหน่งเดิน, นาฬิกาโลก (`A1`), และราคาตลาดปัจจุบันเก็บใน RAM ของ Node Process ได้เลย แล้วค่อย Sync ลง DB — ไม่ต้องดูแล Redis |
| **Database ก้อนเดียว** | **PostgreSQL 16+ (+ Drizzle ORM)** | เลือก Postgres ก้อนเดียวเพราะฟีเจอร์ใหญ่ (57 ระบบ): รองรับ ACID Transaction (ประมูล/จำนำ/สัญญาไม่ชนกัน) และ **Query วิเคราะห์ข้อมูลขนาดใหญ่เพื่อสรุป Meta รายสัปดาห์** โดยไม่ Lock เกม |
| **Shared Logic (`src/shared/`)** | TypeScript + **Zod** | เก็บ `balance-config.ts`, สูตรตลาด/ภาษี, Item/Crop/Pet Definitions ใช้ร่วมกันทั้งหน้าบ้าน-หลังบ้าน และปรับตัวเลข Meta รายสัปดาห์ได้ที่จุดเดียว |

---

## 2. โครงสร้างการทำงานฝั่ง Server & Weekly Meta Analytics

1. **Client ส่งแค่ Intent, Server เป็นคนตัดสิน (Authoritative):**
   - Client ส่งคำสั่งเช่น `MoveInput`, `UseTool(tileX, tileY)`, `StartSteal(targetId)`
   - Server ตรวจระยะเดิน, Stamina, ระยะเวลาร่ายขุด/ขโมย, AI หมาเฝ้าแปลง/ตำรวจ, และสุ่มดรอปของทั้งหมด
2. **แยก Real-Time RAM Loop ออกจาก PostgreSQL Transaction:**
   - **In-Memory Loop (`20 Hz` tick):** การเดิน, Light PvP, ตรวจสายตาตำรวจ, ตกปลา, ขุดเหมือง, World Clock
   - **PostgreSQL Transaction:** การซื้อขายตลาด, จ่ายภาษี, จำนำ/ไถ่ถอน, ประมูล, Shipping Bin Staggered Cutoff (`6 ชม.`) — ใช้ DB Transaction + Row Lock (`SELECT ... FOR UPDATE`) กันเงินเบิ้ลหรือประมูลชนกัน
3. **Weekly Meta & Balance Summary (สรุปผลรายสัปดาห์จาก PostgreSQL):**
   - บันทึก **`telemetry_events` & `economy_ledger`** สำหรับทุกธุรกรรมสำคัญ (พืชที่ปลูก/ขาย, ราคาตลาดเฉลี่ย, รายได้ปศุสัตว์/ตกปลา/ของป่า, อัตราขโมยสำเร็จ vs โดนจับติดคุก, เงินเข้า vs เงินออกจากระบบ)
   - มี **Weekly SQL Report / Script** สรุปทุกสัปดาห์ให้ทีมดูว่าสายไหน OP, พืชไหนล้น/ร้าง, หรือโจรเก่ง/อ่อนเกินไป แล้วแก้ตัวเลขใน `src/shared/balance-config.ts` ได้ทันที
4. **No Menu-Pause Rule (แนว Stardew Multiplayer):**
   - เวลาในเซิร์ฟเวอร์เดินต่อเนื่องแม้ผู้เล่นเปิดหน้าต่าง UI หรือกำลังตกปลา เพื่อป้องกันการเปิดเมนูหลบโจร/ตำรวจ

---

## 3. สเปกงานภาพ & Asset Pipeline (2D Pixel Art for Web)

### 3.1 การแสดงผลและสัดส่วนบน Browser
- **Logical Viewport:** `480x270 px` หรือ `640x360 px` (อัตราส่วน `16:9` แล้ว Scale ขึ้นเต็มจอแบบ Pixel-Perfect)
- **Phaser Config บังคับ:** `pixelArt: true`, `roundPixels: true`, `antialias: false` + CSS `image-rendering: pixelated`
- **Mood & Lighting:** กลางวันสีสดใสอบอุ่น → กลางคืน/ฝน/ตลาดมืด Tint น้ำเงินเข้ม + **Point Light** (เสาไฟ, ตะเกียง, ไฟฉายตำรวจ)

### 3.2 มาตรฐานขนาด Sprite & งบ Animation
- **Tileset พื้นฐาน:** `32x32 px` (32px Hi-bit — มติเจ้าของงาน 2026-12-10, เดิม 16px)
- **ตัวละครผู้เล่น & NPC (`E2` Modular Paper-Doll):** Canvas **`64x64 px`** (ตัวละคร `32x64`) ทุก Layer (`Base`, `Pants`, `Shirt`, `Hair`, `Hat`, `Tool`, `Shoulder Pet`)
- **Animation ขั้นต่ำต่อ 1 ทิศ (4 ทิศหลัก — ดูรายละเอียด Action ทั้งหมดใน [`16-character-actions-and-crafting.md`](../game-design/16-character-actions-and-crafting.md)):**
  - `Idle` (2 เฟรม), `Walk` (4 เฟรม), `Sneak` (4 เฟรม), `Swing_Tool` (3 เฟรม), `Water_Pour` (2–3 เฟรม), `Channel_Interact` (2–3 เฟรม), `Fish_Cast/Reel`, `Carry` (4 เฟรม), `Hurt_Knockback` (1–2 เฟรม)
- **พืชผล (`B1`, `B3`):** `32x32 px` (`32x64 px` สำหรับพืชสูง/ไม้ยืนต้น) 4–5 ระยะโต + เฟรมเหี่ยว/เน่า
- **สัตว์ (`06-livestock-and-pets.md`):** ปศุสัตว์ใหญ่ `48x48`–`64x64 px`, ไก่/หมา/แมว `32x32 px`, หนู/นก `16x16`–`24x24 px`

### 3.3 Hybrid UI (โลก Pixel Art + UI ภาษาไทยคมชัด)
- **World & Canvas:** Pixel Art 100% (รวมกรอบ Tile เล็งช่อง, ไอคอน `!` `?` หัวใจ บนหัวตัวละคร)
- **HUD & Pop-up Windows (Preact / HTML+CSS Overlay):** กรอบ 9-Slice Pixel Art (`border-image`) + ฟอนต์ภาษาไทยคมชัดไม่ตกสระ

### 3.4 เครื่องมือผลิต Asset & การโหลดบนเว็บ
- **Aseprite** (เก็บ `.aseprite` ใน Git LFS → Export Texture Atlas `.png` + `.json`) + **Tiled Map Editor** (`.tmj` Layer: `Ground`, `Water`, `Paths`, `Collision`, `YSortObjects`, `LightSources`, `Zones`)
- **Bundle Budget:** หน้าโหลดแรก MVP ไม่เกิน **5–10 MB**; รองรับ Mouse/Keyboard เป็นหลัก + Virtual D-Pad บนเบราว์เซอร์มือถือ

---

## 4. Infrastructure & Deployment (จบใน VPS 1 เครื่อง + 1 DB)

- **Local Dev:** ใช้แค่ **Node.js 20+**, **PostgreSQL 16+** (ลงเครื่องหรือ Docker 1 ตัว), และ `npm run dev` คำสั่งเดียว (ไม่ต้องเปิด Redis, ไม่ต้องรันหลาย Terminal)
- **Production (ผู้เล่นจริงเริ่ม 3–4 คน เพดานไม่ถึง 50 คน เล่นใน office — มติเจ้าของงาน 2026-12-10; สเปกเดิมเผื่อไว้ 300+ คน ):**
  - **✅ ที่รัน Demo/MVP = Render (เกม) + Neon (ฐานข้อมูล) — ฟรี, Region สิงคโปร์** *(มติเจ้าของงาน 2026-12-10 รอทีมยืนยัน · เปลี่ยนจากเครื่อง office + Tailscale)*
    - **Render Free Web Service** (512 MB RAM / **0.1 CPU**) รัน Node + Colyseus 1 process · ได้ `https://<ชื่อ>.onrender.com` → ใช้เป็น callback ของ **Google Login** ได้เลย · deploy อัตโนมัติเมื่อ push `main`
    - **Neon Free Postgres** (1 GB, compute หลับเองหลังไม่มี query 5 นาที, โควตา compute ต่อเดือนจำกัด) Region สิงคโปร์
    - **ข้อจำกัดของแผนฟรีที่ออกแบบรองรับไว้แล้ว:**
      - Render **หลับเมื่อไม่มีคนเล่น 15 นาที** ปลุกรอ ~1 นาที → ไม่เสียอะไรเพราะ lazy evaluation + `job_runs` ไล่งวดที่ค้างตอนตื่น (`19` ข้อ 0) · หน้าเกมโชว์ "กำลังปลุกเซิร์ฟเวอร์…"
      - Render **รีสตาร์ทเองได้ทุกเมื่อ** → ทรัพย์สินอยู่ใน Postgres ทุก action + reconnection (`19` ข้อ 0.8)
      - Neon นับโควตาตอน compute ตื่น → **ห้ามให้ server query DB วนตลอดเวลา** (scheduler เช็กตอนบูต/ตอนมีคนเล่น ไม่ใช่ทุกนาที)
    - **ลดภาระ CPU 0.1:**
      - แยก **หน้าเกม (ไฟล์ client) ไปเป็น Render Static Site** (CDN) → web service รับแค่ WebSocket + API
      - build เป็น JS ล่วงหน้า ไม่รัน TypeScript ตอน runtime
      - ส่ง state เฉพาะที่เปลี่ยน, ไม่มี tick ทั้งโลก (lazy eval) · อัตรา patch 20 Hz ลดได้ถ้าจำเป็น (ทีมเคาะตอนทดสอบ)
    - **ต้องวัดก่อนใช้จริง (issue spike):** บอทจำลองผู้เล่นพร้อมกัน 5 / 10 / 20 / 50 คน ดู CPU, ความหน่วงการเดิน, เวลาปลุก
    - **ถ้า CPU ไม่พอ:** ย้ายเฉพาะตัวเกมไปเครื่องใน office + Tailscale Funnel หรือ Oracle Cloud Free (ฐานข้อมูลยังอยู่ Neon) · หรืออัป Render แบบเสียเงิน — โค้ดเหมือนกัน ย้ายได้
    - **สำรองข้อมูล:** GitHub Actions (ฟรี) `pg_dump` จาก Neon ทุกคืน → เก็บนอก Neon (ปลายทางรอเคาะ) + ซ้อม restore
  - *สเปกเดิม (เผื่อคนเยอะ):* 1 Linux VPS `2–4 vCPU / 4–8 GB RAM` Region สิงคโปร์ หลัง Caddy/Nginx (`HTTPS + wss://`)
- **ลำดับขึ้นโค้ด Milestone 1:**
  1. Init `package.json` เดียว (`src/shared`, `src/client`, `src/server`) + Drizzle + PostgreSQL schema
  2. ตั้งค่า Express/Fastify + Colyseus + Vite/Phaser 3 (`32x32` Tiled test map) บน Port เดียว
  3. เพิ่ม Server World Clock (In-Memory) + เดิน/ปลูก/เก็บเกี่ยวลง PostgreSQL + `telemetry_events`
  4. เพิ่ม Preact/HTML HUD Overlay + Weekly Meta Summary query ตัวแรก

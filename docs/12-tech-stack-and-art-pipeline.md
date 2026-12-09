# 12 — Web Browser 2D Tech Stack & Art Asset Pipeline

เอกสารนี้ล็อกทิศทาง **Web Browser 2D (Multiplayer)** ตามการตัดสินใจล่าสุด เพื่อให้ทีม Developer และทีม Art ใช้มาตรฐานเดียวกันในการขึ้นโค้ดและผลิต Asset (ต่อยอดจาก [`05-art-controls-ui-spec.md`](05-art-controls-ui-spec.md))

---

## 1. สถาปัตยกรรม Tech Stack (Web-First TypeScript Monorepo)

ใช้ **TypeScript ทั้งระบบ** เพื่อแชร์ข้อมูลและสูตรคำนวณระหว่าง Client กับ Server ได้ทันทีโดยไม่ต้องเขียนซ้ำ 2 ภาษา:

| ส่วนประกอบ | เทคโนโลยีที่เลือก | หน้าที่และความรับผิดชอบ |
| :--- | :--- | :--- |
| **Monorepo** | `pnpm workspaces` + TypeScript | จัดการ `packages/shared/`, `client/`, และ `server/` ใน Repo เดียว |
| **Game Engine (2D Client)** | **Phaser 3** + Vite | Render โลก 2D Pixel Art (WebGL), โหลด Tiled JSON (`.tmj`), Camera Follow/Zoom, Y-Sorting, Day/Night Tint & Point Lights, Animation, Audio |
| **UI Overlay (HUD & Menus)** | **React (หรือ Preact) + Tailwind CSS** | วาดหน้าต่างข้อมูลหนักๆ ทับบน Canvas (ตลาดผันผวน, กราฟราคา, ตารางภาษี/จำนำ, ลานประมูล, สัญญาจ้าง, แชท) เพื่อให้อ่าน **ภาษาไทยคมชัด** ไม่ตกสระ |
| **Real-Time Multiplayer** | **Colyseus** (Node.js / TypeScript) | Authoritative Room Server (แยกโซน Shared Town Hub / Elastic Farm Districts / Prime Plots / Forest / Ruins — ดู [`15`](15-storage-backpack-and-map-layout.md)), State Sync + Delta Compression, Rate Limiting, Reconnect |
| **Shared Logic (`packages/shared`)** | TypeScript + **Zod** | Item/Crop/Pet/Fish Definitions, สูตรตลาดผันผวน + Bulk Tax, เวลา/ฤดูของโลก, Validation Schemas ใช้ร่วมทั้งหน้าบ้าน-หลังบ้าน |
| **Primary Database** | **PostgreSQL** (+ Drizzle หรือ Prisma ORM) | เก็บข้อมูลถาวรแบบ ACID Transaction: บัญชี, เงิน, ที่ดิน, คลัง Silo/Barn (พร้อม Timestamp เน่าเสีย), ปศุสัตว์, สัตว์เลี้ยง, จำนำ/ประมูล, สัญญา, Living Records |
| **Fast State & Cache** | **Redis** | แคชราคาตลาด Real-time, World Clock & Season State, Auction Bid Locks, Pub/Sub สื่อสารข้าม Room |

---

## 2. โครงสร้างการทำงานฝั่ง Server (Authoritative & Anti-Cheat)

1. **Client ส่งแค่ Intent, Server เป็นคนตัดสิน:**
   - Client ส่งคำสั่งเช่น `MoveInput`, `UseTool(tileX, tileY)`, `StartSteal(targetId)`, `ThrowBait`
   - Colyseus Server ตรวจระยะเดิน, Stamina, ระยะเวลาร่ายขุด/ขโมย, AI หมาเฝ้าแปลง/ตำรวจ, และสุ่มดรอปของทั้งหมด
2. **แยก Real-Time Loop ออกจาก Transactional Ledger:**
   - **Real-Time Room (`20 Hz` tick):** การเดิน, ชน, Light PvP, ตรวจสายตาตำรวจ, ตกปลา, ขุดเหมือง
   - **Economy Transaction (PostgreSQL):** การซื้อขายตลาด, จ่ายภาษี, จำนำ/ไถ่ถอน, ประมูล, จ่ายค่าจ้าง — ใช้ DB Transaction + Row Lock เพื่อกันบั๊กเงินเบิ้ลหรือกดประมูลชนกัน
3. **No Menu-Pause Rule (แนว Stardew Multiplayer):**
   - เวลาในเซิร์ฟเวอร์เดินต่อเนื่องแม้ผู้เล่นเปิดหน้าต่าง UI หรือกำลังตกปลา เพื่อป้องกันการเปิดเมนูหลบโจร/ตำรวจ

---

## 3. สเปกงานภาพ & Asset Pipeline (2D Pixel Art for Web)

### 3.1 การแสดงผลและสัดส่วนบน Browser
- **Logical Viewport:** `480x270 px` หรือ `640x360 px` (อัตราส่วน `16:9` แล้ว Scale ขึ้นเต็มจอแบบ Pixel-Perfect)
- **Phaser Config บังคับ:** `pixelArt: true`, `roundPixels: true`, `antialias: false` + CSS `image-rendering: pixelated` เพื่อไม่ให้ขอบ Pixel เบลอหรือสั่นเวลาเดิน
- **Mood & Lighting:**
  - **กลางวัน:** Palette สดใสอบอุ่นแนว Stardew Valley
  - **กลางคืน / ฝน / ตลาดมืด:** Tint สีน้ำเงินเข้ม + ไฟ **Point Light** จากเสาไฟเมือง, ตะเกียงถือ, และไฟฉายตำรวจ (แสดง Cone of Vision ชัดเจน)

### 3.2 มาตรฐานขนาด Sprite & งบ Animation
- **Tileset พื้นฐาน:** `16x16 px`
- **ตัวละครผู้เล่น & NPC (`E2` Modular Paper-Doll):**
  - ใช้ Canvas มาตรฐานเดียวกันทุก Layer ขนาด **`32x32 px`** *(วางตัวละคร `16x32 px` ไว้ตรงกลาง เหลือพื้นที่ด้านข้าง/บนไว้เผื่อหมวก, อาวุธเหวี่ยง, และหนู/นกเกาะไหล่)*
  - **Animation ขั้นต่ำต่อ 1 ทิศ (4 ทิศหลัก: ลง, ขึ้น, ซ้าย, ขวา — ซ้าย/ขวา Mirror ได้ — ดูรายละเอียด Action ทั้งหมดใน [`16-character-actions-and-crafting.md`](16-character-actions-and-crafting.md)):**
    - `Idle` (2 เฟรม), `Walk` (4 เฟรม), `Sneak` (4 เฟรม), `Swing_Tool` (3 เฟรม), `Water_Pour` (2–3 เฟรม), `Channel_Interact` (2–3 เฟรม), `Fish_Cast/Reel`, `Carry` (4 เฟรม), `Hurt_Knockback` (1–2 เฟรม)
- **พืชผล (`B1`, `B3`):** `16x16 px` (หรือ `16x32 px` สำหรับพืชสูง/ไม้ยืนต้น) มี **4–5 ระยะโต** + เฟรม **เหี่ยว/เน่า**
- **สัตว์ (`06-livestock-and-pets.md`):**
  - ปศุสัตว์ใหญ่ (วัว/แกะ/หมู): `24x24` ถึง `32x32 px`
  - ไก่, หมา, แมว: `16x16 px`
  - หนู, นก: `8x8` หรือ `12x12 px`

### 3.3 Hybrid UI (โลก Pixel Art + UI ภาษาไทยคมชัด)
- **World & Canvas:** Pixel Art 100% (รวมถึงกรอบ Tile เล็งช่อง, ไอคอนอารมณ์ `!` `?` หัวใจ บนหัวตัวละคร)
- **HUD & Pop-up Windows (React/Preact Overlay):** ใช้กรอบหน้าต่างสไตล์ไม้/กระดาษ 9-Slice Pixel Art (`border-image`) แต่ตัวหนังสือใช้ฟอนต์ภาษาไทยที่อ่านง่ายและสระ-วรรณยุกต์ไม่ซ้อนทับ (เช่น `Noto Sans Thai` / `Kanit` หรือ Pixel Font ไทยที่ทดสอบแล้ว)

### 3.4 เครื่องมือผลิต Asset & การโหลดบนเว็บ
- **วาด Sprite:** **Aseprite** (เก็บไฟล์ `.aseprite` ผ่าน Git LFS → Export เป็น Texture Atlas `.png` + `.json` เพื่อลด Draw Call ของ WebGL)
- **สร้างแผนที่:** **Tiled Map Editor** (`.tmj` JSON) ใช้ Convention Layer เดียวกันทุกแมป:
  - `Ground` → `Water` → `Paths` → `Collision` → `YSortObjects` → `LightSources` → `Zones` (`SafeZone`, `FarmPlot`, `PolicePatrol`, `ForestRisk`)
- **Web Bundle Budget:** บีบอัด Sprite Atlas และเสียง `.ogg`/`.mp3` โดยตั้งเป้าให้หน้าโหลดแรก (MVP) ไม่เกิน **5–10 MB** และ Lazy-load แผนที่/เพลงของโซนอื่นเมื่อผู้เล่นเดินข้ามเขต
- **Mobile Browser Fallback:** รองรับ Mouse/Keyboard เป็นหลัก และมี Virtual D-Pad + ปุ่ม Action เสริมให้เปิดเล่นบนเบราว์เซอร์มือถือได้

---

## 4. ลำดับการขึ้นโครงโค้ด (เมื่อเริ่ม Milestone 1)

1. Init `pnpm` workspace (`packages/shared`, `client`, `server`)
2. ตั้งค่า Phaser 3 + Tiled Test Map (`16x16` Tile) + Colyseus Room เดินเห็นกันแบบ Real-Time
3. เพิ่ม Server World Clock + เดินวางกรอบเล็งช่อง + ปลูก/รดน้ำ/เก็บเกี่ยวลง PostgreSQL
4. เพิ่ม React/Preact HUD Overlay (เวลา/ฤดู/เงิน + Hotbar + Stamina)

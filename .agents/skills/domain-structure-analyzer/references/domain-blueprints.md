# Domain Architecture Blueprints (`A–I`)

เอกสารอ้างอิงสำหรับ Skill `domain-structure-analyzer`: สรุปโครงสร้าง ขอบเขต Ownership และจุดที่ยังต้องเคาะของทั้ง **9 Domains (57 ระบบย่อย)** ใน *Harvest Syndicate*

---

## Domain A: Core World, Time & Seasons *(5 ระบบ: `A1–A5`)*
- **เอกสารหลัก:** `docs/core/14-time-and-core-decisions.md`, `docs/game-design/11-endgame-systems.md`, `docs/game-design/17-dynamic-market-and-economy-spec.md`
- **สถานะปัจจุบัน:** `A1` (`ชัดระดับแนวคิด`: Persistent 24/7, 1 วัน = 30–45 นาทีจริง, No Menu-Pause, บิล 24 ชม.), `A2` (`ชัดระดับแนวคิด`: 4 ฤดู, `1 ฤดู = 144 วันเกม / 72 ชม.จริง` + `Post-Season Buffer` + อากาศ) | **ค้าง:** `A3` (Calamities), `A4` (Safe Hibernation), `A5` (Soft Reset — `Q8`)
- **Ownership:**
  - `src/shared/`: `WorldClock`, `SeasonEnum`, `WeatherState`, `CharterCycleConfig`
  - `src/server/`: In-Memory World Clock Daemon, Seasonal Transition Job, Hibernation Guard (ตรวจหนี้/ค่าหัว/สถานะถูกปล้น), Soft Reset Migration Script
  - `src/client/`: Day/Night Tint Shader, Weather Particles (ฝน/หิมะ/พายุ), กล่องเวลา/ฤดูมุมขวาบน
  - `Art`: 4-Season Tile Palettes, Weather Overlays
- **Blockers ที่ต้องเคาะ:** กติกา `A4` ต่อปศุสัตว์ `H3` และค่าธรรมเนียม; กติกา `Q8` (`A5`)

---

## Domain B: Farming, Crafting & Land *(7 ระบบ: `B1–B7`)*
- **เอกสารหลัก:** `docs/benchmarks/02-hayday-benchmark.md`, `docs/game-design/15-storage-backpack-and-map-layout.md`, `docs/game-design/16-character-actions-and-crafting.md`
- **สถานะปัจจุบัน:** `B1` (ปลูกผัก), `B4` (Silo/Barn สด-เน่า + Backpack + Shipping Bin), `B6` (ซื้อ/ประมูลที่ดิน & Elastic Districts — รอเคาะโซนเสี่ยง `Q3`) = `ชัดระดับแนวคิด`; `B2` (ไม้ยืนต้น+เลื่อย/ขวาน) = `เสนอเพิ่ม` | **ค้าง:** `B3` (Genetics), `B5` (ทำอาหาร/แปรรูป — `Q5`), `B7` (คราฟของ & ขอบเขตสปริงเกอร์)
- **Ownership:**
  - `src/shared/`: Crop Growth & Freshness Formulas (`24–48h` fresh → `Stale` → `Spoiled`), Silo/Barn Capacity, Backpack Limit, Crafting/Cooking Recipe Schemas
  - `src/server/`: PostgreSQL Plot/Tile States, Shipping Bin Staggered Cutoff Worker (`6h`), District Plot Allocator/Deallocator
  - `src/client/`: Tile Grid Hitbox, Plant Growth Sprites, Silo/Barn/Backpack UI (แสดง Badge สถานะสด-เน่าให้คนคัดเอง), Workbench & Cooking UI
  - `Art`: Crop 4–5 Growth Stages + Withered/Stale State, Fruit Trees, Craftable Objects (`16x16`–`32x32 px`)
- **Blockers ที่ต้องเคาะ:** โซนปลอดภัย vs ทำเลทอง (`Q3`), สมดุลอาหารใน `Q5`, ขอบเขตสปริงเกอร์กับ Time Bottleneck (`B7` / `Q9`)

---

## Domain C: Dynamic Economy, Shops, Tax & Export *(8 ระบบ: `C1–C8`)*
- **เอกสารหลัก:** `docs/game-design/03-economy-tax-pawn.md`, `docs/game-design/10-town-shops-and-events.md`, `docs/game-design/11-endgame-systems.md`, `docs/game-design/17-dynamic-market-and-economy-spec.md`
- **สถานะปัจจุบัน:** `C1` (Hybrid Integral Slippage, Recovery 24–36 ชม., Demand Quotas, `own_produced_credit` Bulk Tax), `C3` (Cold Storage 8%/24 ชม. & Progressive Land Upkeep), `C4` (ภาษี→จำนำ→ยึด→ประมูล — รอบบิล 24 ชม.), `C6` (ร้าน NPC, พ่อค้าเร่ & ตลาดมืด) = `ชัดระดับแนวคิด`; `C2` (Price Floor Quota + แผงค้า) = `เสนอเพิ่ม` | **ค้าง:** `C5` (ทางรอดล้มละลาย — `Q4`), `C7` (Port Export & Caravans), `C8` (Futures & Insurance)
- **Ownership:**
  - `src/shared/`: Supply/Demand Integral Curves, Bulk Tax + `own_produced_credit` Rules, Upkeep Cost Calculator, Pawn Interest & Auction Rules
  - `src/server/`: PostgreSQL ACID Ledger (Wallet, Orders, Pawn Contracts, Auction Bids, Futures) + Weekly Meta Telemetry, In-Memory Price Cache, 24h Billing Cron
  - `src/client/`: Preact / HTML+CSS UI Overlay สำหรับ Market Board, Bulk Tax Preview, Pawn/Auction House, Shop Modals (ฟอนต์ไทยคมชัด)
- **Blockers ที่ต้องเคาะ:** กฎกัน Alt-Account ที่เหลือใน `C4/C5/C8` (`Q4`), ขอบเขต `C5` ไม่ให้บอทฟาร์มเงิน, กติกา Caravan PvP (`C7`)

---

## Domain D: Risk-Reward, Crime, Defense & Jail *(7 ระบบ: `D1–D7`)*
- **เอกสารหลัก:** `docs/game-design/09-crime-defense-and-jail.md`, `docs/game-design/04-risk-social-world.md`, `docs/core/14-time-and-core-decisions.md`
- **สถานะปัจจุบัน:** `D3` (Light PvP Knockback+Slow), `D5` (สายขาว/มืดจากการกระทำ) = `ชัดระดับแนวคิด` | **ค้าง:** `D1` (ขโมย Anytime ช้า — เคาะตัวเลขร่าย/เพดาน `25%` แล้ว เหลือนิยามเพดานและ `Q4`), `D2` (หมาสัญญาจ้าง/รั้ว/กับดัก), `D4` (ร่องรอย/ค่าหัว — `Q4`), `D6` (ขโมย NPC & ของร้อน), `D7` (ตำรวจ & ระบบคุก)
- **Ownership:**
  - `src/shared/`: Steal Channeling Config, Damage Cap & Post-Raid Shield Rules, Knockback/Slow Combat Constants, Stolen/Hot Tag & Bounty Rules
  - `src/server/`: Colyseus AI (หมาเฝ้าแปลง, ตำรวจ Cone of Vision & Chase), Channeling Validation & Interrupt, Jail Timer & Prison Labor Sync
  - `src/client/`: Stealth Tint/Indicator, Channeling Progress Bar, Raid Toast Alerts, Cone of Vision ไฟฉายตำรวจ
  - `Art`: `Sneak`, `Channel_Interact`, `Hurt_Knockback`, Rope Trap, Guard Dog, Police Officer, Jail Cells
- **เคาะแล้ว (รอทีมยืนยัน):** เวลาร่าย `20 วินาที`/Shipping Bin `45 วินาที`, เพดาน `25%`/ฟาร์ม/`24 ชม.จริง`, หมาใช้รัศมี/ตำรวจใช้ Cone of Vision, ของร้อนฟอก `60 นาที`, ติดคุกสูงสุด `15 นาที`, แหกคุก `5 รอบ`/ครั้ง
- **Blockers ที่ต้องเคาะ:** อัตราค่าหัว, ราคาล้างค่าหัว/ประกันตัว, เพดานรายได้ขโมย NPC ต่อวัน, ระดับความหายากและ % ป้องกัน, กฎโกดัง NPC (`D6`), ผู้เล่นออฟไลน์กับการจับกุม, Prison Labor, เพดานต่อฟาร์ม/ต่อโจรเมื่อมีหลายไอดี (`Q4`) — ดู `docs/09` หัวข้อ 6

---

## Domain E: Character Status, Dressing & Forest Quests *(4 ระบบ: `E1–E4`)*
- **เอกสารหลัก:** `docs/game-design/04-risk-social-world.md`, `docs/05-art-controls-ui-spec.md`, `docs/game-design/08-fishing-and-foraging.md`
- **สถานะปัจจุบัน:** `E2` (แต่งตัว/บ้าน/คฤหาสน์ Modular Sprites) = `ชัดระดับแนวคิด` | **ค้าง:** `E1` (Action Status Progression), `E3` (ของป่าลึก & Secret Quest — `Q6`)
- **Ownership:**
  - `src/shared/`: Skill XP Curves (Farming, Mining, Foraging, Fishing, Combat, Stealth, Animal Care), Stamina Reduction Caps, Secret Quest Clue Flags
  - `src/server/`: Player Profile & Cosmetic Ownership (PG), Expedition Loot & Clue State
  - `src/client/`: Modular Paper-Doll Layer Composer (`32x32 px`), Status/Skill Window, Cosmetic Wardrobe
  - `Art`: `32x32 px` Modular Layers (`Body`, `Pants`, `Shirt`, `Hair`, `Hat`, `Tool`)
- **Blockers ที่ต้องเคาะ:** ตัวคูณของ `E1` ไม่ให้ผู้เล่นเก่าผูกขาดตลาด, การเชื่อมของป่าเข้าวัตถุดิบจำเป็นของฟาร์ม/เมือง (`Q6`)

---

## Domain F: Town Hub, Society, Politics & Events *(9 ระบบ: `F1–F9`)*
- **เอกสารหลัก:** `docs/game-design/10-town-shops-and-events.md`, `docs/game-design/11-endgame-systems.md`, `docs/game-design/04-risk-social-world.md`
- **สถานะปัจจุบัน:** `F4` (Living Records & Chronicle), `F6` (Town Hub & Facilities) = `ชัดระดับแนวคิด`; `F5` (Derby/Valley), `F7` (Events Calendar), `F9` (Museum & Monuments) = `เสนอเพิ่ม` | **ค้าง:** `F1` (สหกรณ์/แก๊ง/สัญญาจ้าง/ปล่อยกู้), `F2` (ตำแหน่งเมือง), `F3` (Town Eras), `F8` (สายลับ/คว่ำบาตร/ถอดถอน)
- **Ownership:**
  - `src/shared/`: Contract/Loan Schemas, Town Era Thresholds, Election/Term Rules, Event Calendar Definitions
  - `src/server/`: Persistent Town Hub Colyseus Room, Contract Escrow & Loan Enforcement (PG), Town Era Pool, Chronicle Recorder
  - `src/client/`: Tiled Map ของ Town Hub (`F6`), Notice Board / Guild / Election / Museum UI Overlays
- **Blockers ที่ต้องเคาะ:** ขอบเขตอำนาจของนายก/สารวัตร/เจ้าตลาด (`F2`) และกลไกถอดถอน (`F8`), สัญญาจ้างกัน Alt-Account (`Q4`)

---

## Domain G: Web 2D Multiplayer Infrastructure, Actions & UX *(4 ระบบ: `G1–G4`)*
- **เอกสารหลัก:** `docs/05-art-controls-ui-spec.md`, `docs/tech/12-tech-stack-and-art-pipeline.md`, `docs/game-design/16-character-actions-and-crafting.md`
- **สถานะปัจจุบัน:** `G1` (Single Node/Colyseus App + PG, No Redis, No Menu-Pause), `G2` (Phaser 3 + Hybrid Thai HUD), `G4` (Action/Tool Matrix & Animation States) = `ชัดระดับแนวคิด`; `G3` (Edit Mode / QoL) = `เสนอเพิ่ม`
- **Ownership:**
  - `src/shared/`: Input Intent Payloads, Validation Helpers, Shared Tile/Map Constants
  - `src/server/`: Embedded Colyseus Room Lifecycle, Zone Teleport/Handshake (Town ↔ Farm District ↔ Wilds), Rate Limiter, Weekly Telemetry Views
  - `src/client/`: Phaser 3 Boot/Scene Pipeline, Camera Pixel-Perfect (`pixelArt: true`), Hotbar/HUD Preact Overlay, Mobile Fallback Controls
- **Blockers ที่ต้องเคาะ:** เลือก Scope ของ **MVP Vertical Slice** แรก (`Q7`)

---

## Domain H: Productive Livestock & Companion Pets *(7 ระบบ: `H1–H7`)*
- **เอกสารหลัก:** `docs/game-design/06-livestock-and-pets.md`, `docs/game-design/17-dynamic-market-and-economy-spec.md`
- **สถานะปัจจุบัน:** `H1` (โรงเรือน/ทุ่งหญ้า), `H2` (สูตรอาหารสัตว์ `Fresh 1:1 / Stale 1.35:1` vs NPC `1.15x`), `H4` (สัตว์เลี้ยงคู่ใจ: หมา/แมว/หนู/นก — Cozy/Cosmetics) = `ชัดระดับแนวคิด` | **ค้าง:** `H3` (`ยังไม่กลม` สุขภาพ/ตาย/โดนขโมย-ยึดไหม — `Q5`), `H5` (ความสามารถเฉพาะ หมา/แมว/หนู — ส่วนนกเคาะเป็น Price Alert แล้ว), `H6` (`ยังไม่กลม` การได้มา/ผสมพันธุ์/กฎคุ้มครองสัตว์คู่ใจ)
- **Ownership:**
  - `src/shared/`: Animal Types (Coop/Barn/Apiary vs Companion), Feed & Production Timers (`12–24h` feed trough!), Pet Bond & Cosmetic Slots
  - `src/server/`: Livestock Health/Hunger Job, Pet Follow/Emote State, Shelter Recovery Logic (`H6`)
  - `src/client/` & `Art`: Animal Sprites (`8x8`–`32x32 px`), Shoulder-Pet Layer (หนู/นก), Pet Hats/Collars
- **Blockers ที่ต้องเคาะ:** ตอบ `Q5` ทั้ง 4 ข้อ — โดยเฉพาะการแยกบทบาทหมาคู่ใจ (`H5`) กับหมาเฝ้าแปลง (`D2`) และปศุสัตว์โดนยึด/ขโมยได้ไหม (`H3`)

---

## Domain I: Fishing, Foraging, Mining & Gathering *(6 ระบบ: `I1–I6`)*
- **เอกสารหลัก:** `docs/game-design/08-fishing-and-foraging.md`, `docs/benchmarks/07-stardew-benchmark.md`, `docs/game-design/11-endgame-systems.md`
- **สถานะปัจจุบัน:** `I1` (ตกปลา Stardew-style ไม่หยุดเวลา) = `ชัดระดับแนวคิด`; `I2` (Crab Pot/Panning/Fish Pond), `I3` (Casual Foraging/Mushroom Log/Green Rain), `I4` (Fish Smoker/Dehydrator) = `เสนอเพิ่ม` | **ค้าง:** `I5` (ความเสี่ยงบึงป่าลึก, ขโมย Crab Pot, Tent Kit — `Q6`), `I6` (เหมือง & โบราณสถาน PvE+PvP)
- **Ownership:**
  - `src/shared/`: Fish/Forage/Ore Loot Tables (Season + Weather + Time), Fishing Minigame Params, Node Respawn Rules
  - `src/server/`: Server-Authoritative Loot & Spawn Nodes, Crab Pot Ownership/Theft Check, Ruins PvE+PvP Room
  - `src/client/`: Fishing Minigame UI, Water Sparkle (Panning), Mine/Ruins Lighting
- **Blockers ที่ต้องเคาะ:** กฎความเสี่ยงโซนน้ำ/ลอบดัก/Tent Kit (`I5`, `Q6`) และกฎ PvP ในโบราณสถาน (`I6`)

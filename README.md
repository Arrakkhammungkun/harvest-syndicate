# Harvest Syndicate *(Working Title)*

> **เกมปลูกผัก Multiplayer แนว Risk-Reward, Dynamic Economy และ Town Politics**  
> *(ชื่อโปรเจกต์ตั้งต้นชั่วคราว — สามารถเปลี่ยนชื่อภายหลังได้)*

โปรเจกต์นี้ผสมผสานเกมทำฟาร์ม/แปรรูปเข้ากับ **ตลาดที่ราคาผันผวนตามปริมาณผลผลิต**, **ระบบฤดูและเวลา**, **การแย่งชิงและปกป้องผลผลิตแบบเบาๆ (สายขาว vs สายมืด)**, **ภาษี/โรงรับจำนำ/ยึดทรัพย์**, **ของป่า Secret Quest**, และ **การเมืองในเมืองระยะยาว**

---

## Core Pillars (แกนหลักของเกม)

1. **Cozy Farming Meets Dynamic Market:** ปลูกผักตามฤดู แต่วางแผนการผลิตแข่งกับตลาด—ถ้าคนปลูกซ้ำเยอะเกินราคาจะตก ต้องหนีไปแปรรูป ทำอาหาร หรือหาทางระบายอื่น
2. **Wealth Has Upkeep & Risk:** ยิ่งรวย ยิ่งมีค่าดูแลที่ดิน ภาษี และความเสี่ยง—ค้างภาษีต้องจำนำของหรือโดนยึดเข้าลานประมูล
3. **No Handholding, Grind-to-Survive:** ไม่มีระบบอุ้มผู้เล่นใหม่แบบอมตะ ความขยัน เวลา (Time & Stamina Bottleneck) และการอ่านเกมตลาดคือตัวตัดสิน
4. **Fluid White vs Dark Playstyle:** ไม่ล็อกสายอาชีพถาวร ใช้ Status และทักษะจากการกระทำจริง (ปลูกผัก ทำอาหาร เลี้ยงสัตว์ ลอบเร้น/ป้องกัน)
5. **Living Town & Long-Term Drama:** สหกรณ์/แก๊ง สัญญาจ้างและหนี้สินระหว่างผู้เล่น ตำแหน่งเมืองตามวาระ วิกฤตประจำปี และ Living Records

---

## สรุปสถานะฟีเจอร์ทั้งหมด (Feature Status Overview)

ปัจจุบันแตกฟีเจอร์ไว้ทั้งหมด **55 ระบบย่อย** ใน **9 Domains (A–I)** *(ดูรายละเอียดเพิ่มที่ [`docs/00-feature-map.md`](docs/00-feature-map.md))*

| สถานะ | จำนวน | ความหมาย |
| :--- | :---: | :--- |
| 🟢 `ชัดระดับแนวคิด` | **21** | เห็นภาพตรงกันแล้ว รอแตกเป็น Spec/ตัวเลข |
| 🟡 `ต้องทำสูตร` | **0** | แนวคิดชัด แต่ต้องออกแบบสมการ/Config ให้สมดุล |
| 🔵 `เสนอเพิ่ม` | **9** | ไอเดียที่ได้จากการวิเคราะห์ Hay Day / Stardew Valley ([`02`](docs/02-hayday-benchmark.md), [`07`](docs/07-stardew-benchmark.md)) |
| 🟠 `ยังไม่กลม` | **2** | มีความขัดแย้งหรือยังไม่เชื่อมกับระบบอื่นอย่างลงตัว |
| 🔴 `ยังไม่จบ` | **23** | ยังขาดรายละเอียด Gameplay หลัก หรือยังไม่ได้ตัดสินใจกติกา |

---

## Domain Features Breakdown (ครบทุก Domain A–I)

### Domain A: Core World, Time & Seasons *(ฐานของทุกระบบ)*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| A1 | ระบบเวลาในเกม (Day/Night & Server Clock) | 🟢 `ชัดระดับแนวคิด` | Persistent 24/7, 1 วันเกม = 30–45 นาทีจริง, No Menu-Pause, บิลเศรษฐกิจ 24 ชม.จริง |
| A2 | ระบบฤดู 4 ฤดู & สภาพอากาศ (ฝน/พายุ/หนาว) | 🟢 `ชัดระดับแนวคิด` | `1 ฤดู = 144 วันเกม` (`72 ชม.จริง`, ขั้นต่ำ `>= 48 ชม.`) + `Post-Season Buffer` ([`17`](docs/17-dynamic-market-and-economy-spec.md)) |
| A3 | วิกฤตประจำปี / ภัยธรรมชาติ (Seasonal Calamities) | 🔴 `ยังไม่จบ` | อีเวนต์ใหญ่ครบรอบ 4 ฤดูที่ทั้งเมืองต้องร่วมรับมือ |
| A4 | โหมดพักฟาร์ม / ฝากดูแล (Safe Hibernation) | 🔴 `ยังไม่จบ` | กันผู้เล่นติดธุระในชีวิตจริงแล้วโดนปล้น/ยึดจนเลิก |
| A5 | วัฏจักร Soft Seasonal Reset & Legacy Cycle (New Charter Cycle) | 🔴 `ยังไม่จบ` | รีเซ็ตเงินล้นระบบ/สัมปทานทำเลทอง/ตำแหน่งเมืองเมื่อจบยุค เหลือแฟชั่น-สัตว์เลี้ยง-เกียรติยศ |

### Domain B: Farming, Crafting & Land *(สายผลิตพืช & ที่ดิน)*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| B1 | การปลูกผักตามฤดู (โต/คุณภาพ/เน่าเสียตามสภาพอากาศ) | 🟢 `ชัดระดับแนวคิด` | พืชแต่ละฤดูให้ผลตอบแทนและความทนทานต่างกัน |
| B2 | ไม้ยืนต้น / พืชหลายรอบ + การเคลียร์พื้นที่ (เลื่อย/ขวาน) | 🔵 `เสนอเพิ่ม` | ดึงจาก Hay Day เพื่อเพิ่มตัวดูดเงินและทรัพยากร |
| B3 | การเพาะพันธุ์ / กลายพันธุ์พืช (Crop Genetics & Limited Seeds) | 🔴 `ยังไม่จบ` | ปั้นเมล็ดพันธุ์สูตรเฉพาะ/จำนวนจำกัดเพื่อขายต่อ |
| B4 | คลัง Silo/Barn (สถานะสด-เน่า), กระเป๋า Backpack & กระเช้าขายของ (Shipping Bin) | 🟢 `ชัดระดับแนวคิด` | แยก Silo/Barn + สด `24–48 ชม.` (ห้องเย็น `2.5x–3x`); Shipping Bin ตัดรอบแบบ Staggered ทุก `6 ชม.` |
| B5 | ระบบทำอาหาร & แปรรูป (Cooking & Processing) | 🔴 `ยังไม่จบ` | ใช้แก้ราคาผักตก, บัฟสเตตัส, ฟื้น Stamina, ขายทำกำไรส่วนต่าง |
| B6 | การซื้อที่ดินเพิ่ม / ทำเลทอง / ประมูลที่ดิน & แผนที่ยืดหยุ่น (Elastic Districts) | 🟢 `ชัดระดับแนวคิด` | รองรับคนเพิ่ม-ลด-รีเซ็ตด้วย Elastic Districts; เหลือทีมช่วยเคาะกติกาโซนความเสี่ยง (Q3) |
| B7 | ระบบคราฟของ & เครื่องมือสนาม (Field Crafting — รั้ว, กับดัก, เหยื่อ, เครื่องแปรรูป) | 🔴 `ยังไม่จบ` | ใช้ไม้/หิน/แร่/เส้นใยคราฟของสนาม; รอสรุปขอบเขตสปริงเกอร์กับ Bottleneck และร้านช่าง |

### Domain C: Dynamic Economy, Shops, Tax & Pawn *(หัวใจ Endgame — [`03-economy-tax-pawn.md`](docs/03-economy-tax-pawn.md), [`10-town-shops-and-events.md`](docs/10-town-shops-and-events.md), [`17-dynamic-market-and-economy-spec.md`](docs/17-dynamic-market-and-economy-spec.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| C1 | ตลาดผันผวนตามปริมาณปลูก/ขาย + ภาษีค้าส่ง (Bulk Tax) | 🟢 `ชัดระดับแนวคิด` | Hybrid Integral Slippage + Recovery `24–36 ชม.` + Demand Quotas + `own_produced_credit` Bulk Tax ([`17`](docs/17-dynamic-market-and-economy-spec.md)) |
| C2 | ช่องทางระบายสินค้า NPC + ตลาดผู้เล่น / แผงค้า | 🔵 `เสนอเพิ่ม` | กำหนดสูตร Price Floor แบบจำกัดโควตาต่อบัญชี (`0.65x–0.85x`) ใน [`17`](docs/17-dynamic-market-and-economy-spec.md); เหลือ UX แผงค้าผู้เล่น |
| C3 | ค่าบำรุงรักษาต่อเนื่อง (Land/Building Upkeep) | 🟢 `ชัดระดับแนวคิด` | สูตรห้องเย็น (`8%/24 ชม.`) + Progressive Plot & Building Upkeep ([`17`](docs/17-dynamic-market-and-economy-spec.md)) |
| C4 | ระบบภาษี → ค้างชำระ → จำนำ → ยึดทรัพย์ → ลานประมูลเมือง | 🟢 `ชัดระดับแนวคิด` | รอบบิลทุก 24 ชม.จริง + Grace Period 1–2 รอบบิล + โรงรับจำนำ + ลานประมูล |
| C5 | ทางรอดผู้เล่นล้มละลาย (Basic Survival Jobs) | 🔴 `ยังไม่จบ` | กันกรณีโดนยึดจนเหลือ 0 แล้วกลับมาเล่นต่อไม่ได้ (และกัน Alt ปั๊มเงิน) |
| C6 | ระบบร้านค้า NPC, พ่อค้าเร่ & ตลาดมืด (Shops & Black Market) | 🟢 `ชัดระดับแนวคิด` | ร้านเมล็ด/ช่าง/อุปกรณ์/สัตว์เลี้ยง, พ่อค้าเร่ และตลาดมืดฟอกของร้อน |
| C7 | การส่งออกท่าเรือ & ขบวนขนส่งผู้เล่น (Port Export & Player Caravans) | 🔴 `ยังไม่จบ` | ส่งออกล็อตใหญ่ให้คนรวยเหมาซื้อของจากรายย่อย + ขบวนคาราวานที่ต้องจ้างคุ้มกัน/ดักปล้นได้ |
| C8 | สัญญาซื้อขายล่วงหน้า & ประกันภัยความเสี่ยง (Futures & Risk Insurance) | 🔴 `ยังไม่จบ` | นายทุนจองผลผลิตข้ามฤดูกับชาวไร่ + กรมธรรม์ประกันภัยพิบัติ/โจรปล้น |

### Domain D: Risk-Reward, Crime, Defense & Jail *(สายขาว vs สายมืด — [`09-crime-defense-and-jail.md`](docs/09-crime-defense-and-jail.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| D1 | ระบบขโมย / ทำลายผักของผู้เล่นอื่น | 🔴 `ยังไม่จบ` | เคาะแล้ว: ร่ายผัก `20 วินาที`, Shipping Bin `45 วินาที`, โกดังขโมยไม่ได้, Damage Cap `25%`/`24 ชม.จริง`, เกราะ `4–6 ชม.` นับตอนออฟไลน์ (เหลือนิยามเพดาน/Q4) |
| D2 | ระบบป้องกัน: หมาเฝ้าแปลง, ตำรวจลาดตระเวน, รั้ว/กับดัก/บอดี้การ์ด | 🔴 `ยังไม่จบ` | ห้ามกัน 100%; เป็นสัญญาจ้าง/ค่าดูแลต่อเนื่องและมี Counter-play; ป้องกันรวมไม่เกิน `65%` |
| D3 | ระบบปะทะ/ไล่ตีผู้บุกรุกแบบเบาๆ (Light PvP / จับกุม / ผลัก) | 🟢 `ชัดระดับแนวคิด` | เหวี่ยงเครื่องมือ/ผลักมี Knockback + Slow แนว Stardew Mines; ตีไล่กันได้ทุกที่ทั้งสองฝ่าย |
| D4 | ระบบร่องรอย เบาะแส ค่าหัว (Bounty/Notoriety) & ค่าปรับ | 🔴 `ยังไม่จบ` | ให้เอาคืนได้เองหรือจ้างนักล่าค่าหัว พร้อมป้องกันการปั๊มค่าหัว; ค่าหัวไม่ลดเอง ต้องจ่ายหรือติดคุกเพื่อล้าง |
| D5 | ทางเลือกสายขาว vs สายมืดแบบยืดหยุ่น (ไม่ล็อกอาชีพ) | 🟢 `ชัดระดับแนวคิด` | ขึ้นกับการกระทำและผลลัพธ์ทางสังคม/กฎหมาย ไม่ใช่คลาสตายตัว |
| D6 | ระบบขโมยของ NPC, งัดร้าน & ปล้นรถขนส่ง (NPC Heist & Stolen Goods) | 🔴 `ยังไม่จบ` | ล้วงกระเป๋า/งัดร้านกลางคืน/ปล้นคาราวาน; ของร้อนขายร้านปกติไม่ได้ต้องผ่านตลาดมืด; ฟอกสถานะได้หลัง `60 นาทีจริง` |
| D7 | ตำรวจไล่จับ & ระบบจำคุก (Police Chase, Bail, Prison Labor & Jailbreak) | 🔴 `ยังไม่จบ` | ตำรวจตรวจจับด้วย Cone of Vision; ติดคุกนานสุด `15 นาทีจริง`; แหกคุกได้ `5 รอบ`/การติดคุก 1 ครั้ง; แรงงานลดโทษ ประกันตัว |

### Domain E: Character Status, Dressing & Forest Secret Quests
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| E1 | Status & ทักษะโตจากการกระทำ (Action-based Progression) | 🔴 `ยังไม่จบ` | ปลูกผัก, ทำอาหาร, เลี้ยงสัตว์, ลอบเร้น/ป้องกัน, ค่า Stamina |
| E2 | ระบบแต่งตัว / สกิน / ฉายา / บ้านและคฤหาสน์ (Prestige & Flex) | 🟢 `ชัดระดับแนวคิด` | รองรับด้วย Modular Pixel Sprites สำหรับอวดสถานะ Endgame |
| E3 | ระบบของป่า & Secret Quest (เบาะแสข้ามฤดู + High-Stakes Expedition) | 🔴 `ยังไม่จบ` | ต้องเชื่อมของป่าให้จำเป็นต่อสายฟาร์มและเมืองจริง |

### Domain F: Town Hub, Society, Politics & Events *([`10-town-shops-and-events.md`](docs/10-town-shops-and-events.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| F1 | สังคมเมือง / สหกรณ์ / แก๊ง / สัญญาจ้าง & ปล่อยกู้ระหว่างผู้เล่น | 🔴 `ยังไม่จบ` | เชื่อมคนรวย (ขาดเวลา/Stamina) กับผู้เล่นใหม่ (ขยัน/มีเวลา) |
| F2 | ตำแหน่งเมืองแบบเลือกตั้ง/ประมูล (นายก, สารวัตร, เจ้าตลาด) | 🔴 `ยังไม่จบ` | มีวาระชัดเจนและกลไกถ่วงดุลไม่ให้ผูกขาดถาวร |
| F3 | Town Eras (ร่วมกันอัปเกรดเมืองระดับเซิร์ฟเวอร์) | 🔴 `ยังไม่จบ` | ปลดล็อกท่าเรือ, โรงประมูลใหญ่, สถานีตำรวจ, สะพานเข้าป่าลึก |
| F4 | Living Records & Town Chronicle (สถิติที่มีเจ้าของเดียว + ตำนานเมือง) | 🟢 `ชัดระดับแนวคิด` | แชมป์ประจำฤดูที่โค่นกันได้ และบันทึกประวัติศาสตร์เซิร์ฟเวอร์ |
| F5 | การแข่งขันประจำฤดู / กิจกรรมหมุนเวียน (แนว Derby / Valley) | 🔵 `เสนอเพิ่ม` | ดัดแปลงจาก Hay Day เพื่อสร้างเป้าหมายร่วมของสหกรณ์/แก๊ง |
| F6 | ตัวเมือง, อาคารบริการ & NPC ประจำเมือง (Town Hub & Facilities) | 🟢 `ชัดระดับแนวคิด` | จัตุรัส, ย่านตลาด, ศาลากลาง, สถานีตำรวจ-คุก, ท่าเรือ และประตูสู่ป่า |
| F7 | ระบบ Event & ปฏิทินเทศกาลประจำฤดู (Festivals, Night Market & World Events) | 🔵 `เสนอเพิ่ม` | เทศกาล 4 ฤดู, Derby ตกปลา, คาราวานพ่อค้า — เวลาเซิร์ฟเวอร์เดินต่อเนื่อง |
| F8 | สายลับ, สงครามการค้า & การถอดถอนตำแหน่ง (Espionage, Embargo & Impeachment) | 🔴 `ยังไม่จบ` | สืบสต็อก/เส้นทางคู่แข่ง, คว่ำบาตรทางการค้า, โหวตปลดตำแหน่งเมืองกลางวาระ |
| F9 | พิพิธภัณฑ์เมือง & สิ่งปลูกสร้างตำนาน (Grand Museum & Founder Monuments) | 🔵 `เสนอเพิ่ม` | บริจาคของหายากชิ้นแรกของเซิร์ฟเวอร์สลักชื่อ + สร้าง Landmark สหกรณ์ |

### Domain G: Multiplayer Infrastructure & UX *([`05-art-controls-ui-spec.md`](docs/05-art-controls-ui-spec.md), [`12-tech-stack-and-art-pipeline.md`](docs/12-tech-stack-and-art-pipeline.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| G1 | Dynamic Multiplayer (เข้า-ออกอิสระ, Authoritative Server) | 🟢 `ชัดระดับแนวคิด` | Single Node/Colyseus App (20 Hz) + PostgreSQL ก้อนเดียว (In-Memory RAM, No Redis) + No Menu-Pause |
| G2 | Stardew-style Controls & HUD (เดินอิสระ + Grid + Hotbar + Stamina) | 🟢 `ชัดระดับแนวคิด` | Phaser 3 Pixel-Perfect + Modular Sprites + Hybrid Thai UI Overlay |
| G3 | Farm Edit Mode / ค้นหาไอเทม / Scenic Mode / ยืนยันธุรกรรมสำคัญ | 🔵 `เสนอเพิ่ม` | QoL จาก Hay Day ช่วยให้จัดการฟาร์มและลดการกดพลาด |
| G4 | ระบบ Action ตัวละคร, เครื่องมือ & ท่าทาง (Tool Actions, Stamina & Animation States) | 🟢 `ชัดระดับแนวคิด` | ขุดดิน, รดน้ำ, ตัดหญ้า, ตัดต้นไม้, ขุดหิน, ตกปลา, ย่อง, ร่ายขโมย, หวดไล่ |

### Domain H: Productive Livestock & Companion Pets *(สัตว์เลี้ยงทางการผลิต & สัตว์เลี้ยงคู่ใจ — [`06-livestock-and-pets.md`](docs/06-livestock-and-pets.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| H1 | โรงเรือน, คอกเลี้ยง & ทุ่งหญ้า (Coop, Barn & Pasture + Upkeep) | 🟢 `ชัดระดับแนวคิด` | ปศุสัตว์ (ไก่, วัว, แกะ, แพะ, หมู, ผึ้ง) มีโรงเรือนและค่าดูแลต่อเนื่อง |
| H2 | วงจรอาหารสัตว์ & การเก็บผลผลิต (Feed, Yields & Quality) | 🟢 `ชัดระดับแนวคิด` | สูตรบดพืช `Fresh 1:1 / Stale 1.35:1` (vs NPC `1.15x`), รอบดูแล `12–24 ชม.` ([`17`](docs/17-dynamic-market-and-economy-spec.md)) |
| H3 | สุขภาพ, โรคระบาด, การตาย & ความเสี่ยงจากโจร/ยึดทรัพย์ | 🟠 `ยังไม่กลม` | ปศุสัตว์ป่วย/ตายได้หากละเลย; ยังต้องสรุปว่าขโมยหรือยึดประมูลได้ไหม |
| H4 | สัตว์เลี้ยงคู่ใจพื้นฐาน (หมา, แมว, หนู, นก — Cozy, Bond & Cosmetics) | 🟢 `ชัดระดับแนวคิด` | เดินตาม/อยู่บ้าน, ลูบหัวเพิ่มความสนิท, ใส่ปลอกคอ/หมวกอวด, Cozy Buff เบาๆ |
| H5 | ความสามารถเฉพาะสายพันธุ์สัตว์เลี้ยง (Dog, Cat, Rat, Bird Traits) | 🔴 `ยังไม่จบ` | เคาะบทบาทนกเป็น Price Alert ข้ามแผนที่ (`17`) — เหลือสรุปขอบเขตหมา/แมว/หนูใน Q5 |
| H6 | การได้มา, คัดสายพันธุ์แรร์ & กติกาคุ้มครองสัตว์เลี้ยงคู่ใจ | 🟠 `ยังไม่กลม` | ร้านสัตว์เลี้ยง/ผสมพันธุ์/จับจากป่า และแยกกฎห้ามฆ่า/ขโมยสัตว์เลี้ยงคู่ใจ |

### Domain I: Fishing, Foraging, Mining & Gathering *(ตกปลา, หาของป่า & ขุดเหมือง — [`08-fishing-and-foraging.md`](docs/08-fishing-and-foraging.md), [`11-endgame-systems.md`](docs/11-endgame-systems.md))*
| ID | ฟีเจอร์ | สถานะ | รายละเอียดย่อ / จุดที่ต้องดู |
| :--- | :--- | :--- | :--- |
| I1 | ระบบตกปลา (มินิเกม + เหยื่อ/ทุ่น + ปลาตามฤดู/เวลา/อากาศ) | 🟢 `ชัดระดับแนวคิด` | คันเบ็ด, Challenge Bait, Sonar Bobber และเวลาไม่หยุดขณะตกปลา |
| I2 | ลอบดักปลา, ร่อนแร่ริมน้ำ & บ่อเลี้ยงปลา (Crab Pot, Panning & Fish Pond) | 🔵 `เสนอเพิ่ม` | จาก Stardew 1.6: ลอบดักไม่กิน Stamina, ร่อนแร่ในแม่น้ำ, บ่อเลี้ยงปลาแรร์ |
| I3 | ระบบหาของป่ารายวัน & สภาพอากาศพิเศษ (Casual Foraging, Mushroom Log & Green Rain) | 🔵 `เสนอเพิ่ม` | เก็บของป่ารอบเมืองหาทุน + วันฝนเขียวกระตุ้นคนลุยทั้งเซิร์ฟ |
| I4 | การถนอมอาหารทะเล & ของป่า (Fish Smoker & Dehydrator) | 🔵 `เสนอเพิ่ม` | รมควันปลา/อบแห้งของป่าเพื่อเพิ่มมูลค่าและยืดอายุกันเน่าเสีย (`B4`) |
| I5 | โซนน้ำ & ป่าแยกตามความเสี่ยง + Tent Kit (Safe River vs Deep Forest Risk) | 🔴 `ยังไม่จบ` | สรุปกติกาขโมยลอบดัก, ปล้นจุดตกปลาป่าลึก และความเสี่ยงกางเต็นท์นอน |
| I6 | ระบบขุดเหมือง & โบราณสถานใต้ป่า (Mining & Ancient Ruins) | 🔴 `ยังไม่จบ` | เหมืองใกล้เมืองปลอดภัย vs โบราณสถานใต้ป่าลึก (High-Risk PvE+PvP) แย่งแร่สูงและโบราณวัตถุ |

---

## โครงสร้าง Repository

```text
harvest-syndicate/
├── .gitignore
├── .gitattributes                  # ตั้งค่า Git LFS สำหรับไฟล์ Binary/Assets
├── AGENTS.md                       # กฎกลางสำหรับ AI ทุกตัวและทีมงาน (Core Guardrails + Impact Rules)
├── CONTRIBUTING.md                 # กติกา PR-Only Workflow (ห้าม Push ตรง main — ต้องเปิด PR เข้ามา Review)
├── README.md
├── .agents/skills/                 # Workspace Skills (domain-structure-analyzer, domain-lock-impact, spec-and-feature-sync, balance-and-exploit-check)
├── docs/
│   ├── 00-feature-map.md           # แตก Feature ทั้งหมด (Domain A–I) พร้อมสถานะ
│   ├── 01-open-questions.md        # 9 จุดที่ยังไม่จบ + คำแนะนำว่าถ้าเลือกทางไหนจะกระทบอะไรบ้าง
│   ├── 02-hayday-benchmark.md      # วิเคราะห์เทียบ Hay Day (หยิบ / ดัดแปลง / ตัด)
│   ├── 03-economy-tax-pawn.md      # กลไกตลาดผันผวน ภาษี จำนำ ยึดทรัพย์ ประมูล
│   ├── 04-risk-social-world.md     # สายขาว/มืด Status ทำอาหาร ป่า และเมือง
│   ├── 05-art-controls-ui-spec.md  # ทิศทางการเดิน งานภาพ 2D Pixel Art และ UI แบบ Stardew Valley
│   ├── 06-livestock-and-pets.md    # แยกระบบสัตว์เลี้ยงทางการผลิต vs สัตว์เลี้ยงคู่ใจ (หมา/แมว/หนู/นก)
│   ├── 07-stardew-benchmark.md     # วิเคราะห์เทียบ Stardew Valley 1.6 (หยิบ / ดัดแปลง / ตัด)
│   ├── 08-fishing-and-foraging.md  # ระบบตกปลา, ลอบดัก, ร่อนแร่, หาของป่ารายวัน และความเสี่ยงโซนน้ำ/ป่า
│   ├── 09-crime-defense-and-jail.md# ขโมย/ทำลาย, ป้องกัน/ไล่ตี, ขโมย NPC, ตำรวจไล่จับ & ระบบจำคุก
│   ├── 10-town-shops-and-events.md # ระบบซื้อของ/ร้านค้า/ตลาดมืด, ตัวเมืองบริการ และปฏิทิน Event
│   ├── 11-endgame-systems.md       # เหมือง/โบราณสถาน, ส่งออกท่าเรือ, คาราวาน, Futures, พิพิธภัณฑ์ & Soft Reset
│   ├── 12-tech-stack-and-art-pipeline.md # สเปก Web 2D (Single Node+Colyseus+Phaser3+Postgres ก้อนเดียว, No Redis) & Weekly Meta
│   ├── 13-domain-dependency-matrix.md    # แผนผังผลกระทบข้ามระบบเวลาเคาะ Domain & Pre-Lock Checklist
│   ├── 14-time-and-core-decisions.md     # Decision Record: เวลา 30-45 นาที/วัน, บิล 24 ชม., ขโมยช้า Anytime
│   ├── 15-storage-backpack-and-map-layout.md # สเปก Silo/Barn (สด-เน่า), Backpack, Shipping Bin & แผนที่ยืดหยุ่น
│   ├── 16-character-actions-and-crafting.md  # ตาราง Action ตัวละคร, Tool Tiers, Animation States & ระบบคราฟของ
│   └── 17-dynamic-market-and-economy-spec.md # สเปกสูตรตลาดผันผวน, Bulk Tax, Upkeep, ฤดู 72 ชม. & อาหารสัตว์ (`C1–C3, H2`)
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── feature_rfc.md          # เทมเพลตเสนอ/ถกฟีเจอร์ที่ยังไม่จบ
│   │   └── balance_issue.md        # เทมเพลตปรับสมดุลเศรษฐกิจและความเสี่ยง
│   └── pull_request_template.md
├── src/                            # Single Unified TS App (ไม่ต้องแยก Deploy FE/BE)
│   ├── shared/                     # Shared TS/Zod schemas, balance-config & สูตรเศรษฐกิจ
│   ├── server/                     # Node + Express/Fastify + Embedded Colyseus + Postgres + Weekly Meta Report
│   └── client/                     # Vite + Phaser 3 + Preact/HTML UI Web 2D Client
└── package.json                    # โปรเจกต์เดียว รัน dev/build จบในที่เดียว
```

---

## วิธีเริ่มต้นทำงานร่วมกันในทีม (ทั้งคนและ AI)

1. อ่านกฎกลางใน [`AGENTS.md`](AGENTS.md) และภาพรวมระบบทั้งหมดที่ [`docs/00-feature-map.md`](docs/00-feature-map.md)
2. หากเพิ่งเข้ามาดูแล Domain ใดให้ใช้ Skill `domain-structure-analyzer` เพื่อดูโครงสร้าง `src/shared / src/server / src/client / art` และจุดที่ค้างของ Domain นั้นก่อน
3. ก่อนเคาะหรือแก้ Domain ใด ให้เช็กผลกระทบข้ามระบบที่ [`docs/13-domain-dependency-matrix.md`](docs/13-domain-dependency-matrix.md) (หรือใช้ Skill `domain-lock-impact`)
4. ดูข้อมูลเทียบอ้างอิงจาก [Hay Day](docs/02-hayday-benchmark.md) และ [Stardew Valley 1.6](docs/07-stardew-benchmark.md)
5. ช่วยกันปิดประเด็นที่ยังไม่ลงตัวใน [`docs/01-open-questions.md`](docs/01-open-questions.md) โดยเปิด Issue ด้วยเทมเพลต **Feature RFC**
6. **ห้าม Push ตรงเข้า `main`:** แยก Branch ตามระบบ เช่น `docs/time-sync`, `feat/dynamic-market`, `balance/week-1` รัน `python3 .agents/skills/spec-and-feature-sync/scripts/verify-docs.py` ให้ผ่าน แล้วเปิด **Pull Request (PR)** เข้ามาให้ Review (ดู [`CONTRIBUTING.md`](CONTRIBUTING.md))

---

## แนะนำ Milestone ระยะแรก

- **Milestone 0 (Design Lock):** ปิด Open Questions (`Q2–Q9`) ที่ยังค้าง และสรุปขอบเขต MVP Vertical Slice
- **Milestone 1 (Core Loop & Time Sync):** เดินได้ ปลูก/เก็บเกี่ยวผักได้ เวลาในเกมและฤดูเดินตรงกันทุกเครื่อง
- **Milestone 2 (Dynamic Economy & Land):** ตลาดผันผวน ซื้อที่ดิน ค่าบำรุงรักษา ภาษี จำนำ ยึดทรัพย์
- **Milestone 3 (Risk-Reward & Defense):** ขโมย/ทำลายผัก หมาเฝ้าแปลง ตำรวจ กับดัก ระบบปะทะเบาๆ ค่าหัว
- **Milestone 4 (Social, Cooking, Pets & Forest):** ทำอาหาร Status จากการกระทำ สัตว์เลี้ยง ของป่า Secret Quest การเมืองเมือง

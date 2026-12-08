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

## โครงสร้าง Repository

```text
harvest-syndicate/
├── .gitignore
├── .gitattributes                  # ตั้งค่า Git LFS สำหรับไฟล์ Binary/Assets
├── README.md
├── docs/
│   ├── 00-feature-map.md           # แตก Feature ทั้งหมด (Domain A–G) พร้อมสถานะ
│   ├── 01-open-questions.md        # 7 จุดที่ยังไม่จบ / ยังไม่กลม สำหรับให้ทีมช่วยวิเคราะห์
│   ├── 02-hayday-benchmark.md      # วิเคราะห์เทียบ Hay Day (หยิบ / ดัดแปลง / ตัด)
│   ├── 03-economy-tax-pawn.md      # กลไกตลาดผันผวน ภาษี จำนำ ยึดทรัพย์ ประมูล
│   ├── 04-risk-social-world.md     # สายขาว/มืด Status ทำอาหาร สัตว์เลี้ยง ป่า และเมือง
│   └── 05-art-controls-ui-spec.md  # ทิศทางการเดิน งานภาพ 2D Pixel Art และ UI แบบ Stardew Valley
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── feature_rfc.md          # เทมเพลตเสนอ/ถกฟีเจอร์ที่ยังไม่จบ
│   │   └── balance_issue.md        # เทมเพลตปรับสมดุลเศรษฐกิจและความเสี่ยง
│   └── pull_request_template.md
├── packages/                       # (เตรียมไว้หลังสรุป Tech Stack) Shared types/formulas
├── server/                         # (เตรียมไว้หลังสรุป Tech Stack) Authoritative Server
└── client/                         # (เตรียมไว้หลังสรุป Tech Stack) Game Client
```

---

## วิธีเริ่มต้นทำงานร่วมกันในทีม

1. อ่านภาพรวมระบบทั้งหมดที่ [`docs/00-feature-map.md`](docs/00-feature-map.md)
2. ดูข้อมูลเทียบอ้างอิงจาก Hay Day ที่ [`docs/02-hayday-benchmark.md`](docs/02-hayday-benchmark.md)
3. ช่วยกันปิดประเด็นที่ยังไม่ลงตัวใน [`docs/01-open-questions.md`](docs/01-open-questions.md) โดยเปิด Issue ด้วยเทมเพลต **Feature RFC**
4. แยก Branch ตามระบบเวลาสร้าง Spec หรือโค้ด เช่น `docs/time-sync`, `feat/dynamic-market`, `feat/tax-pawn`

---

## แนะนำ Milestone ระยะแรก

- **Milestone 0 (Design Lock):** ปิด 7 Open Questions และเลือก Tech Stack / Perspective
- **Milestone 1 (Core Loop & Time Sync):** เดินได้ ปลูก/เก็บเกี่ยวผักได้ เวลาในเกมและฤดูเดินตรงกันทุกเครื่อง
- **Milestone 2 (Dynamic Economy & Land):** ตลาดผันผวน ซื้อที่ดิน ค่าบำรุงรักษา ภาษี จำนำ ยึดทรัพย์
- **Milestone 3 (Risk-Reward & Defense):** ขโมย/ทำลายผัก หมาเฝ้าแปลง ตำรวจ กับดัก ระบบปะทะเบาๆ ค่าหัว
- **Milestone 4 (Social, Cooking, Pets & Forest):** ทำอาหาร Status จากการกระทำ สัตว์เลี้ยง ของป่า Secret Quest การเมืองเมือง

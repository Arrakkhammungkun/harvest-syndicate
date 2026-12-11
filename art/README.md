# art/ — ไฟล์ต้นฉบับงานภาพ (ทีม UX/Art ดูแล)

เก็บ **ไฟล์ต้นฉบับที่แก้ไขได้** เท่านั้น (เช่น `.pxo` ของ Pixelorama, `.ase`) — ไฟล์ที่เกมโหลดจริงให้ Export ไป [`public/game/`](../public/game/README.md)
ไฟล์ในโฟลเดอร์นี้และ `public/game/` เก็บใน **git ปกติ ไม่ผ่าน LFS** (LFS ติด billing — มติ 2026-12-11 #88) · ไฟล์ละไม่เกิน 500 KB

**ผัก/ไอคอน (ภาพนิ่ง):** โหลดรูปจาก Gemini ไว้ที่ `inbox/` (ไม่เข้า git) แล้วรัน `pnpm pixelize` ส่งผลไป `public/game/sprites/` — ขั้นตอนเต็มใน [`docs/references/22`](../docs/references/22-ai-art-prompt-guide.md) ข้อ 5 · ไม่ต้องมีไฟล์ต้นฉบับในนี้ถ้าไม่ได้เก็บงานด้วยมือ

| โฟลเดอร์ (สร้างเมื่อเริ่มใช้) | ใส่อะไร | เฟส |
| :--- | :--- | :--- |
| `source/characters/` | ตัวละคร, ชุดแต่งตัว (paper-doll layer), สัตว์ | M1 |
| `source/tiles/` | tileset พื้น ทาง น้ำ รั้ว แยกตามฤดู | M1 |
| `source/buildings/` | อาคารภายนอก (บ้าน เล้า คอก ร้าน) | M1 |
| `source/interiors/` | ผนัง/พื้น/เฟอร์นิเจอร์ภายในอาคาร | M1–M4 |
| `source/items/` | ไอคอนพืช ผลผลิต เครื่องมือ | M1 |
| `source/ui/` | กรอบ 9-slice, ไอคอน HUD | M1 |

- ขนาดอ้างอิง: tile `32×32 px`, ตัวละคร `32×64 px` ใน canvas `64×64 px` (32px Hi-bit — มติ 2026-12-10) (สเปกใน [`docs/05`](../docs/05-art-controls-ui-spec.md), [`docs/tech/12`](../docs/tech/12-tech-stack-and-art-pipeline.md))
- ห้ามใส่งานที่คัดลอกจากเกมอื่น (รวมถึง Stardew) — ดู [`LICENSE`](../LICENSE)

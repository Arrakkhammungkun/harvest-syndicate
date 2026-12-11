---
name: crop-art
description: >-
  Use this skill when a teammate wants to make or fix crop art (vegetable growth
  stages or harvest/seed icons) for Harvest Syndicate — e.g. "ทำภาพต้นหอม",
  "ขอ prompt กะหล่ำ", "โหลดรูปจาก Gemini มาแล้ว", "รับ issue #89", or when a new
  image appears in art/inbox/. The teammate only pastes a prompt into Gemini and
  downloads the image into art/inbox/; the AI does everything else: prints the
  prompt, runs `pnpm art`, looks at the preview, judges it against the brief,
  and opens the PR that closes the crop's issue.
---

# crop-art — ภาพผักจาก Gemini → ไฟล์เกม → PR

กติกาอยู่ที่ [`docs/references/22`](../../../docs/references/22-ai-art-prompt-guide.md) ข้อ 2, 4, 5 (มติ 2026-12-11) · ข้อมูลผัก 16 ชนิด (slug, issue, จำนวนเฟรม, ขนาดช่อง) อยู่ที่ [`art/crops.json`](../../../art/crops.json) · บรีฟแต่ละชนิดอยู่ที่ `docs/proposals/issue-49-crop-16-names-and-briefs.md` หัวข้อ 4.1–7.4

**น้องทำแค่ 2 อย่าง:** วาง prompt ใน Gemini → โหลดรูปไว้ใน `art/inbox/` (ชื่ออะไรก็ได้) · **ที่เหลือ AI ทำ**

## ขั้นตอน

### 1. เตรียม prompt
```bash
pnpm art:prompt <ผัก>        # ชื่อไทย, slug หรือเลข issue ก็ได้ เช่น ต้นหอม / green-onion / 89
```
ส่ง prompt 2 อัน (ระยะโต + ไอคอน) ให้น้องก๊อปไปวางใน Gemini (เบราว์เซอร์) · บอกน้องว่า:
- เลือกรูปที่ทุกระยะ **วางห่างกัน พื้นหลังบานเย็นเรียบ** ไม่มีตัวหนังสือ
- โหลดมาไว้ที่ `art/inbox/` ทีละรูป แล้วบอก AI ว่า "โหลดแล้ว" (รูปที่ 1 ระยะโต, รูปที่ 2 ไอคอน)

### 2. แปลงภาพ (AI รันเอง)
```bash
pnpm art <ผัก>               # รูประยะโต — หยิบรูปล่าสุดใน inbox ที่ยังไม่ได้ตั้งชื่อ ตั้งชื่อให้ แล้วแปลง
pnpm art <ผัก> --icons       # รูปไอคอน
pnpm art                     # แปลงทุกรูปที่ตั้งชื่อแล้วซ้ำ (เช่น หลัง UX ใส่ art/palette.hex)
```
ได้ไฟล์เกม `public/game/sprites/crops/<slug>-stages.png` / `-icons.png` + ภาพขยาย 8 เท่า `art/inbox/<slug>[-icons]-preview.png`

ถ้าขึ้น ❌ หรือ ⚠️:
| อาการ | ทำอะไร |
| :--- | :--- |
| แยกได้ไม่ครบ / เฟรมว่าง | Gemini วางชิดกันหรือหลายแถว → ลอง `--rows 2` ก่อน ไม่ได้ให้น้องเจนใหม่ (prompt บอกให้วางห่างแล้ว) |
| พื้นหลังไม่ใช่บานเย็น / เป็นลายตาราง | ให้น้องเจนใหม่ — สคริปต์ตัดพื้นหลังจากสีขอบภาพ |
| `Input file contains unsupported image format` | ไฟล์เสีย/ไม่ใช่รูป ให้น้องโหลดใหม่ (WEBP ที่ชื่อ .png อ่านได้ปกติ) |

### 3. ดูภาพด้วยตา (AI เปิดไฟล์ preview ดูเอง)
เช็กตามบรีฟของผักนั้น (หัวข้อ `brief` ใน `art/crops.json`):
- จำนวนระยะครบ เรียงซ้าย→ขวา โตขึ้นเรื่อย ๆ · ระยะ `ready` ดูออกว่าเก็บได้
- ไม่ล้นขอบซ้าย-ขวา · ไม่มีสีบานเย็นหลุด · ของสำคัญในบรีฟยังเห็น (เช่น โคนขาวต้นหอม)
- ไม่ซ้ำกับผักที่ส่งแล้วใน `public/game/sprites/crops/` (Collision Check ในบรีฟ — ต้นหอม/กระเทียม/กวางตุ้ง โคนขาวใบเขียวเหมือนกัน)

**ผ่าน →** ส่ง preview ให้น้องดู แล้วไปข้อ 4 · **ไม่ผ่าน →** บอกน้องว่าเพี้ยนตรงไหน แล้วให้เจนใหม่ (เร็วกว่าแก้มือ) · แก้มือด้วย Pixelorama เฉพาะจุดเล็ก ๆ และเฉพาะเมื่อน้องอยากทำ

### 4. เปิด PR (AI ทำ)
1. branch `art/<slug>` จาก `main`
2. `git add public/game/sprites/crops/<slug>-stages.png public/game/sprites/crops/<slug>-icons.png` — **ห้าม add อะไรใน `art/inbox/`** (รูปดิบ AI ห้าม commit · โฟลเดอร์นี้ถูก ignore อยู่แล้ว)
3. PR: ชื่อ `art(<slug>): <ชื่อไทย> ระยะโต + ไอคอน` · body มี `Closes #<issue>`, แนบภาพ preview (ลากใส่ใน PR บนเว็บ หรือบอกน้องให้แนบ), ตอบคำถามเฉพาะชิ้นในบรีฟข้อ 6 ถ้ามี, ระบุว่า palette เป็นแบบอัตโนมัติ (ถ้ายังไม่มี `art/palette.hex`)
4. รอเจ้าของงาน OK ก่อน merge · เพิ่มชื่อน้องใน `CONTRIBUTORS.md` ตอน merge

## ห้าม
- ห้ามใช้ prompt ที่ใส่ชื่อเกม/ศิลปิน/แบรนด์อื่น (`22` ข้อ 3)
- ห้ามทำตัวละคร/สัตว์/ภาพที่ขยับด้วยวิธีนี้ — ยังต้องวาดเอง (`22` ข้อ 2)
- ห้ามวาดเวอร์ชันเหี่ยว/ฤดู/กลางคืน/ดาวคุณภาพ (บรีฟ #88)

# 23 — Gemini Asset Brief Pack (ให้ AI ช่วยคิด → ทีมวาดเองทุกชิ้น + ตรวจทุกชิ้น)

> **สถานะ:** ไฟล์อ้างอิง (เสนอโดยเจ้าของงาน 2026-12-10) — **ไม่ได้เปลี่ยนกติกาภาพ AI** ใน [`22`](22-ai-art-prompt-guide.md): ภาพจาก Gemini ใช้เป็น **reference** เท่านั้น ห้ามเป็น asset ในเกม · ทิศทางภาพ ขนาด และ palette ยังเป็นของทีม UX ([`docs/05`](../05-art-controls-ui-spec.md), [Art Direction Board](../art-direction/index.html))
> ใช้คู่กับ Issue template [**Art Asset**](../../.github/ISSUE_TEMPLATE/art_asset.md): **1 asset = 1 Issue** ที่มี checklist ครบ เพื่อให้ทุกชิ้นผ่านตาคนในทีมก่อนเข้าเกม

## ภาพรวม: 1 ชิ้นงาน ผ่าน 4 ด่าน

| ด่าน | ใครทำ | ได้อะไร |
| :--- | :--- | :--- |
| 1. **บรีฟ** | Gemini (แชทข้อความ) + คนสั่ง | รายการว่าชิ้นนี้ต้องมีอะไร: ขนาด เฟรม เลเยอร์ สถานะ ฤดู กลางคืน |
| 2. **ภาพอ้างอิง** | Gemini (เจนภาพ) | ภาพ ref 2–4 แบบ แนบใน Issue (ไม่ commit) |
| 3. **วาดจริง** | ทีม Art ใน Aseprite | ไฟล์ `.aseprite` ใน `art/source/` + export ไป `public/game/` |
| 4. **ตรวจ** | ทีม UX + 1 คน | ติ๊ก checklist ใน Issue/PR ครบ → merge |

ข้อดี: Gemini ช่วยคิดรายการให้ครบ (ลืมเฟรม/สถานะน้อยลง) และช่วยหาไอเดียหน้าตาเร็ว ส่วนชิ้นงานจริงวาดเองทั้งหมด จึงคุมสไตล์ ลิขสิทธิ์ และขนาดได้

---

## ด่าน 1 — Prompt ให้ Gemini ช่วยทำบรีฟ (ข้อความ)

Copy ทั้งก้อน แล้วแก้ช่อง `{…}`:

```text
You are helping a small indie team plan ONE pixel-art game asset. Do not draw anything. Reply as a checklist in Thai.

Game: top-down 3/4 view multiplayer farming game. Players farm by day; at night some players sneak around as light-hearted thieves while others guard. 4 seasons, day/night lighting, weather.
Art spec (fixed, do not change): tiles {TILE}x{TILE} px, characters 16x32 px inside a 32x32 canvas, scaled up with nearest-neighbor, limited palette, no anti-aliasing. Characters use paper-doll layers: base body, pants/shoes, shirt/outfit, hair, hat/accessory, held tool.

Asset to plan: {ASSET NAME} — {ONE LINE: what it is and where it appears}
Category: {character | tile | building | interior | item icon | UI | effect}

List:
1. Exact canvas size(s) and how many separate pieces/files.
2. Every state or variant it needs (directions, animation names with frame counts, growth stages, damaged/broken, empty/full, hover/pressed, etc.). Mark each as MUST for first playable or LATER.
3. Seasonal and night versions needed (or say "handled by tint/lighting, no redraw").
4. Layers to keep separate in the source file.
5. Readability risks at small size (silhouette, contrast with grass/soil).
6. Questions the art team must decide before drawing.
Do not invent gameplay numbers. Do not mention or imitate any existing game, artist or brand.
```

> ใส่คำตอบของ Gemini ลงหัวข้อ "บรีฟ" ใน Issue แล้วให้ทีม UX ตัด/แก้ก่อน — **Gemini เสนอ ทีมตัดสิน**

## ด่าน 2 — Prompt ภาพอ้างอิง (เจนภาพ)

### 2.1 ก้อนล็อกสไตล์ (วางหน้าทุก prompt)

```text
Pixel art game asset reference, {TILE}x{TILE} pixel grid, 3/4 top-down view, crisp hard-edged pixels, limited palette of about 16–24 colors, {OUTLINE}, flat solid background in a single plain color, no text, no watermark, centered, front-lit, readable silhouette.
Avoid: 3D render, realism, photo, blur, soft gradients, anti-aliasing, painterly texture, logos, any existing game characters or styles.
```

- `{TILE}` = `16` (สเปกปัจจุบัน) — ถ้าทีมโหวตเปลี่ยนเป็น 32px ค่อยเปลี่ยนเลขนี้ที่เดียว
- `{OUTLINE}` = `dark 1-pixel outlines` หรือ `colored outlines, darker shade of each object` (ทีม UX ยังไม่เลือก)
- Gemini ไม่มีช่อง negative prompt แยก จึงเขียน "Avoid:" ไว้ใน prompt เลย
- อยากให้หลายชิ้นดูเป็นชุดเดียวกัน: แนบภาพ ref ที่ทีมเลือกแล้ว แล้วเขียน `Match the palette, outline and shading of the attached image.`

### 2.2 Prompt ตามประเภท (ต่อท้ายก้อน 2.1)

| ประเภท (`art/source/…`) | Prompt |
| :--- | :--- |
| ตัวละคร base body (`characters/`) | `Character turnaround sheet, one 16x32 pixel chibi farmer, plain base body with simple underclothes, 4 directions (front, back, left, right) side by side, neutral standing pose, then a 4-frame walk cycle row for the front view.` |
| ชุด/เลเยอร์แต่งตัว (`characters/`) | `Outfit sheet for a 16x32 pixel character: {OUTFIT} shown alone on an invisible body, 4 directions, aligned so it can be layered over a base body.` |
| NPC / ฝ่ายกลางคืน (`characters/`) | `16x32 pixel {ROLE: e.g. hooded night thief carrying a sack / town guard with a lantern}, 4 directions, idle pose, light-hearted not scary.` |
| สัตว์ (`characters/`) | `Small pixel {ANIMAL} for a farm game, side and front views, idle and 2-frame walk, sized to fit one or two tiles.` |
| tileset พื้น (`tiles/`) | `Seamless top-down tileset sheet: {TERRAIN: grass / tilled soil / watered soil / dirt path / water edge}, include edge and corner pieces, {SEASON} colors.` |
| รั้ว/ของวางบนแปลง (`tiles/`) | `Top-down {OBJECT: wooden fence / gate / scarecrow / sprinkler / trap} pieces on a tile grid, straight, corner and end pieces.` |
| อาคารภายนอก (`buildings/`) | `Exterior of a small {BUILDING} seen from 3/4 top-down, footprint {W}x{H} tiles, visible front wall and door, roof readable from above.` |
| ภายในอาคาร (`interiors/`) | `Interior room layout from 3/4 top-down: {ROOM}, wall and floor tiles plus separate furniture pieces laid out on a grid.` |
| ไอคอนไอเทม/พืช (`items/`) | `Icon sheet on a 16x16 grid: {ITEMS}. One item per cell, strong silhouette, 1-pixel outline.` |
| ระยะโตของพืช (`items/` + `tiles/`) | `Growth stages of {CROP} on one soil tile: seed, sprout, young, mature, ready to harvest, shown left to right on 16x16 (tall crops 16x32).` |
| UI (`ui/`) | `Pixel UI kit: 9-slice wooden panel, button normal/hover/pressed, hotbar slot, selected slot, small HUD icons for {ICONS}. Flat front view.` |
| เอฟเฟกต์/อีโมต | `Small pixel effect sprite sheet: {FX: rain drops / snow / falling leaves / emote bubbles ! ? heart coin}, 4–6 frames per row.` |

> ตัวเลือกใน `{…}` (ชนิดพืช อาคาร ชุด) ต้องมาจากรายการที่ทีมตกลงแล้วในเอกสารฟีเจอร์ — ห้ามให้ Gemini คิดของใหม่เข้าเกมเอง

---

## ด่าน 3–4 — Checklist ตรวจทุกชิ้น

ฉบับเต็มอยู่ใน Issue template [**Art Asset**](../../.github/ISSUE_TEMPLATE/art_asset.md) (เปิด Issue → เลือก "Art Asset") สรุปหัวข้อ:

1. **บรีฟ** — มีบรีฟจากด่าน 1 และทีม UX แก้/อนุมัติแล้ว
2. **Ref** — แนบภาพ Gemini ใน Issue, ระบุว่า "AI reference", prompt ไม่มีชื่อเกม/ศิลปิน/แบรนด์
3. **วาดใหม่** — วาดใน Aseprite เอง **ไม่ trace / ไม่ลดสีจากภาพ AI**; ไม่มีไฟล์ AI ใน `art/source/` หรือ `public/game/`
4. **สเปก** — ขนาดตรง grid, ใช้ palette ทีม, เส้นขอบตามที่ทีมเลือก, ไม่มี anti-aliasing / สีกึ่งโปร่ง
5. **ครบ** — ทุกสถานะ/เฟรม/ทิศที่บรีฟติด MUST, เลเยอร์ paper-doll แยกถูก, ฤดู/กลางคืนตามบรีฟ
6. **ในเกม** — วางในฉากจริงแล้วอ่านออกบนหญ้า/ดิน และตอนกลางคืน, export ไปโฟลเดอร์ตาม [`public/game/README.md`](../../public/game/README.md)
7. **ตรวจ** — ทีม UX + อีก 1 คนติ๊กผ่าน, ใส่ชื่อผู้วาดใน `CONTRIBUTORS.md` ตอน merge

// พิมพ์ prompt พร้อมวางใน Gemini ของผักชนิดหนึ่ง (pnpm art:prompt ต้นหอม · หรือ green-onion · หรือ 89)
// ดึงจากบรีฟ docs/proposals/issue-49-... หัวข้อของผักนั้น + ใส่ค่าที่ prompt ต้องมีให้ pnpm art ทำงานได้
import { readFileSync } from "node:fs";
import { BRIEF_FILE, cropList, findCrop } from "./lib/crops.js";

// เส้นขอบ: UX ยังไม่เลือก (docs/references/23 🟡) — ใช้แนวใน docs/05 (เส้นขอบสี ไม่ใช่ดำ) ไปก่อน
const OUTLINE = "colored outlines, darker shade of each object";
const SEPARATE = "Each stage or item is drawn separately with clear empty magenta space between them, all on one horizontal row, nothing overlapping.";

const key = process.argv[2];
const crop = key ? findCrop(key) : undefined;
if (!crop) {
  console.error(`ใช้: pnpm art:prompt <ผัก>\n${cropList()}`);
  process.exit(1);
}

const doc = readFileSync(BRIEF_FILE, "utf8");
const start = doc.indexOf(`### ${crop.brief} `);
const end = doc.indexOf("\n### ", start + 1);
const section = doc.slice(start, end < 0 ? undefined : end);
const blocks = [...section.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1].trim());
if (start < 0 || blocks.length < 2) {
  console.error(`หา prompt ของ ${crop.th} ในบรีฟหัวข้อ ${crop.brief} ไม่เจอ (${BRIEF_FILE})`);
  process.exit(1);
}

const fill = (p: string) => `${p.replaceAll("{OUTLINE}", OUTLINE)}\n${SEPARATE}`;
console.log(`🌱 ${crop.th} (${crop.slug}) · issue #${crop.issue} · ${crop.frames} ระยะ · ช่อง ${crop.cell}\n`);
console.log(`━━ รูปที่ 1: ระยะโต → บันทึกเป็น art/inbox/${crop.slug}.png ━━\n`);
console.log(fill(blocks[0]));
console.log(`\n━━ รูปที่ 2: ไอคอน → บันทึกเป็น art/inbox/${crop.slug}-icons.png ━━\n`);
console.log(fill(blocks[1]));
console.log(`\nตั้งชื่อไฟล์ไม่ตรงก็ได้ — โหลดมาไว้ใน art/inbox/ แล้วรัน: pnpm art ${crop.slug}  (ไอคอน: pnpm art ${crop.slug} --icons)`);

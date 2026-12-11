import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { PNG } from "pngjs";
import jpeg from "jpeg-js";
import type { Rgba } from "./pixelize.js";

export function readImage(path: string): Rgba {
  const buf = readFileSync(path);
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    const png = PNG.sync.read(buf);
    return { w: png.width, h: png.height, data: new Uint8Array(png.data) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    const j = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
    return { w: j.width, h: j.height, data: new Uint8Array(j.data) };
  }
  throw new Error(`${path}: รองรับแค่ PNG/JPG — ถ้าโหลดมาเป็น WEBP ให้แคปหน้าจอหรือแปลงเป็น PNG ก่อน`);
}

export function writePng(path: string, img: Rgba) {
  mkdirSync(dirname(path), { recursive: true });
  const png = new PNG({ width: img.w, height: img.h });
  png.data = Buffer.from(img.data);
  writeFileSync(path, PNG.sync.write(png));
}

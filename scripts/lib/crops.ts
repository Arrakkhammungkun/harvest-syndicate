import { readFileSync } from "node:fs";

export type CropArt = { slug: string; th: string; brief: string; issue: number; frames: number; cell: string };

export const CROPS_FILE = "art/crops.json";
export const BRIEF_FILE = "docs/proposals/issue-49-crop-16-names-and-briefs.md";
export const INBOX = "art/inbox";
export const OUT_DIR = "public/game/sprites/crops";
export const PALETTE_FILE = "art/palette.hex";

export function loadCrops(): CropArt[] {
  return (JSON.parse(readFileSync(CROPS_FILE, "utf8")) as { crops: CropArt[] }).crops;
}

/** หาผักจาก slug หรือชื่อไทย หรือเลข issue */
export function findCrop(key: string): CropArt | undefined {
  const k = key.replace(/^#/, "").trim().toLowerCase();
  return loadCrops().find((c) => c.slug === k || c.th === key.trim() || String(c.issue) === k);
}

export function cropList(): string {
  return loadCrops()
    .map((c) => `  ${c.slug.padEnd(14)} ${c.th} (#${c.issue})`)
    .join("\n");
}

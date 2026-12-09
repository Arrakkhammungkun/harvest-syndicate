#!/usr/bin/env python3
"""Generate the *concept* README cover for Harvest Syndicate as a pixel-art SVG.

This is a placeholder mood image, NOT the art direction (owned by the UX/Art team,
see docs/art-direction/). Style follows the current spec in docs/05: 16x16 tiles,
16x32 characters, top-down 3/4 view, warm palette, coloured (non-black) outlines.

Pure Python; with Pillow installed the SVG wraps a small 4x PNG (recommended),
without it the SVG falls back to one <rect> per pixel run (~1 MB). Usage:
    python3 scripts/make-cover.py            # writes docs/assets/cover-concept.svg
    python3 scripts/make-cover.py out.png    # also writes a PNG preview (needs Pillow)
"""
import math
import random
import sys
from pathlib import Path

W, H, SCALE = 320, 180, 4
rnd = random.Random(42)
px = [[(0, 0, 0)] * W for _ in range(H)]


def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


P = {k: hx(v) for k, v in {
    "g": "#5fa53a", "G": "#4b8c2e", "l": "#7cc24c", "L": "#9bd65e",
    "s": "#8a5a32", "S": "#6b4426", "z": "#a8713f",
    "p": "#d9b47a", "P": "#b8935a", "q": "#e8c98f",
    "w": "#9c6236", "W": "#6e4122", "v": "#c08050",
    "r": "#c8463a", "R": "#8f2f28", "e": "#e06a4e",
    "m": "#f0d9a8", "M": "#cfb283", "n": "#3a2a1e",
    "a": "#3f8fd6", "A": "#2a6aa8", "b": "#7cc3f0",
    "t": "#3d8a3a", "T": "#2e6b2e", "u": "#5bb04a", "k": "#7a4a2a",
    "c": "#8fd16a", "C": "#5aa343",
    "o": "#f0902e", "O": "#c96a1c",
    "x": "#e04a3a", "X": "#a8302a",
    "y": "#ffd23f", "Y": "#e0a82a",
    "h": "#f5d27a", "H": "#c99a3a",
    "f": "#f2c29a", "F": "#d49a72",
    "j": "#3b6fc2", "J": "#2a4f8f",
    "d": "#2b2a3a", "D": "#1a1926", "i": "#4a4660",
    "1": "#ffffff", "0": "#15120f", "9": "#fff5e0",
}.items()}


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[y][x] = P[c] if isinstance(c, str) else c


def rect(x0, y0, w, h, c):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            put(x, y, c)


def sprite(x0, y0, rows, flip=False):
    for dy, row in enumerate(rows):
        if flip:
            row = row[::-1]
        for dx, ch in enumerate(row):
            if ch != ".":
                put(x0 + dx, y0 + dy, ch)


# --- ground -----------------------------------------------------------------
for y in range(H):
    for x in range(W):
        r = rnd.random()
        px[y][x] = P["G"] if r < 0.08 else P["l"] if r < 0.14 else P["g"]
for _ in range(220):  # grass tufts
    x, y = rnd.randrange(W), rnd.randrange(H)
    put(x, y, "L"); put(x + 1, y - 1, "L"); put(x + 2, y, "l")

# path (horizontal + to the house door)
def path(x0, y0, w, h):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            r = rnd.random()
            put(x, y, "P" if r < 0.12 else "q" if r < 0.2 else "p")
    for x in range(x0, x0 + w):
        if rnd.random() < 0.6: put(x, y0, "g")
        if rnd.random() < 0.6: put(x, y0 + h - 1, "g")

path(0, 120, W, 12)
path(38, 90, 12, 31)

# pond (bottom-left)
cx, cy, rx, ry = 52, 156, 36, 16
for y in range(cy - ry - 1, cy + ry + 2):
    for x in range(cx - rx - 1, cx + rx + 2):
        d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
        if d <= 1.0:
            put(x, y, "a" if d < 0.75 else "A")
        elif d <= 1.18:
            put(x, y, "P")
for (x, y) in [(36, 150), (58, 158), (44, 162), (66, 151)]:
    rect(x, y, 5, 1, "b")
# lily pad
sprite(70, 160, [".cc.", "cCCc", ".cc."])

# --- house (top-left) ---------------------------------------------------------
HX, HY = 12, 36
rect(HX + 2, HY + 52, 60, 4, "T")                      # shadow
rect(HX, HY + 24, 64, 30, "m")                         # wall
for x in range(HX, HX + 64, 8):
    rect(x, HY + 24, 1, 30, "M")
rect(HX, HY + 52, 64, 2, "M")
for i in range(26):                                     # roof
    y = HY + i
    inset = max(0, 6 - i // 3)
    col = "e" if i < 4 else "r" if (i // 3) % 2 == 0 else "R"
    rect(HX - 4 + inset, y, 72 - 2 * inset, 1, col)
rect(HX - 4, HY + 24, 72, 2, "R")
rect(HX + 44, HY + 2, 8, 12, "M"); rect(HX + 44, HY + 2, 8, 2, "n")  # chimney
rect(HX + 26, HY + 36, 12, 18, "W"); rect(HX + 27, HY + 37, 10, 17, "w")  # door
put(HX + 35, HY + 45, "y")
for wx in (HX + 6, HX + 46):                            # windows (warm light)
    rect(wx, HY + 32, 12, 10, "W"); rect(wx + 1, HY + 33, 10, 8, "y")
    rect(wx + 6, HY + 33, 1, 8, "W"); rect(wx + 1, HY + 37, 10, 1, "W")
# flower boxes
for wx in (HX + 6, HX + 46):
    rect(wx, HY + 42, 12, 2, "w")
    for k in range(0, 12, 3):
        put(wx + k + 1, HY + 41, "x" if k % 2 else "y")

# --- tilled field + crops -----------------------------------------------------
FX, FY, FW, FH = 96, 40, 208, 72
for y in range(FY, FY + FH):
    for x in range(FX, FX + FW):
        put(x, y, "S" if (y - FY) % 12 in (10, 11) else ("z" if rnd.random() < 0.1 else "s"))

CABBAGE = ["..cCc..", ".cLcCc.", "cCcLcCc", "CcCcCcC", ".CCcCC.", "..CCC.."]
PUMPKIN = ["...uu...", "..uOu...", ".oOoOoO.", "oOyoOoOo", "oOoOoOoO", "oOoOoOoO", ".OOOOOO."]
TOMATO = ["..w...", ".uwu..", "xuwux.", "xXwuxx", ".uwxXu", "xxwu..", "xXw...", "..w..."]
CORN = ["..y..", ".uyu.", "uuyuu", ".uyY.", "uuYuu", ".uuu.", "..u..", "..u..", "..k.."]
rows = [CABBAGE, CORN, PUMPKIN, TOMATO, CABBAGE, PUMPKIN]
for ri in range(6):
    kind = rows[ri]
    h = len(kind)
    y = FY + 9 - h + ri * 12
    for x in range(FX + 4, FX + FW - 8, 13):
        if rnd.random() < 0.9:
            sprite(x, y, kind)

# scarecrow
sprite(116, 50, ["..hhhh..", ".hhhhhh.", "HHHHHHHH", "..fFFf..", "..f00f..", "wwxxxxww", "..xxxx..", "..xjjx..", "...ww...", "...ww...", "...ww..."])

# fence below field
for x in range(FX - 2, FX + FW + 2):
    put(x, FY + FH + 2, "w"); put(x, FY + FH + 5, "w")
for x in range(FX - 2, FX + FW + 2, 8):
    rect(x, FY + FH, 2, 8, "v"); put(x, FY + FH, "W")

# flowers & chickens
for _ in range(40):
    x, y = rnd.randrange(0, 200), rnd.randrange(134, 178)
    if px[y][x] in (P["g"], P["G"], P["l"], P["L"]):
        put(x, y, rnd.choice(["x", "y", "1", "e"]))
CHICK = [".11..", "1111x", "11111", ".111.", ".Y.Y."]
for (cx_, cy_, fl) in [(120, 150, False), (134, 158, True), (196, 146, False)]:
    sprite(cx_, cy_, CHICK, flip=fl)

# --- trees ------------------------------------------------------------------------
TREE = [
    "....tttttt....",
    "..ttuuttuutt..",
    ".tuuttuuttuut.",
    "tuttuuttuuttut",
    "ttuuttTTttuutt",
    "tTttuuttuuttTt",
    ".tTTttTTttTTt.",
    "..TTTTttTTTT..",
    "....TTTTTT....",
    "......kk......",
    "......kk......",
    ".....kkkk.....",
]
for (tx, ty) in [(2, 96), (300, 128), (276, 150), (100, 140), (84, 4), (306, 10)]:
    rect(tx + 3, ty + 11, 9, 2, "T")
    sprite(tx, ty, TREE)

# market crate / shipping bin next to the path
rect(160, 134, 18, 12, "W"); rect(161, 135, 16, 10, "w")
for k in range(0, 16, 4):
    rect(161 + k, 135, 1, 10, "v")
sprite(163, 130, ["oOo.cCc", "OoO.CcC"])

# --- characters (16x32, top-down 3/4) ------------------------------------------------
FARMER = [
    "................",
    ".....hhhhhh.....",
    "....hHhhhhHh....",
    "..hhhhhhhhhhhh..",
    "..HHHHHHHHHHHH..",
    ".....kkkkkk.....",
    "....kffffffk....",
    "....ff0ff0ff....",
    "....ffffffff....",
    ".....fFFFFf.....",
    "......ffff......",
    "....xjjjjjjx....",
    "...fxjjjjjjxf...",
    "...fjjjjjjjjf...",
    "...fjjjyyjjjf...",
    "....jjjjjjjj....",
    "....jjjjjjjj....",
    "....jjjJJjjj....",
    "....jjj..jjj....",
    "....JJJ..JJJ....",
    "....JJJ..JJJ....",
    "....WWW..WWW....",
]
THIEF = [
    "................",
    "......dddd......",
    ".....dddddd.....",
    "....dddiiddd....",
    "....ddDDDDdd....",
    "....dD1DD1Dd....",
    "....ddDDDDdd....",
    ".....dddddd.....",
    "......dddd......",
    "....iddddddi....",
    "...ddddddddddH..",
    "..fdddddddddHHH.",
    "..fdddDDDdddHHHH",
    "...ddddddddd.HHH",
    "....dddddddd....",
    "....ddddDddd....",
    "....ddd..ddd....",
    "....DDD..DDD....",
    "....DDD..DDD....",
    "....DDD..DDD....",
]
WATERCAN = ["..AAA.", ".AaaaA", "AAaaaA", ".AAAA."]
rect(141, 90, 12, 2, "S")
sprite(135, 68, FARMER)
sprite(148, 82, WATERCAN)
for k in range(4):  # water drops
    put(155 + k, 87 + 2 * k, "b")


# lantern post on the night side
rect(286, 92, 2, 28, "W")
rect(283, 88, 8, 6, "n"); rect(284, 89, 6, 4, "y")

# --- night side: diagonal split ----------------------------------------------------
def night_mask(x, y):
    return x > 210 + (y * 0.35)


light_sources = [(287, 91, 46), (HX + 12, HY + 37, 0)]
for y in range(H):
    for x in range(W):
        if not night_mask(x, y):
            continue
        r, g, b = px[y][x]
        r, g, b = r * 0.32 + 14, g * 0.38 + 20, b * 0.55 + 52
        lx, ly, rad = light_sources[0]
        d = math.hypot(x - lx, y - ly)
        if d < rad:
            k = (1 - d / rad) ** 1.6
            r, g, b = r + 210 * k, g + 150 * k, b + 60 * k
        # quantise to a few steps (keeps the pixel-art banding)
        px[y][x] = tuple(min(255, int(v) // 12 * 12) for v in (r, g, b))
# dusk edge
for y in range(H):
    x = int(210 + y * 0.35)
    put(x, y, (255, 200, 120)); put(x + 1, y, (190, 120, 90))
# thief + loot drawn after the night pass so they stay readable in lantern light
NIGHT = {"d": (52, 46, 84), "D": (30, 26, 50), "i": (96, 84, 140), "1": (255, 240, 200),
         "f": (220, 160, 120), "H": (170, 120, 70), "o": (240, 150, 60), "O": (190, 100, 40)}
TX, TY = 262, 66
rect(TX + 5, TY + 20, 12, 2, (24, 22, 40))
for dy, row in enumerate(THIEF):
    for dx, ch in enumerate(row):
        if ch != ".":
            c = NIGHT.get(ch, P.get(ch))
            # rim light from the lantern (right side)
            if dx > 0 and row[dx - 1] != "." and (dx + 1 >= len(row) or row[dx + 1] == ".") and ch in "dD":
                c = (200, 140, 90)
            put(TX + dx, TY + dy, c)
for (x, y) in [(254, 84), (247, 88), (240, 85)]:
    for dy, row in enumerate(["oO", "Oo"]):
        for dx, ch in enumerate(row):
            put(x + dx, y + dy, NIGHT[ch])

# fireflies
for _ in range(16):
    x, y = rnd.randrange(230, W), rnd.randrange(0, H)
    if night_mask(x, y):
        put(x, y, (255, 240, 140))

# --- title sign (pixel font, original) --------------------------------------------------
FONT = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "11110", "10001", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "11110", "10000", "10000", "10000", "11111"],
    "F": ["11111", "10000", "11110", "10000", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "11111", "10001", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "K": ["10001", "10010", "11100", "10010", "10001", "10001", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10001", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "R": ["11110", "10001", "10001", "11110", "10010", "10001", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "00000", "00100"],
    " ": ["00000"] * 7,
}


def text_width(s, sc):
    return len(s) * 6 * sc - sc


def draw_text(s, x0, y0, sc, col, shadow=None):
    for pass_ in ((1, shadow), (0, col)) if shadow else ((0, col),):
        off, c = pass_
        x = x0
        for ch in s:
            g = FONT[ch]
            for gy, row in enumerate(g):
                for gx, bit in enumerate(row):
                    if bit == "1":
                        rect(x + gx * sc + off * sc // 2 + off, y0 + gy * sc + off * sc // 2 + off, sc, sc, c)
            x += 6 * sc


title = "HARVEST SYNDICATE"
tw = text_width(title, 2)
bx, by, bw, bh = (W - tw) // 2 - 10, 6, tw + 20, 26
rect(bx + 2, by + 2, bw, bh, "n")                    # shadow
rect(bx, by, bw, bh, "W"); rect(bx + 1, by + 1, bw - 2, bh - 2, "w")
for yy in range(by + 4, by + bh - 1, 5):
    rect(bx + 2, yy, bw - 4, 1, "v")
for (sx, sy) in [(bx + 3, by + 3), (bx + bw - 5, by + 3), (bx + 3, by + bh - 5), (bx + bw - 5, by + bh - 5)]:
    rect(sx, sy, 2, 2, "H")
draw_text(title, (W - tw) // 2, by + 6, 2, "9", shadow="n")

tag = "FARM BY DAY - SCHEME BY NIGHT"
tw2 = text_width(tag, 1)
rect((W - tw2) // 2 - 6, by + bh + 3, tw2 + 12, 11, "n")
draw_text(tag, (W - tw2) // 2, by + bh + 5, 1, "y")
note = "CONCEPT COVER - NOT FINAL ART"
draw_text(note, W - text_width(note, 1) - 4, H - 10, 1, (150, 160, 190))


# --- export ----------------------------------------------------------------------------
def to_svg():
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*SCALE}" height="{H*SCALE}" '
           f'shape-rendering="crispEdges" role="img" aria-label="Harvest Syndicate concept cover">']
    for y in range(H):
        x = 0
        while x < W:
            c = px[y][x]
            x2 = x + 1
            while x2 < W and px[y][x2] == c:
                x2 += 1
            out.append(f'<rect x="{x}" y="{y}" width="{x2-x}" height="1" fill="#{c[0]:02x}{c[1]:02x}{c[2]:02x}"/>')
            x = x2
    out.append("</svg>")
    return "\n".join(out)


root = Path(__file__).resolve().parent.parent
svg_path = root / "docs" / "assets" / "cover-concept.svg"
svg_path.parent.mkdir(parents=True, exist_ok=True)
try:
    from PIL import Image  # preferred: tiny SVG wrapping a 4x nearest-neighbour PNG (no Git LFS needed)
    import base64, io
    img = Image.new("RGB", (W, H))
    img.putdata([c for row in px for c in row])
    big = img.resize((W * SCALE, H * SCALE), Image.NEAREST)
    buf = io.BytesIO(); big.save(buf, "PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode()
    svg_path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W*SCALE} {H*SCALE}" width="{W*SCALE}" height="{H*SCALE}" '
        f'role="img" aria-label="Harvest Syndicate concept cover">'
        f'<image width="{W*SCALE}" height="{H*SCALE}" href="data:image/png;base64,{b64}"/></svg>\n')
    if len(sys.argv) > 1:
        big.save(sys.argv[1]); print(f"wrote {sys.argv[1]}")
except ImportError:
    svg_path.write_text(to_svg())  # fallback: one <rect> per pixel run (larger file)
print(f"wrote {svg_path} ({svg_path.stat().st_size // 1024} KB)")

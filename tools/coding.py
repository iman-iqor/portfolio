"""Makes the first picture of the site: me, working in the 1337 cluster.

    .venv/bin/python tools/coding.py

The photo gives me. The monitor and the wall lights are drawn again on top, from
their position in the photo, so they stay sharp. The code on the monitor is typed
live by src/engine/pictures.ts.
"""
from pathlib import Path

from PIL import Image, ImageDraw

COLS, SIDE = 208, 640  # SIDE: the positions below were measured on a 640 px wide photo
HERE = Path(__file__).parent
OUT = HERE.parent / "src/engine/coding.ts"

img = Image.open(HERE / "iman-coding.png").convert("RGBA")
ROWS = round(COLS * img.height / img.width)
px = img.resize((COLS, ROWS), Image.LANCZOS).load()
S = COLS / SIDE

shapes = Image.new("L", (COLS * 4, ROWS * 4))
draw = ImageDraw.Draw(shapes)
at = lambda *pts: [(x * S * 4, y * S * 4) for x, y in pts]
draw.polygon(at((0, 27), (164, 24), (150, 498), (0, 484)), fill=40)  # monitor
draw.polygon(at((0, 38), (150, 32), (138, 387), (0, 383)), fill=0)
draw.line(at((151, 30), (139, 390), (0, 386)), fill=150, width=5)
draw.line(at((163, 24), (150, 498)), fill=215, width=6)
draw.line(at((0, 28), (163, 24)), fill=215, width=6)
for strip in (((508, -5), (508, 162), (553, 214), (555, 322)), ((600, -5), (600, 326))):  # wall lights
    draw.line(at(*strip), fill=255, width=21, joint="curve")
drawn = shapes.resize((COLS, ROWS), Image.LANCZOS).load()

light = [[(0.3 * px[x, y][0] + 0.59 * px[x, y][1] + 0.11 * px[x, y][2]) / 255 for x in range(COLS)] for y in range(ROWS)]
me = [[px[x, y][3] > 120 for x in range(COLS)] for y in range(ROWS)]
lines, count = [], 0
for y in range(ROWS):
    line = ""
    for x in range(COLS):
        lamp = False
        if me[y][x]:
            near = [light[v][u] for v in range(max(0, y - 5), min(ROWS, y + 6)) for u in range(max(0, x - 5), min(COLS, x + 6)) if me[v][u]]
            v = light[y][x] ** 1.05 * 0.84 + (light[y][x] - sum(near) / len(near)) * 1.9
            edge = any(not me[v][u] for v in range(max(0, y - 1), min(ROWS, y + 2)) for u in range(max(0, x - 1), min(COLS, x + 2)))
            if y > 505 * S and x < 395 * S:  # the hands: a little brighter, so the typing is easy to see
                v = v * 1.25 + 0.06
            v = max(0.05, v, 0.3 if edge else 0)  # a thin rim keeps dark hair apart from the black
        else:
            v = drawn[x, y] / 255
            lamp = x > 480 * S and v > 0.3
        v = min(1.0, v) * min(1.0, (ROWS - y) / 7)
        level = round(v * 15)
        line += "." if level < 1 else chr((65 if lamp else 97) + level)
        count += level > 0
    lines.append(line)

body = ",\n".join(f'  "{line}"' for line in lines)
OUT.write_text(
    "// Iman at work in the 1337 cluster, stored as text. Made by tools/coding.py.\n"
    '// "." is empty, a-p is how bright the dot is, capital letters are the wall lights.\n'
    f"export const CODING: string[] = [\n{body},\n];\n"
)
print(count, "dots,", COLS, "x", ROWS)

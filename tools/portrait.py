"""Turns a cut-out photo (transparent background) into src/engine/portrait.ts.

    .venv/bin/python tools/portrait.py tools/iman-cutout.png

To change the portrait, give it another cut-out photo.
"""
import sys
from pathlib import Path

from PIL import Image

COLS = 176
OUT = Path(__file__).parent.parent / "src/engine/portrait.ts"


def main(photo: str) -> None:
    img = Image.open(photo).convert("RGBA")
    rows = round(COLS * img.height / img.width)
    px = img.resize((COLS, rows), Image.LANCZOS).load()
    inside = [[px[x, y][3] > 110 for x in range(COLS)] for y in range(rows)]
    light = [[(0.3 * px[x, y][0] + 0.59 * px[x, y][1] + 0.11 * px[x, y][2]) / 255 for x in range(COLS)] for y in range(rows)]

    lines, count = [], 0
    for y in range(rows):
        line = ""
        for x in range(COLS):
            if not inside[y][x]:
                line += "."
                continue
            # Compare with the neighbours, so glasses, eyes and mouth stay clear
            near = [light[v][u] for v in range(max(0, y - 5), min(rows, y + 6)) for u in range(max(0, x - 5), min(COLS, x + 6)) if inside[v][u]]
            v = light[y][x] ** 0.92 * 0.88 + (light[y][x] - sum(near) / len(near)) * 1.9
            v = max(0.05, min(1.0, v)) * min(1.0, (rows - y) / 34)  # fade out at the bottom
            level = round(v * 15)
            if level < 1:
                line += "."
                continue
            line += chr(97 + level)
            count += 1
        lines.append(line)

    body = ",\n".join(f'  "{line}"' for line in lines)
    OUT.write_text(
        "// Iman's portrait, stored as text. One letter = one dot. Made by tools/portrait.py.\n"
        '// "." is empty, a-p is how bright the dot is.\n'
        f"export const PORTRAIT: string[] = [\n{body},\n];\n"
    )
    print(f"{count} dots written to {OUT.name}")


if __name__ == "__main__":
    main(sys.argv[1])

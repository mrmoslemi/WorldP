from PIL import Image, ImageDraw, ImageFont
import json
from pathlib import Path

P = Path(__file__).resolve().parents[1]
im = Image.new("RGB", (2880, 1440), "#146669")
g = ImageDraw.Draw(im)
for f in json.loads((P / "source/land.geojson").read_text())["features"]:
    for i, r in enumerate(f["geometry"]["coordinates"]):
        p = [((180 + x) * 8, (90 - y) * 8) for x, y in r]
        g.polygon(p, fill="#dabc80" if i == 0 else "#146669", outline="#583e20", width=2)
for i in range(-180, 181):
    col = "#fff1a7" if i % 15 == 0 else "#fff0c078" if i % 5 == 0 else "#fff0c02a"
    a = ImageDraw.Draw(im, "RGBA")
    a.line(((180 + i) * 8, 0, (180 + i) * 8, 1440), fill=col, width=1 if i % 15 else 2)
    if -90 < i < 90:
        a.line((0, (90 - i) * 8, 2880, (90 - i) * 8), fill=col, width=1 if i % 15 else 2)
try:
    font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Georgia Bold.ttf", 17)
except:
    font = ImageFont.load_default(size=17)
# Engraving runs west to east in reverse. Keep the letters upright.
im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
g = ImageDraw.Draw(im)
for lon in range(-165, 181, 15):
    for lat in [0, 25, 40, 60]:
        g.text(
            ((180 - lon) * 8, (90 - lat) * 8),
            str(lon),
            fill="#42250f",
            font=font,
            anchor="mm",
            stroke_width=2,
            stroke_fill="#ffe8b5",
        )
for lat in range(-60, 61, 5):
    for lon in range(-170, 181, 30):
        g.text(
            ((180 - lon) * 8, (90 - lat) * 8),
            str(lat),
            fill="#42250f",
            font=font,
            anchor="mm",
            stroke_width=2,
            stroke_fill="#ffe8b5",
        )
x, y = 126 * 8, 58 * 8
g.ellipse((x - 5, y - 5, x + 5, y + 5), fill="#9d2316", outline="#fff29f", width=2)
g.text((x + 8, y - 8), "VARA", fill="#421d14", font=font, stroke_width=2, stroke_fill="#ffe8b5")
im.transpose(Image.Transpose.FLIP_LEFT_RIGHT).save(P / "earth.png")

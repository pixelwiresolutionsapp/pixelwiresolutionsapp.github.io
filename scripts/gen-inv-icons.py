#!/usr/bin/env python3
"""Generate PWA icons for the inventory app (emerald box + PW mark)."""
from PIL import Image, ImageDraw

FG = (16, 185, 129)      # emerald-500
BG = (2, 6, 23)          # slate-950
OUT = "/home/z/my-project/inventory-app/public/icons"


def make(size: int, path: str, maskable: bool = False):
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    # Safe zone for maskable icons: content within the inner 80%
    pad = int(size * 0.16) if maskable else int(size * 0.22)
    box = (pad, pad, size - pad, size - pad)

    # Rounded square outline (a "box")
    radius = int((box[2] - box[0]) * 0.22)
    d.rounded_rectangle(box, radius=radius, outline=FG, width=max(3, size // 26))

    # Package fold line
    mid = (box[0] + box[2]) // 2
    top = box[1] + int((box[3] - box[1]) * 0.18)
    d.line([(box[0], top), (mid, (top + box[1]) // 2 + int(size * 0.02)), (box[2], top)],
           fill=FG, width=max(2, size // 40))

    # Text mark
    try:
        from PIL import ImageFont
        font = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size * (0.30 if maskable else 0.26))
        )
    except Exception:
        font = None
    text = "PW"
    if font:
        bbox = d.textbbox((0, 0), text, font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        d.text((mid - tw / 2, mid - th / 2 - int(size * 0.02) + (size * 0.02)), text, font=font, fill=FG)
    else:
        d.text((mid, mid), text, anchor="mm", fill=FG)

    img.save(path, "PNG")
    print("wrote", path)


import os
os.makedirs(OUT, exist_ok=True)
make(192, f"{OUT}/icon-192.png")
make(512, f"{OUT}/icon-512.png")
make(512, f"{OUT}/maskable-512.png", maskable=True)

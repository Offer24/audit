#!/usr/bin/env python3
"""normalize.py - يوحّد صور المنتجات على كانفس واحد عشان الكروت تبان متساوية.

بياخد صورة أو فولدر، ويرسمها في النص على كانفس 1200x600 (نسبة 2:1) بلون كريمي،
والمحتوى بياخد 76% من المساحة، فمهما كان مقاس الصورة الأصلي الكارت بيبان زي التاني.

الاستخدام:
  python3 normalize.py img/                     # كل الصور في الفولدر
  python3 normalize.py img/xxx.webp             # صورة واحدة
"""
import os
import sys
from PIL import Image

W, H = 1200, 600
BG = (242, 236, 230)  # نفس لون إطار الصورة في الصفحة
FILL = 0.76


def normalize(path):
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        canvas = Image.new("RGB", (W, H), BG)
        canvas.paste(im, (0, 0), im)
        im = canvas
    else:
        im = im.convert("RGB")
    box_w, box_h = int(W * FILL), int(H * FILL)
    scale = min(box_w / im.width, box_h / im.height)
    new = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), BG)
    canvas.paste(new, ((W - new.width) // 2, (H - new.height) // 2))
    out = os.path.splitext(path)[0] + ".jpg"
    canvas.save(out, "JPEG", quality=84, optimize=True, progressive=True)
    if out != path and os.path.exists(path):
        os.remove(path)
    return out


def main():
    targets = []
    for arg in sys.argv[1:]:
        if os.path.isdir(arg):
            for f in sorted(os.listdir(arg)):
                if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                    targets.append(os.path.join(arg, f))
        elif os.path.isfile(arg):
            targets.append(arg)
    if not targets:
        print("usage: python3 normalize.py <file-or-dir> [...]")
        return 1
    for t in targets:
        print("normalized", normalize(t))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

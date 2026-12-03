#!/usr/bin/env python3
"""
postprocess-icons.py — 把 GPT-Image 生成的「白底线稿图标」转成可用图标

做三件事：
  1. 白底 → 透明（alpha 由灰度反推，保留抗锯齿边缘）
  2. 统一着色为品牌绿 #68A83C（单色线稿，避免生成模型的色偏）
  3. 裁掉多余留白 → 等比缩放到 128×128（页面按 20/28px 显示，2x 以上余量）

用法：python3 postprocess-icons.py [目录]
"""
import sys, os
from PIL import Image

GREEN = (104, 168, 60)          # #68A83C
TARGET = 128
PAD_RATIO = 0.06

def convert(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()

    out = Image.new("RGBA", (w, h), (GREEN[0], GREEN[1], GREEN[2], 0))
    op = out.load()

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            # 灰度越低（越黑）→ alpha 越高；纯白 → 0
            gray = int(0.299 * r + 0.587 * g + 0.114 * b)
            a = 255 - gray
            if a < 8:
                a = 0
            elif a > 235:
                a = 255
            op[x, y] = (GREEN[0], GREEN[1], GREEN[2], a)

    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)

    side = max(out.size)
    pad = int(side * PAD_RATIO)
    canvas = Image.new("RGBA", (side + 2 * pad, side + 2 * pad), (0, 0, 0, 0))
    canvas.paste(out, ((canvas.size[0] - out.size[0]) // 2,
                       (canvas.size[1] - out.size[1]) // 2))

    canvas = canvas.resize((TARGET, TARGET), Image.LANCZOS)
    canvas.save(path, "PNG", optimize=True)
    a = canvas.split()[-1]
    cov = sum(1 for v in a.getdata() if v > 16) / float(TARGET * TARGET)
    return cov

def main():
    d = sys.argv[1] if len(sys.argv) > 1 else "assets/img"
    files = sorted(f for f in os.listdir(d) if f.startswith("icon-") and f.endswith(".png"))
    if not files:
        print("没有找到 icon-*.png")
        return 1
    for f in files:
        p = os.path.join(d, f)
        cov = convert(p)
        print("OK  %-22s %5.1f KB  ink %.0f%%" % (f, os.path.getsize(p) / 1024.0, cov * 100))
    return 0

if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""全站配图批量生成（2026-12-02 版）
按 prompts/<name>.txt 逐张调用图像 API，落 PNG + WebP。

用法:
  python3 gen_images.py --group products
  python3 gen_images.py --group tour
  python3 gen_images.py --group extras
  python3 gen_images.py --only product-protein-tins
  python3 gen_images.py --group all --force
"""
import argparse
import io
import json
import sys
import time
from pathlib import Path

import requests
from PIL import Image

API = "https://zx1.deepwl.net/v1/images/generations"
MODEL = "gpt-image-2.6-sunburst-c"
SECRETS = Path("/home/ken/.openclaw/skills/mll-secrets.json")

BASE = Path(__file__).resolve().parent
DIR = BASE / "assets" / "img"
PDIR = BASE / "prompts"

GROUPS = {
    "hero": [
        ("hero-main", "1536x1229"),
    ],
    "products": [
        ("product-protein-tubs", "1600x800"),
        ("product-protein-tins", "1024x683"),
        ("product-lowgi-jars", "1024x683"),
        ("samples-protein-pouches", "1024x683"),
        ("product-soymilk-pouches", "1024x683"),
        ("product-sachet-strips", "1024x683"),
    ],
    "closeups": [
        ("closeup-tub-seal", "1024x1024"),
        ("closeup-tin-seam", "1024x1024"),
        ("closeup-stick-seal", "1024x1024"),
        ("closeup-pouch-gusset", "1024x1024"),
        ("closeup-inner-sachet", "1024x1024"),
        ("closeup-bulk-stitch", "1024x1024"),
    ],
    "tour": [
        ("workshop-tin-line", "1024x480"),
        ("cert-qc-bench", "1024x480"),
        ("cert-container-loading", "1024x480"),
        ("workshop-pouch-machine", "1024x480"),
        ("workshop-scoop-line", "1024x480"),
        ("lab-instruments", "1024x480"),
        ("lab-rd-team", "1024x480"),
        ("warehouse-raw-materials", "1024x480"),
        ("lab-retention-room", "1024x480"),
        ("warehouse-packaging-rolls", "1024x480"),
    ],
    "extras": [
        ("packaging-materials-sample", "1024x683"),
        ("flavour-sample-cups", "1024x683"),
        ("office-sample-room", "1170x800"),
    ],
}
GROUPS["all"] = GROUPS["hero"] + GROUPS["products"] + GROUPS["closeups"] + GROUPS["tour"] + GROUPS["extras"]


def key() -> str:
    return json.loads(SECRETS.read_text())["deepwl"]


def gen_one(name: str, size: str, force: bool) -> bool:
    pf = PDIR / f"{name}.txt"
    png = DIR / f"{name}-v2.png"
    webp = DIR / f"{name}-v2.webp"
    if not pf.exists():
        print(f"MISS  {name}: {pf.name}")
        return False
    if png.exists() and webp.exists() and not force:
        print(f"SKIP  {name}")
        return True

    prompt = pf.read_text().strip()
    t0 = time.time()
    print(f"GEN   {name} [{size}] {len(prompt)} chars", flush=True)
    r = requests.post(
        API,
        headers={"Authorization": f"Bearer {key()}", "Content-Type": "application/json"},
        json={"model": MODEL, "prompt": prompt, "n": 1, "size": size},
        timeout=180,
    )
    if r.status_code != 200:
        print(f"FAIL  {name} HTTP {r.status_code} {r.text[:200]}")
        return False
    d = r.json()["data"][0]
    url = d.get("url")
    if url:
        img = requests.get(url, timeout=180).content
    else:
        import base64
        img = base64.b64decode(d["b64_json"])

    png.write_bytes(img)
    im = Image.open(io.BytesIO(img)).convert("RGB")
    im.save(webp, "WEBP", quality=86, method=6)
    print(f"OK    {name} {im.size[0]}x{im.size[1]} {time.time()-t0:.0f}s", flush=True)
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--group", default="all")
    ap.add_argument("--only", default=None)
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()

    jobs = GROUPS.get(a.group, [])
    if a.only:
        jobs = [j for j in GROUPS["all"] if j[0] == a.only]
    if not jobs:
        print(f"无任务: group={a.group} only={a.only}")
        return 1

    ok = fail = 0
    for name, size in jobs:
        if gen_one(name, size, a.force):
            ok += 1
        else:
            fail += 1
    print(f"=== 完成 group={a.group} ok={ok} fail={fail} ===")
    return 0 if fail == 0 else 2


if __name__ == "__main__":
    sys.exit(main())

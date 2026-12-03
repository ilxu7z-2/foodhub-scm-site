#!/usr/bin/env python3
"""
build_lang_dirs.py — 从 index.html 生成 /ms/ /th/ /vi/ 三份独立静态页

做法：
  - 读根 index.html
  - 改 <html lang>、title、description
  - 把 assets/ 相对路径改成 ../assets/
  - 内部锚点链接不变（#products 等在同一页内）
  - 语言切换器链接保持绝对路径（/、/ms/ 等）
"""
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
SRC = BASE / "index.html"
LANGS = ["ms", "th", "vi"]

# 各语言 meta
META = {
    "en": ("FoodHub SCM — Protein Powder & Instant Drink OEM/ODM Manufacturer, Guangzhou", ""),
    "ms": None,   # 从字典取
    "th": None,
    "vi": None,
}

def load_meta(lang):
    d = json.loads((BASE / "assets/js/i18n" / f"{lang}.json").read_text(encoding="utf-8"))
    return d.get("meta.title", ""), d.get("meta.description", "")

def build(lang: str, src_html: str) -> str:
    s = src_html

    # 1) html lang
    s = re.sub(r'<html[^>]*lang="[^"]*"', f'<html lang="{lang}"', s, count=1)
    if f'lang="{lang}"' not in s.split(">")[0]:
        s = re.sub(r'<html', f'<html lang="{lang}"', s, count=1)

    # 2) title / description
    t, desc = load_meta(lang)
    if t:
        s = re.sub(r"<title>.*?</title>", f"<title>{t}</title>", s, count=1, flags=re.S)
    if desc:
        s = re.sub(r'<meta name="description" content="[^"]*"',
                   f'<meta name="description" content="{desc}"', s, count=1)

    # 3) 资源路径：子目录下 assets/ 需加 ../
    s = s.replace('href="assets/', 'href="../assets/')
    s = s.replace('src="assets/', 'src="../assets/')

    # 4) canonical / og:url 指向本语言
    suffix = "" if lang == "en" else f"{lang}/"
    s = s.replace('href="https://foodhubscm.cn/"',
                  f'href="https://foodhubscm.cn/{suffix}"')

    # 5) 页脚 home 链接指向本语言根
    return s

def main():
    src = SRC.read_text(encoding="utf-8")
    for lang in LANGS:
        d = BASE / lang
        d.mkdir(exist_ok=True)
        out = build(lang, src)
        (d / "index.html").write_text(out, encoding="utf-8")
        print(f"  -> {lang}/index.html  {len(out)} bytes")

if __name__ == "__main__":
    main()

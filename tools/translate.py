#!/usr/bin/env python3
"""
translate.py — 用 DeepSeek 翻译 i18n 字典

用法:
  python3 tools/translate.py --lang ms
  python3 tools/translate.py --lang th --lang vi
  python3 tools/translate.py --lang ms --dry   # 只打印不调用

设计:
  - 加载 tools/TRANSLATION_PROMPT.md 作为 system prompt（含业务背景、角色、术语表）
  - 把 en.json 全文作为 user message
  - 校验返回 key 集合与源一致，插值占位符完整
  - 落盘 assets/js/i18n/<lang>.json
"""
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

import requests

BASE = Path(__file__).resolve().parent.parent
I18N = BASE / "assets" / "js" / "i18n"
PROMPT_FILE = BASE / "tools" / "TRANSLATION_PROMPT.md"

API = "https://api.deepseek.com/v1/chat/completions"
MODEL = "deepseek-chat"
SECRETS = Path("/home/ken/.openclaw/skills/mll-secrets.json")

LANGS = {
    "ms": ("Bahasa Melayu", "Malaysia · 马来西亚"),
    "th": ("ภาษาไทย (Thai)", "Thailand · 泰国"),
    "vi": ("Tiếng Việt (Vietnamese)", "Vietnam · 越南"),
}


def api_key() -> str:
    d = json.loads(SECRETS.read_text())
    if d.get("deepseek"):
        return d["deepseek"]
    raise SystemExit("未找到 deepseek 密钥")


def build_prompt(lang_code: str) -> str:
    lang_name, market = LANGS[lang_code]
    tpl = PROMPT_FILE.read_text(encoding="utf-8")
    src = json.loads((I18N / "en.json").read_text(encoding="utf-8"))
    src.pop("_meta", None)
    body = json.dumps(src, ensure_ascii=False, indent=2)
    return (tpl.replace("{{TARGET_LANG}}", lang_name)
               .replace("{{TARGET_MARKET}}", market)
               .replace("{{SOURCE_JSON}}", body))


def call(prompt: str, retries: int = 3) -> str:
    for attempt in range(1, retries + 1):
        try:
            r = requests.post(
                API,
                headers={"Authorization": f"Bearer {api_key()}", "Content-Type": "application/json"},
                json={
                    "model": MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.2,
                    "max_tokens": 16000,
                },
                timeout=300,
            )
            if r.status_code != 200:
                print(f"  HTTP {r.status_code}: {r.text[:300]}", file=sys.stderr)
                time.sleep(5)
                continue
            return r.json()["choices"][0]["message"]["content"]
        except Exception as e:
            print(f"  attempt {attempt} failed: {e}", file=sys.stderr)
            time.sleep(5)
    raise SystemExit("调用失败")


def extract_json(text: str) -> dict:
    text = text.strip()
    # 去掉 ```json 围栏
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    if m:
        text = m.group(1).strip()
    # 找到第一个 { 到最后一个 }
    i, j = text.find("{"), text.rfind("}")
    if i < 0 or j < 0:
        raise ValueError("返回里没有 JSON 对象")
    return json.loads(text[i:j + 1])


def verify(src: dict, out: dict, lang: str) -> list:
    problems = []
    missing = set(src) - set(out)
    extra = set(out) - set(src)
    if missing:
        problems.append(f"缺 {len(missing)} 个 key: {sorted(missing)[:5]}")
    if extra:
        problems.append(f"多 {len(extra)} 个 key: {sorted(extra)[:5]}")
    # 占位符校验
    for k, v in src.items():
        if k not in out:
            continue
        want = set(re.findall(r"\{(\w+)\}", str(v)))
        got = set(re.findall(r"\{(\w+)\}", str(out[k])))
        if want != got:
            problems.append(f"{k}: 占位符不一致 {want} vs {got}")
    # 不应翻译的项抽样校验
    for k in ("prod.whey_tub.specs",):
        if k in src and k in out and src[k] != out[k]:
            problems.append(f"{k} 被改动了（规格不应翻译）: {out[k]}")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", action="append", required=True, choices=list(LANGS))
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()

    src = json.loads((I18N / "en.json").read_text(encoding="utf-8"))
    src_keys = {k: v for k, v in src.items() if not k.startswith("_meta")}

    for lang in a.lang:
        print(f"=== {lang} ({LANGS[lang][0]}) ===")
        prompt = build_prompt(lang)
        print(f"  prompt {len(prompt)} chars, {len(src_keys)} keys")
        if a.dry:
            print(prompt[:600])
            continue

        raw = call(prompt)
        out = extract_json(raw)
        problems = verify(src_keys, out, lang)
        if problems:
            print("  ⚠ 校验问题:")
            for p in problems:
                print("    -", p)
        out["_meta"] = {"lang": lang, "translatedFrom": "en", "reviewed": False}
        dest = I18N / f"{lang}.json"
        dest.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"  -> {dest.name}  {len(out)} keys{'  (有校验问题)' if problems else ''}")


if __name__ == "__main__":
    main()

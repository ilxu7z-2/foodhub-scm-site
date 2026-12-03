#!/usr/bin/env bash
# ==============================================================================
# 全站配图批量优化 v1（2026-12-02）
# 依据：05_独立站/2026-12-02_全站配图优化执行计划.md
#
# 规则（本批固化的六条）：
#   1. 出图比例 = 容器实测宽高比（不靠感觉）
#   2. 写死真实尺寸与已知参照物（毫米/厘米级），不写"并排""整齐"
#   3. 品类必须锁死并显式禁止相邻品类（如奶粉→禁婴儿配方）
#   4. 标签靠"正面描述版式"实现不可读，不靠 no readable text
#   5. 认证/产地/有机等声称一律不进画面
#   6. 出图后必须实机渲染验证再替换
#
# 用法：
#   ./generate-images-v2.sh hero          # 只跑首屏
#   ./generate-images-v2.sh products      # 产品区 6 主图 + 6 特写
#   ./generate-images-v2.sh tour          # 相册 11 张
#   ./generate-images-v2.sh extras        # 能力卡 2 + 关于我们 1
#   ./generate-images-v2.sh all
#   FORCE=1 ./generate-images-v2.sh <group>   # 覆盖已有（默认新文件名 -v2 不覆盖）
# ==============================================================================
set -uo pipefail
trap 'echo "ERR at line $LINENO"' ERR

API_BASE="https://zx1.deepwl.net/v1/images/generations"
MODEL="gpt-image-2.6-sunburst-c"
SECRETS="/home/ken/.openclaw/skills/mll-secrets.json"
DIR="$(cd "$(dirname "$0")" && pwd)/assets/img"
PDIR="$(cd "$(dirname "$0")" && pwd)/prompts"
LOG="$PDIR/prompts.log"
FORCE="${FORCE:-0}"
GROUP="${1:-all}"

KEY="$(python3 -c "import json;print(json.load(open('$SECRETS'))['deepwl'])")"
[ -z "$KEY" ] && { echo "ERROR: 未读到 deepwl key"; exit 1; }
mkdir -p "$DIR"

gen() {
  local name="$1" size="$2"
  local prompt_file="$PDIR/$3.txt"
  local out="$DIR/$1.png"

  if [ ! -f "$prompt_file" ]; then echo "MISS  $name  (无提示词文件 $3.txt)"; return 1; fi
  if [ -f "$out" ] && [ "$FORCE" != "1" ]; then echo "SKIP  $name.png"; return 0; fi

  local prompt
  prompt="$(cat "$prompt_file")"
  echo "GEN   $name.png [$size] ${#prompt} chars"

  local payload resp http body url
  payload="$(python3 -c '
import json,sys
print(json.dumps({"model":sys.argv[1],"prompt":sys.argv[2],"n":1,"size":sys.argv[3]},ensure_ascii=False))' "$MODEL" "$prompt" "$size")"

  resp="$(curl -s --max-time 300 -X POST "$API_BASE" \
    -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
    -d "$payload" -w "\n__HTTP__%{http_code}")"
  http="${resp##*__HTTP__}"
  body="${resp%$'\n'__HTTP__*}"

  if [ "$http" != "200" ]; then
    echo "FAIL  $name (HTTP $http)"; echo "$body" | head -c 300; echo
    printf '%s\tFAIL\t%s\t%s\n' "$(date +%F' '%T)" "$name" "$size" >> "$LOG"
    return 1
  fi

  url="$(printf '%s' "$body" | python3 -c 'import json,sys;d=json.load(sys.stdin)["data"][0];print(d.get("url") or "")')"
  b64="$(printf '%s' "$body" | python3 -c 'import json,sys;d=json.load(sys.stdin)["data"][0];print(d.get("b64_json") or "")')"
  if [ -n "$url" ]; then
    curl -s --max-time 180 -o "$out" "$url"
  elif [ -n "$b64" ]; then
    printf '%s' "$b64" | base64 -d > "$out"
  else
    echo "FAIL  $name (响应里无 url / b64_json)"; return 1
  fi

  if [ -s "$out" ]; then
    python3 -c "
from PIL import Image
im=Image.open('$out').convert('RGB')
im.save('$DIR/$name.webp','WEBP',quality=86,method=6)
print('  ->', im.size, round(im.width/im.height,3))"
    echo "OK    $name.png ($(du -h "$out" | cut -f1))"
    printf '%s\tOK\t%s\t%s\n' "$(date +%F' '%T)" "$name" "$size" >> "$LOG"
  else
    echo "FAIL  $name (下载为空)"
    printf '%s\tFAIL\t%s\t%s\n' "$(date +%F' '%T)" "$name" "$size" >> "$LOG"
    return 1
  fi
}

# name|size|prompt基名
HERO=(
  "hero-main-v2|1536x1229|hero-main"
)
PRODUCTS=(
  "product-protein-tubs-v2|1600x800|product-protein-tubs"
  "product-protein-tins-v2|1024x683|product-protein-tins"
  "product-lowgi-jars-v2|1024x683|product-lowgi-jars"
  "samples-protein-pouches-v2|1024x683|samples-protein-pouches"
  "product-soymilk-pouches-v2|1024x683|product-soymilk-pouches"
  "product-sachet-strips-v2|1024x683|product-sachet-strips"
)
CLOSEUPS=(
  "closeup-tub-seal-v2|1024x1024|closeup-tub-seal"
  "closeup-tin-seam-v2|1024x1024|closeup-tin-seam"
  "closeup-stick-seal-v2|1024x1024|closeup-stick-seal"
  "closeup-pouch-gusset-v2|1024x1024|closeup-pouch-gusset"
  "closeup-inner-sachet-v2|1024x1024|closeup-inner-sachet"
  "closeup-bulk-stitch-v2|1024x1024|closeup-bulk-stitch"
)
TOUR=(
  "workshop-tin-line-v2|1024x480|workshop-tin-line"
  "cert-qc-bench-v2|1024x480|cert-qc-bench"
  "cert-container-loading-v2|1024x480|cert-container-loading"
  "workshop-pouch-machine-v2|1024x480|workshop-pouch-machine"
  "workshop-scoop-line-v2|1024x480|workshop-scoop-line"
  "lab-instruments-v2|1024x480|lab-instruments"
  "lab-rd-team-v2|1024x480|lab-rd-team"
  "warehouse-raw-materials-v2|1024x480|warehouse-raw-materials"
  "lab-retention-room-v2|1024x480|lab-retention-room"
  "warehouse-packaging-rolls-v2|1024x480|warehouse-packaging-rolls"
)
EXTRAS=(
  "packaging-materials-sample-v2|1024x683|packaging-materials-sample"
  "flavour-sample-cups-v2|1024x683|flavour-sample-cups"
  "office-sample-room-v2|1170x800|office-sample-room"
)

run_group() {
  local g="$1"; shift
  echo "=== $g ==="
  local item name size pf
  for item in "$@"; do
    IFS='|' read -r name size pf <<< "$item"
    gen "$name" "$size" "$pf" || true
  done
}

case "$GROUP" in
  hero)     run_group HERO "${HERO[@]}" ;;
  products) run_group PRODUCTS "${PRODUCTS[@]}"; run_group CLOSEUPS "${CLOSEUPS[@]}" ;;
  tour)     run_group TOUR "${TOUR[@]}" ;;
  extras)   run_group EXTRAS "${EXTRAS[@]}" ;;
  all)      run_group HERO "${HERO[@]}"; run_group PRODUCTS "${PRODUCTS[@]}"; run_group CLOSEUPS "${CLOSEUPS[@]}"; run_group TOUR "${TOUR[@]}"; run_group EXTRAS "${EXTRAS[@]}" ;;
  *) echo "未知分组: $GROUP"; exit 1 ;;
esac

echo "=== 完成 $GROUP ==="

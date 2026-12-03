#!/usr/bin/env bash
# ==============================================================================
# generate-images.sh v2 — 站点配图批量生成（多元探索 / gpt-image-2.6-sunburst-c）
#
# v2 改动（2026-11-27）：
#   1. 提示词按「板块要表达什么」逐张重写，不再是通用静物摆拍
#   2. 照片风格改为纪实摄影（Documentary），带真实工厂痕迹，禁用"渲染感"
#   3. 质量体系与出口合规单独一组 6 张：真实相机视角下的证书墙、审核、质检、
#      封样、出口单证、装柜
#   4. 新增 7 个图标（替换页面上的 emoji：🛡️🔬⚙️📍💬✉ 与 WhatsApp 按钮）
#
# 用法：
#   ./generate-images.sh                # 全部（照片 + 图标）
#   ./generate-images.sh photo          # 只跑 18 张场景/产品照
#   ./generate-images.sh cert           # 只跑 6 张合规照
#   ./generate-images.sh icons          # 只跑 7 个图标
#   ./generate-images.sh hero|product|factory|tour|extra   # 细分组
#   ./generate-images.sh layout   # 2026-11-30 新增：首屏主视觉 + 6 张包装结构特写
#   FORCE=1 ./generate-images.sh cert   # 覆盖已存在
#
# 铁律：所有图里不出现任何可读文字（中英文）、商标、水印、二维码。
#       真实工厂场景允许出现人（背面/侧身/仅手部），但不出现正脸。
# ==============================================================================
set -uo pipefail

API_BASE="https://zx1.deepwl.net/v1/images/generations"
MODEL="gpt-image-2.6-sunburst-c"
SECRETS="/home/ken/.openclaw/skills/mll-secrets.json"
DIR="$(cd "$(dirname "$0")" && pwd)/assets/img"
LOG="$DIR/prompts.log"
FORCE="${FORCE:-0}"
GROUP="${1:-all}"

KEY="$(python3 -c "import json;print(json.load(open('$SECRETS'))['deepwl'])")"
[ -z "$KEY" ] && { echo "ERROR: 未读到 deepwl key"; exit 1; }
mkdir -p "$DIR"

gen() {
  local name="$1" size="$2" prompt="$3"
  local out="$DIR/$name.png"

  if [ -f "$out" ] && [ "$FORCE" != "1" ]; then
    echo "SKIP  $name.png"
    return 0
  fi

  echo "GEN   $name.png [$size]"
  local payload http body url
  payload="$(python3 -c '
import json,sys
print(json.dumps({"model":sys.argv[1],"prompt":sys.argv[2],"n":1,"size":sys.argv[3]},ensure_ascii=False))' "$MODEL" "$prompt" "$size")"

  local resp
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

  url="$(printf '%s' "$body" | python3 -c 'import json,sys;print(json.load(sys.stdin)["data"][0]["url"])')"
  curl -s --max-time 180 -o "$out" "$url"

  if [ -s "$out" ]; then
    echo "OK    $name.png ($(du -h "$out" | cut -f1))"
    printf '%s\tOK\t%s\t%s\t%s\n' "$(date +%F' '%T)" "$name" "$size" "$prompt" >> "$LOG"
  else
    echo "FAIL  $name (下载为空)"
    printf '%s\tFAIL\t%s\t%s\t%s\n' "$(date +%F' '%T)" "$name" "$size" "download empty" >> "$LOG"
    return 1
  fi
}

# ------------------------------------------------------------------------------
# 风格约束
# ------------------------------------------------------------------------------
# DOC：真实工厂纪实摄影。带真实使用痕迹，避免"样机渲染感"。
#      —— 这是本轮最关键的一条：真实感来自瑕疵，不来自完美。
DOC="documentary industrial photography, shot on a full-frame DSLR with a 24-70mm f/2.8 lens at 35mm, available light plus ceiling LED panels, natural colour, slight sensor grain, realistic Chinese food factory near Guangzhou. Real operational detail present: scuff marks on floor, cable trays and conduit, floor marking tape, wipe marks on stainless steel, stacked pallets slightly out of alignment. Any signage is angled, out of focus or beyond the frame so no text is readable. No logos, no watermarks, no readable letters or digits anywhere, photorealistic, not a 3D render, not an illustration"

# PRD：产品/样品的影棚级真实拍摄（样品间实景，不是纯白背景渲染）
PRD="commercial product photography taken in a real sample room, on a stainless steel bench beside a window, soft daylight from the left with subtle reflections on metal, visible fine powder dust and a few spilled granules, shallow depth of field, photorealistic, no text, no lettering, no logos, no brand names, no watermarks, no human faces"

# CMP：合规/文档实景（办公室与厂区真实光线，纸张有厚度与阴影）
CMP="documentary photography inside a real Chinese food factory and its export office, available daylight from windows mixed with fluorescent ceiling light, paper has visible thickness and slight curl, metal has fingerprints and micro-scratches, desk surfaces show real wear, photorealistic, not a render, no readable text or digits, no logos, no watermarks, no human faces"

# ICO：图标。单色线条，纯白底（页面用 mix-blend-mode:multiply 消白）
ICO="flat vector line icon, single stroke colour #68A83C on pure white background, uniform 8px stroke weight, geometric and minimal, centred with generous padding, no text, no letters, no numbers, no shadow, no gradient, no 3D, not photorealistic"

# ------------------------------------------------------------------------------
# 1) 首屏产品矩阵（4）——首屏要回答"四种主流包装形态你是不是都能做"
# ------------------------------------------------------------------------------
HERO=(
  "product-protein-tubs|1024x1024|A white HDPE protein powder tub with a completely blank matte label panel, lid resting half-open, fine white powder inside with a stainless scoop standing upright in it, one tub behind slightly out of focus. Standing on a stainless bench in a sample room. Three-quarter eye-level view, 50mm, $PRD"
  "product-protein-tins|1024x1024|Two matte metal powder cans with blank brushed-silver lids, one standing upright, the second lying on its side showing the ribbed sidewall and the seam, a small heap of white powder and a few granules beside them on a stainless surface. Low three-quarter angle, side light raking across the ribs, $PRD"
  "product-lowgi-jars|1024x1024|A clear PET jar filled with cream-white powder, plain white screw cap beside it, a glass of thick shake with a visible swirl and a teaspoon resting on the rim, all on a light stone countertop next to a folded linen cloth. Slight overhead angle, morning window light, $PRD"
  "product-soymilk-pouches|1024x1024|A matte kraft-brown stand-up pouch with a blank face panel and resealable zipper, filled so it stands firmly, beside a small ceramic bowl of beige soy powder, a scatter of dry soybeans and a stainless spoon. Slight overhead angle on a light grey bench, warm side light, $PRD"
)

# ------------------------------------------------------------------------------
# 2) 产品线（3）——回答"能做成什么形态、原料长什么样"
# ------------------------------------------------------------------------------
PRODUCT=(
  "samples-protein-pouches|1024x1024|Three stand-up pouches of different sizes (500g, 1kg, 2kg) in matte foil, all faces blank, zippers open on two of them showing white powder, arranged in a staggered row with a scatter of powder and a metal scoop in front. Slightly high angle, soft top light, $PRD"
  "product-sachet-strips|1536x1024|A hanging strip of ten identical blank aluminium single-serve sachets, the bottom one torn open with white powder spilling onto the bench, a 25kg kraft paper sack standing behind with its top folded open showing bulk powder. Industrial sample room, natural side light, $PRD"
  "product-raw-powder|1024x1024|Extreme close-up of fine white protein powder heaped in a soft mound on a matte stainless surface, individual particles and a few clumps visible, the edge of a stainless scoop entering from the lower left, powder dust suspended in a shaft of side light. Macro, very shallow depth of field, $PRD"
)

# ------------------------------------------------------------------------------
# 3) 工厂外观（1）——回答"这是一家真在运转的厂，不是PPT里的厂"
# ------------------------------------------------------------------------------
FACTORY=(
  "factory-exterior|1536x1024|Exterior of a real four-storey food factory building in an industrial park on the edge of Guangzhou: light grey and cream cladding, some panels slightly weathered, rows of small windows, external pipework and air-handling units on the wall, a covered loading dock with a 40ft container being loaded by a forklift, a blue truck cab visible at the edge of frame, green shrubs and a low wall in the foreground, overcast late-afternoon light, thin haze. Shot from across the access road, 28mm, hand-held, $DOC"
)

# ------------------------------------------------------------------------------
# 4) 车间巡检（4）——点开 Facility tour 后逐条对应产线
# ------------------------------------------------------------------------------
TOUR=(
  "workshop-tin-line|1536x1024|Inside a powder filling workshop: a stainless steel rotary can-filling carousel, a row of empty metal cans on the in-feed conveyor, the filling head lowering over one can with a faint dust plume, operator's gloved hand at the edge of frame adjusting a guide rail. Blue epoxy floor with worn traffic markings, white tiled walls, cable tray overhead, ceiling LED panels. 35mm, eye level, $DOC"
  "workshop-pouch-machine|1536x1024|A horizontal form-fill-seal pouch machine in a food factory: a large roll of blank silver laminated film mounted on top, film tracking through rollers, a partially formed pouch descending from the sealing jaws, control panel with unreadable display, compressed-air lines and a small drip tray beneath. Clean but used, slight powder residue on the machine frame. Three-quarter view from the operator side, $DOC"
  "workshop-scoop-line|1536x1024|Close view of an in-line scoop dispenser above a filling conveyor: white plastic measuring scoops stacked in a magazine, one scoop dropping toward an open tub below, stainless rails and pneumatic cylinders with visible air tubing, a worker's blue-gloved hand steadying a tub, background softly out of focus. 50mm, slight top-down angle, $DOC"
)

# ------------------------------------------------------------------------------
# 5) 实验室与留样（3）——回答"每批有没有检测、留不留样"
# ------------------------------------------------------------------------------
LAB=(
  "lab-instruments|1536x1024|A working food-analysis bench: analytical balance with draft shield, moisture analyser with its lid open, a rack of glass burettes, conical flasks with clear liquid, a fume hood behind, laminated bench top with faint stains, a lab notebook lying closed, white cabinetry. Cool white light mixed with window daylight from the right. Eye level, 35mm, $DOC"
  "lab-rd-team|1536x1024|A product development room: eight small clear sample cups in a row on a white bench, each holding a different coloured powder (white, cream, beige, pale pink, light brown, cocoa, matcha green, caramel), blank labels in front, a benchtop mixer and a set of dropper bottles behind, one technician in a white coat seen from behind at the far end of the bench. Shallow depth of field, $DOC"
  "lab-retention-room|1536x1024|A sample retention room: floor-to-ceiling steel shelving holding rows of identical clear jars of powder, each with a blank white label, organised in date order, one open jar on the middle shelf, sealed cartons stacked on the bottom tier, cool white LED strip lighting, clean epoxy floor with a drain channel at the wall. Wide angle down the aisle, $DOC"
)

# ------------------------------------------------------------------------------
# 6) 仓储（2）
# ------------------------------------------------------------------------------
WAREHOUSE=(
  "warehouse-raw-materials|1536x1024|A raw-material warehouse in a food factory: pallets of stacked 25kg kraft paper sacks on selective racking, one pallet on the floor with the top sack slit open showing white powder, stretch wrap partly torn on another pallet, polished concrete floor with forklift tyre marks, high ceiling with LED high-bay lights and sprinkler piping. Wide angle from the aisle end, $DOC"
  "warehouse-packaging-rolls|1536x1024|A packaging-material store: large rolls of blank silver and white laminated film standing upright in rows on A-frame racks, a cart of finished empty pouches at the side, cardboard cores and stretch wrap on the floor, dust-free but clearly in use, concrete floor, cool overhead lighting. Wide angle, slight perspective, $DOC"
)

# ------------------------------------------------------------------------------
# 7) 质量体系与出口合规（6）——本轮重写重点
#     板块标题是 Quality systems and export compliance，所以六张图必须分别证明：
#     体系挂墙 / 有人审核 / 有检测台 / 有封样 / 有出口单证 / 有装柜实绩
# ------------------------------------------------------------------------------
CERT=(
  "cert-wall|1536x1024|A factory office wall hung with a grid of framed certificates and licences, all frames glass-fronted with wooden or black frames, the printed content angled and slightly out of focus so no text is readable, one frame a little crooked, a wall clock and a fire extinguisher cabinet at the edge, daylight from a window on the left casting frame shadows. Shot slightly from below at 35mm, $CMP"
  "cert-audit-floor|1536x1024|A quality auditor in a white coat, hairnet and blue gloves standing in a filling workshop, seen from behind at three-quarter angle so the face is not visible, holding a clipboard and checking a stainless filling head, a second worker in the background at a control panel, production line running. Natural factory light, hand-held, slight motion blur in the background, $DOC"
  "cert-qc-bench|1536x1024|A quality-control bench at the end of a production line: a moisture analyser showing an unreadable readout, a set of stainless sieves stacked, a stopwatch, a thermometer in a beaker, printed batch paperwork lying flat with the text out of focus, a rack of sealed sample bags. Overhead task light creating a bright pool on the bench, $CMP"
  "cert-sample-seal|1536x1024|A retained batch sample on a shelf: a clear jar of white powder with a blank white label and a tamper-evident seal strip across the lid, sealed in a clear bag with a blank card inside, a row of identical jars behind fading into bokeh, a date stamp tool lying beside on the shelf. Close three-quarter view, 85mm, $CMP"
  "cert-export-docs|1536x1024|An export documentation desk: a stack of shipping and health-certificate forms with all text out of focus, a company chop (seal stamp) resting on an ink pad, a passport-style folder, a calculator, a cup of tea, a laptop edge showing a spreadsheet at an unreadable scale, daylight from a window on the right, desk surface with real wear. Top-down 45-degree angle, $CMP"
  "cert-container-loading|1536x1024|A 40ft shipping container at a factory loading dock, doors open, cartons of finished goods stacked inside on pallets, a forklift with its mast raised mid-load, dock leveller and rubber bumpers visible, safety line painted on the concrete apron, late afternoon light with long shadows. Shot from the side at 35mm, $DOC"
)

# ------------------------------------------------------------------------------
# 8) 包装形态与风味打样（2）——对应 "Format and flavour, decided before production"
# ------------------------------------------------------------------------------
EXTRA=(
  "packaging-materials-sample|1536x1024|Four blank packaging prototypes lined up on a grey sample-room bench: a white plastic tub with lid, a silver metal can, a matte silver stand-up pouch, and a strip of three aluminium sachets. All surfaces unprinted, showing only material texture and print-free film, with a colour swatch fan and a pair of white cotton gloves at the edge of frame. Eye level, 50mm, $PRD"
  "flavour-sample-cups|1536x1024|A row of eight small clear plastic sample cups on a white lab bench, each with a different coloured powder (white, cream, beige, pale pink, light brown, cocoa brown, matcha green, caramel), small blank white labels in front of each cup, a stainless spoon and a pipette beside them. Slight top-down angle, cool daylight, $PRD"
)

# ------------------------------------------------------------------------------
# 9) 图标（7）——替换页面上的 emoji
# ------------------------------------------------------------------------------
ICONS=(
  "icon-quality|1024x1024|A shield outline with a check mark inside it, $ICO"
  "icon-lab|1024x1024|An Erlenmeyer flask outline with three rising bubbles inside, $ICO"
  "icon-line|1024x1024|A simple conveyor belt outline with two boxes on it and a gear above, $ICO"
  "icon-pin|1024x1024|A map location pin outline with a small dot in the centre, $ICO"
  "icon-chat|1024x1024|A rounded speech bubble outline with three dots inside, $ICO"
  "icon-mail|1024x1024|A closed envelope outline with a folded flap, $ICO"
  "icon-whatsapp|1024x1024|A rounded speech bubble outline with a telephone handset silhouette inside, $ICO"
)


# ------------------------------------------------------------------------------
# 10) 2026-11-30 版式改版新增：首屏主视觉 + 6 张包装结构特写
#     依据：2026-11-30_全站图片呈现形态重构方案.md
#     首屏由「四张同质静物」改为「一张主视觉」，主视觉必须同时交代
#       ① 三种形态 ② 真实出货场景 ③ 标签位留白（方便客户想象自己的牌子）
#     结构特写是行业客户唯一会放大看的地方：卷封边 / 风琴底 / 拉链轨道 / 喷码区
# ------------------------------------------------------------------------------
HERO_MAIN=(
  "hero-main|1024x1280|A vertical composition on an export pallet in a dispatch area: a white HDPE protein powder tub with a blank matte label panel standing front left, a matte metal can with brushed silver lid and visible seam beside it, and a matte kraft-brown stand-up pouch standing to the right, all three unprinted and blank. Behind them a stack of cartons wrapped in clear stretch film, a pallet edge, a packing bench with tape dispenser and address labels face-down. Four-storey food factory loading bay softly out of focus through a roller door behind. Eye level, 50mm, natural overcast daylight from the left, subtle reflections on metal, visible fine powder dust on the bench surface, shallow depth of field, photorealistic commercial photography, no text, no lettering, no logos, no brand names, no watermarks, no human faces, not a 3D render"
)

CLOSEUP=(
  "closeup-tub-seal|1024x1024|Extreme close-up of the top of a white HDPE protein powder tub: the induction foil seal on the rim partly peeled back at one corner showing white powder beneath, the tamper-evident ring on the neck, the edge of the screw lid, and the moulded date-batch stamp area on the base rim in the foreground. Macro 100mm, raking side light showing the foil's brushed texture and the plastic's matte grain, shallow depth of field, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
  "closeup-tin-seam|1024x1024|Extreme close-up of a matte metal powder can lying on its side: the double-seam rolled edge of the end at the top of frame with visible tinplate layers and the seam lacquer line, the can's reinforcing ribs catching light, and the laser-printed batch code area on the base ring (unreadable). Macro 100mm, raking light along the seam, faint fingerprints on the metal, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
  "closeup-stick-seal|1024x1024|Extreme close-up of a single aluminium stick sachet: the top fin seal with its crimp pattern and the tear-notch V-cut at one side, the end seal showing the printed film's layered edge, lying on a stainless bench with a few granules of powder spilled beside. Macro 100mm, top-down 30 degrees, soft daylight, shallow depth of field, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
  "closeup-pouch-gusset|1024x1024|Extreme close-up of the bottom of a matte kraft-brown stand-up pouch: the gusset fold opening into the base so the pouch stands, the side fin seal with its heat-crimp lines, the resealable zipper track above, and the tear-line perforation near the top edge. Macro 100mm, low angle, soft daylight raking across the kraft texture, shallow depth of field, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
  "closeup-inner-sachet|1024x1024|Extreme close-up of an outer bulk bag opened to show the individually sealed inner sachets inside standing in a row, one inner sachet taken out and held at the edge of frame showing its sealed top with crimp pattern. Macro 100mm, overhead 45 degrees, soft daylight, the outer bag's kraft texture in focus at the rim, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
  "closeup-bulk-stitch|1024x1024|Extreme close-up of the sewn top of a 25 kg kraft paper sack: the cotton thread stitch line across the folded top with its characteristic chain stitch, the paper's fold creases and fibre texture, a corner of a pallet and stretch film at the frame edge. Macro 100mm, raking light from the right, shallow depth of field, photorealistic, no text, no lettering, no logos, no readable digits, no watermarks, no human faces"
)


# ------------------------------------------------------------------------------
# 11) 2026-11-30 版式改版：关于我们封面（样品间，替代假厂房外观）
#     身份问题：公司是供应链管理公司，用"厂房外观"当封面等于冒充厂主，
#     客户一问产能细节就穿帮（审查报告 S4）。改为"我们在广州的样品间与对接场景"，
#     传达"你在中国的办事窗口"——这是他真正要买的东西。
# ------------------------------------------------------------------------------
OFFICE=(
  "office-sample-room|1536x1024|A sample room inside a Guangzhou supply-chain office, not a factory: a long white table holding a row of retained sample jars with blank labels, four blank packaging mock-ups (white tub, silver can, kraft pouch, sachet strip) lined up for comparison, an open document folder with unfocused forms, a laptop edge, and a person in a plain shirt seen from behind at three-quarter angle leaning over the samples with a pen. Large window on the left with a blurred view of Baiyun District mid-rise buildings, white walls, a tall shelf of sample jars behind. Natural window daylight, 35mm, eye level, documentary photography inside a real Chinese trading office, real wear on the table edge, no readable text or digits, no logos, no watermarks, no visible faces, photorealistic, not a render"
)

run_group() {
  local g="$1"; shift
  echo "=== $g ==="
  local item name size prompt
  for item in "$@"; do
    IFS='|' read -r name size prompt <<< "$item"
    [ "$size" = "skip" ] && continue
    gen "$name" "$size" "$prompt" || true
    sleep 2
  done
}

echo "模型: $MODEL"; echo "输出: $DIR"; echo "模式: $GROUP"; echo
case "$GROUP" in
  all)     run_group HERO "${HERO[@]}"; run_group PRODUCT "${PRODUCT[@]}"; run_group FACTORY "${FACTORY[@]}"; run_group TOUR "${TOUR[@]}"; run_group LAB "${LAB[@]}"; run_group WAREHOUSE "${WAREHOUSE[@]}"; run_group CERT "${CERT[@]}"; run_group EXTRA "${EXTRA[@]}"; run_group HERO_MAIN "${HERO_MAIN[@]}"; run_group CLOSEUP "${CLOSEUP[@]}"; run_group OFFICE "${OFFICE[@]}"; run_group ICONS "${ICONS[@]}" ;;
  photo)   run_group HERO "${HERO[@]}"; run_group PRODUCT "${PRODUCT[@]}"; run_group FACTORY "${FACTORY[@]}"; run_group TOUR "${TOUR[@]}"; run_group LAB "${LAB[@]}"; run_group WAREHOUSE "${WAREHOUSE[@]}"; run_group EXTRA "${EXTRA[@]}"; run_group HERO_MAIN "${HERO_MAIN[@]}"; run_group CLOSEUP "${CLOSEUP[@]}"; run_group OFFICE "${OFFICE[@]}" ;;
  hero)    run_group HERO_MAIN "${HERO_MAIN[@]}" ;;
  closeup) run_group CLOSEUP "${CLOSEUP[@]}" ;;
  layout)  run_group HERO_MAIN "${HERO_MAIN[@]}"; run_group CLOSEUP "${CLOSEUP[@]}"; run_group OFFICE "${OFFICE[@]}" ;;
  office)  run_group OFFICE "${OFFICE[@]}" ;;
  product) run_group PRODUCT "${PRODUCT[@]}" ;;
  factory) run_group FACTORY "${FACTORY[@]}" ;;
  tour)    run_group TOUR "${TOUR[@]}" ;;
  lab)     run_group LAB "${LAB[@]}" ;;
  warehouse) run_group WAREHOUSE "${WAREHOUSE[@]}" ;;
  cert)    run_group CERT "${CERT[@]}" ;;
  extra)   run_group EXTRA "${EXTRA[@]}" ;;
  icons)   run_group ICONS "${ICONS[@]}" ;;
  *) echo "未知组: $GROUP"; exit 1 ;;
esac

echo
echo "完成。日志: $LOG"

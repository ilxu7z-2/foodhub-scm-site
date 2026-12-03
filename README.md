# FoodHub SCM — 官网静态站

广州食汇居供应链管理有限公司（FoodHub SCM / SHJ）外贸独立站。
定位：OEM/ODM 粉体饮品代工的**证据站**，主转化动作为跳转 WhatsApp。

## 结构

```
index.html              单页站点（唯一准绳）
assets/css/site.css     样式
assets/js/site-config.js 全站内容与商务参数唯一数据源
assets/js/app.js        渲染逻辑
assets/img/             图片（webp 为主，图标为 png）
prompts/                图片生成提示词（每张一个 txt）
gen_images.py           图片批量生成脚本
generate-images.sh      旧版 bash 脚本（已弃用，保留备查）
```

## 关键参数（改这里，不要改 HTML）

`assets/js/site-config.js`：
- `company` 公司信息
- `contact` 邮箱 / 电话 / WhatsApp
- `business` MOQ 100 cans、交期 4–14 天
- `products` 六条剂型能力基线
- `hero` 首屏主视觉
- `flags` 功能开关（证书、工厂相册）

## 本地预览

```bash
cd site
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 图片重新生成

```bash
cd site
python3 gen_images.py --group products      # 产品区 6 张
python3 gen_images.py --group closeups      # 结构特写 6 张
python3 gen_images.py --group tour          # 相册 10 张
python3 gen_images.py --group extras        # 能力卡 + 关于我们
python3 gen_images.py --only hero-main      # 单张
```

## 上线前待办

1. `site-config.js` 中所有 `TODO` 字段（统一社会信用代码等）
2. 证书扫描件到位后开 `flags.showCertificates`
3. Tailwind CDN 换编译版 CSS（见 README 技术债）

## 已知约束

- 主体是**供应链管理公司**，非自有工厂；文案与图片均不得暗示自有厂房
- 清晰可读的文字、品牌名、认证标识**不得**出现在图片上
- 未获证的声称（低GI、有机、Halal）不得出现在页面或图片中

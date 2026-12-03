/**
 * site-config.js
 * 全站唯一的内容与商务参数来源（Single Source of Truth）。
 * 页面里凡是"会被改、会变、要核对"的东西：公司信息、联系方式、商务政策、证书、数字，全部在这里改。
 * 改完刷新页面即生效，不需要动 HTML。
 *
 * 【使用前必读】凡是标 TODO 的字段都是占位值，上线前必须换成真实数据。
 *  — 项标 [待确认] 的，是当前项目里还没有确认过的事实（见 00_项目管理/待办与风险.md T1–T13）。
 */
window.SITE_CONFIG = {
  /* ---------------- 1. 公司主体（决策记录 #3） ---------------- */
  company: {
    nameZh: "广州食汇居供应链管理有限公司",
    nameEn: "Guangzhou Shihuiju Supply Chain Management Co., Ltd.",
    shortName: "FoodHub SCM",
    shortBrand: "SHJ",
    // 决策记录 #3 给出的地址
    addressEn: "Room A320, No.66 Shisha Highway, Shijing Street, Baiyun District, Guangzhou, China",
    addressZh: "广州市白云区石井街道石沙公路 66 号 A320 室",
    // 工商信息未提供，留空则不显示
    regNo: "" // TODO: 统一社会信用代码（如要在页脚展示）
  },

  /* ---------------- 2. 联系方式（全部 TODO，上线前必须替换） ---------------- */
  contact: {
    // 2026-11-27 老板给定：业务邮箱
    email: "foodhubscm@gmail.com",
    // 2026-11-27 老板给定（暂用）
    phoneDisplay: "+86 131 4333 9401",
    // WhatsApp 用国际区号纯数字，不带 + 与横线。wa.me 链接格式要求
    whatsappNumber: "8613143339401",
    wechat: "", // 可选
    hoursNote: "Mon–Sat 09:00–21:00 (GMT+8) · Sales team on 24h shift rotation",
    imoNote: "WhatsApp / WeChat / Email"
  },

  /* ---------------- 3. 商务政策（决策记录 #8 / #15，T3 已补齐） ---------------- */
  business: {
    moqCans: 100,          // 决策记录 #8：100 罐起
    leadTimeDays: "4–14",  // 决策记录 #8：大货交期，视 SKU 与单量
    // 2026-11-27 老板给定（T3）
    samplePolicy: "Free sampling",   // 免费打样，具体条件随报价说明
    sampleNote: "Free of charge — contact us for the current policy",
    sampleDays: "1–2 weeks",         // 打样周期 1–2 周
    lineCount: 6,                    // 6 条自动化产线
    packagingMoq: 100,               // 包材起订量 100 起
    customPrintTinConfirmed: true    // 包材 MOQ 100 起，定制印刷罐不再受限于更高起订量
  },

  /* ---------------- 4. 站点开关（决定哪些模块先上、哪些先藏） ---------------- */
  flags: {
    // 证书扫描件未到手前（T8），证书页只能展示文字说明，不能放"已认证"图
    showCertificates: false,
    // 工厂实拍未到手前（T11），工厂画廊关闭
    showFactoryGallery: true,
    // 产品图未到手前（T10），产品卡用占位框
    showProductPhotos: true,
    // 低GI证书未确认（原文称 CQM 认证，项目内无佐证）
    showLowGiClaim: false,
    // 语言：true 时页头显示中英切换
    showLangToggle: true
  },

  /* ---------------- 4b. 首屏主视觉（2026-11-30 版式改版） ----------------
     原 2×2 四宫格 → 单张竖构图 + 下沿证据浮层。
     实拍图 1536×1229（5:4），容器 584×520 / 592×460 / 358×380 裁切。
     事实底表：不做假图；素材未到位时宁缺毋滥。 */
  hero: {
    img: "assets/img/hero-main.webp",
    alt: "Finished protein powder tub, adult milk powder can and stand-up pouch staged on an export pallet in a warehouse dispatch area, ready for shipment",
    proof: [
      { k: "MOQ", vKey: "business.moqCans", suffix: " cans" },
      { k: "Lead time", vKey: "business.leadTimeDays", suffix: " days" },
      { k: "Certified systems", v: "4" }
    ]
  },

  /* ---------------- 5. 市场与语言（决策记录 #5） ---------------- */
  markets: {
    primary: ["Malaysia", "Vietnam"],
    // 主站英文；马来语/越南语只做关键页，见 2026-11-26_输入确认与建站策略.md
    siteLang: "en"
  },

  /* ---------------- 6. 数字看板（2026-11-27 T3 补齐后，仅保留可核实项） ---------------- */
  stats: [
    { value: "6", label: "Automated production lines", labelKey: "stats.lines", note: "" },
    { value: "1–2 wks", label: "Sampling lead time", labelKey: "stats.sampling", note: "" },
    { value: "100", label: "Packaging MOQ (units)", labelKey: "stats.packaging", note: "" },
    { value: "Free", label: "Sample policy", labelKey: "stats.samplePolicy", note: "conditions apply", noteKey: "stats.conditionsApply" }
  ],

  /* ---------------- 7. 证书（T8 未交付前 flags.showCertificates=false） ---------------- */
  certificates: [
    { key: "sc", name: "Food Production License (SC)", issuer: "SAMR", scope: "", validTo: "", file: "assets/img/cert-sc.png" },
    { key: "haccp", name: "HACCP", issuer: "", scope: "", validTo: "", file: "assets/img/cert-haccp.png" },
    { key: "iso22000", name: "ISO 22000", issuer: "", scope: "", validTo: "", file: "assets/img/cert-iso22000.png" },
    { key: "gacc", name: "GACC Export Food Enterprise Registration", issuer: "GACC", scope: "", validTo: "", file: "assets/img/cert-export.png" },
    { key: "halal", name: "Halal (JAKIM recognized?)", issuer: "", scope: "[待确认 T12]", validTo: "", file: "" },
    { key: "lowgi", name: "Low-GI Food Evaluation Certificate", issuer: "", scope: "[待确认]", validTo: "", file: "" }
  ],

  /* ---------------- 8. 产品线（OEM/ODM 能力基线，非固定 SKU 目录） ----------------
     2026-11-27 Chee 决策：代工模式不设固定 SKU 目录，下列 6 条是"能做的剂型与品类基线"，
     客户按需定制配方与风味。每条描述的都是产能与工艺能力，不是定型产品。
     ---------------------------------------------------------------- */
  /* 每条 = 一种可定制的剂型能力，客户在此基础上提出配方与风味要求 */
  products: [
    {
      id: "whey-tub",
      closeup: "assets/img/closeup-tub-seal.webp", // 结构特写：卷封边/风琴底/拉链/喷码区
      cat: "protein",
      tag: "CORE FORMAT",
      title: "Protein Powder in Tubs",
      desc: "Base can be whey concentrate, whey isolate, or a plant-animal dual blend. Optional BCAA, prebiotic fibre and digestive enzyme additions. Fluid-bed agglomeration so it disperses in cold water without clumping.",
      specs: "500g / 1kg / 2lb / 5lb",
      moqKey: "cans",
      img: "assets/img/product-protein-tubs.webp"
    },
    {
      id: "plant-tin",
      closeup: "assets/img/closeup-tin-seam.webp", // 结构特写：卷封边/风琴底/拉链/喷码区
      cat: "protein",
      tag: "PLANT BASE",
      title: "Plant Protein in Metal Cans",
      desc: "Soy or pea isolate as the base, with encapsulated masking to reduce beany notes. Botanical add-ins such as ginseng, goji or collagen peptide can be formulated in on request.",
      specs: "400g / 700g / 800g",
      moqKey: "cans",
      img: "assets/img/product-protein-tins.webp"
    },
    {
      id: "meal-powder",
      closeup: "assets/img/closeup-stick-seal.webp", // 结构特写：卷封边/风琴底/拉链/喷码区
      cat: "meal",
      tag: "MEAL FORMAT",
      title: "Meal Replacement Powder",
      desc: "Protein and fibre blend with no added sucrose — sweetness comes from erythritol or steviol glycosides. Flavours and fibre sources are configurable per brief.",
      specs: "35g sachets / bulk can",
      moqKey: "cans",
      img: "assets/img/product-lowgi-jars.webp"
    },
    {
      id: "pouch",
      closeup: "assets/img/closeup-pouch-gusset.webp", // 结构特写：卷封边/风琴底/拉链/喷码区
      cat: "protein",
      tag: "E-COMMERCE",
      title: "Stand-Up Pouches & Stick Packs",
      desc: "High-barrier foil pouches and single-serve sticks. Chosen when volumetric shipping cost matters more than shelf presence — pouches cut freight volume substantially versus tins.",
      specs: "25–30g sticks / 500–750g pouches",
      moqKey: "cans",
      img: "assets/img/samples-protein-pouches.webp"
    },
    {
      id: "soymilk",
      closeup: "assets/img/closeup-inner-sachet.webp", // 结构特写：卷封边/风琴底/拉链/喷码区
      cat: "beverage",
      tag: "RETAIL",
      title: "Instant Soy Milk & Grain Drinks",
      desc: "Soy milk powder, oat milk powder and grain paste formats, packed with individually wrapped inner sachets for supermarkets and convenience channels.",
      specs: "500–750g bags with inner sachets",
      moqKey: "cans",
      img: "assets/img/product-soymilk-pouches.webp"
    },
    {
      id: "sachet-bulk",
      closeup: "assets/img/closeup-bulk-stitch.webp", // 结构特写：大袋缝口线迹 + 挂条挂钩孔
      cat: "beverage",
      tag: "BULK & STRIPS",
      title: "Hanging Strips & 25kg Bulk Powder",
      desc: "Hanging sachet strips for retail peg displays, plus 15–25kg kraft sacks of blended base powder for overseas repackers and secondary processors.",
      specs: "Hanging strips / 15–25kg bags",
      moqKey: "cans",
      img: "assets/img/product-sachet-strips.webp"
    }
  ]
};

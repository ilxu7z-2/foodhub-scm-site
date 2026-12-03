/* ==========================================================================
   app.js — 站点交互逻辑（原 index 单体内联脚本的抽取与修正版）
   依赖：site-config.js 必须先于本文件加载
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};

  /* ---------- 工具：i18n 取词（i18n.js 未就绪时回落到英文原文） ---------- */
  function T(key, vars, fallback) {
    if (window.I18N && window.I18N.ready) return window.I18N.t(key, vars);
    if (fallback !== undefined) return String(fallback).replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined ? vars[k] : m;
    });
    return key;
  }

  /* ---------- 工具：按路径读配置 ---------- */
  function get(path, fallback) {
    var cur = CFG;
    path.split('.').forEach(function (k) { cur = cur == null ? undefined : cur[k]; });
    return cur === undefined || cur === null || cur === '' ? (fallback !== undefined ? fallback : '') : cur;
  }
  function el(id) { return document.getElementById(id); }

  /* ---------- 资源路径前缀：子目录页（/ms/）需要 ../ 前缀 ---------- */
  var ASSET_PREFIX = (function () {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      var raw = all[i].getAttribute('src') || '';
      var idx = raw.indexOf('assets/js/app.js');
      if (idx > -1) return raw.slice(0, idx);   // '' 或 '../'
    }
    return '';
  })();
  function asset(path) {
    if (!path) return '';
    if (/^(https?:)?\/\//.test(path)) return path;
    return ASSET_PREFIX + path;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ======================================================================
     1. 配置回填：把 data-config / data-config-href 填上真实内容
     修正：原稿全站写死 "XX生物科技"、假邮箱、假电话、假 WhatsApp 号
     ====================================================================== */
  function hydrateConfig() {
    document.querySelectorAll('[data-config]').forEach(function (node) {
      var key = node.getAttribute('data-config');
      if (key === 'mailto') {
        node.textContent = get('contact.email');
        return;
      }
      var value = get(key);
      if (!value) { node.textContent = ''; return; }
      var suffix = node.getAttribute('data-suffix');
      // data-config-i18n：值本身是文案（如 "1–2 weeks"），需要按语言改写
      if (node.getAttribute('data-config-i18n') === 'true') {
        var lang = (window.I18N && window.I18N.lang) || 'en';
        var map = {
          '1–2 weeks': { ms: '1–2 minggu', th: '1–2 สัปดาห์', vi: '1–2 tuần' },
          '4–14': { ms: '4–14 hari', th: '4–14 วัน', vi: '4–14 ngày' },
          '4–14 days': { ms: '4–14 hari', th: '4–14 วัน', vi: '4–14 ngày' }
        };
        if (map[value] && map[value][lang]) value = map[value][lang];
      }
      node.textContent = value + (suffix || '');
    });

    document.querySelectorAll('[data-config-href]').forEach(function (node) {
      var kind = node.getAttribute('data-config-href');
      if (kind === 'mailto') {
        node.href = 'mailto:' + get('contact.email');
      } else if (kind === 'whatsapp') {
        var num = get('contact.whatsappNumber');
        node.href = num ? 'https://wa.me/' + num : '#contact';
        node.target = '_blank';
        node.rel = 'noopener';
      }
    });

    var y = el('year');
    if (y) y.textContent = new Date().getFullYear();

    // 电话：已配置则显示并做成可点击拨号；未配置则显示 Available on request
    document.querySelectorAll('[data-contact="phone"]').forEach(function (node) {
      var num = get('contact.phoneDisplay', '');
      var isPlaceholder = !num || /0000/.test(num) || /X{3,}/i.test(num);
      if (isPlaceholder) {
        node.textContent = T('contact.phoneOnRequest', null, 'Available on request');
        node.className = 'text-white/70 text-xs italic';
      } else {
        node.textContent = num;
        node.className = 'font-mono font-bold text-white';
        var tel = num.replace(/[^\d+]/g, '');
        var wa = get('contact.whatsappNumber', '');
        node.innerHTML = '<a href="tel:' + esc(tel) + '" class="hover:text-hbt-green transition">' + esc(num) + '</a>'
          + (wa ? ' <span class="text-white/40 mx-1">|</span> <a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener" class="text-hbt-green hover:underline text-xs">WhatsApp</a>' : '');
      }
    });

    // 证书/工厂未交付时隐藏对应模块（flags 控制）
    if (!get('flags.showCertificates', false)) {
      // 保留区块但用说明代替，见 renderCerts
    }
  }

  /* ======================================================================
     3. 产品网格 + 分类筛选
     修正：原稿用 index 映射 tab（map 写死顺序），一改按钮顺序就错位。
           改为按 data-filter 属性匹配。

     2026-11-30 版式改版：
       ① 「1 主 + 5 副」——默认全量视图下，首卡（核心品类）跨 2 列、图更高，
          其余常规卡片。六张等大等于告诉客户「这些都不重要」。
       ② 右下角嵌「包装结构特写」小圆图：行业客户唯一会放大看的地方
          （卷封边 / 风琴底 / 拉链轨道 / 罐底喷码区）。
       ③ 绿色 tag 从图片上移开——它是标签不是图，压在图上会遮挡产品结构。
       ④ 筛选后将回退等权网格，不再做首卡放大（筛选结果本身就是同一类，无主次之分）。
     ====================================================================== */
  var activeFilter = 'all';

  function renderProducts() {
    var host = el('product-grid');
    if (!host) return;
    var pooling = activeFilter !== 'all';
    host.className = 'grid sm:grid-cols-2 lg:grid-cols-3 gap-7 product-featured' + (pooling ? ' is-filtered' : '');

    host.innerHTML = (CFG.products || []).map(function (p, i) {
      var hidden = pooling && p.cat !== activeFilter;
      var feat = (!pooling && i === 0);
      var moq = get('business.moqCans', '');
      var imgH = feat ? 'aspect-[2/1] sm:aspect-auto sm:h-80' : 'aspect-[3/2] sm:aspect-auto sm:h-56';
      var detail = p.closeup || '';
      var detailHtml = detail
        ? '<span class="prod-detail" aria-hidden="true"><img src="' + esc(asset(detail)) + '" alt="" loading="lazy"></span>'
        : '';
      return ''
        + '<article class="soft-card overflow-hidden flex flex-col justify-between product-card' + (feat ? ' is-featured' : '') + (hidden ? ' hidden' : '') + '" data-cat="' + esc(p.cat) + '">'
        + '  <div>'
        + '    <div class="' + imgH + ' bg-slate-100 relative overflow-hidden">'
        + '      <img src="' + esc(asset(p.img)) + '" alt="' + esc(T('prod.' + p.id.replace('-', '_') + '.title', null, p.title)) + '" loading="lazy" data-photo class="w-full h-full object-cover">'
        + detailHtml
        + '    </div>'
        + '    <div class="p-6">'
        + '      <div class="flex items-start justify-between gap-3">'
        + '        <h3 class="text-lg font-bold text-hbt-navy">' + esc(T('prod.' + p.id.replace('-', '_') + '.title', null, p.title)) + '</h3>'
        + '        <span class="shrink-0 bg-hbt-greenLight text-hbt-green text-[10px] font-bold tracking-wide px-2 py-1 rounded border border-hbt-green/25 whitespace-nowrap">' + esc(T('prod.' + p.id.replace('-', '_') + '.tag', null, p.tag)) + '</span>'
        + '      </div>'
        + '      <p class="text-xs sm:text-sm text-hbt-body mt-2 leading-relaxed">' + esc(T('prod.' + p.id.replace('-', '_') + '.desc', null, p.desc)) + '</p>'
        + '      <div class="mt-4 pt-3 border-t border-hbt-border grid grid-cols-2 gap-2 text-xs">'
        + '        <div><span class="text-hbt-body/70">' + esc(T('products.label.formats', null, 'Formats')) + ': </span><strong class="text-hbt-navy">' + esc(T('prod.' + p.id.replace('-', '_') + '.specs', null, p.specs)) + '</strong></div>'
        + '        <div><span class="text-hbt-body/70">' + esc(T('products.label.moq', null, 'MOQ')) + ': </span><strong class="text-hbt-amber">' + (moq ? esc(moq) + ' cans' : 'on request') + '</strong></div>'
        + '      </div>'
        + '    </div>'
        + '  </div>'
        + '  <div class="px-6 pb-6 flex items-center gap-2.5">'
        + '    <button type="button" data-quick="' + esc(T('prod.' + p.id.replace('-', '_') + '.title', null, p.title)) + '" class="flex-1 text-center bg-hbt-green hover:bg-hbt-greenDark text-white text-xs font-semibold py-3 rounded transition min-h-[44px] inline-flex items-center justify-center">' + esc(T('products.cta', null, 'Request samples')) + ' →</button>'
        + '  </div>'
        + '</article>';
    }).join('');
  }

  function bindFilters() {
    document.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-filter]');
      if (!tab) return;
      activeFilter = tab.getAttribute('data-filter');
      document.querySelectorAll('.prod-tab').forEach(function (b) {
        var on = b === tab;
        b.className = 'prod-tab px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ' +
          (on ? 'bg-hbt-green text-white shadow-sm' : 'bg-hbt-greenLight text-hbt-navy hover:bg-hbt-green hover:text-white');
      });
      renderProducts();
    });
  }

  /* ======================================================================
     4. 数字看板（无佐证的数字不留）
     ====================================================================== */
  function renderStats() {
    var host = el('stat-grid');
    if (!host) return;
    host.innerHTML = (CFG.stats || []).map(function (s) {
      var show = s.value ? esc(s.value) : '<span class="text-base text-hbt-body/50">' + esc(T('stats.tbc', null, 'To be confirmed')) + '</span>';
      var noteHtml = s.note ? '  <div class="text-[11px] text-hbt-body/50 mt-1 font-mono">' + esc(s.noteKey ? T(s.noteKey, null, s.note) : s.note) + '</div>' : '';
      return ''
        + '<div class="soft-card p-6 sm:p-8 text-center bg-white">'
        + '  <div class="text-3xl sm:text-4xl font-extrabold text-hbt-navy font-mono">' + show + '</div>'
        + '  <div class="text-xs sm:text-sm font-bold text-hbt-body mt-1">' + esc(s.label ? T(s.labelKey || '', null, s.label) : '') + '</div>'
        + noteHtml
        + '</div>';
    }).join('');
  }

  /* ======================================================================
     5. 六步流程
     ====================================================================== */
  var STEPS = [
    ['Brief & product selection', 'Confirm target market, protein level, format and order size.'],
    ['Lab sampling', 'Sample developed and shipped in ' + get('business.sampleDays', '1-2 weeks') + '; ' + (get('business.samplePolicy', 'free sampling') || 'free sampling').toLowerCase() + ' for qualified buyers.'],
    ['Packaging & label check', 'Choose tub, can, pouch or stick; review nutrition panel for the target market.'],
    ['Production run', 'Blending, sieving, metal detection, filling and sealing under the partner facility.'],
    ['QC & sample retention', 'Batch COA issued; retained sample archived for traceability.'],
    ['Export & delivery', 'Export documents coordinated; sea or air freight to the buyer warehouse.']
  ];

  function renderSteps() {
    var host = el('process-steps');
    if (!host) return;
    host.innerHTML = STEPS.map(function (s, i) {
      return '<li class="bg-white p-4 rounded-xl border border-hbt-border">'
        + '<div class="font-mono text-xs font-bold text-hbt-green">' + esc(T('process.stepLabel', null, 'STEP')) + ' ' + String(i + 1).padStart(2, '0') + '</div>'
        + '<div class="font-bold text-sm text-hbt-navy mt-1">' + esc(T('process.step' + (i + 1) + '.title', null, s[0])) + '</div>'
        + '<p class="text-xs text-hbt-body mt-1">' + esc(T('process.step' + (i + 1) + '.body', { sampleDays: get('business.sampleDays', '1-2 weeks'), samplePolicy: get('business.samplePolicy', 'Free sampling') }, s[1])) + '</p>'
        + '</li>';
    }).join('');
  }

  /* ======================================================================
     5b. 包装形态与风味打样条（用两张实景图承接"能做什么"）
     ====================================================================== */
  function renderCapability() {
    var host = el('capability-grid');
    if (!host) return;
    var cards = [
      {
        img: 'assets/img/packaging-materials-sample.webp',
        kicker: T('pack.kicker', null, 'PACKAGING FORMATS'),
        title: T('pack.title', null, 'Tub, tin, pouch and sachet — all four in-house'),
        body: T('pack.body', null, 'The same formula can ship in a 5 lb tub for gyms, a metal can for retail shelves, or 25 g sachets for single-serve trial packs. Format choice drives freight cost more than formula does.')
      },
      {
        img: 'assets/img/flavour-sample-cups.webp',
        kicker: T('flavour.kicker', null, 'FLAVOUR DEVELOPMENT'),
        title: T('flavour.title', null, 'Taste testing before you commit to a production run'),
        body: T('flavour.body', null, 'Flavour directions are developed as small powder samples first. You approve the taste and dispersion in a cup of water before any commercial batch is scheduled.')
      }
    ];
    host.innerHTML = cards.map(function (c) {
      return ''
        + '<article class="soft-card overflow-hidden bg-white">'
        + '  <div class="aspect-[3/2] bg-slate-100 overflow-hidden">'
        + '    <img src="' + esc(asset(c.img)) + '" alt="' + esc(c.title) + '" loading="lazy" class="w-full h-full object-cover">'
        + '  </div>'
        + '  <div class="p-6">'
        + '    <div class="text-hbt-green font-bold text-xs uppercase tracking-wider">' + esc(c.kicker) + '</div>'
        + '    <h3 class="text-lg font-bold text-hbt-navy mt-1.5">' + esc(c.title) + '</h3>'
        + '    <p class="text-xs sm:text-sm text-hbt-body mt-2 leading-relaxed">' + esc(c.body) + '</p>'
        + '  </div>'
        + '</article>';
    }).join('');
  }

  /* ======================================================================
     6. 证书区
     修正：原稿把 cert-*.jpg 当已认证展示并写具体证书编号/范围，
           但这些文件在项目里并不存在。未交付前只列出"体系名称 + 待补"。

     2026-11-30 改版（落盘文件定案，不再问老板）：
       依据 2026-11-27_全站文案对齐基准.md §3.6「未交付前只列名称 + 状态，不写范围、
       不写编号、不放图」，以及审查报告 S3（放不存在的图并称已认证 = 虚假宣传）。
       原先的做法（6 张实景图压 opacity-40 当背景 + 「Copy on request」）两头不讨好：
       既不是真证书，又把「我们没有」这件事画到了墙上。
       现改为：无图的纯文字清单卡（证书名 + 状态徽标），把「不做假证」本身当成信任点。
       证书扫描件到手（T8）后 flags.showCertificates=true，自动切回可点开的扫描件。
     ====================================================================== */
  function renderCerts() {
    var host = el('cert-grid');
    if (!host) return;
    var show = get('flags.showCertificates', false);
    var meta = {
      sc:      { tone: 'ok',    text: 'Copy on request' },
      haccp:   { tone: 'ok',    text: 'Copy on request' },
      iso22000:{ tone: 'ok',    text: 'Copy on request' },
      gacc:    { tone: 'ok',    text: 'Copy on request' },
      halal:   { tone: 'wait',  text: 'Status to be confirmed' },
      lowgi:   { tone: 'none',  text: 'Not claimed' }
    };
    var icons = {
      ok:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2" stroke-linecap="round"/></svg>',
      none: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12" stroke-linecap="round"/></svg>'
    };

    host.innerHTML = (CFG.certificates || []).map(function (c) {
      var m = meta[c.key] || { tone: 'wait', text: T('certs.status.copyOnRequest', null, 'Copy on request') };
      var hasReal = show && c.file;
      var status = hasReal
        ? '<button type="button" data-cert="' + esc(c.file) + '" data-cert-name="' + esc(c.name) + '" class="cert-open">' + esc(T('certs.viewCopy', null, 'View copy')) + '</button>'
        : '<span class="cert-status cert-status-' + m.tone + '">' + icons[m.tone] + '<span>' + esc(m.text) + '</span></span>';

      return ''
        + '<div class="soft-card cert-card p-5">'
        + '  <div class="flex items-start justify-between gap-3">'
        + '    <div>'
        + '      <div class="font-bold text-sm text-hbt-navy">' + esc(c.name) + '</div>'
        + (c.issuer ? '<div class="text-[11px] text-hbt-body/60 mt-0.5">' + esc(c.issuer) + '</div>' : '')
        + (c.scope ? '<div class="text-[11px] text-hbt-body/70 mt-1.5">' + esc(c.scope) + '</div>' : '')
        + '    </div>'
        + '    <span class="cert-sheet" aria-hidden="true">'
        + '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 3h7l4 4v14H7z" stroke-linejoin="round"/><path d="M14 3v4h4" stroke-linejoin="round"/><path d="M9.5 12h5M9.5 15.5h5" stroke-linecap="round"/></svg>'
        + '    </span>'
        + '  </div>'
        + '  <div class="cert-foot">' + status + '</div>'
        + '</div>';
    }).join('');
  }

  /* ======================================================================
     7. 弹窗（原生 dialog）
     修正：原稿用 closedby="any" 属性（非标准/兼容性差）+ 手写坐标判断关闭，
           改为标准做法：点 backdrop 用 event.target === dialog 判断。
     ====================================================================== */
  function bindDialogs() {
    var certDlg = el('cert-modal');
    var tourDlg = el('tour-modal');

    [certDlg, tourDlg].forEach(function (dlg) {
      if (!dlg) return;
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) dlg.close();
      });
    });

    document.addEventListener('click', function (e) {
      var tourBtn = e.target.closest('[data-action="open-tour"]');
      if (tourBtn && tourDlg) { tourDlg.showModal(); return; }

      var closeBtn = e.target.closest('[data-action="close-dialog"]');
      if (closeBtn) {
        var d = closeBtn.closest('dialog');
        if (d) d.close();
        return;
      }

      var tourMore = e.target.closest('[data-action="tour-expand"]');
      if (tourMore) {
        var grid = el('tour-grid');
        if (grid) grid.classList.add('tour-expanded');
        tourMore.style.display = 'none';
        return;
      }

      var certBtn = e.target.closest('[data-cert]');
      if (certBtn && certDlg) {
        el('cert-modal-title').textContent = certBtn.getAttribute('data-cert-name') || 'Certificate';
        el('cert-modal-sub').textContent = '';
        el('cert-modal-img').src = certBtn.getAttribute('data-cert');
        certDlg.showModal();
      }
    });
  }

  /* ======================================================================
     7b. 工厂/产线相册
     2026-11-30 改版：原为弹窗里 9 张 h-40 等大图。九张等大 = 没重点，
       客户不会点开第二张；且前几张已经足够建立信任，后面越排越稀释。
       改为：首页只放 3 张「能力条」（在工作车间 / 质检台 / 装柜），
       每张下面一行小字说明它在证明什么；其余收进「展开全部」。
       —— 客户默认只信前 3 张，第 4 张开始反而降效。
     ====================================================================== */
  var TOUR_PRIMARY = [
    ['Automated can & pouch filling', 'workshop-tin-line.webp', 'Lines are running — cans on the conveyor, powder in the hopper.'],
    ['Batch QC and sample retention', 'cert-qc-bench.webp', 'Every batch tested and a retained sample archived before it ships.'],
    ['Container loading', 'cert-container-loading.webp', 'We load ourselves — you see the pallets go into the box.'],
    ['Pouch filling line', 'workshop-pouch-machine.webp', 'Form-fill-seal, from film roll to sealed pouch.'],
    ['Scoop and sealing line', 'workshop-scoop-line.webp', 'Scoop dispensed, lid torqued, seal checked.'],
    ['Analytical laboratory', 'lab-instruments.webp', 'Moisture, protein and sieve checks on our own bench.'],
    ['R&D and sensory room', 'lab-rd-team.webp', 'Flavour samples before any batch is scheduled.'],
    ['Bulk raw material warehouse', 'warehouse-raw-materials.webp', 'Whey, soy and pea isolate in 25 kg sacks.'],
    ['Sample retention room', 'lab-retention-room.webp', 'Every batch kept for traceability.'],
    ['Packaging film store', 'warehouse-packaging-rolls.webp', 'Film and pouch stock on hand, not bought per order.'],
    ['Packaging format samples', 'packaging-materials-sample.webp', 'Tub, tin, pouch and sachet — all four in one room.']
  ];

  function renderTour() {
    var host = el('tour-grid');
    if (!host) return;
    if (!get('flags.showFactoryGallery', false)) {
      host.innerHTML = '<div class="sm:col-span-2 lg:col-span-3 text-center text-sm text-hbt-body p-8">'
        + esc(T('tour.empty', null, 'Facility photos are being collected. Request the latest photo pack with your quote.')) + '</div>';
      return;
    }
    host.innerHTML = TOUR_PRIMARY.map(function (it, i) {
      var rest = i >= 3 ? ' tour-rest' : '';
      return '<figure class="tour-item' + rest + ' border border-hbt-border rounded-xl overflow-hidden">'
        + '<img src="' + esc(asset('assets/img/' + it[1])) + '" alt="' + esc(T('tour.' + (i + 1) + '.title', null, it[0])) + '" class="w-full h-40 object-cover" loading="lazy">'
        + '<figcaption class="p-3 text-xs"><strong class="text-hbt-navy block">0' + (i + 1) + '. ' + esc(T('tour.' + (i + 1) + '.title', null, it[0])) + '</strong>'
        + (i < 3 ? '<span class="text-hbt-body/80 block mt-1 leading-snug">' + esc(T('tour.' + (i + 1) + '.caption', null, it[2])) + '</span>' : '')
        + '</figcaption></figure>';
    }).join('')
    + '<div class="sm:col-span-2 lg:col-span-3 text-center">'
    + '  <button type="button" class="tour-more text-xs font-bold text-hbt-green underline" data-action="tour-expand">' + esc(T('tour.more', { n: TOUR_PRIMARY.length }, 'Show all ' + TOUR_PRIMARY.length + ' photos')) + '</button>'
    + '</div>';
  }

  /* ======================================================================
     8. 询盘表单
     修正：
     - 原稿 submitRFQ 只往页面塞一段文本，什么都不发送，客户以为发出去了
     - 无校验、无隐私同意
     现在：本地校验 → mailto 打开邮件客户端 / WhatsApp 跳转，并明确告知用户
     ====================================================================== */
  function collectRFQ() {
    return {
      name: (el('rfq-name') || {}).value || '',
      company: (el('rfq-company') || {}).value || '',
      contact: (el('rfq-contact') || {}).value || '',
      market: (el('rfq-market') || {}).value || '',
      product: (el('rfq-product') || {}).value || '',
      tier: (el('rfq-tier') || {}).value || '',
      notes: (el('rfq-notes') || {}).value || ''
    };
  }

  function buildText(d) {
    return 'Enquiry — ' + get('company.shortName') + '\n'
      + 'Name: ' + d.name + '\n'
      + 'Company: ' + d.company + '\n'
      + 'Contact: ' + d.contact + '\n'
      + 'Target market: ' + d.market + '\n'
      + 'Product: ' + d.product + '\n'
      + 'Order type: ' + d.tier + '\n'
      + 'Notes: ' + (d.notes || '-');
  }

  function setStatus(msg, ok) {
    var box = el('rfq-status');
    if (!box) return;
    box.textContent = msg;
    box.className = 'mt-3 p-3.5 rounded-lg text-xs font-mono whitespace-pre-line border '
      + (ok ? 'bg-hbt-greenLight border-hbt-green text-hbt-navy'
            : 'bg-red-50 border-red-300 text-red-700');
    box.classList.remove('hidden');
  }

  function validate(d) {
    if (!d.name.trim()) return T('msg.err.name', null, 'Please enter your name.');
    if (!d.company.trim()) return T('msg.err.company', null, 'Please enter your company name.');
    if (!d.contact.trim()) return T('msg.err.contact', null, 'Please enter an email or WhatsApp number.');
    if (!d.market) return T('msg.err.market', null, 'Please select a target market.');
    var consent = el('rfq-consent');
    if (consent && !consent.checked) return T('msg.err.consent', null, 'Please tick the consent box so we can reply.');
    return '';
  }

  function bindForm() {
    var form = el('rfq-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = collectRFQ();
      var err = validate(d);
      if (err) { setStatus(err, false); return; }

      var subject = 'OEM enquiry — ' + d.company + ' (' + d.market + ')';
      var url = 'mailto:' + get('contact.email')
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(buildText(d));

      window.location.href = url;
      setStatus(T('msg.ok.email', { email: get('contact.email') }, 'Your email app should open with the enquiry filled in. If nothing happens, use the WhatsApp button or email us directly at ' + get('contact.email')), true);
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-action="wa-rfq"]')) return;
      var d = collectRFQ();
      var err = validate(d);
      if (err) { setStatus('Could not open your email app: ' + err + '. Please use WhatsApp or email us instead.', false); return; }
      var num = get('contact.whatsappNumber');
      if (!num) { setStatus(T('msg.err.nonumber', { email: get('contact.email') }, 'WhatsApp number is not configured yet. Please email ' + get('contact.email')), false); return; }
      window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(buildText(d)), '_blank', 'noopener');
      setStatus(T('msg.ok.whatsapp', null, 'WhatsApp opened in a new tab.'), true);
    });
  }

  /* ======================================================================
     9. 产品卡"索取样品"：把品类带进表单
     ====================================================================== */
  function bindQuickInquire() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-quick]');
      if (!btn) return;
      var title = btn.getAttribute('data-quick');
      var notes = el('rfq-notes');
      if (notes && !notes.value) notes.value = T('msg.interestPrefill', { title: title }, 'Interested in: ' + title + '.');
      var contact = el('contact');
      if (contact) contact.scrollIntoView({ behavior: 'smooth' });
      setTimeout(function () { if (el('rfq-name')) el('rfq-name').focus(); }, 450);
    });
  }

  /* ---------- 主视觉：图片已就位，无需额外处理 ---------- */
  function bindHeroVisual() {
    /* 保留挂载点：首屏图由静态 <img> 直接渲染 */
  }

  /* ======================================================================
     10. 语言切换器：hover/点击展开菜单，当前语言高亮
     ====================================================================== */
  function bindLangSwitch() {
    var wrap = document.querySelector('.lang-switch');
    if (!wrap) return;
    var btn = wrap.querySelector('.lang-btn');
    var menu = wrap.querySelector('.lang-menu');
    var cur = (window.I18N && window.I18N.lang) || 'en';
    var label = wrap.querySelector('.lang-current');
    if (label) label.textContent = cur.toUpperCase();
    wrap.querySelectorAll('.lang-item').forEach(function (a) {
      var on = a.getAttribute('data-lang') === cur;
      if (on) a.className += ' bg-hbt-greenLight font-bold text-hbt-green';
    });

    function close() { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); }
    function open() { menu.classList.remove('hidden'); btn.setAttribute('aria-expanded', 'true'); }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.classList.contains('hidden') ? open() : close();
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  /* ---------- 启动 ---------- */
  function boot() {
    hydrateConfig();
    if (window.i18nApply) window.i18nApply(document);
    bindLangSwitch();
    bindHeroVisual();
    renderProducts();
    renderStats();
    renderSteps();
    renderCapability();
    renderCerts();
    renderTour();
    bindFilters();
    bindDialogs();
    bindForm();
    bindQuickInquire();
  }

  // i18n 字典就绪后重新渲染一遍（字典可能晚于 DOMContentLoaded）
  document.addEventListener('i18n-ready', function () {
    if (window.i18nApply) window.i18nApply(document);
    renderProducts(); renderStats(); renderSteps(); renderCapability(); renderCerts(); renderTour();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

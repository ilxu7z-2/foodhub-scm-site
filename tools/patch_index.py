#!/usr/bin/env python3
"""patch_index.py — 为 index.html 注入 data-i18n 属性"""
from pathlib import Path

P = Path(__file__).resolve().parent.parent / "index.html"
s = P.read_text(encoding="utf-8")

RULES = [
    # ---- 导航 ----
    ('<a href="#products" class="hover:text-hbt-green transition py-2">Products</a>',
     '<a href="#products" class="hover:text-hbt-green transition py-2" data-i18n="nav.products">Products</a>'),
    ('<a href="#process" class="hover:text-hbt-green transition py-2">OEM Process</a>',
     '<a href="#process" class="hover:text-hbt-green transition py-2" data-i18n="nav.process">OEM Process</a>'),
    ('<a href="#facility" class="hover:text-hbt-green transition py-2">Facility</a>',
     '<a href="#facility" class="hover:text-hbt-green transition py-2" data-i18n="nav.facility">Facility</a>'),
    ('<a href="#certifications" class="hover:text-hbt-green transition py-2">Certifications</a>',
     '<a href="#certifications" class="hover:text-hbt-green transition py-2" data-i18n="nav.certifications">Certifications</a>'),
    ('<a href="#contact" class="hover:text-hbt-green transition py-2">Contact</a>',
     '<a href="#contact" class="hover:text-hbt-green transition py-2" data-i18n="nav.contact">Contact</a>'),
    ('<span>WhatsApp Us</span>', '<span data-i18n="nav.whatsapp">WhatsApp Us</span>'),
    ('aria-label="WhatsApp Us"', 'aria-label="WhatsApp Us" data-i18n="nav.whatsapp" data-i18n-attr="aria-label"'),

    # ---- 顶栏 ----
    ('<span>Powder Drink &amp; Protein OEM/ODM · Malaysia &amp; Vietnam</span>',
     '<span data-i18n="topbar.badge">Powder Drink &amp; Protein OEM/ODM · Malaysia &amp; Vietnam</span>'),

    # ---- 首屏 ----
    ('<span>ONE-STOP POWDER DRINK &amp; PROTEIN OEM / ODM</span>',
     '<span data-i18n="hero.kicker">ONE-STOP POWDER DRINK &amp; PROTEIN OEM / ODM</span>'),
    ('Custom protein powder &amp; instant drink manufacturing, from formula to shelf',
     '<span data-i18n="hero.title">Custom protein powder &amp; instant drink manufacturing, from formula to shelf</span>'),
    ('''            <p class="text-sm sm:text-base text-hbt-body leading-relaxed">
              We are a contract manufacturer of protein powders, meal replacements and instant powder
              drinks. You bring the brand and the market; we handle formulation, packaging format and
              export documentation. Every order is produced to your specification.
            </p>''',
     '''            <p class="text-sm sm:text-base text-hbt-body leading-relaxed" data-i18n="hero.body">
              We are a contract manufacturer of protein powders, meal replacements and instant powder
              drinks. You bring the brand and the market; we handle formulation, packaging format and
              export documentation. Every order is produced to your specification.
            </p>'''),
    ('<span class="px-3 py-1 rounded bg-white border border-hbt-border">ISO 22000 system</span>',
     '<span class="px-3 py-1 rounded bg-white border border-hbt-border" data-i18n="hero.badge.iso">ISO 22000 system</span>'),
    ('<span class="px-3 py-1 rounded bg-white border border-hbt-border">HACCP system</span>',
     '<span class="px-3 py-1 rounded bg-white border border-hbt-border" data-i18n="hero.badge.haccp">HACCP system</span>'),
    ('<span class="px-3 py-1 rounded bg-white border border-hbt-border">SC food production licence</span>',
     '<span class="px-3 py-1 rounded bg-white border border-hbt-border" data-i18n="hero.badge.sc">SC food production licence</span>'),
    ('<span class="px-3 py-1 rounded bg-white border border-hbt-border">GACC export registration</span>',
     '<span class="px-3 py-1 rounded bg-white border border-hbt-border" data-i18n="hero.badge.gacc">GACC export registration</span>'),
    ('Free sampling · <span data-config="business.sampleDays"></span>',
     '<span data-i18n="hero.freeSampling">Free sampling</span> · <span data-config="business.sampleDays"></span>'),
    ('Request samples &amp; quote <span aria-hidden="true">→</span>',
     '<span data-i18n="hero.cta.primary">Request samples &amp; quote</span> <span aria-hidden="true">→</span>'),
    ('                See product lines\n', '                <span data-i18n="hero.cta.secondary">See product lines</span>\n'),

    # ---- 首屏证据浮层 ----
    ('<span class="hero-proof-k">MOQ</span>', '<span class="hero-proof-k" data-i18n="hero.proof.moq">MOQ</span>'),
    ('<span class="hero-proof-k">Lead time</span>', '<span class="hero-proof-k" data-i18n="hero.proof.lead">Lead time</span>'),
    ('<span class="hero-proof-k">Certified systems</span>', '<span class="hero-proof-k" data-i18n="hero.proof.systems">Certified systems</span>'),
    ('<span data-config="business.leadTimeDays"></span>&nbsp;days',
     '<span data-config="business.leadTimeDays"></span>&nbsp;<span data-i18n="hero.proof.days">days</span>'),

    # ---- 产品区标题 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">What we can produce</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="products.kicker">What we can produce</span>'),
    ('Six production formats, formulated to your brief',
     '<span data-i18n="products.title">Six production formats, formulated to your brief</span>'),
    ('''We are a contract manufacturer, so there is no fixed catalogue — what follows is the format
          capability of our partner lines. Formula, flavour, protein level and packaging are set per
          order, from 100 cans.''',
     '''<span data-i18n="products.body">We are a contract manufacturer, so there is no fixed catalogue — what follows is the format
          capability of our partner lines. Formula, flavour, protein level and packaging are set per
          order, from 100 cans.</span>'''),

    # ---- 筛选按钮 ----
    ('>All (6)</button>', ' data-i18n="products.filter.all">All (6)</button>'),
    ('>Protein</button>', ' data-i18n="products.filter.protein">Protein</button>'),
    ('>Meal replacement</button>', ' data-i18n="products.filter.meal">Meal replacement</button>'),
    ('>Beverages &amp; bulk</button>', ' data-i18n="products.filter.beverage">Beverages &amp; bulk</button>'),

    # ---- 关于我们 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">About us</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="about.kicker">About us</span>'),
    ('A supply-chain partner built for private-label powder drinks',
     '<span data-i18n="about.title">A supply-chain partner built for private-label powder drinks</span>'),
    ('<span>Formulation and flavour development</span>',
     '<span data-i18n="about.bullet1">Formulation and flavour development</span>'),
    ('<span>Tub, can, pouch and stick formats</span>',
     '<span data-i18n="about.bullet2">Tub, can, pouch and stick formats</span>'),
    ('<span>Batch COA and export documentation</span>',
     '<span data-i18n="about.bullet3">Batch COA and export documentation</span>'),
    ('<span>Malaysia and Vietnam market coordination</span>',
     '<span data-i18n="about.bullet4">Malaysia and Vietnam market coordination</span>'),
    ('▶ Facility tour', '▶ <span data-i18n="about.facilityCta">Facility tour</span>'),
    ('See the lines we coordinate', '<span data-i18n="about.coverCaption">See the lines we coordinate</span>'),

    # ---- 流程 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">Turnkey Process</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="process.kicker">Turnkey Process</span>'),
    ('From brief to shipment in six steps',
     '<span data-i18n="process.title">From brief to shipment in six steps</span>'),

    # ---- 能力卡/选择区标题 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">Six-step OEM workflow</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="flow.kicker">Six-step OEM workflow</span>'),
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">TURNKEY PRIVATE LABEL</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="choice.kicker">TURNKEY PRIVATE LABEL</span>'),
    ('What you can choose', '<span data-i18n="choice.title">What you can choose</span>'),
    ('Format and flavour, decided before production',
     '<span data-i18n="flow.title">Format and flavour, decided before production</span>'),

    # ---- 证书区 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">Facility &amp; Certifications</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="certs.kicker">Facility &amp; Certifications</span>'),
    ('Quality systems and export compliance',
     '<span data-i18n="certs.title">Quality systems and export compliance</span>'),
    ('''Certificate copies and scope are shared with qualified buyers during the quotation stage.
            Certificate numbers and validity dates are published on this page only after the scanned
            originals are verified.''',
     '''<span data-i18n="certs.body">Certificate copies and scope are shared with qualified buyers during the quotation stage.
            Certificate numbers and validity dates are published on this page only after the scanned
            originals are verified.</span>'''),

    # ---- 联系区 ----
    ('<span class="text-hbt-green font-bold text-xs uppercase tracking-wider">Contact</span>',
     '<span class="text-hbt-green font-bold text-xs uppercase tracking-wider" data-i18n="contact.kicker">Contact</span>'),
    ('Request samples and a quotation',
     '<span data-i18n="contact.title">Request samples and a quotation</span>'),
    ('''Tell us the format, protein level and target market. We reply with formulation
                options, MOQ and a price range within one business day.''',
     '''<span data-i18n="contact.body">Tell us the format, protein level and target market. We reply with formulation
                options, MOQ and a price range within one business day.</span>'''),
    ('<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1">Address</div>',
     '<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1" data-i18n="contact.label.address">Address</div>'),
    ('<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1">WhatsApp / Phone</div>',
     '<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1" data-i18n="contact.label.phone">WhatsApp / Phone</div>'),
    ('<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1">Email</div>',
     '<div class="font-bold text-xs uppercase tracking-wider text-white/50 mb-1" data-i18n="contact.label.email">Email</div>'),

    # ---- 表单 ----
    ('Sample &amp; quotation request', '<span data-i18n="form.kicker">Sample &amp; quotation request</span>'),
    ('SAME-DAY FIRST REPLY', '<span data-i18n="form.badge">SAME-DAY FIRST REPLY</span>'),
    ('>Your name *</label>', ' data-i18n="form.name">Your name *</label>'),
    ('>Company *</label>', ' data-i18n="form.company">Company *</label>'),
    ('>Email or WhatsApp *</label>', ' data-i18n="form.contact">Email or WhatsApp *</label>'),
    ('>Target market *</label>', ' data-i18n="form.market">Target market *</label>'),
    ('>Select…</option>', ' data-i18n="form.marketPlaceholder">Select…</option>'),
    ('>Malaysia</option>', ' data-i18n="form.market.malaysia">Malaysia</option>'),
    ('>Vietnam</option>', ' data-i18n="form.market.vietnam">Vietnam</option>'),
    ('>Singapore</option>', ' data-i18n="form.market.singapore">Singapore</option>'),
    ('>Thailand</option>', ' data-i18n="form.market.thailand">Thailand</option>'),
    ('>Other (specify in notes)</option>', ' data-i18n="form.market.other">Other (specify in notes)</option>'),
    ('>Product interest</label>', ' data-i18n="form.interest">Product interest</label>'),
    ('>Whey / dual protein powder</option>', ' data-i18n="form.interest.whey">Whey / dual protein powder</option>'),
    ('>Soy / pea protein powder</option>', ' data-i18n="form.interest.plant">Soy / pea protein powder</option>'),
    ('>Meal replacement powder</option>', ' data-i18n="form.interest.meal">Meal replacement powder</option>'),
    ('>Instant soy milk / grain drink</option>', ' data-i18n="form.interest.soymilk">Instant soy milk / grain drink</option>'),
    ('>Sachet strips / bulk powder</option>', ' data-i18n="form.interest.sachet">Sachet strips / bulk powder</option>'),
    ('>Order type</label>', ' data-i18n="form.orderType">Order type</label>'),
    ('>Private label (stock can + custom label)</option>', ' data-i18n="form.orderType.private">Private label (stock can + custom label)</option>'),
    ('>Full ODM (custom formula + printed packaging)</option>', ' data-i18n="form.orderType.odm">Full ODM (custom formula + printed packaging)</option>'),
    ('>Bulk powder (15–25kg)</option>', ' data-i18n="form.orderType.bulk">Bulk powder (15–25kg)</option>'),
    ('>Not sure yet — need advice</option>', ' data-i18n="form.orderType.unsure">Not sure yet — need advice</option>'),
    ('>Notes</label>', ' data-i18n="form.notes">Notes</label>'),
    ('placeholder="name@company.com or +60 12 345 6789"',
     'placeholder="name@company.com or +60 12 345 6789" data-i18n="form.contactPlaceholder" data-i18n-attr="placeholder"'),
    ('placeholder="e.g. target retail price, flavour preferences, expected monthly volume"',
     'placeholder="e.g. target retail price, flavour preferences, expected monthly volume" data-i18n="form.notesPlaceholder" data-i18n-attr="placeholder"'),

    # ---- 页脚 ----
    ('<a href="index.html" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]">Home</a>',
     '<a href="index.html" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]" data-i18n="footer.home">Home</a>'),
    ('<a href="#products" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]">Products</a>',
     '<a href="#products" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]" data-i18n="footer.products">Products</a>'),
    ('<a href="#certifications" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]">Certifications</a>',
     '<a href="#certifications" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]" data-i18n="footer.certifications">Certifications</a>'),
    ('<a href="#contact" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]">Contact</a>',
     '<a href="#contact" class="hover:text-white py-2.5 inline-flex items-center min-h-[44px]" data-i18n="footer.contact">Contact</a>'),
    ('            © <span id="year"></span> <span data-config="company.nameEn"></span>. All rights reserved.\n            <div class="mt-1 text-[11px] text-white/40"><span data-config="company.nameZh"></span> 保留所有权利</div>',
     '            © <span id="year"></span> <span data-config="company.nameEn"></span>. <span data-i18n="footer.rights">All rights reserved.</span>\n            <div class="mt-1 text-[11px] text-white/40" data-lang-only="en"><span data-config="company.nameZh"></span> 保留所有权利</div>'),

    # ---- 弹窗 ----
    ('>Certificate</div>', ' data-i18n="certs.kicker">Certificate</div>'),
    ('>Facility tour</div>', ' data-i18n="about.facilityCta">Facility tour</div>'),
    ('Production lines and laboratory', '<span data-i18n="tour.modal.title">Production lines and laboratory</span>'),
]

missed = []
for old, new in RULES:
    if old in s:
        s = s.replace(old, new, 1)
    else:
        missed.append(old[:70])

P.write_text(s, encoding="utf-8")
print(f"应用 {len(RULES)-len(missed)}/{len(RULES)} 条")
if missed:
    print("未命中:")
    for m in missed:
        print("  -", m)

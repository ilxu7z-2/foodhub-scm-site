/**
 * i18n.js — 多语言加载器
 *
 * 设计要点：
 *  1. 语言由 <html lang="xx"> 决定，不由 URL 参数或 localStorage 决定。
 *     每个语言是独立静态目录（/ms/index.html），SEO 可分别收录。
 *  2. 字典按需 fetch，命中后写入 window.__I18N__，同时触发 i18n-ready 事件。
 *  3. app.js 在 i18n-ready 后才渲染；未就绪时先不渲染，避免闪英文。
 *  4. 支持 {placeholder} 插值。
 */
(function () {
  'use strict';

  var SUPPORTED = ['en', 'ms', 'th', 'vi'];
  var BASE = resolveBase();

  function resolveBase() {
    // 用运行中的 <script src> 反推 assets/js/ 的实际可达前缀
    // 例：/ms/index.html 里是 ../assets/js/i18n.js -> Base = ../assets/
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      var raw = all[i].getAttribute('src') || '';
      var idx = raw.indexOf('assets/js/i18n.js');
      if (idx > -1) return raw.slice(0, idx + 'assets/'.length);
    }
    return 'assets/';
  }

  function currentLang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase();
    return SUPPORTED.indexOf(l) > -1 ? l : 'en';
  }

  function interpolate(str, vars) {
    if (!vars) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }

  var dict = {};
  var lang = currentLang();

  window.I18N = {
    lang: lang,
    supported: SUPPORTED,
    /** 取词；未命中时回落到英文原文，再回落到 key 本身 */
    t: function (key, vars) {
      var v = dict[key];
      if (v === undefined || v === null || v === '') {
        if (window.__I18N_FALLBACK__) v = window.__I18N_FALLBACK__[key];
      }
      if (v === undefined || v === null) return key;
      return interpolate(v, vars);
    },
    ready: false,
    base: BASE
  };

  function loadDict(code) {
    return fetch(BASE + 'js/i18n/' + code + '.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(code + ': HTTP ' + r.status); return r.json(); });
  }

  function boot() {
    var requests = [loadDict(lang)];
    if (lang !== 'en') requests.push(loadDict('en').then(function (d) { window.__I18N_FALLBACK__ = d; return d; }));

    Promise.all(requests)
      .then(function (res) {
        dict = res[0];
        window.I18N.dict = dict;
        window.I18N.ready = true;
        document.documentElement.setAttribute('data-i18n-ready', '1');
        document.dispatchEvent(new CustomEvent('i18n-ready', { detail: { lang: lang } }));
      })
      .catch(function (err) {
        // 字典加载失败：回落英文，不阻塞渲染
        console.warn('[i18n] dictionary load failed:', err && err.message);
        if (lang !== 'en') {
          loadDict('en').then(function (d) {
            dict = d; window.__I18N_FALLBACK__ = d;
            window.I18N.dict = dict; window.I18N.ready = true;
            document.documentElement.setAttribute('data-i18n-ready', '1');
            document.dispatchEvent(new CustomEvent('i18n-ready', { detail: { lang: 'en', fallback: true } }));
          });
        } else {
          window.I18N.ready = true;
          document.documentElement.setAttribute('data-i18n-ready', '1');
          document.dispatchEvent(new CustomEvent('i18n-ready', { detail: { lang: 'en', fallback: true } }));
        }
      });
  }

  /** 填充 [data-i18n] 文本节点 */
  window.i18nApply = function (root) {
    (root || document).querySelectorAll('[data-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-i18n');
      var vars = node.getAttribute('data-i18n-vars');
      if (vars) { try { vars = JSON.parse(vars); } catch (e) { vars = null; } }
      var txt = window.I18N.t(key, vars);
      if (node.hasAttribute('data-i18n-attr')) {
        node.setAttribute(node.getAttribute('data-i18n-attr'), txt);
      } else if (node.hasAttribute('data-i18n-html')) {
        node.innerHTML = txt;
      } else {
        node.textContent = txt;
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

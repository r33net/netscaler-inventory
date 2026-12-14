/* NetScaler Inventory · © 2026 r33net.de · SPDX-License-Identifier: MIT */
/* Page frame for the self-hosted version: language, light/dark, header and the bar
   "Continue with this result". On r33net.de the site's own r33net.js does this job. */
(function () {
  'use strict';
  var root = document.documentElement;
  var LANG_KEY = 'paketrechner-lang', THEME_KEY = 'r33-theme';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v) { localStorage.setItem(k, v); } else { localStorage.removeItem(k); } } catch (e) { /* private mode */ } }

  // Language: ?lang=en, then the stored choice, then the browser
  var q = (location.search.match(/[?&]lang=(de|en)\b/) || [])[1];
  var lang = q || get(LANG_KEY) || ((navigator.language || '').toLowerCase().indexOf('de') === 0 ? 'de' : 'en');
  root.lang = lang === 'en' ? 'en' : 'de';

  // Theme: stored choice or the system setting
  function applyTheme() { var t = get(THEME_KEY); if (t === 'light' || t === 'dark') { root.setAttribute('data-theme', t); } else { root.removeAttribute('data-theme'); } }
  applyTheme();
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; }

  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="3" width="10" height="7" rx="2"/><rect x="3" y="22" width="8" height="7" rx="2"/><rect x="12" y="22" width="8" height="7" rx="2"/><rect x="21" y="22" width="8" height="7" rx="2"/><path d="M16 10v6M7 22v-6h18v6M16 16v6"/></svg>';

  function renderHead() {
    var h = document.getElementById('nsi-head');
    if (!h) { return; }
    var en = root.lang === 'en';
    var langBtn = h.querySelector('.nsi-lang');
    langBtn.textContent = en ? 'EN' : 'DE';
    langBtn.setAttribute('data-lang', en ? 'de' : 'en');
    langBtn.title = en ? 'Language: English – switch to German' : 'Sprache: Deutsch – auf Englisch umschalten';
    langBtn.setAttribute('aria-label', langBtn.title);
    var th = h.querySelector('.nsi-theme');
    th.innerHTML = isDark() ? SUN : MOON;
    th.title = en ? 'Switch light/dark' : 'Hell/Dunkel umschalten';
    th.setAttribute('aria-label', th.title);
  }

  function buildHead() {
    var h = document.createElement('header');
    h.className = 'nsi-head'; h.id = 'nsi-head';
    h.innerHTML = '<div class="nsi-wrap"><a class="nsi-brand" href="./">' + LOGO + '<span>NetScaler Inventory</span></a>' +
      '<div class="nsi-right"><span id="nsi-user"></span><button type="button" class="nsi-btn nsi-theme"></button><button type="button" class="nsi-btn nsi-lang"></button></div></div>';
    document.body.insertBefore(h, document.body.firstChild);
    h.querySelector('.nsi-theme').addEventListener('click', function () {
      set(THEME_KEY, isDark() ? 'light' : 'dark'); applyTheme(); renderHead();
    });
    // The language button only carries data-lang; app.js switches and stores the language.
    renderHead();
    new MutationObserver(renderHead).observe(root, { attributes: true, attributeFilter: ['lang'] });
  }

  // Bar "Continue with this result": links into the tools on r33net.de
  var bar = null;
  function ensureBar() {
    if (bar) { return bar; }
    var hero = document.querySelector('.hero');
    if (!hero) { return null; }
    bar = document.createElement('div');
    bar.className = 'nsi-next'; bar.hidden = true;
    hero.parentNode.insertBefore(bar, hero.nextSibling);
    return bar;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  window.R33 = {
    next: function (items) {
      var b = ensureBar();
      if (!b) { return; }
      var list = (items || []).filter(function (x) { return x && /^https:\/\//.test(x.href) && x.label; });
      b.hidden = !list.length;
      b.innerHTML = list.length ? '<span>' + (root.lang === 'en' ? 'Continue on r33net.de' : 'Weiter auf r33net.de') + '</span>' + list.map(function (x) {
        return '<a href="' + esc(x.href) + '" target="_blank" rel="noopener noreferrer">' + esc(x.label) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</a>';
      }).join('') : '';
    },
    count: function () { /* no usage statistics in the self-hosted version */ }
  };

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', buildHead); } else { buildHead(); }
})();

/* presenter-mode.js — classroom presentation HUD, text scale & keyboard section stepping.
 * Loaded on demand via page-modules.js when Classroom Presentation Mode is enabled.
 * Builds on data-classroom-presentation from assets/js/theme-registry.js. */
(function (root) {
  'use strict';
  if (root.ClassroomOSPresenter) return;

  var doc = root.document;
  var script = doc && doc.currentScript;
  var SCALE_KEY = 'classroomos:presenter-scale';
  var PRESENTATION_KEY = 'classroomos-presentation';
  var SCALES = [0.9, 1.0, 1.12, 1.25, 1.38];

  var hud = null;
  var sections = [];
  var activeIndex = 0;
  var currentScale = 1.0;
  var scrollTick = 0;
  var boundScroll = null;
  var boundKey = null;

  function ensureStyles() {
    if (!doc || !doc.head || doc.getElementById('presenter-mode-styles')) return;
    var link = doc.createElement('link');
    link.id = 'presenter-mode-styles';
    link.rel = 'stylesheet';
    link.href = script && script.src
      ? new URL('../css/components/presenter-mode.css', script.src).href
      : '/assets/css/components/presenter-mode.css';
    doc.head.appendChild(link);
  }

  function cleanText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function clipTitle(text, max) {
    var clean = cleanText(text);
    if (!clean) return '';
    return clean.length > (max || 48) ? clean.slice(0, (max || 48) - 1) + '…' : clean;
  }

  function isHiddenNode(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return true;
    if (el.closest('[hidden], [aria-hidden="true"], dialog:not([open]), .nav-settings-panel, [data-no-print], [data-presenter-hud], footer, .site-footer')) return true;
    if (typeof root.getComputedStyle === 'function') {
      try {
        var cs = root.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return true;
      } catch (_) {}
    }
    return false;
  }

  function headingFor(el) {
    if (/^H[1-4]$/.test(el.tagName)) return clipTitle(el.textContent);
    var h = el.querySelector && el.querySelector('h1, h2, h3');
    return h ? clipTitle(h.textContent) : clipTitle(el.getAttribute('aria-label') || '');
  }

  function collectSections(scope) {
    var container = scope || (doc && (doc.querySelector('main') || doc.body));
    if (!container || !container.querySelectorAll) return [];

    var candidates = Array.prototype.slice.call(
      container.querySelectorAll('section, .lesson-section, .content-section, article > section, h2')
    );
    var selected = [];

    candidates.forEach(function (el) {
      if (isHiddenNode(el)) return;
      if (el.tagName === 'H2') {
        var parentSection = el.closest('section, .lesson-section, .content-section');
        if (parentSection && selected.some(function (entry) { return entry.el === parentSection; })) return;
      } else {
        // Avoid adding both an outer section and its inner sub-sections when an outer section already covers it,
        // unless the outer element wraps almost the entire page (> 1800px / contains multiple section children).
        var childSections = el.querySelectorAll('section, .lesson-section, .content-section').length;
        if (childSections > 1) return;
        if (selected.some(function (entry) { return entry.el.contains(el) || el.contains(entry.el); })) return;
      }
      var title = headingFor(el) || ('Section ' + (selected.length + 1));
      selected.push({ el: el, title: title });
    });

    if (!selected.length) {
      var h1 = container.querySelector('h1');
      if (h1 && !isHiddenNode(h1)) selected.push({ el: h1, title: clipTitle(h1.textContent) || 'Overview' });
    }
    return selected;
  }

  function isActive() {
    return Boolean(doc && doc.documentElement.hasAttribute('data-classroom-presentation'));
  }

  function readStoredScale() {
    try {
      var raw = parseFloat(root.sessionStorage && root.sessionStorage.getItem(SCALE_KEY));
      if (isFinite(raw) && raw >= 0.85 && raw <= 1.5) return raw;
    } catch (_) {}
    return 1.0;
  }

  function setScale(nextScale) {
    var num = Number(nextScale);
    if (!isFinite(num)) num = 1.0;
    num = Math.max(SCALES[0], Math.min(SCALES[SCALES.length - 1], Math.round(num * 100) / 100));
    currentScale = num;
    if (doc && doc.documentElement) {
      doc.documentElement.style.setProperty('--presenter-scale', String(num));
    }
    try { root.sessionStorage && root.sessionStorage.setItem(SCALE_KEY, String(num)); } catch (_) {}
    updateHud();
    return num;
  }

  function getScale() {
    return currentScale;
  }

  function bumpScale(delta) {
    var bestIdx = 0;
    var bestDist = Infinity;
    SCALES.forEach(function (val, i) {
      var dist = Math.abs(val - currentScale);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    });
    var nextIdx = Math.max(0, Math.min(SCALES.length - 1, bestIdx + delta));
    return setScale(SCALES[nextIdx]);
  }

  function setPresentationEnabled(on) {
    if (root.ClassroomOSThemeRegistry && typeof root.ClassroomOSThemeRegistry.setPresentation === 'function') {
      root.ClassroomOSThemeRegistry.setPresentation(on);
      return;
    }
    try { root.localStorage.setItem(PRESENTATION_KEY, on ? 'on' : 'off'); } catch (_) {}
    if (doc) {
      doc.documentElement.toggleAttribute('data-classroom-presentation', Boolean(on));
      root.dispatchEvent(new CustomEvent('classroomos:presentationchange', { detail: { enabled: Boolean(on) } }));
    }
  }

  function clearActiveHighlight() {
    if (!doc) return;
    doc.querySelectorAll('[data-presenter-active]').forEach(function (el) {
      el.removeAttribute('data-presenter-active');
    });
  }

  function markSectionAttributes(list) {
    list.forEach(function (item) {
      if (item.el && item.el.setAttribute) item.el.setAttribute('data-presenter-section', '');
    });
  }

  function announce(msg) {
    if (!hud) return;
    var sr = hud.querySelector('.presenter-hud__sr');
    if (sr) sr.textContent = msg;
  }

  function updateHud() {
    if (!hud) return;
    var total = sections.length;
    var prevBtn = hud.querySelector('[data-presenter-action="prev"]');
    var nextBtn = hud.querySelector('[data-presenter-action="next"]');
    var smallerBtn = hud.querySelector('[data-presenter-action="smaller"]');
    var largerBtn = hud.querySelector('[data-presenter-action="larger"]');
    var label = hud.querySelector('.presenter-hud__label');

    if (prevBtn) prevBtn.disabled = total <= 1 || activeIndex <= 0;
    if (nextBtn) nextBtn.disabled = total <= 1 || activeIndex >= total - 1;
    if (smallerBtn) smallerBtn.disabled = currentScale <= SCALES[0] + 0.001;
    if (largerBtn) largerBtn.disabled = currentScale >= SCALES[SCALES.length - 1] - 0.001;

    if (label) {
      if (!total) {
        label.textContent = 'Presenter mode';
        label.title = 'Presenter mode';
      } else {
        var cur = sections[activeIndex] || sections[0];
        var txt = (activeIndex + 1) + ' / ' + total + (cur && cur.title ? ' · ' + cur.title : '');
        label.textContent = txt;
        label.title = txt;
      }
    }
  }

  function step(delta, opts) {
    if (!sections.length) refresh();
    if (!sections.length) return -1;
    var next = Math.max(0, Math.min(sections.length - 1, activeIndex + delta));
    activeIndex = next;
    clearActiveHighlight();
    var target = sections[next];
    if (target && target.el) {
      target.el.setAttribute('data-presenter-active', '');
      var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!opts || opts.scroll !== false) {
        if (typeof target.el.scrollIntoView === 'function') {
          target.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
      }
      announce('Section ' + (next + 1) + ' of ' + sections.length + ': ' + target.title);
    }
    updateHud();
    return next;
  }

  function syncActiveFromScroll() {
    if (!sections.length || !isActive()) return;
    var markerY = (root.innerHeight || 720) * 0.28;
    var best = 0;
    sections.forEach(function (item, idx) {
      if (!item.el || !item.el.getBoundingClientRect) return;
      var top = item.el.getBoundingClientRect().top;
      if (top <= markerY) best = idx;
    });
    if (best !== activeIndex) {
      activeIndex = best;
      updateHud();
    }
  }

  function isElementVisible(el) {
    if (!el || el.hidden) return false;
    if (typeof root.getComputedStyle === 'function') {
      try {
        var cs = root.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      } catch (_) {}
    }
    return typeof el.getClientRects !== 'function' || el.getClientRects().length > 0;
  }

  function hasOverlayOpen() {
    if (!doc) return false;
    if (doc.fullscreenElement || doc.webkitFullscreenElement) return true;
    if (doc.querySelector('.plb-open, .sp-pseudo, .nav-settings.is-open, .nav-mobile.is-open, .lesson-print-menu:not([hidden]), .memory-sheet__menu:not([hidden])')) {
      return true;
    }
    var dialogs = doc.querySelectorAll('dialog[open], [role="dialog"]:not([hidden])');
    for (var i = 0; i < dialogs.length; i++) {
      if (isElementVisible(dialogs[i])) return true;
    }
    return false;
  }

  function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    if (target.isContentEditable) return true;
    return /^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(target.tagName);
  }

  function shouldHandleKey(e) {
    if (!isActive() || !e) return false;
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    if (isEditableTarget(e.target)) return false;
    if (hasOverlayOpen()) return false;
    return true;
  }

  function handleKeyDown(e) {
    if (!shouldHandleKey(e)) return;
    if (e.key === 'PageDown' || e.key === ']') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'PageUp' || e.key === '[') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setPresentationEnabled(false);
    }
  }

  function handleScroll() {
    if (scrollTick) return;
    scrollTick = (root.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); })(function () {
      scrollTick = 0;
      syncActiveFromScroll();
    });
  }

  function buildHud() {
    if (!doc || !doc.body || hud) return;
    hud = doc.createElement('div');
    hud.className = 'presenter-hud';
    hud.setAttribute('data-presenter-hud', '');
    hud.setAttribute('data-no-print', '');
    hud.setAttribute('data-memory-ignore', '');
    hud.setAttribute('role', 'region');
    hud.setAttribute('aria-label', 'Presentation controls');

    hud.innerHTML =
      '<button type="button" class="presenter-hud__btn" data-presenter-action="prev" aria-label="Previous section" title="Previous section ([ or PageUp)">&larr;</button>' +
      '<span class="presenter-hud__label">Presenter mode</span>' +
      '<button type="button" class="presenter-hud__btn" data-presenter-action="next" aria-label="Next section" title="Next section (] or PageDown)">&rarr;</button>' +
      '<span class="presenter-hud__divider" aria-hidden="true"></span>' +
      '<button type="button" class="presenter-hud__btn" data-presenter-action="smaller" aria-label="Decrease presentation text size" title="Smaller text">Aa&minus;</button>' +
      '<button type="button" class="presenter-hud__btn" data-presenter-action="larger" aria-label="Increase presentation text size" title="Larger text">Aa+</button>' +
      '<button type="button" class="presenter-hud__btn presenter-hud__btn--exit" data-presenter-action="exit" aria-label="Exit presenter mode" title="Exit presenter mode (Esc)">Exit</button>' +
      '<span class="presenter-hud__sr" aria-live="polite"></span>';

    hud.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-presenter-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-presenter-action');
      if (action === 'prev') step(-1);
      else if (action === 'next') step(1);
      else if (action === 'smaller') bumpScale(-1);
      else if (action === 'larger') bumpScale(1);
      else if (action === 'exit') setPresentationEnabled(false);
    });

    doc.body.appendChild(hud);
    updateHud();
  }

  function refresh() {
    sections = collectSections();
    markSectionAttributes(sections);
    if (activeIndex >= sections.length) activeIndex = Math.max(0, sections.length - 1);
    updateHud();
    return sections.length;
  }

  function mount() {
    if (!doc || !isActive()) return;
    ensureStyles();
    setScale(readStoredScale());
    refresh();
    buildHud();
    if (!boundScroll) {
      boundScroll = handleScroll;
      root.addEventListener('scroll', boundScroll, { passive: true, capture: true });
    }
    if (!boundKey) {
      boundKey = handleKeyDown;
      doc.addEventListener('keydown', boundKey);
    }
  }

  function destroy() {
    if (scrollTick && root.cancelAnimationFrame) root.cancelAnimationFrame(scrollTick);
    scrollTick = 0;
    if (boundScroll) {
      root.removeEventListener('scroll', boundScroll, { capture: true });
      boundScroll = null;
    }
    if (boundKey && doc) {
      doc.removeEventListener('keydown', boundKey);
      boundKey = null;
    }
    if (hud) {
      hud.remove();
      hud = null;
    }
    clearActiveHighlight();
    if (doc && doc.documentElement) {
      doc.documentElement.style.removeProperty('--presenter-scale');
    }
  }

  function syncState() {
    if (isActive()) mount();
    else destroy();
  }

  if (doc) {
    root.addEventListener('classroomos:presentationchange', syncState);
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', syncState, { once: true });
    else syncState();
  }

  root.ClassroomOSPresenter = {
    SCALES: SCALES,
    collectSections: collectSections,
    step: step,
    setScale: setScale,
    getScale: getScale,
    isActive: isActive,
    shouldHandleKey: shouldHandleKey,
    refresh: refresh,
    destroy: destroy
  };
}(typeof window !== 'undefined' ? window : globalThis));

/* nav-mobile.js — shared nav controls + universal lighting settings */
(function () {
  var navCurrentScript = document.currentScript || document.querySelector('script[src*="nav-mobile.js"]');
  var navScriptBase = navCurrentScript ? navCurrentScript.src : '/assets/js/nav-mobile.js';

  // Restore before shared chrome is constructed; OS preferences remain authoritative.
  var GLASS_PREF = "classroomos-reduce-transparency";
  try {
    if (localStorage.getItem(GLASS_PREF) === "true") {
      document.documentElement.dataset.reduceTransparency = "true";
    }
  } catch (_) {}

  function ensureClassroomRangeSkin() {
    if (window.ClassroomOSRangeSkin) {
      if (!window.__classroomosRangeObserver) window.ClassroomOSRangeSkin();
      return;
    }

    var STYLE_ID = "classroomos-range-style";
    var LEGACY_STYLE_ID = "classroomos-kawaii-range-style";
    var RANGE_SELECTOR = 'input[type="range"]';
    var RANGE_CLASS = "cos-range";
    var LEGACY_RANGE_CLASS = "cos-kawaii-range";

    function injectStyle() {
      var legacy = document.getElementById(LEGACY_STYLE_ID);
      if (legacy) legacy.remove();
      if (window.__classroomosKawaiiRangeObserver) {
        window.__classroomosKawaiiRangeObserver.disconnect();
        window.__classroomosKawaiiRangeObserver = null;
      }
      if (document.getElementById(STYLE_ID)) return;

      var style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent =
        'input[type="range"].' + RANGE_CLASS + '{' +
          '--cos-range-accent:#0071e3;' +
          '--cos-range-progress:0%;' +
          '--cos-range-track:rgba(125,136,154,0.24);' +
          '--cos-range-track-border:rgba(125,136,154,0.28);' +
          '--cos-range-thumb-surface:var(--surface-elevated,var(--white,#fff));' +
          'appearance:none;-webkit-appearance:none;accent-color:var(--cos-range-accent);' +
          'display:block;width:100%;max-width:100%;min-width:0;height:28px;padding:0;border:0;background:transparent;' +
          'border-radius:999px;cursor:pointer;color:var(--cos-range-accent);touch-action:pan-y;' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + ':focus{outline:none;}' +
        'input[type="range"].' + RANGE_CLASS + ':focus-visible{' +
          'outline:2px solid var(--focus-ring,rgba(0,113,227,0.34));outline-offset:3px;' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + '::-webkit-slider-runnable-track{' +
          'height:8px;border:1px solid var(--cos-range-track-border);border-radius:999px;' +
          'background:linear-gradient(90deg,var(--cos-range-accent) 0 var(--cos-range-progress),var(--cos-range-track) var(--cos-range-progress) 100%);' +
          'box-shadow:inset 0 1px 1px rgba(15,23,42,0.08);' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + '::-webkit-slider-thumb{' +
          '-webkit-appearance:none;appearance:none;width:20px;height:20px;margin-top:-7px;border-radius:50%;' +
          'border:3px solid var(--cos-range-thumb-surface);' +
          'background:linear-gradient(180deg,color-mix(in srgb,var(--cos-range-accent) 72%,#fff),var(--cos-range-accent));' +
          'box-shadow:0 2px 7px rgba(15,23,42,0.22),0 0 0 1px color-mix(in srgb,var(--cos-range-accent) 40%,#1d1d1f);' +
          'transition:transform 120ms ease,box-shadow 120ms ease;' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + ':hover::-webkit-slider-thumb,' +
        'input[type="range"].' + RANGE_CLASS + ':focus-visible::-webkit-slider-thumb{' +
          'transform:scale(1.08);box-shadow:0 3px 10px rgba(15,23,42,0.26),0 0 0 4px color-mix(in srgb,var(--cos-range-accent) 16%,transparent);' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + ':active::-webkit-slider-thumb{transform:scale(0.96);}' +
        'input[type="range"].' + RANGE_CLASS + '::-moz-range-track{' +
          'height:8px;border:1px solid var(--cos-range-track-border);border-radius:999px;' +
          'background:var(--cos-range-track);box-shadow:inset 0 1px 1px rgba(15,23,42,0.08);' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + '::-moz-range-progress{' +
          'height:8px;border-radius:999px;background:var(--cos-range-accent);' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + '::-moz-range-thumb{' +
          'appearance:none;width:20px;height:20px;border-radius:50%;border:3px solid var(--cos-range-thumb-surface);' +
          'background:linear-gradient(180deg,color-mix(in srgb,var(--cos-range-accent) 72%,#fff),var(--cos-range-accent));' +
          'box-shadow:0 2px 7px rgba(15,23,42,0.22),0 0 0 1px color-mix(in srgb,var(--cos-range-accent) 40%,#1d1d1f);' +
          'transition:transform 120ms ease,box-shadow 120ms ease;' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + ':hover::-moz-range-thumb,' +
        'input[type="range"].' + RANGE_CLASS + ':focus-visible::-moz-range-thumb{' +
          'transform:scale(1.08);box-shadow:0 3px 10px rgba(15,23,42,0.26),0 0 0 4px color-mix(in srgb,var(--cos-range-accent) 16%,transparent);' +
        '}' +
        'input[type="range"].' + RANGE_CLASS + ':disabled{' +
          'cursor:not-allowed;opacity:0.52;filter:saturate(0.6);' +
        '}' +
        '[data-lighting="night"] input[type="range"].' + RANGE_CLASS + ',' +
        '[data-theme="night"] input[type="range"].' + RANGE_CLASS + '{' +
          '--cos-range-track:rgba(155,168,190,0.22);' +
          '--cos-range-track-border:rgba(155,168,190,0.25);' +
        '}' +
        '@media (prefers-reduced-motion:reduce){' +
          'input[type="range"].' + RANGE_CLASS + '::-webkit-slider-thumb,' +
          'input[type="range"].' + RANGE_CLASS + '::-moz-range-thumb{transition:none;}' +
        '}';
      document.head.appendChild(style);
    }

    function getInlineAccent(slider) {
      var explicit = slider.getAttribute("data-range-accent");
      var inlineAccent = slider.style.getPropertyValue("accent-color") || slider.style.accentColor;
      var inlineColor = slider.style.getPropertyValue("color") || slider.style.color;

      if (explicit) return explicit;
      if (inlineAccent && inlineAccent !== "auto") {
        return inlineAccent.toLowerCase() === "currentcolor" && inlineColor ? inlineColor : inlineAccent;
      }
      return inlineColor || "";
    }

    function isVerticalRange(slider) {
      var writingMode = "";
      if (window.getComputedStyle) {
        writingMode = window.getComputedStyle(slider).writingMode || "";
      }
      return slider.getAttribute("orient") === "vertical" || writingMode.indexOf("vertical") === 0;
    }

    function syncSlider(slider, vertical) {
      if (!slider || slider.dataset.rangeSkin === "native") return;

      slider.classList.remove(LEGACY_RANGE_CLASS);
      if (vertical ?? isVerticalRange(slider)) {
        slider.classList.remove(RANGE_CLASS);
        slider.style.removeProperty("--base");
        slider.style.removeProperty("--light");
        slider.style.removeProperty("--lighter");
        slider.style.removeProperty("--dark");
        slider.style.removeProperty("--transparent");
        slider.style.removeProperty("--cos-range-progress");
        return;
      }

      slider.classList.add(RANGE_CLASS);

      slider.style.removeProperty("--base");
      slider.style.removeProperty("--light");
      slider.style.removeProperty("--lighter");
      slider.style.removeProperty("--dark");
      slider.style.removeProperty("--transparent");

      var accent = getInlineAccent(slider);
      if (accent) slider.style.setProperty("--cos-range-accent", accent);

      updateProgress(slider);
      if (!slider.dataset.cosRangeBound) {
        slider.dataset.cosRangeBound = "true";
        slider.addEventListener("input", function () { if (slider.classList.contains(RANGE_CLASS)) updateProgress(slider); });
        slider.addEventListener("change", function () { if (slider.classList.contains(RANGE_CLASS)) updateProgress(slider); });
      }
    }

    function updateProgress(slider) {
      var min = parseFloat(slider.min);
      var max = parseFloat(slider.max);
      var value = parseFloat(slider.value);
      if (!isFinite(min)) min = 0;
      if (!isFinite(max)) max = 100;
      if (!isFinite(value)) value = min;

      var percent = max === min ? 0 : ((value - min) / (max - min)) * 100;
      percent = Math.max(0, Math.min(100, percent));
      slider.style.setProperty("--cos-range-progress", percent.toFixed(3) + "%");
    }

    // Read writing modes before changing any styles. One mutation batch can
    // contain the same slider many times when a mixer or inspector is rebuilt.
    function syncRanges(sliders) {
      var list = Array.from(sliders);
      var vertical = list.map(isVerticalRange);
      list.forEach(function (slider, i) { syncSlider(slider, vertical[i]); });
    }

    function applyToRoot(root) {
      syncRanges(root.querySelectorAll(RANGE_SELECTOR));
    }

    window.ClassroomOSRangeSkin = function () {
      injectStyle();
      applyToRoot(document);
    };
    window.ClassroomOSKawaiiRangeSkin = window.ClassroomOSRangeSkin;

    window.ClassroomOSRangeSkin();

    if (!window.__classroomosRangeObserver) {
      window.__classroomosRangeObserver = new MutationObserver(function (mutations) {
        var sliders = new Set();
        mutations.forEach(function (mutation) {
          if (mutation.type === 'attributes') {
            if (mutation.target.isConnected && mutation.target.matches(RANGE_SELECTOR)) sliders.add(mutation.target);
            return;
          }
          mutation.addedNodes.forEach(function (node) {
            if (node.nodeType !== 1 || !node.isConnected) return;
            if (node.matches(RANGE_SELECTOR)) sliders.add(node);
            if (node.childElementCount) node.querySelectorAll(RANGE_SELECTOR).forEach(function (input) { sliders.add(input); });
          });
        });
        if (sliders.size) syncRanges(sliders);
      });

      window.__classroomosRangeObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["value", "min", "max", "data-range-accent"]
      });
    }

    // Lighting is handled by the theme selectors in the injected stylesheet.
  }

  ensureClassroomRangeSkin();

  function injectNavA11yStyles() {
    if (document.getElementById("classroomos-nav-a11y")) return;
    var style = document.createElement("style");
    style.id = "classroomos-nav-a11y";
    style.textContent =
      '.nav-search { position: relative; display: inline-flex; align-items: center; }' +
      '.nav-music { position: relative; display: inline-flex; align-items: center; margin-left: 0.35rem; }' +
      '.nav-music-btn { min-width: 2.25rem; min-height: 2.25rem; padding: 0.38rem !important; justify-content: center; }' +
      /* In the open phone menu there is room for the word; in the header it is an icon. */
      '.nav-music-text { display: none; }' +
      'html body .site-header .site-nav.is-open :is(.nav-music-text, .nav-whiteboard-text) { display: inline; }' +
      'html body .site-nav.is-open .nav-dd-trigger .nav-dd-caret { display: inline-flex; font-size: 1.15rem; }' +
      'html body .site-nav.is-open :is(.nav-music-btn, .nav-whiteboard-btn) { min-height: 2.75rem !important; padding-inline: 1rem !important; gap: 0.55rem; font-size: 0.9rem; }' +
      '@media (max-width: 1280px) { .nav-wrap > .nav-music { order: 1; } }' +
      '.nav-search-btn { display: inline-flex; align-items: center; gap: 0.35rem; min-height: 1.75rem; padding: 0.18rem 0.55rem 0.18rem 0.5rem; border: 1px solid var(--control-border, color-mix(in srgb, var(--line, rgba(125,136,154,0.3)) 70%, rgba(255, 255, 255, 0.88))); border-radius: 999px; background: var(--surface-1, rgba(255, 255, 255, 0.65)); color: var(--nav-ink-strong, var(--text, #1d1d1f)); font: inherit; font-size: 0.72rem; font-weight: 600; cursor: pointer; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); transition: color 160ms ease, background 160ms ease, border-color 160ms ease, transform 160ms ease; }' +
      '.nav-search-btn:hover { border-color: color-mix(in srgb, var(--theme-accent, #007aff) 42%, rgba(255, 255, 255, 0.76)); background: var(--surface-2, rgba(255, 255, 255, 0.85)); transform: translateY(-1px); }' +
      '.nav-search-btn:focus-visible, .nav-settings-toggle:focus-visible, .nav-settings-close:focus-visible, .site-nav a:focus-visible, .nav-mode-pill:focus-visible, .nav-tone-pill:focus-visible, .nav-theme-chip:focus-visible {' +
        'outline: 2px solid var(--theme-accent, #007aff); outline-offset: 2px;' +
      '}' +
      '.nav-search-btn .nav-search-kbd { font-family: inherit; font-size: 0.62rem; padding: 0.05rem 0.28rem; border-radius: 4px; background: rgba(125, 136, 154, 0.16); border: 1px solid rgba(125, 136, 154, 0.24); color: inherit; opacity: 0.75; line-height: 1; }' +
      '@media (min-width: 1121px) and (max-width: 1330px) { .nav-search-btn { min-width: 2.25rem !important; min-height: 2.25rem !important; padding: 0.38rem !important; justify-content: center; } .nav-search-btn .nav-search-text, .nav-search-btn .nav-search-kbd { display: none !important; } .site-nav a { padding-left: 0.4rem; padding-right: 0.4rem; } .site-nav ul { gap: 0.05rem; } }' +
      '@media (max-width: 720px), (orientation: landscape) and (max-height: 500px) { .nav-search-btn { min-width: 2.25rem !important; min-height: 2.25rem !important; padding: 0.38rem !important; justify-content: center; } .nav-search-btn .nav-search-text, .nav-search-btn .nav-search-kbd { display: none !important; } }' +
      /* Responsive grid for theme/canvas chips */
      '.nav-theme-grid, .nav-canvas-grid {' +
        'display: grid;' +
        'grid-template-columns: 1fr; /* Single column on narrow screens */' +
        'gap: 0.4rem;' +
      '}' +
      '@media (min-width: 420px) {' +
        '.nav-theme-grid, .nav-canvas-grid { grid-template-columns: 1fr 1fr; } /* Two columns on wider screens */' +
      '}' +
      '.nav-theme-chip.is-active .nav-theme-swatch::after {' +
        'content: "\\2713"; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,0.8), 0 0 1px rgba(0,0,0,0.9); font-weight: 800; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; font-size: 0.85em; position: relative; z-index: 2;' +
        'animation: cosThemePop 0.25s cubic-bezier(0.34, 1.2, 0.64, 1) forwards;' +
      '}' +
      '@keyframes cosThemePop { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }' +
      '.nav-auto-note {' +
        'display: none; margin: 0.45rem 0 0.1rem; padding: 0.42rem 0.72rem;' +
        'background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.28);' +
        'border-radius: 8px; font-size: 0.77rem; line-height: 1.5;' +
        'color: var(--theme-accent, #92400e);' +
      '}' +
      '[data-theme="night"] .nav-auto-note, [data-lighting="night"] .nav-auto-note { color: #fcd34d; }' +
      '.nav-auto-note.is-visible { display: block; }' +
      '.nav-theme-chip[aria-disabled="true"], .nav-tone-pill[aria-disabled="true"] { cursor: not-allowed; }' +
      /* Keep shared chrome readable across page styles, laptop widths and zoom. */
      'html body .site-header .nav-wrap { column-gap: clamp(0.4rem, 0.8vw, 0.7rem); }' +
      'html body .site-header .brand { gap: 0.35rem; }' +
      '@media (min-width: 1281px) { html body .site-header .site-nav { flex: 1 0 auto; } html body .site-header .nav-wrap > :is(.nav-search, .nav-music, .nav-whiteboard, .nav-settings) { flex-shrink: 0; } }' +
      '@media (max-width: 900px) { .nav-whiteboard-text, .nav-whiteboard-btn .nav-search-kbd { display: none; } }' +
      '@media (min-width: 1281px) and (max-width: 1700px) { html body .site-header .home-brand-prefix { display: none; } }' +
      'html body .nav-settings-panel { position: fixed !important; top: var(--nav-settings-top, 4rem) !important; right: var(--nav-settings-right, 1rem) !important; left: auto !important; bottom: auto !important; width: min(480px, calc(100vw - 1.5rem)) !important; max-height: var(--nav-settings-max-height, calc(100dvh - 5rem)) !important; box-sizing: border-box; overflow-x: hidden; overflow-y: auto; scrollbar-gutter: stable; }' +
      '.nav-settings-panel[hidden] { display: none !important; }' +
      '.nav-settings-panel { max-height: min(82vh, 680px); overflow-y: auto; overscroll-behavior: contain; }' +
      '.nav-settings-close {' +
        'display: inline-flex; align-items: center; justify-content: center; position: absolute; z-index: 2; top: 0.75rem; right: 0.75rem;' +
        'width: 2.5rem; height: 2.5rem; padding: 0; border: 1px solid var(--line, rgba(125,136,154,.3));' +
        'border-radius: 999px; background: var(--surface-2, rgba(255,255,255,.72)); color: var(--text, #1d1d1f);' +
        'font: inherit; font-size: 1.35rem; line-height: 1; cursor: pointer;' +
      '}' +
      '.nav-settings-head { position: relative; padding-right: 3rem; }' +
      '@media (max-width: 1280px) {' +
        '.nav-settings {' +
          'position: relative !important; order: 1; flex: 0 0 auto; min-width: 0; margin-left: auto !important;' +
        '}' +
        '.nav-settings-toggle {' +
          'width: auto !important; min-width: 2.75rem; min-height: 2.75rem; margin: 0 !important;' +
          'justify-content: center !important; white-space: nowrap;' +
        '}' +
        '.nav-settings-panel {' +
          'position: fixed !important; top: var(--nav-settings-top, 4rem) !important;' +
          'right: var(--nav-settings-right, 1rem) !important; left: auto !important; bottom: auto !important;' +
          'width: min(440px, calc(100vw - 1.5rem)) !important;' +
          'max-height: var(--nav-settings-max-height, calc(100dvh - 5rem)) !important;' +
          'margin: 0 !important; overflow-x: hidden !important; overflow-y: auto !important;' +
          'overscroll-behavior: contain; -webkit-overflow-scrolling: touch;' +
        '}' +
        '.site-nav {' +
          'transition: max-height 0.3s ease, opacity 0.3s ease, padding 0.3s ease, visibility 0s 0.3s;' +
        '}' +
        '.site-nav.is-open {' +
          'transition: max-height 0.3s ease, opacity 0.3s ease, padding 0.3s ease, visibility 0s 0s;' +
        '}' +
      '}' +
      '@media (max-width: 680px), (orientation: landscape) and (max-height: 500px) {' +
        '.nav-settings-toggle > span:not(.nav-settings-status) { display: none !important; }' +
        '.nav-settings-panel {' +
          'top: var(--nav-settings-top, 4rem) !important;' +
          'right: max(0.75rem, env(safe-area-inset-right)) !important;' +
          'bottom: max(0.75rem, env(safe-area-inset-bottom)) !important;' +
          'left: max(0.75rem, env(safe-area-inset-left)) !important;' +
          'width: auto !important; max-height: none !important; border-radius: 22px !important;' +
        '}' +
      '}' +
      /* After dark the day pill became light blue on light blue. */
      'html[data-lighting="night"] body .site-header .nav-settings-status { background: color-mix(in srgb, var(--accent, #7ab8ff) 26%, transparent); color: var(--text, #f1f5f9); }' +
      /* The open menu whitened the page behind it, which after dark made a grey slab in every dark theme. */
      'html[data-lighting="night"] body .site-header .site-nav.is-open { background: var(--surface-elevated, var(--glass-solid, #101827)); }' +
      'html[data-lighting="night"] body .site-header .site-nav.is-open a:not([aria-current="page"]):not(:hover) { background: color-mix(in srgb, var(--glass-ink, #f1f5f9) 9%, transparent); }' +
      '@media (max-width: 420px) {' +
        '.nav-settings-status { display: none !important; }' +
        '.nav-settings-panel { padding: 0.9rem !important; }' +
        '.nav-settings-current { font-size: 1.2rem !important; }' +
        '.nav-settings-note { font-size: 0.78rem !important; line-height: 1.42 !important; }' +
      '}';
    document.head.appendChild(style);
  }
  injectNavA11yStyles();

  function injectSettingsTabStyles() {
    if (document.getElementById("classroomos-settings-tabs-style")) return;
    var st = document.createElement("style");
    st.id = "classroomos-settings-tabs-style";
    st.textContent =
      '.nav-settings-panel { max-height: min(88vh, 720px); }' +
      '.nav-settings-tabs { display: flex; gap: 0.3rem; margin: 0.6rem 0 0.8rem; padding: 0.22rem; border: 1px solid var(--line, rgba(125,136,154,.3)); border-radius: 999px; background: rgba(125,136,154,.1); overflow-x: auto; scrollbar-width: none; }' +
      '.nav-settings-tabs::-webkit-scrollbar { display: none; }' +
      '.nav-settings-tab { flex: 1 0 auto; white-space: nowrap; min-height: 2.25rem; padding: 0.3rem 0.5rem; border: 0; border-radius: 999px; background: transparent; color: inherit; font: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer; opacity: 0.78; }' +
      '.nav-settings-tab:hover { opacity: 1; background: rgba(125,136,154,.16); }' +
      '.nav-settings-tab[aria-selected="true"] { opacity: 1; background: var(--theme-accent, #0071e3); color: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.25); }' +
      '.nav-settings-tab:focus-visible { outline: 2px solid var(--focus-ring, #0071e3); outline-offset: 2px; }' +
      '.nav-settings-pane[hidden] { display: none !important; }' +
      '.nav-vr-lab { display: block; margin-top: 0.45rem; font-size: 0.78rem; font-weight: 600; color: var(--theme-accent, #0071e3); text-decoration: none; }' +
      '.nav-vr-lab:hover { text-decoration: underline; }' +
      '.nav-queue-builder-btn { display: flex; flex-direction: column; align-items: flex-start; gap: 0.15rem; width: 100%; margin-top: 0.35rem; padding: 0.65rem 0.85rem; border: 1px solid color-mix(in srgb, currentColor 24%, transparent); border-radius: 12px; background: color-mix(in srgb, currentColor 6%, transparent); color: inherit; font: inherit; text-align: left; cursor: pointer; }' +
      '.nav-queue-builder-btn strong { font-size: 0.84rem; }' +
      '.nav-queue-builder-btn small { font-size: 0.75rem; opacity: 0.85; }' +
      '.nav-queue-builder-btn:hover { border-color: var(--theme-accent, #0071e3); background: color-mix(in srgb, var(--theme-accent, #0071e3) 10%, transparent); }' +
      '.nav-queue-builder-btn:focus-visible { outline: 2px solid var(--focus-ring, #0071e3); outline-offset: 2px; }' +
      '.nav-editor-link { display: inline-flex; align-items: center; justify-content: center; min-height: 2.5rem; padding: 0.5rem 1.1rem; border-radius: 999px; background: var(--theme-accent, #0071e3); color: #fff; font-weight: 700; text-decoration: none; margin-top: 0.4rem; }' +
      '.nav-editor-link:hover { filter: brightness(1.1); }' +
      '.nav-editor-link:focus-visible { outline: 2px solid var(--focus-ring, #0071e3); outline-offset: 2px; }' +
      '.nav-editor-link[aria-disabled="true"] { opacity: 0.5; pointer-events: none; }' +
      '.nav-editor-status { margin: 0.5rem 0 0; font-size: 0.8rem; opacity: 0.85; }' +
      '@media (max-width: 680px) { .nav-settings-panel { bottom: auto !important; max-height: var(--nav-settings-max-height, calc(100dvh - 5rem)) !important; } }' +
      '.nav-settings-pane .nav-settings-note { margin-block: 0.2rem 0.5rem; }' +
      '.nav-settings-pane .nav-theme-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.45rem; }' +
      '.nav-settings-pane .nav-theme-grid .nav-theme-chip { min-height: 0; padding: 0.55rem 0.5rem; gap: 0.4rem; grid-template-columns: auto 1fr; border-radius: 14px; }' +
      '.nav-settings-pane .nav-theme-grid .nav-theme-label small { display: none; }' +
      '.nav-settings-pane .nav-theme-grid .nav-theme-tone { display: none; }' +
      '.nav-settings-pane .nav-theme-grid .nav-theme-label strong { font-size: 0.78rem; }' +
      '.nav-settings-pane .nav-canvas-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45rem; }' +
      '.nav-settings-pane .nav-canvas-grid .nav-theme-chip { min-height: 0; padding: 0.6rem 0.6rem; gap: 0.5rem; border-radius: 14px; grid-template-columns: auto 1fr; }' +
      '.nav-settings-pane .nav-skin-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45rem; }' +
      '.nav-settings-pane .nav-skin-grid .nav-theme-chip { min-height: 0; padding: 0.55rem; gap: 0.55rem; border-radius: 14px; grid-template-columns: auto minmax(0, 1fr); align-items: center; }' +
      '@media (max-width: 680px) { html body .nav-settings-panel { left: max(0.75rem, env(safe-area-inset-left)) !important; right: max(0.75rem, env(safe-area-inset-right)) !important; width: auto !important; } }' +
      /* Two rows of three settings tabs. */
      'html body .nav-settings-panel .nav-settings-tabs { display: flex; flex-wrap: wrap; border-radius: 16px; overflow: visible; }' +
      'html body .nav-settings-panel .nav-settings-tab { flex: 1 1 28%; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; min-width: 0; padding-inline: 0.3rem; border-radius: 10px; }' +
      /* The heading is one line, level with the close button, on every tab: the tabs stay put when you
         switch, and the button never covers one. The theme readout sits under them. */
      'html body .nav-settings-panel .nav-settings-head { display: flex; align-items: center; min-height: 2.5rem; margin: 0; padding-right: 3.25rem; }' +
      'html body .nav-settings-panel .nav-settings-current { margin: 0 0 0.8rem; font-size: 1.05rem !important; line-height: 1.3; }' +
      /* Filter pills keep their words whole and wrap to a second row when they must. */
      'html body .nav-settings-panel .nav-theme-filter-bar { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.2rem 0 0.65rem; }' +
      'html body .nav-settings-panel .nav-theme-filter-pill { flex: 0 0 auto; min-height: 2.25rem; padding: 0.3rem 0.7rem; border-width: 1px; border-style: solid; border-radius: 999px; font: inherit; font-size: 0.76rem; font-weight: 600; white-space: nowrap; cursor: pointer; }' +
      '@media (max-width: 350px) { html body .nav-settings-panel .nav-settings-tab { flex-basis: 40%; } }' +
      '.nav-settings-tab [data-memory-avatar]:empty { display: none; }' +
      '.nav-settings-tab .memory-avatar { width: 1.25rem; height: 1.25rem; box-shadow: 0 0 0 1.5px currentColor; }' +
      /* The theme readout belongs to the Theme tab; elsewhere the heading names the tab. */
      '.nav-settings-panel:not([data-settings-tab="theme"]) .nav-settings-current { display: none; }' +
      'html body .nav-settings-panel .nav-skin-grid .nav-theme-chip { grid-template-columns: minmax(0, 1fr); justify-items: start; align-content: start; min-width: 0; padding: 0.75rem; }' +
      'html body .nav-settings-panel .nav-theme-label { min-width: 0; overflow-wrap: anywhere; }' +
      'html body .nav-settings-panel .nav-skin-grid .nav-theme-label small { display: block; line-height: 1.4; }' +

      '.nav-skin-sample { display: grid; place-items: center; width: 3.4rem; height: 2.6rem; padding: 0.3rem; border: var(--s-border) color-mix(in srgb, currentColor 55%, transparent); border-radius: var(--s-radius); box-shadow: var(--s-shadow) color-mix(in srgb, currentColor 45%, transparent); background: color-mix(in srgb, currentColor 6%, transparent); font-family: var(--s-font); }' +
      '.nav-skin-sample-btn { padding: 0.08rem 0.4rem; border: 1.5px solid currentColor; border-radius: var(--s-control); font-size: 0.66rem; font-weight: 700; line-height: 1.3; white-space: nowrap; }' +
      '.nav-skin-source { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.6rem; margin: 0 0 0.6rem; font-size: 0.78rem; opacity: 0.92; }' +
      '.nav-skin-follow { padding: 0.2rem 0.6rem; border: 1px solid currentColor; border-radius: 999px; background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }' +
      '@media (max-width: 420px) { .nav-settings-pane .nav-theme-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .nav-settings-pane .nav-canvas-grid { grid-template-columns: 1fr; } .nav-settings-pane .nav-skin-grid { grid-template-columns: repeat(auto-fit, minmax(min(8rem, 100%), 1fr)); } }';
    document.head.appendChild(st);
  }
  injectSettingsTabStyles();

  var ICON_MENU = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<rect x="2" y="4"  width="16" height="2" rx="1" fill="currentColor"/>' +
    '<rect x="2" y="9"  width="16" height="2" rx="1" fill="currentColor"/>' +
    '<rect x="2" y="14" width="16" height="2" rx="1" fill="currentColor"/>' +
    '</svg>';

  var ICON_CLOSE = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
    '<line x1="4" y1="4"  x2="16" y2="16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    '<line x1="16" y1="4" x2="4"  y2="16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    '</svg>';

  var ICON_SETTINGS = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="M8 2.2a.9.9 0 0 1 .9.9v.45a4.7 4.7 0 0 1 1.37.57l.32-.32a.9.9 0 1 1 1.28 1.28l-.32.32c.25.42.44.88.57 1.37h.45a.9.9 0 1 1 0 1.8h-.45a4.7 4.7 0 0 1-.57 1.37l.32.32a.9.9 0 0 1-1.28 1.28l-.32-.32a4.7 4.7 0 0 1-1.37.57v.45a.9.9 0 1 1-1.8 0v-.45a4.7 4.7 0 0 1-1.37-.57l-.32.32a.9.9 0 1 1-1.28-1.28l.32-.32a4.7 4.7 0 0 1-.57-1.37H3.1a.9.9 0 1 1 0-1.8h.45c.13-.49.32-.95.57-1.37l-.32-.32A.9.9 0 0 1 5.08 3.8l.32.32a4.7 4.7 0 0 1 1.37-.57V3.1a.9.9 0 0 1 .9-.9Z" stroke="currentColor" stroke-width="1.15"/>' +
    '<circle cx="8" cy="8" r="2.05" stroke="currentColor" stroke-width="1.15"/>' +
    '</svg>';

  var themeRegistry = window.ClassroomOSThemeRegistry || {
    THEMES: [
      { id: "day",         label: "Day",         detail: "Clean and bright — the default ClassroomOS look.",      tone: "light", pair: "night", swatch: ["#dff1ff", "#6eb6ff"],                     accentRGB: [0, 113, 227] },
      { id: "sakura",      label: "Sakura",      detail: "Cherry blossom pink with a soft spring glow.",           tone: "light", swatch: ["#fff7fb", "#ff85b2"],                     accentRGB: [220, 80, 150] },
      { id: "diamond",     label: "Diamond",     detail: "Brilliant silver facets with flashes of spectral color.",              tone: "light", swatch: ["#091224", "#00c6ff"],                     accentRGB: [80, 190, 255] },
      { id: "emerald",     label: "Emerald",     detail: "A single emerald with deep green facets and shifting light.",          tone: "light", swatch: ["#89ffb1", "#005637"],                     accentRGB: [50, 180, 100] },
      { id: "topaz",       label: "Honey",       detail: "Warm amber — like afternoon sunlight through a window.", tone: "light", swatch: ["#fff9e3", "#ffb900"],                     accentRGB: [255, 185, 0] },
      { id: "goldfish",    label: "Goldfish",    detail: "Saturated goldfish orange with graceful swimming fish and a scale-textured glow.",  tone: "light", swatch: ["#fff3e6", "#ff6a1a"],                     accentRGB: [255, 106, 26] },
      { id: "cobblestone", label: "Cobblestone", detail: "Light grey stone tones — quiet and understated.",        tone: "light", swatch: ["#f3f2f1", "#8a8d91"],                     accentRGB: [138, 141, 145] },
      { id: "bark",        label: "Bark",        detail: "Warm dark wood tones with a rough bark texture.",        tone: "dark",  swatch: ["#241a12", "#d99a54"],                     accentRGB: [217, 154, 84] },
      { id: "night",       label: "Night",       detail: "Easy on the eyes after dark — full dark mode.",          tone: "dark",  pair: "day", swatch: ["#445c93", "#111827"],                     accentRGB: [105, 168, 255] },
      {"id": "cosmos", "label": "Cosmos", "detail": "A ringed planet against a deep indigo star field.", "tone": "dark", "swatch": ["#0b1129", "#91dcff", "#ffd59b"], "accentRGB": [145, 220, 255], "mandelSwatch": ["#0b1129", "#544baf", "#91dcff", "#ffd59b"], "preview": ["#0b1129", "#182342", "#f2f5ff", "#91dcff", "#09142a"], "family": "expressive"},
      {"id": "naturalist", "label": "Naturalist", "detail": "Fern specimens, ivory paper and forest green ink.", "tone": "light", "swatch": ["#eff0da", "#245c43", "#fff9da"], "accentRGB": [36, 92, 67], "mandelSwatch": ["#142e25", "#527851", "#c79a46", "#fff9da"], "preview": ["#eff0da", "#fffef4", "#213b31", "#245c43", "#ffffff"], "family": "quiet"},
      {"id": "renaissance", "label": "Renaissance", "detail": "Compass constructions in red chalk on warm parchment.", "tone": "light", "swatch": ["#f6e7ca", "#923c25", "#ffeccb"], "accentRGB": [146, 60, 37], "mandelSwatch": ["#331b17", "#923c25", "#d79546", "#ffeccb"], "preview": ["#f6e7ca", "#fff8e9", "#422a20", "#923c25", "#ffffff"], "family": "quiet"},
      { id: "vaporwave",   label: "Vaporwave",   detail: "Pastel twilight, tiled horizons, and soft CRT phosphor.",         tone: "dark",  swatch: ["#211e43", "#efafcb", "#ade8df"],          accentRGB: [239, 175, 203] },
      { id: "mandelbrot",  label: "Mandelbrot",  detail: "A slowly revolving fractal spiral in violet and molten gold.", tone: "dark", swatch: ["#05010f", "#6a0dad", "#ff8c00"],   accentRGB: [255, 140, 0] },
      {"id": "blueprint", "label": "Blueprint", "detail": "Precision drafting grid and rotating gears.", "tone": "dark", "swatch": ["#082f54", "#92edff", "#bdf6ff"], "accentRGB": [146, 237, 255], "mandelSwatch": ["#082f54", "#14578e", "#92edff", "#bdf6ff"], "preview": ["#082f54", "#103e65", "#edfaff", "#92edff", "#082639"], "family": "quiet"},
      {"id": "oceanic-day", "label": "Oceanic", "detail": "A living sea: turtles, dolphins and sharks in the sun by day, the glowing abyss by night.", "tone": "light", "pair": "oceanic", "swatch": ["#bfeaf3", "#00718c", "#f2fcff"], "accentRGB": [0, 96, 122], "mandelSwatch": ["#04283b", "#00718c", "#4fc3dd", "#f2fcff"], "preview": ["#bfeaf3", "#f2fcff", "#06283b", "#00607a", "#ffffff"], "family": "expressive"},
      {"id": "oceanic", "label": "Oceanic", "detail": "A living sea: turtles, dolphins and sharks in the sun by day, the glowing abyss by night.", "tone": "dark", "pair": "oceanic-day", "swatch": ["#021320", "#59efdb", "#98fff0"], "accentRGB": [89, 239, 219], "mandelSwatch": ["#021320", "#076477", "#59efdb", "#98fff0"], "preview": ["#021320", "#06293a", "#e1ffff", "#59efdb", "#002c31"], "family": "expressive"},
      {"id": "cathedral-day", "label": "Cathedral", "detail": "Stained glass: sun pouring onto pale stone by day, moon and candles by night.", "tone": "light", "pair": "cathedral", "swatch": ["#efe6d4", "#a3122e", "#1c4fb8"], "accentRGB": [163, 18, 46], "mandelSwatch": ["#2a1030", "#1c4fb8", "#a3122e", "#ffd067"], "preview": ["#efe6d4", "#fffaf0", "#2b1a33", "#981530", "#ffffff"], "family": "expressive"},
      {"id": "cathedral", "label": "Cathedral", "detail": "Stained glass: sun pouring onto pale stone by day, moon and candles by night.", "tone": "dark", "pair": "cathedral-day", "swatch": ["#0d1230", "#ffc56b", "#ffe0a8"], "accentRGB": [255, 197, 107], "mandelSwatch": ["#0d1230", "#2a3f9c", "#ffc56b", "#ffe0a8"], "preview": ["#0d1230", "#1a2148", "#f7f0e2", "#ffc56b", "#2a1605"], "family": "expressive"},
      {"id": "analog", "label": "Analog", "detail": "Walnut, brushed aluminum, turning tape reels and amber VU meters.", "tone": "dark", "swatch": ["#231c18", "#ffb460", "#ffd9a0"], "accentRGB": [255, 180, 96], "mandelSwatch": ["#231c18", "#754128", "#ffb460", "#ffd9a0"], "preview": ["#231c18", "#382d24", "#fff2dc", "#ffb460", "#281700"], "family": "expressive"},
      {"id": "planetarium", "label": "Planetarium", "detail": "A rotating northern sky chart with nine constellation patterns and an engraved brass meridian.", "tone": "dark", "swatch": ["#091e2c", "#f8d59a", "#ffeace"], "accentRGB": [248, 213, 154], "mandelSwatch": ["#091e2c", "#21536b", "#f8d59a", "#ffeace"], "preview": ["#091e2c", "#122e40", "#eff9ff", "#f8d59a", "#172129"], "family": "quiet"},
      {"id": "autumn", "label": "Autumn", "detail": "Copper maple leaves drifting over warm cream.", "tone": "light", "swatch": ["#f6e3c4", "#893213", "#682508"], "accentRGB": [137, 50, 19], "mandelSwatch": ["#f6e3c4", "#e3a76b", "#893213", "#682508"], "preview": ["#f6e3c4", "#fff8ec", "#472319", "#893213", "#ffffff"], "family": "quiet"},
      {"id": "snowfall", "label": "Snowfall", "detail": "Snow drifting over blue spruce.", "tone": "light", "swatch": ["#dcebf6", "#205784", "#123f69"], "accentRGB": [32, 87, 132], "mandelSwatch": ["#dcebf6", "#a6c5e2", "#205784", "#123f69"], "preview": ["#dcebf6", "#f7fcff", "#16304b", "#205784", "#ffffff"], "family": "quiet"},
      { id: "lavalamp",    label: "Lava Lamp",   detail: "Hypnotic molten red wax drifting with glowing neon depth.", tone: "dark", swatch: ["#0a0103", "#ff1a40", "#ff6b81"],      accentRGB: [255, 42, 77] }
    ],
    normalize: function (theme) { return theme === "night" ? "night" : (theme || "day"); },
    isDark: function (theme) { return ["blueprint", "oceanic", "cathedral", "analog", "planetarium"].includes(theme) || theme === "cosmos" || theme === "night" || theme === "vaporwave" || theme === "bark" || theme === "mandelbrot" || theme === "lavalamp"; },
    getLabel: function (theme) { return theme || "Day"; }
  };
  var THEME_OPTIONS = themeRegistry.THEMES;
  function themeOption(id) { return THEME_OPTIONS.find(function (option) { return option.id === id; }); }
  /* Day / Night buttons: the current theme's own day or night version, or plain Day / Night if it has only one. */
  function themeForTone(id, tone) {
    var theme = themeOption(id);
    var wanted = tone === "night" ? "dark" : "light";
    if (!theme || !theme.pair) return tone;
    return theme.tone === wanted ? theme.id : theme.pair;
  }

  var CANVAS_OPTIONS = [
    { id: "none",      label: "None",      detail: "Static background.",          icon: "◻" },
    { id: "mesh",      label: "Mesh",      detail: "Drifting gradient blobs.",    icon: "◉" },
    { id: "schematic", label: "Cyanotype", detail: "Precision drafting grid and rotating gears.", icon: "⚙" },
    { id: "abyss", label: "Living Ocean", detail: "A sunlit reef in light themes, the glowing abyss in dark ones.", icon: "◌" },
    { id: "rosewindow", label: "Rose Window", detail: "Stained glass: blazing sun in light themes, moon and candles in dark ones.", icon: "❖" },
    { id: "meters", label: "Tape Deck", detail: "Walnut, brushed aluminum, turning tape reels and amber VU meters.", icon: "◉" },
    { id: "atlas", label: "Star Atlas", detail: "A rotating northern sky chart with nine constellation patterns and an engraved brass meridian.", icon: "✧" },
    { id: "maples", label: "Maple Grove", detail: "Copper maple leaves drifting over warm cream.", icon: "❧" },
    { id: "flurries", label: "Winter Woods", detail: "Snow drifting over blue spruce.", icon: "❄" },
    { id: "particles", label: "Particles", detail: "Connected floating dots.",    icon: "⁕" },
    { id: "aurora",    label: "Aurora",    detail: "Flowing light bands.",        icon: "≋" },
    { id: "orbit", label: "Orbit", detail: "Orbiting moons, eclipses and Voyager. Solar System Scope, NASA/JPL, ESA and ESO/S. Brunier.", icon: "◉" },
    { id: "herbarium", label: "Herbarium", detail: "Pressed wildflowers, fern studies and drifting butterflies.", icon: "❧" },
    { id: "drafting", label: "Drafting Table", detail: "A compass traces a six-petal rosette.", icon: "⚙" },
    { id: "harbor", label: "Neon Harbor", detail: "A striped sunset over shimmering city lights on water.", icon: "≋" },
    { id: "daylight", label: "Daylight", detail: "Sunlit clouds drifting over a green valley.", icon: "☀" },
    { id: "starlight", label: "Starlight", detail: "The daylight valley by moonlight, with stars and village lights.", icon: "✧" },
    { id: "facets", label: "Emerald Facets", detail: "Light moving through a single cut emerald.", icon: "♢" },
    { id: "canopy", label: "Canopy", detail: "Sunlit leaves and drifting pollen.", icon: "❧" },
    { id: "prism", label: "Prism", detail: "Diamond cuts with shifting reflections and rainbow glints.", icon: "◇" },
    { id: "ivy", label: "Ivy", detail: "Climbing ivy in dappled forest sunlight.", icon: "☘" },
    { id: "study", label: "Study", detail: "Brass compass roses in warm lamplight.", icon: "✧" },
    { id: "cloister", label: "Cloister", detail: "Carved stone arches with trailing ivy.", icon: "⌒" },
    { id: "petals",    label: "Petals",    detail: "Windblown petals over misty hills in Sakura.", icon: "❀" },
    { id: "hive",      label: "Bee Hive",  detail: "Bees exploring amber cells in Honey.", icon: "🐝" },
    { id: "goldfish",  label: "Goldfish",  detail: "Goldfish swimming through calm water (koi under Sakura).", icon: "🐟" },
    { id: "mandelbrot", label: "Mandelbrot", detail: "A live fractal, slowly revolving.", icon: "◈" },
    { id: "lavalamp",  label: "Lava Lamp",  detail: "Molten wax that follows your theme palette.", icon: "♨" }
  ];

  var CANVAS_THEME_DEFAULT = { cosmos: "orbit", naturalist: "herbarium", renaissance: "drafting",
    blueprint: "schematic",
    oceanic: "abyss",
    "oceanic-day": "abyss",
    cathedral: "rosewindow",
    "cathedral-day": "rosewindow",
    analog: "meters",
    planetarium: "atlas",
    autumn: "maples",
    snowfall: "flurries",
    day: "daylight", night: "starlight", vaporwave: "harbor", emerald: "facets", diamond: "prism", bark: "ivy", cobblestone: "cloister", sakura: "petals", topaz: "hive", goldfish: "goldfish", mandelbrot: "mandelbrot", lavalamp: "lavalamp" };

  var ENV_KEY = "classroomos-environment-v1";
  var STORAGE_CANVAS = "classroomos-canvas-bg";
  var CANVAS_EVENT   = "classroomos:canvasbgchange";

  /* Per-theme picks, e.g. { topaz: "mesh" } — a choice made under one
   * theme shouldn't stick around after switching to another. */
  function readCanvasPrefs() {
    try {
      var parsed = JSON.parse(readStorage(STORAGE_CANVAS));
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (e) { return {}; }
  }

  function writeCanvasPref(theme, bg) {
    var prefs = readCanvasPrefs();
    prefs[theme] = bg;
    writeStorage(STORAGE_CANVAS, JSON.stringify(prefs));
  }

  function canvasBgForTheme(theme) {
    var fromTheme = typeof themeRegistry.getDefaultBackground === "function" ? themeRegistry.getDefaultBackground(theme) : CANVAS_THEME_DEFAULT[theme];
    return readCanvasPrefs()[theme] || fromTheme || "particles";
  }

  function getRootPrefix() {
    var navScript = Array.prototype.slice.call(document.scripts).find(function (script) {
      return /(^|\/)nav-mobile\.js(?:[?#].*)?$/.test(script.getAttribute("src") || script.src || "");
    });
    if (navScript) {
      var src = navScript.getAttribute("src") || navScript.src || "";
      var idx = src.indexOf("assets/js/nav-mobile.js");
      if (idx !== -1) return src.slice(0, idx);
    }
    var rel = window.location.pathname.replace(/^\/|\/$/g, "");
    if (!rel || rel.indexOf("/") === -1) return "";
    var depth = rel.split("/").length - 1;
    return "../".repeat(depth);
  }

  var STORAGE_MODE = "classroomos-lighting-mode";
  var STORAGE_PHASE = "classroomos-lighting-phase";
  var STORAGE_REDUCED_MOTION = "classroomos-reduced-motion";
  var STORAGE_VR_MODE = "classroomos-vr-mode";
  var REDUCED_MOTION_EVENT = "classroomos:reducedmotionchange";
  var LIGHTING_EVENT = "classroomos:lightingchange";
  var themeScope = (document.documentElement && document.documentElement.dataset.themeScope) ||
    (document.body && document.body.dataset.themeScope) || "";
  var isThemeIndependent = themeScope === "independent";

  var FOCUS_KEY = "classroomos-focus";
  function syncFocus(enabled) {
    if (isThemeIndependent) return;
    var html = document.documentElement;
    if (focusControl) focusControl.checked = enabled;
    if (html.hasAttribute("data-classroom-focus") === enabled) return;
    html.toggleAttribute("data-classroom-focus", enabled);
    window.dispatchEvent(new CustomEvent("classroomos:focuschange"));
    refreshStudio();
  }
  syncFocus(readStorage(FOCUS_KEY) === "on");
  var rootPrefix = getRootPrefix();

  // Ensure classroom-home.css is loaded if missing
  if (!document.querySelector('link[href*="classroom-home.css"]')) {
    var cssLink = document.createElement("link");
    cssLink.rel = "stylesheet";
    cssLink.href = rootPrefix + "assets/css/classroom-home.css";
    document.head.appendChild(cssLink);
  }

  var header = document.querySelector(".site-header");
  if (!header) {
    var customTopbar = document.querySelector(".topbar");
    if (customTopbar && customTopbar.querySelector(".site-nav, nav")) {
      header = customTopbar;
    } else {
      header = document.createElement("header");
      header.className = "site-header";
      header.innerHTML =
        '<div class="nav-wrap">' +
          '<a class="brand" href="' + rootPrefix + 'index.html">Mr. Scandrett\'s ClassroomOS</a>' +
          '<nav class="site-nav" aria-label="Primary" id="primary-nav">' +
            '<ul>' +
              '<li><a href="' + rootPrefix + 'index.html">Home</a></li>' +
              '<li><a href="' + rootPrefix + 'steam-lessons.html">Lessons</a></li>' +
              '<li><a href="' + rootPrefix + 'paths.html">Paths</a></li>' +
              '<li><a href="' + rootPrefix + 'showcase.html">Showcase</a></li>' +
              '<li><a href="' + rootPrefix + 'applications.html">Apps</a></li>' +
              '<li><a href="' + rootPrefix + 'library.html">Library</a></li>' +
              '<li><a href="' + rootPrefix + 'about.html">About</a></li>' +
            '</ul>' +
          '</nav>' +
        '</div>';

      var viewport = document.querySelector(".ll-viewport");
      if (viewport) {
        viewport.insertBefore(header, viewport.firstChild);
      } else {
        var skipLink = document.querySelector(".skip-link, .bb-skip, .rd-skip, .wt-skip");
        if (skipLink && skipLink.nextSibling) {
          skipLink.parentNode.insertBefore(header, skipLink.nextSibling);
        } else if (document.body) {
          document.body.insertBefore(header, document.body.firstChild);
        }
      }
    }
  }

  // Give every page the same compact laptop brand while retaining its full name.
  var sharedBrand = header.querySelector('.brand');
  if (sharedBrand && sharedBrand.textContent.trim().replace("\u2019", "'") === "Mr. Scandrett's ClassroomOS" && !sharedBrand.querySelector('span')) {
    sharedBrand.setAttribute('aria-label', sharedBrand.textContent.trim());
    sharedBrand.textContent = '';
    var prefix = document.createElement('span');
    prefix.className = 'home-brand-prefix';
    prefix.textContent = "Mr. Scandrett's ";
    var name = document.createElement('span');
    name.textContent = 'ClassroomOS';
    sharedBrand.append(prefix, name);
  }

  var navWrap = header.querySelector(".nav-wrap");
  var nav = header.querySelector(".site-nav") || header.querySelector("nav");

  if (!nav && navWrap) {
    nav = document.createElement("nav");
    nav.className = "site-nav";
    nav.setAttribute("aria-label", "Primary");
    nav.id = "primary-nav";
    nav.innerHTML =
      '<ul>' +
        '<li><a href="' + rootPrefix + 'index.html">Home</a></li>' +
        '<li><a href="' + rootPrefix + 'steam-lessons.html">Lessons</a></li>' +
        '<li><a href="' + rootPrefix + 'paths.html">Paths</a></li>' +
        '<li><a href="' + rootPrefix + 'showcase.html">Showcase</a></li>' +
        '<li><a href="' + rootPrefix + 'applications.html">Apps</a></li>' +
        '<li><a href="' + rootPrefix + 'library.html">Library</a></li>' +
        '<li><a href="' + rootPrefix + 'about.html">About</a></li>' +
      '</ul>';
    navWrap.appendChild(nav);
  } else if (nav && !navWrap) {
    navWrap = document.createElement("div");
    navWrap.className = "nav-wrap";
    while (header.firstChild) {
      navWrap.appendChild(header.firstChild);
    }
    header.appendChild(navWrap);
  }

  if (!nav) {
    if (!isThemeIndependent) ensureLightingApi().sync();
    return;
  }

  if (!nav.id) nav.id = "primary-nav";

  function normalizePath(path) {
    path = String(path || "").split("#")[0].split("?")[0].replace(/\\/g, "/");
    if (!path) return "index.html";
    if (path.endsWith("/")) path += "index.html";
    if (path.charAt(0) === "/") path = path.slice(1);
    return path || "index.html";
  }

  function syncCurrentNavLink() {
    var currentPath = normalizePath(window.location.pathname);
    var links = nav.querySelectorAll('a[href]');
    var matched = false;

    links.forEach(function (link) {
      var href = link.getAttribute("href");
      if (!href || href.indexOf("://") !== -1 || href.charAt(0) === "#") return;

      var resolvedPath = normalizePath(new URL(href, window.location.href).pathname);
      if (resolvedPath === currentPath) {
        link.setAttribute("aria-current", "page");
        matched = true;
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (!matched) {
      var targetFile = "";
      if (currentPath.indexOf("lessons/") === 0) {
        targetFile = "steam-lessons.html";
      } else if (currentPath.indexOf("showcase") !== -1 || currentPath.indexOf("project") !== -1) {
        targetFile = "showcase.html";
      } else if (currentPath.indexOf("library") !== -1 || currentPath.indexOf("reader") !== -1 || currentPath.indexOf("bible") !== -1 || currentPath.indexOf("watch") !== -1) {
        targetFile = "library.html";
      } else if (currentPath.indexOf("applications") !== -1 || currentPath.indexOf("forge") !== -1 || currentPath.indexOf("print-prep") !== -1 || currentPath.indexOf("game-studio") !== -1 || currentPath.indexOf("music-lab") !== -1 || currentPath.indexOf("practice-room") !== -1) {
        targetFile = "applications.html";
      } else if (currentPath.indexOf("paths") !== -1) {
        targetFile = "paths.html";
      } else if (currentPath === "index.html" || currentPath === "") {
        targetFile = "index.html";
      }

      if (targetFile) {
        links.forEach(function (link) {
          var href = link.getAttribute("href") || "";
          if (href.indexOf(targetFile) !== -1) {
            link.setAttribute("aria-current", "page");
          }
        });
      }
    }
  }

  syncCurrentNavLink();

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "nav-toggle";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", nav.id);
  btn.setAttribute("aria-label", "Open navigation");
  btn.innerHTML = ICON_MENU;
  nav.parentNode.insertBefore(btn, nav);

  var searchContainer = document.createElement("div");
  searchContainer.className = "nav-search";
  searchContainer.innerHTML =
    '<button type="button" class="nav-search-btn" aria-label="Search lessons, tools, and pages (Cmd+K)" title="Search (⌘K)">' +
      '<svg class="nav-search-icon" width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
        '<circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M13.5 13.5L18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
      '</svg>' +
      '<span class="nav-search-text">Search</span>' +
      '<kbd class="nav-search-kbd" aria-hidden="true">⌘K</kbd>' +
    '</button>';
  var searchBtn = searchContainer.querySelector(".nav-search-btn");
  searchBtn.addEventListener("click", function () {
    if (window.CommandPalette && typeof window.CommandPalette.toggle === "function") {
      window.CommandPalette.toggle();
    } else if (window.ClassroomOSCommandPalette && typeof window.ClassroomOSCommandPalette.open === "function") {
      window.ClassroomOSCommandPalette.open();
    } else {
      var ev = new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true });
      document.dispatchEvent(ev);
    }
  });
  nav.parentNode.appendChild(searchContainer);

  /* Music: an icon beside Settings that pins the listening widget over the site.
     The floating "♫ Music" pill is hidden on phones (site-music.css); this is the way in. */
  var musicContainer = document.createElement("div");
  musicContainer.className = "nav-music";
  musicContainer.innerHTML =
    '<button type="button" class="nav-search-btn nav-music-btn" aria-label="Open music player" title="Music player">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' +
      '</svg>' +
      '<span class="nav-music-text">Music player</span>' +
    '</button>';
  musicContainer.querySelector(".nav-music-btn").addEventListener("click", function () {
    if (window.SiteMusic && typeof window.SiteMusic.open === "function") {
      window.SiteMusic.open();
    } else {
      /* site-music.mjs not ready yet: go straight to the listening shell, returning to this page */
      var url = new URL("/listen.html", location.origin);
      url.searchParams.set("browse", location.pathname + location.search + location.hash);
      location.assign(url);
    }
  });
  nav.parentNode.appendChild(musicContainer);

  /* AI Smart Blackboard: only available in Mathematics, Physics and Chemistry lessons, never interrupts music */
  function isMathOrPhysicsLesson() {
    var p = (location.pathname || '').toLowerCase();
    if (/(^|\/)lessons\/(mathematics|physics|applied-physics-materials|chemistry)\//.test(p)) {
      return true;
    }
    var mod = (document.body && document.body.dataset && document.body.dataset.module) || '';
    return /math|physic|chem/i.test(mod);
  }

  if (isMathOrPhysicsLesson()) {
    var whiteboardContainer = document.createElement("div");
    whiteboardContainer.className = "nav-whiteboard";
    whiteboardContainer.innerHTML =
      '<button type="button" class="nav-search-btn nav-whiteboard-btn" aria-label="Open AI Smart Blackboard (Shift+W)" title="AI Smart Blackboard (⇧W)">' +
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8 12 3 3 5-5"/>' +
        '</svg>' +
        '<span class="nav-whiteboard-text">Board</span>' +
        '<kbd class="nav-search-kbd" aria-hidden="true">⇧W</kbd>' +
      '</button>';

    var wbWaiters = [];
    function ensureSmartWhiteboard(cb) {
      if (window.SmartBlackboardDock) {
        if (cb) cb(window.SmartBlackboardDock, false);
        return;
      }
      if (cb) wbWaiters.push(cb);
      // Inject CSS
      if (!document.getElementById("smart-whiteboard-dock-css")) {
        var css = document.createElement("link");
        css.id = "smart-whiteboard-dock-css";
        css.rel = "stylesheet";
        css.href = navScriptBase ? new URL("../css/components/smart-whiteboard-dock.css", navScriptBase).href : "/assets/css/components/smart-whiteboard-dock.css";
        document.head.appendChild(css);
      }
      // Inject JS
      var wbScript = document.querySelector('script[data-smart-whiteboard="true"]');
      if (!wbScript) {
        wbScript = document.createElement("script");
        wbScript.src = navScriptBase ? new URL("smart-whiteboard-dock.js", navScriptBase).href : "/assets/js/smart-whiteboard-dock.js";
        wbScript.dataset.smartWhiteboard = "true";
        wbScript.addEventListener("load", function () {
          var pending = wbWaiters.splice(0, wbWaiters.length);
          if (!window.SmartBlackboardDock) return;
          for (var i = 0; i < pending.length; i++) {
            pending[i](window.SmartBlackboardDock, true);
          }
        }, { once: true });
        document.head.appendChild(wbScript);
      }
    }
    window.ClassroomOSEnsureSmartWhiteboard = ensureSmartWhiteboard;

    function openOrToggleWhiteboard() {
      ensureSmartWhiteboard(function (dock, loadedNow) {
        if (loadedNow) dock.open();
        else dock.toggle();
      });
    }

    whiteboardContainer.querySelector(".nav-whiteboard-btn").addEventListener("click", openOrToggleWhiteboard);
    nav.parentNode.appendChild(whiteboardContainer);

    // Global Shift+W shortcut (only active on math/physics/chemistry lessons;
    // once smart-whiteboard-dock.js is loaded, its own keydown handler takes over).
    window.addEventListener("keydown", function (e) {
      if (window.SmartBlackboardDock) return;
      if ((e.key === "W" || e.key === "w") && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var tag = (e.target && e.target.tagName) || "";
        if (!/INPUT|TEXTAREA|SELECT/.test(tag)) {
          e.preventDefault();
          openOrToggleWhiteboard();
        }
      }
    });

    // Restore open state only if the user left the board open; otherwise lazy-load on demand.
    try {
      var savedWb = JSON.parse(localStorage.getItem("classroomos-smart-wb-state"));
      if (savedWb && savedWb.isOpen) {
        ensureSmartWhiteboard(function (dock) { dock.open(); });
      }
    } catch (_) {}
  }

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      /* ignore */
    }
  }

  function normalizeTheme(theme) {
    return themeRegistry.normalize(theme);
  }

  function getThemeFromDate(date) {
    if (window.matchMedia) {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches)  return "night";
      if (window.matchMedia("(prefers-color-scheme: light)").matches) return "day";
    }
    var hours = date.getHours();
    return (hours >= 6 && hours < 19) ? "day" : "night";
  }

  function getAutoReason() {
    if (window.matchMedia) {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches)  return "system (dark)";
      if (window.matchMedia("(prefers-color-scheme: light)").matches) return "system (light)";
    }
    return "local time";
  }

  function reducedMotionOverride() {
    return readStorage(STORAGE_REDUCED_MOTION) === "on";
  }

  function cosTransition() {
    if (!document.documentElement) return;
    if (typeof document.startViewTransition === "function") return; // Handled smoothly by View Transitions in theme-lighting
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (reducedMotionOverride() || document.documentElement.hasAttribute("data-classroom-focus") || document.documentElement.hasAttribute("data-classroom-presentation")) return;
    var html = document.documentElement;
    clearTimeout(html._cosThemeTimer);
    html.classList.add("theme-transitioning");
    html._cosThemeTimer = setTimeout(function () {
      html.classList.remove("theme-transitioning");
    }, 260);
  }

  function getLightingForTheme(theme) {
    return themeRegistry.isDark(theme) ? "night" : "day";
  }

  function ensureLightingApi() {
    if (window.ClassroomOSThemeLighting) return window.ClassroomOSThemeLighting;

    var currentTheme = null;

    function getMode() {
      return readStorage(STORAGE_MODE) === "manual" ? "manual" : "auto";
    }

    function getStoredTheme() {
      return normalizeTheme(readStorage(STORAGE_PHASE));
    }

    function resolveTheme() {
      return getMode() === "manual" ? getStoredTheme() : getThemeFromDate(new Date());
    }

    function emitChange(theme) {
      var detail = {
        theme: theme,
        phase: theme,
        lighting: getLightingForTheme(theme),
        mode: getMode()
      };
      var event;

      if (typeof window.CustomEvent === "function") {
        event = new CustomEvent(LIGHTING_EVENT, { detail: detail });
      } else {
        event = document.createEvent("CustomEvent");
        event.initCustomEvent(LIGHTING_EVENT, false, false, detail);
      }

      window.dispatchEvent(event);
    }

    function applyTheme(theme) {
      if (isThemeIndependent) {
        document.documentElement.removeAttribute("data-theme");
        document.documentElement.removeAttribute("data-theme-mode");
        document.documentElement.removeAttribute("data-lighting");
        document.documentElement.removeAttribute("data-lighting-mode");
        document.documentElement.removeAttribute("data-site-theme");
        document.documentElement.removeAttribute("data-site-theme-mode");
        document.documentElement.style.colorScheme = "";
        if (document.body) {
          document.body.removeAttribute("data-theme");
          document.body.removeAttribute("data-theme-mode");
          document.body.removeAttribute("data-lighting");
          document.body.removeAttribute("data-lighting-mode");
        }
        currentTheme = null;
        return theme;
      }

      var lightingMode = getMode();
      var lighting = getLightingForTheme(theme);

      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.themeMode = lightingMode;
      document.documentElement.dataset.lighting = lighting;
      document.documentElement.dataset.lightingMode = lightingMode;
      document.documentElement.setAttribute("data-site-theme", theme);
      document.documentElement.setAttribute("data-site-theme-mode", lightingMode);
      document.documentElement.style.colorScheme = lighting === "night" ? "dark" : "light";

      if (document.body) {
        document.body.dataset.theme = theme;
        document.body.dataset.themeMode = lightingMode;
        document.body.dataset.lighting = lighting;
        document.body.dataset.lightingMode = lightingMode;
      }

      currentTheme = theme;
      emitChange(theme);
      return theme;
    }

    function sync() {
      return applyTheme(resolveTheme());
    }

    function setMode(mode) {
      writeStorage(STORAGE_MODE, mode === "manual" ? "manual" : "auto");
      return sync();
    }

    function setTheme(theme) {
      theme = normalizeTheme(theme);
      writeStorage(STORAGE_PHASE, theme);
      writeStorage(STORAGE_MODE, "manual");
      return sync();
    }

    window.addEventListener("storage", function (event) {
      if (!event || event.key === STORAGE_MODE || event.key === STORAGE_PHASE || event.key === null) {
        sync();
      }
    });

    // On Auto, follow the device when it turns dark or light while the page is open (theme-lighting.js does the same).
    if (window.matchMedia) {
      var systemDark = window.matchMedia("(prefers-color-scheme: dark)");
      var followSystem = function () { if (getMode() === "auto") sync(); };
      if (systemDark.addEventListener) systemDark.addEventListener("change", followSystem);
      else if (systemDark.addListener) systemDark.addListener(followSystem);
    }

    window.ClassroomOSThemeLighting = {
      getPhase: getThemeFromDate,
      getTheme: getThemeFromDate,
      getMode: getMode,
      getStoredPhase: getStoredTheme,
      getStoredTheme: getStoredTheme,
      getCurrentPhase: function () {
        return currentTheme || document.documentElement.dataset.theme || resolveTheme();
      },
      getCurrentTheme: function () {
        return currentTheme || document.documentElement.dataset.theme || resolveTheme();
      },
      getLightingForTheme: getLightingForTheme,
      setMode: setMode,
      setPhase: setTheme,
      setTheme: setTheme,
      sync: sync
    };

    return window.ClassroomOSThemeLighting;
  }

  function getOptionLabel(optionId) {
    return themeRegistry.getLabel(optionId);
  }

  var lighting = isThemeIndependent ? null : ensureLightingApi();

  var studio = null;
  var settingsContainer = null;
  var settingsToggle = null;
  var settingsPanel = null;
  var settingsCurrent = null;
  var settingsStatus = null;
  var modeControls = null;
  var toneControls = null;
  var themeGrid = null;
  var canvasGrid = null;
  var autoNote = null;
  var motionCheckbox = null;
  var vrSelect = null;
  var trapFocusHandler = null;
  var settingsViewportHandler = null;

  if (!isThemeIndependent) {
    settingsContainer = document.createElement("div");
    settingsContainer.className = "nav-settings nav-settings--lighting";

    var panelId = nav.id + "-settings-panel";
    settingsContainer.innerHTML =
      '<button type="button" class="nav-settings-toggle" aria-label="Settings" aria-expanded="false" aria-haspopup="dialog" aria-controls="' + panelId + '">' +
        ICON_SETTINGS +
        '<span>Settings</span>' +
        '<span class="nav-settings-status" aria-hidden="true"></span>' +
      "</button>" +
      '<div class="nav-settings-panel" id="' + panelId + '" role="dialog" aria-modal="true" aria-label="Settings" data-settings-tab="theme" hidden>' +
        '<button type="button" class="nav-settings-close" aria-label="Close settings">&times;</button>' +
        '<div class="nav-settings-head">' +
          '<p class="nav-settings-eyebrow">Theme Controller</p>' +
        "</div>" +
        '<div class="nav-settings-tabs" role="tablist" aria-label="Settings sections">' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-theme" data-tab="theme" aria-controls="' + panelId + '-pane-theme" aria-selected="true">Theme</button>' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-skin" data-tab="skin" aria-controls="' + panelId + '-pane-skin" aria-selected="false" tabindex="-1">Skin</button>' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-background" data-tab="background" aria-controls="' + panelId + '-pane-background" aria-selected="false" tabindex="-1">Background</button>' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-access" data-tab="access" aria-controls="' + panelId + '-pane-access" aria-selected="false" tabindex="-1">Access</button>' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-mine" data-tab="mine" aria-controls="' + panelId + '-pane-mine" aria-selected="false" tabindex="-1"><span data-memory-avatar aria-hidden="true"></span>My Stuff</button>' +
          '<button type="button" role="tab" class="nav-settings-tab" id="' + panelId + '-tab-editor" data-tab="editor" aria-controls="' + panelId + '-pane-editor" aria-selected="false" tabindex="-1">Remix</button>' +
        '</div>' +
        '<p class="nav-settings-current" aria-live="polite"></p>' +
        '<div class="nav-settings-pane" role="tabpanel" data-pane="theme" id="' + panelId + '-pane-theme" aria-labelledby="' + panelId + '-tab-theme">' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Lighting</p>' +
          '<div class="nav-settings-mode" role="group" aria-label="Theme mode">' +
            '<button type="button" class="nav-mode-pill" data-mode="auto" aria-pressed="false">Auto</button>' +
            '<button type="button" class="nav-mode-pill" data-mode="manual" aria-pressed="false">Manual</button>' +
          '</div>' +
          '<p class="nav-auto-note" role="status" aria-live="polite">Following local time — choosing a theme switches to <strong>Manual</strong>.</p>' +
          '<div class="nav-tone-rail" role="group" aria-label="Quick tone">' +
            '<button type="button" class="nav-tone-pill" data-tone="day" aria-label="Day version">' +
              '<span class="nav-tone-icon" aria-hidden="true">&#9728;</span>' +
              '<span class="nav-tone-copy">Day</span>' +
            '</button>' +
            '<button type="button" class="nav-tone-pill" data-tone="night" aria-label="Night version">' +
              '<span class="nav-tone-icon" aria-hidden="true">&#9789;</span>' +
              '<span class="nav-tone-copy">Night</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Palette</p>' +
          '<div class="nav-theme-filter-bar" role="group" aria-label="Filter themes">' +
            '<button type="button" class="nav-theme-filter-pill is-active" data-tone-filter="all" aria-pressed="true">All</button>' +
            '<button type="button" class="nav-theme-filter-pill" data-tone-filter="quiet" aria-pressed="false">Quiet</button>' +
            '<button type="button" class="nav-theme-filter-pill" data-tone-filter="expressive" aria-pressed="false">Expressive</button>' +
            '<button type="button" class="nav-theme-filter-pill" data-tone-filter="light" aria-pressed="false">&#9728; Light</button>' +
            '<button type="button" class="nav-theme-filter-pill" data-tone-filter="dark" aria-pressed="false">&#9789; Dark</button>' +
          '</div>' +
          '<div class="nav-theme-grid" role="group" aria-label="Choose a theme"></div>' +
        '</div>' +
        '</div>' +
        '<div class="nav-settings-pane" role="tabpanel" data-pane="skin" id="' + panelId + '-pane-skin" aria-labelledby="' + panelId + '-tab-skin" hidden>' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Skin</p>' +
          '<p class="nav-settings-note">The shape of the interface: corners, borders, buttons and fonts. Colors still come from your theme.</p>' +
          '<div class="nav-skin-source" role="status" aria-live="polite">' +
            '<span class="nav-skin-source-text"></span>' +
            '<button type="button" class="nav-skin-follow" hidden>&#8634; Match theme</button>' +
          '</div>' +
          '<div class="nav-skin-grid" role="group" aria-label="Choose a skin"></div>' +
        '</div>' +
        '</div>' +
        '<div class="nav-settings-pane" role="tabpanel" data-pane="background" id="' + panelId + '-pane-background" aria-labelledby="' + panelId + '-tab-background" hidden>' +
        '<div class="nav-settings-section">' +
          '<div class="appearance-studio" data-skin-keep>' +
            '<strong>Appearance Studio</strong>' +
            '<div class="studio-view"><canvas width="480" height="200" aria-hidden="true"></canvas>' +
            '<span class="studio-status" role="status"></span></div>' +
            '<label>Intensity <input type="range" min="0" max="100" step="1" value="42" aria-label="Background intensity"><output aria-live="off">42%</output></label>' +
            '<label><input type="checkbox" data-auto checked>Adjust intensity by activity</label>' +
            '<label>Motion <select aria-label="Background motion"><option value="still">Still</option><option value="gentle">Gentle</option><option value="normal">Normal</option></select></label>' +
            '<label><input type="checkbox" data-pointer checked>Pointer effects</label>' +
            '<label><input type="checkbox" data-economy>Save power (lower frame rate)</label>' +
            '<p>These settings apply across themes. Pick a background below for this theme only.</p>' +
            '<div class="studio-actions"><button type="button" data-reset>Reset effects</button><button type="button" data-follow>Use theme default</button></div>' +
          '</div>' +
          '<div class="nav-canvas-grid" role="group" aria-label="Background choices"></div>' +
        '</div>' +
        '</div>' +
        '<div class="nav-settings-pane" role="tabpanel" data-pane="access" id="' + panelId + '-pane-access" aria-labelledby="' + panelId + '-tab-access" hidden>' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Classroom presentation</p>' +
          '<label class="nav-motion-toggle">' +
            '<input type="checkbox" class="nav-presentation-checkbox" />' +
            '<span class="nav-motion-copy"><strong>Present to the class</strong>' +
              '<small>Larger text, solid panels, section stepper (Shift+P, then [ or ]). Turn off to return to your usual preferences.</small></span>' +
          '</label>' +
          '<p class="nav-settings-eyebrow">Accessibility</p>' +
          '<label class="nav-motion-toggle">' +
            '<input type="checkbox" class="nav-focus-checkbox" />' +
            '<span class="nav-motion-copy"><strong>Focus mode</strong>' +
            '<small>Hide decorative backgrounds and pause page effects. Keep lessons, music and simulations running.</small></span>' +
          '</label>' +
          '<label class="nav-motion-toggle">' +
            '<input type="checkbox" class="nav-transparency-checkbox" />' +
            '<span class="nav-motion-track" aria-hidden="true"><span class="nav-motion-thumb"></span></span>' +
            '<span class="nav-motion-copy"><strong>Reduce transparency</strong>' +
              '<small>Use solid navigation and settings surfaces. Your system accessibility preference is also respected.</small></span>' +
          '</label>' +
          '<label class="nav-motion-toggle">' +
            '<input type="checkbox" class="nav-motion-checkbox" />' +
            '<span class="nav-motion-track" aria-hidden="true"><span class="nav-motion-thumb"></span></span>' +
            '<span class="nav-motion-copy">' +
              '<strong>Reduce motion</strong>' +
              '<small>Turns off the animated page background and theme-change fades, regardless of your system setting.</small>' +
            '</span>' +
          '</label>' +
        '</div>' +
        /* VR headset mode lives in vr-mode.js; this is just its switch. */
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">VR headset</p>' +
          '<label class="nav-vr-control">' +
            '<span><strong>VR mode</strong>' +
            '<small>Bigger buttons, a hover ring for the laser pointer, full view for sims, and on-screen keys. Auto turns it on in a headset browser.</small></span>' +
            '<select class="nav-vr-select">' +
              '<option value="auto">Auto</option><option value="on">On</option><option value="off">Off</option>' +
            '</select>' +
          '</label>' +
          '<a class="nav-vr-lab" href="/vr.html">VR Lab: immersive experiences →</a>' +
        '</div>' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Teacher tools</p>' +
          '<button type="button" class="nav-queue-builder-btn">' +
            '<strong>Build Today\u2019s Class Queue</strong>' +
            '<small>Pick lessons and copy one link for class.</small>' +
          '</button>' +
        '</div>' +
        '</div>' +
        /* Filled by visitor-memory.js: history, favorites, books, saved answers, liked projects. */
        '<div class="nav-settings-pane" role="tabpanel" data-pane="mine" id="' + panelId + '-pane-mine" aria-labelledby="' + panelId + '-tab-mine" hidden>' +
          '<div class="memory-profile" data-memory-profile></div>' +
        '</div>' +
        '<div class="nav-settings-pane" role="tabpanel" data-pane="editor" id="' + panelId + '-pane-editor" aria-labelledby="' + panelId + '-tab-editor" hidden>' +
        '<div class="nav-settings-section">' +
          '<p class="nav-settings-eyebrow">Page Remix</p>' +
          '<p class="nav-settings-note">Rewrite a headline or invent a new color scheme. Your copy stays on this device.</p>' +
          '<a class="nav-editor-link" href="/remix.html">Remix this page</a>' +
        '</div></div></div>';

    /* Settings always lives in the nav-wrap row, never inside the hamburger */
    nav.parentNode.appendChild(settingsContainer);

    settingsToggle = settingsContainer.querySelector(".nav-settings-toggle");
    settingsPanel = settingsContainer.querySelector(".nav-settings-panel");
    settingsCurrent = settingsContainer.querySelector(".nav-settings-current");
    settingsStatus = settingsContainer.querySelector(".nav-settings-status");
    modeControls = settingsContainer.querySelector(".nav-settings-mode");
    toneControls = settingsContainer.querySelector(".nav-tone-rail");
    themeGrid = settingsContainer.querySelector(".nav-theme-grid");
    canvasGrid = settingsContainer.querySelector(".nav-canvas-grid");
    autoNote = settingsContainer.querySelector(".nav-auto-note");
    motionCheckbox = settingsContainer.querySelector(".nav-motion-checkbox");
    vrSelect = settingsContainer.querySelector(".nav-vr-select");

    THEME_OPTIONS.forEach(function (option) {
      // A day/night pair is one theme, shown once by its day version.
      if (option.pair && option.tone === "dark") return;
      var optionBtn = document.createElement("button");
      optionBtn.type = "button";
      optionBtn.className = "nav-theme-chip";
      if (option.pair) optionBtn.setAttribute("data-pair", option.pair);
      optionBtn.setAttribute("data-theme", option.id);
      optionBtn.setAttribute("data-tone", option.tone || "light");
      optionBtn.setAttribute("data-family", option.family || "quiet");
      optionBtn.setAttribute("aria-label", option.label + " theme \u2014 " + option.detail);
      optionBtn.setAttribute("aria-pressed", "false");
      optionBtn.setAttribute("data-hint", option.label + " \u2014 " + option.detail);
      var preview = option.preview || ["#f5f5f7", "#ffffff", "#1d1d1f", "#0066cc", "#ffffff"];
      ["bg", "surface", "ink", "accent", "on-accent"].forEach(function (name, index) {
        optionBtn.style.setProperty("--preview-" + name, preview[index]);
      });
      optionBtn.innerHTML =
        '<span class="nav-theme-preview" aria-hidden="true">' +
          '<span class="nav-theme-preview-card"><span>Read &amp; explore</span>' +
          '<span class="nav-theme-preview-line"></span><span class="nav-theme-preview-action">Start</span></span>' +
        '</span>' +
        '<span class="nav-theme-label"><strong>' + (option.id === "day" ? "Day &amp; Night" : option.label) + '</strong><small>' + option.detail + '</small></span>' +
        '<span class="nav-theme-selected" aria-hidden="true">✓</span>';
      optionBtn.addEventListener("click", function () {
        cosTransition();
        // Choosing a paired theme keeps the light you are in.
        var id = option.pair && document.documentElement.dataset.lighting === "night" ? option.pair : option.id;
        if (typeof lighting.setTheme === "function") lighting.setTheme(id);
        else lighting.setPhase(id);
        syncLightingUi();
      });
      themeGrid.appendChild(optionBtn);
    });

    var filterPills = settingsContainer.querySelectorAll(".nav-theme-filter-pill");
    filterPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        var targetTone = pill.getAttribute("data-tone-filter") || "all";
        filterPills.forEach(function (p) {
          var active = p === pill;
          p.classList.toggle("is-active", active);
          p.setAttribute("aria-pressed", active ? "true" : "false");
        });
        var chips = themeGrid.querySelectorAll(".nav-theme-chip");
        chips.forEach(function (chip) {
          var chipTone = chip.getAttribute("data-tone") || "light";
          chip.style.display = (targetTone === "all" || chipTone === targetTone || (chip.hasAttribute("data-pair") && (targetTone === "light" || targetTone === "dark")) || chip.getAttribute("data-family") === targetTone) ? "" : "none";
        });
      });
    });

    // Arrow key navigation across theme chips (WCAG roving focus pattern for radio-group-like grids).
    if (themeGrid) {
      themeGrid.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        var chips = Array.prototype.slice.call(themeGrid.querySelectorAll(".nav-theme-chip:not([disabled])")).filter(function (el) {
          return el.offsetParent !== null;
        });
        var idx = chips.indexOf(document.activeElement);
        if (idx === -1) return;
        e.preventDefault();
        var next = (e.key === "ArrowRight" || e.key === "ArrowDown")
          ? chips[(idx + 1) % chips.length]
          : chips[(idx - 1 + chips.length) % chips.length];
        if (next) next.focus();
      });
    }

    if (modeControls) {
      modeControls.querySelectorAll(".nav-mode-pill").forEach(function (button) {
        button.addEventListener("click", function () {
          var nextMode = button.getAttribute("data-mode");
          if (nextMode === "auto") {
            lighting.setMode("auto");
          } else if (typeof lighting.setTheme === "function") {
            lighting.setTheme(lighting.getCurrentTheme());
          } else {
            lighting.setPhase(lighting.getCurrentPhase());
          }
          syncLightingUi();
        });
      });
    }

    if (toneControls) {
      toneControls.querySelectorAll(".nav-tone-pill").forEach(function (button) {
        button.addEventListener("click", function () {
          var tone = button.getAttribute("data-tone");
          if (!tone) return;
          cosTransition();
          var target = themeForTone(lighting.getCurrentTheme(), tone);
          if (typeof lighting.setTheme === "function") lighting.setTheme(target);
          else lighting.setPhase(target);
          syncLightingUi();
        });
      });
    }

    bindStudio();
    // Canvas background options
    CANVAS_OPTIONS.forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-theme-chip nav-canvas-chip";
      btn.setAttribute("data-canvas-bg", opt.id);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", opt.label + " canvas background \u2014 " + opt.detail);
      btn.innerHTML =
        '<span class="nav-canvas-icon" aria-hidden="true">' + opt.icon + '</span>' +
        '<span class="nav-theme-label">' +
          "<strong>" + opt.label + "</strong>" +
          "<small>" + opt.detail + "</small>" +
        "</span>";
      btn.addEventListener("click", function () {
        var theme = lighting && typeof lighting.getCurrentTheme === "function"
          ? lighting.getCurrentTheme()
          : (document.documentElement.dataset.theme || "day");
        writeCanvasPref(theme, opt.id);
        // Notify canvas-bg.js if loaded on this page

        var ev;
        if (typeof window.CustomEvent === "function") {
          ev = new CustomEvent(CANVAS_EVENT, { detail: { bg: opt.id } });
        } else {
          ev = document.createEvent("CustomEvent");
          ev.initCustomEvent(CANVAS_EVENT, false, false, { bg: opt.id });
        }
        window.dispatchEvent(ev);
        syncCanvasUi();
      });
      canvasGrid.appendChild(btn);
    });

    // Skin chips are built when the Skin tab first opens (see selectSettingsTab),
    // so pages in the default skin never fetch skin-registry.js.
    if (document.documentElement.getAttribute("data-skin") && document.documentElement.getAttribute("data-skin") !== "glass") withSkins(buildSkinUi);

    var focusControl = settingsContainer.querySelector(".nav-focus-checkbox");
    focusControl.checked = document.documentElement.hasAttribute("data-classroom-focus");
    focusControl.addEventListener("change", function () {
      writeStorage(FOCUS_KEY, focusControl.checked ? "on" : "off");
      syncFocus(focusControl.checked);
    });
    window.addEventListener("storage", function (event) {
      if (event.key === FOCUS_KEY || event.key === null) syncFocus(readStorage(FOCUS_KEY) === "on");
    });
    var presentationControl = settingsContainer.querySelector(".nav-presentation-checkbox");
    function syncPresentationControl() {
      presentationControl.checked = Boolean(themeRegistry.isPresentation && themeRegistry.isPresentation());
    }
    syncPresentationControl();
    presentationControl.addEventListener("change", function () {
      if (themeRegistry.setPresentation) themeRegistry.setPresentation(presentationControl.checked);
      if (presentationControl.checked && window.ClassroomOSLoadPresenter) window.ClassroomOSLoadPresenter();
    });
    window.addEventListener("classroomos:presentationchange", syncPresentationControl);

    var queueBuilderBtn = settingsContainer.querySelector(".nav-queue-builder-btn");
    if (queueBuilderBtn) {
      queueBuilderBtn.addEventListener("click", function () {
        closeSettings();
        if (window.ClassroomOSOpenQueueBuilder) window.ClassroomOSOpenQueueBuilder();
      });
    }

    var transparencyControl = settingsContainer.querySelector(".nav-transparency-checkbox");
    transparencyControl.checked = document.documentElement.dataset.reduceTransparency === "true";
    transparencyControl.addEventListener("change", function () {
      document.documentElement.toggleAttribute("data-reduce-transparency", transparencyControl.checked);
      if (transparencyControl.checked) document.documentElement.dataset.reduceTransparency = "true";
      try { localStorage.setItem(GLASS_PREF, String(transparencyControl.checked)); } catch (_) {}
    });
    window.addEventListener("storage", function (event) {
      if (event.key !== GLASS_PREF && event.key !== null) return;
      var reduced = event.key !== null && event.newValue === "true";
      transparencyControl.checked = reduced;
      if (reduced) document.documentElement.dataset.reduceTransparency = "true";
      else document.documentElement.removeAttribute("data-reduce-transparency");
    });

    // Settings tabs (Theme / Background / Access): one section visible at a time, no long scroll.
    var TAB_KEY = "classroomos-settings-tab";
    var tabButtons = Array.prototype.slice.call(settingsContainer.querySelectorAll(".nav-settings-tab"));
    var tabPanes = Array.prototype.slice.call(settingsContainer.querySelectorAll(".nav-settings-pane"));
    var settingsEyebrow = settingsContainer.querySelector(".nav-settings-head .nav-settings-eyebrow");
    var TAB_HEADINGS = {
      theme: "Theme Controller", skin: "Skin", background: "Page Background",
      access: "Access & presentation", mine: "My Stuff", editor: "Remix"
    };
    function selectSettingsTab(name, focus) {
      tabButtons.forEach(function (tab) {
        var on = tab.getAttribute("data-tab") === name;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus();
      });
      tabPanes.forEach(function (pane) { pane.hidden = pane.getAttribute("data-pane") !== name; });
      settingsPanel.setAttribute("data-settings-tab", name);
      if (settingsEyebrow) settingsEyebrow.textContent = TAB_HEADINGS[name] || "Settings";
      writeStorage(TAB_KEY, name);
      refreshStudio();
      if (name === "skin") withSkins(buildSkinUi);
      if (name === "editor" && editorLink) refreshEditorLink();
    }
    var editorLink = settingsContainer.querySelector(".nav-editor-link");
    function refreshEditorLink() {
      editorLink.href = new URL('../../remix.html', new URL(navScriptBase, location.href)).href + '?page=' + encodeURIComponent(location.pathname);
    }
    tabButtons.forEach(function (tab, i) {
      tab.addEventListener("click", function () { selectSettingsTab(tab.getAttribute("data-tab")); });
      tab.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (e.key === "Home") d = -i;
        if (e.key === "End") d = tabButtons.length - 1 - i;
        if (!d) return;
        e.preventDefault();
        selectSettingsTab(tabButtons[(i + d + tabButtons.length) % tabButtons.length].getAttribute("data-tab"), true);
      });
    });
    var savedTab = readStorage(TAB_KEY);
    if (savedTab && tabButtons.some(function (t) { return t.getAttribute("data-tab") === savedTab; })) selectSettingsTab(savedTab);

    syncCanvasUi();

    if (vrSelect) {
      var syncVr = function () {
        vrSelect.value = window.ClassroomOSVR ? window.ClassroomOSVR.preference() : (readStorage(STORAGE_VR_MODE) || "auto");
      };
      syncVr();
      window.addEventListener("classroomos:vrmodechange", syncVr);
      vrSelect.addEventListener("change", function () {
        if (window.ClassroomOSVR) window.ClassroomOSVR.set(vrSelect.value);
        else {
          writeStorage(STORAGE_VR_MODE, vrSelect.value);
          // vr-mode.js is only fetched when it will switch on; load it now for "on".
          if (vrSelect.value === "on" && window.ClassroomOSLoadVrMode) window.ClassroomOSLoadVrMode();
        }
      });
    }

    if (motionCheckbox) {
      motionCheckbox.checked = reducedMotionOverride();
      motionCheckbox.addEventListener("change", function () {
        writeStorage(STORAGE_REDUCED_MOTION, motionCheckbox.checked ? "on" : "off");
        var ev;
        if (typeof window.CustomEvent === "function") {
          ev = new CustomEvent(REDUCED_MOTION_EVENT, { detail: { reducedMotion: motionCheckbox.checked } });
        } else {
          ev = document.createEvent("CustomEvent");
          ev.initCustomEvent(REDUCED_MOTION_EVENT, false, false, { reducedMotion: motionCheckbox.checked });
        }
        window.dispatchEvent(ev);
      });
    }
  }

  function openSettings() {
    if (!settingsContainer) return;
    if (nav.classList.contains("is-open")) closeNav();
    settingsContainer.classList.add("is-open");
    settingsToggle.setAttribute("aria-expanded", "true");
    settingsPanel.hidden = false;
    refreshStudio();
    positionSettingsPanel();
    settingsViewportHandler = function () { positionSettingsPanel(); };
    window.addEventListener("resize", settingsViewportHandler);
    window.addEventListener("scroll", settingsViewportHandler, true);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", settingsViewportHandler);
      window.visualViewport.addEventListener("scroll", settingsViewportHandler);
    }
    var firstInteractive = settingsPanel.querySelector(".nav-settings-close") || settingsPanel.querySelector("button");
    if (firstInteractive) firstInteractive.focus();

    // Install focus trap
    trapFocusHandler = function (e) {
      if (e.key !== "Tab" || !settingsPanel || settingsPanel.hidden) return;
      var focusable = Array.prototype.slice.call(
        settingsPanel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) { return !el.closest("[hidden]"); });
      if (!focusable.length) return;
      var first = focusable[0];
      var last  = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", trapFocusHandler);
  }

  function closeSettings() {
    if (!settingsContainer) return;
    var wasOpen = settingsContainer.classList.contains("is-open");
    settingsContainer.classList.remove("is-open");
    settingsToggle.setAttribute("aria-expanded", "false");
    settingsPanel.hidden = true;
    refreshStudio();
    if (settingsViewportHandler) {
      window.removeEventListener("resize", settingsViewportHandler);
      window.removeEventListener("scroll", settingsViewportHandler, true);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", settingsViewportHandler);
        window.visualViewport.removeEventListener("scroll", settingsViewportHandler);
      }
      settingsViewportHandler = null;
    }
    if (trapFocusHandler) {
      document.removeEventListener("keydown", trapFocusHandler);
      trapFocusHandler = null;
    }
    if (wasOpen && settingsToggle) settingsToggle.focus();
  }

  function positionSettingsPanel() {
    if (!settingsPanel || settingsPanel.hidden || !settingsToggle) return;
    var rect = settingsToggle.getBoundingClientRect();
    var viewport = window.visualViewport;
    var viewportHeight = viewport ? viewport.height : window.innerHeight;
    var viewportWidth = viewport ? viewport.width : window.innerWidth;
    var viewportTop = viewport ? viewport.offsetTop : 0;
    var viewportLeft = viewport ? viewport.offsetLeft : 0;
    var gap = 8;
    var edge = 12;
    var top = Math.max(viewportTop + edge, rect.bottom + gap);
    var right = Math.max(edge, viewportWidth + viewportLeft - rect.right);
    var panelWidth = Math.min(480, Math.max(0, viewportWidth - edge * 2));
    right = Math.max(edge, Math.min(right, viewportWidth - panelWidth - edge));
    var availableHeight = Math.max(0, viewportTop + viewportHeight - top - edge);
    settingsPanel.style.setProperty("--nav-settings-top", top + "px");
    settingsPanel.style.setProperty("--nav-settings-right", right + "px");
    settingsPanel.style.setProperty("--nav-settings-max-height", availableHeight + "px");
  }

  function updateSettingsUi(mode, activeId) {
    if (!themeGrid) return;
    var themeButtons = themeGrid.querySelectorAll(".nav-theme-chip");
    var modeButtons = modeControls ? modeControls.querySelectorAll(".nav-mode-pill") : [];
    var toneButtons = toneControls ? toneControls.querySelectorAll(".nav-tone-pill") : [];

    if (settingsCurrent) {
      settingsCurrent.textContent = mode === "auto"
        ? "Following " + getAutoReason() + ", currently " + getOptionLabel(activeId)
        : getOptionLabel(activeId);
    }

    if (autoNote) {
      var reason = getAutoReason();
      var isSystemBased = reason.indexOf("system") === 0;
      autoNote.innerHTML = isSystemBased
        ? "Following your <strong>system appearance</strong> — choosing a theme switches to <strong>Manual</strong>."
        : "Following <strong>local time</strong> — choosing a theme switches to <strong>Manual</strong>.";
    }

    if (settingsStatus) {
      settingsStatus.textContent = getOptionLabel(activeId);
    }

    modeButtons.forEach(function (button) {
      var isActive = button.getAttribute("data-mode") === mode;
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
      button.classList.toggle("is-active", isActive);
    });

    var isAuto = mode === "auto";

    if (autoNote) {
      autoNote.classList.toggle("is-visible", isAuto);
    }

    toneButtons.forEach(function (button) {
      var tone = button.getAttribute("data-tone");
      var isActive = !!(themeOption(activeId) || {}).pair && themeForTone(activeId, tone) === activeId;
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
      button.classList.toggle("is-active", isActive);
      button.classList.remove("is-muted");
      if (isAuto) {
        button.removeAttribute("aria-disabled");
        button.setAttribute("title", "Choose this theme to use Manual mode");
      } else {
        button.removeAttribute("aria-disabled");
        button.removeAttribute("title");
      }
    });

    themeButtons.forEach(function (button) {
      var isActive = button.getAttribute("data-theme") === activeId || button.getAttribute("data-pair") === activeId;
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
      button.classList.toggle("is-active", isActive);
      button.classList.remove("is-muted");
      if (isAuto) {
        button.removeAttribute("aria-disabled");
        button.setAttribute("title", "Choose this theme to use Manual mode");
      } else {
        button.removeAttribute("aria-disabled");
        var hint = button.getAttribute("data-hint");
        if (hint) button.setAttribute("title", hint); else button.removeAttribute("title");
      }
    });
  }

  function syncLightingUi() {
    if (!lighting) return;
    var activeId = typeof lighting.sync === "function" ? lighting.sync() : document.documentElement.dataset.theme || "day";
    var mode = typeof lighting.getMode === "function" ? lighting.getMode() : "auto";
    var current = typeof lighting.getCurrentTheme === "function"
      ? lighting.getCurrentTheme()
      : (typeof lighting.getCurrentPhase === "function" ? lighting.getCurrentPhase() : activeId);
    updateSettingsUi(mode, current || activeId);
  }




  function refreshStudio() {
    if (!studio) return;
    var engine = window.ClassroomOSCanvasBg;
    var open = !settingsPanel.hidden && settingsPanel.dataset.settingsTab === "background";
    var theme = document.documentElement.dataset.theme || "day";
    var bg = canvasBgForTheme(theme);
    var mode = CANVAS_OPTIONS.find(function (item) { return item.id === bg; });
    var focused = document.documentElement.hasAttribute("data-classroom-focus");
    var paused = focused || reducedMotionOverride() || window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.hasAttribute("data-classroom-presentation") ||
      document.documentElement.hasAttribute("data-classroom-board") || navigator.hardwareConcurrency <= 2;
    var state = engine && engine.environment ? engine.environment() : {};
    var canvas = document.getElementById("site-canvas-bg") || document.getElementById("hero-canvas");
    var amount = state.intensity == null ? (canvas ? Math.round(Number(getComputedStyle(canvas).opacity) * 100) : 42) : state.intensity;
    var slider = studio.querySelector("input[type=range]");
    slider.value = amount;
    slider.setAttribute("aria-valuetext", amount + "%");
    studio.querySelector("output").textContent = amount + "%";
    studio.querySelector("[data-auto]").checked = state.intensity == null;
    studio.querySelector("select").value = state.motion || "normal";
    studio.querySelector("[data-pointer]").checked = state.interactive !== false;
    studio.querySelector("[data-economy]").checked = !!state.economy;
    var screen = studio.querySelector("canvas");
    var note = studio.querySelector(".studio-status");
    var label = mode ? mode.label : bg;
    note.textContent = focused ? "Focus mode is on. Turn it off in Access to show backgrounds." : paused ? "Background paused by accessibility or device settings." :
      !engine ? "Loading background…" : bg === "none" ? "Choose a background below." :
      amount === 0 ? "Raise intensity to show " + label + "." :
      label + " · " + (state.motion === "still" ? "Still preview" : "Live preview");
    screen.hidden = paused || bg === "none" || amount === 0;
    if (engine && engine.preview) engine.preview(open && !screen.hidden ? screen : null);
  }

  function bindStudio() {
    studio = settingsPanel.querySelector(".appearance-studio");
    function apply(options) {
      writeStorage(ENV_KEY, JSON.stringify(options));
      var engine = window.ClassroomOSCanvasBg;
      if (engine && engine.configure) engine.configure(options);
      refreshStudio();
    }
    studio.addEventListener("input", function (event) {
      var target = event.target;
      var engine = window.ClassroomOSCanvasBg;
      var options = engine && engine.environment ? engine.environment() : {};
      if (target.type === "range") options.intensity = Number(target.value);
      else if (target.hasAttribute("data-auto")) options.intensity = target.checked ? null : Number(studio.querySelector("input[type=range]").value);
      else if (target.tagName === "SELECT") options.motion = target.value;
      else if (target.hasAttribute("data-pointer")) options.interactive = target.checked;
      else if (target.hasAttribute("data-economy")) options.economy = target.checked;
      else return;
      apply(options);
    });
    studio.querySelector("[data-reset]").addEventListener("click", function () { apply({}); });
    studio.querySelector("[data-follow]").addEventListener("click", function () {
      var theme = document.documentElement.dataset.theme || "day";
      var prefs = readCanvasPrefs();
      delete prefs[theme];
      writeStorage(STORAGE_CANVAS, JSON.stringify(prefs));
      window.dispatchEvent(new CustomEvent(CANVAS_EVENT, { detail: { bg: canvasBgForTheme(theme) } }));
      syncCanvasUi();
    });
    window.addEventListener("classroomos:canvasready", refreshStudio);
    window.addEventListener("classroomos:presentationchange", refreshStudio);
    window.addEventListener(REDUCED_MOTION_EVENT, refreshStudio);
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", refreshStudio);
    window.addEventListener("storage", function (event) {
      if ([STORAGE_CANVAS, ENV_KEY, STORAGE_REDUCED_MOTION].includes(event.key)) requestAnimationFrame(syncCanvasUi);
    });
  }

  function syncCanvasUi() {
    refreshStudio();
    if (!canvasGrid) return;
    var theme = (lighting && typeof lighting.getCurrentTheme === "function")
      ? lighting.getCurrentTheme()
      : (document.documentElement.dataset.theme || "day");
    var stored = canvasBgForTheme(theme);
    var chips = canvasGrid.querySelectorAll(".nav-canvas-chip");
    chips.forEach(function (chip) {
      var isActive = chip.getAttribute("data-canvas-bg") === stored;
      chip.setAttribute("aria-pressed", isActive ? "true" : "false");
      chip.classList.toggle("is-active", isActive);
    });
  }

  /* Skin layer (Theme → Skin → Background). skin-registry.js is injected by
   * theme-registry.js and may arrive after this script, so wait for it. */
  function withSkins(fn) {
    if (isThemeIndependent) return;
    if (window.ClassroomOSSkins && window.ClassroomOSSkins.set) { fn(window.ClassroomOSSkins); return; }
    var script = document.querySelector("script[data-classroomos-skins]");
    if (!script) {
      script = document.createElement("script");
      script.src = rootPrefix + "assets/js/skin-registry.js";
      script.dataset.classroomosSkins = "true";
      document.head.appendChild(script);
    }
    script.addEventListener("load", function () { if (window.ClassroomOSSkins) fn(window.ClassroomOSSkins); }, { once: true });
  }

  function buildSkinUi(skins) {
    if (!settingsContainer) return;
    var grid = settingsContainer.querySelector(".nav-skin-grid");
    if (!grid || grid.childElementCount) return;
    skins.SKINS.forEach(function (skin) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-theme-chip nav-skin-chip";
      btn.setAttribute("data-skin-option", skin.id);
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", skin.label + " skin \u2014 " + skin.detail);
      btn.setAttribute("title", skin.detail);
      var pv = skin.preview || {};
      btn.innerHTML =
        '<span class="nav-skin-sample" aria-hidden="true"><span class="nav-skin-sample-btn">Start</span></span>' +
        '<span class="nav-theme-label"><strong>' + skin.label + '</strong><small>' + skin.era + '</small></span>' +
        '<span class="nav-theme-selected" aria-hidden="true">\u2713</span>';
      var sample = btn.querySelector(".nav-skin-sample");
      sample.style.setProperty("--s-radius", pv.radius || "12px");
      sample.style.setProperty("--s-control", pv.control || "999px");
      sample.style.setProperty("--s-border", pv.border || "1px solid");
      sample.style.setProperty("--s-shadow", pv.shadow || "none");
      sample.style.setProperty("--s-font", pv.font || "inherit");
      btn.addEventListener("click", function () {
        cosTransition();
        skins.set(skin.id);
        syncSkinUi();
      });
      grid.appendChild(btn);
    });
    var follow = settingsContainer.querySelector(".nav-skin-follow");
    follow.addEventListener("click", function () { skins.follow(); syncSkinUi(); });
    window.addEventListener(skins.CHANGE_EVENT, syncSkinUi);
    window.addEventListener(LIGHTING_EVENT, function () { setTimeout(syncSkinUi, 0); });
    syncSkinUi();
  }

  function syncSkinUi() {
    var skins = window.ClassroomOSSkins;
    if (!settingsContainer || !skins || !skins.current) return;
    var current = skins.current();
    var pinned = skins.pinned();
    var themeId = document.documentElement.dataset.theme || "day";
    var themeLabel = themeRegistry.getLabel ? themeRegistry.getLabel(themeId) : themeId;
    var suggested = skins.themeDefault(themeId);
    settingsContainer.querySelectorAll(".nav-skin-chip").forEach(function (chip) {
      var on = chip.getAttribute("data-skin-option") === current;
      chip.setAttribute("aria-pressed", on ? "true" : "false");
      chip.classList.toggle("is-active", on);
    });
    var text = settingsContainer.querySelector(".nav-skin-source-text");
    var follow = settingsContainer.querySelector(".nav-skin-follow");
    if (!text || !follow) return;
    if (pinned) {
      text.textContent = "Kept on " + skins.get(current).label + " for every theme.";
      follow.hidden = false;
      follow.textContent = "\u21BA Match theme (" + skins.get(suggested).label + ")";
    } else {
      text.textContent = "Following your theme: " + themeLabel + " \u2192 " + skins.get(current).label + ".";
      follow.hidden = true;
    }
  }

  function ensureCanvasBackgroundEngine() {
    if (document.documentElement.hasAttribute("data-classroom-board")) return;
    if (document.querySelector('script[src*="/canvas-bg.js"]')) return;
    if (isThemeIndependent || window.ClassroomOSCanvasBg || document.querySelector('script[data-classroomos-canvas-bg="true"]')) return;

    var src = "assets/js/canvas-bg.js";
    var navScript = Array.prototype.slice.call(document.scripts).find(function (script) {
      return /(^|\/)nav-mobile\.js(?:[?#].*)?$/.test(script.getAttribute("src") || script.src || "");
    });

    if (navScript) {
      src = (navScript.getAttribute("src") || navScript.src).replace(/nav-mobile\.js(?:[?#].*)?$/, "canvas-bg.js");
    }

    var script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.dataset.classroomosCanvasBg = "true";
    document.head.appendChild(script);
  }

  // Keep the original buttons and their listeners when moving shortcuts.
  var narrowHeader = window.matchMedia("(max-width: 560px)");
  var shortcuts = [musicContainer, whiteboardContainer].filter(Boolean);
  var slots = shortcuts.map(function (tool) {
    var slot = document.createComment("header shortcut");
    tool.before(slot);
    tool.addEventListener("click", function () {
      if (nav.contains(tool)) closeNav();
    });
    return slot;
  });
  function placeShortcuts() {
    shortcuts.forEach(function (tool, i) {
      if (narrowHeader.matches) nav.appendChild(tool);
      else slots[i].after(tool);
    });
  }
  placeShortcuts();
  narrowHeader.addEventListener("change", placeShortcuts);

  // Rebuild on demand so late-loaded headings and hidden lesson tabs stay in sync.
  var lessonPage = /(?:^|\/)lessons\//.test(location.pathname);
  if (lessonPage) document.body.classList.add("cos-lesson");

  function updateSectionJump() {
    var old = nav.querySelector(".cos-section-jump");
    if (old) old.remove();
    if (!lessonPage || window.innerWidth > 1280) return;
    var headings = Array.from(document.querySelectorAll("main h2, .ll-sim h2")).filter(function (h) {
      return h.textContent.trim() && !h.closest(
        "[data-creation-app], .ll-panel, dialog, [role=dialog], [aria-hidden=true], [hidden], [inert], [contenteditable]"
      ) && h.getClientRects().length && getComputedStyle(h).visibility === "visible";
    });
    if (headings.length < 2) return;
    var jump = document.createElement("select");
    jump.className = "cos-section-jump";
    jump.setAttribute("aria-label", "Jump to lesson section");
    jump.add(new Option("In this lesson", ""));
    headings.forEach(function (h, index) {
      jump.add(new Option((index + 1) + ". " + h.textContent.trim().replace(/\s+/g, " "), String(index)));
    });
    jump.addEventListener("change", function () {
      if (!jump.value) return;
      var target = headings[Number(jump.value)];
      closeNav();
      if (!target.hasAttribute("tabindex")) {
        target.tabIndex = -1;
        target.addEventListener("blur", function () { target.removeAttribute("tabindex"); }, { once: true });
      }
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "instant" });
    });
    nav.prepend(jump);
  }

  var collapsedNav = window.matchMedia("(max-width: 1280px)");
  collapsedNav.addEventListener("change", function () {
    if (nav.classList.contains("is-open")) closeNav();
  });

  function openNav() {
    closeSettings();
    nav.scrollTop = 0;
    updateSectionJump();
    nav.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    btn.setAttribute("aria-label", "Close navigation");
    btn.innerHTML = ICON_CLOSE;
  }

  function closeNav() {
    nav.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Open navigation");
    btn.innerHTML = ICON_MENU;
    closeSettings();
  }

  btn.addEventListener("click", function () {
    nav.classList.contains("is-open") ? closeNav() : openNav();
  });

  if (settingsToggle) {
    settingsToggle.addEventListener("click", function () {
      settingsContainer.classList.contains("is-open") ? closeSettings() : openSettings();
    });
    var settingsClose = settingsPanel.querySelector(".nav-settings-close");
    if (settingsClose) settingsClose.addEventListener("click", closeSettings);
  }

  document.addEventListener("click", function (e) {
    // composedPath() is fixed at dispatch, so a click that re-renders its own button
    // (the My Stuff remove buttons) still counts as inside the panel.
    var path = e.composedPath();
    if (path.indexOf(header) === -1) {
      closeNav();
      return;
    }

    if (settingsContainer && path.indexOf(settingsContainer) === -1) closeSettings();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (settingsContainer && settingsContainer.classList.contains("is-open")) {
        closeSettings();
        e.preventDefault();
        e.stopPropagation();
      } else if (nav.classList.contains("is-open") && !nav.querySelector(".nav-dd-wrap.is-open")) {
        closeNav();
        btn.focus();
        e.preventDefault();
        e.stopPropagation();
      }
    }
  });

  if (!isThemeIndependent) {
    window.addEventListener(LIGHTING_EVENT, function (event) {
      if (!event || !event.detail) {
        syncLightingUi();
        syncCanvasUi();
        return;
      }

      updateSettingsUi(event.detail.mode || "auto", event.detail.theme || event.detail.phase || "day");
      syncCanvasUi();
    });

    syncLightingUi();

    window.addEventListener("storage", function (event) {
      if (motionCheckbox && event && event.key === STORAGE_REDUCED_MOTION) {
        motionCheckbox.checked = reducedMotionOverride();
      }
    });
  }

  // Avoid downloading the animation engine when the current background is off.
  // The engine reads the latest saved preference during its own initialization.
  function loadEnabledBackground() {
    if (canvasBgForTheme(document.documentElement.dataset.theme || "day") === "none") return;
    ensureCanvasBackgroundEngine();
    window.removeEventListener(CANVAS_EVENT, loadEnabledBackground);
    window.removeEventListener(LIGHTING_EVENT, loadEnabledBackground);
    window.removeEventListener("storage", loadEnabledBackground);
  }
  window.addEventListener(CANVAS_EVENT, loadEnabledBackground);
  window.addEventListener(LIGHTING_EVENT, loadEnabledBackground);
  window.addEventListener("storage", loadEnabledBackground);
  loadEnabledBackground();
}());

// ── Nav dropdowns ───────────────────────────────────────────────────
(function () {
  var TINKERCAD_CLASSES = [
    { label: "Microschool",              url: "https://www.tinkercad.com/joinclass/4GCH4RH2J" },
    { label: "Period 2 Robotics/Coding", url: "https://www.tinkercad.com/joinclass/FKE9NVCHB" },
    { label: "Period 3 Robotics/Coding", url: "https://www.tinkercad.com/joinclass/PUA5MPIDG" },
    { label: "Period 5 Enrichment Wheel",url: "https://www.tinkercad.com/joinclass/ZNWEZ4N6G" },
    { label: "Technical Elements",       url: "https://www.tinkercad.com/joinclass/C4FR4RPSJ" },
    { label: "Friday Study Hall",        url: "https://www.tinkercad.com/joinclass/4JMSDSC5Z" }
  ];

  /* Which nav link labels get a dropdown, and what goes inside */
  // Root-absolute so these resolve correctly from any nesting depth (this
  // repo is a username.github.io repo, served at the domain root — a bare
  // "showcase.html" instead 404s when this dropdown opens from e.g.
  // lessons/cosmology/arecibo-message.html).
  var DROPDOWN_CONFIG = {
    "Showcase": {
      items: [
        { label: "🎨 Browse All",    href: "/showcase.html" },
        { label: "🏫 Class Groups",  action: "cohort-picker" },
        { label: "📐 Tinkercad",     action: "tinkercad-picker" }
      ]
    },
    "Apps": {
      items: [
        { label: "🎛️ Music Lab (DAW)", href: "/music-lab.html" },
        { label: "🎶 Practice Room",   href: "/practice-room.html" },
        { label: "🧱 3D Workbench",    href: "/workbench.html" },
        { label: "⚙️ Forge Fab Studio", href: "/forge.html" },
        { label: "🖨️ Print Prep",       href: "/print-prep.html" },
        { label: "🎮 Game Studio 3D",   href: "/game-studio.html" },
        { divider: true },
        { label: "🧩 Scratch",         href: "https://scratch.mit.edu/", external: true },
        { label: "📝 VS Code",         href: "https://vscode.dev/",     external: true },
        { label: "🏫 Code.org",        href: "https://studio.code.org/", external: true },
        { label: "📐 Tinkercad class…", action: "tinkercad-picker" },
        { divider: true },
        { label: "⬇️ Downloads",        href: "/class-downloads.html" },
        { label: "View all apps →",    href: "/applications.html" }
      ]
    },
    "Library": {
      items: [
        { label: "📖 Recipe Book",   href: "/library.html" },
        { label: "📚 Classics",      href: "/library.html#section-classics" },
        { divider: true },
        { label: "🎬 Video Library", href: "/video-library.html" }
      ]
    }
  };

  /* Open a modal that's already on the current page, or build one on the fly */
  function triggerAction(action) {
    var el = document.getElementById(action);
    if (el) {
      el.hidden = false;
      el.classList.remove("hidden");
      var first = el.querySelector("button, [href], input");
      if (first) first.focus();
      return;
    }

    if (action === "tinkercad-picker") {
      openTinkercadOverlay();
      return;
    }

    /* Fallback: navigate to showcase.html and let it open the modal via hash.
       Root-absolute so this still resolves correctly from a nested lesson page. */
    window.location.href = "/showcase.html#" + action;
  }

  function openTinkercadOverlay() {
    /* Remove any stale overlay from a previous open */
    var old = document.getElementById("nav-tinkercad-overlay");
    if (old) old.remove();

    var overlay = document.createElement("section");
    overlay.id = "nav-tinkercad-overlay";
    overlay.className = "class-picker";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "nav-tc-title");

    var backdrop = document.createElement("div");
    backdrop.className = "class-picker-backdrop";

    var panel = document.createElement("div");
    panel.className = "class-picker-panel";
    panel.setAttribute("tabindex", "-1");

    var h2 = document.createElement("h2");
    h2.id = "nav-tc-title";
    h2.textContent = "What class are you in?";

    var p = document.createElement("p");
    p.textContent = "Pick your class to open the correct Tinkercad join code. Then type your name on the next screen.";

    var grid = document.createElement("div");
    grid.className = "class-picker-grid";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Tinkercad class links");

    TINKERCAD_CLASSES.forEach(function (cls) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = cls.label;
      btn.addEventListener("click", function () {
        window.open(cls.url, "_blank", "noreferrer noopener");
        close();
      });
      grid.appendChild(btn);
    });

    var actions = document.createElement("div");
    actions.className = "class-picker-actions";
    var cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", close);
    actions.appendChild(cancelBtn);

    panel.appendChild(h2);
    panel.appendChild(p);
    panel.appendChild(grid);
    panel.appendChild(actions);
    overlay.appendChild(backdrop);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    panel.focus();

    backdrop.addEventListener("click", close);

    var onKey = function (e) {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    function close() {
      overlay.remove();
      document.removeEventListener("keydown", onKey);
    }
  }

  function buildPanel(items) {
    var panel = document.createElement("div");
    panel.className = "nav-dd-panel";
    panel.setAttribute("role", "menu");

    items.forEach(function (item) {
      if (item.divider) {
        var hr = document.createElement("div");
        hr.className = "nav-dd-divider";
        panel.appendChild(hr);
        return;
      }

      if (item.sub) {
        /* Expandable sub-list (e.g. Tinkercad class picker) */
        var subWrap = document.createElement("div");

        var subBtn = document.createElement("button");
        subBtn.type = "button";
        subBtn.className = "nav-dd-item";
        subBtn.setAttribute("aria-expanded", "false");
        subBtn.textContent = item.label;

        var subList = document.createElement("div");
        subList.className = "nav-dd-sub";
        subList.hidden = true;

        item.sub.forEach(function (s) {
          var a = document.createElement("a");
          a.href = s.url;
          a.target = "_blank";
          a.rel = "noreferrer noopener";
          a.setAttribute("role", "menuitem");
          a.textContent = s.label;
          subList.appendChild(a);
        });

        subBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = !subList.hidden;
          subList.hidden = open;
          subBtn.setAttribute("aria-expanded", String(!open));
        });

        subWrap.appendChild(subBtn);
        subWrap.appendChild(subList);
        panel.appendChild(subWrap);
        return;
      }

      if (item.action) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nav-dd-item";
        btn.setAttribute("role", "menuitem");
        btn.textContent = item.label;
        btn.addEventListener("click", function () { triggerAction(item.action); });
        panel.appendChild(btn);
        return;
      }

      var a = document.createElement("a");
      a.href = item.href || "#";
      a.setAttribute("role", "menuitem");
      if (item.external) { a.target = "_blank"; a.rel = "noreferrer noopener"; }
      a.textContent = item.label;
      panel.appendChild(a);
    });

    return panel;
  }

  function initDropdowns() {
    var siteNav = document.querySelector(".site-nav");
    if (!siteNav) return;

    var links = siteNav.querySelectorAll("a[href]");
    var openDd = null;
    var collapsedNav = window.matchMedia("(max-width: 1280px)");
    collapsedNav.addEventListener("change", function () {
      if (!openDd) return;
      openDd.classList.remove("is-open");
      openDd.querySelector(".nav-dd-trigger").setAttribute("aria-expanded", "false");
      openDd = null;
    });

    links.forEach(function (link) {
      var label = link.textContent.trim();
      var config = DROPDOWN_CONFIG[label];
      if (!config) return;

      var li = link.parentNode;
      li.classList.add("nav-dd-wrap");

      /* Keep the page link as-is (a <button> can't contain an <a> — that
       * invalid nesting used to make the link inherit the outer button's
       * hover/focus styling on top of its own, so the two fought over
       * hover transitions on every pointer move). Add a sibling caret
       * button instead of wrapping the link in one. */
      link.classList.add("nav-dd-label");

      var trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "nav-dd-trigger";
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", label + " menu");
      trigger.innerHTML = '<span class="nav-dd-caret" aria-hidden="true"><svg viewBox="0 0 12 12" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg></span>';

      var panel = buildPanel(config.items);
      li.appendChild(trigger);
      li.appendChild(panel);

      trigger.addEventListener("click", function (e) {
        e.preventDefault();
        var isOpen = li.classList.contains("is-open");
        if (openDd && openDd !== li) {
          openDd.classList.remove("is-open");
          openDd.querySelector(".nav-dd-trigger").setAttribute("aria-expanded", "false");
        }
        li.classList.toggle("is-open", !isOpen);
        trigger.setAttribute("aria-expanded", String(!isOpen));
        openDd = isOpen ? null : li;
      });
    });

    document.addEventListener("click", function (e) {
      if (openDd && !openDd.contains(e.target)) {
        openDd.classList.remove("is-open");
        var t = openDd.querySelector(".nav-dd-trigger");
        if (t) t.setAttribute("aria-expanded", "false");
        openDd = null;
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && openDd) {
        openDd.classList.remove("is-open");
        var t = openDd.querySelector(".nav-dd-trigger");
        if (t) { t.setAttribute("aria-expanded", "false"); t.focus(); }
        openDd = null;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDropdowns);
  } else {
    initDropdowns();
  }
}());

// Helper scripts (command palette, contrast guard, glossary, VR mode, service worker, My Stuff)
// are listed in page-modules.js, host "site". build-dist.mjs inlines that file above this one,
// so production makes no extra request; the dev server fetches it.
(function () {
  var base = document.currentScript && document.currentScript.src;
  function withPageModules(fn) {
    if (window.ClassroomOSPageModules) { fn(window.ClassroomOSPageModules); return; }
    var core = document.querySelector('script[data-page-modules-core="true"]');
    if (!core) {
      core = document.createElement('script');
      core.src = base ? new URL('page-modules.js', base).href : '/assets/js/page-modules.js';
      core.dataset.pageModulesCore = 'true';
      document.head.appendChild(core);
    }
    core.addEventListener('load', function () { fn(window.ClassroomOSPageModules); }, { once: true });
  }
  // Settings → Access → VR mode: On loads it right away, even on a laptop.
  window.ClassroomOSLoadVrMode = function () {
    withPageModules(function (modules) { modules.load('vr-mode', base); });
  };
  window.ClassroomOSLoadPresenter = function () {
    withPageModules(function (modules) { modules.load('presenter-mode', base); });
  };
  window.ClassroomOSOpenQueueBuilder = function () {
    withPageModules(function (modules) {
      modules.load('class-queue', base);
      var tries = 0;
      (function waitOpen() {
        if (window.ClassroomOSQueue && typeof window.ClassroomOSQueue.openBuilder === 'function') {
          window.ClassroomOSQueue.openBuilder();
          return;
        }
        if (++tries < 40) window.setTimeout(waitOpen, 60);
      }());
    });
  };
  if (!window.__classroomosPresentKeyBound) {
    window.__classroomosPresentKeyBound = true;
    document.addEventListener('keydown', function (e) {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'P' && e.key !== 'p')) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.documentElement.dataset.themeScope === 'independent' ||
          (document.body && document.body.dataset.themeScope === 'independent')) return;
      var reg = window.ClassroomOSThemeRegistry;
      if (!reg || typeof reg.setPresentation !== 'function') return;
      e.preventDefault();
      var next = !(reg.isPresentation && reg.isPresentation());
      reg.setPresentation(next);
      if (next && window.ClassroomOSLoadPresenter) window.ClassroomOSLoadPresenter();
    });
  }
  withPageModules(function (modules) { modules.boot('site', base); });
}());

// Phones: tuck the sticky site header away while reading (scroll down) and bring it back on any
// scroll up. Header audit: it was the one piece of chrome pinned on every page (45px of 844).
// Phones held sideways count too: there the header is 45px of a ~340px screen.
// Lesson-layout one-screen apps (.ll-viewport[data-ll-fit]) never scroll the document; their .ll-sim
// column scrolls, so follow that instead, and fold the header's height away (it sits in the flex
// column, so moving it alone would leave a gap). Other lessons scroll the document on phones.
// Always visible near the top, while the menu/settings is open, or while focus is inside it.
// Opt out per page with <html data-header-autohide="off">.
(function () {
  if (!window.matchMedia) return;
  var phone = window.matchMedia("(max-width: 720px), (orientation: landscape) and (max-height: 500px)");
  var root = document.documentElement;
  var header = null, column = null, scroller = null, lastY = 0, ticking = false, MIN_Y = 120, STEP = 10;

  function setHidden(hide) {
    if (hide) {
      root.style.setProperty("--site-header-h", (scroller ? header.offsetHeight : 0) + "px");
      root.setAttribute("data-header-hidden", "true");
    } else root.removeAttribute("data-header-hidden");
  }
  function pinned() {
    return !header
      || header.contains(document.activeElement)
      || !!header.querySelector(".site-nav.is-open, .nav-settings.is-open, [aria-expanded='true']");
  }
  function update() {
    ticking = false;
    findScroller();
    var y = scroller ? scroller.scrollTop : (window.pageYOffset || 0);
    var max = scroller
      ? Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      : Math.max(0, root.scrollHeight - window.innerHeight);
    if (!phone.matches || root.getAttribute("data-header-autohide") === "off" || y < MIN_Y || pinned()) {
      setHidden(false); lastY = y; return;
    }
    if (y < 0 || y >= max - 2) return;          // iOS rubber-band at either end: ignore
    var delta = y - lastY;
    if (Math.abs(delta) < STEP) return;
    setHidden(delta > 0);
    lastY = y;
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }
  // Turning a tablet or resizing can swap which one scrolls.
  function findScroller() {
    var next = column && /auto|scroll/.test(window.getComputedStyle(column).overflowY) ? column : null;
    if (next !== scroller) { scroller = next; lastY = next ? next.scrollTop : (window.pageYOffset || 0); }
  }
  function init() {
    header = document.querySelector(".site-header");
    if (!header) return;
    var shell = header.parentElement && header.parentElement.classList.contains("ll-viewport") ? header.parentElement : null;
    column = shell ? shell.querySelector(".ll-sim") : null;
    findScroller();
    var pos = window.getComputedStyle(header).position;
    if (!column && pos !== "sticky" && pos !== "fixed") return;
    var style = document.createElement("style");
    style.textContent =
      "@media (max-width:720px),(orientation:landscape) and (max-height:500px){.site-header{transition:transform .22s ease}" +
      "html[data-header-hidden='true'] .site-header{transform:translateY(-100%)}" +
      ".ll-viewport>.site-header{transition:transform .22s ease,margin-top .22s ease}" +
      "html[data-header-hidden='true'] .ll-viewport>.site-header{margin-top:calc(-1 * var(--site-header-h,0px))}}" +
      "@media (prefers-reduced-motion:reduce){.site-header,.ll-viewport>.site-header{transition:none}}" +
      "@media print{html[data-header-hidden='true'] .site-header{transform:none;margin-top:0}}";
    document.head.appendChild(style);
    lastY = scroller ? scroller.scrollTop : (window.pageYOffset || 0);
    if (column) column.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    header.addEventListener("focusin", function () { setHidden(false); });
    header.addEventListener("click", function () { window.setTimeout(update, 0); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
}());

// Tables wider than their column scroll sideways on their own instead of running off the screen
// (inside .ll-sim, overflow-x: hidden, the rest was simply cut off on phones). Only tables that
// overflow and aren't already in a scroller get .cos-table-scroll (styled in classroom-home.css,
// so it works under a strict CSP); rechecked after late content and on resize / rotation.
(function () {
  function scrolls(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var ox = window.getComputedStyle(p).overflowX;
      if (ox === "auto" || ox === "scroll") return !p.classList.contains("ll-sim");
    }
    return false;
  }
  function check() {
    var tables = document.querySelectorAll("main table, .ll-sim table");
    // Restore natural widths together, measure once, then apply scrolling.
    tables.forEach(function (table) { table.classList.remove("cos-table-scroll"); });
    var wide = Array.from(tables).filter(function (table) {
      var box = table.parentElement;
      return box && table.offsetWidth > box.clientWidth + 2 &&
        !table.closest("svg, [data-score], .tl") && !scrolls(table);
    });
    wide.forEach(function (table) { table.classList.add("cos-table-scroll"); });
  }
  var timer = 0;
  function later() { window.clearTimeout(timer); timer = window.setTimeout(check, 250); }
  window.addEventListener("load", function () { check(); window.setTimeout(check, 1500); }, { once: true });
  window.addEventListener("resize", later, { passive: true });
}());

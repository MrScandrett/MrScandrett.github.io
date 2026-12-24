/* ================================================================
   ClassroomOS — Global Command Palette
   Trigger: Cmd+K (Mac) / Ctrl+K (Win/Linux)
   Self-contained: injects own CSS & DOM, fetches search-index.json
   ================================================================ */
(function () {
  'use strict';

  // ── Path detection ──────────────────────────────────────────────
  var path = location.pathname;
  // Count directory segments between root and the current file (e.g.
  // /lessons/physics/mechanics/pendulum.html -> 2), so BASE works regardless of how
  // deeply nested a page is (lessons/<category>/file.html, lessons/<category>/sub/file.html, ...).
  var segments = path.split('/').filter(Boolean);
  if (segments.length && /\.[a-z0-9]+$/i.test(segments[segments.length - 1])) segments.pop();
  var BASE = '../'.repeat(segments.length);

  // ── State ───────────────────────────────────────────────────────
  var isOpen = false;
  var index = [];
  var filtered = [];
  var activeIdx = -1;
  var loaded = false;

  // ── CSS ─────────────────────────────────────────────────────────
  var css = `
  /* Colours are the header's own glass tokens, so search follows the theme the way Settings does. */
  #cp-overlay {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(8, 12, 22, 0.5);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    align-items: flex-start;
    justify-content: center;
    padding-top: 12vh;
    box-sizing: border-box;
  }
  #cp-overlay.cp-open {
    display: flex;
    animation: cpFadeIn 0.15s ease;
  }
  @keyframes cpFadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  #cp-modal {
    --cp-bg: var(--glass-solid, #f6f8fc);
    --cp-ink: var(--glass-ink, #17233a);
    --cp-muted: var(--glass-muted, #344054);
    --cp-line: var(--glass-border, rgba(52, 64, 84, 0.3));
    --cp-accent: var(--accent, #0066cc);
    width: 100%;
    max-width: 600px;
    max-height: 70vh;
    background: var(--cp-bg);
    color: var(--cp-ink);
    border: 1px solid var(--cp-line);
    border-radius: 16px;
    box-shadow: 0 32px 80px rgba(0,0,0,0.4);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    animation: cpSlideIn 0.18s cubic-bezier(0.34,1.2,0.64,1);
    margin: 0 1rem;
  }
  /* The glass navy is the same in every dark theme; this one is the theme's own. */
  html[data-lighting="night"] #cp-modal { --cp-bg: var(--surface-elevated, var(--glass-solid, #101827)); }
  @keyframes cpSlideIn {
    from { transform: translateY(-12px) scale(0.97); opacity: 0; }
    to   { transform: translateY(0) scale(1); opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) {
    #cp-overlay.cp-open, #cp-modal { animation: none; }
  }
  #cp-input-wrap {
    display: flex;
    align-items: center;
    padding: 0 0.5rem 0 1rem;
    border-bottom: 1px solid var(--cp-line);
    gap: 0.5rem;
    flex-shrink: 0;
  }
  #cp-search-icon {
    color: var(--cp-muted);
    flex-shrink: 0;
    display: block;
    width: 1.2rem;
    height: 1.2rem;
  }
  #cp-input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: none;
    outline: none !important;
    box-shadow: none;
    color: var(--cp-ink);
    font-size: max(16px, 1.05rem);
    font-family: inherit;
    padding: 1rem 0;
    caret-color: var(--cp-accent);
  }
  #cp-input::placeholder {
    color: var(--cp-muted);
    opacity: 0.85;
  }
  #cp-clear, #cp-close {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--cp-muted);
    font: inherit;
    line-height: 1;
    min-width: 44px;
    min-height: 44px;
    border-radius: 10px;
    flex-shrink: 0;
  }
  #cp-clear { display: none; font-size: 1.1rem; }
  #cp-close { padding: 0 0.6rem; font-size: 0.9rem; font-weight: 700; color: var(--cp-accent); }
  #cp-clear:hover, #cp-close:hover {
    background: color-mix(in srgb, var(--cp-ink) 9%, transparent);
  }
  #cp-results {
    overflow-y: auto;
    overscroll-behavior: contain;
    flex: 1;
    min-height: 0;
    padding: 0.4rem 0;
    scroll-behavior: smooth;
  }
  .cp-group-label {
    font-size: 0.67rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--cp-muted);
    padding: 0.65rem 1rem 0.25rem;
  }
  .cp-group-label:first-child {
    padding-top: 0.35rem;
  }
  #cp-results .cp-item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 48px;
    box-sizing: border-box;
    padding: 0.6rem 1rem;
    cursor: pointer;
    text-decoration: none;
    color: var(--cp-ink);
  }
  #cp-results .cp-item:hover {
    background: color-mix(in srgb, var(--cp-ink) 7%, transparent);
  }
  #cp-results .cp-item.cp-active {
    background: color-mix(in srgb, var(--cp-accent) 16%, transparent);
    box-shadow: inset 3px 0 0 var(--cp-accent);
  }
  .cp-item-icon {
    font-size: 1.1rem;
    width: 1.8rem;
    text-align: center;
    flex-shrink: 0;
    line-height: 1;
  }
  .cp-item-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .cp-item-title {
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--cp-ink);
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
  .cp-item-title mark {
    background: transparent;
    color: inherit;
    text-decoration: underline 2px var(--cp-accent);
    text-underline-offset: 3px;
  }
  .cp-item-desc {
    font-size: 0.75rem;
    color: var(--cp-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 0.05rem;
  }
  .cp-item-arrow {
    color: var(--cp-muted);
    font-size: 0.85rem;
    flex-shrink: 0;
  }
  #cp-empty {
    padding: 2.5rem 1rem;
    text-align: center;
    color: var(--cp-muted);
    font-size: 0.9rem;
  }
  #cp-footer {
    flex-shrink: 0;
    border-top: 1px solid var(--cp-line);
    padding: 0.5rem 1rem;
    display: flex;
    gap: 1.2rem;
    align-items: center;
  }
  .cp-hint, #cp-trigger-hint {
    font-size: 0.7rem;
    color: var(--cp-muted);
  }
  .cp-hint {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  .cp-hint kbd {
    background: color-mix(in srgb, var(--cp-ink) 8%, transparent);
    border: 1px solid var(--cp-line);
    border-radius: 4px;
    padding: 1px 5px;
    font-family: inherit;
    font-size: 0.68rem;
  }
  #cp-trigger-hint { margin-left: auto; }
  /* Touch screens: keyboard hints mean nothing there, and the box must fit the space the on-screen
     keyboard leaves (--cp-vh is the visual viewport's height, kept by fitViewport). */
  @media (hover: none) and (pointer: coarse) {
    #cp-footer { display: none; }
  }
  @media (max-width: 680px), (max-height: 500px) {
    #cp-overlay { padding-top: max(0.6rem, env(safe-area-inset-top)); }
    #cp-modal {
      margin: 0 max(0.6rem, env(safe-area-inset-right)) 0 max(0.6rem, env(safe-area-inset-left));
      max-height: calc(var(--cp-vh, 100dvh) - 1.2rem - env(safe-area-inset-top));
    }
    .cp-hint:not(:first-child):not(:last-child) { display: none; }
  }
  `;

  // ── Inject CSS ──────────────────────────────────────────────────
  var styleEl = document.createElement('style');
  styleEl.id = 'cp-styles';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── Build DOM ───────────────────────────────────────────────────
  var overlay = document.createElement('div');
  overlay.id = 'cp-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Search ClassroomOS');
  overlay.innerHTML = `
    <div id="cp-modal">
      <div id="cp-input-wrap">
        <svg id="cp-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg>
        <input id="cp-input" type="text" placeholder="Search lessons and pages" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="cp-results" aria-label="Search lessons, topics, and pages" />
        <button type="button" id="cp-clear" aria-label="Clear search">✕</button>
        <button type="button" id="cp-close" aria-label="Close search">Close</button>
      </div>
      <div id="cp-results" role="listbox" aria-label="Search results"></div>
      <div id="cp-footer">
        <span class="cp-hint"><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span class="cp-hint"><kbd>↵</kbd> open</span>
        <span class="cp-hint"><kbd>esc</kbd> close</span>
        <span id="cp-trigger-hint">⌘K</span>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  var inputEl   = document.getElementById('cp-input');
  var clearBtn  = document.getElementById('cp-clear');
  var resultsEl = document.getElementById('cp-results');
  var closeBtn  = document.getElementById('cp-close');
  var opener = null;

  // The part of the page the on-screen keyboard leaves visible.
  function fitViewport() {
    var vv = window.visualViewport;
    if (vv) overlay.style.setProperty('--cp-vh', Math.round(vv.height) + 'px');
  }

  // ── Load Index ──────────────────────────────────────────────────
  function loadIndex() {
    if (loaded) return;
    loaded = true;
    fetch(BASE + 'assets/data/search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        index = data;
        var q = inputEl.value.trim();
        if (q) search(q); else renderDefaults();
      })
      .catch(function () {
        resultsEl.innerHTML = '<div id="cp-empty">Search index unavailable.</div>';
      });
  }

  // ── Open / Close ────────────────────────────────────────────────
  function open() {
    if (isOpen) return;
    isOpen = true;
    opener = document.activeElement;
    fitViewport();
    overlay.classList.add('cp-open');
    // Focus inside the tap itself: Safari on iPhone and iPad shows the keyboard only then,
    // never from a timer.
    inputEl.focus({ preventScroll: true });
    if (loaded && index.length) renderDefaults(); else loadIndex();
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);
    document.body.style.overflow = 'hidden';
  }

  function close() {
    isOpen = false;
    overlay.classList.remove('cp-open');
    inputEl.value = '';
    clearBtn.style.display = 'none';
    clearActive();
    document.body.style.overflow = '';
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', fitViewport);
    if (opener && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    else inputEl.blur();
    opener = null;
  }

  window.ClassroomOSCommandPalette = {
    open: open,
    close: close,
    toggle: function () {
      isOpen ? close() : open();
    }
  };

  // ── Search ──────────────────────────────────────────────────────
  // Ranking lives in search-rank.js (shared with the lesson library's search box),
  // loaded beside this file by page-modules.js. Until it arrives, fall back to plain
  // whole-word matches in titles and keywords: never scattered-letter matches.
  function rankIndex(q) {
    var ranker = window.ClassroomOSSearchRank;
    if (ranker) return ranker.rank(index, q).map(function (r) { return r.item; });
    var tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
    return index.filter(function (item) {
      var text = ' ' + (item.title + ' ' + (item.keywords || []).join(' ')).toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
      return tokens.length && tokens.every(function (t) { return text.indexOf(' ' + t) !== -1; });
    });
  }

  function highlightTitle(title, q) {
    if (!q) return escHtml(title);
    var lower = title.toLowerCase();
    var lq = q.toLowerCase();
    var idx = lower.indexOf(lq);
    if (idx === -1) return escHtml(title);
    return escHtml(title.slice(0, idx)) +
      '<mark>' + escHtml(title.slice(idx, idx + q.length)) + '</mark>' +
      escHtml(title.slice(idx + q.length));
  }

  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) {
      renderDefaults();
      return;
    }
    // A lesson cross-listed in several subjects is in the index once per subject;
    // show it once, at its best rank.
    var seen = {};
    filtered = rankIndex(q).filter(function (item) {
      if (seen[item.url]) return false;
      seen[item.url] = true;
      return true;
    });

    renderResults(filtered, q);
  }

  // ── Render ───────────────────────────────────────────────────────
  function renderDefaults() {
    // Show pages + a few top lessons
    var pages = index.filter(function (i) { return i.category === 'Pages'; });
    var recent = index.filter(function (i) { return i.category !== 'Pages'; }).slice(0, 8);
    var html = '';
    var opened = recentLessons();
    if (opened.length) {
      html += '<div class="cp-group-label">Pick up where you left off</div>';
      opened.forEach(function (item) { html += renderItem(item, ''); });
    }
    if (pages.length) {
      html += '<div class="cp-group-label">Pages</div>';
      pages.forEach(function (item) { html += renderItem(item, ''); });
    }
    if (recent.length) {
      html += '<div class="cp-group-label">All Lessons</div>';
      recent.forEach(function (item) { html += renderItem(item, ''); });
    }
    resultsEl.innerHTML = html || '<div id="cp-empty">No results.</div>';
    clearActive();
    bindItemClicks();
  }

  // The last few lessons this browser opened (My Stuff keeps the list; nothing is sent anywhere).
  function recentLessons() {
    var memory = window.ClassroomOSMemory;
    if (!memory) return [];
    var snap = memory.snapshot();
    if (snap.paused) return [];
    return snap.lessons.map(function (l) {
      return index.filter(function (item) { return item.url === l.id; })[0];
    }).filter(Boolean).slice(0, 3);
  }

  function renderResults(items, q) {
    if (!items.length) {
      resultsEl.innerHTML = '<div id="cp-empty">Nothing found for "' + escHtml(q) + '". Try one word, like "volcano".</div>';
      clearActive();
      return;
    }

    // Keep the relevance order from search; subject grouping previously moved
    // keyword-only matches above direct title matches in another subject.
    var html = '<div class="cp-group-label">Best matches</div>';
    items.forEach(function (item) { html += renderItem(item, q); });

    resultsEl.innerHTML = html;
    resultsEl.scrollTop = 0;
    bindItemClicks();
    setActive(0);   // Return opens the best match; a phone has no arrow keys to pick one
  }

  function renderItem(item, q) {
    var url = BASE + item.url;
    return '<a class="cp-item" href="' + url + '" role="option" data-url="' + url + '">' +
      '<span class="cp-item-icon" aria-hidden="true">' + item.icon + '</span>' +
      '<span class="cp-item-body">' +
        '<span class="cp-item-title">' + highlightTitle(item.title, q) + '</span>' +
        '<span class="cp-item-desc">' + escHtml(item.description) + '</span>' +
      '</span>' +
      '<span class="cp-item-arrow" aria-hidden="true">→</span>' +
    '</a>';
  }

  function bindItemClicks() {
    var items = resultsEl.querySelectorAll('.cp-item');
    filtered = Array.prototype.map.call(items, function (el, i) {
      el.id = 'cp-item-' + i;
      return { url: el.getAttribute('data-url') };
    });
  }

  // ── Keyboard navigation ─────────────────────────────────────────
  function getItems() {
    return resultsEl.querySelectorAll('.cp-item');
  }

  function clearActive() {
    activeIdx = -1;
    inputEl.removeAttribute('aria-activedescendant');
  }

  function setActive(idx) {
    var items = getItems();
    if (!items.length) return;
    activeIdx = Math.max(0, Math.min(idx, items.length - 1));
    items.forEach(function (el, i) {
      el.classList.toggle('cp-active', i === activeIdx);
      el.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
    });
    inputEl.setAttribute('aria-activedescendant', items[activeIdx].id);
    items[activeIdx].scrollIntoView({ block: 'nearest' });
  }

  function navigateActive() {
    var items = getItems();
    if (activeIdx >= 0 && items[activeIdx]) {
      window.location.href = items[activeIdx].getAttribute('href');
      close();
    }
  }

  // ── Events ───────────────────────────────────────────────────────
  document.addEventListener('keydown', function (e) {
    var key = e.key;
    if ((e.metaKey || e.ctrlKey) && key === 'k') {
      e.preventDefault();
      isOpen ? close() : open();
      return;
    }
    if (!isOpen) return;
    if (key === 'Escape') { e.preventDefault(); close(); }
    else if (key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
    else if (key === 'ArrowUp')   { e.preventDefault(); setActive(activeIdx === -1 ? getItems().length - 1 : activeIdx - 1); }
    else if (key === 'Enter') {
      if (e.isComposing || e.target === clearBtn || e.target === closeBtn) return;
      e.preventDefault();
      navigateActive();
    }
    else if (key === 'Tab') {
      // Keep Tab inside the dialog: field, clear, close.
      var stops = [inputEl, clearBtn, closeBtn].filter(function (el) { return el.offsetParent; });
      var at = stops.indexOf(document.activeElement);
      e.preventDefault();
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  });

  inputEl.addEventListener('input', function () {
    var q = inputEl.value;
    clearBtn.style.display = q ? 'block' : 'none';
    search(q);
  });

  clearBtn.addEventListener('click', function () {
    inputEl.value = '';
    clearBtn.style.display = 'none';
    inputEl.focus();
    renderDefaults();
  });

  closeBtn.addEventListener('click', close);

  // Close on a press outside the box
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) close();
  });

  // ── Trigger hint: Mac vs PC ──────────────────────────────────────
  var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  var hint = document.getElementById('cp-trigger-hint');
  if (hint) hint.textContent = isMac ? '⌘K' : 'Ctrl+K';

})();

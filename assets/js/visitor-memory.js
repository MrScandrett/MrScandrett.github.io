/* visitor-memory.js — on-device memory for returning visitors.
 *
 * Everything lives in this browser's localStorage. Nothing is sent anywhere, there is
 * no visitor id, and nothing here talks to the network; the profile only reflects what
 * this browser has already seen. That is why it needs no sign-in and no consent banner.
 *
 *   classroomos:memory:v1   lesson history, favorite lessons, saved worksheet answers,
 *                           liked and played showcase projects, the "pause" switch
 *   reader:pos:<book>       written by reader.mjs (and bible-reader.mjs as reader:pos:bible.html);
 *                           read here (never rewritten) to list books in progress.
 *                           "Remove from stats" deletes only that key.
 *
 * Loaded by nav-mobile.js (every page with the site nav), lesson-print-button.js (every
 * lesson), and ui.js (showcase cards). It wires itself up declaratively:
 *
 *   <button data-memory-like="project|lesson" data-memory-id data-memory-title
 *           data-memory-by data-memory-thumb data-memory-url>   heart toggle
 *   <a data-memory-play ...same attributes...>                  "recently played"
 *   <div data-memory-profile>                                   the My Stuff profile
 *   <div data-memory-continue hidden>                           "welcome back" strip
 *   <span data-memory-avatar></span>                            the profile picture, kept current
 *                                                               (left empty when there is none)
 *
 * My Stuff can be saved to a backup file and loaded on another computer (no account, so a
 * file the student carries is the only way across). Loading merges: newer entries win.
 *
 * Lesson pages also get a heart and a Save answers control beside Print, and a history
 * entry (visits and how far down the page they got).
 */
(function () {
  'use strict';
  if (window.ClassroomOSMemory) return;

  var KEY = 'classroomos:memory:v1';
  var BOOK_PREFIX = 'reader:pos:';
  var CHANGE_EVENT = 'classroomos:memorychange';
  var SESSION_GAP = 30 * 60 * 1000; // a revisit within 30 min is the same visit
  var CAP = { lessons: 150, plays: 60, sheets: 40, fieldChars: 4000, fields: 300 };
  var AVATAR_ID = /^[a-z0-9-]{1,60}$/; // also keeps the id safe to drop into a file path

  var script = document.currentScript;
  var ROOT = script && script.src ? new URL('../../', script.src) : new URL('/', location.href);

  /* ── Storage ─────────────────────────────────────────────────────── */

  function blank() {
    return { v: 1, paused: false, lessons: {}, favs: {}, sheets: {}, likes: {}, plays: {} };
  }

  function load() {
    var data = null;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    var base = blank();
    if (!data || typeof data !== 'object' || data.v !== 1) return base;
    Object.keys(base).forEach(function (k) {
      if (k === 'v' || k === 'paused') return;
      if (!data[k] || typeof data[k] !== 'object' || Array.isArray(data[k])) data[k] = {};
    });
    data.paused = data.paused === true;
    var av = data.avatar;
    if (!av || typeof av !== 'object' || !AVATAR_ID.test(av.id || '')) delete data.avatar;
    return data;
  }

  function trim(map, cap, stamp) {
    var keys = Object.keys(map);
    if (keys.length <= cap) return;
    keys.sort(function (a, b) { return (map[b][stamp] || 0) - (map[a][stamp] || 0); });
    keys.slice(cap).forEach(function (k) { delete map[k]; });
  }

  // Every write re-reads first, so two open tabs never clobber each other's entries.
  function update(mutate) {
    var data = load();
    if (mutate(data) === false) return false;
    trim(data.lessons, CAP.lessons, 'last');
    trim(data.plays, CAP.plays, 'at');
    trim(data.sheets, CAP.sheets, 'at');
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      return false; // private mode or storage full
    }
    emit();
    return true;
  }

  var emitQueued = false;
  function emit() {
    if (emitQueued) return;
    emitQueued = true;
    Promise.resolve().then(function () {
      emitQueued = false;
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
    });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === null || e.key === KEY || (e.key && e.key.indexOf(BOOK_PREFIX) === 0)) emit();
  });

  /* ── Paths and labels ────────────────────────────────────────────── */

  // Site-relative path ("lessons/music/instruments/piano.html"), so entries survive the site moving hosts.
  function sitePath(url) {
    var u;
    try { u = new URL(url, location.href); } catch (e) { return null; }
    if (u.origin !== ROOT.origin || u.pathname.indexOf(ROOT.pathname) !== 0) return null;
    var rel = decodeURIComponent(u.pathname.slice(ROOT.pathname.length));
    if (rel === '' || rel.slice(-1) === '/') rel += 'index.html';
    return rel;
  }

  function siteHref(path) { return new URL(path, ROOT).href; }

  function safeUrl(url) {
    // An empty or missing value would otherwise resolve to the current page's address.
    if (typeof url !== 'string' || !url.trim()) return '';
    try {
      var u = new URL(url, location.href);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
    } catch (e) { return ''; }
  }

  function clip(text, n) {
    return String(text || '').replace(/\s+/g, ' ').trim().slice(0, n || 140);
  }

  function pageTitle() {
    var t = clip(document.title, 200).replace(/\s+[·|]\s+[^·|]*ClassroomOS.*$/i, '');
    if (!t) {
      var h1 = document.querySelector('main h1, h1');
      t = h1 ? clip(h1.textContent) : '';
    }
    return clip(t) || 'Untitled lesson';
  }

  function moduleLabel(path) {
    var parts = String(path).split('/');
    if (parts[0] !== 'lessons' || parts.length < 3) return '';
    return parts[1].split('-').map(function (w) {
      return w === 'and' ? w : w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  /* ── Moved lessons ───────────────────────────────────────────────── */

  // When lessons move folders (assets/js/lesson-moves.js), re-key this browser's history,
  // favorites and saved answers to the new paths, once per version of that map.
  var MOVES_VERSION = 10; // keep equal to ClassroomOSLessonMoves.version

  function migrateMoves() {
    var data = load();
    if (data.mv === MOVES_VERSION) return;
    if (!['lessons', 'favs', 'sheets'].some(function (k) { return Object.keys(data[k]).length; })) return;
    var s = document.createElement('script');
    s.src = siteHref('assets/js/lesson-moves.js');
    s.onload = function () {
      var moves = window.ClassroomOSLessonMoves;
      if (!moves || moves.version !== MOVES_VERSION) return;
      update(function (d) {
        ['lessons', 'favs', 'sheets'].forEach(function (k) {
          var map = d[k];
          Object.keys(map).forEach(function (from) {
            var to = moves.resolve(from);
            if (!to) return;
            var rec = map[from], kept = map[to];
            delete map[from];
            if (k === 'favs') rec.url = to;
            if (!kept) { map[to] = rec; return; }
            if (k === 'lessons') {
              // visited at both addresses: one history entry
              kept.n = (kept.n || 0) + (rec.n || 0);
              var first = Math.min(kept.first || Infinity, rec.first || Infinity);
              if (isFinite(first)) kept.first = first;
              kept.deep = Math.max(kept.deep || 0, rec.deep || 0);
            } else if ((rec.at || 0) > (kept.at || 0)) map[to] = rec;
          });
        });
        d.mv = MOVES_VERSION;
      });
    };
    document.head.appendChild(s);
  }

  var here = sitePath(location.href);
  var isLesson = Boolean(here && /^lessons\/.+\.html$/.test(here));
  migrateMoves();

  /* ── Public reads ────────────────────────────────────────────────── */

  function byRecent(map, stamp) {
    return Object.keys(map).map(function (id) {
      var rec = Object.assign({}, map[id]);
      rec.id = id;
      return rec;
    }).sort(function (a, b) { return (b[stamp] || 0) - (a[stamp] || 0); });
  }

  function books() {
    var list = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(BOOK_PREFIX) !== 0) continue;
        var pos = null;
        try { pos = JSON.parse(localStorage.getItem(k)); } catch (e) { pos = null; }
        if (!pos || typeof pos !== 'object') continue;
        var id = k.slice(BOOK_PREFIX.length);
        var local = id.indexOf('local:') === 0;
        // Site readers with their own page (bible.html) key their position by that page.
        var href = /^[a-z0-9-]+\.html$/.test(id) ? siteHref(id) : siteHref('reader.html') + (local
          ? '?file=' + encodeURIComponent(id.slice(6))
          : '?src=' + encodeURIComponent(id));
        list.push({
          id: id,
          t: clip(pos.title) || 'Untitled book',
          p: Math.max(0, Math.min(1, Number(pos.p) || 0)),
          at: Number(pos.at) || 0,
          local: local,
          url: href,
        });
      }
    } catch (e) { /* storage blocked */ }
    return list.sort(function (a, b) { return b.at - a.at; });
  }

  function snapshot() {
    var data = load();
    return {
      paused: data.paused,
      avatar: data.avatar || null,
      lessons: byRecent(data.lessons, 'last'),
      favs: byRecent(data.favs, 'at'),
      sheets: byRecent(data.sheets, 'at'),
      likes: byRecent(data.likes, 'at'),
      plays: byRecent(data.plays, 'at'),
      books: books(),
    };
  }

  /* ── Likes (projects) and favorites (lessons) ────────────────────── */

  function bucket(kind) { return kind === 'lesson' ? 'favs' : 'likes'; }

  function isLiked(kind, id) {
    var data = load();
    return Boolean(data[bucket(kind)][id]);
  }

  function setLiked(kind, id, on, meta) {
    if (!id) return false;
    meta = meta || {};
    return update(function (data) {
      var map = data[bucket(kind)];
      if (!on) { delete map[id]; return; }
      map[id] = {
        t: clip(meta.title) || id,
        by: clip(meta.by, 80),
        url: kind === 'lesson' ? id : safeUrl(meta.url),
        thumb: kind === 'lesson' ? '' : safeUrl(meta.thumb),
        at: Date.now(),
      };
    });
  }

  function metaFrom(el) {
    return {
      kind: el.getAttribute('data-memory-like') || 'project',
      id: el.getAttribute('data-memory-id') || '',
      title: el.getAttribute('data-memory-title') || '',
      by: el.getAttribute('data-memory-by') || '',
      url: el.getAttribute('data-memory-url') || el.getAttribute('href') || '',
      thumb: el.getAttribute('data-memory-thumb') || '',
    };
  }

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.7 3.6 4.5 7 4.5c2 0 3.7 1.1 5 2.9 1.3-1.8 3-2.9 5-2.9 3.4 0 5.6 3.2 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';

  function syncLikeButton(btn, data) {
    var m = metaFrom(btn);
    var on = Boolean((data || load())[bucket(m.kind)][m.id]);
    if (!btn.querySelector('svg')) {
      btn.insertAdjacentHTML('afterbegin', HEART);
      if (btn.hasAttribute('data-memory-label')) {
        var span = document.createElement('span');
        span.className = 'memory-like__label';
        btn.appendChild(span);
      }
    }
    btn.classList.add('memory-like');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var verb = m.kind === 'lesson' ? (on ? 'Remove from favorites' : 'Add to favorites') : (on ? 'Unlike' : 'Like');
    var name = m.title ? verb + ': ' + m.title : verb;
    btn.setAttribute('aria-label', name);
    btn.title = m.kind === 'lesson' ? (on ? 'In your favorites' : 'Favorite this lesson') : (on ? 'Liked' : 'Like this project');
    var label = btn.querySelector('.memory-like__label');
    if (label) label.textContent = m.kind === 'lesson' ? (on ? 'Favorited' : 'Favorite') : (on ? 'Liked' : 'Like');
  }

  function syncAllLikes() {
    var data = load();
    document.querySelectorAll('[data-memory-like]').forEach(function (btn) { syncLikeButton(btn, data); });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-memory-like]');
    if (btn) {
      e.preventDefault();
      e.stopPropagation(); // hearts sit on top of card links
      var m = metaFrom(btn);
      var on = btn.getAttribute('aria-pressed') !== 'true';
      if (setLiked(m.kind, m.id, on, m)) {
        btn.classList.remove('memory-like--pop');
        void btn.offsetWidth;
        if (on) btn.classList.add('memory-like--pop');
        announce(on ? (m.kind === 'lesson' ? 'Added to your favorites' : 'Liked') : (m.kind === 'lesson' ? 'Removed from favorites' : 'Unliked'));
      } else {
        announce('This browser is not letting the site save anything right now.');
      }
      return;
    }
    recordPlayFrom(e);
  }, true);

  document.addEventListener('auxclick', function (e) { if (e.button === 1) recordPlayFrom(e); }, true);

  function recordPlayFrom(e) {
    var link = e.target.closest && e.target.closest('a[data-memory-play]');
    if (!link) return;
    var m = metaFrom(link);
    if (!m.id) return;
    update(function (data) {
      if (data.paused) return false;
      var rec = data.plays[m.id] || { n: 0 };
      rec.n = (rec.n || 0) + 1;
      rec.t = clip(m.title) || m.id;
      rec.by = clip(m.by, 80);
      rec.url = safeUrl(link.href);
      rec.thumb = safeUrl(m.thumb);
      rec.at = Date.now();
      data.plays[m.id] = rec;
    });
  }

  /* ── Lesson history ──────────────────────────────────────────────── */

  // How far down the lesson they got. Many lessons (.ll-viewport) lock the window and
  // scroll an inner pane instead, so any scroller big enough to be the main column counts;
  // small ones (code blocks, sidebars, widgets) don't.
  var depth = 0;
  function readDepth(target) {
    var box = target === document || target === document.documentElement || target === document.body ? null : target;
    if (!box) {
      var doc = document.documentElement;
      var total = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0);
      if (total <= window.innerHeight + 4) return 0;
      return (window.scrollY + window.innerHeight) / total;
    }
    if (!box.clientHeight || box.clientHeight < window.innerHeight * 0.4 || box.clientWidth < window.innerWidth * 0.4) return 0;
    if (box.scrollHeight <= box.clientHeight + 4) return 0;
    return (box.scrollTop + box.clientHeight) / box.scrollHeight;
  }

  function recordVisit() {
    update(function (data) {
      if (data.paused) return false;
      var now = Date.now();
      var rec = data.lessons[here] || { first: now, n: 0, deep: 0 };
      if (!rec.last || now - rec.last > SESSION_GAP) rec.n = (rec.n || 0) + 1;
      rec.last = now;
      rec.t = pageTitle();
      rec.m = moduleLabel(here);
      data.lessons[here] = rec;
    });
  }

  function saveDepth() {
    if (!depth) return;
    var d = Math.round(depth * 100) / 100;
    update(function (data) {
      var rec = data.lessons[here];
      if (data.paused || !rec || (rec.deep || 0) >= d) return false;
      rec.deep = d;
    });
  }

  if (isLesson) {
    recordVisit();
    var depthTick = 0;
    var scrolled = null;
    document.addEventListener('scroll', function (e) {
      scrolled = e.target;
      if (depthTick) return;
      depthTick = requestAnimationFrame(function () {
        depthTick = 0;
        depth = Math.min(1, Math.max(depth, readDepth(scrolled)));
      });
    }, { passive: true, capture: true });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveDepth(); });
    window.addEventListener('pagehide', saveDepth);
  }

  /* ── Saved worksheets (answers typed into a lesson) ──────────────── */

  var FIELD_SEL = 'textarea, select, input:not([type]), input[type="text"], input[type="number"], input[type="checkbox"], input[type="radio"]';
  var SKIP_SEL = '[data-memory-ignore], .site-header, .topbar, .nav-settings, .lesson-print-actions, [role="dialog"], [aria-hidden="true"], [data-score], nav, .ll-topbar, .ll-lesson-steps, .ll-panel-head, [data-print-ink-toggle]';
  var TURNIN_SKIP_SEL = SKIP_SEL + ', [hidden], .sim-controls, .simulation-controls, [data-sim], .bh-sim, [data-creation-app], [data-composer-studio]';

  function worksheetFields() {
    var scope = document.querySelector('main') || document.body;
    return Array.prototype.filter.call(scope.querySelectorAll(FIELD_SEL), function (el) {
      return !el.disabled && !el.readOnly && !el.closest(SKIP_SEL);
    });
  }

  // Answer-shaped fields decide whether a lesson gets the control at all;
  // a page whose only inputs are sim toggles shouldn't offer to "save answers".
  function hasAnswerFields() {
    return worksheetFields().some(function (el) {
      return el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text');
    });
  }

  function fieldKeys(list) {
    var seen = {};
    return list.map(function (el) {
      var base = el.id ? '#' + el.id
        : el.name ? 'n:' + el.name + (el.type === 'radio' || el.type === 'checkbox' ? '=' + el.value : '')
        : 'i:' + el.tagName.toLowerCase() + ':' + (el.type || '');
      seen[base] = (seen[base] || 0) + 1;
      return seen[base] > 1 ? base + '@' + seen[base] : base;
    });
  }

  function readField(el) {
    if (el.type === 'checkbox' || el.type === 'radio') {
      return el.checked === el.defaultChecked ? undefined : (el.checked ? 1 : 0);
    }
    if (el.tagName === 'SELECT') {
      var changed = Array.prototype.some.call(el.options, function (o) { return o.selected !== o.defaultSelected; });
      if (!changed) return undefined;
      return el.multiple
        ? Array.prototype.filter.call(el.options, function (o) { return o.selected; }).map(function (o) { return o.value; })
        : el.value;
    }
    return el.value === el.defaultValue ? undefined : el.value.slice(0, CAP.fieldChars);
  }

  function writeField(el, v) {
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = v === 1;
    else if (el.tagName === 'SELECT' && Array.isArray(v)) {
      Array.prototype.forEach.call(el.options, function (o) { o.selected = v.indexOf(o.value) !== -1; });
    } else el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function captureAnswers(docRoot) {
    var scope = docRoot || document;
    var container = (scope.querySelector && scope.querySelector('main')) || scope.body || scope;
    var list = container.querySelectorAll
      ? Array.prototype.filter.call(container.querySelectorAll(FIELD_SEL), function (el) {
          return !el.disabled && !el.readOnly && !el.closest(SKIP_SEL);
        })
      : [];
    var keys = fieldKeys(list);
    var out = {};
    var labels = {};
    var count = 0;
    list.forEach(function (el, i) {
      if (count >= CAP.fields) return;
      var v = readField(el);
      if (v === undefined || v === '') return;
      out[keys[i]] = v;
      var lbl = labelForField(el, scope);
      if (lbl) labels[keys[i]] = clip(lbl, 160);
      count++;
    });
    return { fields: out, labels: labels, count: count };
  }

  function saveWorksheet(path, title) {
    var cap = captureAnswers(document);
    if (!cap.count) return { ok: false, empty: true };
    var ok = update(function (data) {
      data.sheets[path] = { t: clip(title) || path, m: moduleLabel(path), at: Date.now(), n: cap.count, f: cap.fields, labels: cap.labels };
    });
    return { ok: ok, count: cap.count };
  }

  /* ── Turn-in packet (clean printable / downloadable summary) ───── */

  var STUDENT_META_KEY = 'classroomos:student-meta';

  function textWithoutNestedControls(node) {
    if (!node) return '';
    var clone = node.cloneNode(true);
    if (clone.querySelectorAll) {
      clone.querySelectorAll('input, select, textarea, button, output, script, style').forEach(function (n) { n.remove(); });
    }
    return clip(clone.textContent, 200);
  }

  function cleanIdentifierLabel(raw) {
    return clip(
      String(raw || '')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[-_]+/g, ' ')
        .replace(/\b(bh|fl|nl|te|ll|ans)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim(),
      140
    );
  }

  function optionLabelFor(el, scope) {
    var docScope = scope || document;
    if (el.id && docScope.querySelector) {
      var explicit = null;
      try {
        var esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(el.id) : el.id.replace(/["\\]/g, '\\$&');
        explicit = docScope.querySelector('label[for="' + esc + '"]');
      } catch (_) { explicit = null; }
      if (explicit) {
        var t = textWithoutNestedControls(explicit);
        if (t) return t;
      }
    }
    var wrapping = el.closest && el.closest('label');
    if (wrapping) {
      var wt = textWithoutNestedControls(wrapping);
      if (wt) return wt;
    }
    var labelledBy = el.getAttribute && el.getAttribute('aria-labelledby');
    if (labelledBy && docScope.getElementById) {
      var ref = docScope.getElementById(labelledBy.split(/\s+/)[0]);
      if (ref) {
        var rt = textWithoutNestedControls(ref);
        if (rt) return rt;
      }
    }
    return clip(el.getAttribute && el.getAttribute('aria-label'), 180) || '';
  }

  function labelForField(el, scope) {
    var docScope = scope || document;
    var fieldset = el.closest && el.closest('fieldset');
    var legend = fieldset && fieldset.querySelector && fieldset.querySelector('legend');
    var legendText = legend ? textWithoutNestedControls(legend) : '';
    if ((el.type === 'radio' || el.type === 'checkbox') && legendText) {
      return legendText;
    }

    var direct = optionLabelFor(el, docScope);
    if (direct && el.type !== 'radio') return direct;

    var block = el.closest && el.closest('.fl-problem, .question, .quiz-q, .prompt, .bh-journal, .reflection, [class*="question"], [class*="problem"], li, tr');
    if (block && block.querySelector) {
      var promptEl = block.querySelector('p, h3, h4, legend, label');
      var pt = textWithoutNestedControls(promptEl);
      if (pt) return pt;
    }

    if (legendText) return legendText;
    var ph = clip(el.getAttribute && el.getAttribute('placeholder'), 160);
    if (ph) return ph;
    var idLabel = cleanIdentifierLabel(el.name || el.id);
    return idLabel || 'Response';
  }

  function sectionForField(el) {
    var sec = el.closest && el.closest('section, .lesson-section, .content-section');
    if (sec && sec.querySelector) {
      var h = sec.querySelector('h2, h3, h1');
      if (h) {
        var ht = textWithoutNestedControls(h);
        if (ht) return clip(ht, 100);
      }
    }
    return 'Lesson Responses';
  }

  function formatFieldAnswer(el, scope) {
    if (el.type === 'radio') {
      return optionLabelFor(el, scope) || clip(el.value, 200) || 'Selected';
    }
    if (el.type === 'checkbox') {
      var lbl = optionLabelFor(el, scope);
      if (el.checked) return lbl ? 'Checked: ' + lbl : 'Checked';
      return lbl ? 'Unchecked: ' + lbl : 'Unchecked';
    }
    if (el.tagName === 'SELECT') {
      var chosen = Array.prototype.filter.call(el.options, function (o) { return o.selected; })
        .map(function (o) { return clip(o.textContent || o.value, 200); })
        .filter(Boolean);
      return chosen.join(', ');
    }
    return String(el.value || '').trim().slice(0, CAP.fieldChars);
  }

  function collectTurnInSummary(docRoot) {
    var scope = docRoot || document;
    var container = (scope.querySelector && scope.querySelector('main')) || scope.body || scope;
    var rawFields = container.querySelectorAll
      ? Array.prototype.filter.call(container.querySelectorAll(FIELD_SEL), function (el) {
          return !el.disabled && !el.readOnly && !el.closest(TURNIN_SKIP_SEL);
        })
      : [];

    var groupsMap = {};
    var sections = [];
    var seenRadioGroups = {};
    var count = 0;

    rawFields.forEach(function (el) {
      if (count >= CAP.fields) return;
      if (el.type === 'radio') {
        var rName = el.name || '';
        if (rName) {
          if (seenRadioGroups[rName]) return;
          var radioList = rawFields.filter(function (f) { return f.type === 'radio' && f.name === rName; });
          var checked = radioList.filter(function (f) { return f.checked; })[0];
          seenRadioGroups[rName] = true;
          if (!checked) return;
          el = checked;
        } else if (!el.checked) {
          return;
        }
      } else {
        var v = readField(el);
        if (v === undefined || v === '') return;
      }

      var answer = formatFieldAnswer(el, scope);
      if (!answer) return;

      var heading = sectionForField(el);
      if (!groupsMap[heading]) {
        groupsMap[heading] = { heading: heading, items: [] };
        sections.push(groupsMap[heading]);
      }
      groupsMap[heading].items.push({
        prompt: labelForField(el, scope),
        answer: answer,
        kind: el.tagName.toLowerCase()
      });
      count++;
    });

    var titleText = '';
    if (docRoot && docRoot.title) {
      titleText = clip(docRoot.title, 200).replace(/\s+[·|]\s+[^·|]*ClassroomOS.*$/i, '');
    } else if (docRoot && docRoot.querySelector) {
      var h1 = docRoot.querySelector('h1');
      if (h1) titleText = clip(h1.textContent);
    }
    if (!titleText) titleText = docRoot ? 'Untitled lesson' : pageTitle();

    return {
      title: titleText || pageTitle(),
      module: moduleLabel(here) || '',
      path: here || '',
      exportedAt: new Date().toISOString(),
      count: count,
      sections: sections
    };
  }

  function summaryFromSavedRecord(rec, id) {
    if (!rec || !rec.f) return null;
    var items = [];
    var labels = rec.labels || {};
    Object.keys(rec.f).forEach(function (k) {
      var raw = rec.f[k];
      var ans = Array.isArray(raw) ? raw.join(', ') : (raw === 1 ? 'Checked' : raw === 0 ? 'Unchecked' : String(raw || '').trim());
      if (!ans) return;
      var prompt = labels[k] || cleanIdentifierLabel(k.replace(/^[#ni]:/, '').replace(/@\d+$/, '').replace(/=.*$/, '')) || 'Saved answer';
      items.push({ prompt: prompt, answer: ans, kind: 'saved' });
    });
    if (!items.length) return null;
    return {
      title: rec.t || id || 'Saved worksheet',
      module: rec.m || moduleLabel(id) || '',
      path: id || '',
      exportedAt: new Date(rec.at || Date.now()).toISOString(),
      count: items.length,
      sections: [{ heading: 'Saved Responses', items: items }]
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildTurnInHtml(summary, studentMeta) {
    var meta = studentMeta || {};
    var studentName = clip(meta.name || '', 80) || '__________________________';
    var studentPeriod = clip(meta.period || '', 40) || '______________';
    var dateText = '';
    try {
      dateText = new Date(summary.exportedAt || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (_) {
      dateText = String(summary.exportedAt || '').slice(0, 10);
    }

    var n = 0;
    var sectionsHtml = (summary.sections || []).map(function (sec) {
      var rowsHtml = (sec.items || []).map(function (item) {
        n += 1;
        return '<div class="ti-item">' +
          '<div class="ti-prompt"><span class="ti-num">' + n + '.</span> ' + escapeHtml(item.prompt) + '</div>' +
          '<div class="ti-answer">' + escapeHtml(item.answer) + '</div>' +
        '</div>';
      }).join('');
      return '<section class="ti-section"><h2>' + escapeHtml(sec.heading || 'Responses') + '</h2>' + rowsHtml + '</section>';
    }).join('');

    return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
      '<title>Turn-In Summary — ' + escapeHtml(summary.title) + '</title>\n' +
      '<style>\n' +
        '@page { margin: 0.65in; }\n' +
        'body { margin: 0 auto; max-width: 720px; padding: 1.5rem 1.25rem; color: #111827; background: #ffffff; ' +
          'font: 14px/1.55 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }\n' +
        '.ti-header { border-bottom: 2px solid #111827; padding-bottom: 0.85rem; margin-bottom: 1.25rem; }\n' +
        '.ti-eyebrow { margin: 0 0 0.25rem; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #475569; }\n' +
        'h1 { margin: 0 0 0.75rem; font-size: 22px; line-height: 1.2; }\n' +
        '.ti-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.4rem 1rem; font-size: 13px; }\n' +
        '.ti-meta div strong { color: #334155; }\n' +
        '.ti-section { margin-bottom: 1.35rem; }\n' +
        '.ti-section h2 { margin: 0 0 0.65rem; padding-bottom: 0.25rem; border-bottom: 1px solid #cbd5e1; font-size: 15px; color: #1e293b; }\n' +
        '.ti-item { break-inside: avoid; margin-bottom: 0.85rem; padding: 0.65rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; }\n' +
        '.ti-prompt { font-weight: 600; color: #0f172a; margin-bottom: 0.35rem; }\n' +
        '.ti-num { color: #2563eb; }\n' +
        '.ti-answer { white-space: pre-wrap; color: #111827; padding-left: 0.2rem; }\n' +
        '.ti-footer { margin-top: 1.75rem; padding-top: 0.65rem; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; }\n' +
        '@media print { body { padding: 0; } .ti-item { background: #ffffff; } }\n' +
      '</style>\n</head>\n<body>\n' +
      '<header class="ti-header">\n' +
        '<p class="ti-eyebrow">ClassroomOS Turn-In Summary' + (summary.module ? ' · ' + escapeHtml(summary.module) : '') + '</p>\n' +
        '<h1>' + escapeHtml(summary.title) + '</h1>\n' +
        '<div class="ti-meta">' +
          '<div><strong>Name:</strong> ' + escapeHtml(studentName) + '</div>' +
          '<div><strong>Class / Period:</strong> ' + escapeHtml(studentPeriod) + '</div>' +
          '<div><strong>Date:</strong> ' + escapeHtml(dateText) + '</div>' +
          '<div><strong>Answers included:</strong> ' + escapeHtml(String(summary.count || 0)) + '</div>' +
        '</div>\n' +
      '</header>\n' +
      '<main>' + sectionsHtml + '</main>\n' +
      '<footer class="ti-footer">Generated on-device in ClassroomOS — no student data is stored or sent online.</footer>\n' +
      '</body>\n</html>\n';
  }

  function readStudentMeta() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STUDENT_META_KEY) || 'null');
      return parsed && typeof parsed === 'object' ? { name: clip(parsed.name, 80), period: clip(parsed.period, 40) } : { name: '', period: '' };
    } catch (_) {
      return { name: '', period: '' };
    }
  }

  function writeStudentMeta(meta) {
    try {
      if (!meta.name && !meta.period) localStorage.removeItem(STUDENT_META_KEY);
      else localStorage.setItem(STUDENT_META_KEY, JSON.stringify({ name: clip(meta.name, 80), period: clip(meta.period, 40) }));
    } catch (_) {}
  }

  function openTurnInPacket(savedSheetId) {
    var summary = null;
    if (savedSheetId) {
      summary = summaryFromSavedRecord(load().sheets[savedSheetId], savedSheetId);
    } else {
      summary = collectTurnInSummary(document);
      if (summary.count > 0) {
        if (!load().paused) saveWorksheet(here, pageTitle());
      } else if (here && load().sheets[here]) {
        summary = summaryFromSavedRecord(load().sheets[here], here);
      }
    }
    if (!summary || !summary.count) {
      announce('Fill in at least one answer first to create a turn-in summary.');
      return false;
    }

    ensureStyles();
    var existing = document.querySelector('.memory-turnin-backdrop');
    if (existing) existing.remove();

    var opener = document.activeElement;
    var meta = readStudentMeta();

    var backdrop = el('div', 'memory-turnin-backdrop');
    backdrop.setAttribute('data-no-print', '');
    backdrop.setAttribute('data-memory-ignore', '');

    var dialog = el('div', 'memory-turnin-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'memory-turnin-title');

    var head = el('div', 'memory-turnin-head');
    var headingWrap = el('div');
    var h2 = el('h2', 'memory-turnin-title', 'Turn-In Summary');
    h2.id = 'memory-turnin-title';
    var sub = el('p', 'memory-turnin-sub', summary.title + ' · ' + summary.count + ' answer' + (summary.count === 1 ? '' : 's') + ' ready');
    headingWrap.append(h2, sub);

    var closeBtn = el('button', 'memory-turnin-close');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close turn-in summary');
    closeBtn.innerHTML = '&times;';
    head.append(headingWrap, closeBtn);

    var form = el('div', 'memory-turnin-fields');
    var nameLabel = el('label', 'memory-turnin-field');
    nameLabel.appendChild(el('span', '', 'Your name (optional)'));
    var nameInput = el('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'First and last name';
    nameInput.value = meta.name || '';
    nameLabel.appendChild(nameInput);

    var periodLabel = el('label', 'memory-turnin-field');
    periodLabel.appendChild(el('span', '', 'Class / Period (optional)'));
    var periodInput = el('input');
    periodInput.type = 'text';
    periodInput.placeholder = 'Period 2';
    periodInput.value = meta.period || '';
    periodLabel.appendChild(periodInput);

    form.append(nameLabel, periodLabel);

    function currentMeta() {
      var m = { name: clip(nameInput.value, 80), period: clip(periodInput.value, 40) };
      writeStudentMeta(m);
      return m;
    }

    nameInput.addEventListener('input', currentMeta);
    periodInput.addEventListener('input', currentMeta);

    var preview = el('div', 'memory-turnin-preview');
    var allItems = [];
    summary.sections.forEach(function (sec) {
      sec.items.forEach(function (it) { allItems.push(it); });
    });
    allItems.slice(0, 6).forEach(function (it, idx) {
      var card = el('div', 'memory-turnin-card');
      card.appendChild(el('strong', '', (idx + 1) + '. ' + it.prompt));
      card.appendChild(el('p', '', it.answer));
      preview.appendChild(card);
    });
    if (allItems.length > 6) {
      preview.appendChild(el('p', 'memory-turnin-more', '+ ' + (allItems.length - 6) + ' more answer' + (allItems.length - 6 === 1 ? '' : 's') + ' included in your packet.'));
    }

    var actions = el('div', 'memory-turnin-actions');
    var printBtn = el('button', 'memory-turnin-btn memory-turnin-btn--primary', 'Print / Save as PDF');
    printBtn.type = 'button';
    var downloadBtn = el('button', 'memory-turnin-btn', 'Download HTML packet');
    downloadBtn.type = 'button';
    actions.append(printBtn, downloadBtn);

    var note = el('p', 'memory-fineprint', 'Name and answers stay in this browser. The packet downloads straight to your device.');

    dialog.append(head, form, preview, actions, note);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    function close() {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    }
    document.addEventListener('keydown', onKey);
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });

    printBtn.addEventListener('click', function () {
      var html = buildTurnInHtml(summary, currentMeta());
      var frame = document.createElement('iframe');
      frame.className = 'memory-turnin-frame';
      frame.setAttribute('aria-hidden', 'true');
      frame.srcdoc = html;
      frame.addEventListener('load', function () {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch (_) {
          announce('Could not open the print window here — try Download HTML packet.');
        }
        setTimeout(function () { frame.remove(); }, 2500);
      });
      document.body.appendChild(frame);
    });

    downloadBtn.addEventListener('click', function () {
      var html = buildTurnInHtml(summary, currentMeta());
      var slug = String(summary.title || 'lesson').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'lesson';
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'turn-in-' + slug + '-' + new Date().toISOString().slice(0, 10) + '.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      announce('Turn-in HTML packet downloaded.');
    });

    nameInput.focus();
    return true;
  }

  function restoreWorksheet(path) {
    var rec = load().sheets[path];
    if (!rec || !rec.f) return 0;
    var list = worksheetFields();
    var keys = fieldKeys(list);
    var restored = 0;
    list.forEach(function (el, i) {
      if (!Object.prototype.hasOwnProperty.call(rec.f, keys[i])) return;
      writeField(el, rec.f[keys[i]]);
      restored++;
    });
    return restored;
  }

  /* ── Profile picture ─────────────────────────────────────────────── */

  // Pictures come from data/avatars.json: lesson images, pre-cropped by
  // scripts/build/build-avatars.mjs. Only the chosen id and its label are stored.
  function avatarSrc(id) { return siteHref('assets/images/avatars/' + id + '.webp'); }

  var catalogPromise = null;
  function avatarCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetch(siteHref('data/avatars.json'), { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function (err) { catalogPromise = null; throw err; });
    }
    return catalogPromise;
  }

  function setAvatar(avatar) {
    return update(function (data) {
      if (!avatar) { if (!data.avatar) return false; delete data.avatar; return; }
      if (!AVATAR_ID.test(avatar.id)) return false;
      data.avatar = { id: avatar.id, label: clip(avatar.label, 80) };
    });
  }

  function avatarFace(avatar, cls) {
    var face = el('span', 'memory-avatar ' + (cls || ''));
    face.setAttribute('aria-hidden', 'true');
    if (avatar) {
      var img = el('img');
      img.src = avatarSrc(avatar.id);
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener('error', function () { img.remove(); face.classList.add('is-blank'); });
      face.appendChild(img);
    } else {
      face.classList.add('is-blank');
    }
    return face;
  }

  // [data-memory-avatar] slots elsewhere on the page (the My Stuff settings tab) show the
  // current picture; a slot with no picture stays empty so it can hide itself with :empty.
  function syncAvatarSlots(scope, data) {
    var slots = (scope || document).querySelectorAll ? (scope || document).querySelectorAll('[data-memory-avatar]') : [];
    if (!slots.length) return;
    var avatar = (data || load()).avatar || null;
    var id = avatar ? avatar.id : '';
    Array.prototype.forEach.call(slots, function (slot) {
      if (slot.getAttribute('data-memory-avatar-id') === id && slot.__memoryAvatarSet) return;
      slot.__memoryAvatarSet = true;
      slot.setAttribute('data-memory-avatar-id', id);
      slot.textContent = '';
      if (avatar) slot.appendChild(avatarFace(avatar, 'memory-avatar--xs'));
    });
  }

  function forget(bucketName, id) {
    return update(function (data) {
      if (!data[bucketName] || !data[bucketName][id]) return false;
      delete data[bucketName][id];
    });
  }

  function removeBook(id) {
    try { localStorage.removeItem(BOOK_PREFIX + id); } catch (e) { return false; }
    emit();
    return true;
  }

  function setPaused(on) {
    return update(function (data) { data.paused = Boolean(on); });
  }

  function clearAll() { // the profile picture goes too: it's part of "you" on this device
    try {
      localStorage.removeItem(KEY);
      books().forEach(function (b) { localStorage.removeItem(BOOK_PREFIX + b.id); });
    } catch (e) { return false; }
    emit();
    return true;
  }

  /* ── Backup file (carry My Stuff to another computer) ────────────── */

  var BACKUP_FORMAT = 'classroomos-my-stuff';
  var BACKUP_MAX_BYTES = 2 * 1024 * 1024;
  var LESSON_PATH = /^[a-z0-9][a-z0-9._\/-]{0,200}\.html$/i;
  var STAMP = { lessons: 'last', favs: 'at', sheets: 'at', likes: 'at', plays: 'at' };

  function exportBackup() {
    var data = load();
    var bookPos = {};
    books().forEach(function (b) {
      if (b.local) return; // a file opened from this computer isn't on the next one
      try { bookPos[b.id] = JSON.parse(localStorage.getItem(BOOK_PREFIX + b.id)); } catch (e) { /* skip */ }
    });
    return { format: BACKUP_FORMAT, v: 1, saved: new Date().toISOString(), memory: data, books: bookPos };
  }

  function downloadBackup() {
    var json = JSON.stringify(exportBackup(), null, 1);
    var blob = new Blob([json], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-stuff-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  // A backup file is untrusted input (it could be edited, or come from anyone): every
  // entry is rebuilt field by field, lesson keys must be plain site paths, and project
  // links must point at this site, so nothing in it can become a javascript: or off-site link.
  function sameSite(url) {
    var u = safeUrl(url);
    try { return u && new URL(u).origin === ROOT.origin ? u : ''; } catch (e) { return ''; }
  }
  function num(v) { v = Number(v); return isFinite(v) && v >= 0 ? v : 0; }
  function isPath(id) { return LESSON_PATH.test(id) && id.indexOf('..') === -1 && id.indexOf('//') === -1; }

  function cleanEntry(kind, id, rec) {
    if (!rec || typeof rec !== 'object') return null;
    if (kind === 'lessons') {
      if (!isPath(id)) return null;
      return { first: num(rec.first), last: num(rec.last), n: Math.min(num(rec.n), 1e5), deep: Math.min(1, num(rec.deep)), t: clip(rec.t), m: clip(rec.m, 60) };
    }
    if (kind === 'favs') {
      if (!isPath(id)) return null;
      return { t: clip(rec.t) || id, by: clip(rec.by, 80), url: id, at: num(rec.at) };
    }
    if (kind === 'sheets') {
      if (!isPath(id) || !rec.f || typeof rec.f !== 'object') return null;
      var f = {}, n = 0;
      Object.keys(rec.f).slice(0, CAP.fields).forEach(function (k) {
        var v = rec.f[k];
        if (typeof v === 'string') v = v.slice(0, CAP.fieldChars);
        else if (typeof v === 'number') v = v === 1 ? 1 : 0;
        else if (Array.isArray(v)) v = v.filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.slice(0, 200); });
        else return;
        f[String(k).slice(0, 200)] = v;
        n++;
      });
      var labels = null;
      if (rec.labels && typeof rec.labels === 'object' && !Array.isArray(rec.labels)) {
        labels = {};
        Object.keys(f).forEach(function (k) {
          if (typeof rec.labels[k] === 'string') labels[k] = clip(rec.labels[k], 160);
        });
      }
      var sheetRec = { t: clip(rec.t) || id, m: clip(rec.m, 60), at: num(rec.at), n: n, f: f };
      if (labels) sheetRec.labels = labels;
      return n ? sheetRec : null;
    }
    // likes / plays: showcase projects, keyed by an opaque id
    if (!id || id.length > 200) return null;
    var out = { t: clip(rec.t) || id, by: clip(rec.by, 80), url: sameSite(rec.url), thumb: sameSite(rec.thumb), at: num(rec.at) };
    if (kind === 'plays') out.n = Math.min(num(rec.n), 1e5) || 1;
    return out;
  }

  function importBackup(text) {
    var file;
    try { file = JSON.parse(text); } catch (e) { return { ok: false, why: 'That file isn’t a My Stuff backup.' }; }
    if (!file || file.format !== BACKUP_FORMAT || !file.memory || typeof file.memory !== 'object') {
      return { ok: false, why: 'That file isn’t a My Stuff backup.' };
    }
    var added = 0;
    var ok = update(function (data) {
      Object.keys(STAMP).forEach(function (kind) {
        var incoming = file.memory[kind];
        if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return;
        Object.keys(incoming).forEach(function (id) {
          var rec = cleanEntry(kind, id, incoming[id]);
          if (!rec) return;
          var mine = data[kind][id];
          if (!mine) { data[kind][id] = rec; added++; return; }
          if (kind === 'lessons') { // the same lesson on both computers: one entry
            mine.n = Math.max(mine.n || 0, rec.n); // max, not sum, so loading a file twice changes nothing
            mine.deep = Math.max(mine.deep || 0, rec.deep);
            if (rec.first && (!mine.first || rec.first < mine.first)) mine.first = rec.first;
            if (rec.last > (mine.last || 0)) { mine.last = rec.last; mine.t = rec.t || mine.t; }
          } else if (rec[STAMP[kind]] > (mine[STAMP[kind]] || 0)) {
            data[kind][id] = rec; // the newer save wins
          }
        });
      });
      var av = file.memory.avatar;
      if (!data.avatar && av && typeof av === 'object' && AVATAR_ID.test(av.id || '')) {
        data.avatar = { id: av.id, label: clip(av.label, 80) };
      }
    });
    if (!ok) return { ok: false, why: 'Couldn’t save. This browser may be full or in private mode.' };

    var bookPos = file.books && typeof file.books === 'object' ? file.books : {};
    Object.keys(bookPos).slice(0, 100).forEach(function (id) {
      var pos = bookPos[id];
      if (!id || id.length > 300 || id.indexOf('local:') === 0 || !pos || typeof pos !== 'object') return;
      var clean = {};
      Object.keys(pos).slice(0, 20).forEach(function (k) {
        var v = pos[k];
        if (typeof v === 'number' && isFinite(v)) clean[k] = v;
        else if (typeof v === 'string') clean[k] = v.slice(0, 300);
      });
      if (!isFinite(Number(clean.p))) return;
      try {
        var mine = JSON.parse(localStorage.getItem(BOOK_PREFIX + id) || 'null');
        if (mine && num(mine.at) >= num(clean.at)) return;
        localStorage.setItem(BOOK_PREFIX + id, JSON.stringify(clean));
        added++;
      } catch (e) { /* storage full or blocked: keep what loaded */ }
    });
    emit();
    return { ok: true, added: added };
  }

  /* ── Shared UI bits ──────────────────────────────────────────────── */

  function ensureStyles() {
    if (document.getElementById('visitor-memory-styles')) return;
    var link = document.createElement('link');
    link.id = 'visitor-memory-styles';
    link.rel = 'stylesheet';
    link.href = new URL('assets/css/components/visitor-memory.css', ROOT).href;
    document.head.appendChild(link);
  }

  var liveRegion = null;
  var toastTimer = 0;
  function announce(message) {
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.className = 'memory-toast';
      liveRegion.setAttribute('role', 'status');
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('data-no-print', '');
      document.body.appendChild(liveRegion);
    }
    liveRegion.textContent = message;
    liveRegion.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { liveRegion.classList.remove('is-visible'); }, 2600);
  }

  var rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }) : null;
  function ago(ts) {
    if (!ts) return '';
    var s = (ts - Date.now()) / 1000;
    var steps = [[60, 'second'], [60, 'minute'], [24, 'hour'], [7, 'day'], [4.35, 'week'], [12, 'month'], [Infinity, 'year']];
    for (var i = 0; i < steps.length; i++) {
      if (Math.abs(s) < steps[i][0]) {
        if (steps[i][1] === 'second') return 'just now';
        return rtf ? rtf.format(Math.round(s), steps[i][1]) : new Date(ts).toLocaleDateString();
      }
      s /= steps[i][0];
    }
    return '';
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function pct(p) { return Math.max(1, Math.round(p * 100)) + '%'; }

  /* ── Lesson toolbar: heart + Save answers ────────────────────────── */

  function mountLessonTools(actions) {
    if (actions.querySelector('.memory-lesson-tools')) return;
    var tools = el('div', 'memory-lesson-tools');

    var heart = el('button', 'memory-like memory-like--toolbar');
    heart.type = 'button';
    heart.setAttribute('data-memory-like', 'lesson');
    heart.setAttribute('data-memory-id', here);
    heart.setAttribute('data-memory-title', pageTitle());
    heart.setAttribute('data-memory-by', moduleLabel(here));
    tools.appendChild(heart);
    syncLikeButton(heart);

    actions.insertBefore(tools, actions.firstChild);
    actions.classList.add('has-memory-tools'); // heart | save | print share one pill

    // Lessons often build their inputs in JS; give them a moment before deciding.
    var tries = 0;
    (function check() {
      if (hasAnswerFields()) tools.appendChild(worksheetControl());
      else if (++tries < 4) setTimeout(check, 600);
    }());
  }

  function worksheetControl() {
    var wrap = el('div', 'memory-sheet');
    var btn = el('button', 'memory-sheet__button');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    var menu = el('div', 'memory-sheet__menu');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    wrap.append(btn, menu);

    var title = pageTitle();
    // "live": this visit's answers autosave. Off until the student saves or restores,
    // so opening a lesson and typing never silently overwrites last week's answers.
    var live = false;
    var timer = 0;

    function saved() { return load().sheets[here] || null; }

    function render() {
      var rec = saved();
      btn.textContent = '';
      btn.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>');
      btn.title = live ? 'Saving your answers' : rec ? 'You have saved answers here' : 'Save your answers';
      btn.classList.toggle('is-live', live);
      btn.classList.toggle('has-saved', Boolean(rec) && !live);
      btn.setAttribute('aria-label', live
        ? 'Your answers are saving on this device. Open answer options.'
        : rec ? 'You have saved answers here from ' + ago(rec.at) + '. Open answer options.'
        : 'Save your answers on this lesson');

      menu.textContent = '';
      var items = [];
      items.push(['turnin', 'Export turn-in summary', 'Clean PDF or HTML packet of your answers']);
      if (!live) items.push(['save', rec ? 'Save over with what’s here now' : 'Save my answers', 'Keeps saving as you type, on this device only']);
      if (rec && !live) items.push(['restore', 'Bring back my answers', rec.n + ' answer' + (rec.n === 1 ? '' : 's') + ' · saved ' + ago(rec.at)]);
      if (live) items.push(['save', 'Save now', 'Saved ' + (rec ? ago(rec.at) : 'just now')]);
      if (rec) items.push(['forget', 'Forget saved answers', 'Clears them from this device']);
      items.forEach(function (it) {
        var b = el('button');
        b.type = 'button';
        b.setAttribute('role', 'menuitem');
        b.dataset.action = it[0];
        b.append(el('strong', '', it[1]), el('small', '', it[2]));
        menu.appendChild(b);
      });
    }

    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }

    function save(quiet) {
      var r = saveWorksheet(here, title);
      if (r.empty) { if (!quiet) announce('Nothing filled in yet. Type an answer, then save.'); return false; }
      if (!r.ok) { announce('Couldn’t save. This browser may be full or in private mode.'); return false; }
      if (!quiet) announce('Saved ' + r.count + ' answer' + (r.count === 1 ? '' : 's') + ' on this device.');
      return true;
    }

    btn.addEventListener('click', function () {
      if (!saved() && !live) {
        if (save(false)) { live = true; render(); }
        return;
      }
      render();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) menu.querySelector('button').focus();
    });

    menu.addEventListener('click', function (e) {
      var item = e.target.closest('[data-action]');
      if (!item) return;
      var action = item.dataset.action;
      close();
      if (action === 'turnin') { openTurnInPacket(); return; }
      if (action === 'save') { if (save(false)) live = true; }
      else if (action === 'restore') {
        var n = restoreWorksheet(here);
        live = true;
        announce(n ? 'Brought back ' + n + ' answer' + (n === 1 ? '' : 's') + '.' : 'Those answers don’t match this lesson anymore.');
      } else if (action === 'forget') {
        forget('sheets', here);
        live = false;
        announce('Saved answers forgotten.');
      }
      render();
      btn.focus();
    });

    menu.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(menu.querySelectorAll('button'));
      var i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
    // composedPath, not contains(): render() rebuilds the button, detaching the clicked span.
    document.addEventListener('click', function (e) { if (e.composedPath().indexOf(wrap) === -1) close(); });

    function onEdit(e) {
      if (!live || !e.target.matches || !e.target.matches(FIELD_SEL) || e.target.closest(SKIP_SEL)) return;
      clearTimeout(timer);
      timer = setTimeout(function () { save(true); }, 700);
    }
    document.addEventListener('input', onEdit, true);
    document.addEventListener('change', onEdit, true);
    window.addEventListener('pagehide', function () { if (live && timer) { clearTimeout(timer); save(true); } });
    window.addEventListener(CHANGE_EVENT, function () { if (!saved() && live) { live = false; } if (menu.hidden) render(); });

    render();
    return wrap;
  }

  function findLessonActions() {
    if (!isLesson) return;
    var found = document.querySelector('.lesson-print-actions');
    if (found) { mountLessonTools(found); return; }
    // lesson-print-button.js places its actions on DOMContentLoaded; wait briefly for it.
    var obs = new MutationObserver(function () {
      var a = document.querySelector('.lesson-print-actions');
      if (a) { obs.disconnect(); mountLessonTools(a); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { obs.disconnect(); }, 6000);
  }

  /* ── Profile ("My Stuff") ────────────────────────────────────────── */

  var SECTION_LIMIT = 5;
  // Sections the student pressed "Show all" on stay expanded when a change re-renders the
  // profile (removing the 8th history entry used to fold the list back to five).
  var expanded = {};

  function profileSection(id, title, emptyText, items, renderItem, open) {
    var details = el('details', 'memory-section');
    details.dataset.section = id;
    if (open) details.open = true;
    var summary = el('summary', 'memory-section__summary');
    summary.append(el('span', 'memory-section__title', title), el('span', 'memory-section__count', String(items.length)));
    details.appendChild(summary);

    if (!items.length) {
      details.appendChild(el('p', 'memory-empty', emptyText));
      return details;
    }
    var list = el('ul', 'memory-list');
    items.forEach(function (item, i) {
      var li = renderItem(item);
      if (i >= SECTION_LIMIT && !expanded[id]) li.hidden = true;
      list.appendChild(li);
    });
    details.appendChild(list);
    if (items.length > SECTION_LIMIT && !expanded[id]) {
      var more = el('button', 'memory-more', 'Show all ' + items.length);
      more.type = 'button';
      more.addEventListener('click', function () {
        expanded[id] = true;
        var first = list.querySelector('li[hidden]');
        list.querySelectorAll('li[hidden]').forEach(function (li) { li.hidden = false; });
        more.remove();
        // Keep keyboard users in the list rather than dropping focus on <body>.
        var next = first && first.querySelector('a, button');
        if (next) next.focus();
      });
      details.appendChild(more);
    }
    return details;
  }

  function row(opts) {
    var li = el('li', 'memory-item');
    if (opts.thumb) {
      var img = el('img', 'memory-item__thumb');
      img.src = opts.thumb;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', function () { img.remove(); });
      li.appendChild(img);
    }
    var body = el('div', 'memory-item__body');
    var link = el('a', 'memory-item__link', opts.title);
    link.href = opts.href;
    body.appendChild(link);
    if (opts.meta) body.appendChild(el('span', 'memory-item__meta', opts.meta));
    if (opts.progress != null) {
      var bar = el('span', 'memory-item__bar');
      bar.setAttribute('aria-hidden', 'true');
      var fill = el('span');
      fill.style.width = Math.round(opts.progress * 100) + '%';
      bar.appendChild(fill);
      body.appendChild(bar);
    }
    li.appendChild(body);
    if (opts.onAction && opts.actionLabel) {
      var actBtn = el('button', 'memory-item__action', opts.actionLabel);
      actBtn.type = 'button';
      actBtn.title = opts.actionTitle || opts.actionLabel;
      actBtn.setAttribute('aria-label', (opts.actionTitle || opts.actionLabel) + ': ' + opts.title);
      actBtn.addEventListener('click', opts.onAction);
      li.appendChild(actBtn);
    }
    if (opts.onRemove) {
      var x = el('button', 'memory-item__remove');
      x.type = 'button';
      x.setAttribute('aria-label', opts.removeLabel + ': ' + opts.title);
      x.title = opts.removeLabel;
      x.innerHTML = '<span aria-hidden="true">&times;</span>';
      x.addEventListener('click', opts.onRemove);
      li.appendChild(x);
    }
    return li;
  }

  function join() { return Array.prototype.filter.call(arguments, Boolean).join(' · '); }

  var picker = { open: false, group: '' };

  function identityBlock(snap, rerender) {
    var box = el('div', 'memory-identity');
    var toggle = el('button', 'memory-identity__toggle');
    toggle.type = 'button';
    toggle.setAttribute('data-focus-key', 'avatar-toggle');
    toggle.setAttribute('aria-expanded', picker.open ? 'true' : 'false');
    toggle.appendChild(avatarFace(snap.avatar, 'memory-avatar--lg'));
    var words = el('span', 'memory-identity__words');
    words.append(
      el('strong', '', snap.avatar ? snap.avatar.label : 'Pick a profile picture'),
      el('span', '', picker.open ? 'Close picture choices' : snap.avatar ? 'Change picture' : 'Famous people, art, animals, inventions and space, all from our lessons')
    );
    toggle.appendChild(words);
    toggle.addEventListener('click', function () {
      picker.open = !picker.open;
      rerender();
    });
    box.appendChild(toggle);
    if (picker.open) box.appendChild(pickerBlock(snap, rerender));
    return box;
  }

  function pickerBlock(snap, rerender) {
    var wrap = el('div', 'memory-picker');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Choose a profile picture');
    var status = el('p', 'memory-empty', 'Loading pictures…');
    wrap.appendChild(status);

    avatarCatalog().then(function (cat) {
      if (!wrap.isConnected) return;
      wrap.textContent = '';
      var current = snap.avatar && cat.avatars.filter(function (a) { return a.id === snap.avatar.id; })[0];
      if (!picker.group) picker.group = current ? current.group : cat.groups[0].id;

      var groups = el('div', 'memory-picker__groups');
      cat.groups.forEach(function (g) {
        var b = el('button', 'memory-picker__group', g.label);
        b.type = 'button';
        b.setAttribute('aria-pressed', g.id === picker.group ? 'true' : 'false');
        b.setAttribute('data-focus-key', 'group:' + g.id);
        b.addEventListener('click', function () { picker.group = g.id; rerender(); });
        groups.appendChild(b);
      });
      wrap.appendChild(groups);

      // Tiles are faces with no words, so name whichever one is under the pointer or focus.
      var restingName = current ? current.label + ' (your picture)' : 'Point at a picture to see who or what it is';
      var caption = el('p', 'memory-picker__name', restingName);
      caption.setAttribute('aria-hidden', 'true'); // each tile already has its own label
      wrap.appendChild(caption);

      var grid = el('div', 'memory-picker__grid');
      var shown = cat.avatars.filter(function (a) { return a.group === picker.group && AVATAR_ID.test(a.id); });
      var hasCurrent = shown.some(function (a) { return snap.avatar && snap.avatar.id === a.id; });
      shown.forEach(function (a, i) {
        var on = Boolean(snap.avatar && snap.avatar.id === a.id);
        var b = el('button', 'memory-picker__tile');
        b.type = 'button';
        b.title = a.label;
        // One tab stop for the whole grid (the chosen tile, else the first); arrows move inside.
        b.tabIndex = on || (!hasCurrent && i === 0) ? 0 : -1;
        b.addEventListener('mouseenter', function () { caption.textContent = a.label; });
        b.addEventListener('focus', function () { caption.textContent = a.label; });
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', a.label);
        b.setAttribute('data-focus-key', 'avatar:' + a.id);
        var img = el('img');
        img.src = avatarSrc(a.id);
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        b.appendChild(img);
        b.addEventListener('click', function () {
          setAvatar({ id: a.id, label: a.label });
          announce('Profile picture: ' + a.label);
        });
        grid.appendChild(b);
      });
      grid.addEventListener('mouseleave', function () { caption.textContent = restingName; });
      grid.addEventListener('focusout', function (e) {
        if (!grid.contains(e.relatedTarget)) caption.textContent = restingName;
      });
      grid.addEventListener('keydown', function (e) {
        var tiles = Array.prototype.slice.call(grid.children);
        var i = tiles.indexOf(document.activeElement);
        if (i === -1) return;
        // Columns come from the layout (auto-fill), so count tiles on the first row.
        var cols = 1;
        while (cols < tiles.length && tiles[cols].offsetTop === tiles[0].offsetTop) cols++;
        var step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
        var to = e.key === 'Home' ? 0 : e.key === 'End' ? tiles.length - 1 : step != null ? i + step : -1;
        if (to < 0 || to >= tiles.length || to === i) { if (step != null || e.key === 'Home' || e.key === 'End') e.preventDefault(); return; }
        e.preventDefault();
        tiles[i].tabIndex = -1;
        tiles[to].tabIndex = 0;
        tiles[to].focus();
      });
      wrap.appendChild(grid);

      var actions = el('div', 'memory-picker__actions');
      var surprise = el('button', 'memory-more', 'Surprise me');
      surprise.type = 'button';
      surprise.setAttribute('data-focus-key', 'avatar-surprise');
      surprise.addEventListener('click', function () {
        var pool = cat.avatars.filter(function (a) { return !snap.avatar || a.id !== snap.avatar.id; });
        var pick = pool[Math.floor(Math.random() * pool.length)];
        picker.group = pick.group;
        setAvatar({ id: pick.id, label: pick.label });
        announce('Profile picture: ' + pick.label);
      });
      actions.appendChild(surprise);
      if (snap.avatar) {
        var none = el('button', 'memory-more', 'Remove picture');
        none.type = 'button';
        none.setAttribute('data-focus-key', 'avatar-none');
        none.addEventListener('click', function () { setAvatar(null); announce('Profile picture removed.'); });
        actions.appendChild(none);
      }
      wrap.appendChild(actions);

      // Every picture is a doorway back into the lesson it came from, with its credit.
      if (current) {
        var credit = el('p', 'memory-picker__credit');
        var lesson = el('a', '', 'Open its lesson →');
        lesson.href = siteHref(current.lesson);
        // "See source" isn't a license; the link says where to find it instead.
        var rights = current.license === 'See source' ? '' : ' · ' + current.license;
        credit.append(el('strong', '', current.label), document.createTextNode(' · '), lesson, el('br'),
          document.createTextNode(current.credit + rights));
        if (current.source) {
          credit.appendChild(document.createTextNode(' · '));
          var src = el('a', '', rights ? 'Source' : 'Source and license');
          src.href = current.source;
          src.target = '_blank';
          src.rel = 'noopener';
          credit.appendChild(src);
        }
        wrap.appendChild(credit);
      }
      restoreFocus(wrap);
    }).catch(function () {
      status.textContent = 'Pictures couldn’t load right now. Try again in a moment.';
    });
    return wrap;
  }

  // The picker fills in after an async load, so focus is put back once it exists.
  var pendingFocus = '';
  function restoreFocus(scope) {
    if (!pendingFocus) return;
    var target = scope.querySelector('[data-focus-key="' + pendingFocus + '"]');
    if (target) { target.focus(); pendingFocus = ''; }
  }

  function renderProfile(root) {
    var snap = snapshot();
    var openState = {};
    root.querySelectorAll('details[data-section]').forEach(function (d) { openState[d.dataset.section] = d.open; });
    var hadData = Boolean(root.querySelector('details[data-section]'));
    var active = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    var focusKey = active && active.getAttribute('data-focus-key');
    var focusSection = active && active.closest('details[data-section]');
    var focusId = focusSection && focusSection.dataset.section;

    root.textContent = '';
    pendingFocus = '';

    root.appendChild(identityBlock(snap, function () { renderProfile(root); }));

    var work = el('a', 'memory-work');
    work.href = siteHref('my-work.html');
    work.setAttribute('data-focus-key', 'my-work');
    var workText = el('span', 'memory-work__text');
    workText.append(el('strong', '', 'My Work'), el('small', '', 'Open what you’ve made and saved'));
    var arrow = el('span', '', '→');
    arrow.setAttribute('aria-hidden', 'true');
    work.append(workText, arrow);
    root.appendChild(work);

    // Re-rendering replaces every node; put keyboard focus back where it was. Picker
    // controls load asynchronously, so those are handed to restoreFocus() instead.
    function refocus() {
      var keyed = focusKey && root.querySelector('[data-focus-key="' + focusKey + '"]');
      if (keyed) { keyed.focus(); return true; }
      if (focusKey && /^(avatar|group):|^avatar-/.test(focusKey)) { pendingFocus = focusKey; return true; }
      return false;
    }

    var reading = snap.books.filter(function (b) { return b.p < 0.99; });
    var finished = snap.books.length - reading.length;

    var empty = !snap.lessons.length && !snap.favs.length && !snap.books.length && !snap.likes.length && !snap.sheets.length && !snap.plays.length;
    var head = el('div', 'memory-head');
    head.appendChild(el('p', 'nav-settings-eyebrow', 'Your activity on this device'));
    var stats = el('dl', 'memory-stats');
    [
      [snap.lessons.length, snap.lessons.length === 1 ? 'lesson explored' : 'lessons explored'],
      [snap.favs.length, snap.favs.length === 1 ? 'favorite' : 'favorites'],
      [reading.length, reading.length === 1 ? 'book going' : 'books going'],
      [snap.likes.length, snap.likes.length === 1 ? 'project liked' : 'projects liked'],
    ].forEach(function (s) {
      var d = el('div', 'memory-stat');
      d.append(el('dt', 'memory-stat__label', s[1]), el('dd', 'memory-stat__n', String(s[0])));
      stats.appendChild(d);
    });
    if (!empty) head.appendChild(stats);
    root.appendChild(head);

    // First visit: one friendly line instead of a wall of zeros and empty lists.
    if (empty) {
      root.appendChild(el('p', 'memory-empty memory-empty--hero', snap.paused
        ? 'Remembering is paused, so nothing new is being added here.'
        : 'Nothing here yet. Open a lesson, start a book in the Library, or heart a project in the Showcase, and it shows up here so you can pick up where you left off.'));
      root.appendChild(privacyBlock(snap));
      refocus();
      return;
    }

    var isOpen = function (id, fallback) { return Object.prototype.hasOwnProperty.call(openState, id) ? openState[id] : fallback; };
    var firstOpen = !hadData;

    function sectionDefault(list) {
      if (firstOpen && list.length) { firstOpen = false; return true; }
      return false;
    }

    var sections = [];

    sections.push(profileSection('history', 'Lesson history', 'Lessons you open will be listed here.', snap.lessons, function (l) {
      var where = l.deep >= 0.95 ? 'read to the end' : l.deep ? pct(l.deep) + ' of the way down' : '';
      return row({
        title: l.t || l.id, href: siteHref(l.id),
        meta: join(l.m, ago(l.last), l.n > 1 ? l.n + ' visits' : '', where),
        removeLabel: 'Remove from history', onRemove: function () { forget('lessons', l.id); },
      });
    }, isOpen('history', sectionDefault(snap.lessons))));

    sections.push(profileSection('favs', 'Favorite lessons', 'Tap the heart on any lesson to keep it here.', snap.favs, function (f) {
      return row({
        title: f.t, href: siteHref(f.url || f.id), meta: join(f.by, 'saved ' + ago(f.at)),
        removeLabel: 'Remove from favorites', onRemove: function () { forget('favs', f.id); },
      });
    }, isOpen('favs', sectionDefault(snap.favs))));

    sections.push(profileSection('books', 'Reading', 'Books you open in the Library reader show up here with your progress.', snap.books, function (b) {
      return row({
        title: b.t, href: b.url, progress: b.p,
        meta: join(b.p >= 0.99 ? 'Finished' : b.p > 0.005 ? pct(b.p) + ' read' : 'Just started', b.local ? 'your file' : '', ago(b.at)),
        removeLabel: 'Remove from stats', onRemove: function () { removeBook(b.id); },
      });
    }, isOpen('books', sectionDefault(snap.books))));

    sections.push(profileSection('sheets', 'Saved worksheets', 'On a lesson with questions, press Save answers and your work is kept here.', snap.sheets, function (s) {
      return row({
        title: s.t, href: siteHref(s.id),
        meta: join(s.m, s.n + ' answer' + (s.n === 1 ? '' : 's'), 'saved ' + ago(s.at)),
        actionLabel: 'Summary', actionTitle: 'Export turn-in summary',
        onAction: function () { openTurnInPacket(s.id); },
        removeLabel: 'Forget saved answers', onRemove: function () { forget('sheets', s.id); },
      });
    }, isOpen('sheets', sectionDefault(snap.sheets))));

    sections.push(profileSection('likes', 'Liked showcase projects', 'Heart a game or project in the Showcase to keep it here.', snap.likes, function (p) {
      return row({
        title: p.t, href: p.url || siteHref('showcase.html'), thumb: p.thumb, meta: join(p.by, 'liked ' + ago(p.at)),
        removeLabel: 'Unlike', onRemove: function () { setLiked('project', p.id, false); },
      });
    }, isOpen('likes', sectionDefault(snap.likes))));

    sections.push(profileSection('plays', 'Recently played', 'Games, projects and studio tools you open.', snap.plays, function (p) {
      return row({
        title: p.t, href: p.url || siteHref('showcase.html'), thumb: p.thumb,
        meta: join(p.by, ago(p.at), p.n > 1 ? 'played ' + p.n + ' times' : ''),
        removeLabel: 'Remove from recently played', onRemove: function () { forget('plays', p.id); },
      });
    }, isOpen('plays', sectionDefault(snap.plays))));

    sections.forEach(function (s) { root.appendChild(s); });

    if (finished) {
      root.querySelector('[data-section="books"] .memory-section__count').textContent = reading.length + (finished ? ' + ' + finished + ' done' : '');
    }

    root.appendChild(privacyBlock(snap));

    // A removed row's button is gone for good; land on the next row in the same section.
    if (!refocus() && focusId) {
      var target = root.querySelector('[data-section="' + focusId + '"] .memory-item__remove') ||
        root.querySelector('[data-section="' + focusId + '"] summary');
      if (target) target.focus();
    }
  }

  function privacyBlock(snap) {
    var box = el('div', 'memory-privacy');
    box.appendChild(el('p', 'nav-settings-note', 'All of this stays in this browser. Nothing is sent anywhere, and there’s no account. On a shared computer, the next person sees it too.'));

    var pause = el('label', 'memory-switch');
    var cb = el('input');
    cb.type = 'checkbox';
    cb.setAttribute('data-focus-key', 'pause');
    cb.checked = !snap.paused;
    cb.addEventListener('change', function () {
      setPaused(!cb.checked);
      announce(cb.checked ? 'Remembering lessons and games again.' : 'Paused. New visits won’t be added.');
    });
    pause.append(cb, el('span', '', 'Remember lessons I open and games I play'));
    box.appendChild(pause);

    var clear = el('button', 'memory-clear', 'Clear all my activity');
    clear.type = 'button';
    clear.setAttribute('data-focus-key', 'clear');
    var armed = 0;
    clear.addEventListener('click', function () {
      if (!armed) {
        clear.textContent = 'Tap again to clear everything';
        clear.classList.add('is-armed');
        armed = setTimeout(function () { armed = 0; clear.textContent = 'Clear all my activity'; clear.classList.remove('is-armed'); }, 4000);
        return;
      }
      clearTimeout(armed);
      armed = 0;
      clearAll();
      announce('Activity cleared from this device.');
    });
    box.appendChild(backupBlock());
    box.appendChild(clear);
    box.appendChild(el('p', 'memory-fineprint','Clearing removes history, favorites, likes, saved answers, reading places and your picture. Bookmarks and notes inside books, and game high scores, are kept.'));
    return box;
  }

  function backupBlock() {
    var box = el('div', 'memory-backup');
    box.appendChild(el('p', 'memory-backup__title', 'Switching computers?'));
    box.appendChild(el('p', 'memory-fineprint', 'Save a backup file, then load it on the other computer. Loading adds to what’s there; nothing is replaced with something older.'));
    var row = el('div', 'memory-backup__actions');

    var save = el('button', 'memory-clear', 'Save a backup');
    save.type = 'button';
    save.setAttribute('data-focus-key', 'backup-save');
    save.addEventListener('click', function () {
      try { downloadBackup(); announce('Backup saved to your downloads.'); }
      catch (e) { announce('This browser wouldn’t save the file.'); }
    });

    var input = el('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    input.setAttribute('aria-label', 'Load a My Stuff backup file');
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      if (file.size > BACKUP_MAX_BYTES) { announce('That file is too big to be a My Stuff backup.'); return; }
      file.text().then(function (text) {
        var r = importBackup(text);
        announce(!r.ok ? r.why : r.added ? 'Loaded ' + r.added + ' thing' + (r.added === 1 ? '' : 's') + ' from your backup.' : 'Everything in that backup was already here.');
      }, function () { announce('Couldn’t read that file.'); });
    });
    var loadBtn = el('button', 'memory-clear', 'Load a backup');
    loadBtn.type = 'button';
    loadBtn.setAttribute('data-focus-key', 'backup-load');
    loadBtn.addEventListener('click', function () { input.click(); });

    row.append(save, loadBtn, input);
    box.appendChild(row);
    return box;
  }

  /* ── "Welcome back" strip ────────────────────────────────────────── */

  function renderContinue(root) {
    var snap = snapshot();
    var picks = [];
    var lesson = snap.lessons[0];
    if (lesson) picks.push({ kind: 'Lesson', title: lesson.t, href: siteHref(lesson.id), meta: lesson.deep && lesson.deep < 0.95 ? pct(lesson.deep) + ' through' : ago(lesson.last) });
    var book = snap.books.filter(function (b) { return b.p < 0.99; })[0];
    if (book) picks.push({ kind: 'Reading', title: book.t, href: book.url, meta: pct(book.p) + ' read', progress: book.p });
    var play = snap.plays[0];
    if (play && play.url) picks.push({ kind: 'Played', title: play.t, href: play.url, meta: ago(play.at) });

    root.textContent = '';
    root.hidden = !picks.length;
    if (!picks.length) return;
    root.classList.add('memory-continue');
    root.setAttribute('aria-label', 'Pick up where you left off');
    var hello = el('p', 'memory-continue__eyebrow');
    if (snap.avatar) {
      hello.appendChild(avatarFace(snap.avatar, 'memory-avatar--sm'));
    } else {
      var pulse = el('span', 'memory-continue__pulse');
      pulse.setAttribute('aria-hidden', 'true');
      hello.appendChild(pulse);
    }
    var eyebrowText = el('span', 'memory-continue__eyebrow-text');
    eyebrowText.textContent = 'Welcome back — pick up where you left off';
    hello.appendChild(eyebrowText);
    root.appendChild(hello);
    var list = el('ul', 'memory-continue__list');
    var kindIcons = { Lesson: '🎓', Reading: '📖', Played: '🎮' };
    picks.forEach(function (p) {
      var li = el('li');
      var a = el('a', 'memory-continue__card');
      a.href = p.href;
      a.dataset.kind = p.kind.toLowerCase();
      var head = el('div', 'memory-continue__card-head');
      var kindBadge = el('span', 'memory-continue__kind');
      var icon = el('span', 'memory-continue__kind-icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = kindIcons[p.kind] || '✦';
      kindBadge.appendChild(icon);
      kindBadge.appendChild(document.createTextNode(' ' + p.kind));
      var arrow = el('span', 'memory-continue__card-arrow');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      head.append(kindBadge, arrow);
      a.append(head, el('strong', '', p.title), el('span', 'memory-continue__meta', p.meta));
      if (p.progress != null) {
        var bar = el('span', 'memory-item__bar');
        bar.setAttribute('aria-hidden', 'true');
        var fill = el('span');
        fill.style.width = Math.round(p.progress * 100) + '%';
        bar.appendChild(fill);
        a.appendChild(bar);
      }
      li.appendChild(a);
      list.appendChild(li);
    });
    root.appendChild(list);
  }

  /* ── Wiring ──────────────────────────────────────────────────────── */

  var mounts = [];
  function mountAll(scope) {
    var s = scope || document;
    var nodes = [];
    if (s.matches) {
      if (s.matches('[data-memory-profile], [data-memory-continue]')) nodes.push(s);
    }
    Array.prototype.push.apply(nodes, s.querySelectorAll ? s.querySelectorAll('[data-memory-profile], [data-memory-continue]') : []);
    nodes.forEach(function (node) {
      if (node.__memoryMounted) return;
      node.__memoryMounted = true;
      var fn = node.hasAttribute('data-memory-profile') ? renderProfile : renderContinue;
      mounts.push({ node: node, fn: fn });
      fn(node);
    });
    if (s.querySelectorAll) {
      var data = null;
      var likes = s.matches && s.matches('[data-memory-like]') ? [s] : [];
      Array.prototype.push.apply(likes, s.querySelectorAll('[data-memory-like]'));
      likes.forEach(function (btn) { syncLikeButton(btn, data || (data = load())); });
      if (s.matches && s.matches('[data-memory-avatar]')) syncAvatarSlots(s.parentNode);
      else syncAvatarSlots(s);
    }
  }

  window.addEventListener(CHANGE_EVENT, function () {
    syncAllLikes();
    syncAvatarSlots(document);
    mounts = mounts.filter(function (m) { return m.node.isConnected; });
    mounts.forEach(function (m) { m.fn(m.node); });
  });

  function start() {
    ensureStyles();
    mountAll(document);
    findLessonActions();
    var pending = [];
    var queued = false;
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        r.addedNodes.forEach(function (n) { if (n.nodeType === 1) pending.push(n); });
      });
      if (queued || !pending.length) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var batch = pending;
        pending = [];
        batch.forEach(function (n) { if (n.isConnected) mountAll(n); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.ClassroomOSMemory = {
    snapshot: snapshot,
    isLiked: isLiked,
    setLiked: setLiked,
    forget: forget,
    removeBook: removeBook,
    setPaused: setPaused,
    clearAll: clearAll,
    saveWorksheet: saveWorksheet,
    restoreWorksheet: restoreWorksheet,
    hasAnswerFields: hasAnswerFields,
    collectTurnInSummary: collectTurnInSummary,
    buildTurnInHtml: buildTurnInHtml,
    openTurnInPacket: openTurnInPacket,
    exportBackup: exportBackup,
    importBackup: importBackup,
    sitePath: sitePath,
  };

  /* Google Drive sync (assets/js/drive-sync/), only for someone who turned it on: save this page's
     work, and tell My Work what is open so it doesn't replace something being edited. */
  function driveOn() { try { return !!localStorage.getItem('classroomos:drive'); } catch (e) { return false; } }
  window.addEventListener('storage', function (e) {
    if (e.key !== 'classroomos:drive:ping' || !e.newValue) return;
    try { localStorage.setItem('classroomos:drive:pong', JSON.stringify([location.pathname, Math.random()])); } catch (err) { /* storage full */ }
  });
  function startDrive() {
    import(new URL('assets/js/drive-sync/page.mjs', ROOT).href).then(function (m) { m.start(ROOT.pathname); }).catch(function () { /* offline */ });
  }
  if (driveOn()) {
    if (document.readyState === 'complete') startDrive(); // this script is often added after the page has loaded
    else window.addEventListener('load', startDrive, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}());

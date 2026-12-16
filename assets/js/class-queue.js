/* class-queue.js — URL-driven Today's Class Queue playlist & Teacher Queue Builder.
 * Loaded on demand via page-modules.js when ?queue=... or session queue is present,
 * or when a teacher clicks "Build Today's Class Queue" in Settings -> Access.
 * Everything stays on-device (URL params + sessionStorage). Zero accounts or tracking. */
(function (root) {
  'use strict';
  if (root.ClassroomOSQueue) return;

  var doc = root.document;
  var script = doc && doc.currentScript;
  var STORAGE_KEY = 'classroomos:class-queue';
  var MAX_ITEMS = 12;
  var SAFE_TOKEN = /^[a-z0-9][a-z0-9._\/-]{0,160}$/i;
  var DEFAULT_TITLE = "Today\u2019s Class Queue";

  var ROOT_URL = null;
  try {
    ROOT_URL = script && script.src
      ? new URL('../../', script.src)
      : (root.location ? new URL('/', root.location.href) : new URL('https://example.com/'));
  } catch (_) {
    ROOT_URL = new URL('https://example.com/');
  }

  var catalogCache = null;

  function ensureStyles() {
    if (!doc || !doc.head || doc.getElementById('class-queue-styles')) return;
    var link = doc.createElement('link');
    link.id = 'class-queue-styles';
    link.rel = 'stylesheet';
    link.href = script && script.src
      ? new URL('../css/components/class-queue.css', script.src).href
      : '/assets/css/components/class-queue.css';
    doc.head.appendChild(link);
  }

  function clip(text, max) {
    return String(text || '').replace(/\s+/g, ' ').trim().slice(0, max || 80);
  }

  function isSafeToken(tok) {
    if (!tok || typeof tok !== 'string') return false;
    if (tok.indexOf('..') !== -1 || tok.indexOf('//') !== -1 || /javascript:|https?:|<|>/i.test(tok)) return false;
    return SAFE_TOKEN.test(tok);
  }

  function parseQueueParams(search) {
    var qs = new URLSearchParams(String(search || '').replace(/^\?/, ''));
    var rawQueue = (qs.get('queue') || '').trim();
    var rawTitle = clip(qs.get('qtitle') || '', 60);
    if (!rawQueue) return { tokens: [], title: rawTitle || DEFAULT_TITLE, build: false };
    if (rawQueue.toLowerCase() === 'build') {
      return { tokens: [], title: rawTitle || DEFAULT_TITLE, build: true };
    }
    var seen = {};
    var tokens = [];
    rawQueue.split(',').forEach(function (part) {
      if (tokens.length >= MAX_ITEMS) return;
      var t = part.trim();
      if (!isSafeToken(t)) return;
      var key = t.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      tokens.push(t);
    });
    return { tokens: tokens, title: rawTitle || DEFAULT_TITLE, build: false };
  }

  function fileStem(url) {
    return String(url || '').split('/').pop().replace(/\.html$/i, '');
  }

  function resolveQueueItems(tokens, lessons) {
    if (!Array.isArray(tokens) || !Array.isArray(lessons)) return [];
    var byId = {};
    var byUrl = {};
    var byStem = {};

    lessons.forEach(function (l) {
      if (!l || l.status !== 'live' || !l.url) return;
      if (l.id) byId[String(l.id).toLowerCase()] = l;
      byUrl[String(l.url).toLowerCase()] = l;
      var stem = fileStem(l.url).toLowerCase();
      if (stem && !byStem[stem]) byStem[stem] = l;
    });

    var seenUrl = {};
    var out = [];
    tokens.slice(0, MAX_ITEMS).forEach(function (tok) {
      var low = String(tok).toLowerCase();
      var match = byId[low] || byUrl[low] || byStem[low.replace(/\.html$/i, '')] || null;
      if (!match || seenUrl[match.url]) return;
      seenUrl[match.url] = true;
      out.push({
        id: match.id || fileStem(match.url),
        title: clip(match.title, 100) || match.id,
        icon: match.icon || '📘',
        url: match.url,
        primaryModule: match.primaryModule || '',
        gradeBand: match.gradeBand || ''
      });
    });
    return out;
  }

  function buildQueueUrl(items, title, baseOrigin) {
    var tokens = (items || []).slice(0, MAX_ITEMS).map(function (it) {
      return typeof it === 'string' ? it : (it && (it.id || it.url) || '');
    }).filter(Boolean);
    var base = baseOrigin ? new URL('index.html', baseOrigin) : new URL('index.html', ROOT_URL);
    if (tokens.length) base.searchParams.set('queue', tokens.join(','));
    var cleanTitle = clip(title, 60);
    if (cleanTitle && cleanTitle !== DEFAULT_TITLE) base.searchParams.set('qtitle', cleanTitle);
    return base.href;
  }

  function readQueue() {
    try {
      var raw = root.sessionStorage && root.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var q = JSON.parse(raw);
      if (!q || !Array.isArray(q.items) || !q.items.length) return null;
      return q;
    } catch (_) {
      return null;
    }
  }

  function writeQueue(q) {
    try {
      if (!root.sessionStorage) return;
      if (!q || !q.items || !q.items.length) root.sessionStorage.removeItem(STORAGE_KEY);
      else root.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(q));
    } catch (_) {}
  }

  function currentSitePath() {
    if (!root.location) return '';
    try {
      var u = new URL(root.location.href);
      if (u.pathname.indexOf(ROOT_URL.pathname) === 0) {
        var rel = decodeURIComponent(u.pathname.slice(ROOT_URL.pathname.length));
        if (!rel || rel.slice(-1) === '/') rel += 'index.html';
        return rel;
      }
      return u.pathname.replace(/^\/+/, '');
    } catch (_) {
      return '';
    }
  }

  function siteHref(rel) {
    return new URL(rel, ROOT_URL).href;
  }

  function fetchCatalog() {
    if (catalogCache) return catalogCache;
    catalogCache = fetch(siteHref('data/lessons.json'), { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { return Array.isArray(d && d.lessons) ? d.lessons : []; })
      .catch(function (err) { catalogCache = null; throw err; });
    return catalogCache;
  }

  function syncMemoryDone(q) {
    if (!q || !root.ClassroomOSMemory || typeof root.ClassroomOSMemory.snapshot !== 'function') return q;
    try {
      var snap = root.ClassroomOSMemory.snapshot();
      var sheets = {};
      var deepLessons = {};
      (snap.sheets || []).forEach(function (s) { if (s.id) sheets[s.id] = true; });
      (snap.lessons || []).forEach(function (l) { if (l.id && l.deep >= 0.8) deepLessons[l.id] = true; });
      q.done = q.done || {};
      q.items.forEach(function (it) {
        if (sheets[it.url] || deepLessons[it.url]) q.done[it.url] = true;
      });
    } catch (_) {}
    return q;
  }

  function clearQueue() {
    writeQueue(null);
    if (!doc) return;
    var existingCard = doc.querySelector('[data-class-queue-card]');
    if (existingCard) existingCard.remove();
    var existingBar = doc.querySelector('[data-class-queue-bar]');
    if (existingBar) existingBar.remove();
    if (root.location && root.history && root.history.replaceState) {
      var u = new URL(root.location.href);
      if (u.searchParams.has('queue') || u.searchParams.has('qtitle')) {
        u.searchParams.delete('queue');
        u.searchParams.delete('qtitle');
        root.history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    }
  }

  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(function () { if (btn.isConnected) btn.textContent = old; }, 1800);
    };
    if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
      root.navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  }

  function toggleDone(q, url) {
    q.done = q.done || {};
    if (q.done[url]) delete q.done[url];
    else q.done[url] = true;
    q.updatedAt = Date.now();
    writeQueue(q);
  }

  function renderHomeCard(q) {
    if (!doc || !doc.body) return;
    var old = doc.querySelector('[data-class-queue-card]');
    if (old) old.remove();

    ensureStyles();
    syncMemoryDone(q);

    var card = doc.createElement('section');
    card.className = 'cq-card';
    card.setAttribute('data-class-queue-card', '');
    card.setAttribute('data-no-print', '');
    card.setAttribute('aria-label', q.title || DEFAULT_TITLE);

    var doneCount = q.items.filter(function (it) { return Boolean(q.done && q.done[it.url]); }).length;
    var nextItem = q.items.filter(function (it) { return !(q.done && q.done[it.url]); })[0] || q.items[0];

    var head = doc.createElement('div');
    head.className = 'cq-card__head';
    var titleWrap = doc.createElement('div');
    var ey = doc.createElement('p');
    ey.className = 'cq-card__eyebrow';
    ey.textContent = "Today\u2019s Class Queue \u00b7 " + doneCount + ' of ' + q.items.length + ' done';
    var h2 = doc.createElement('h2');
    h2.className = 'cq-card__title';
    h2.textContent = q.title || DEFAULT_TITLE;
    titleWrap.append(ey, h2);

    var actions = doc.createElement('div');
    actions.className = 'cq-card__actions';
    var startLink = doc.createElement('a');
    startLink.className = 'cq-btn cq-btn--primary';
    startLink.href = siteHref(nextItem.url);
    startLink.textContent = doneCount ? 'Continue queue \u2192' : 'Start lesson 1 \u2192';

    var copyBtn = doc.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'cq-btn';
    copyBtn.textContent = 'Copy class link';
    copyBtn.addEventListener('click', function () {
      copyText(buildQueueUrl(q.items, q.title, ROOT_URL), copyBtn);
    });

    var leaveBtn = doc.createElement('button');
    leaveBtn.type = 'button';
    leaveBtn.className = 'cq-btn';
    leaveBtn.textContent = 'Leave queue';
    leaveBtn.addEventListener('click', clearQueue);

    actions.append(startLink, copyBtn, leaveBtn);
    head.append(titleWrap, actions);

    var ol = doc.createElement('ol');
    ol.className = 'cq-list';
    q.items.forEach(function (it, idx) {
      var isDone = Boolean(q.done && q.done[it.url]);
      var li = doc.createElement('li');
      var a = doc.createElement('a');
      a.className = 'cq-step' + (isDone ? ' is-done' : '');
      a.href = siteHref(it.url);

      var num = doc.createElement('span');
      num.className = 'cq-step__num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = isDone ? '\u2713' : String(idx + 1);

      var meta = doc.createElement('span');
      meta.className = 'cq-step__meta';
      var strong = doc.createElement('strong');
      strong.textContent = (it.icon ? it.icon + ' ' : '') + it.title;
      var sub = doc.createElement('span');
      sub.textContent = [it.primaryModule, it.gradeBand ? 'Grades ' + it.gradeBand : '', isDone ? 'Completed' : ''].filter(Boolean).join(' \u00b7 ');
      meta.append(strong, sub);

      a.append(num, meta);
      li.appendChild(a);
      ol.appendChild(li);
    });

    card.append(head, ol);

    var tabs = doc.querySelector('.home-tabs');
    if (tabs && tabs.parentNode) {
      tabs.parentNode.insertBefore(card, tabs);
      return;
    }
    var main = doc.querySelector('main') || doc.body;
    main.insertBefore(card, main.firstChild);
  }

  function renderLessonBar(q, index) {
    if (!doc || !doc.body) return;
    var old = doc.querySelector('[data-class-queue-bar]');
    if (old) old.remove();

    ensureStyles();
    syncMemoryDone(q);

    var cur = q.items[index];
    var prev = index > 0 ? q.items[index - 1] : null;
    var next = index < q.items.length - 1 ? q.items[index + 1] : null;
    var isDone = Boolean(q.done && q.done[cur.url]);

    var bar = doc.createElement('nav');
    bar.className = 'cq-bar';
    bar.setAttribute('data-class-queue-bar', '');
    bar.setAttribute('data-no-print', '');
    bar.setAttribute('data-memory-ignore', '');
    bar.setAttribute('aria-label', q.title || DEFAULT_TITLE);

    var pop = doc.createElement('div');
    pop.className = 'cq-popover';
    pop.hidden = true;
    var popList = doc.createElement('ol');
    q.items.forEach(function (it, i) {
      var li = doc.createElement('li');
      var a = doc.createElement('a');
      a.href = siteHref(it.url);
      if (i === index) a.setAttribute('aria-current', 'page');
      var left = doc.createElement('span');
      left.textContent = (i + 1) + '. ' + it.title;
      var right = doc.createElement('span');
      right.textContent = q.done && q.done[it.url] ? '\u2713' : '';
      a.append(left, right);
      li.appendChild(a);
      popList.appendChild(li);
    });
    pop.appendChild(popList);

    var stepsBtn = doc.createElement('button');
    stepsBtn.type = 'button';
    stepsBtn.className = 'cq-bar__btn';
    stepsBtn.setAttribute('aria-expanded', 'false');
    stepsBtn.textContent = 'Step ' + (index + 1) + ' of ' + q.items.length + ' \u25be';
    stepsBtn.addEventListener('click', function () {
      pop.hidden = !pop.hidden;
      stepsBtn.setAttribute('aria-expanded', String(!pop.hidden));
    });

    var info = doc.createElement('span');
    info.className = 'cq-bar__info';
    info.textContent = q.title || DEFAULT_TITLE;
    info.title = cur.title;

    var doneBtn = doc.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'cq-bar__btn';
    doneBtn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
    doneBtn.textContent = isDone ? '\u2713 Done' : 'Mark done';
    doneBtn.addEventListener('click', function () {
      toggleDone(q, cur.url);
      renderLessonBar(q, index);
    });

    bar.append(pop, stepsBtn, info, doneBtn);

    if (prev) {
      var prevA = doc.createElement('a');
      prevA.className = 'cq-bar__btn';
      prevA.href = siteHref(prev.url);
      prevA.textContent = '\u2190 Prev';
      bar.appendChild(prevA);
    }

    if (next) {
      var nextA = doc.createElement('a');
      nextA.className = 'cq-bar__btn cq-bar__btn--primary';
      nextA.href = siteHref(next.url);
      nextA.textContent = 'Next \u2192';
      bar.appendChild(nextA);
    }

    var leaveBtn = doc.createElement('button');
    leaveBtn.type = 'button';
    leaveBtn.className = 'cq-bar__btn';
    leaveBtn.textContent = 'Leave queue';
    leaveBtn.addEventListener('click', clearQueue);
    bar.appendChild(leaveBtn);

    doc.addEventListener('click', function (e) {
      if (!bar.contains(e.target) && !pop.hidden) {
        pop.hidden = true;
        stepsBtn.setAttribute('aria-expanded', 'false');
      }
    });

    doc.body.appendChild(bar);
  }

  function renderActiveQueue() {
    var q = readQueue();
    if (!q || !q.items.length) return;
    var here = currentSitePath();
    var idx = -1;
    for (var i = 0; i < q.items.length; i++) {
      if (q.items[i].url === here) { idx = i; break; }
    }
    if (idx >= 0) renderLessonBar(q, idx);
    else renderHomeCard(q);
  }

  function openBuilder() {
    if (!doc || !doc.body) return;
    ensureStyles();
    var existing = doc.querySelector('.cq-builder-backdrop');
    if (existing) existing.remove();

    var opener = doc.activeElement;
    var active = readQueue();
    var selected = active && Array.isArray(active.items) ? active.items.slice(0, MAX_ITEMS) : [];
    var queueTitle = (active && active.title) || DEFAULT_TITLE;
    var allLessons = [];

    var backdrop = doc.createElement('div');
    backdrop.className = 'cq-builder-backdrop';
    backdrop.setAttribute('data-no-print', '');
    backdrop.setAttribute('data-memory-ignore', '');

    var dialog = doc.createElement('div');
    dialog.className = 'cq-builder-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'cq-builder-title');

    var head = doc.createElement('div');
    head.className = 'cq-builder-head';
    var hWrap = doc.createElement('div');
    var h2 = doc.createElement('h2');
    h2.id = 'cq-builder-title';
    h2.textContent = "Build Today\u2019s Class Queue";
    var sub = doc.createElement('p');
    sub.textContent = 'Pick up to 12 lessons, then share one link with your class (works with zero accounts).';
    hWrap.append(h2, sub);

    var closeBtn = doc.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cq-btn';
    closeBtn.setAttribute('aria-label', 'Close queue builder');
    closeBtn.textContent = 'Close';
    head.append(hWrap, closeBtn);

    var inputs = doc.createElement('div');
    inputs.className = 'cq-builder-inputs';
    var titleLbl = doc.createElement('label');
    titleLbl.textContent = 'Queue title (optional)';
    var titleInput = doc.createElement('input');
    titleInput.type = 'text';
    titleInput.value = queueTitle;
    titleInput.placeholder = DEFAULT_TITLE;
    titleLbl.appendChild(titleInput);

    var searchLbl = doc.createElement('label');
    searchLbl.textContent = 'Search lessons';
    var searchInput = doc.createElement('input');
    searchInput.type = 'search';
    searchInput.placeholder = 'Search by title, subject, or grade\u2026';
    searchLbl.appendChild(searchInput);
    inputs.append(titleLbl, searchLbl);

    var cols = doc.createElement('div');
    cols.className = 'cq-builder-columns';
    var leftPane = doc.createElement('div');
    leftPane.className = 'cq-builder-pane';
    var leftHead = doc.createElement('h3');
    leftHead.textContent = 'Lessons';
    var resultsUl = doc.createElement('ul');
    resultsUl.className = 'cq-builder-results';
    resultsUl.innerHTML = '<li>Loading lessons\u2026</li>';
    leftPane.append(leftHead, resultsUl);

    var rightPane = doc.createElement('div');
    rightPane.className = 'cq-builder-pane';
    var rightHead = doc.createElement('h3');
    var selectedOl = doc.createElement('ol');
    selectedOl.className = 'cq-builder-selected';
    rightPane.append(rightHead, selectedOl);
    cols.append(leftPane, rightPane);

    var urlRow = doc.createElement('div');
    urlRow.className = 'cq-builder-url';
    var urlInput = doc.createElement('input');
    urlInput.type = 'text';
    urlInput.readOnly = true;
    urlInput.setAttribute('aria-label', 'Shareable class queue link');

    var copyBtn = doc.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'cq-btn cq-btn--primary';
    copyBtn.textContent = 'Copy class link';

    var activateBtn = doc.createElement('button');
    activateBtn.type = 'button';
    activateBtn.className = 'cq-btn';
    activateBtn.textContent = 'Activate here';

    urlRow.append(urlInput, copyBtn, activateBtn);
    dialog.append(head, inputs, cols, urlRow);
    backdrop.appendChild(dialog);
    doc.body.appendChild(backdrop);

    function refreshSelected() {
      rightHead.textContent = 'Queue (' + selected.length + ' / ' + MAX_ITEMS + ')';
      selectedOl.textContent = '';
      if (!selected.length) {
        var empty = doc.createElement('li');
        empty.textContent = 'Click + Add next to a lesson.';
        selectedOl.appendChild(empty);
      }
      selected.forEach(function (it, idx) {
        var li = doc.createElement('li');
        li.className = 'cq-builder-row';
        var span = doc.createElement('span');
        span.textContent = (idx + 1) + '. ' + it.title;
        var btns = doc.createElement('div');
        btns.className = 'cq-builder-row__btns';

        var up = doc.createElement('button');
        up.type = 'button';
        up.className = 'cq-btn';
        up.textContent = '\u2191';
        up.setAttribute('aria-label', 'Move up: ' + it.title);
        up.disabled = idx === 0;
        up.addEventListener('click', function () {
          var tmp = selected[idx - 1]; selected[idx - 1] = selected[idx]; selected[idx] = tmp;
          refreshSelected();
        });

        var rm = doc.createElement('button');
        rm.type = 'button';
        rm.className = 'cq-btn';
        rm.textContent = '\u00d7';
        rm.setAttribute('aria-label', 'Remove: ' + it.title);
        rm.addEventListener('click', function () {
          selected.splice(idx, 1);
          refreshSelected();
          refreshResults();
        });

        btns.append(up, rm);
        li.append(span, btns);
        selectedOl.appendChild(li);
      });
      var hasItems = selected.length > 0;
      urlInput.value = hasItems ? buildQueueUrl(selected, titleInput.value, ROOT_URL) : '';
      copyBtn.disabled = !hasItems;
      activateBtn.disabled = !hasItems;
    }

    function refreshResults() {
      var q = clip(searchInput.value, 60).toLowerCase();
      var chosen = {};
      selected.forEach(function (it) { chosen[it.url] = true; });
      var hits = allLessons.filter(function (l) {
        if (!l || l.status !== 'live') return false;
        if (!q) return true;
        return ((l.title || '') + ' ' + (l.primaryModule || '') + ' ' + (l.gradeBand || '') + ' ' + (l.id || '')).toLowerCase().indexOf(q) !== -1;
      }).slice(0, 40);

      resultsUl.textContent = '';
      if (!hits.length) {
        var none = doc.createElement('li');
        none.textContent = 'No matching lessons.';
        resultsUl.appendChild(none);
        return;
      }
      hits.forEach(function (l) {
        var li = doc.createElement('li');
        li.className = 'cq-builder-row';
        var span = doc.createElement('span');
        span.textContent = (l.icon ? l.icon + ' ' : '') + l.title;
        span.title = l.title + (l.primaryModule ? ' (' + l.primaryModule + ')' : '');
        var add = doc.createElement('button');
        add.type = 'button';
        add.className = 'cq-btn';
        var already = Boolean(chosen[l.url]);
        add.textContent = already ? 'Added' : '+ Add';
        add.disabled = already || selected.length >= MAX_ITEMS;
        add.addEventListener('click', function () {
          if (selected.length >= MAX_ITEMS || chosen[l.url]) return;
          selected.push({
            id: l.id || fileStem(l.url),
            title: l.title,
            icon: l.icon || '📘',
            url: l.url,
            primaryModule: l.primaryModule || '',
            gradeBand: l.gradeBand || ''
          });
          refreshSelected();
          refreshResults();
        });
        li.append(span, add);
        resultsUl.appendChild(li);
      });
    }

    function close() {
      doc.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    }
    doc.addEventListener('keydown', onKey);
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });

    titleInput.addEventListener('input', refreshSelected);
    searchInput.addEventListener('input', refreshResults);
    copyBtn.addEventListener('click', function () {
      if (urlInput.value) copyText(urlInput.value, copyBtn);
    });
    activateBtn.addEventListener('click', function () {
      if (!selected.length) return;
      writeQueue({ title: clip(titleInput.value, 60) || DEFAULT_TITLE, items: selected.slice(), done: {}, updatedAt: Date.now() });
      close();
      renderActiveQueue();
    });

    refreshSelected();
    fetchCatalog().then(function (list) {
      allLessons = list;
      refreshResults();
    }, function () {
      resultsUl.textContent = '';
      var errLi = doc.createElement('li');
      errLi.textContent = 'Could not load lesson catalog right now.';
      resultsUl.appendChild(errLi);
    });
    searchInput.focus();
  }

  function init() {
    var parsed = parseQueueParams(root.location ? root.location.search : '');
    if (parsed.build) {
      openBuilder();
      return;
    }
    if (parsed.tokens.length) {
      fetchCatalog().then(function (lessons) {
        var items = resolveQueueItems(parsed.tokens, lessons);
        if (!items.length) return;
        var existing = readQueue();
        var done = existing && existing.done ? existing.done : {};
        writeQueue({ title: parsed.title, items: items, done: done, updatedAt: Date.now() });
        renderActiveQueue();
      }).catch(function () {});
      return;
    }
    renderActiveQueue();
  }

  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }

  root.ClassroomOSQueue = {
    MAX_ITEMS: MAX_ITEMS,
    DEFAULT_TITLE: DEFAULT_TITLE,
    parseQueueParams: parseQueueParams,
    resolveQueueItems: resolveQueueItems,
    buildQueueUrl: buildQueueUrl,
    getQueue: readQueue,
    clearQueue: clearQueue,
    openBuilder: openBuilder
  };
}(typeof window !== 'undefined' ? window : globalThis));

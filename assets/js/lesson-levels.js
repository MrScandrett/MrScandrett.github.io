/* LessonLevels — Reusable 4-level comprehension framework for ClassroomOS lessons.
 *
 * Levels (in order):
 *   discover   · K–2   — Play, observe, and predict.
 *   explore    · 3–5   — Guided experiments and everyday analogies.
 *   understand · 6–8   — Explain mechanisms, introduce vocabulary, solve challenges.
 *   engineer   · 9–12+ — Full simulators, equations, and professional controls.
 *
 * Markup hooks:
 *   <main data-lesson-levels data-default-level="understand">
 *   <div class="llv-bar" data-llv-bar></div>   (populated if empty, or binds existing buttons)
 *   <section data-min-level="understand">…</section>
 *   <div data-only-level="discover explore">…</div>
 *   <button type="button" data-level-set="engineer">Unlock Engineer →</button>
 *   <nav class="llv-journey" data-llv-journey>…</nav>
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'classroomos-lesson-level';
  var LEVELS = [
    {
      id: 'discover',
      rank: 0,
      label: 'Discover',
      band: 'K–2',
      shortNote: 'Play, observe, and predict.'
    },
    {
      id: 'explore',
      rank: 1,
      label: 'Explore',
      band: '3–5',
      shortNote: 'Guided experiments and everyday analogies.'
    },
    {
      id: 'understand',
      rank: 2,
      label: 'Understand',
      band: '6–8',
      shortNote: 'Explain how it works, build vocabulary, and solve challenges.'
    },
    {
      id: 'engineer',
      rank: 3,
      label: 'Engineer',
      band: '9–12+',
      shortNote: 'Full simulator, equations, and professional controls.'
    }
  ];

  var LEVEL_MAP = {};
  LEVELS.forEach(function (l) { LEVEL_MAP[l.id] = l; });

  function isValid(id) {
    return !!(id && Object.prototype.hasOwnProperty.call(LEVEL_MAP, id));
  }

  function rank(id) {
    return isValid(id) ? LEVEL_MAP[id].rank : LEVEL_MAP.understand.rank;
  }

  function atLeast(current, minimum) {
    return rank(current) >= rank(minimum);
  }

  function matchesOnly(current, spec) {
    if (!spec) return true;
    var list = String(spec).trim().split(/\s+/);
    return list.indexOf(current) !== -1;
  }

  function readStorage(key) {
    try {
      var val = root.localStorage && root.localStorage.getItem(key);
      return isValid(val) ? val : null;
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, val);
    } catch (e) {
      /* ignore storage errors (private mode / sandboxes) */
    }
  }

  function readQueryLevel() {
    try {
      if (!root.location || !root.location.search) return null;
      var q = new URLSearchParams(root.location.search).get('level');
      return isValid(q) ? q : null;
    } catch (e) {
      return null;
    }
  }

  function buildBar(barEl) {
    if (barEl.querySelector('[data-llv-pick]')) return;
    var labelText = barEl.getAttribute('data-llv-label') || 'Level';
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Learning level');

    var label = document.createElement('span');
    label.className = 'llv-label';
    label.textContent = labelText;

    var group = document.createElement('div');
    group.className = 'llv-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Choose learning level');

    LEVELS.forEach(function (lvl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'llv-btn';
      btn.setAttribute('data-llv-pick', lvl.id);
      btn.setAttribute('aria-pressed', 'false');
      btn.title = lvl.label + ' (' + lvl.band + '): ' + lvl.shortNote;

      var dot = document.createElement('span');
      dot.className = 'llv-dot';
      dot.setAttribute('aria-hidden', 'true');

      var name = document.createElement('span');
      name.textContent = lvl.label;

      var band = document.createElement('span');
      band.className = 'llv-band';
      band.textContent = lvl.band;

      btn.appendChild(dot);
      btn.appendChild(name);
      btn.appendChild(band);
      group.appendChild(btn);
    });

    var note = document.createElement('p');
    note.className = 'llv-note';
    note.setAttribute('data-llv-note', '');

    var live = document.createElement('span');
    live.className = 'llv-sr-only';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('data-llv-live', '');

    barEl.appendChild(label);
    barEl.appendChild(group);
    barEl.appendChild(note);
    barEl.appendChild(live);
  }

  function applyVisibility(scope, level) {
    var gated = scope.querySelectorAll('[data-min-level], [data-only-level]');
    for (var i = 0; i < gated.length; i++) {
      var el = gated[i];
      var minSpec = el.getAttribute('data-min-level');
      var onlySpec = el.getAttribute('data-only-level');
      var visible = true;
      if (minSpec && !atLeast(level, minSpec)) visible = false;
      if (onlySpec && !matchesOnly(level, onlySpec)) visible = false;

      if (visible) {
        el.removeAttribute('data-level-hidden');
        if (el.hasAttribute('data-llv-managed-hidden')) {
          el.hidden = false;
          el.removeAttribute('data-llv-managed-hidden');
        }
      } else {
        el.setAttribute('data-level-hidden', 'true');
        if (!el.hidden) {
          el.hidden = true;
          el.setAttribute('data-llv-managed-hidden', '1');
        }
      }
    }
  }

  function wireJourney(container) {
    var journeys = container.querySelectorAll('[data-llv-journey]');
    if (!journeys.length) return;
    journeys.forEach(function (nav) {
      var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
      if (!links.length) return;
      var targets = [];
      links.forEach(function (a) {
        var id = a.getAttribute('href').slice(1);
        var target = id ? document.getElementById(id) : null;
        if (target) targets.push({ id: id, el: target, link: a });
      });
      if (!targets.length || typeof IntersectionObserver === 'undefined') return;

      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var hit = null;
          for (var i = 0; i < targets.length; i++) {
            if (targets[i].el === entry.target) { hit = targets[i]; break; }
          }
          if (!hit) return;
          links.forEach(function (l) { l.removeAttribute('aria-current'); });
          hit.link.setAttribute('aria-current', 'location');
          hit.link.classList.add('is-seen');
        });
      }, { rootMargin: '-18% 0px -65% 0px', threshold: 0 });

      targets.forEach(function (t) { io.observe(t.el); });
    });
  }

  var activeContainer = null;
  var activeKey = STORAGE_KEY;
  var currentLevel = 'understand';
  var listeners = [];

  function syncUI(container, level, announce) {
    var info = LEVEL_MAP[level];
    container.setAttribute('data-level', level);

    var buttons = container.querySelectorAll('[data-llv-pick]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var match = btn.getAttribute('data-llv-pick') === level;
      btn.setAttribute('aria-pressed', String(match));
    }

    var notes = container.querySelectorAll('[data-llv-note]');
    for (var j = 0; j < notes.length; j++) {
      var noteEl = notes[j];
      var custom = noteEl.getAttribute('data-note-' + level);
      noteEl.textContent = custom || info.shortNote;
    }

    if (announce) {
      var lives = container.querySelectorAll('[data-llv-live]');
      for (var k = 0; k < lives.length; k++) {
        lives[k].textContent = 'Level set to ' + info.label + ' (' + info.band + '): ' + info.shortNote;
      }
    }

    applyVisibility(container, level);
  }

  function setLevel(next, opts) {
    if (!isValid(next)) return currentLevel;
    opts = opts || {};
    var prev = currentLevel;
    currentLevel = next;
    if (opts.persist !== false) {
      writeStorage(activeKey, next);
    }
    if (activeContainer) {
      syncUI(activeContainer, next, opts.announce !== false);
      var detail = { level: next, rank: rank(next), previous: prev, source: opts.source || 'api' };
      var ev = new CustomEvent('lesson-level-change', { detail: detail, bubbles: true });
      activeContainer.dispatchEvent(ev);
      if (root.document) {
        root.document.dispatchEvent(new CustomEvent('lesson-level-change', { detail: detail }));
      }
      if (root.dispatchEvent && typeof root.Event === 'function' && opts.source !== 'init') {
        root.dispatchEvent(new root.Event('resize'));
      }
      listeners.forEach(function (fn) {
        try { fn(detail); } catch (e) { /* isolate listener errors */ }
      });
    }
    return next;
  }

  function init(container) {
    container = container || document.querySelector('[data-lesson-levels]');
    if (!container) return null;
    if (container.getAttribute('data-llv-ready') === '1') return currentLevel;
    container.setAttribute('data-llv-ready', '1');
    activeContainer = container;

    var customKey = container.getAttribute('data-level-storage-key');
    activeKey = customKey || STORAGE_KEY;

    var bars = container.querySelectorAll('[data-llv-bar]');
    for (var i = 0; i < bars.length; i++) buildBar(bars[i]);

    container.addEventListener('click', function (ev) {
      var pickBtn = ev.target.closest && ev.target.closest('[data-llv-pick]');
      if (pickBtn && container.contains(pickBtn)) {
        setLevel(pickBtn.getAttribute('data-llv-pick'), { source: 'bar' });
        return;
      }
      var setBtn = ev.target.closest && ev.target.closest('[data-level-set]');
      if (setBtn && container.contains(setBtn)) {
        var targetLevel = setBtn.getAttribute('data-level-set');
        setLevel(targetLevel, { source: 'unlock' });
        var scrollTarget = setBtn.getAttribute('data-level-scroll');
        if (scrollTarget) {
          var node = document.querySelector(scrollTarget);
          if (node && node.scrollIntoView) {
            node.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    });

    wireJourney(container);

    var fallback = container.getAttribute('data-default-level');
    var initial = readQueryLevel() || readStorage(activeKey) || (isValid(fallback) ? fallback : 'understand');
    setLevel(initial, { persist: false, announce: false, source: 'init' });
    return initial;
  }

  function autoInit() {
    if (document.querySelector('[data-lesson-levels]')) {
      init();
    }
  }

  if (root.document) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoInit);
    } else {
      autoInit();
    }
  }

  root.LessonLevels = {
    STORAGE_KEY: STORAGE_KEY,
    LEVELS: LEVELS,
    isValid: isValid,
    rank: rank,
    atLeast: atLeast,
    get: function () { return currentLevel; },
    set: setLevel,
    onChange: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () {
        var idx = listeners.indexOf(fn);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    },
    init: init
  };
})(typeof window !== 'undefined' ? window : globalThis);

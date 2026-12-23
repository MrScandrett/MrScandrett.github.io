/* Green Screens & Chroma Key: interactive scenario launchers, status badge, practice quiz, and readiness checklist. */
(function () {
  'use strict';

  var studio = document.querySelector('[data-chroma-studio]');
  var workbench = document.getElementById('chroma-lab');
  var statusBadge = document.getElementById('gs-status-badge');

  var SCENARIOS = {
    'news-clean': {
      preset: 'news',
      view: 'composite',
      zoom: false,
      tab: 0,
    },
    'garage-messy': {
      preset: 'garage',
      view: 'problems',
      zoom: false,
      tab: 0,
    },
    'matte-inspect': {
      preset: 'news',
      view: 'matte',
      zoom: false,
      tab: 1,
    },
    'vlahos-compare': {
      preset: 'news',
      view: 'matte',
      zoom: false,
      tab: 1,
      key: { method: 'difference', gain: 1.15, balance: 0.5 },
    },
    'wardrobe-trap': {
      preset: 'wardrobe',
      view: 'composite',
      zoom: false,
      tab: 0,
    },
    'blue-blond': {
      preset: 'blue',
      view: 'composite',
      zoom: true,
      tab: 1,
      autoKey: true,
    },
    'backlight-demo': {
      preset: 'news',
      studio: { distance: 2, evenness: 0.95, wrinkles: 0, backlight: 1 },
      clean: { spill: 0 },
      view: 'problems',
      zoom: true,
      tab: 0,
    },
    'subsampling-2x': {
      preset: 'news',
      studio: { subsample: true },
      view: 'composite',
      zoom: true,
      tab: 0,
    },
    'slow-shutter': {
      preset: 'wave',
      view: 'matte',
      zoom: false,
      tab: 0,
    },
    'night-composite': {
      preset: 'news',
      comp: { bg: 'city', bgBlur: 4, lightWrap: 0.45, exposure: -0.2, warmth: -0.25 },
      view: 'wipe',
      zoom: false,
      tab: 2,
    },
  };

  if (studio) {
    studio.addEventListener('chroma-status', function (e) {
      if (!statusBadge || !e.detail) return;
      var d = e.detail;
      if (d.clean === null) {
        statusBadge.textContent = 'Custom footage';
        statusBadge.removeAttribute('data-state');
        return;
      }
      var acc = d.score ? (d.score.accuracy * 100).toFixed(1) + '%' : '';
      statusBadge.textContent = d.clean
        ? 'Clean key ✓ (' + acc + ')'
        : 'Needs cleanup (' + acc + ')';
      statusBadge.setAttribute('data-state', d.clean ? 'ok' : 'bad');
    });

    document.querySelectorAll('[data-lab-scenario]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-lab-scenario');
        var detail = SCENARIOS[id];
        if (!detail) return;
        studio.dispatchEvent(new CustomEvent('chroma-apply', { detail: detail }));
        if (workbench) {
          var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          workbench.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          workbench.classList.add('is-flash');
          setTimeout(function () { workbench.classList.remove('is-flash'); }, 900);
        }
      });
    });
  }

  /* ── Practice Quiz ── */
  var EXPLAINS = {
    q1: {
      ok: 'Correct — standing too close reflects green light onto hair and shoulders (spill).',
      err: 'Not quite — green light bouncing off the screen onto skin and hair is called spill.',
    },
    q2: {
      ok: 'Correct — black (alpha 0) means fully transparent so the background shows through.',
      err: 'Not quite — in a matte, black is alpha 0 (transparent background) and white is alpha 1 (solid subject).',
    },
    q3: {
      ok: 'Correct — switch to a blue screen whenever the wardrobe or props are bright green.',
      err: 'Not quite — no Similarity slider can separate a green shirt from a green screen; use a blue screen instead.',
    },
    q4: {
      ok: 'Correct — fix uneven screen lighting on set with soft lights aimed evenly at the backdrop.',
      err: 'Not quite — feathering or despilling won\'t remove dark backdrop shadows cleanly; light the screen evenly on set.',
    },
    q5: {
      ok: 'Correct — slow shutters blur moving hands into the green backdrop, creating semi-transparent smears.',
      err: 'Not quite — motion blur from a slow shutter mixes the hand and screen together; shoot at 1/100 s or faster.',
    },
    q6: {
      ok: 'Correct — 4:2:0 subsampling stores one colour sample per 2 × 2 pixel block, making edges stair-stepped.',
      err: 'Not quite — those 2 × 2 edge blocks come from 4:2:0 colour subsampling compressing colour resolution to 25%.',
    },
    q7: {
      ok: 'Correct — matching light warmth/exposure plus subtle Background blur and Light wrap sells the composite.',
      err: 'Not quite — choking won\'t match lighting; adjust Warmth/Exposure, lens Background blur, and Light wrap.',
    },
  };

  var scoreEl = document.getElementById('gsl-quiz-score');
  var resetQuizBtn = document.getElementById('gsl-quiz-reset');
  var questions = Array.prototype.slice.call(document.querySelectorAll('.gsl-q[data-answer]'));
  var solved = {};

  function updateScore() {
    if (!scoreEl) return;
    var count = Object.keys(solved).filter(function (k) { return solved[k]; }).length;
    scoreEl.textContent = count + ' / ' + questions.length + ' solved';
  }

  questions.forEach(function (q) {
    var qid = q.getAttribute('data-qid');
    var answer = q.getAttribute('data-answer');
    var out = q.querySelector('.gsl-feedback');
    var choices = Array.prototype.slice.call(q.querySelectorAll('.gsl-choice'));
    choices.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var picked = btn.getAttribute('data-choice');
        var ok = picked === answer;
        choices.forEach(function (b) { b.classList.remove('is-correct', 'is-wrong'); });
        btn.classList.add(ok ? 'is-correct' : 'is-wrong');
        solved[qid] = ok;
        if (out) {
          var msg = (EXPLAINS[qid] && (ok ? EXPLAINS[qid].ok : EXPLAINS[qid].err)) || (ok ? '✓ Correct' : '✗ Try again');
          out.textContent = (ok ? '✓ ' : '✗ ') + msg;
          out.className = 'gsl-feedback ' + (ok ? 'ok' : 'err');
        }
        updateScore();
      });
    });
  });

  if (resetQuizBtn) {
    resetQuizBtn.addEventListener('click', function () {
      solved = {};
      questions.forEach(function (q) {
        q.querySelectorAll('.gsl-choice').forEach(function (b) { b.classList.remove('is-correct', 'is-wrong'); });
        var out = q.querySelector('.gsl-feedback');
        if (out) { out.textContent = ''; out.className = 'gsl-feedback'; }
      });
      updateScore();
    });
  }
  updateScore();

  /* ── Project Readiness Checklist ── */
  var CHECK_KEY = 'classroomos:gs-checklist:v1';
  var checkCount = document.getElementById('gsl-check-count');
  var checks = Array.prototype.slice.call(document.querySelectorAll('#gsl-checklist input[type="checkbox"][data-chk]'));

  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); }
    catch (e) { return {}; }
  }
  function saveChecks(state) {
    try { localStorage.setItem(CHECK_KEY, JSON.stringify(state)); }
    catch (e) { /* private mode */ }
  }
  function syncCheckCount() {
    if (!checkCount) return;
    var n = checks.filter(function (c) { return c.checked; }).length;
    checkCount.textContent = n + ' / ' + checks.length + ' ready';
    checkCount.setAttribute('data-state', n === checks.length ? 'ok' : '');
  }

  var saved = loadChecks();
  checks.forEach(function (chk) {
    var k = chk.getAttribute('data-chk');
    if (saved[k]) chk.checked = true;
    chk.addEventListener('change', function () {
      saved[k] = chk.checked;
      saveChecks(saved);
      syncCheckCount();
    });
  });
  syncCheckCount();
})();

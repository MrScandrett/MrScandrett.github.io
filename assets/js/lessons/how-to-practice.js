/* Practice & How to Practice: page wiring. Models live in practice-core.js. */
(function (global) {
  'use strict';

  var Core = global.PracticeCore;
  var SimKit = global.SimKit;
  if (!Core) return;

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var BLUE = '#2563eb';
  var ORANGE = '#ea580c';
  var GREEN = '#059669';

  function colors() {
    var c = SimKit ? SimKit.theme.colors() : {};
    return { text: c.text || '#1d1d1f', muted: c.textMuted || '#6e6e73' };
  }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function fmtYears(y) {
    if (!isFinite(y)) return 'never';
    if (y < 1) return Math.round(y * 12) + ' months';
    return (Math.round(y * 10) / 10) + ' years';
  }

  function makeCanvas(canvas, height, draw) {
    if (!canvas || !SimKit) return null;
    var c2d = SimKit.canvas2d(canvas, { height: height, onResize: function () { draw(); } });
    SimKit.theme.onChange(function () { draw(); });
    return c2d;
  }

  /* ── 1. The 10,000-hour calculator ───────────────────────────── */
  (function hours() {
    var root = document.getElementById('pr-hours');
    if (!root) return;
    var mins = root.querySelector('#pr-hours-min');
    var days = root.querySelector('#pr-hours-days');
    var minsOut = root.querySelector('#pr-hours-min-out');
    var daysOut = root.querySelector('#pr-hours-days-out');
    var out = root.querySelector('#pr-hours-out');
    var bar = root.querySelector('#pr-hours-bar');

    function update() {
      var r = Core.hoursToTarget(mins.value, days.value);
      minsOut.textContent = mins.value + ' min';
      daysOut.textContent = days.value + (Number(days.value) === 1 ? ' day' : ' days');
      out.innerHTML = '<strong>' + Math.round(r.hoursPerYear) + ' hours a year.</strong> At that pace, 10,000 hours takes <strong>' +
        fmtYears(r.years) + '</strong>' + (isFinite(r.years) ? ': start at age 10 and you\'d reach it around age ' + Math.round(10 + r.years) + '.' : '.') +
        (isFinite(r.years) && r.years <= 12 ? ' That\'s close to the pace of the best violinists in Ericsson\'s study.' : '');
      bar.style.width = (isFinite(r.years) ? Math.min(100, (r.years / 40) * 100) : 100) + '%';
    }
    mins.addEventListener('input', update);
    days.addEventListener('input', update);
    update();
  }());

  /* ── 2. The birthday cutoff lab ──────────────────────────────── */
  (function ageLab() {
    var root = document.getElementById('pr-age-lab');
    if (!root) return;
    var canvas = root.querySelector('canvas');
    var mat = root.querySelector('#pr-age-maturity');
    var boost = root.querySelector('#pr-age-boost');
    var matOut = root.querySelector('#pr-age-maturity-out');
    var boostOut = root.querySelector('#pr-age-boost-out');
    var out = root.querySelector('#pr-age-out');
    var result = null;
    var c2d = null;

    function run() {
      result = Core.relativeAgeSim({ maturity: Number(mat.value), boost: Number(boost.value) });
      matOut.textContent = Number(mat.value).toFixed(1) + ' SD';
      boostOut.textContent = '+' + Number(boost.value).toFixed(2) + ' SD / yr';
      out.innerHTML = 'Rep team at age 9: <strong>' + pct(result.share.picked) + '</strong> born Jan–Mar (a fair draw is 25%). ' +
        'Top players at 16: <strong>' + pct(result.share.elite) + '</strong> born Jan–Mar. ' +
        '<strong>' + result.missedLateTalent + '</strong> highly talented Oct–Dec kids were cut at 9.';
      draw();
    }

    function draw() {
      if (!c2d || !result) return;
      var ctx = c2d.ctx, w = c2d.width, h = c2d.height, col = colors();
      ctx.clearRect(0, 0, w, h);
      var pad = { l: 34, r: 10, t: 26, b: 26 };
      var picked = result.picked.map(function (v) { return v / result.picked.reduce(function (a, b) { return a + b; }, 0); });
      var elite = result.elite.map(function (v) { return v / result.elite.reduce(function (a, b) { return a + b; }, 0); });
      var max = Math.max(0.2, Math.max.apply(null, picked.concat(elite)) * 1.1);
      var gw = (w - pad.l - pad.r) / 12;
      var y = function (v) { return h - pad.b - (v / max) * (h - pad.t - pad.b); };

      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = col.muted;
      ctx.strokeStyle = col.muted;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      [0.05, 0.1, 0.15, 0.2].forEach(function (g) { if (g < max) { ctx.moveTo(pad.l, y(g)); ctx.lineTo(w - pad.r, y(g)); } });
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.textAlign = 'right';
      [0.05, 0.1, 0.15, 0.2].forEach(function (g) { if (g < max) ctx.fillText(Math.round(g * 100) + '%', pad.l - 4, y(g) + 4); });

      // Fair share line: 1/12 of the players per month.
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = col.text;
      ctx.beginPath(); ctx.moveTo(pad.l, y(1 / 12)); ctx.lineTo(w - pad.r, y(1 / 12)); ctx.stroke();
      ctx.setLineDash([]);

      var bw = Math.max(3, gw * 0.36);
      for (var m = 0; m < 12; m++) {
        var x = pad.l + m * gw + gw / 2;
        ctx.fillStyle = BLUE;
        ctx.fillRect(x - bw - 1, y(picked[m]), bw, h - pad.b - y(picked[m]));
        ctx.fillStyle = ORANGE;
        ctx.fillRect(x + 1, y(elite[m]), bw, h - pad.b - y(elite[m]));
        ctx.fillStyle = col.muted;
        ctx.textAlign = 'center';
        ctx.fillText(gw > 34 ? MONTHS[m] : MONTHS[m][0], x, h - pad.b + 15);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = BLUE; ctx.fillRect(pad.l, 8, 10, 10);
      ctx.fillStyle = col.text; ctx.fillText('Rep team, age 9', pad.l + 14, 17);
      ctx.fillStyle = ORANGE; ctx.fillRect(pad.l + 120, 8, 10, 10);
      ctx.fillStyle = col.text; ctx.fillText('Top players, age 16', pad.l + 134, 17);
      ctx.textAlign = 'right';
      ctx.fillStyle = col.text;
      ctx.fillText('fair share (1 in 12)', w - pad.r, y(1 / 12) - 5);
    }

    c2d = makeCanvas(canvas, 240, draw);
    mat.addEventListener('input', run);
    boost.addEventListener('input', run);
    run();
  }());

  /* ── 3. Forgetting curve & spacing lab ───────────────────────── */
  (function memoryLab() {
    var root = document.getElementById('pr-memory-lab');
    if (!root) return;
    var canvas = root.querySelector('canvas');
    var out = root.querySelector('#pr-memory-out');
    var buttons = root.querySelectorAll('[data-schedule]');
    var clear = root.querySelector('#pr-memory-clear');
    var HORIZON = 60, TEST = 30;
    var days = Core.SCHEDULES.spaced.days.slice();
    var c2d = null;
    var pad = { l: 38, r: 12, t: 14, b: 28 };

    function xOf(d, w) { return pad.l + (d / HORIZON) * (w - pad.l - pad.r); }
    function dayOf(px, w) { return ((px - pad.l) / (w - pad.l - pad.r)) * HORIZON; }

    function update() {
      var c = Core.retentionCurve(days, { horizon: HORIZON, step: 0.1 });
      var n = days.length;
      out.innerHTML = '<strong>' + n + (n === 1 ? ' review' : ' reviews') + '.</strong> Recall on test day (day 30): <strong>' + pct(c.at(TEST)) +
        '</strong>. A month later (day 60): <strong>' + pct(c.at(60)) + '</strong>.';
      draw(c);
    }

    function draw(c) {
      if (!c2d) return;
      c = c || Core.retentionCurve(days, { horizon: HORIZON, step: 0.1 });
      var ctx = c2d.ctx, w = c2d.width, h = c2d.height, col = colors();
      var y = function (r) { return h - pad.b - r * (h - pad.t - pad.b); };
      ctx.clearRect(0, 0, w, h);
      ctx.font = '11px system-ui, sans-serif';

      ctx.strokeStyle = col.muted; ctx.globalAlpha = 0.3;
      ctx.beginPath();
      [0.25, 0.5, 0.75, 1].forEach(function (r) { ctx.moveTo(pad.l, y(r)); ctx.lineTo(w - pad.r, y(r)); });
      ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = col.muted; ctx.textAlign = 'right';
      [0, 0.5, 1].forEach(function (r) { ctx.fillText(Math.round(r * 100) + '%', pad.l - 5, y(r) + 4); });
      ctx.textAlign = 'center';
      for (var d = 0; d <= HORIZON; d += 10) {
        ctx.textAlign = d === 0 ? 'left' : d === HORIZON ? 'right' : 'center';
        ctx.fillText('day ' + d, d === 0 ? pad.l - 4 : d === HORIZON ? w - pad.r : xOf(d, w), h - 8);
      }
      ctx.textAlign = 'center';

      // Test day and "a month later".
      [[TEST, 'test'], [60, '']].forEach(function (m) {
        if (!m[1]) return;
        ctx.setLineDash([4, 4]); ctx.strokeStyle = ORANGE;
        ctx.beginPath(); ctx.moveTo(xOf(m[0], w), pad.t); ctx.lineTo(xOf(m[0], w), h - pad.b); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = ORANGE; ctx.fillText('TEST', xOf(m[0], w), pad.t + 10);
      });

      ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5;
      ctx.beginPath();
      c.points.forEach(function (p, i) {
        var px = xOf(p.day, w), py = y(p.recall);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke(); ctx.lineWidth = 1;

      c.reviews.forEach(function (r) {
        ctx.fillStyle = GREEN;
        ctx.beginPath(); ctx.arc(xOf(r.day, w), y(1), 4.5, 0, Math.PI * 2); ctx.fill();
      });
    }

    function setPressed(id) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.schedule === id)); });
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        days = Core.SCHEDULES[b.dataset.schedule].days.slice();
        setPressed(b.dataset.schedule);
        update();
      });
    });
    clear.addEventListener('click', function () { days = []; setPressed('none'); update(); });

    canvas.addEventListener('click', function (e) {
      if (!c2d) return;
      var rect = canvas.getBoundingClientRect();
      var w = c2d.width;
      var px = (e.clientX - rect.left) * (w / rect.width);
      var d = Math.round(dayOf(px, w) * 2) / 2;
      if (d <= 0 || d > HORIZON) return;
      var near = days.findIndex(function (x) { return Math.abs(x - d) <= 1; });
      if (near >= 0) days.splice(near, 1); else days.push(d);
      days.sort(function (a, b) { return a - b; });
      setPressed('');
      update();
    });

    c2d = makeCanvas(canvas, 230, function () { draw(); });
    update();
  }());

  /* ── 4. Practice session planner ─────────────────────────────── */
  (function planner() {
    var root = document.getElementById('pr-planner');
    if (!root) return;
    var skill = root.querySelector('#pr-plan-skill');
    var mins = root.querySelector('#pr-plan-min');
    var out = root.querySelector('#pr-plan-out');
    var base = root.getAttribute('data-lessons-base') || '../';

    Object.keys(Core.SKILLS).forEach(function (id) {
      var o = document.createElement('option');
      o.value = id; o.textContent = Core.SKILLS[id].label;
      skill.appendChild(o);
    });

    function render() {
      var s = Core.buildSession(skill.value, mins.value);
      out.textContent = '';
      var ol = document.createElement('ol');
      ol.className = 'pr-plan-blocks';
      s.blocks.forEach(function (b) {
        var li = document.createElement('li');
        var head = document.createElement('p');
        head.className = 'pr-plan-head';
        var strong = document.createElement('strong');
        strong.textContent = b.name;
        var time = document.createElement('span');
        time.className = 'pr-plan-time';
        time.textContent = b.minutes + ' min';
        var why = document.createElement('span');
        why.className = 'pr-plan-why';
        why.textContent = b.why;
        head.append(strong, ' ', time, ' ', why);
        var p = document.createElement('p');
        p.textContent = b.text;
        li.append(head, p);
        ol.appendChild(li);
      });
      out.appendChild(ol);
      var more = document.createElement('p');
      more.className = 'pr-plan-links';
      more.append('Practise it on the site: ');
      s.lessons.forEach(function (l, i) {
        var a = document.createElement('a');
        a.href = base + l[0];
        a.textContent = l[1];
        if (i) more.append(' · ');
        more.appendChild(a);
      });
      out.appendChild(more);
    }
    skill.addEventListener('change', render);
    mins.addEventListener('change', render);
    mins.addEventListener('input', render);
    render();
  }());
}(window));

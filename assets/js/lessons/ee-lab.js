/*
 * Shared helpers for the electronics-engineering lessons (ee-lab.css):
 *   EELab.fmt(value, unit)   engineering-prefix formatting: 0.0047 → "4.7 m"
 *   EELab.slider(input, fn)  binds a range input to its <output> and a callback
 *   EELab.scope(canvas)      a small oscilloscope that plots traces over time
 * plus the Quick Check quiz wiring (.ee-question / .ee-option / #ee-quiz-reset).
 */
(function (global) {
  'use strict';

  var PREFIXES = [
    [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']
  ];

  function fmt(value, unit, digits) {
    unit = unit || '';
    if (!isFinite(value)) return '∞ ' + unit;
    if (value === 0) return '0 ' + unit;
    var abs = Math.abs(value);
    var p = PREFIXES[PREFIXES.length - 1];
    for (var i = 0; i < PREFIXES.length; i++) {
      if (abs >= PREFIXES[i][0] * 0.9995) { p = PREFIXES[i]; break; }
    }
    var scaled = value / p[0];
    var d = digits != null ? digits : (Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2);
    var text = scaled.toFixed(d);
    if (text.indexOf('.') >= 0) text = text.replace(/0+$/, '').replace(/\.$/, '');
    return text + ' ' + p[1] + unit;
  }

  function slider(input, onChange, format) {
    var out = input.closest('label') && input.closest('label').querySelector('output');
    function read() {
      var v = Number(input.value);
      if (out) out.textContent = format ? format(v) : String(v);
      if (onChange) onChange(v);
    }
    input.addEventListener('input', read);
    read();
    return read;
  }

  // A plotting surface styled like a scope: 10 × 8 grid, traces scaled by the
  // caller in volts per division and seconds per division.
  function scope(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0;
    function size() {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      w = Math.max(200, rect.width); h = Math.max(120, rect.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    function redraw() { size(); if (api.last) api.draw(api.last); }
    if (global.ResizeObserver) new ResizeObserver(redraw).observe(canvas);
    document.addEventListener('creation-app-resize', redraw);

    var api = {
      last: null,
      timeFromClientX: function (clientX) {
        if (!api.last || !api.last.tDiv) return 0;
        var rect = canvas.getBoundingClientRect();
        var frac = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
        return Math.max(0, Math.min(1, frac)) * 10 * api.last.tDiv;
      },
      // traces: [{ color, points: [[t, v], …], vDiv?, dot?, dashed?, lineWidth?, alpha? }],
      // bands: [{ y1, y2, vDiv?, color, label? }],
      // hLines: [{ v, vDiv?, color, dashed?, label? }],
      // markers: [{ t, label }], cursor: { t, color?, label?, dots?: [{ v, vDiv?, color }] }
      draw: function (frame) {
        api.last = frame;
        if (!w || !h) size();
        if (!w || !h) return;
        ctx.clearRect(0, 0, w, h);
        var gx = w / 10, gy = h / 8;
        var zeroDiv = frame.zeroDiv != null ? frame.zeroDiv : 1;
        var zeroY = h - zeroDiv * gy;

        (frame.bands || []).forEach(function (b) {
          var vDiv = b.vDiv || frame.vDiv;
          var topY = zeroY - (b.y2 / vDiv) * gy;
          var botY = zeroY - (b.y1 / vDiv) * gy;
          ctx.fillStyle = b.color;
          ctx.fillRect(0, Math.min(topY, botY), w, Math.abs(botY - topY));
          if (b.label) {
            ctx.fillStyle = 'rgba(255,255,255,0.68)';
            ctx.font = '700 10px Inter, system-ui, sans-serif';
            ctx.fillText(b.label, 8, Math.min(topY, botY) + 12);
          }
        });

        ctx.strokeStyle = 'rgba(120,220,170,0.16)';
        ctx.lineWidth = 1;
        for (var i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(i * gx, 0); ctx.lineTo(i * gx, h); ctx.stroke(); }
        for (var j = 0; j <= 8; j++) { ctx.beginPath(); ctx.moveTo(0, j * gy); ctx.lineTo(w, j * gy); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(160,240,200,0.35)';
        ctx.beginPath(); ctx.moveTo(0, zeroY); ctx.lineTo(w, zeroY); ctx.stroke();

        if (frame.showVolts && frame.vDiv) {
          ctx.fillStyle = 'rgba(207,233,220,0.65)';
          ctx.font = '700 10px Inter, system-ui, sans-serif';
          for (var d = -2; d <= 7; d++) {
            var vy = zeroY - d * gy;
            if (vy < 12 || vy > h - 4) continue;
            var volts = d * frame.vDiv;
            ctx.fillText((Math.abs(volts) < 1e-6 ? 0 : Number(volts.toFixed(2))) + ' V', 5, vy - 3);
          }
        }

        (frame.hLines || []).forEach(function (hl) {
          var vDiv = hl.vDiv || frame.vDiv;
          var hy = zeroY - (hl.v / vDiv) * gy;
          if (hy < 0 || hy > h) return;
          ctx.save();
          if (hl.dashed !== false) ctx.setLineDash([6, 4]);
          ctx.strokeStyle = hl.color || 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(w, hy); ctx.stroke();
          ctx.restore();
          if (hl.label) {
            ctx.fillStyle = hl.color || 'rgba(255,255,255,0.85)';
            ctx.font = '700 10px Inter, system-ui, sans-serif';
            var lw = ctx.measureText(hl.label).width;
            ctx.fillText(hl.label, w - lw - 6, hy > 14 ? hy - 4 : hy + 12);
          }
        });

        (frame.markers || []).forEach(function (m) {
          var x = (m.t / frame.tDiv) * gx;
          if (x < 0 || x > w) return;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.font = '700 11px Inter, system-ui, sans-serif';
          ctx.fillText(m.label, Math.min(x + 4, w - 46), 14);
        });
        (frame.traces || []).forEach(function (tr) {
          var pts = tr.points;
          if (!pts || !pts.length) return;
          var vDiv = tr.vDiv || frame.vDiv;
          ctx.save();
          if (tr.alpha != null) ctx.globalAlpha = tr.alpha;
          if (tr.dashed) ctx.setLineDash(Array.isArray(tr.dashed) ? tr.dashed : [5, 4]);
          ctx.strokeStyle = tr.color;
          ctx.lineWidth = tr.lineWidth || 2.5;
          ctx.beginPath();
          pts.forEach(function (p, k) {
            var x = (p[0] / frame.tDiv) * gx;
            var y = zeroY - (p[1] / vDiv) * gy;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.restore();
          if (tr.dot) {
            var last = pts[pts.length - 1];
            ctx.fillStyle = tr.color;
            ctx.beginPath();
            ctx.arc((last[0] / frame.tDiv) * gx, zeroY - (last[1] / vDiv) * gy, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        if (frame.threshold != null) {
          var ty = zeroY - (frame.threshold / frame.vDiv) * gy;
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = 'rgba(248,113,113,0.8)';
          ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(w, ty); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (frame.cursor && frame.cursor.t != null) {
          var cx = (frame.cursor.t / frame.tDiv) * gx;
          if (cx >= 0 && cx <= w) {
            ctx.save();
            ctx.strokeStyle = frame.cursor.color || 'rgba(255,255,255,0.72)';
            ctx.lineWidth = 1.25;
            ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
            ctx.setLineDash([]);
            (frame.cursor.dots || []).forEach(function (d) {
              var vDiv = d.vDiv || frame.vDiv;
              var cy = zeroY - (d.v / vDiv) * gy;
              ctx.fillStyle = d.color || '#ffffff';
              ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#0d1b16'; ctx.lineWidth = 1.5; ctx.stroke();
            });
            if (frame.cursor.label) {
              ctx.font = '700 11px Inter, system-ui, sans-serif';
              var tw = ctx.measureText(frame.cursor.label).width;
              var bx = Math.min(Math.max(4, cx + 6), w - tw - 14);
              var by = 22;
              ctx.fillStyle = 'rgba(13,27,22,0.88)';
              ctx.strokeStyle = 'rgba(255,255,255,0.28)';
              ctx.lineWidth = 1;
              ctx.fillRect(bx, by, tw + 10, 20);
              ctx.strokeRect(bx, by, tw + 10, 20);
              ctx.fillStyle = '#f8fafc';
              ctx.fillText(frame.cursor.label, bx + 5, by + 14);
            }
            ctx.restore();
          }
        }
      }
    };
    return api;
  }

  function quiz() {
    var questions = Array.prototype.slice.call(document.querySelectorAll('.ee-question'));
    var scoreEl = document.getElementById('ee-quiz-score');
    function updateScore() {
      if (!scoreEl) return;
      var rightCount = questions.filter(function (q) { return q.dataset.correct === '1'; }).length;
      scoreEl.textContent = rightCount + ' of ' + questions.length;
    }
    questions.forEach(function (q) {
      var feedback = q.querySelector('.ee-q-feedback');
      q.querySelectorAll('.ee-option').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var right = btn.dataset.choice === q.dataset.answer;
          q.dataset.correct = right ? '1' : '0';
          q.querySelectorAll('.ee-option').forEach(function (b) { b.classList.remove('is-right', 'is-wrong'); });
          btn.classList.add(right ? 'is-right' : 'is-wrong');
          feedback.className = 'ee-q-feedback ' + (right ? 'is-right' : 'is-wrong');
          feedback.textContent = (right ? 'Correct. ' : 'Not quite. ') + q.dataset.explanation;
          updateScore();
        });
      });
    });
    var reset = document.getElementById('ee-quiz-reset');
    if (reset) reset.addEventListener('click', function () {
      questions.forEach(function (q) { delete q.dataset.correct; });
      document.querySelectorAll('.ee-option').forEach(function (b) { b.classList.remove('is-right', 'is-wrong'); });
      document.querySelectorAll('.ee-q-feedback').forEach(function (f) { f.textContent = ''; f.className = 'ee-q-feedback'; });
      updateScore();
    });
    updateScore();
  }

  // Tab groups: <div class="ee-tabs" role="tablist" data-tabs="name"> with
  // buttons carrying data-value; calls onSelect(value).
  function tabs(list, onSelect) {
    var buttons = Array.prototype.slice.call(list.querySelectorAll('button'));
    function select(btn, focus) {
      buttons.forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
      if (focus) btn.focus();
      onSelect(btn.dataset.value);
    }
    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () { select(b); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(buttons[(i + d + buttons.length) % buttons.length], true);
      });
    });
    var start = buttons.filter(function (b) { return b.getAttribute('aria-selected') === 'true'; })[0] || buttons[0];
    select(start);
  }

  global.EELab = { fmt: fmt, slider: slider, scope: scope, tabs: tabs };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', quiz);
  else quiz();
})(window);

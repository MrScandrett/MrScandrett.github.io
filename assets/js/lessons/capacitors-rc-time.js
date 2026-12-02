/* Capacitors & RC Time: 3-mode RC oscilloscope bench, plate explorer,
   capacitor code decoder, button debounce lab, and Arduino plotter switcher. */
(function () {
  'use strict';

  var fmt = EELab.fmt;
  var NS = 'http://www.w3.org/2000/svg';
  var E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  var BAND_COLORS = ['#241d1a', '#653616', '#ac252c', '#d56810', '#ffdb4f', '#327f47', '#2548a4', '#7950ac', '#737985', '#fff7e6'];
  var CAPS = [100e-9, 1e-6, 10e-6, 47e-6, 100e-6, 470e-6, 1000e-6, 4700e-6];

  function e12(idx) {
    if (idx >= 48) return 1e6;
    return Math.round(E12[idx % 12] * Math.pow(10, 2 + Math.floor(idx / 12)));
  }

  function freqAt(idx) {
    return Number((0.1 * Math.pow(10, idx / 15)).toPrecision(2));
  }

  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) {
      if (attrs.class && (k === 'fill' || k === 'stroke' || k === 'stroke-width')) {
        n.style.setProperty(k, typeof attrs[k] === 'number' ? attrs[k] + 'px' : attrs[k]);
      } else {
        n.setAttribute(k, attrs[k]);
      }
    }
    if (text != null) n.textContent = text;
    return n;
  }

  // 1-2-5 sequence step at or above x.
  function nice(x) {
    var safe = Math.max(1e-9, x);
    var p = Math.pow(10, Math.floor(Math.log10(safe)));
    var m = safe / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }

  function fmtTime(t) { return fmt(t, 's'); }
  function fmtNum(x) { return x >= 100 ? Math.round(x).toLocaleString() : x >= 10 ? x.toFixed(0) : x.toFixed(1); }

  function interpolate(pts, t) {
    if (!pts || !pts.length) return null;
    if (t <= pts[0][0]) return pts[0][1];
    if (t >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    var lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (pts[mid][0] <= t) lo = mid; else hi = mid;
    }
    var dt = pts[hi][0] - pts[lo][0];
    if (dt <= 0) return pts[lo][1];
    var frac = (t - pts[lo][0]) / dt;
    return pts[lo][1] + frac * (pts[hi][1] - pts[lo][1]);
  }

  // ── Sim 1: 3-mode RC Oscilloscope Bench ─────────────────────────────────
  (function () {
    var svg = document.getElementById('rc-svg');
    var canvas = document.getElementById('rc-scope');
    if (!svg || !canvas) return;

    function nextFrame(cb) { return window.SimKit ? SimKit.frame(canvas, cb) : requestAnimationFrame(cb); }

    var VS = 5;
    var VF = 1.8;
    var SWEEP = 4; // wall-clock seconds across 10 scope divisions
    var scope = EELab.scope(canvas);
    var s = {
      bench: 'step',   // 'step' | 'pwm' | 'led'
      mode: 'charge',  // 'charge' | 'discharge'
      r: e12(24),      // 10 kΩ
      c: CAPS[4],      // 100 µF -> τ = 1.0 s
      freq: freqAt(20),
      duty: 50,
      t: 0,
      v0: 0,
      v: 0,
      pts: [],
      cur: [],
      pwmIn: [],
      pwmPhase: 0,
      pwmStats: { vAvg: 2.5, vpp: 0, vLow: 0, vHigh: 5 },
      tDiv: 1,
      running: true,
      paused: false,
      ref: null,
      hoverT: null
    };
    var done = {};
    var parts = {};

    function setActivePreset(name) {
      document.querySelectorAll('#rc-lab [data-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.preset === name ? 'true' : 'false');
      });
    }

    function currentAt(v) {
      if (s.bench === 'led' && s.mode === 'discharge') {
        return v > VF ? -(v - VF) / s.r : 0;
      }
      return s.mode === 'charge' ? (VS - v) / s.r : -v / s.r;
    }

    function current() {
      if (s.bench === 'pwm') {
        var vin = interpolate(s.pwmIn, s.pwmPhase) || 0;
        var vc = interpolate(s.pts, s.pwmPhase) || 0;
        return (vin - vc) / s.r;
      }
      return currentAt(s.v);
    }

    function drawResistorBody(parent, x, y, w, value) {
      parent.appendChild(el('rect', {
        x: x, y: y - 12, width: w, height: 24, rx: 4,
        fill: '#e4be8c', stroke: '#806044', 'stroke-width': 2
      }));
      var mult = Math.floor(Math.log10(value)) - 1;
      var digits = Math.round(value / Math.pow(10, mult));
      var codes = [Math.floor(digits / 10), digits % 10, mult];
      codes.forEach(function (code, i) {
        parent.appendChild(el('rect', {
          x: x + 12 + i * 13, y: y - 11, width: 6, height: 22, rx: 1,
          fill: BAND_COLORS[Math.max(0, Math.min(9, code))]
        }));
      });
      parent.appendChild(el('rect', {
        x: x + w - 16, y: y - 11, width: 5, height: 22, rx: 1,
        fill: '#a47b2e'
      }));
    }

    function drawFlowPath(parent, d, amps, reverse) {
      if (Math.abs(amps) < 1e-8 || s.paused) return;
      var line = el('path', { class: 'ee-flowline', d: d });
      var dur = Math.max(0.28, Math.min(3.5, 0.0005 / Math.abs(amps)));
      line.style.animationDuration = dur.toFixed(2) + 's';
      if (reverse) line.style.animationDirection = 'reverse';
      parent.appendChild(line);
    }

    function drawCircuit() {
      svg.textContent = '';
      var tau = s.r * s.c;
      var I = current();
      var vcDisplay = s.bench === 'pwm' ? (interpolate(s.pts, s.pwmPhase) || s.pwmStats.vAvg) : s.v;

      svg.appendChild(el('title', { id: 'rc-svg-title' },
        s.bench === 'pwm' ? 'RC low-pass filter smoothing a square wave' :
        s.bench === 'led' ? 'RC circuit charging from 5 V and fading an LED' :
        'RC charge and discharge circuit'));
      svg.appendChild(el('desc', { id: 'rc-svg-desc' },
        'Resistor ' + fmt(s.r, 'Ω') + ', capacitor ' + fmt(s.c, 'F') + ', time constant ' + fmtTime(tau) +
        '. Capacitor voltage is ' + fmt(vcDisplay, 'V') + '.'));

      var capIsElectrolytic = s.c >= 1e-6;
      var rX = 300, rY = 78;

      if (s.bench === 'pwm') {
        // Left square-wave generator
        svg.appendChild(el('path', { class: 'ee-wire div-supply', d: 'M84 78 H300' }));
        svg.appendChild(el('path', { class: 'ee-wire div-signal', d: 'M384 78 H472' }));
        svg.appendChild(el('path', { class: 'ee-wire', d: 'M84 102 V146 H472 V132 M472 78 V32' }));
        svg.appendChild(el('circle', { class: 'ee-part', cx: 84, cy: 78, r: 24 }));
        svg.appendChild(el('path', { class: 'ee-part-line', d: 'M70 84 H76 V72 H84 V84 H92 V72 H98' }));
        svg.appendChild(el('text', { class: 'ee-label', x: 84, y: 44, 'text-anchor': 'middle' }, '5 V PWM'));
        svg.appendChild(el('text', { class: 'ee-value', x: 84, y: 122, 'text-anchor': 'middle' }, fmt(s.freq, 'Hz') + ' · ' + s.duty + '%'));
        svg.appendChild(el('circle', { class: 'ee-node', cx: 472, cy: 78, r: 5 }));
        svg.appendChild(el('path', { class: 'ee-wire div-signal', d: 'M472 78 H544' }));
        svg.appendChild(el('circle', { cx: 544, cy: 78, r: 5, class: 'div-tap' }));
        svg.appendChild(el('text', { class: 'ee-value', x: 554, y: 74 }, 'V_out'));
        svg.appendChild(el('text', { class: 'ee-label', x: 554, y: 92 }, fmt(s.pwmStats.vAvg, 'V') + ' avg'));
        drawFlowPath(svg, 'M112 78 H472', I, I < 0);
      } else {
        // 5 V source + SPDT switch + optional LED in discharge branch
        svg.appendChild(el('path', { class: 'ee-wire div-supply', d: 'M68 68 V28 H180' }));
        svg.appendChild(el('path', { class: 'ee-wire', d: 'M68 88 V146 H472 V132' }));
        svg.appendChild(el('path', { class: 'ee-wire', d: 'M180 120 V146' }));
        svg.appendChild(el('path', { class: 'ee-wire div-signal', d: 'M248 78 H300 M384 78 H472 V32' }));
        svg.appendChild(el('path', { class: 'ee-part-line', d: 'M46 68 H90 M56 88 H80' }));
        svg.appendChild(el('text', { class: 'ee-value', x: 38, y: 82, 'text-anchor': 'end' }, '5 V'));

        // Switch nodes + clickable hit target
        var swGroup = el('g', { class: 'rc-switch-hit', tabindex: '0', role: 'button', 'aria-label': 'Toggle charge or discharge switch' });
        swGroup.appendChild(el('circle', { cx: 214, cy: 78, r: 44, fill: 'transparent', stroke: 'transparent', 'stroke-width': 2, class: 'rc-switch-ring' }));
        swGroup.appendChild(el('circle', { class: 'ee-node', cx: 180, cy: 28, r: 5 }));
        swGroup.appendChild(el('circle', { class: 'ee-node', cx: 180, cy: 120, r: 5 }));
        swGroup.appendChild(el('circle', { class: 'ee-node', cx: 248, cy: 78, r: 5 }));
        swGroup.appendChild(el('path', {
          class: 'ee-part-line',
          d: 'M248 78 L' + (s.mode === 'charge' ? '185 32' : '185 116'),
          stroke: 'var(--ee-ink)', 'stroke-width': 3.5
        }));
        swGroup.addEventListener('click', toggleSwitchMode);
        swGroup.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleSwitchMode(); }
        });
        svg.appendChild(swGroup);
        svg.appendChild(el('text', { class: 'ee-label', x: 170, y: 22, 'text-anchor': 'end' }, 'charge'));
        svg.appendChild(el('text', { class: 'ee-label', x: 170, y: 125, 'text-anchor': 'end' }, 'discharge'));

        if (s.bench === 'led') {
          var glow = s.mode === 'discharge' && s.v > VF ? Math.min(1, (s.v - VF) / (VS - VF)) : 0;
          // LED in the discharge leg at x = 180, y = 132 (pointing down to GND)
          svg.appendChild(el('path', {
            class: 'ee-part',
            d: 'M169 124 H191 L180 142 Z',
            fill: glow > 0.02 ? 'rgba(239,68,68,' + (0.25 + glow * 0.75).toFixed(2) + ')' : 'var(--ee-sheet)'
          }));
          svg.appendChild(el('path', { class: 'ee-part-line', d: 'M169 142 H191' }));
          svg.appendChild(el('path', {
            class: 'ee-part-line',
            d: 'M194 128 l10 -8 m-5 0 h5 v5 m-3 4 l10 -8 m-5 0 h5 v5',
            stroke: glow > 0.05 ? 'var(--ee-red)' : 'var(--ee-muted)',
            opacity: glow > 0.05 ? (0.4 + glow * 0.6).toFixed(2) : 0.35
          }));
          svg.appendChild(el('text', { class: 'ee-label', x: 158, y: 140, 'text-anchor': 'end' }, 'LED'));
        }

        if (s.mode === 'charge') {
          drawFlowPath(svg, 'M68 68 V28 H180 L248 78 H472', I, false);
        } else {
          drawFlowPath(svg, 'M472 78 H248 L180 120 V146 H472', I, false);
        }
      }

      drawResistorBody(svg, rX, rY, 84, s.r);
      svg.appendChild(el('text', { class: 'ee-label', x: rX + 42, y: 54, 'text-anchor': 'middle' }, 'R ' + fmt(s.r, 'Ω')));
      svg.appendChild(el('text', { class: 'ee-value', x: rX + 42, y: 112, 'text-anchor': 'middle' },
        fmt(Math.abs(I), 'A') + (I < -1e-12 ? ' ←' : I > 1e-12 ? ' →' : '')));

      // Capacitor tank + polarity badge
      var capX = 442, capY = 32, capW = 60, capH = 100;
      svg.appendChild(el('rect', {
        x: capX, y: capY, width: capW, height: capH, rx: capIsElectrolytic ? 7 : 18,
        fill: 'var(--ee-sheet)', stroke: 'var(--ee-ink)', 'stroke-width': 2.5
      }));
      var fillFrac = Math.max(0, Math.min(1, vcDisplay / VS));
      var fillH = fillFrac * (capH - 6);
      svg.appendChild(el('rect', {
        x: capX + 3, y: capY + capH - 3 - fillH, width: capW - 6, height: fillH,
        rx: capIsElectrolytic ? 4 : 14, fill: '#fbbf24', opacity: 0.85
      }));
      if (capIsElectrolytic) {
        svg.appendChild(el('rect', { x: capX + capW - 11, y: capY + 2, width: 9, height: capH - 4, rx: 2, fill: 'rgba(148,163,184,0.4)' }));
        svg.appendChild(el('text', { class: 'ee-label', x: capX + capW - 6.5, y: capY + capH - 8, 'text-anchor': 'middle' }, '−'));
      }
      // Plate charges near top & bottom
      var chargeCount = Math.round(fillFrac * 4);
      for (var q = 0; q < chargeCount; q++) {
        var qx = capX + 12 + q * 11;
        svg.appendChild(el('text', { x: qx, y: capY + 14, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 900, fill: 'var(--ee-red)' }, '+'));
      }
      svg.appendChild(el('text', { class: 'ee-label', x: capX + capW + 12, y: 66 }, 'C ' + fmt(s.c, 'F')));
      svg.appendChild(el('text', { class: 'ee-value', x: capX + capW + 12, y: 88 }, fmt(vcDisplay, 'V')));
      svg.appendChild(el('text', { class: 'ee-label', x: capX + capW + 12, y: 108 }, capIsElectrolytic ? 'electrolytic (+ / −)' : 'ceramic (either way)'));
    }

    function solvePwm() {
      var tau = s.r * s.c;
      var T = 1 / s.freq;
      var duty = s.duty / 100;
      var tOn = duty * T;
      var tOff = (1 - duty) * T;
      var a = Math.exp(-tOn / tau);
      var b = Math.exp(-tOff / tau);
      var denom = 1 - a * b;
      var vLow = denom > 1e-12 ? VS * (1 - a) * b / denom : VS * duty;
      var vHigh = denom > 1e-12 ? VS * (1 - a) + a * vLow : VS * duty;

      var cycles = 4;
      var totalT = cycles * T;
      s.tDiv = totalT / 10;
      var pts = [];
      var vinPts = [];
      var sum = 0;
      var minV = Infinity, maxV = -Infinity;
      var samplesPerCycle = 60;
      var nSamples = cycles * samplesPerCycle;
      for (var i = 0; i <= nSamples; i++) {
        var t = (i / nSamples) * totalT;
        var cycT = t % T;
        var inHigh = cycT < tOn || Math.abs(cycT - T) < 1e-12;
        var v;
        if (cycT <= tOn) {
          v = VS - (VS - vLow) * Math.exp(-cycT / tau);
        } else {
          v = vHigh * Math.exp(-(cycT - tOn) / tau);
        }
        var xIn = inHigh ? VS : 0;
        if (i > 0 && Math.floor(((i - 1) / nSamples) * cycles) !== Math.floor((i / nSamples) * cycles)) {
          vinPts.push([t, 0]);
          vinPts.push([t, VS]);
        } else if (i > 0) {
          var prevCyc = ((i - 1) / nSamples * totalT) % T;
          if (prevCyc <= tOn && cycT > tOn) {
            var tEdge = t - (cycT - tOn);
            vinPts.push([tEdge, VS]);
            vinPts.push([tEdge, 0]);
          }
        }
        vinPts.push([t, xIn]);
        pts.push([t, v]);
        if (i < nSamples) sum += v;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
      s.pts = pts;
      s.pwmIn = vinPts;
      s.cur = [];
      s.pwmStats = {
        vAvg: VS * duty,
        vpp: Math.max(0, maxV - minV),
        vLow: minV,
        vHigh: maxV
      };
      s.pwmPhase = s.pwmPhase % totalT;
    }

    function restart(preserveV) {
      var tau = s.r * s.c;
      if (s.bench === 'pwm') {
        solvePwm();
        s.running = true;
        return;
      }
      s.tDiv = nice(6 * tau / 10);
      if (!preserveV) s.v = s.mode === 'charge' ? 0 : VS;
      s.v0 = s.v;
      s.t = 0;
      s.pts = [[0, s.v]];
      s.cur = [[0, currentAt(s.v) * s.r]];
      s.running = true;
    }

    function toggleSwitchMode() {
      var next = s.mode === 'charge' ? 'discharge' : 'charge';
      setSwitchMode(next);
    }

    function setSwitchMode(next) {
      if (s.mode === next && !s.running) {
        // Re-clicking an already finished mode replays cleanly from empty/full.
        restart(false);
      } else {
        s.mode = next;
        document.querySelectorAll('[data-rc]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.rc === next ? 'true' : 'false');
        });
        restart(true);
      }
      updateUI();
      drawScope();
    }

    function updateLegend() {
      var leg = document.getElementById('rc-legend');
      if (!leg) return;
      var html = '';
      if (s.bench === 'pwm') {
        html = '<span><i style="background:#38bdf8"></i>V<sub>in</sub> (PWM) · 2 V/div</span>' +
               '<span><i style="background:#fbbf24"></i>V<sub>C</sub> (filtered) · 1 V/div</span>';
      } else {
        html = '<span><i style="background:#fbbf24"></i>V<sub>C</sub> · 1 V/div</span>' +
               '<span><i style="background:#38bdf8"></i>V<sub>R</sub> (current) · 2 V/div</span>';
      }
      if (s.ref) html += '<span><i style="background:#e2e8f0"></i>Ref (' + s.ref.label + ')</span>';
      html += '<span id="rc-tdiv">' + fmtTime(s.tDiv) + '/div</span>';
      leg.innerHTML = html;
    }

    function updateBudget(vc) {
      var budget = document.getElementById('rc-budget');
      if (budget) {
        budget.textContent = '';
        var vrAbs = s.bench === 'pwm' ? Math.abs((interpolate(s.pwmIn, s.pwmPhase) || 0) - vc)
          : s.bench === 'led' && s.mode === 'discharge' ? Math.max(0, vc - VF)
          : (s.mode === 'charge' ? Math.max(0, VS - vc) : vc);
        var total = Math.max(0.001, vrAbs + vc);
        var title = document.createElement('dt');
        title.textContent = s.bench === 'led' && s.mode === 'discharge'
          ? 'Capacitor voltage drives the LED · ' + fmt(vc, 'V')
          : 'Supply / loop balance · ' + fmt(total, 'V');
        var dd = document.createElement('dd');
        var bar = document.createElement('div');
        bar.className = 'div-split';
        bar.setAttribute('aria-hidden', 'true');
        var key = document.createElement('div');
        key.className = 'div-split-key';
        [
          { cls: 'rc-split-vc', label: 'Capacitor V_C', amount: vc },
          { cls: 'rc-split-vr', label: 'Resistor |V_R|', amount: vrAbs }
        ].forEach(function (entry) {
          var seg = document.createElement('span');
          seg.className = entry.cls;
          seg.style.width = (100 * entry.amount / total) + '%';
          bar.appendChild(seg);
          var lbl = document.createElement('span');
          lbl.className = entry.cls;
          lbl.textContent = entry.label + ' ' + fmt(entry.amount, 'V');
          key.appendChild(lbl);
        });
        dd.append(bar, key);
        budget.append(title, dd);
      }
      var qEl = document.getElementById('rc-q');
      var eEl = document.getElementById('rc-e');
      if (qEl) qEl.textContent = fmt(s.c * vc, 'C');
      if (eEl) eEl.textContent = fmt(0.5 * s.c * vc * vc, 'J');
    }

    function updateMilestones(tau) {
      var host = document.getElementById('rc-milestones');
      if (!host) return;
      var taus = s.bench === 'pwm' ? (1 / s.freq) / tau : s.t / tau;
      host.querySelectorAll('.rc-milestone').forEach(function (box) {
        var k = Number(box.dataset.tau);
        var pct = s.bench === 'pwm' ? Math.round((1 - Math.exp(-k)) * 100)
          : s.mode === 'charge' ? [63, 86, 95, 98, 99.3][k - 1]
          : [37, 14, 5, 2, 0.7][k - 1];
        box.querySelector('span').textContent = pct + '%';
        box.classList.toggle('is-reached', s.bench !== 'pwm' && taus >= k - 0.02);
      });
    }

    function updateUI() {
      var tau = s.r * s.c;
      var I = current();
      var vcNow = s.bench === 'pwm' ? s.pwmStats.vAvg : s.v;

      drawCircuit();
      updateLegend();
      updateBudget(s.bench === 'pwm' ? (interpolate(s.pts, s.pwmPhase) || vcNow) : vcNow);
      updateMilestones(tau);

      document.getElementById('rc-tau').textContent = fmtTime(tau);
      var m2Lbl = document.getElementById('rc-metric2-label');
      var m3Lbl = document.getElementById('rc-metric3-label');
      var m4Lbl = document.getElementById('rc-metric4-label');
      var m2Val = document.getElementById('rc-full');
      var m3Val = document.getElementById('rc-vc');
      var m4Val = document.getElementById('rc-i');

      if (s.bench === 'pwm') {
        m2Lbl.textContent = 'Cutoff f_c';
        m2Val.textContent = fmt(1 / (2 * Math.PI * tau), 'Hz');
        m3Lbl.textContent = 'Avg V_C';
        m3Val.textContent = fmt(s.pwmStats.vAvg, 'V');
        m4Lbl.textContent = 'Ripple V_pp';
        m4Val.textContent = fmt(s.pwmStats.vpp, 'V');
      } else if (s.bench === 'led') {
        var glow = s.mode === 'discharge' ? Math.max(0, Math.min(100, Math.round((s.v - VF) / (VS - VF) * 100))) : 0;
        m2Lbl.textContent = 'LED glow';
        m2Val.textContent = s.mode === 'discharge' ? glow + '%' : 'off (charging)';
        m3Lbl.textContent = 'V_C now';
        m3Val.textContent = fmt(s.v, 'V');
        m4Lbl.textContent = 'Current now';
        m4Val.textContent = fmt(Math.abs(I), 'A');
      } else {
        m2Lbl.textContent = 'Full (5τ)';
        m2Val.textContent = fmtTime(5 * tau);
        m3Lbl.textContent = 'V_C now';
        m3Val.textContent = fmt(s.v, 'V');
        m4Lbl.textContent = 'Current now';
        m4Val.textContent = fmt(Math.abs(I), 'A');
      }

      var coach = document.getElementById('rc-coach');
      var screen = 10 * s.tDiv;
      var ratio = screen / SWEEP;
      var speed = ratio > 1.05 ? 'sped up ' + fmtNum(ratio) + '×' : ratio < 0.95 ? 'slowed down ' + fmtNum(1 / ratio) + '×' : 'shown in real time';

      if (s.bench === 'pwm') {
        var T = 1 / s.freq;
        var smoothRatio = tau / T;
        if (s.pwmStats.vpp < 0.25) {
          coach.dataset.tone = 'ok';
          coach.innerHTML = '<strong>Smooth analog DC</strong>τ (' + fmtTime(tau) + ') is ' + smoothRatio.toFixed(1) + '× longer than the pulse period (' + fmtTime(T) + '). The capacitor averages the ' + s.duty + '% PWM signal into ' + fmt(s.pwmStats.vAvg, 'V') + ' with only ' + fmt(s.pwmStats.vpp, 'V') + ' ripple.';
        } else if (smoothRatio > 0.4) {
          coach.dataset.tone = 'warn';
          coach.innerHTML = '<strong>Shark-fin ripple</strong>The capacitor partially smooths the square wave, leaving ' + fmt(s.pwmStats.vpp, 'V') + ' peak-to-peak ripple around ' + fmt(s.pwmStats.vAvg, 'V') + '. Raise R, C, or frequency to flatten it.';
        } else {
          coach.dataset.tone = 'bad';
          coach.innerHTML = '<strong>Sharp pulses</strong>τ is much shorter than the wave period, so the capacitor finishes charging and discharging every cycle (' + fmt(s.pwmStats.vpp, 'V') + ' ripple).';
        }
      } else if (s.bench === 'led') {
        coach.dataset.tone = s.mode === 'discharge' && s.v <= VF + 0.05 ? 'warn' : 'ok';
        coach.innerHTML = s.mode === 'charge'
          ? '<strong>Charging the reservoir</strong>The 5 V supply fills the capacitor through ' + fmt(s.r, 'Ω') + '. Flip to Discharge to power the red LED from the stored charge.'
          : (s.v > VF + 0.05
            ? '<strong>Fading LED</strong>The capacitor powers the LED down toward its 1.8 V forward threshold (' + fmt(s.v, 'V') + ' remaining). Because current is proportional to (V_C − 1.8 V), the glow fades smoothly.'
            : '<strong>LED dark at 1.8 V</strong>Voltage dropped to the LED’s 1.8 V threshold, so current stopped—even though some charge still sits on the capacitor!');
      } else {
        var frac = s.mode === 'charge'
          ? ((VS - s.v0) > 0.01 ? (s.v - s.v0) / (VS - s.v0) : 1)
          : (s.v0 > 0.01 ? s.v / s.v0 : 0);
        var taus = s.t / tau;
        coach.dataset.tone = 'ok';
        coach.innerHTML = '<strong>' + (s.mode === 'charge' ? 'Charging' : 'Discharging') + ': ' + taus.toFixed(1) + 'τ so far</strong>' +
          (s.mode === 'charge' ? Math.round(frac * 100) + '% of the way from where it started to 5 V. ' : Math.round(frac * 100) + '% of the starting voltage left. ') +
          'The playback is ' + speed + ' so the curve fits the screen.';
      }
      checkMissions();
    }

    function markers() {
      if (s.bench === 'pwm') return [];
      var tau = s.r * s.c;
      var m = [];
      for (var k = 1; k <= 5; k++) {
        m.push({ t: k * tau, label: k + 'τ' + (k === 1 ? (s.mode === 'charge' ? ' 63%' : ' 37%') : '') });
      }
      return m;
    }

    function drawScope() {
      var traces = [];
      var hLines = [];
      var tau = s.r * s.c;

      if (s.ref) {
        traces.push({ color: 'rgba(226,232,240,0.55)', points: s.ref.pts, dashed: [6, 4], lineWidth: 2 });
      }
      if (s.bench === 'pwm') {
        traces.push({ color: '#38bdf8', points: s.pwmIn, vDiv: 2, lineWidth: 1.6, alpha: 0.72 });
        traces.push({ color: '#fbbf24', points: s.pts, lineWidth: 2.8 });
        hLines.push({ v: s.pwmStats.vAvg, color: 'rgba(251,191,36,0.55)', label: 'avg ' + s.pwmStats.vAvg.toFixed(2) + ' V' });
        var dotV = interpolate(s.pts, s.pwmPhase);
        if (dotV != null) {
          traces.push({ color: '#fbbf24', points: [[s.pwmPhase, dotV]], dot: true, lineWidth: 0.1 });
        }
      } else {
        traces.push({ color: '#38bdf8', points: s.cur, vDiv: 2 });
        traces.push({ color: '#fbbf24', points: s.pts, dot: true });
        if (s.bench === 'led') {
          hLines.push({ v: VF, color: 'rgba(248,113,113,0.75)', label: 'LED V_f 1.8 V' });
        } else if (s.mode === 'charge') {
          hLines.push({ v: VS * 0.6321, color: 'rgba(251,191,36,0.42)', label: '63% · 3.16 V' });
        } else {
          hLines.push({ v: VS * 0.3679, color: 'rgba(251,191,36,0.42)', label: '37% · 1.84 V' });
        }
      }

      var cursor = null;
      var probeEl = document.getElementById('rc-probe-readout');
      if (s.hoverT != null) {
        var vcAt = interpolate(s.pts, s.hoverT);
        if (vcAt != null) {
          var dots = [{ v: vcAt, color: '#fbbf24' }];
          var label;
          if (s.bench === 'pwm') {
            var vinAt = interpolate(s.pwmIn, s.hoverT) || 0;
            dots.push({ v: vinAt, vDiv: 2, color: '#38bdf8' });
            label = 't=' + fmtTime(s.hoverT) + ' · V_C=' + vcAt.toFixed(2) + ' V';
            if (probeEl) probeEl.textContent = 't = ' + fmtTime(s.hoverT) + ' · V_C = ' + vcAt.toFixed(2) + ' V · V_in = ' + vinAt.toFixed(1) + ' V';
          } else {
            var vrAt = interpolate(s.cur, s.hoverT);
            if (vrAt != null) dots.push({ v: vrAt, vDiv: 2, color: '#38bdf8' });
            var iAt = (vrAt != null ? vrAt : currentAt(vcAt) * s.r) / s.r;
            label = fmtTime(s.hoverT) + ' (' + (s.hoverT / tau).toFixed(1) + 'τ) · ' + vcAt.toFixed(2) + ' V';
            if (probeEl) probeEl.textContent = 't = ' + fmtTime(s.hoverT) + ' (' + (s.hoverT / tau).toFixed(1) + 'τ) · V_C = ' + vcAt.toFixed(2) + ' V · I = ' + fmt(Math.abs(iAt), 'A');
          }
          cursor = { t: s.hoverT, label: label, dots: dots };
        }
      } else if (probeEl) {
        probeEl.textContent = 'Hover or drag scope to probe';
      }

      scope.draw({
        tDiv: s.tDiv,
        vDiv: 1,
        zeroDiv: 2.5,
        showVolts: true,
        hLines: hLines,
        markers: markers(),
        traces: traces,
        cursor: cursor
      });
    }

    function checkMissions() {
      var tau = s.r * s.c;
      if (s.bench === 'step' && s.mode === 'charge' && tau >= 0.9 && tau <= 1.1 && s.v0 < 0.25 && s.t >= tau) done.one = true;
      if (s.bench === 'step' && s.mode === 'discharge' && s.v0 > 4.9 && s.v < 1.85) done.drain = true;
      if (s.bench === 'step' && s.mode === 'charge' && 5 * tau < 1e-3 && s.v0 < 0.25 && s.t >= 5 * tau) done.fast = true;
      if (s.bench === 'step' && s.mode === 'charge' && 5 * tau > 60 && s.t > 0) done.slow = true;
      if (s.bench === 'pwm' && s.duty === 50 && s.pwmStats.vpp < 0.25) done.pwm = true;
      if (s.bench === 'led' && s.mode === 'discharge' && s.v0 >= 4.8 && s.v <= 1.95 && s.t >= tau) done.led = true;

      var n = 0;
      document.querySelectorAll('#rc-missions li').forEach(function (li) {
        var ok = !!done[li.dataset.mission];
        li.classList.toggle('is-done', ok);
        if (ok) n++;
      });
      document.getElementById('rc-score').textContent = n + ' of 6';
    }

    var last = null;
    function frame(ts) {
      nextFrame(frame);
      if (document.hidden) { last = null; return; }
      var dtWall = last == null ? 0 : Math.min(0.1, (ts - last) / 1000);
      last = ts;
      advance(dtWall);
    }

    function advance(dtWall) {
      if (s.paused || !s.running || dtWall === 0) return;
      if (s.bench === 'pwm') {
        s.pwmPhase = (s.pwmPhase + dtWall * (10 * s.tDiv / SWEEP)) % (10 * s.tDiv);
        drawCircuit();
        drawScope();
        updateBudget(interpolate(s.pts, s.pwmPhase) || s.pwmStats.vAvg);
        return;
      }
      var tau = s.r * s.c;
      var rate = 10 * s.tDiv / SWEEP;
      s.t = Math.min(10 * s.tDiv, s.t + dtWall * rate);
      if (s.bench === 'led' && s.mode === 'discharge') {
        s.v = s.v0 > VF ? VF + (s.v0 - VF) * Math.exp(-s.t / tau) : s.v0;
      } else {
        s.v = s.mode === 'charge' ? VS - (VS - s.v0) * Math.exp(-s.t / tau) : s.v0 * Math.exp(-s.t / tau);
      }
      s.pts.push([s.t, s.v]);
      s.cur.push([s.t, currentAt(s.v) * s.r]);
      if (s.t >= 10 * s.tDiv) s.running = false;
      drawScope();
      updateUI();
    }

    function setControlValues(rIdx, cIdx, freqIdx, dutyVal) {
      var rIn = document.getElementById('rc-r');
      var cIn = document.getElementById('rc-c');
      var fIn = document.getElementById('rc-freq');
      var dIn = document.getElementById('rc-duty');
      if (rIdx != null && rIn) { rIn.value = rIdx; s.r = e12(rIdx); rIn.dispatchEvent(new Event('input')); }
      if (cIdx != null && cIn) { cIn.value = cIdx; s.c = CAPS[cIdx]; cIn.dispatchEvent(new Event('input')); }
      if (freqIdx != null && fIn) { fIn.value = freqIdx; s.freq = freqAt(freqIdx); fIn.dispatchEvent(new Event('input')); }
      if (dutyVal != null && dIn) { dIn.value = dutyVal; s.duty = dutyVal; dIn.dispatchEvent(new Event('input')); }
    }

    function showFor(bench) {
      document.querySelectorAll('#rc-lab [data-show]').forEach(function (n) {
        n.hidden = n.dataset.show.split(' ').indexOf(bench) < 0;
      });
    }

    function setMode(bench) {
      s.bench = bench;
      showFor(bench);
      setActivePreset('');
      restart(false);
      updateUI();
      drawScope();
    }

    // Bind tabs, buttons, sliders, presets, and scope probe
    EELab.tabs(document.getElementById('rc-mode'), setMode);

    document.querySelectorAll('[data-rc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setActivePreset('');
        setSwitchMode(btn.dataset.rc);
      });
    });

    document.getElementById('rc-replay').addEventListener('click', function () {
      s.paused = false;
      var pauseBtn = document.getElementById('rc-pause');
      pauseBtn.setAttribute('aria-pressed', 'false');
      pauseBtn.textContent = 'Pause';
      restart(false);
      updateUI();
      drawScope();
    });

    document.getElementById('rc-pause').addEventListener('click', function () {
      s.paused = !s.paused;
      this.setAttribute('aria-pressed', s.paused ? 'true' : 'false');
      this.textContent = s.paused ? 'Resume' : 'Pause';
      drawCircuit();
    });

    document.getElementById('rc-ref').addEventListener('click', function () {
      if (s.ref) {
        s.ref = null;
        this.setAttribute('aria-pressed', 'false');
        this.textContent = 'Hold ref';
      } else {
        s.ref = { pts: s.pts.slice(), tDiv: s.tDiv, label: fmt(s.r, 'Ω') + ' × ' + fmt(s.c, 'F') };
        this.setAttribute('aria-pressed', 'true');
        this.textContent = 'Clear ref';
      }
      updateLegend();
      drawScope();
    });

    EELab.slider(document.getElementById('rc-r'), function (v) { s.r = e12(v); setActivePreset(''); restart(false); updateUI(); drawScope(); }, function (v) { return fmt(e12(v), 'Ω'); });
    EELab.slider(document.getElementById('rc-c'), function (v) { s.c = CAPS[v]; setActivePreset(''); restart(false); updateUI(); drawScope(); }, function (v) { return fmt(CAPS[v], 'F'); });
    EELab.slider(document.getElementById('rc-freq'), function (v) { s.freq = freqAt(v); setActivePreset(''); restart(false); updateUI(); drawScope(); }, function (v) { return fmt(freqAt(v), 'Hz'); });
    EELab.slider(document.getElementById('rc-duty'), function (v) { s.duty = v; setActivePreset(''); restart(false); updateUI(); drawScope(); }, function (v) { return v + '%'; });

    document.querySelectorAll('#rc-lab [data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = btn.dataset.preset;
        if (p === 'one') {
          s.mode = 'charge'; setControlValues(24, 4);
        } else if (p === 'fast') {
          s.mode = 'charge'; setControlValues(0, 0);
        } else if (p === 'slow') {
          s.mode = 'charge'; setControlValues(28, 7);
        } else if (p === 'pwm-sharp') {
          setControlValues(24, 4, 0, 50);
        } else if (p === 'pwm-shark') {
          setControlValues(24, 4, 15, 50);
        } else if (p === 'pwm-smooth') {
          setControlValues(24, 4, 38, 50);
        } else if (p === 'led-slow') {
          s.mode = 'discharge'; setControlValues(24, 6); s.v = VS;
        } else if (p === 'led-quick') {
          s.mode = 'discharge'; setControlValues(12, 4); s.v = VS;
        }
        document.querySelectorAll('[data-rc]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.rc === s.mode ? 'true' : 'false');
        });
        restart(p === 'led-slow' || p === 'led-quick' ? true : false);
        if (p === 'led-slow' || p === 'led-quick') { s.v0 = VS; s.v = VS; s.pts = [[0, VS]]; s.cur = [[0, currentAt(VS) * s.r]]; }
        setActivePreset(p);
        updateUI();
        drawScope();
      });
    });

    function onProbe(ev) {
      s.hoverT = scope.timeFromClientX(ev.clientX);
      drawScope();
    }
    canvas.addEventListener('pointermove', onProbe);
    canvas.addEventListener('pointerdown', onProbe);
    canvas.addEventListener('pointerleave', function () {
      s.hoverT = null;
      drawScope();
    });

    restart(false);
    updateUI();
    drawScope();
    nextFrame(frame);

    window.RCLab = {
      state: s,
      done: done,
      advance: advance,
      setMode: setMode,
      reset: function () { restart(false); updateUI(); drawScope(); }
    };
  })();

  // ── Interactive Plate & Dielectric Explorer ───────────────────────────────
  (function () {
    var svg = document.getElementById('plate-svg');
    if (!svg) return;
    var areaIn = document.getElementById('plate-area');
    var gapIn = document.getElementById('plate-gap');
    var coach = document.getElementById('plate-coach');
    var state = { area: 2, gap: 2, eps: 3 };
    var DIELECTRICS = {
      1: { name: 'Air', fill: 'rgba(148,163,184,0.12)', note: 'Air barely resists the electric field (relative permittivity 1×).' },
      3: { name: 'Plastic film', fill: 'rgba(56,189,248,0.22)', note: 'Plastic film polarizes slightly, multiplying capacitance by 3×.' },
      10: { name: 'Ceramic', fill: 'rgba(245,158,11,0.24)', note: 'High-permittivity ceramic packs 10× more charge into the same size.' }
    };

    function draw() {
      svg.textContent = '';
      var h = 68 + state.area * 24;
      var yTop = 108 - h / 2;
      var gapPx = 22 + state.gap * 18;
      var leftX = 180 - gapPx / 2 - 14;
      var rightX = 180 + gapPx / 2;
      var dInfo = DIELECTRICS[state.eps];

      svg.appendChild(el('path', { class: 'ee-wire', d: 'M24 108 H' + leftX + ' M' + (rightX + 14) + ' 108 H336' }));
      svg.appendChild(el('rect', { x: leftX + 14, y: yTop, width: gapPx, height: h, fill: dInfo.fill }));
      svg.appendChild(el('rect', { x: leftX, y: yTop, width: 14, height: h, rx: 2, fill: '#94a3b8', stroke: 'var(--ee-ink)', 'stroke-width': 2 }));
      svg.appendChild(el('rect', { x: rightX, y: yTop, width: 14, height: h, rx: 2, fill: '#94a3b8', stroke: 'var(--ee-ink)', 'stroke-width': 2 }));

      var cRel = (state.eps * state.area) / state.gap;
      var count = Math.max(1, Math.min(10, Math.round(cRel * 1.2)));
      for (var i = 0; i < count; i++) {
        var cy = yTop + ((i + 0.65) / count) * h;
        svg.appendChild(el('text', { x: leftX + 7, y: cy, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 900, fill: 'var(--ee-red)' }, '+'));
        svg.appendChild(el('text', { x: rightX + 7, y: cy, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 900, fill: 'var(--ee-blue)' }, '−'));
      }
      svg.appendChild(el('text', { class: 'ee-label', x: 180, y: 208, 'text-anchor': 'middle' }, dInfo.name + ' insulator · C ∝ εA / d = ' + cRel.toFixed(1) + '× baseline'));

      if (coach) {
        coach.dataset.tone = 'ok';
        coach.innerHTML = '<strong>Relative capacitance: ' + cRel.toFixed(1) + '×</strong>' + dInfo.note +
          ' Larger plates hold more charge side-by-side; a tighter gap lets opposite plates attract more strongly.';
      }
    }

    EELab.slider(areaIn, function (v) { state.area = v; draw(); }, function (v) { return ['Small', 'Medium', 'Large', 'Extra large'][v - 1]; });
    EELab.slider(gapIn, function (v) { state.gap = v; draw(); }, function (v) { return v + ' mm'; });
    document.querySelectorAll('[data-dielectric]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.eps = Number(btn.dataset.dielectric);
        document.querySelectorAll('[data-dielectric]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        draw();
      });
    });
    draw();
  })();

  // ── Capacitor code decoder ──────────────────────────────────────────────
  (function () {
    var input = document.getElementById('code-in');
    if (!input) return;
    var out = document.getElementById('code-out');
    var explain = document.getElementById('code-explain');
    var svgText = document.getElementById('code-svg-text');
    var pfEl = document.getElementById('code-pf');
    var nfEl = document.getElementById('code-nf');
    var ufEl = document.getElementById('code-uf');
    var TOL = { F: '±1%', G: '±2%', J: '±5%', K: '±10%', M: '±20%', Z: '+80%/−20%' };

    function fmtPlain(num) {
      if (num >= 1000) return Math.round(num).toLocaleString();
      if (num >= 1) return Number(num.toFixed(3)).toString();
      return Number(num.toPrecision(3)).toString();
    }

    function read() {
      var raw = input.value.trim().toUpperCase();
      if (svgText) svgText.textContent = raw || '?';
      document.querySelectorAll('[data-code]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.code === raw ? 'true' : 'false');
      });

      var m = /^(\d{3})([FGJKMZ])?$/.exec(raw);
      if (!m) {
        out.textContent = '';
        if (pfEl) pfEl.textContent = '—';
        if (nfEl) nfEl.textContent = '—';
        if (ufEl) ufEl.textContent = '—';
        explain.dataset.tone = 'warn';
        explain.textContent = 'Enter three digits (plus an optional tolerance letter like K or J), e.g. 104, 223, 471, or 104K.';
        return;
      }

      var code = m[1];
      var tolLetter = m[2];
      var digits = Number(code.slice(0, 2));
      var mult = Number(code[2]);
      var factor = mult === 8 ? 0.01 : mult === 9 ? 0.1 : Math.pow(10, mult);
      var pf = digits * factor;
      var nf = pf / 1000;
      var uf = pf / 1e6;
      var f = pf * 1e-12;

      out.textContent = fmt(f, 'F') + (tolLetter ? ' (' + TOL[tolLetter] + ')' : '');
      if (pfEl) pfEl.textContent = fmtPlain(pf) + ' pF';
      if (nfEl) nfEl.textContent = fmtPlain(nf) + ' nF';
      if (ufEl) ufEl.textContent = fmtPlain(uf) + ' µF';

      explain.dataset.tone = 'ok';
      explain.textContent = code.slice(0, 2) + ' followed by ' + (mult >= 8 ? '× ' + factor : mult + ' zero' + (mult === 1 ? '' : 's')) +
        ' = ' + fmtPlain(pf) + ' pF = ' + fmt(f, 'F') +
        (tolLetter ? ' with ' + tolLetter + ' tolerance (' + TOL[tolLetter] + ')' : '') + '. ' +
        (f >= 1e-7 && f <= 1e-7 * 1.0001 ? 'That\'s the classic 100 nF decoupling capacitor.' :
         f <= 25e-12 ? 'Common loading capacitor on crystal oscillators.' :
         f < 1e-9 ? 'Tiny values like this show up in radio and fast timing circuits.' : '');
    }

    input.addEventListener('input', read);
    document.querySelectorAll('[data-code]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        input.value = btn.dataset.code;
        read();
      });
    });
    read();
  })();

  // ── Sim 2: Button debounce lab ──────────────────────────────────────────
  (function () {
    var canvas = document.getElementById('db-scope');
    if (!canvas) return;
    var scope = EELab.scope(canvas);
    var V = 5, DT = 0.005, END = 40; // ms
    var PROFILES = {
      tactile: [[4.0, 1], [4.3, 0], [4.9, 1], [5.2, 0], [6.0, 1], [6.15, 0], [7.2, 1], [26.0, 0], [26.4, 1], [26.9, 0], [27.1, 1], [27.9, 0]],
      worn: [[3.5, 1], [3.9, 0], [4.5, 1], [5.1, 0], [5.6, 1], [6.8, 0], [7.3, 1], [8.6, 0], [9.1, 1], [25.0, 0], [25.7, 1], [26.4, 0], [27.2, 1], [28.4, 0]],
      heavy: [[3.5, 1], [4.2, 0], [4.9, 1], [6.4, 0], [7.2, 1], [9.4, 0], [10.4, 1], [12.0, 0], [12.6, 1], [26.5, 0], [27.8, 1], [29.4, 0]]
    };

    var st = {
      profile: 'tactile',
      schmitt: true,
      tauIdx: 0,
      playT: null,
      hoverT: null,
      lastSim: null
    };

    function raw(t, edges) {
      var list = edges || PROFILES[st.profile] || PROFILES.tactile;
      var v = 0;
      for (var i = 0; i < list.length && list[i][0] <= t; i++) v = list[i][1];
      return v * V;
    }

    function tauFor(v) { return v === 0 ? 0 : 0.1 * Math.pow(10, (v - 1) / 39 * Math.log10(500)); }

    function sliderForMs(ms) {
      if (ms <= 0) return 0;
      var best = 1, bestDiff = Infinity;
      for (var v = 1; v <= 40; v++) {
        var diff = Math.abs(tauFor(v) - ms);
        if (diff < bestDiff) { bestDiff = diff; best = v; }
      }
      return best;
    }

    function simulate(tau, opts) {
      opts = opts || {};
      var useSchmitt = opts.schmitt != null ? opts.schmitt : st.schmitt;
      var edges = PROFILES[opts.profile || st.profile] || PROFILES.tactile;
      var HI = useSchmitt ? 3.0 : 2.5;
      var LO = useSchmitt ? 1.5 : 2.5;
      var rawPts = [], fPts = [], states = [];
      var y = 0, state = 0, count = 0, firstHigh = null;
      for (var t = 0; t <= END + 1e-9; t += DT) {
        var x = raw(t, edges);
        y = tau <= 0 ? x : x + (y - x) * Math.exp(-DT / tau);
        if (state === 0 && y > HI) { state = 1; count++; if (firstHigh == null) firstHigh = t; }
        else if (state === 1 && y < LO) { state = 0; }
        if (Math.round(t / DT) % 4 === 0) {
          rawPts.push([t, x]);
          fPts.push([t, y]);
          states.push([t, state]);
        }
      }
      return { raw: rawPts, filt: fPts, states: states, count: count, lag: firstHigh == null ? null : firstHigh - edges[0][0], hi: HI, lo: LO };
    }

    function renderScope(r) {
      var bands = st.schmitt
        ? [{ y1: r.lo, y2: r.hi, color: 'rgba(248,113,113,0.14)', label: 'Hysteresis band (1.5 V – 3.0 V)' }]
        : [];
      var hLines = st.schmitt
        ? [
            { v: r.hi, color: 'rgba(248,113,113,0.8)', label: 'HIGH 3.0 V' },
            { v: r.lo, color: 'rgba(248,113,113,0.55)', label: 'LOW 1.5 V' }
          ]
        : [{ v: r.hi, color: 'rgba(248,113,113,0.85)', label: 'Single threshold 2.5 V' }];

      var cursorT = st.playT != null ? st.playT : st.hoverT;
      var cursor = null;
      if (cursorT != null) {
        var fVal = interpolate(r.filt, cursorT) || 0;
        var rawVal = interpolate(r.raw, cursorT) || 0;
        cursor = {
          t: cursorT,
          label: cursorT.toFixed(1) + ' ms · ' + fVal.toFixed(2) + ' V',
          dots: [
            { v: rawVal, color: '#38bdf8' },
            { v: fVal, color: '#fbbf24' }
          ]
        };
      }

      scope.draw({
        tDiv: 4, vDiv: 1, zeroDiv: 1.5, showVolts: true,
        bands: bands, hLines: hLines,
        traces: [
          { color: '#38bdf8', points: r.raw, alpha: 0.72, lineWidth: 1.8 },
          { color: '#fbbf24', points: r.filt, lineWidth: 2.6 }
        ],
        cursor: cursor
      });

      var led = document.getElementById('db-led');
      var pinState = document.getElementById('db-pin-state');
      if (led && pinState) {
        var tCheck = cursorT != null ? cursorT : 15;
        var pinHigh = false;
        for (var i = 0; i < r.states.length && r.states[i][0] <= tCheck; i++) pinHigh = r.states[i][1] === 1;
        led.classList.toggle('is-high', pinHigh);
        pinState.textContent = pinHigh ? 'Pin HIGH' : 'Pin LOW';
      }
    }

    function update(v) {
      if (v != null) st.tauIdx = v;
      var tau = tauFor(st.tauIdx);
      var r = simulate(tau);
      st.lastSim = r;
      renderScope(r);

      document.getElementById('db-count').textContent = String(r.count);
      document.getElementById('db-lag').textContent = r.lag == null ? 'never' : fmt(r.lag / 1000, 's');

      var leg = document.getElementById('db-thresh-legend');
      if (leg) {
        leg.innerHTML = st.schmitt
          ? '<i style="background:#f87171"></i>Schmitt 3 V / 1.5 V'
          : '<i style="background:#f87171"></i>Single threshold 2.5 V';
      }

      var coach = document.getElementById('db-coach');
      var good = r.count === 1 && r.lag != null && r.lag < 10;
      if (tau === 0) {
        coach.dataset.tone = 'bad';
        coach.innerHTML = '<strong>No filter</strong>Every bounce crosses the threshold. One push counts as ' + r.count + ' presses, so a menu would skip ahead or a counter would jump.';
      } else if (r.count === 0) {
        coach.dataset.tone = 'bad';
        coach.innerHTML = '<strong>Too slow</strong>The filtered signal never reaches ' + r.hi.toFixed(1) + ' V before you let go. The press is lost completely.';
      } else if (r.count > 1) {
        coach.dataset.tone = 'warn';
        coach.innerHTML = '<strong>Still bouncing (' + r.count + ' counts)</strong>' +
          (!st.schmitt ? 'With Schmitt trigger OFF, tiny ripples around 2.5 V trigger extra counts. ' : '') +
          'τ = ' + fmt(tau / 1000, 's') + ' is too short for this switch. Increase τ or enable the Schmitt trigger.';
      } else if (!good) {
        coach.dataset.tone = 'warn';
        coach.innerHTML = '<strong>Clean but laggy</strong>One press, but it registers ' + fmt(r.lag / 1000, 's') + ' late. Above about 10 ms, a game controller starts to feel sluggish. Try a smaller τ.';
      } else {
        coach.dataset.tone = 'ok';
        coach.innerHTML = '<strong>Debounced</strong>Exactly one press, ' + fmt(r.lag / 1000, 's') + ' after first contact. τ = ' + fmt(tau / 1000, 's') + ': for example 10 kΩ with ' + fmt(tau / 1000 / 10000, 'F') + '.';
      }
      return r;
    }

    var tauInput = document.getElementById('db-tau');
    EELab.slider(tauInput, update, function (v) { var t = tauFor(v); return t === 0 ? 'no filter' : fmt(t / 1000, 's'); });

    document.querySelectorAll('[data-db-profile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        st.profile = btn.dataset.dbProfile;
        document.querySelectorAll('[data-db-profile]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        update();
      });
    });

    document.querySelectorAll('[data-db-ms]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ms = Number(btn.dataset.dbMs);
        var idx = sliderForMs(ms);
        tauInput.value = idx;
        tauInput.dispatchEvent(new Event('input'));
      });
    });

    document.getElementById('db-schmitt').addEventListener('click', function () {
      st.schmitt = !st.schmitt;
      this.setAttribute('aria-pressed', st.schmitt ? 'true' : 'false');
      this.textContent = st.schmitt ? 'Schmitt trigger: ON' : 'Schmitt trigger: OFF';
      update();
    });

    var playing = false;
    document.getElementById('db-play').addEventListener('click', function () {
      if (playing) return;
      playing = true;
      var btn = this;
      btn.setAttribute('aria-pressed', 'true');
      var startTs = null;
      var DURATION = 1800; // ms wall time for 40 ms window
      function step(ts) {
        if (startTs == null) startTs = ts;
        var frac = Math.min(1, (ts - startTs) / DURATION);
        st.playT = frac * END;
        renderScope(st.lastSim || update());
        if (frac < 1) {
          requestAnimationFrame(step);
        } else {
          playing = false;
          st.playT = null;
          btn.setAttribute('aria-pressed', 'false');
          renderScope(st.lastSim);
        }
      }
      requestAnimationFrame(step);
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (playing) return;
      st.hoverT = scope.timeFromClientX(ev.clientX);
      renderScope(st.lastSim || update());
    });
    canvas.addEventListener('pointerleave', function () {
      if (playing) return;
      st.hoverT = null;
      renderScope(st.lastSim || update());
    });

    window.DebounceLab = { simulate: simulate, tauFor: tauFor };
  })();

  // ── Arduino sketch switcher & copy ──────────────────────────────────────
  (function () {
    var tabs = document.getElementById('rc-sketch-tabs');
    var autoPre = document.getElementById('rc-sketch-auto');
    var manualPre = document.getElementById('rc-sketch-manual');
    var copyBtn = document.getElementById('rc-copy-code');
    if (!tabs || !autoPre || !manualPre) return;

    var active = 'auto';
    EELab.tabs(tabs, function (val) {
      active = val;
      autoPre.hidden = val !== 'auto';
      manualPre.hidden = val !== 'manual';
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var code = (active === 'auto' ? autoPre : manualPre).textContent;
        function flash() {
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = 'Copy sketch'; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(flash, flash);
        } else {
          flash();
        }
      });
    }
  })();
})();

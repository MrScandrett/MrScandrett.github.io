/* Binary, Bits & Logic Gates: the visual sims.
 *
 *   - What is a bit? Eight machines that each hold one bit, flipped together.
 *   - Doubling: every pattern n bits can make.
 *   - Byte weight bar + odometer count (drives the flip cards in the page script).
 *   - Bit depth: Van Gogh's Sunflowers re-quantized, with dithering.
 *   - Sound: sample rate × bit depth on a wave you can hear.
 *   - Bit rate: calculator, a pipe of flowing bits, and a log-scale comparison.
 *   - Logic gates: real gate symbols, the same gate built from switches, half-adder.
 *
 * Maths lives in bit-depth-core.js (BitDepth), tested in tests/bit-depth-core.test.mjs.
 */
(function () {
  'use strict';
  var B = window.BitDepth;
  if (!B) return;
  var $ = function (id) { return document.getElementById(id); };
  var MONO = 'JetBrains Mono,ui-monospace,monospace';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pressGroup(selector, active) {
    document.querySelectorAll(selector).forEach(function (b) {
      var on = b === active;
      b.classList.toggle('primary', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function commas(n) { return Math.round(n).toLocaleString('en-US'); }

  /* ───────────────────────── What is a bit? ───────────────────────── */
  var COSTUMES = [
    { name: 'Light switch', zero: 'Down: OFF', one: 'Up: ON', note: 'The switch on your wall stores one bit with your finger.',
      svg: function (on) {
        return '<rect x="58" y="10" width="44" height="70" rx="8" fill="#e2e8f0"/><rect x="70" y="22" width="20" height="46" rx="4" fill="#94a3b8"/>' +
          '<rect x="72" y="' + (on ? 24 : 44) + '" width="16" height="22" rx="3" fill="' + (on ? '#fbbf24' : '#475569') + '"/>' +
          '<text x="80" y="18" text-anchor="middle" font-size="7" font-family="' + MONO + '" fill="#334155">ON</text>' +
          '<text x="80" y="78" text-anchor="middle" font-size="7" font-family="' + MONO + '" fill="#334155">OFF</text>';
      } },
    { name: 'Light bulb', zero: 'Dark', one: 'Glowing', note: 'Early computers showed their bits as rows of little lamps.',
      svg: function (on) {
        return (on ? '<circle cx="80" cy="38" r="34" fill="#fbbf24" opacity=".22"/>' : '') +
          '<circle cx="80" cy="38" r="20" fill="' + (on ? '#fde047' : '#334155') + '" stroke="#94a3b8" stroke-width="2"/>' +
          '<path d="M72 40 q4 -8 8 0 q4 8 8 0" fill="none" stroke="' + (on ? '#b45309' : '#64748b') + '" stroke-width="2"/>' +
          '<rect x="71" y="57" width="18" height="16" rx="3" fill="#94a3b8"/><path d="M71 62 h18 M71 67 h18" stroke="#475569"/>';
      } },
    { name: 'Coin', zero: 'Tails', one: 'Heads', note: 'A coin toss is one bit of chance: two equally likely outcomes.',
      svg: function (on) {
        return '<ellipse cx="80" cy="48" rx="30" ry="30" fill="' + (on ? '#f59e0b' : '#94a3b8') + '"/>' +
          '<ellipse cx="80" cy="45" rx="30" ry="30" fill="' + (on ? '#fcd34d' : '#cbd5e1') + '" stroke="' + (on ? '#b45309' : '#64748b') + '" stroke-width="2"/>' +
          '<text x="80" y="54" text-anchor="middle" font-size="24" font-weight="900" font-family="' + MONO + '" fill="' + (on ? '#92400e' : '#334155') + '">' + (on ? 'H' : 'T') + '</text>';
      } },
    { name: 'Voltage on a wire', zero: '0 volts', one: '5 volts', note: 'Inside a chip, a bit is a low or a high voltage.',
      svg: function (on) {
        var y = on ? 24 : 66;
        return '<path d="M20 18 v56 h124" fill="none" stroke="#475569" stroke-width="1.5"/>' +
          '<text x="16" y="27" text-anchor="end" font-size="8" font-family="' + MONO + '" fill="#94a3b8">5V</text>' +
          '<text x="16" y="69" text-anchor="end" font-size="8" font-family="' + MONO + '" fill="#94a3b8">0V</text>' +
          '<path d="M22 ' + y + ' H142" stroke="' + (on ? '#38bdf8' : '#64748b') + '" stroke-width="5" stroke-linecap="round"/>' +
          '<circle cx="128" cy="' + y + '" r="6" fill="' + (on ? '#38bdf8' : '#64748b') + '"/>';
      } },
    { name: 'Punched card', zero: 'No hole', one: 'Hole', note: 'Looms and the first computers read holes in stiff paper.',
      svg: function (on) {
        var holes = '';
        for (var i = 0; i < 6; i++) {
          var punched = i === 2 ? on : (i % 2 === 0);
          holes += '<rect x="' + (34 + i * 16) + '" y="36" width="8" height="16" rx="1.5" fill="' + (punched ? '#0f172a' : 'none') + '" stroke="' + (i === 2 ? '#dc2626' : '#a16207') + '" stroke-width="' + (i === 2 ? 2 : 0.7) + '"' + (i === 2 ? ' stroke-dasharray="' + (punched ? '0' : '2 2') + '"' : '') + '/>';
        }
        return '<path d="M24 16 h104 l8 8 v52 h-112 z" fill="#fde68a"/>' + holes +
          '<path d="M70 55 l0 17" stroke="#dc2626" stroke-width="1.5"/><text x="70" y="82" text-anchor="middle" font-size="7" font-family="' + MONO + '" fill="#fde68a">this bit</text>';
      } },
    { name: 'Magnet (hard drive)', zero: 'Points left', one: 'Points right', note: 'A hard drive stores bits as tiny magnets flipped one way or the other.',
      svg: function (on) {
        var a = on ? ['#ef4444', '#3b82f6'] : ['#3b82f6', '#ef4444'];
        var nL = on ? 'S' : 'N', nR = on ? 'N' : 'S';
        return '<rect x="34" y="30" width="46" height="30" fill="' + a[0] + '"/><rect x="80" y="30" width="46" height="30" fill="' + a[1] + '"/>' +
          '<text x="57" y="51" text-anchor="middle" font-size="14" font-weight="900" font-family="' + MONO + '" fill="#fff">' + nL + '</text>' +
          '<text x="103" y="51" text-anchor="middle" font-size="14" font-weight="900" font-family="' + MONO + '" fill="#fff">' + nR + '</text>' +
          '<path d="' + (on ? 'M50 76 H114 l-8 -5 m8 5 l-8 5' : 'M114 76 H50 l8 -5 m-8 5 l8 5') + '" fill="none" stroke="#e2e8f0" stroke-width="2"/>';
      } },
    { name: 'CD or DVD', zero: 'Flat land', one: 'Pit edge', note: 'A laser reads a spiral of microscopic bumps: a change in the surface marks a 1.',
      svg: function (on) {
        return '<path d="M14 62 H' + (on ? '62 v10 h36 v-10' : '146') + ' H146" fill="none" stroke="#cbd5e1" stroke-width="3"/>' +
          '<rect x="14" y="64" width="132" height="14" fill="#64748b" opacity=".35"/>' +
          '<path d="M80 10 L80 ' + (on ? 70 : 60) + '" stroke="#f43f5e" stroke-width="3"/>' +
          (on ? '<path d="M80 70 L60 40 M80 70 L100 40" stroke="#f43f5e" stroke-width="1.5" opacity=".5" stroke-dasharray="3 3"/>' : '<path d="M80 60 L80 12" stroke="#fda4af" stroke-width="7" opacity=".35"/>') +
          '<text x="122" y="24" text-anchor="middle" font-size="7" font-family="' + MONO + '" fill="#94a3b8">' + (on ? 'scattered' : 'bounces back') + '</text>';
      } },
    { name: 'Transistor', zero: 'Gate closed', one: 'Current flows', note: 'Billions of these microscopic switches fill every phone chip.',
      svg: function (on) {
        return '<path d="M20 64 H60 M100 64 H140" stroke="' + (on ? '#38bdf8' : '#475569') + '" stroke-width="4"/>' +
          '<rect x="58" y="56" width="44" height="16" rx="3" fill="' + (on ? '#0ea5e9' : '#1e293b') + '" stroke="#64748b"/>' +
          '<rect x="62" y="34" width="36" height="12" rx="2" fill="' + (on ? '#fbbf24' : '#475569') + '"/>' +
          '<path d="M80 34 V16" stroke="' + (on ? '#fbbf24' : '#475569') + '" stroke-width="3"/>' +
          '<text x="80" y="12" text-anchor="middle" font-size="7" font-family="' + MONO + '" fill="#94a3b8">gate</text>' +
          (on ? '<path class="bb-flow" d="M20 64 H140" stroke="#e0f2fe" stroke-width="2"/>' : '');
      } }
  ];

  function initBit() {
    var host = $('bb-costumes');
    var btn = $('bb-bit-master');
    if (!host || !btn) return;
    host.innerHTML = COSTUMES.map(function (c, i) {
      return '<figure class="bb-costume" role="listitem"><svg viewBox="0 0 160 90" aria-hidden="true" data-costume="' + i + '"></svg>' +
        '<strong>' + c.name + '</strong><span class="bb-costume-state" data-costume-state="' + i + '"></span><span>' + c.note + '</span></figure>';
    }).join('');
    var bit = 0;
    function paint() {
      btn.setAttribute('aria-pressed', String(Boolean(bit)));
      btn.querySelector('.bb-bit-master-digit').textContent = String(bit);
      btn.setAttribute('aria-label', 'Flip the bit, currently ' + bit);
      $('bb-bit-note').innerHTML = bit ? 'The bit is <strong>1</strong>: on, yes, true.' : 'The bit is <strong>0</strong>: off, no, false.';
      COSTUMES.forEach(function (c, i) {
        host.querySelector('[data-costume="' + i + '"]').innerHTML = c.svg(bit === 1);
        host.querySelector('[data-costume-state="' + i + '"]').textContent = bit + ' = ' + (bit ? c.one : c.zero);
      });
    }
    btn.addEventListener('click', function () { bit ^= 1; paint(); });
    paint();
  }

  /* ───────────────────────── Doubling ───────────────────────── */
  function initDoubling() {
    var input = $('bb-double-n');
    if (!input) return;
    var ladder = $('bb-double-ladder');
    ladder.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) {
      return '<i style="height:' + (n / 8 * 100) + '%"><b>' + B.levels(n) + '</b></i>';
    }).join('');
    function paint() {
      var n = Number(input.value);
      $('bb-double-n-out').textContent = String(n);
      ladder.querySelectorAll('i').forEach(function (bar, i) { bar.classList.toggle('is-on', i < n); });
      var chain = [];
      for (var i = 1; i <= n; i++) chain.push(i === 1 ? '2' : '×2');
      $('bb-double-sum').textContent = n + (n === 1 ? ' bit' : ' bits') + ' → ' + chain.join(' ') + ' = ' + B.levels(n) + ' different patterns';
      var size = n <= 3 ? 22 : n <= 4 ? 18 : n <= 5 ? 13 : n <= 6 ? 9 : 7;
      $('bb-patterns').innerHTML = B.patterns(n).map(function (p) {
        var cells = '';
        for (var k = 0; k < p.length; k++) cells += '<i class="' + (p[k] === '1' ? 'on' : '') + (k === 0 && n > 1 ? ' lead' : '') + '"></i>';
        return '<span class="bb-pat' + (n > 1 && p[0] === '1' ? ' is-high' : '') + '" style="--pat:' + size + 'px" title="' + p + ' = ' + parseInt(p, 2) + '"><span class="bb-pat-cells">' + cells + '</span>' +
          (n <= 5 ? '<small>' + parseInt(p, 2) + '</small>' : '') + '</span>';
      }).join('');
    }
    input.addEventListener('input', paint);
    paint();
  }

  /* ───────────────────────── Byte weights + counter ───────────────────────── */
  var PLACE_COLORS = ['#7c3aed', '#2563eb', '#0891b2', '#059669', '#65a30d', '#ca8a04', '#ea580c', '#dc2626'];
  function initByte() {
    var bar = $('bb-weight-bar');
    var row = $('bb-bits-row');
    var dec = $('bb-out-dec');
    if (!bar || !row || !dec) return;
    var PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
    function value() { return Number(dec.textContent) || 0; }
    function paint() {
      var v = value();
      var html = '';
      PLACES.forEach(function (p, i) {
        if (v & p) html += '<span style="flex:0 0 ' + (p / 255 * 100) + '%;background:' + PLACE_COLORS[i] + '" title="' + p + '">' + (p >= 8 ? p : '') + '</span>';
      });
      bar.innerHTML = html;
    }
    new MutationObserver(paint).observe(dec, { childList: true, characterData: true, subtree: true });
    paint();

    function setValue(next) {
      var cur = value();
      PLACES.forEach(function (p, i) {
        if (((cur ^ next) & p) !== 0) {
          var card = row.querySelectorAll('.bb-bit-card')[i];
          if (card) card.click();
        }
      });
    }
    var timer = null;
    var btn = $('bb-count-up');
    var speed = $('bb-count-speed');
    function stop() {
      if (timer) clearTimeout(timer);
      timer = null;
      btn.textContent = '▶ Count up';
      btn.setAttribute('aria-pressed', 'false');
    }
    function tick() {
      var v = value();
      if (v >= 255) { stop(); return; }
      setValue(v + 1);
      timer = setTimeout(tick, 1000 / Number(speed.value));
    }
    btn.addEventListener('click', function () {
      if (timer) { stop(); return; }
      if (value() >= 255) setValue(0);
      btn.textContent = '⏸ Pause';
      btn.setAttribute('aria-pressed', 'true');
      tick();
    });
    $('bb-count-step').addEventListener('click', function () { stop(); setValue((value() + 1) % 256); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  }

  /* ───────────────────────── Bit depth (picture) ───────────────────────── */
  function initDepth() {
    var canvas = $('bb-depth-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var bitsIn = $('bb-depth-bits');
    var dither = $('bb-depth-dither');
    var mode = 'color';
    var src = null;
    var W = canvas.width, H = canvas.height;
    var img = new Image();
    var figImg = document.querySelector('.bb-depth-original img');
    img.decoding = 'async';
    img.onload = function () {
      ctx.drawImage(img, 0, 0, W, H);
      src = ctx.getImageData(0, 0, W, H);
      paint();
    };
    img.src = figImg ? figImg.getAttribute('src') : '../../../assets/images/vincent-van-gogh-history/sunflowers.webp';

    function quantizeChannel(data, channel, bits, useDither, out) {
      var n = W * H;
      var vals = new Float32Array(n);
      for (var i = 0; i < n; i++) vals[i] = data[i * 4 + channel] / 255;
      var q = useDither ? B.ditherGray(vals, W, H, bits) : vals.map(function (v) { return B.quantize(v, bits); });
      for (var j = 0; j < n; j++) out[j * 4 + channel] = Math.round(q[j] * 255);
    }

    function paint() {
      var bits = Number(bitsIn.value);
      $('bb-depth-bits-out').textContent = String(bits);
      var bpp = mode === 'color' ? bits * 3 : bits;
      var colours = Math.pow(2, bpp);
      $('bb-depth-stats').innerHTML =
        '<div><small>Bits per pixel</small><b>' + bpp + '</b></div>' +
        '<div><small>' + (mode === 'color' ? 'Colours' : 'Shades of grey') + '</small><b>' + commas(colours) + '</b></div>' +
        '<div><small>This ' + W + '×' + H + ' picture</small><b>' + B.formatBytes(W * H * bpp / 8) + '</b></div>' +
        '<div><small>A 1920×1080 screen</small><b>' + B.formatBytes(1920 * 1080 * bpp / 8) + '</b></div>';
      paintPalette(bits);
      paintRamp(bits);
      if (!src) return;
      var out = ctx.createImageData(W, H);
      var d = src.data, o = out.data, n = W * H, i;
      if (mode === 'gray') {
        var grey = new Float32Array(n);
        for (i = 0; i < n; i++) grey[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
        var q = dither.checked ? B.ditherGray(grey, W, H, bits) : grey.map(function (v) { return B.quantize(v, bits); });
        for (i = 0; i < n; i++) { var g = Math.round(q[i] * 255); o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = g; o[i * 4 + 3] = 255; }
      } else {
        for (var c = 0; c < 3; c++) quantizeChannel(d, c, bits, dither.checked, o);
        for (i = 0; i < n; i++) o[i * 4 + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
      canvas.setAttribute('aria-label', 'Sunflowers painting at ' + bpp + ' bits per pixel (' + commas(colours) + (mode === 'color' ? ' colours' : ' shades') + ')');
    }

    function paintPalette(bits) {
      var host = $('bb-depth-palette');
      var sw = [];
      if (mode === 'gray') {
        var count = Math.min(B.levels(bits), 64);
        for (var i = 0; i < count; i++) { var g = Math.round(i / (count - 1) * 255); sw.push('rgb(' + g + ',' + g + ',' + g + ')'); }
      } else if (bits <= 2) {
        var steps = B.levels(bits);
        for (var r = 0; r < steps; r++) for (var gg = 0; gg < steps; gg++) for (var b = 0; b < steps; b++) {
          var f = function (x) { return Math.round(x / (steps - 1) * 255); };
          sw.push('rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')');
        }
      }
      host.innerHTML = sw.length ? sw.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('')
        : '<small style="font-size:.74rem;font-weight:700;">Too many colours to show as swatches: ' + commas(Math.pow(2, bits * 3)) + '.</small>';
    }

    function paintRamp(bits) {
      var rc = $('bb-depth-ramp');
      var c2 = rc.getContext('2d');
      var w = rc.width, h = rc.height;
      var lo = mode === 'gray' ? [0, 0, 0] : [60, 30, 5];
      var hi = mode === 'gray' ? [255, 255, 255] : [255, 236, 120];
      for (var x = 0; x < w; x++) {
        var t = x / (w - 1);
        var px = lo.map(function (l, k) { return Math.round(B.quantize((l + (hi[k] - l) * t) / 255, bits) * 255); });
        c2.fillStyle = 'rgb(' + px.join(',') + ')';
        c2.fillRect(x, 0, 1, h);
      }
    }

    bitsIn.addEventListener('input', paint);
    dither.addEventListener('change', paint);
    document.querySelectorAll('[data-depth-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () { mode = btn.dataset.depthMode; pressGroup('[data-depth-mode]', btn); paint(); });
    });
    paint();
  }

  /* ───────────────────────── Sound ───────────────────────── */
  var RATES = [2000, 4000, 8000, 11025, 22050, 44100, 96000];
  var WAVES = {
    tone: { window: 0.006, f: function (t) { return Math.sin(2 * Math.PI * 440 * t); } },
    chord: { window: 0.012, f: function (t) { return (Math.sin(2 * Math.PI * 261.6 * t) + Math.sin(2 * Math.PI * 329.6 * t) + Math.sin(2 * Math.PI * 392 * t)) / 3; } },
    voice: { window: 0.012, f: function (t) {
      var ph = 2 * Math.PI * 220 * t + 0.6 * Math.sin(2 * Math.PI * 5 * t);
      return 0.6 * Math.sin(ph) + 0.25 * Math.sin(2 * ph + 0.4) + 0.15 * Math.sin(3 * ph + 1.1) + 0.1 * Math.sin(7 * ph);
    } }
  };

  function initSound() {
    var canvas = $('bb-sound-canvas');
    if (!canvas || !window.SimKit) return;
    var bitsIn = $('bb-sound-bits');
    var rateIn = $('bb-sound-rate');
    var wave = 'tone';
    var view = SimKit.canvas2d(canvas, { height: 300, onResize: function () { draw(); } });
    var AMP = 0.9;

    function draw() {
      if (!view) return;
      var ctx = view.ctx, w = view.width, h = view.height;
      var bits = Number(bitsIn.value), rate = RATES[Number(rateIn.value)];
      var spec = WAVES[wave];
      var padL = 46, padR = 12, padT = 16, padB = 26;
      var pw = w - padL - padR, ph = h - padT - padB;
      var X = function (t) { return padL + t / spec.window * pw; };
      var Y = function (v) { return padT + (1 - (v + 1) / 2) * ph; };
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      var lv = B.levels(bits);
      ctx.font = '700 10px ' + MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      if (lv <= 64) {
        for (var k = 0; k < lv; k++) {
          var v = k / (lv - 1) * 2 - 1;
          ctx.strokeStyle = 'rgba(148,163,184,' + (lv <= 16 ? 0.28 : 0.12) + ')';
          ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(w - padR, Y(v)); ctx.stroke();
          if (lv <= 16) {
            ctx.fillStyle = '#94a3b8';
            var label = k.toString(2);
            while (label.length < bits) label = '0' + label;
            ctx.fillText(label, padL - 6, Y(v));
          }
        }
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(commas(lv), padL - 6, padT + 6);
        ctx.fillText('levels', padL - 6, padT + 18);
      }
      // smooth original
      ctx.strokeStyle = 'rgba(203,213,225,.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var px = 0; px <= pw; px++) {
        var t = px / pw * spec.window;
        var y = Y(AMP * spec.f(t));
        if (px) ctx.lineTo(padL + px, y); else ctx.moveTo(padL + px, y);
      }
      ctx.stroke();
      // samples
      var count = Math.floor(spec.window * rate);
      var dense = pw / Math.max(1, count) < 4;
      var mid = Math.floor(count / 2);
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var i = 0; i <= count; i++) {
        var ts = i / rate;
        var q = B.quantizeSigned(AMP * spec.f(ts), bits);
        var x0 = X(ts), x1 = Math.min(X((i + 1) / rate), w - padR);
        if (i) ctx.lineTo(x0, Y(q)); else ctx.moveTo(x0, Y(q));
        ctx.lineTo(x1, Y(q));
      }
      ctx.stroke();
      for (var j = 0; j <= count; j++) {
        var tj = j / rate, real = AMP * spec.f(tj), qj = B.quantizeSigned(real, bits);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = dense ? 1 : 2;
        ctx.beginPath(); ctx.moveTo(X(tj), Y(real)); ctx.lineTo(X(tj), Y(qj)); ctx.stroke();
        if (!dense) {
          ctx.fillStyle = j === mid ? '#fbbf24' : '#f9a8d4';
          ctx.beginPath(); ctx.arc(X(tj), Y(qj), j === mid ? 5 : 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText((spec.window * 1000).toFixed(0) + ' ms of sound · ' + (count + 1) + ' samples · ', padL, h - 8);
      var used = ctx.measureText((spec.window * 1000).toFixed(0) + ' ms of sound · ' + (count + 1) + ' samples · ').width;
      ctx.fillStyle = '#f87171';
      ctx.fillText('red = rounding error', padL + used, h - 8);
      // readouts
      var sample = B.code((AMP * spec.f(mid / rate) + 1) / 2, bits).toString(2);
      while (sample.length < bits) sample = '0' + sample;
      $('bb-sound-code').textContent = sample;
      $('bb-sound-snr').textContent = '≈ ' + Math.round(B.snrDb(bits)) + ' dB';
      $('bb-sound-rate-bits').textContent = B.formatBits(B.audioBitRate(rate, bits, 1));
    }

    function labels() {
      var bits = Number(bitsIn.value);
      $('bb-sound-bits-out').textContent = bits + (bits === 1 ? ' bit' : ' bits') + ' = ' + commas(B.levels(bits)) + ' levels';
      $('bb-sound-rate-out').textContent = commas(RATES[Number(rateIn.value)]) + ' Hz (samples per second)';
      draw();
    }
    bitsIn.addEventListener('input', labels);
    rateIn.addEventListener('input', labels);
    document.querySelectorAll('[data-sound-wave]').forEach(function (btn) {
      btn.addEventListener('click', function () { wave = btn.dataset.soundWave; pressGroup('[data-sound-wave]', btn); draw(); });
    });

    var actx = null;
    var playing = null;
    function play(digital) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      if (playing) { try { playing.stop(); } catch (e) { /* already stopped */ } }
      var sr = actx.sampleRate, dur = 1.6, n = Math.floor(sr * dur);
      var buf = actx.createBuffer(1, n, sr);
      var data = buf.getChannelData(0);
      var bits = Number(bitsIn.value), rate = RATES[Number(rateIn.value)], f = WAVES[wave].f;
      for (var i = 0; i < n; i++) {
        var t = i / sr, v;
        if (digital) {
          var held = Math.floor(t * rate) / rate;
          v = B.quantizeSigned(AMP * f(held), bits);
        } else v = AMP * f(t);
        var env = Math.min(1, t / 0.03, (dur - t) / 0.08);
        data[i] = v * env * 0.2;
      }
      var node = actx.createBufferSource();
      node.buffer = buf;
      node.connect(actx.destination);
      node.start();
      playing = node;
    }
    $('bb-sound-play').addEventListener('click', function () { play(true); });
    $('bb-sound-play-orig').addEventListener('click', function () { play(false); });
    labels();
  }

  /* ───────────────────────── Bit rate ───────────────────────── */
  var AUDIO_PRESETS = [
    { label: '📞 Phone call', rate: 8000, bits: 8, ch: 1 },
    { label: '🕹️ Retro game', rate: 22050, bits: 8, ch: 1 },
    { label: '💿 CD', rate: 44100, bits: 16, ch: 2 },
    { label: '🎚️ Studio', rate: 96000, bits: 24, ch: 2 },
    { label: '🎞️ Cinema surround', rate: 48000, bits: 24, ch: 6 }
  ];
  var VIDEO_PRESETS = [
    { label: '📺 Retro console', res: '320×240', bpp: 8, fps: 30 },
    { label: '📀 DVD', res: '720×480', bpp: 24, fps: 30 },
    { label: '🖥️ HD 1080p', res: '1920×1080', bpp: 24, fps: 30 },
    { label: '🎮 4K gaming', res: '3840×2160', bpp: 30, fps: 60 }
  ];
  var REAL_STREAMS = [
    { label: '📞 Phone call', bps: 64e3, c: '#0891b2' },
    { label: '🎵 MP3 song (compressed)', bps: 128e3, c: '#7c3aed' },
    { label: '🎧 Music app, top quality (compressed)', bps: 320e3, c: '#7c3aed' },
    { label: '💿 CD audio', bps: 1411200, c: '#0891b2' },
    { label: '🎚️ Studio 96 kHz / 24-bit', bps: 4608e3, c: '#0891b2' },
    { label: '▶️ HD video stream ≈ (compressed)', bps: 8e6, c: '#7c3aed' },
    { label: '🎬 4K movie stream ≈ (compressed)', bps: 15e6, c: '#7c3aed' },
    { label: '🖥️ Raw HD 1080p, 30 fps', bps: 1920 * 1080 * 24 * 30, c: '#dc2626' },
    { label: '🎮 Raw 4K, 60 fps, 10-bit colour', bps: 3840 * 2160 * 30 * 60, c: '#dc2626' }
  ];
  var LOG_MIN = 3, LOG_MAX = 11;

  function initBitRate() {
    var formula = $('bb-rate-formula');
    if (!formula) return;
    var kind = 'audio';
    var state = { rate: 44100, bits: 16, ch: 2, res: '1920×1080', bpp: 24, fps: 30 };
    var current = 0;

    function opts(list, val, fmt) {
      return list.map(function (x) { return '<option value="' + x + '"' + (String(x) === String(val) ? ' selected' : '') + '>' + (fmt ? fmt(x) : x) + '</option>'; }).join('');
    }
    function buildFormula() {
      if (kind === 'audio') {
        formula.innerHTML =
          '<label>Sample rate (Hz)<select data-k="rate">' + opts([8000, 11025, 22050, 44100, 48000, 96000, 192000], state.rate, commas) + '</select></label><span class="op">×</span>' +
          '<label>Bit depth<select data-k="bits">' + opts([8, 16, 24, 32], state.bits) + '</select></label><span class="op">×</span>' +
          '<label>Channels<select data-k="ch">' + opts([1, 2, 6, 8], state.ch, function (c) { return c + (c === 1 ? ' (mono)' : c === 2 ? ' (stereo)' : c === 6 ? ' (5.1)' : ' (7.1)'); }) + '</select></label>' +
          '<span class="op">=</span><output id="bb-rate-calc"></output>';
      } else {
        formula.innerHTML =
          '<label>Pixels per frame<select data-k="res">' + opts(['320×240', '720×480', '1280×720', '1920×1080', '3840×2160'], state.res) + '</select></label><span class="op">×</span>' +
          '<label>Bits per pixel<select data-k="bpp">' + opts([1, 8, 16, 24, 30], state.bpp) + '</select></label><span class="op">×</span>' +
          '<label>Frames per second<select data-k="fps">' + opts([24, 30, 60, 120], state.fps) + '</select></label>' +
          '<span class="op">=</span><output id="bb-rate-calc"></output>';
      }
      formula.querySelectorAll('select').forEach(function (sel) {
        sel.addEventListener('change', function () {
          state[sel.dataset.k] = sel.dataset.k === 'res' ? sel.value : Number(sel.value);
          markPreset(-1);
          update();
        });
      });
    }
    function presetButtons() {
      var list = kind === 'audio' ? AUDIO_PRESETS : VIDEO_PRESETS;
      $('bb-rate-presets').innerHTML = list.map(function (p, i) {
        return '<button type="button" class="bb-btn" data-rate-preset="' + i + '" aria-pressed="false">' + p.label + '</button>';
      }).join('');
      $('bb-rate-presets').querySelectorAll('[data-rate-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = list[Number(btn.dataset.ratePreset)];
          if (kind === 'audio') { state.rate = p.rate; state.bits = p.bits; state.ch = p.ch; }
          else { state.res = p.res; state.bpp = p.bpp; state.fps = p.fps; }
          buildFormula();
          markPreset(Number(btn.dataset.ratePreset));
          update();
        });
      });
    }
    function markPreset(i) {
      $('bb-rate-presets').querySelectorAll('[data-rate-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(Number(b.dataset.ratePreset) === i));
      });
    }
    function bps() {
      if (kind === 'audio') return B.audioBitRate(state.rate, state.bits, state.ch);
      var wh = state.res.split('×').map(Number);
      return B.videoBitRate(wh[0], wh[1], state.bpp, state.fps);
    }
    function logPct(v) { return Math.max(0, Math.min(100, (Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN) * 100)); }
    function chart(you) {
      var rows = REAL_STREAMS.concat([{ label: '⭐ Your stream', bps: you, c: '#059669', you: true }]).sort(function (a, b) { return a.bps - b.bps; });
      var ticks = [];
      for (var e = LOG_MIN; e <= LOG_MAX; e++) ticks.push('<span>' + B.formatBits(Math.pow(10, e)).replace(' ', '') + '</span>');
      $('bb-rate-chart').innerHTML = rows.map(function (r) {
        return '<div class="bb-rate-row' + (r.you ? ' is-you' : '') + '" role="listitem"><span>' + r.label + '</span>' +
          '<span class="bar"><i style="width:' + logPct(r.bps) + '%;--c:' + r.c + '"></i></span><b>' + B.formatBits(r.bps) + '</b></div>';
      }).join('') + '<div class="bb-rate-axis" aria-hidden="true"><span></span><div>' + ticks.join('') + '</div><span></span></div>';
    }
    function update() {
      var v = bps();
      current = v;
      var calc = $('bb-rate-calc');
      if (calc) calc.textContent = commas(v) + ' bits/s';
      $('bb-rate-out').textContent = B.formatBits(v);
      $('bb-rate-minute').textContent = B.formatBytes(v * 60 / 8);
      $('bb-rate-song').textContent = B.formatBytes(v * 180 / 8);
      chart(v);
      pipeNote();
    }

    document.querySelectorAll('[data-rate-kind]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        kind = btn.dataset.rateKind;
        pressGroup('[data-rate-kind]', btn);
        presetButtons();
        buildFormula();
        update();
      });
    });

    /* The pipe: glowing bits stream left to right. Density grows with log(bit rate), so
       every bit drawn stands for many real bits; the note says how many. */
    var pipe = $('bb-pipe');
    var pv = null, bitsOnScreen = [], spawnAcc = 0, glyphRate = 20;
    function glyphsPerSecond(v) { return 6 + (Math.max(LOG_MIN, Math.min(LOG_MAX, Math.log10(v))) - LOG_MIN) / (LOG_MAX - LOG_MIN) * 220; }
    function pipeNote() {
      glyphRate = glyphsPerSecond(current);
      var each = current / glyphRate;
      $('bb-pipe-note').textContent = 'Every glowing digit in the pipe stands for about ' + (each >= 1e3 ? B.formatBits(each).replace('bps', 'bits') : Math.round(each) + ' bits') + '. Real bits move far too fast to see.';
    }
    if (pipe && window.SimKit) {
      pv = SimKit.canvas2d(pipe, { height: 120 });
      var seed = 7;
      var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var drawPipe = function (dt) {
        var ctx = pv.ctx, w = pv.width, h = pv.height;
        var top = 26, bot = h - 26;
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
        var g = ctx.createLinearGradient(0, top, 0, bot);
        g.addColorStop(0, '#1e293b'); g.addColorStop(0.5, '#273449'); g.addColorStop(1, '#1e293b');
        ctx.fillStyle = g; ctx.fillRect(0, top, w, bot - top);
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, top); ctx.moveTo(0, bot); ctx.lineTo(w, bot); ctx.stroke();
        var speed = w / 2.2;
        spawnAcc += dt * glyphRate;
        while (spawnAcc >= 1 && bitsOnScreen.length < 900) {
          spawnAcc -= 1;
          bitsOnScreen.push({ x: -10 - rnd() * 20, y: top + 10 + rnd() * (bot - top - 20), v: rnd() < 0.5 ? 0 : 1 });
        }
        ctx.font = '800 13px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (var i = bitsOnScreen.length - 1; i >= 0; i--) {
          var b = bitsOnScreen[i];
          b.x += speed * dt;
          if (b.x > w + 10) { bitsOnScreen.splice(i, 1); continue; }
          ctx.fillStyle = b.v ? '#34d399' : '#38bdf8';
          ctx.fillText(String(b.v), b.x, b.y);
        }
        ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px ' + MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('1 second of stream →', 10, 16);
        ctx.textAlign = 'right';
        ctx.fillText(B.formatBits(current), w - 10, 16);
      };
      if (reduceMotion) {
        drawPipe(0);
        for (var s = 0; s < 120; s++) drawPipe(1 / 30);
      } else {
        SimKit.loop(function (dt) { drawPipe(Math.min(dt, 0.05)); }, { el: SimKit.stage(pipe) });
      }
    }

    presetButtons();
    buildFormula();
    markPreset(2);
    update();
  }

  /* ───────────────────────── Logic gates ───────────────────────── */
  var GATE_DESC = {
    AND: 'AND gate: outputs 1 only when BOTH input A AND input B are 1, like two switches wired one after the other (in series).',
    OR: 'OR gate: outputs 1 when EITHER input A OR input B (or both) is 1, like two switches wired side by side (in parallel).',
    XOR: 'XOR (exclusive OR) gate: outputs 1 only when input A and input B are DIFFERENT. If both are 1, it outputs 0!',
    NOT: 'NOT gate (inverter): it has one input and flips it. 0 becomes 1 and 1 becomes 0. The little circle on its tip means "not".',
    NAND: 'NAND (NOT-AND) gate: the opposite of AND. Outputs 0 only when both inputs are 1. Any computer chip can be built from NAND gates alone!',
    NOR: 'NOR (NOT-OR) gate: the opposite of OR. Outputs 1 only when both inputs are 0. The Apollo Guidance Computer was built entirely from NOR gates.',
    ADDER: 'Half-adder: an XOR gate makes the Sum bit and an AND gate makes the Carry bit, so two switches can add 1 + 1 = 10 in binary.'
  };
  var SWITCH_NOTE = {
    AND: 'Two switches in a row: current only reaches the lamp if A and B are both pressed closed.',
    OR: 'Two paths side by side: closing either switch gives the current a way through.',
    XOR: 'This is how a hallway light works with a switch at each end: flipping either one changes the lamp. The lamp lights when the two switches point different ways.',
    NOT: 'A push-to-break switch: it is closed until you press it (A = 1), so pressing it turns the lamp off.',
    NAND: 'Two push-to-break switches side by side: the lamp only goes dark when both are pressed open.',
    NOR: 'Two push-to-break switches in a row: pressing either one breaks the circuit.',
    ADDER: 'The half-adder is the hallway (XOR) circuit for the Sum lamp next to the series (AND) circuit for the Carry lamp.'
  };
  var OFF = '#475569', ON_A = '#38bdf8', ON_OUT = '#10b981';

  function gateShape(type, stroke) {
    var body = '';
    var out = 105;
    var fill = 'fill="#1e293b" stroke="' + stroke + '" stroke-width="3" stroke-linejoin="round"';
    var orPath = 'M-5 0 Q45 0 110 50 Q45 100 -5 100 Q25 50 -5 0 Z';
    var andPath = 'M0 0 H55 A50 50 0 0 1 55 100 H0 Z';
    if (type === 'AND' || type === 'NAND') body = '<path d="' + andPath + '" ' + fill + '/>';
    if (type === 'OR' || type === 'NOR' || type === 'XOR') { body = '<path d="' + orPath + '" ' + fill + '/>'; out = 110; }
    if (type === 'XOR') body += '<path d="M-17 0 Q13 50 -17 100" fill="none" stroke="' + stroke + '" stroke-width="3"/>';
    if (type === 'NOT') { body = '<path d="M5 5 L95 50 L5 95 Z" ' + fill + '/><circle cx="102" cy="50" r="7" ' + fill + '/>'; out = 109; }
    if (type === 'NAND') { body += '<circle cx="112" cy="50" r="7" ' + fill + '/>'; out = 119; }
    if (type === 'NOR') { body += '<circle cx="117" cy="50" r="7" ' + fill + '/>'; out = 124; }
    return { svg: body, out: out };
  }
  function wire(d, on, color, width) {
    var c = on ? (color || ON_A) : OFF;
    var w = width || 6;
    return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      (on ? '<path class="bb-flow" d="' + d + '" fill="none" stroke="#f8fafc" stroke-opacity=".7" stroke-width="' + Math.max(1.5, w / 3) + '" stroke-linecap="round"/>' : '');
  }
  function txt(x, y, s, color, size, anchor) {
    return '<text x="' + x + '" y="' + y + '" fill="' + (color || '#cbd5e1') + '" font-family="' + MONO + '" font-weight="800" font-size="' + (size || 13) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>';
  }
  function lamp(x, y, on, label) {
    return (on ? '<circle cx="' + x + '" cy="' + y + '" r="24" fill="#10b981" opacity=".25"/>' : '') +
      '<circle cx="' + x + '" cy="' + y + '" r="14" fill="' + (on ? '#34d399' : '#1e293b') + '" stroke="#cbd5e1" stroke-width="2"/>' +
      (label ? txt(x, y + 32, label, on ? '#34d399' : '#94a3b8', 11, 'middle') : '');
  }

  // Switch-circuit pieces (viewBox 460 × 170): battery on the left, lamp on the right.
  function sw(x, y, input, closed, nc) {
    var lever = closed ? 'M' + x + ' ' + y + ' L' + (x + 50) + ' ' + y : 'M' + x + ' ' + y + ' L' + (x + 44) + ' ' + (y - 22);
    return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#e2e8f0"/><circle cx="' + (x + 50) + '" cy="' + y + '" r="4" fill="#e2e8f0"/>' +
      '<path d="' + lever + '" stroke="' + (closed ? '#fbbf24' : '#94a3b8') + '" stroke-width="4" stroke-linecap="round"/>' +
      txt(x + 25, y + 20, input + (nc ? ' (push to break)' : ''), '#cbd5e1', 10, 'middle');
  }
  function battery(lit) {
    return wire('M30 40 V82', lit, '#fbbf24', 4) + wire('M30 108 V150', lit, '#fbbf24', 4) +
      '<path d="M14 84 H46" stroke="#e2e8f0" stroke-width="4"/><path d="M22 94 H38" stroke="#e2e8f0" stroke-width="4"/>' +
      '<path d="M14 100 H46" stroke="#e2e8f0" stroke-width="4"/><path d="M22 108 H38" stroke="#e2e8f0" stroke-width="4"/>' +
      txt(52, 90, '+', '#94a3b8', 12);
  }
  function lampAndReturn(lit) {
    return wire('M400 40 V77', lit, '#fbbf24', 4) + wire('M400 113 V150 H30', lit, '#fbbf24', 4) + lamp(400, 95, lit);
  }
  function switchCircuit(type, a, b) {
    var out = B.logic(type, a, b);
    var Y = '#fbbf24';
    var s = '';
    if (type === 'AND' || type === 'NOR') {
      var c1 = type === 'AND' ? a === 1 : a === 0;
      var c2 = type === 'AND' ? b === 1 : b === 0;
      s += wire('M30 40 H140', out, Y, 4) + sw(140, 40, 'A', c1, type === 'NOR') + wire('M190 40 H250', out, Y, 4) +
        sw(250, 40, 'B', c2, type === 'NOR') + wire('M300 40 H400', out, Y, 4);
    } else if (type === 'OR' || type === 'NAND') {
      var p1 = type === 'OR' ? a === 1 : a === 0;
      var p2 = type === 'OR' ? b === 1 : b === 0;
      s += wire('M30 40 H110', out, Y, 4) + wire('M110 40 V100', p2, Y, 4) +
        wire('M110 40 H170', p1, Y, 4) + sw(170, 40, 'A', p1, type === 'NAND') + wire('M220 40 H300', p1, Y, 4) +
        wire('M110 100 H170', p2, Y, 4) + sw(170, 100, 'B', p2, type === 'NAND') + wire('M220 100 H300 V40', p2, Y, 4) +
        wire('M300 40 H400', out, Y, 4);
    } else if (type === 'NOT') {
      s += wire('M30 40 H200', out, Y, 4) + sw(200, 40, 'A', a === 0, true) + wire('M250 40 H400', out, Y, 4);
    } else if (type === 'XOR') {
      // Hallway (two-way) switches with crossed travellers.
      var t1 = a === 0 && b === 1, t2 = a === 1 && b === 0;
      s += wire('M30 40 H130 V95', out, Y, 4) + wire('M340 95 V40 H400', out, Y, 4) +
        wire('M180 60 L290 130', t1, Y, 4) + wire('M180 130 L290 60', t2, Y, 4) +
        '<circle cx="130" cy="95" r="4" fill="#e2e8f0"/><circle cx="180" cy="60" r="4" fill="#e2e8f0"/><circle cx="180" cy="130" r="4" fill="#e2e8f0"/>' +
        '<path d="M130 95 L' + (a ? '176 128' : '176 62') + '" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="340" cy="95" r="4" fill="#e2e8f0"/><circle cx="290" cy="60" r="4" fill="#e2e8f0"/><circle cx="290" cy="130" r="4" fill="#e2e8f0"/>' +
        '<path d="M340 95 L' + (b ? '294 128' : '294 62') + '" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>' +
        txt(120, 118, 'A', '#cbd5e1', 11, 'middle') + txt(352, 118, 'B', '#cbd5e1', 11, 'middle') +
        txt(235, 160, 'up = 0 · down = 1', '#94a3b8', 10, 'middle');
    }
    return battery(out) + s + lampAndReturn(out);
  }

  function initGates() {
    var svg = $('bb-gate-svg');
    if (!svg) return;
    var swSvg = $('bb-gate-switch');
    var btnA = $('bb-in-a'), btnB = $('bb-in-b');
    var result = $('bb-gate-Result'), desc = $('bb-gate-desc'), table = $('bb-truth-table');
    var mode = 'AND', a = 0, b = 0;

    function single() {
      var out = B.logic(mode, a, b);
      var shape = gateShape(mode, out ? '#34d399' : '#38bdf8');
      var gx = 180, gy = 45;
      var outX = gx + shape.out;
      var s = '';
      if (mode === 'NOT') {
        s += wire('M35 95 H' + (gx + 10), a) + txt(40, 82, 'Input A = ' + a);
      } else {
        s += wire('M35 65 H' + (gx + 12), a) + wire('M35 125 H' + (gx + 12), b) +
          txt(40, 52, 'Input A = ' + a) + txt(40, 152, 'Input B = ' + b);
      }
      s += '<g transform="translate(' + gx + ' ' + gy + ')">' + shape.svg + '</g>' +
        txt(gx + 40, gy + 56, mode, '#f8fafc', 14, 'middle') +
        wire('M' + outX + ' 95 H406', out, ON_OUT) + lamp(420, 95, out) +
        txt(345, 75, 'OUT = ' + out, out ? '#34d399' : '#94a3b8', 14);
      svg.innerHTML = s;
      result.textContent = 'Output = ' + out;
      svg.setAttribute('aria-label', mode + ' gate: A = ' + a + (mode === 'NOT' ? '' : ', B = ' + b) + ', output ' + out);
    }
    function adder() {
      var sum = a ^ b, carry = a & b;
      var x = gateShape('XOR', sum ? '#34d399' : '#38bdf8');
      var n = gateShape('AND', carry ? '#fbbf24' : '#f59e0b');
      var k = 0.55;
      svg.innerHTML =
        wire('M30 31 H195', a, ON_A, 5) + wire('M90 31 V116 H195', a, ON_A, 4) + '<circle cx="90" cy="31" r="5" fill="' + (a ? ON_A : OFF) + '"/>' +
        wire('M30 149 H195', b, ON_A, 5) + wire('M130 149 V64 H195', b, ON_A, 4) + '<circle cx="130" cy="149" r="5" fill="' + (b ? ON_A : OFF) + '"/>' +
        '<g transform="translate(200 20) scale(' + k + ')">' + x.svg + '</g>' +
        '<g transform="translate(200 105) scale(' + k + ')">' + n.svg + '</g>' +
        txt(222, 51, 'XOR', '#f8fafc', 10, 'middle') + txt(220, 136, 'AND', '#f8fafc', 10, 'middle') +
        wire('M' + (200 + x.out * k) + ' 47.5 H392', sum, ON_OUT, 5) + lamp(404, 47.5, sum) +
        wire('M' + (200 + n.out * k) + ' 132.5 H392', carry, '#fbbf24', 5) + lamp(404, 132.5, carry) +
        txt(36, 22, 'A = ' + a, '#cbd5e1', 12) + txt(36, 172, 'B = ' + b, '#cbd5e1', 12) +
        txt(300, 38, 'SUM = ' + sum, '#34d399', 12) + txt(290, 123, 'CARRY = ' + carry, '#fbbf24', 12);
      result.textContent = a + ' + ' + b + ' = ' + carry + '' + sum + '₂ (decimal ' + (a + b) + ')';
      svg.setAttribute('aria-label', 'Half-adder: ' + a + ' plus ' + b + ' gives carry ' + carry + ' and sum ' + sum);
    }
    function truth() {
      var rows = mode === 'NOT' ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
      var head, body;
      if (mode === 'ADDER') {
        head = '<tr><th>A</th><th>B</th><th>Carry (AND)</th><th>Sum (XOR)</th><th>A + B</th></tr>';
        body = rows.map(function (r) {
          var cur = r[0] === a && r[1] === b ? ' class="is-current"' : '';
          return '<tr' + cur + '><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (r[0] & r[1]) + '</td><td>' + (r[0] ^ r[1]) + '</td><td><code>' + (r[0] & r[1]) + (r[0] ^ r[1]) + '₂</code> (' + (r[0] + r[1]) + ')</td></tr>';
        }).join('');
      } else if (mode === 'NOT') {
        head = '<tr><th>Input A</th><th>NOT Output</th></tr>';
        body = rows.map(function (r) {
          return '<tr' + (r[0] === a ? ' class="is-current"' : '') + '><td>' + r[0] + '</td><td>' + B.logic('NOT', r[0]) + '</td></tr>';
        }).join('');
      } else {
        head = '<tr><th>Input A</th><th>Input B</th><th>' + mode + ' Output</th></tr>';
        body = rows.map(function (r) {
          var cur = r[0] === a && r[1] === b ? ' class="is-current"' : '';
          return '<tr' + cur + '><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + B.logic(mode, r[0], r[1]) + '</td></tr>';
        }).join('');
      }
      table.querySelector('thead').innerHTML = head;
      table.querySelector('tbody').innerHTML = body;
    }
    function render() {
      btnA.setAttribute('aria-pressed', String(Boolean(a)));
      btnB.setAttribute('aria-pressed', String(Boolean(b)));
      btnA.textContent = 'Input A = ' + a;
      btnB.textContent = mode === 'NOT' ? 'Input B (not used)' : 'Input B = ' + b;
      btnB.disabled = mode === 'NOT';
      desc.textContent = GATE_DESC[mode];
      if (mode === 'ADDER') adder(); else single();
      truth();
      if (swSvg) {
        swSvg.setAttribute('viewBox', mode === 'ADDER' ? '0 0 460 122' : '0 0 460 170');
        if (mode === 'ADDER') {
          swSvg.innerHTML = '<g transform="translate(0 30) scale(.5)">' + switchCircuit('XOR', a, b) + '</g>' +
            '<g transform="translate(230 30) scale(.5)">' + switchCircuit('AND', a, b) + '</g>' +
            txt(115, 20, 'SUM (XOR)', '#34d399', 11, 'middle') + txt(345, 20, 'CARRY (AND)', '#fbbf24', 11, 'middle');
        } else {
          swSvg.innerHTML = switchCircuit(mode, a, b);
        }
        $('bb-gate-switch-note').textContent = SWITCH_NOTE[mode];
      }
    }
    btnA.addEventListener('click', function () { a ^= 1; render(); });
    btnB.addEventListener('click', function () { if (mode !== 'NOT') { b ^= 1; render(); } });
    document.querySelectorAll('[data-gate]').forEach(function (btn) {
      btn.addEventListener('click', function () { mode = btn.dataset.gate; pressGroup('[data-gate]', btn); render(); });
    });
    render();
  }

  function boot() {
    initBit();
    initDoubling();
    initByte();
    initDepth();
    initSound();
    initBitRate();
    initGates();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}());

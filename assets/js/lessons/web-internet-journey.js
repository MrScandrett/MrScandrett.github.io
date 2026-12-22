/*
 * Interactive Internet Journey Panorama for lessons/web-design/web-how-the-web-works.html
 *
 * Parallel in craft and structure to the Power Grid panorama in
 * lessons/physics/electricity-and-magnetism/what-is-electricity.html:
 *  - A pannable twilight-to-home cutaway world (W = 2800, H = 560)
 *  - 7 clickable stages: Data center → Backbone & IXP → Undersea fiber →
 *    Landing & ISP → Street node → Modem & Wi-Fi → Your devices
 *  - Live two-way request/reply packet animation that switches physics across
 *    every boundary: laser light (fiber), electrical pulses (copper/coax/Ethernet),
 *    and radio waves (Wi-Fi, 5G tower, LEO satellite in orbit!)
 *  - Companion telemetry profile canvas (link bandwidth on a log scale + step ratios
 *    + cumulative latency)
 *  - Home connection & distance latency breakdown calculator
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  var MONO = '"JetBrains Mono", ui-monospace, monospace';
  var reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function strokePoints(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  function text(ctx, str, x, y, size, color, opts) {
    opts = opts || {};
    ctx.font = (opts.weight || 700) + ' ' + size + 'px ' + (opts.font || FONT);
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = opts.baseline || 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function tag(ctx, str, x, y, opts) {
    opts = opts || {};
    var size = opts.size || 12;
    ctx.font = '800 ' + size + 'px ' + (opts.font || FONT);
    var w = ctx.measureText(str).width + size * 1.25;
    var h = size * 1.75;
    var left = opts.align === 'left' ? x : opts.align === 'right' ? x - w : x - w / 2;
    roundRect(ctx, left, y - h / 2, w, h, h / 2);
    ctx.fillStyle = opts.bg || 'rgba(8,15,30,0.84)';
    ctx.fill();
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = opts.color || '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, left + w / 2, y + 0.5);
    return { x: left, y: y - h / 2, w: w, h: h };
  }

  function quadPoint(p0, p1, p2, t) {
    var u = 1 - t;
    return [
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
    ];
  }

  function polyLen(pts) {
    var sum = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      sum += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    }
    return sum;
  }

  function polyPoint(pts, t) {
    t = clamp(t, 0, 1);
    var total = polyLen(pts);
    var d = t * total;
    for (var i = 0; i < pts.length - 1; i++) {
      var seg = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      if (d <= seg || i === pts.length - 2) {
        var u = seg > 0 ? d / seg : 0;
        return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)];
      }
      d -= seg;
    }
    return pts[0];
  }

  function formatSpeed(mbps) {
    if (mbps >= 1000) {
      var g = mbps / 1000;
      return (g >= 10 ? Math.round(g) : g.toFixed(1).replace(/\.0$/, '')) + ' Gbps';
    }
    return Math.round(mbps) + ' Mbps';
  }

  function formatMs(ms) {
    return ms < 10 ? ms.toFixed(1) + ' ms' : Math.round(ms) + ' ms';
  }

  /* ── Physical link profiles (last mile & distance) ── */
  var LAST_MILE = {
    fiber: {
      id: 'fiber', label: 'Fiber (FTTH)', short: 'Fiber',
      streetLabel: '10 Gbps', homeLabel: '1 Gbps',
      medium: 'Laser light in glass fiber',
      downMbps: 1000, addedMs: 2, wireColor: '#22c55e',
      verdict: 'Glass fiber brings laser pulses all the way to the wall of your home. Almost zero extra delay and symmetric upload/download speeds.'
    },
    cable: {
      id: 'cable', label: 'Cable (Coax)', short: 'Cable',
      streetLabel: '2 Gbps', homeLabel: '300 Mbps',
      medium: 'Radio-frequency signals on copper coax',
      downMbps: 300, addedMs: 12, wireColor: '#f59e0b',
      verdict: 'Fiber stops at the green street node. A shielded copper coaxial cable finishes the trip, adding a little delay and sharing bandwidth with neighbors.'
    },
    dsl: {
      id: 'dsl', label: 'DSL (Phone)', short: 'DSL',
      streetLabel: '1 Gbps', homeLabel: '50 Mbps',
      medium: 'Electrical pulses on twisted copper phone wire',
      downMbps: 50, addedMs: 26, wireColor: '#ea580c',
      verdict: 'Old telephone copper wires were built for voices, not 4K video. Electrical noise slows speeds down the farther you live from the street node.'
    },
    fiveg: {
      id: 'fiveg', label: '5G Home', short: '5G',
      streetLabel: '5 Gbps', homeLabel: '250 Mbps',
      medium: 'Radio waves from neighborhood 5G tower',
      downMbps: 250, addedMs: 18, wireColor: '#a855f7',
      verdict: 'Fiber feeds the nearby cell tower, which beams high-frequency radio waves through the air to a window receiver or straight to your phone.'
    },
    satellite: {
      id: 'satellite', label: 'Satellite (LEO)', short: 'Satellite',
      streetLabel: '10 Gbps', homeLabel: '150 Mbps',
      medium: 'Microwaves beamed up to orbiting satellite (~550 km)',
      downMbps: 150, addedMs: 36, wireColor: '#38bdf8',
      verdict: 'Instead of digging wires to your street, your dish shoots microwaves up to a low-Earth-orbit satellite and back down to a ground gateway. (Geostationary satellites sit ~36,000 km up and add ~600 ms!)'
    }
  };

  var DISTANCES = {
    local: { id: 'local', label: 'Same region (~500 km)', km: 500, propMs: 5, ispMs: 5 },
    country: { id: 'country', label: 'Cross-country (~4,000 km)', km: 4000, propMs: 40, ispMs: 10 },
    ocean: { id: 'ocean', label: 'Across ocean (~6,500 km)', km: 6500, propMs: 65, ispMs: 14 }
  };

  var DEVICES = {
    pc: { id: 'pc', label: 'PC (Ethernet)', medium: 'Electrical pulses on Cat6 cable', speedMbps: 1000, wifiMs: 0.4, color: '#38bdf8' },
    tablet: { id: 'tablet', label: 'Tablet (Wi-Fi)', medium: '5 GHz Wi-Fi radio waves', speedMbps: 420, wifiMs: 3.5, color: '#c084fc' },
    phone: { id: 'phone', label: 'Phone', medium: 'Wi-Fi or 5G radio waves', speedMbps: 300, wifiMs: 4.5, color: '#fb7185' }
  };

  var STAGES = [
    {
      name: 'Data center', short: 'Data ctr', x: 215, span: [0, 440], speedMbps: 100000, label: '100 Gbps',
      medium: 'Server chips → laser pulses',
      role: 'Storage & TLS web server',
      purpose: 'Thousands of stacked servers live in chilled halls called data centers. When your request arrives, one server finds index.html, locks it with HTTPS encryption, and hands it off as flashes of laser light. A DNS server nearby answers the name-to-IP question first.'
    },
    {
      name: 'Backbone & IXP', short: 'IXP hub', x: 645, span: [440, 860], speedMbps: 400000, label: '400 Gbps',
      medium: 'Bundled optical fiber (light)',
      role: 'Core routers & peering exchange',
      purpose: 'Giant routers at Internet Exchange Points (IXPs) tie different companies’ networks together. They read only the destination IP address on each packet and blink mirrors/lasers to shunt it onto the fastest highway toward your city.'
    },
    {
      name: 'Undersea fiber', short: 'Sea cable', x: 1125, span: [860, 1410], speedMbps: 200000, label: '200 Gbps',
      medium: 'Laser light in armored glass',
      role: 'Subsea cable & optical repeaters',
      purpose: 'Over 95% of international traffic crosses oceans on the sea floor inside garden-hose-thick cables armored with steel around hair-thin glass strands. Every ~70 km, powered repeaters boost the fading light pulses — traveling at ~200,000 km/s (two-thirds the speed of light in vacuum).'
    },
    {
      name: 'Landing & ISP', short: 'ISP hub', x: 1625, span: [1410, 1840], speedMbps: 100000, label: '100 Gbps',
      medium: 'Optical fiber (split to streets)',
      role: 'Landing station & ISP central office',
      purpose: 'The sea cable comes ashore into a beach landing station and links to your Internet Service Provider (ISP). Their central office breaks the giant citywide river of data into smaller neighborhood streams.'
    },
    {
      name: 'Street node', short: 'Street', x: 2030, span: [1840, 2230], speedMbps: 10000, label: '10 Gbps',
      medium: 'Fiber, coax, phone wire, or 5G',
      role: 'Neighborhood cabinet / cell tower',
      purpose: 'A green cabinet on the sidewalk, a utility pole, or a cell tower serves a single block or neighborhood. This is the "last mile" — the part that most shapes your real download speed and lag.'
    },
    {
      name: 'Modem & Wi-Fi', short: 'Router', x: 2450, span: [2230, 2530], speedMbps: 1000, label: '1 Gbps',
      medium: 'Light/cable → home radio & Ethernet',
      role: 'Modem / ONT + Wi-Fi router',
      purpose: 'The modem (or fiber ONT box) translates the street signal into home Ethernet packets. Your Wi-Fi router then shares one public IP address across every device in the house, broadcasting radio waves through the walls (like light you cannot see).'
    },
    {
      name: 'Your devices', short: 'Devices', x: 2630, span: [2530, 2800], speedMbps: 420, label: '420 Mbps',
      medium: 'Ethernet copper or Wi-Fi/5G radio',
      role: 'PC, tablet & phone browser',
      purpose: 'Your device catches the bits, checks sequence numbers so no packet is missing or out of order, unlocks the HTTPS encryption, reads the HTML/CSS/JS, and paints the web page on screen in under a second.'
    }
  ];

  function initInternetJourney() {
    var canvas = document.getElementById('hw-net-canvas');
    var profile = document.getElementById('hw-net-profile');
    if (!canvas || !window.SimKit) return;

    var stepButtons = Array.prototype.slice.call(document.querySelectorAll('[data-net-step]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.hw-net-stage-card[data-net-stage]'));
    var outSpeed = document.getElementById('hw-net-speed');
    var outMedium = document.getElementById('hw-net-medium');
    var outRole = document.getElementById('hw-net-role');
    var outPurpose = document.getElementById('hw-net-purpose');
    var tourBtn = document.getElementById('hw-net-tour');
    var sendBtn = document.getElementById('hw-net-send');
    var signalsToggle = document.getElementById('hw-net-signals');
    var deviceBtns = Array.prototype.slice.call(document.querySelectorAll('[data-net-device]'));
    var lmBtns = Array.prototype.slice.call(document.querySelectorAll('[data-lastmile]'));
    var distBtns = Array.prototype.slice.call(document.querySelectorAll('[data-distance]'));

    var W = 2800;
    var H = 560;
    var SEA_Y = 398;
    var SEA_X0 = 835;
    var SEA_X1 = 1435;
    var SAT_POS = [2120, 96];

    var state = {
      stage: 0,
      camX: STAGES[0].x,
      targetX: STAGES[0].x,
      showSignals: false,
      lastMile: 'fiber',
      distance: 'ocean',
      device: 'tablet',
      tour: null,
      hover: -1,
      pulse: null // { phase: 'req'|'res', t: 0..1, speed: ... }
    };

    var view = { w: 1, h: 1, s: 1, viewW: 1120 };
    var clockNow = 0;

    function groundY(x) {
      if (x >= SEA_X0 && x <= SEA_X1) {
        var u = (x - SEA_X0) / (SEA_X1 - SEA_X0);
        return SEA_Y + Math.sin(u * Math.PI) * 92;
      }
      return 416 - 14 * Math.sin(x / 310 + 0.5) - 6 * Math.sin(x / 105 + 1.4);
    }

    function computeMetrics() {
      var lm = LAST_MILE[state.lastMile];
      var dist = DISTANCES[state.distance];
      var dev = DEVICES[state.device];
      // If on phone + 5G last mile, phone gets direct 5G wave hop
      var finalSpeed = state.device === 'pc'
        ? Math.min(lm.downMbps, dev.speedMbps)
        : Math.min(lm.downMbps, dev.speedMbps);
      var wifiMs = (state.lastMile === 'fiveg' && state.device === 'phone') ? 1.0 : dev.wifiMs;
      var totalRtt = dist.propMs + dist.ispMs + lm.addedMs + wifiMs;
      // 5 MB file download time (simplified: bytes * 8 bits / Mbps + RTT)
      var transferSec = (5 * 8) / Math.max(1, finalSpeed) + totalRtt / 1000;
      return { lm: lm, dist: dist, dev: dev, finalSpeed: finalSpeed, wifiMs: wifiMs, totalRtt: totalRtt, transferSec: transferSec };
    }

    function stageSpeeds() {
      var m = computeMetrics();
      return [
        100000,
        400000,
        200000,
        100000,
        state.lastMile === 'fiber' || state.lastMile === 'satellite' ? 10000 : state.lastMile === 'cable' ? 2000 : state.lastMile === 'fiveg' ? 5000 : 1000,
        m.lm.downMbps,
        m.finalSpeed
      ];
    }

    function stageLatencies() {
      var m = computeMetrics();
      return [
        1.5,
        m.dist.ispMs * 0.45,
        m.dist.propMs * 0.65,
        m.dist.propMs * 0.35 + m.dist.ispMs * 0.55,
        m.lm.addedMs * 0.6,
        m.lm.addedMs * 0.4,
        m.wifiMs
      ];
    }

    function syncUI() {
      var st = STAGES[state.stage];
      var m = computeMetrics();
      var speeds = stageSpeeds();
      var stageSpeed = formatSpeed(speeds[state.stage]);
      var mediumText = st.medium;
      if (state.stage === 4) mediumText = m.lm.medium;
      if (state.stage === 6) mediumText = m.dev.medium;

      if (outSpeed) outSpeed.textContent = stageSpeed;
      if (outMedium) outMedium.textContent = mediumText;
      if (outRole) outRole.textContent = st.role;
      if (outPurpose) outPurpose.textContent = st.purpose;

      stepButtons.forEach(function (b) {
        var idx = parseInt(b.dataset.netStep, 10);
        var on = idx === state.stage;
        b.setAttribute('aria-pressed', String(on));
        var sm = b.querySelector('small');
        if (sm) sm.textContent = formatSpeed(speeds[idx]);
      });
      cards.forEach(function (card) {
        var idx = parseInt(card.dataset.netStage, 10);
        var on = idx === state.stage;
        card.classList.toggle('is-active', on);
        card.setAttribute('aria-pressed', String(on));
      });
      deviceBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.netDevice === state.device));
      });
      lmBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.lastmile === state.lastMile));
      });
      distBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.distance === state.distance));
      });

      // Last-mile mini-lab readouts
      var set = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val; };
      set('hw-lm-medium', m.lm.medium);
      set('hw-lm-speed', formatSpeed(m.finalSpeed));
      set('hw-lm-ping', formatMs(m.totalRtt));
      set('hw-lm-dl', m.transferSec < 1 ? (m.transferSec * 1000).toFixed(0) + ' ms' : m.transferSec.toFixed(2) + ' s');
      set('hw-lm-verdict', m.lm.verdict + ' (' + m.dev.label + ' final hop adds ~' + formatMs(m.wifiMs) + '.)');

      var sum = m.dist.propMs + m.dist.ispMs + m.lm.addedMs + m.wifiMs;
      var seg = function (id, val) {
        var el = document.getElementById(id);
        if (el) el.style.width = ((val / sum) * 100).toFixed(1) + '%';
      };
      seg('hw-seg-dist', m.dist.propMs);
      seg('hw-seg-isp', m.dist.ispMs);
      seg('hw-seg-lastmile', m.lm.addedMs);
      seg('hw-seg-wifi', m.wifiMs);

      drawProfile();
      if (handle) handle.invalidate();
    }

    function stopTour() {
      if (state.tour) { clearInterval(state.tour); state.tour = null; }
      if (tourBtn) {
        tourBtn.setAttribute('aria-pressed', 'false');
        tourBtn.textContent = '▶ Follow the signal';
      }
    }

    function setStage(idx, fromTour) {
      state.stage = clamp(idx, 0, STAGES.length - 1);
      state.targetX = STAGES[state.stage].x;
      if (!fromTour) stopTour();
      if (reducedMotion) state.camX = state.targetX;
      syncUI();
    }

    function startPacketTrip() {
      stopTour();
      if (reducedMotion) {
        setStage(6);
        return;
      }
      state.pulse = { phase: 'req', t: 0 };
      if (sendBtn) sendBtn.textContent = 'Sending request…';
      // Gently glide toward home first so user sees request depart
      state.targetX = STAGES[6].x;
    }

    stepButtons.forEach(function (b) {
      b.addEventListener('click', function () { setStage(parseInt(b.dataset.netStep, 10)); });
    });
    cards.forEach(function (card) {
      card.addEventListener('click', function () { setStage(parseInt(card.dataset.netStage, 10)); });
    });
    deviceBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.device = b.dataset.netDevice;
        setStage(6);
      });
    });
    lmBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.lastMile = b.dataset.lastmile;
        syncUI();
      });
    });
    distBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.distance = b.dataset.distance;
        syncUI();
      });
    });
    if (tourBtn) {
      tourBtn.addEventListener('click', function () {
        if (state.tour) { stopTour(); return; }
        state.pulse = null;
        if (sendBtn) sendBtn.textContent = '⇄ Send page request';
        setStage(0, true);
        tourBtn.setAttribute('aria-pressed', 'true');
        tourBtn.textContent = '■ Stop tour';
        state.tour = setInterval(function () {
          if (state.stage >= STAGES.length - 1) { stopTour(); return; }
          setStage(state.stage + 1, true);
        }, 3800);
      });
    }
    if (sendBtn) {
      sendBtn.addEventListener('click', startPacketTrip);
    }
    if (signalsToggle) {
      signalsToggle.addEventListener('change', function () {
        state.showSignals = signalsToggle.checked;
        if (handle) handle.invalidate();
      });
    }

    /* ── Companion profile chart (log-scale bandwidth + cumulative latency) ── */
    function drawProfile() {
      if (!profile) return;
      var box = profile.parentElement;
      var cw = Math.max(1, box.clientWidth);
      var ch = 152;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      profile.width = Math.floor(cw * dpr);
      profile.height = Math.floor(ch * dpr);
      profile.style.width = cw + 'px';
      profile.style.height = ch + 'px';
      var ctx = profile.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      var padL = 62;
      var padR = 14;
      var top = 26;
      var bot = ch - 30;
      var speeds = stageSpeeds();
      var lats = stageLatencies();
      var lo = 1.4; // ~25 Mbps
      var hi = 6.15; // ~1.4 Tbps
      function ys(mbps) { return lerp(bot, top, (Math.log10(Math.max(25, mbps)) - lo) / (hi - lo)); }
      var colW = (cw - padL - padR) / STAGES.length;

      ctx.fillStyle = '#0b1323';
      ctx.fillRect(0, 0, cw, ch);

      [100, 1000, 10000, 100000, 1000000].forEach(function (sp) {
        var y = ys(sp);
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        strokePoints(ctx, [[padL, y], [cw - padR, y]]);
        var tickLabel = sp === 1000000 ? '1 Tbps' : formatSpeed(sp);
        text(ctx, tickLabel, padL - 7, y + 3.5, 9.5, '#94a3b8', { align: 'right', weight: 800, font: MONO });
      });

      var chartTitle = cw < 480 ? 'LINK CAPACITY (log scale)' : 'LINK CAPACITY ALONG THE TRIP (log scale · Mbps → Gbps)';
      text(ctx, chartTitle, padL, 15, 10, '#38bdf8', { weight: 800, font: MONO });
      if (cw > 520) {
        var total = lats.reduce(function (a, b) { return a + b; }, 0);
        text(ctx, 'Round-trip: ' + formatMs(total), cw - padR, 15, 10, '#fcd34d', { align: 'right', weight: 800, font: MONO });
      }

      // Active column glow
      ctx.fillStyle = 'rgba(56,189,248,0.14)';
      ctx.fillRect(padL + state.stage * colW, top - 6, colW, bot - top + 12);

      // Step line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      STAGES.forEach(function (st, i) {
        var y = ys(speeds[i]);
        var xA = padL + i * colW + 5;
        var xB = padL + (i + 1) * colW - 5;
        if (i === 0) ctx.moveTo(xA, y); else ctx.lineTo(xA, y);
        ctx.lineTo(xB, y);
      });
      ctx.stroke();

      // Stage labels + transition ratios
      STAGES.forEach(function (st, i) {
        var y = ys(speeds[i]);
        var xc = padL + (i + 0.5) * colW;
        var on = i === state.stage;
        var narrow = colW < 78;
        if (!narrow || on) {
          text(ctx, formatSpeed(speeds[i]), xc, y - 7, on ? 11 : 9.5, on ? '#f8fafc' : '#cbd5e1', { align: 'center', weight: 800, font: MONO });
        }
        text(ctx, narrow ? String(i + 1) : (i + 1) + '. ' + st.short, xc, ch - 10, 10, on ? '#7dd3fc' : '#94a3b8', { align: 'center', weight: on ? 800 : 700 });
        if (i > 0 && speeds[i] !== speeds[i - 1] && colW >= 54) {
          var ratio = speeds[i] / speeds[i - 1];
          if (Math.abs(Math.log10(ratio)) >= 0.25) {
            var lab = ratio > 1 ? '×' + Math.round(ratio) : '÷' + Math.max(2, Math.round(1 / ratio));
            var ym = (y + ys(speeds[i - 1])) / 2;
            tag(ctx, lab, padL + i * colW, ym, { size: 9.5, bg: ratio > 1 ? '#15803d' : '#b45309' });
          }
        }
      });
    }
    if (window.ResizeObserver && profile) {
      new ResizeObserver(function () { drawProfile(); }).observe(profile.parentElement);
    }

    /* ── Deterministic stars & scenery data ── */
    var rnd = seeded(42);
    var stars = [];
    for (var i = 0; i < 150; i++) stars.push([rnd() * W, rnd() * 250, rnd() * 1.4 + 0.3, rnd() * TAU]);

    /* ── Path segments for signals & animated packets ── */
    function buildLinks() {
      var segs = [];
      // 1. Data center → IXP (underground green fiber entering both buildings cleanly)
      segs.push({
        id: 'dc-ixp', kind: 'fiber', color: [34, 211, 238],
        pts: [[245, groundY(245) - 6], [245, groundY(245) + 34], [610, groundY(610) + 34], [610, groundY(610) - 6]]
      });
      // 2. IXP → Shore landing (underground fiber trunk)
      segs.push({
        id: 'ixp-shore', kind: 'fiber', color: [34, 211, 238],
        pts: [[690, groundY(690) - 6], [690, groundY(690) + 34], [790, groundY(790) + 28], [SEA_X0 + 10, SEA_Y + 6]]
      });
      // 3. Undersea cable across ocean floor
      var seaPts = [];
      for (var k = 0; k <= 16; k++) {
        var sx = lerp(SEA_X0 + 10, SEA_X1 - 10, k / 16);
        seaPts.push([sx, groundY(sx) - 4]);
      }
      segs.push({ id: 'subsea', kind: 'subsea', color: [45, 212, 191], pts: seaPts });
      // 4. Shore → Coastal landing station → ISP central office
      segs.push({
        id: 'shore-isp', kind: 'fiber', color: [34, 211, 238],
        pts: [[SEA_X1 - 10, SEA_Y + 6], [1496, groundY(1496) + 32], [1496, groundY(1496) - 6], [1496, groundY(1496) + 32], [1615, groundY(1615) + 32], [1615, groundY(1615) - 6]]
      });
      // 5. ISP → Street node / cabinet / tower
      segs.push({
        id: 'isp-street', kind: 'fiber', color: [34, 211, 238],
        pts: [[1675, groundY(1675) - 6], [1675, groundY(1675) + 34], [2030, groundY(2030) + 34], [2030, groundY(2030) - 6]]
      });
      // 6. Last mile: Street node → Home wall / ONT / Modem (depends on lastMile!)
      var wallX = 2472;
      var wallY = groundY(2540) - 96;
      if (state.lastMile === 'satellite') {
        // Ground gateway dish → satellite → home dish
        var dishX = 2030;
        var dishY = groundY(2030) - 52;
        var roofDish = [2528, groundY(2540) - 208];
        segs.push({
          id: 'sat-up', kind: 'radio', color: [56, 189, 248],
          pts: [[dishX, dishY], [lerp(dishX, SAT_POS[0], 0.5), 220], SAT_POS]
        });
        segs.push({
          id: 'sat-down', kind: 'radio', color: [56, 189, 248],
          pts: [SAT_POS, [lerp(SAT_POS[0], roofDish[0], 0.5), 200], roofDish]
        });
        segs.push({
          id: 'dish-modem', kind: 'copper', color: [251, 191, 36],
          pts: [roofDish, [2490, groundY(2540) - 125], [2508, groundY(2540) - 38]]
        });
      } else if (state.lastMile === 'fiveg') {
        var towerTop = [2030, groundY(2030) - 178];
        segs.push({
          id: '5g-wave', kind: 'radio', color: [192, 132, 252],
          pts: [towerTop, [2260, groundY(2260) - 120], [2464, groundY(2540) - 96]]
        });
        segs.push({
          id: '5g-ont', kind: 'ethernet', color: [192, 132, 252],
          pts: [[2464, groundY(2540) - 96], [2488, groundY(2540) - 38], [2508, groundY(2540) - 38]]
        });
      } else if (state.lastMile === 'fiber') {
        segs.push({
          id: 'lm-fiber', kind: 'fiber', color: [74, 222, 128],
          pts: [[2042, groundY(2042) + 22], [2240, groundY(2240) + 34], [2445, groundY(2445) + 12], [2464, wallY + 4], [2508, groundY(2540) - 38]]
        });
      } else if (state.lastMile === 'cable') {
        // Overhead coax on wooden poles
        var p1 = [2030, groundY(2030) - 86];
        var p2 = [2230, groundY(2230) - 118];
        segs.push({
          id: 'lm-coax-1', kind: 'copper', color: [251, 191, 36],
          pts: [p1, [2130, groundY(2130) - 96], p2]
        });
        segs.push({
          id: 'lm-coax-2', kind: 'copper', color: [251, 191, 36],
          pts: [p2, [2350, groundY(2350) - 102], [2464, wallY + 4], [2508, groundY(2540) - 38]]
        });
      } else {
        // DSL twisted copper phone line underground/pole
        segs.push({
          id: 'lm-dsl', kind: 'copper', color: [249, 115, 22],
          pts: [[2042, groundY(2042) + 18], [2240, groundY(2240) + 28], [2445, groundY(2445) + 12], [2464, wallY + 4], [2508, groundY(2540) - 38]]
        });
      }
      // 7. Home modem/router → chosen device
      var routerPos = [2508, groundY(2540) - 38];
      var pcPos = [2602, groundY(2540) - 34];
      var tabletPos = [2645, groundY(2540) - 122];
      var phonePos = [2694, groundY(2540) - 40];
      if (state.device === 'pc') {
        segs.push({
          id: 'home-eth', kind: 'ethernet', color: [56, 189, 248],
          pts: [routerPos, [2558, groundY(2540) - 16], pcPos]
        });
      } else if (state.device === 'tablet') {
        segs.push({
          id: 'home-wifi', kind: 'radio', color: [192, 132, 252],
          pts: [routerPos, [2562, groundY(2540) - 108], tabletPos]
        });
      } else {
        segs.push({
          id: 'home-phone', kind: 'radio', color: [251, 113, 133],
          pts: [routerPos, [2602, groundY(2540) - 66], phonePos]
        });
      }
      return segs;
    }

    /* ── Drawing functions ── */
    function drawSky(ctx, camL, camR) {
      var sky = ctx.createLinearGradient(0, 0, 0, 440);
      sky.addColorStop(0, '#071026');
      sky.addColorStop(0.5, '#19305c');
      sky.addColorStop(0.84, '#6e5278');
      sky.addColorStop(1, '#e69b60');
      ctx.fillStyle = sky;
      ctx.fillRect(camL - 20, -200, camR - camL + 40, 680);

      stars.forEach(function (s) {
        if (s[0] < camL - 6 || s[0] > camR + 6) return;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.35 * Math.sin(s[3] + clockNow * 1.3)) + ')';
        ctx.fillRect(s[0], s[1], s[2], s[2]);
      });

      // Soft dusk moon near the ocean horizon
      if (camR > 950 && camL < 1260) {
        ctx.save();
        var mx = 1130;
        var my = 128;
        var mg = ctx.createRadialGradient(mx, my, 12, mx, my, 76);
        mg.addColorStop(0, 'rgba(254,243,199,0.92)');
        mg.addColorStop(0.3, 'rgba(254,243,199,0.22)');
        mg.addColorStop(1, 'rgba(254,243,199,0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 76, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(mx, my, 18, 0, TAU); ctx.fill();
        ctx.restore();
      }

      // Far mountains with subtle parallax
      ctx.fillStyle = '#20325a';
      ctx.beginPath();
      var par = camL * 0.25;
      ctx.moveTo(camL - 10, 440);
      for (var x = camL - 10; x <= camR + 20; x += 26) {
        var wx = x - par;
        ctx.lineTo(x, 360 - 38 * Math.abs(Math.sin(wx / 250)) - 22 * Math.sin(wx / 78 + 1));
      }
      ctx.lineTo(camR + 20, 440);
      ctx.fill();
    }

    function drawGroundAndOcean(ctx, camL, camR, t) {
      // Ocean water cutaway
      if (camR > SEA_X0 - 30 && camL < SEA_X1 + 30) {
        var water = ctx.createLinearGradient(0, SEA_Y, 0, 520);
        water.addColorStop(0, '#0ea5e9');
        water.addColorStop(0.28, '#0369a1');
        water.addColorStop(0.75, '#0c2d48');
        water.addColorStop(1, '#071a2b');
        ctx.fillStyle = water;
        ctx.fillRect(SEA_X0 - 15, SEA_Y, (SEA_X1 - SEA_X0) + 30, H - SEA_Y + 40);

        // Shimmering waves on surface
        ctx.strokeStyle = 'rgba(224,242,254,0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (var wx = SEA_X0; wx <= SEA_X1; wx += 14) {
          var wy = SEA_Y + Math.sin(wx * 0.06 + t * 2.2) * 2.4;
          if (wx === SEA_X0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Tiny cable-laying ship silhouetted on horizon
        var shipX = 1105 + Math.sin(t * 0.35) * 14;
        var shipY = SEA_Y - 1;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(shipX - 38, shipY);
        ctx.lineTo(shipX + 34, shipY);
        ctx.lineTo(shipX + 42, shipY - 12);
        ctx.lineTo(shipX - 32, shipY - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(shipX - 18, shipY - 26, 26, 14);
        ctx.fillRect(shipX - 4, shipY - 38, 6, 12);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(shipX - 12, shipY - 21, 5, 4);
        ctx.fillRect(shipX - 3, shipY - 21, 5, 4);

        // Submarine cable label in ocean
        text(ctx, 'OCEAN FLOOR · ~4 km DEEP', (SEA_X0 + SEA_X1) / 2, SEA_Y + 26, 9.5, 'rgba(186,230,253,0.72)', { align: 'center', weight: 800, font: MONO });
      }

      // Soil & seabed cutaway
      var soil = ctx.createLinearGradient(0, 390, 0, H);
      soil.addColorStop(0, '#3a3026');
      soil.addColorStop(0.22, '#28211b');
      soil.addColorStop(1, '#15120f');
      ctx.fillStyle = soil;
      ctx.beginPath();
      ctx.moveTo(camL - 10, H + 40);
      for (var x = camL - 10; x <= camR + 20; x += 14) ctx.lineTo(x, groundY(x));
      ctx.lineTo(camR + 20, H + 40);
      ctx.fill();

      // Grass rim on land (not ocean)
      ctx.strokeStyle = '#3f7d4c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      var drawing = false;
      for (var gx = camL - 10; gx <= camR + 20; gx += 12) {
        if (gx >= SEA_X0 + 8 && gx <= SEA_X1 - 8) { drawing = false; continue; }
        if (!drawing) { ctx.moveTo(gx, groundY(gx)); drawing = true; }
        else ctx.lineTo(gx, groundY(gx));
      }
      ctx.stroke();

      // Sidewalk/road near neighborhood & home
      if (camR > 1840) {
        ctx.fillStyle = '#2d333b';
        ctx.fillRect(1840, 412, 980, 12);
        ctx.strokeStyle = 'rgba(250,204,21,0.5)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([14, 14]);
        strokePoints(ctx, [[1850, 418], [2800, 418]]);
        ctx.setLineDash([]);
      }

      // Subtle cutaway conduit caption
      if (camL < 900) {
        text(ctx, 'UNDERGROUND FIBER CONDUIT', 490, 492, 9.5, 'rgba(226,232,240,0.45)', { align: 'center', weight: 800, font: MONO });
      }
      if (camR > 1420 && camL < 2200) {
        text(ctx, 'UNDERGROUND DUCT', 1820, 492, 9.5, 'rgba(226,232,240,0.45)', { align: 'center', weight: 800, font: MONO });
      }
    }

    function drawDataCenter(ctx, t) {
      var gy = groundY(215);
      // Main building shell
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 90, gy - 165, 240, 165, 8);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Roof vents / chillers
      ctx.fillStyle = '#475569';
      for (var c = 0; c < 3; c++) {
        ctx.fillRect(114 + c * 70, gy - 184, 48, 19);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(120 + c * 70, gy - 180, 36, 6);
        ctx.fillStyle = '#475569';
      }
      // Glass server aisle window
      ctx.fillStyle = '#0b1120';
      roundRect(ctx, 108, gy - 142, 204, 120, 5);
      ctx.fill();
      // 6 server racks with blinking LEDs
      for (var r = 0; r < 6; r++) {
        var rx = 118 + r * 32;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(rx, gy - 134, 24, 106);
        for (var u = 0; u < 10; u++) {
          var blink = Math.sin(t * (3 + (r + u) * 0.4) + r * 1.9 + u) > 0.1;
          ctx.fillStyle = u === 0 ? '#f59e0b' : blink ? '#22d3ee' : '#0f766e';
          ctx.fillRect(rx + 4, gy - 128 + u * 10, 4, 3);
          ctx.fillStyle = blink ? '#4ade80' : '#1e293b';
          ctx.fillRect(rx + 12, gy - 128 + u * 10, 8, 3);
        }
      }
      // DNS mini-tower label
      text(ctx, 'SERVER RACKS · HTTPS + DNS', 210, gy - 148, 8.5, '#7dd3fc', { align: 'center', weight: 800, font: MONO });
      // Subtle glow radiating
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(210, gy - 82, 10, 210, gy - 82, 140);
      g.addColorStop(0, 'rgba(34,211,238,0.16)');
      g.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(210, gy - 82, 140, 0, TAU); ctx.fill();
      ctx.restore();
    }

    function drawIXP(ctx, t) {
      var gy = groundY(645);
      // Carrier hotel / exchange hub
      ctx.fillStyle = '#1f2d3d';
      roundRect(ctx, 560, gy - 135, 175, 135, 6);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Core optical switching matrix icon on facade
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.lineWidth = 1.4;
      var nodes = [
        [595, gy - 98], [595, gy - 62], [648, gy - 108], [648, gy - 80], [648, gy - 52],
        [700, gy - 98], [700, gy - 62]
      ];
      for (var i = 0; i < 2; i++) {
        for (var j = 2; j < 5; j++) strokePoints(ctx, [nodes[i], nodes[j]]);
      }
      for (var j2 = 2; j2 < 5; j2++) {
        for (var k = 5; k < 7; k++) strokePoints(ctx, [nodes[j2], nodes[k]]);
      }
      nodes.forEach(function (n, idx) {
        var on = Math.sin(t * 4 + idx * 1.1) > 0;
        ctx.fillStyle = on ? '#22d3ee' : '#0284c7';
        ctx.beginPath(); ctx.arc(n[0], n[1], on ? 5.5 : 4.2, 0, TAU); ctx.fill();
      });

      // Roof antennas / microwave backup
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      strokePoints(ctx, [[610, gy - 135], [610, gy - 190]]);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(610, gy - 192, Math.sin(t * 3) > 0 ? 4 : 2.5, 0, TAU); ctx.fill();
      text(ctx, 'CORE ROUTERS', 648, gy - 26, 9, '#cbd5e1', { align: 'center', weight: 800, font: MONO });
      text(ctx, 'IXP PEERING', 648, gy - 14, 8, '#38bdf8', { align: 'center', weight: 800, font: MONO });
    }

    function drawSubseaRepeaters(ctx, t) {
      // Three optical repeaters resting along the ocean floor
      [965, 1125, 1285].forEach(function (rx, idx) {
        var ry = groundY(rx) - 5;
        ctx.fillStyle = '#334155';
        roundRect(ctx, rx - 14, ry - 9, 28, 12, 4);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        var glow = 0.6 + 0.4 * Math.sin(t * 4 - idx * 1.4);
        ctx.fillStyle = 'rgba(45,212,191,' + glow + ')';
        ctx.beginPath(); ctx.arc(rx, ry - 3, 3.2, 0, TAU); ctx.fill();
        if (idx === 1) {
          text(ctx, 'OPTICAL REPEATER', rx, ry - 18, 8, '#99f6e4', { align: 'center', weight: 800, font: MONO });
        }
      });
    }

    function drawLandingAndISP(ctx, t) {
      var gy = groundY(1625);
      // Small coastal landing station
      ctx.fillStyle = '#334155';
      roundRect(ctx, 1460, gy - 58, 72, 58, 4);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(1456, gy - 62, 80, 6);
      text(ctx, 'CLS', 1496, gy - 26, 9, '#e2e8f0', { align: 'center', weight: 800, font: MONO });

      // Larger ISP Central Office
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 1560, gy - 128, 165, 128, 6);
      ctx.fill();
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Status strips
      for (var row = 0; row < 4; row++) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(1578, gy - 106 + row * 19, 128, 11);
        for (var col = 0; col < 10; col++) {
          ctx.fillStyle = Math.sin(t * 5 + row + col * 0.9) > 0.2 ? '#2dd4bf' : '#134e4a';
          ctx.fillRect(1583 + col * 12, gy - 103 + row * 19, 6, 5);
        }
      }
      text(ctx, 'ISP CENTRAL OFFICE', 1642, gy - 16, 8.5, '#5eead4', { align: 'center', weight: 800, font: MONO });
    }

    function drawStreetNode(ctx, t) {
      var gy = groundY(2030);
      if (state.lastMile === 'fiveg') {
        // 5G Cell Tower
        var topY = gy - 185;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3.5;
        strokePoints(ctx, [[2014, gy], [2026, topY]]);
        strokePoints(ctx, [[2046, gy], [2034, topY]]);
        ctx.lineWidth = 1.6;
        for (var h = 30; h < 180; h += 30) {
          var w = lerp(16, 4, h / 180);
          strokePoints(ctx, [[2030 - w, gy - h], [2030 + w, gy - h]]);
        }
        // Radio sector panels
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(2018, topY - 4, 24, 20);
        // Radiating 5G arcs
        for (var a = 0; a < 3; a++) {
          var r = 24 + ((t * 55 + a * 26) % 78);
          var alpha = 1 - r / 102;
          ctx.strokeStyle = 'rgba(192,132,252,' + (alpha * 0.7) + ')';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(2042, topY + 6, r, -0.55, 0.55); ctx.stroke();
        }
        text(ctx, '5G CELL TOWER', 2030, gy - 205, 8.5, '#e9d5ff', { align: 'center', weight: 800, font: MONO });
      } else if (state.lastMile === 'satellite') {
        // Ground gateway dish + orbiting LEO satellite
        ctx.fillStyle = '#475569';
        ctx.fillRect(2020, gy - 42, 20, 42);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(2030, gy - 54, 24, 0.25, Math.PI * 0.92); ctx.stroke();
        ctx.lineWidth = 2;
        strokePoints(ctx, [[2030, gy - 54], [2040, gy - 72]]);
        text(ctx, 'GATEWAY DISH', 2030, gy + 16, 8, '#7dd3fc', { align: 'center', weight: 800, font: MONO });

        // Orbiting satellite in dusk sky
        var sx = SAT_POS[0];
        var sy = SAT_POS[1] + Math.sin(t * 1.4) * 5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-38, -7, 26, 14);
        ctx.fillRect(12, -7, 26, 14);
        ctx.fillStyle = '#e2e8f0';
        roundRect(ctx, -10, -11, 20, 22, 4);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(0, 12, 4, 0, TAU); ctx.fill();
        ctx.restore();
        tag(ctx, 'LEO Satellite (~550 km)', sx, sy - 30, { size: 11, bg: 'rgba(3,105,161,0.9)', border: '#7dd3fc' });
      } else {
        // Green street fiber cabinet
        var cabCol = state.lastMile === 'fiber' ? '#166534' : state.lastMile === 'cable' ? '#475569' : '#7c2d12';
        ctx.fillStyle = cabCol;
        roundRect(ctx, 2002, gy - 68, 56, 68, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(2012, gy - 54, 36, 8);
        ctx.fillStyle = state.lastMile === 'fiber' ? '#4ade80' : '#fbbf24';
        ctx.beginPath(); ctx.arc(2044, gy - 34, 3, 0, TAU); ctx.fill();
        text(ctx, LAST_MILE[state.lastMile].short.toUpperCase() + ' NODE', 2030, gy - 76, 8, '#e2e8f0', { align: 'center', weight: 800, font: MONO });

        // Warm streetlight next to cabinet
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        strokePoints(ctx, [[1945, gy], [1945, gy - 128], [1966, gy - 128]]);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var sl = ctx.createRadialGradient(1966, gy - 126, 2, 1966, gy - 110, 62);
        sl.addColorStop(0, 'rgba(254,240,138,0.52)');
        sl.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = sl;
        ctx.beginPath(); ctx.arc(1966, gy - 110, 62, 0, TAU); ctx.fill();
        ctx.restore();

        // Utility pole for coax mode
        if (state.lastMile === 'cable') {
          var pgy = groundY(2230);
          ctx.strokeStyle = '#5c4033';
          ctx.lineWidth = 7;
          strokePoints(ctx, [[2230, pgy], [2230, pgy - 124]]);
          ctx.lineWidth = 4;
          strokePoints(ctx, [[2210, pgy - 116], [2250, pgy - 116]]);
        }
      }
    }

    function drawHome(ctx, t) {
      var gy = groundY(2540);
      var x0 = 2472;
      var x1 = 2725;
      var wallTop = gy - 168;

      // Exterior roof
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(x0 - 20, wallTop + 4);
      ctx.lineTo((x0 + x1) / 2, wallTop - 68);
      ctx.lineTo(x1 + 20, wallTop + 4);
      ctx.closePath();
      ctx.fill();

      // Roof satellite dish when satellite selected
      if (state.lastMile === 'satellite') {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 3;
        strokePoints(ctx, [[2528, wallTop - 16], [2528, wallTop - 38]]);
        ctx.beginPath(); ctx.arc(2525, wallTop - 40, 14, Math.PI * 0.2, Math.PI * 0.95); ctx.stroke();
      }

      // Cozy warm cutaway interior
      var inside = ctx.createLinearGradient(0, wallTop, 0, gy);
      inside.addColorStop(0, '#fde7c2');
      inside.addColorStop(1, '#f3cd92');
      ctx.fillStyle = inside;
      ctx.fillRect(x0, wallTop, x1 - x0, gy - wallTop);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
      ctx.strokeRect(x0, wallTop, x1 - x0, gy - wallTop);

      // Floor slab between downstairs & upstairs
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x0, wallTop + 82, x1 - x0, 6);

      // Outside wall box (Fiber ONT / Cable demarcation box)
      ctx.fillStyle = '#e2e8f0';
      roundRect(ctx, x0 - 16, wallTop + 62, 16, 26, 3);
      ctx.fill();
      ctx.fillStyle = LAST_MILE[state.lastMile].wireColor;
      ctx.beginPath(); ctx.arc(x0 - 8, wallTop + 72, 3, 0, TAU); ctx.fill();

      // Modem + Wi-Fi router INSIDE downstairs left wall
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 2489, gy - 46, 38, 18, 3);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      strokePoints(ctx, [[2497, gy - 46], [2494, gy - 62]]);
      strokePoints(ctx, [[2517, gy - 46], [2520, gy - 62]]);
      // Router LEDs
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(2497, gy - 37, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(2507, gy - 37, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(2517, gy - 37, 2.2, 0, TAU); ctx.fill();
      text(ctx, 'ROUTER', 2508, gy - 67, 7.5, '#78350f', { align: 'center', weight: 800, font: MONO });

      // Animated Wi-Fi rings inside the house (especially bright for tablet/phone!)
      var ringMax = state.device === 'pc' ? 85 : 210;
      for (var w = 0; w < 3; w++) {
        var r = 16 + ((t * 50 + w * 46) % ringMax);
        var al = (1 - r / ringMax) * (state.device === 'pc' ? 0.22 : 0.45);
        ctx.strokeStyle = 'rgba(124,58,237,' + al.toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(2508, gy - 48, r, -Math.PI * 0.46, Math.PI * 0.14);
        ctx.stroke();
      }

      // Desktop PC (downstairs center)
      var pcOn = state.device === 'pc';
      ctx.fillStyle = '#334155';
      ctx.fillRect(2582, gy - 48, 40, 26);
      ctx.fillStyle = pcOn ? '#0ea5e9' : '#475569';
      ctx.fillRect(2585, gy - 45, 34, 20);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(2597, gy - 22, 10, 6);
      ctx.fillRect(2589, gy - 16, 26, 3);
      text(ctx, 'PC', 2602, gy - 54, 8, pcOn ? '#0369a1' : '#78350f', { align: 'center', weight: 800, font: MONO });

      // Tablet (upstairs)
      var tabOn = state.device === 'tablet';
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 2628, wallTop + 34, 34, 24, 3);
      ctx.fill();
      ctx.fillStyle = tabOn ? '#a855f7' : '#64748b';
      ctx.fillRect(2631, wallTop + 37, 28, 18);
      text(ctx, 'TABLET', 2645, wallTop + 26, 8, tabOn ? '#6d28d9' : '#78350f', { align: 'center', weight: 800, font: MONO });

      // Phone (downstairs right)
      var phOn = state.device === 'phone';
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, 2685, gy - 52, 18, 30, 3);
      ctx.fill();
      ctx.fillStyle = phOn ? '#f43f5e' : '#64748b';
      ctx.fillRect(2688, gy - 49, 12, 24);
      text(ctx, 'PHONE', 2694, gy - 58, 8, phOn ? '#be123c' : '#78350f', { align: 'center', weight: 800, font: MONO });
    }

    function drawLinksAndFlow(ctx, t) {
      var segs = buildLinks();

      // Base cables / radio beams
      segs.forEach(function (seg) {
        if (seg.kind === 'radio') {
          ctx.save();
          ctx.strokeStyle = rgba(seg.color, 0.35);
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 8]);
          ctx.beginPath();
          ctx.moveTo(seg.pts[0][0], seg.pts[0][1]);
          ctx.quadraticCurveTo(seg.pts[1][0], seg.pts[1][1], seg.pts[2][0], seg.pts[2][1]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else {
          ctx.strokeStyle = seg.kind === 'subsea' ? '#0f172a' : 'rgba(15,23,42,0.75)';
          ctx.lineWidth = seg.kind === 'subsea' ? 8 : 5;
          ctx.lineCap = 'round';
          strokePoints(ctx, seg.pts);
          ctx.strokeStyle = rgba(seg.color, seg.kind === 'copper' ? 0.85 : 0.72);
          ctx.lineWidth = seg.kind === 'subsea' ? 3.5 : 2.6;
          strokePoints(ctx, seg.pts);
        }

        // Ambient flowing data pulses (server → home)
        if (!state.pulse) {
          var len = seg.kind === 'radio'
            ? Math.hypot(seg.pts[2][0] - seg.pts[0][0], seg.pts[2][1] - seg.pts[0][1])
            : polyLen(seg.pts);
          var count = Math.max(2, Math.round(len / 85));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (var i = 0; i < count; i++) {
            var u = ((i / count) + t * (seg.kind === 'radio' ? 0.55 : 0.42)) % 1;
            var p = seg.kind === 'radio'
              ? quadPoint(seg.pts[0], seg.pts[1], seg.pts[2], u)
              : polyPoint(seg.pts, u);
            var gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 9);
            gl.addColorStop(0, rgba(seg.color, 0.95));
            gl.addColorStop(1, rgba(seg.color, 0));
            ctx.fillStyle = gl;
            ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, TAU); ctx.fill();
          }
          ctx.restore();
        }

        // Slow-motion physical signal overlay (skip tiny sub-segments so badges never collide)
        var segLen = seg.kind === 'radio'
          ? Math.hypot(seg.pts[2][0] - seg.pts[0][0], seg.pts[2][1] - seg.pts[0][1])
          : polyLen(seg.pts);
        if (state.showSignals && segLen > 95) {
          var mid = seg.kind === 'radio'
            ? quadPoint(seg.pts[0], seg.pts[1], seg.pts[2], 0.5)
            : polyPoint(seg.pts, 0.5);
          var badge = seg.kind === 'fiber' || seg.kind === 'subsea'
            ? 'LIGHT (LASER)'
            : seg.kind === 'radio' ? 'RADIO WAVES' : 'ELECTRICITY';
          var bg = seg.kind === 'fiber' || seg.kind === 'subsea'
            ? 'rgba(15,118,110,0.92)'
            : seg.kind === 'radio' ? 'rgba(109,40,217,0.92)' : 'rgba(180,83,9,0.92)';
          tag(ctx, badge, mid[0], mid[1] - 20, { size: 9.5, bg: bg, font: MONO });

          // Extra tiny wave/photon dots along wire
          for (var s = 0; s < 10; s++) {
            var su = ((s / 10) + t * 0.25) % 1;
            var sp = seg.kind === 'radio'
              ? quadPoint(seg.pts[0], seg.pts[1], seg.pts[2], su)
              : polyPoint(seg.pts, su);
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(sp[0], sp[1] + (seg.kind === 'copper' ? Math.sin(su * 26 + t * 8) * 4 : 0), 2.3, 0, TAU);
            ctx.fill();
          }
        }
      });

      // Active two-way request/reply packet animation
      if (state.pulse) {
        var totalPts = [];
        segs.forEach(function (seg) {
          if (seg.kind === 'radio') {
            for (var q = 0; q <= 10; q++) totalPts.push(quadPoint(seg.pts[0], seg.pts[1], seg.pts[2], q / 10));
          } else {
            seg.pts.forEach(function (pt) { totalPts.push(pt); });
          }
        });
        var frac = state.pulse.phase === 'req' ? 1 - state.pulse.t : state.pulse.t;
        var pos = polyPoint(totalPts, frac);
        var pCol = state.pulse.phase === 'req' ? [251, 146, 60] : [56, 189, 248];
        var label = state.pulse.phase === 'req' ? 'GET /index.html →' : '← 200 OK (HTML/CSS)';

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var pg = ctx.createRadialGradient(pos[0], pos[1], 2, pos[0], pos[1], 26);
        pg.addColorStop(0, rgba(pCol, 1));
        pg.addColorStop(1, rgba(pCol, 0));
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(pos[0], pos[1], 26, 0, TAU); ctx.fill();
        ctx.restore();

        tag(ctx, label, pos[0], pos[1] - 28, {
          size: 11, bg: state.pulse.phase === 'req' ? '#c2410c' : '#0369a1',
          border: '#f8fafc', font: MONO
        });
        // Follow the active packet smoothly!
        state.targetX = clamp(pos[0], view.viewW / 2, W - view.viewW / 2);
      }
    }

    function drawStageTags(ctx) {
      var speeds = stageSpeeds();
      STAGES.forEach(function (st, i) {
        var on = i === state.stage;
        var hov = i === state.hover;
        var gy = groundY(st.x);
        var y = i === 0 ? gy - 216
          : i === 1 ? gy - 218
            : i === 2 ? SEA_Y - 56
              : i === 3 ? gy - 170
                : i === 4 ? (state.lastMile === 'fiveg' ? gy - 230 : gy - 152)
                  : i === 5 ? gy - 146
                    : gy - 262;
        tag(ctx, (i + 1) + '. ' + st.short + ' · ' + formatSpeed(speeds[i]), st.x, y, {
          size: on ? 13.5 : 11.5,
          bg: on ? '#0369a1' : hov ? 'rgba(3,105,161,0.75)' : 'rgba(8,15,30,0.8)',
          border: on ? '#7dd3fc' : null
        });
        if (on) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var sp = ctx.createRadialGradient(st.x, Math.min(gy, SEA_Y), 4, st.x, Math.min(gy, SEA_Y), 150);
          sp.addColorStop(0, 'rgba(56,189,248,0.16)');
          sp.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = sp;
          ctx.beginPath(); ctx.ellipse(st.x, Math.min(gy, SEA_Y), 170, 32, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
      });
    }

    function camera() {
      var half = view.viewW / 2;
      var cx = clamp(state.camX, half, W - half);
      var visH = view.h / view.s;
      return { left: cx - half, right: cx + half, top: Math.max(0, 520 - visH) };
    }

    function step(dt, t) {
      clockNow = t;
      var k = reducedMotion ? 1 : 1 - Math.exp(-dt * 3.4);
      state.camX = lerp(state.camX, state.targetX, k);

      if (state.pulse && !reducedMotion) {
        state.pulse.t += dt * 0.24;
        if (state.pulse.t >= 1) {
          if (state.pulse.phase === 'req') {
            state.pulse = { phase: 'res', t: 0 };
            if (sendBtn) sendBtn.textContent = 'Reply returning…';
          } else {
            state.pulse = null;
            if (sendBtn) sendBtn.textContent = '⇄ Send page request';
            setStage(6);
          }
        }
      }
    }

    var surface = window.SimKit.canvas2d(canvas, {
      box: canvas.parentElement,
      onResize: function (ctx, w, h) {
        view.w = w;
        view.h = h;
        var want = clamp(w * 0.96, 560, 1280);
        view.viewW = Math.min(want, 520 * w / Math.max(1, h));
        view.s = w / view.viewW;
        render();
      }
    });

    function render() {
      if (!surface) return;
      var ctx = surface.ctx;
      var cam = camera();
      ctx.save();
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.scale(view.s, view.s);
      ctx.translate(-cam.left, -cam.top);
      drawSky(ctx, cam.left, cam.right);
      drawGroundAndOcean(ctx, cam.left, cam.right, clockNow);
      if (cam.left < 430) drawDataCenter(ctx, clockNow);
      if (cam.right > 510 && cam.left < 800) drawIXP(ctx, clockNow);
      if (cam.right > SEA_X0 && cam.left < SEA_X1) drawSubseaRepeaters(ctx, clockNow);
      if (cam.right > 1420 && cam.left < 1800) drawLandingAndISP(ctx, clockNow);
      if (cam.right > 1860) drawStreetNode(ctx, clockNow);
      if (cam.right > 2360) drawHome(ctx, clockNow);
      drawLinksAndFlow(ctx, clockNow);
      drawStageTags(ctx);
      ctx.restore();
    }

    function toWorld(ev) {
      var r = canvas.getBoundingClientRect();
      var sx = (ev.clientX - r.left) / Math.max(1, r.width) * view.w;
      var sy = (ev.clientY - r.top) / Math.max(1, r.height) * view.h;
      var cam = camera();
      return { x: cam.left + sx / view.s, y: cam.top + sy / view.s };
    }

    var drag = null;
    canvas.addEventListener('pointerdown', function (ev) {
      if (drag || ev.isPrimary === false) return;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      drag = { sx: ev.clientX, cam0: camera().left + view.viewW / 2, moved: false, id: ev.pointerId };
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', function (ev) {
      var p = toWorld(ev);
      var idx = -1;
      STAGES.forEach(function (st, i) { if (p.x >= st.span[0] && p.x < st.span[1]) idx = i; });
      if (drag && drag.id === ev.pointerId) {
        if (Math.abs(ev.clientX - drag.sx) > 5) drag.moved = true;
        var r = canvas.getBoundingClientRect();
        var dxWorld = (ev.clientX - drag.sx) / Math.max(1, r.width) * view.viewW;
        state.pulse = null;
        if (sendBtn) sendBtn.textContent = '⇄ Send page request';
        stopTour();
        state.camX = state.targetX = clamp(drag.cam0 - dxWorld, view.viewW / 2, W - view.viewW / 2);
        if (reducedMotion) render();
      } else {
        state.hover = idx;
        canvas.style.cursor = 'grab';
      }
    });
    function endDrag(ev) {
      if (!drag || drag.id !== ev.pointerId) return;
      if (!drag.moved) {
        var p = toWorld(ev);
        var idx = -1;
        STAGES.forEach(function (st, i) { if (p.x >= st.span[0] && p.x < st.span[1]) idx = i; });
        if (idx >= 0) setStage(idx);
      }
      drag = null;
      canvas.style.cursor = 'grab';
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
    canvas.addEventListener('pointerleave', function () { if (!drag) state.hover = -1; });

    var handle = {
      invalidate: function () {
        if (reducedMotion) {
          step(0, clockNow);
          render();
        }
      }
    };

    if (!reducedMotion) {
      window.SimKit.loop(function (dt) {
        dt = Math.min(dt, 0.05);
        clockNow += dt;
        step(dt, clockNow);
        render();
      }, { el: canvas, maxDt: 0.1 });
    }
    syncUI();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initInternetJourney);
  } else {
    initInternetJourney();
  }
})();

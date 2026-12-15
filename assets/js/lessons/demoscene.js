/* Demo Lab & Era Evolution Museum controller.
   Uses window.DemoEffects (assets/js/lessons/demoscene-effects.js) for the 24
   procedural effects and window.VideoFX (assets/js/video-fx.js) for Nam June Paik's
   video treatments:

     effect -> peel (reveals a 2nd effect) -> magnetWarp -> scramble/scan lines -> zenDraw
*/
(function () {
  var canvas = document.getElementById('ds-canvas');
  var DE = window.DemoEffects;
  if (!canvas || !window.SimKit || !window.VideoFX || !DE) return;

  var W = 320, H = 200, N = W * H;
  canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d');

  function $(id) { return document.getElementById(id); }
  var ui = {
    speed: $('ds-speed'), palette: $('ds-palette'), text: $('ds-text'), bytes: $('ds-bytes'),
    explain: $('ds-explain'), under: $('ds-under'), preset: $('ds-preset'), tool: $('ds-tool'),
    status: $('ds-status'), scan: $('ds-scan'),
    eraTabs: document.querySelectorAll('.ds-era-tabs [data-era-tab]'),
    fxTabList: document.querySelector('.ds-tabs'),
    magnet: { on: $('ds-on-magnet'), mod: $('ds-mod-magnet'), fs: $('ds-fs-magnet'), strength: $('ds-strength'), flip: $('ds-flip') },
    zen: { on: $('ds-on-zen'), mod: $('ds-mod-zen'), fs: $('ds-fs-zen'), sweep: $('ds-zen-sweep'), collapse: $('ds-zen-collapse') },
    peel: { on: $('ds-on-peel'), mod: $('ds-mod-peel'), fs: $('ds-fs-peel'), size: $('ds-peel-size'), heal: $('ds-peel-heal'), reset: $('ds-peel-reset') },
    scr: { on: $('ds-on-scr'), mod: $('ds-mod-scr'), fs: $('ds-fs-scr'), amount: $('ds-scr-amount') }
  };
  var scrollLabel = ui.text.closest('label');

  var ERA_MAP = {};
  DE.ERAS.forEach(function (era) { ERA_MAP[era.id] = era; });

  var topLayer = DE.makeLayer(W, H), underLayer = DE.makeLayer(W, H);
  function renderEffect(L, name, t, dt) {
    return DE.renderLayer(L, name, t, dt, ui.palette.value, ui.text.value);
  }

  /* ── State ── */
  var current = 'plasma', currentEra = 'vga', t = 0, dragging = false, last = null, auto = null;
  var cursor = { x: W / 2, y: H / 2 };
  var mag, zen, peel, scr, scan, tool;
  var mask = new Float32Array(N);
  var bufA = new Uint8ClampedArray(N * 4), bufB = new Uint8ClampedArray(N * 4);
  var mid = document.createElement('canvas'); mid.width = W; mid.height = H;
  var midCtx = mid.getContext('2d');
  var outImg = midCtx.createImageData(W, H);
  var avg = document.createElement('canvas'); avg.width = 1; avg.height = H;

  function reset() {
    mag = { on: false, strength: 60, pol: 1, mod: false, x: W * 0.62, y: H * 0.42 };
    zen = { on: false, sweep: 100, mod: false, target: null };
    peel = { on: false, size: 18, heal: 0, mod: false };
    scr = { on: false, amount: 35, mod: false };
    scan = false; tool = 'magnet'; auto = null;
    mask.fill(0);
  }
  reset();

  function status(msg) { ui.status.textContent = msg; }

  function renderFxTabs(eraId) {
    var era = ERA_MAP[eraId];
    if (!era || !ui.fxTabList) return;
    ui.fxTabList.innerHTML = '';
    era.fxIds.forEach(function (fxId) {
      var fx = DE.FX[fxId];
      if (!fx) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.dataset.fx = fxId;
      btn.setAttribute('aria-selected', String(fxId === current));
      btn.textContent = fx.label;
      btn.addEventListener('click', function () { select(fxId); });
      ui.fxTabList.appendChild(btn);
    });
  }

  function syncEraTabs() {
    ui.eraTabs.forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.eraTab === currentEra));
    });
  }

  function select(name) {
    var fx = DE.FX[name];
    if (!fx) return;
    current = name;
    if (fx.era && fx.era !== currentEra) {
      currentEra = fx.era;
      syncEraTabs();
    }
    renderFxTabs(currentEra);
    scrollLabel.hidden = name !== 'scroller' && ui.under.value !== 'scroller';
    ui.explain.innerHTML = fx.info;
    if (name === 'fire' && topLayer.state.heat) topLayer.state.heat.fill(0);
    updateBytes();
  }

  ui.eraTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var eraId = btn.dataset.eraTab, era = ERA_MAP[eraId];
      if (!era) return;
      currentEra = eraId;
      syncEraTabs();
      select(era.fxIds[0]);
    });
  });

  ui.under.addEventListener('change', function () {
    scrollLabel.hidden = current !== 'scroller' && ui.under.value !== 'scroller';
  });

  function activeTreatments() {
    var VF = window.VideoFX, list = [];
    if (peel.on) list.push(VF.peelStamp, VF.peelLine, VF.healMask, VF.peelComposite);
    if (mag.on) list.push(VF.magnetWarp);
    if (scr.on || scan) list.push(VF.scramble);
    if (zen.on) list.push(VF.zenDraw);
    return list;
  }
  function updateBytes() {
    var fnBytes = DE.effectBytes(current);
    var extra = activeTreatments().reduce(function (n, f) { return n + f.toString().length; }, 0);
    ui.bytes.textContent = fnBytes + ' bytes of code' + (extra ? ' + ' + extra + ' for video treatments' : '');
  }

  /* ── Treatment panel ── */
  function techState(key) { return key === 'magnet' ? mag : key === 'zen' ? zen : key === 'peel' ? peel : scr; }
  function syncPanel() {
    ['magnet', 'zen', 'peel', 'scr'].forEach(function (k) {
      var u = ui[k], s = techState(k);
      u.on.setAttribute('aria-pressed', String(s.on));
      u.fs.disabled = !s.on;
      u.mod.checked = s.mod;
    });
    ui.magnet.strength.value = mag.strength;
    ui.zen.sweep.value = zen.sweep;
    ui.peel.size.value = peel.size; ui.peel.heal.value = peel.heal;
    ui.scr.amount.value = scr.amount;
    ui.scan.checked = scan;
    ui.tool.value = tool;
    ui.zen.collapse.textContent = zen.sweep < 50 ? 'Open it back up' : 'Collapse it';
    updateBytes();
  }
  ['magnet', 'zen', 'peel', 'scr'].forEach(function (k) {
    var u = ui[k];
    u.on.addEventListener('click', function () {
      var s = techState(k); s.on = !s.on;
      if (s.on && k === 'peel' && !mag.on) tool = 'peel';
      if (s.on && k === 'magnet' && !peel.on) tool = 'magnet';
      syncPanel();
    });
    u.mod.addEventListener('change', function () { techState(k).mod = u.mod.checked; });
  });
  ui.magnet.strength.addEventListener('input', function () { mag.strength = +ui.magnet.strength.value; });
  ui.magnet.flip.addEventListener('click', function () { mag.pol = -mag.pol; });
  ui.zen.sweep.addEventListener('input', function () { zen.sweep = +ui.zen.sweep.value; zen.target = null; ui.zen.collapse.textContent = zen.sweep < 50 ? 'Open it back up' : 'Collapse it'; });
  ui.zen.collapse.addEventListener('click', function () { zen.target = zen.sweep < 50 ? 100 : 0; ui.zen.collapse.textContent = zen.target === 0 ? 'Open it back up' : 'Collapse it'; });
  ui.peel.size.addEventListener('input', function () { peel.size = +ui.peel.size.value; });
  ui.peel.heal.addEventListener('input', function () { peel.heal = +ui.peel.heal.value; });
  ui.peel.reset.addEventListener('click', function () { mask.fill(0); status('Picture restored.'); });
  ui.scr.amount.addEventListener('input', function () { scr.amount = +ui.scr.amount.value; });
  ui.scan.addEventListener('change', function () { scan = ui.scan.checked; updateBytes(); });
  ui.tool.addEventListener('change', function () { tool = ui.tool.value; });

  var PRESETS = {
    plain: function () {},
    amiga88: function () { ui.palette.value = 'auto'; select('kefrens'); scan = true; },
    vga94: function () { ui.palette.value = 'auto'; select('rotozoom'); scan = true; },
    sdf4k: function () { ui.palette.value = 'auto'; select('raymarch'); },
    magnet: function () { mag.on = true; tool = 'magnet'; scan = true; },
    zen: function () { zen.on = true; zen.sweep = 100; },
    decollage: function () { peel.on = true; tool = 'peel'; ui.under.value = current === 'tunnel' ? 'fire' : 'tunnel'; },
    cracktro: function () { ui.palette.value = 'auto'; select('scroller'); scr.on = true; scr.amount = 20; scr.mod = true; scan = true; },
    storm: function () {
      mag.on = zen.on = peel.on = scr.on = true;
      mag.mod = zen.mod = peel.mod = scr.mod = true;
      mag.strength = 70; zen.sweep = 35; peel.heal = 35; scr.amount = 30; tool = 'peel';
    }
  };
  ui.preset.addEventListener('change', function () {
    var name = ui.preset.value;
    if (!name) return;
    reset();
    PRESETS[name]();
    syncPanel();
    status('Set to the ' + ui.preset.options[ui.preset.selectedIndex].text + ' preset.');
    ui.preset.value = '';
  });

  /* ── Pointer + keyboard: drag the magnet or tear the picture ── */
  function effTool() {
    if (tool === 'magnet' && !mag.on && peel.on) return 'peel';
    if (tool === 'peel' && !peel.on && mag.on) return 'magnet';
    return tool;
  }
  function peelR() { return peel.size / 240 * W * 0.5; }
  function toBuf(e) {
    var r = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(W, (e.clientX - r.left) / r.width * W)), y: Math.max(0, Math.min(H, (e.clientY - r.top) / r.height * H)) };
  }
  canvas.addEventListener('pointerdown', function (e) {
    dragging = true; last = null;
    canvas.setPointerCapture(e.pointerId);
    var p = toBuf(e); cursor = p;
    if (effTool() === 'magnet' && mag.on) { mag.x = p.x; mag.y = p.y; }
    else if (peel.on) { VideoFX.peelLine(mask, W, H, null, p, peelR()); last = p; }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = toBuf(e); cursor = p;
    if (!dragging) return;
    if (effTool() === 'magnet' && mag.on) { mag.x = p.x; mag.y = p.y; }
    else if (peel.on) { VideoFX.peelLine(mask, W, H, last, p, peelR()); last = p; }
  });
  function endDrag() { dragging = false; last = null; }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', function (e) {
    var moves = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }, m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    var clamp = function (v, max) { return Math.max(0, Math.min(max, v)); };
    if (effTool() === 'magnet' && mag.on && !e.shiftKey) {
      mag.x = clamp(mag.x + m[0], W); mag.y = clamp(mag.y + m[1], H);
      cursor = { x: mag.x, y: mag.y };
    } else {
      cursor = { x: clamp(cursor.x + m[0], W), y: clamp(cursor.y + m[1], H) };
      if (e.shiftKey && peel.on) VideoFX.peelStamp(mask, W, H, cursor.x, cursor.y, peelR());
    }
  });

  /* ── Frame ── */
  function drawMagnet(x, y, pol) {
    var r = 11;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = r * 0.7;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.arc(1, 2, r, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#d4d4d8';
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = pol > 0 ? '#ef4444' : '#3b82f6'; ctx.fillRect(-r - r * 0.35, 0, r * 0.7, r * 0.8);
    ctx.fillStyle = pol > 0 ? '#3b82f6' : '#ef4444'; ctx.fillRect(r - r * 0.35, 0, r * 0.7, r * 0.8);
    ctx.restore();
  }

  function frame(dt) {
    dt = Math.min(dt, 0.1) * (+ui.speed.value / 100);
    t += dt;
    var phase = t * 1.6, lfo = 0.5 + 0.5 * Math.sin(phase);

    var cur = renderEffect(topLayer, current, t, dt);

    if (peel.on) {
      if (peel.mod) {
        var to = { x: W / 2 + W * 0.42 * Math.sin(phase * 1.3), y: H / 2 + H * 0.4 * Math.sin(phase * 0.9 + 1) };
        VideoFX.peelLine(mask, W, H, auto, to, peelR());
        auto = to;
      } else auto = null;
      if (peel.heal > 0) VideoFX.healMask(mask, peel.heal / 100 * 0.6 * dt);
      VideoFX.peelComposite(cur, renderEffect(underLayer, ui.under.value, t, dt), mask, bufA);
      cur = bufA;
    } else auto = null;

    var magPos = null;
    if (mag.on) {
      var str = mag.strength / 100 * 5.5 * mag.pol * (mag.mod ? Math.sin(phase) : 1);
      var mx = mag.x, my = mag.y;
      if (mag.mod) { mx = W / 2 + W * 0.3 * Math.cos(phase * 0.7); my = H / 2 + H * 0.28 * Math.sin(phase * 1.1); }
      magPos = { x: mx, y: my, pol: mag.mod ? (Math.sin(phase) * mag.pol >= 0 ? 1 : -1) : mag.pol };
      if (VideoFX.magnetWarp(cur, bufB, W, H, mx, my, str, 55)) cur = bufB;
    }

    var out = outImg.data;
    if (scr.on || scan) VideoFX.scramble(cur, out, W, H, scr.on ? scr.amount / 100 * (scr.mod ? lfo : 1) : 0, t);
    else out.set(cur);
    midCtx.putImageData(outImg, 0, 0);

    if (zen.on) {
      if (zen.target !== null) {
        zen.sweep += Math.sign(zen.target - zen.sweep) * Math.min(Math.abs(zen.target - zen.sweep), 45 * dt / Math.max(0.01, +ui.speed.value / 100));
        ui.zen.sweep.value = zen.sweep;
        if (zen.sweep === zen.target) { zen.target = null; syncPanel(); }
      }
      var min = zen.sweep / 100, s = zen.mod ? min + (1 - min) * lfo : min;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      VideoFX.zenDraw(ctx, W, H, mid, out, W, H, s, t, avg);
    } else ctx.drawImage(mid, 0, 0);

    if (magPos) drawMagnet(magPos.x, magPos.y, magPos.pol);
    if (peel.on && effTool() === 'peel' && (dragging || document.activeElement === canvas)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(cursor.x, cursor.y, peelR(), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /* ── Evolution Museum: 24 visibility-gated mini previews ── */
  var previewLoops = [];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var previewsPaused = !!reduceMotion;
  var pauseBtn = $('ds-evo-pause');
  var evoStatus = $('ds-evo-status');

  function initPreviews() {
    var nodes = document.querySelectorAll('canvas[data-fx-preview]');
    nodes.forEach(function (cv, idx) {
      var fxId = cv.dataset.fxPreview;
      if (!DE.FX[fxId]) return;
      var pw = 160, ph = 100;
      cv.width = pw; cv.height = ph;
      var pctx = cv.getContext('2d');
      var img = pctx.createImageData(pw, ph);
      var layer = DE.makeLayer(pw, ph);
      var pt = 1.6 + idx * 0.27;
      var acc = 0;

      var badge = cv.parentElement && cv.parentElement.querySelector('.ds-mini-bytes');
      if (badge) badge.textContent = DE.effectBytes(fxId) + ' B';

      function drawOne(stepDt) {
        pt += stepDt;
        var rgba = DE.renderLayer(layer, fxId, pt, stepDt, 'auto', 'GREETINGS TO ALL SCENERS ... ');
        img.data.set(rgba);
        pctx.putImageData(img, 0, 0);
      }

      // Warm up stateful cellular/PDE effects so frame 1 is immediately rich
      var warmups = (fxId === 'fire' || fxId === 'reaction') ? 45 : (fxId === 'water' ? 18 : 1);
      for (var w = 0; w < warmups; w++) drawOne(0.033);

      var lp = window.SimKit.loop(function (dt) {
        acc += dt;
        if (acc < 1 / 30) return;
        var step = Math.min(acc, 0.1);
        acc = 0;
        drawOne(step);
      }, { el: cv, margin: '80px', maxDt: 0.1 });

      if (previewsPaused) lp.pause();
      previewLoops.push(lp);
    });

    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', String(previewsPaused));
      pauseBtn.textContent = previewsPaused ? 'Play previews' : 'Pause previews';
      pauseBtn.addEventListener('click', function () {
        previewsPaused = !previewsPaused;
        previewLoops.forEach(function (lp) {
          if (previewsPaused) lp.pause();
          else lp.resume();
        });
        pauseBtn.setAttribute('aria-pressed', String(previewsPaused));
        pauseBtn.textContent = previewsPaused ? 'Play previews' : 'Pause previews';
        if (evoStatus) evoStatus.textContent = previewsPaused ? 'Previews paused.' : 'Previews playing.';
      });
    }
  }

  /* ── Era filters & "Open in Demo Lab" triggers ── */
  var filterBtns = document.querySelectorAll('.ds-filter-btn[data-era-filter]');
  var eraGroups = document.querySelectorAll('.ds-era-group[data-era]');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.dataset.eraFilter;
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var shown = 0;
      eraGroups.forEach(function (grp) {
        var visible = target === 'all' || grp.dataset.era === target;
        grp.hidden = !visible;
        if (visible) shown++;
      });
      if (evoStatus) evoStatus.textContent = target === 'all' ? 'Showing all 6 eras.' : 'Showing ' + btn.textContent + ' (' + shown + ' collection).';
    });
  });

  document.querySelectorAll('.ds-load-btn[data-load-fx]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var fxId = btn.dataset.loadFx;
      if (!DE.FX[fxId]) return;
      ui.palette.value = 'auto';
      select(fxId);
      var labSec = $('ds-sec-lab');
      if (labSec && labSec.scrollIntoView) {
        labSec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
      status('Loaded ' + DE.FX[fxId].label + ' in the Demo Lab.');
    });
  });

  select('plasma');
  syncPanel();
  initPreviews();
  window.SimKit.loop(frame, { el: window.SimKit.stage('#ds-canvas') });
})();

/* Friction and Efficiency lesson: the Ramp Lab canvas, the friction-angle calculator and the
 * block-and-tackle calculator. All the physics lives in friction-core.js (window.FrictionLab). */
(function () {
  'use strict';
  const F = window.FrictionLab;
  if (!F) return;

  const $ = (id) => document.getElementById(id);
  const fmt = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '–');
  const pct = (x) => Math.round(x * 100) + ' %';
  const nearestSurface = (mu) => F.SURFACES.reduce((a, b) => (Math.abs(b.mu - mu) < Math.abs(a.mu - mu) ? b : a));

  /* ───────── 2 · friction angle calculator ───────── */
  const angIn = $('fe-angle-in'), angOut = $('fe-angle-out');
  if (angIn && angOut) {
    const upd = () => {
      const a = parseFloat(angIn.value);
      if (!(a > 0 && a < 90)) { angOut.textContent = 'Type an angle between 1° and 80°.'; return; }
      const mu = F.muFromAngle(a);
      const s = nearestSurface(mu);
      angOut.textContent = `μ = tan ${a}° ≈ ${fmt(mu, 2)}: closest to ${s.label.toLowerCase()} (${fmt(s.mu, 2)}).`;
    };
    angIn.addEventListener('input', upd); upd();
  }

  /* ───────── 3 · block and tackle ───────── */
  const pulleyOut = $('fe-pulley-out');
  if (pulleyOut) {
    const strands = $('fe-strands'), sheave = $('fe-sheave'), load = $('fe-load');
    const upd = () => {
      const r = F.pulley({ strands: +strands.value, sheave: +sheave.value, mass: +load.value, lift: 1 });
      $('fe-strands-o').textContent = r.strands;
      $('fe-sheave-o').textContent = Math.round(+sheave.value * 100) + ' %';
      $('fe-load-o').textContent = load.value + ' kg';
      pulleyOut.innerHTML = [
        ['Load (weight)', fmt(r.load, 0) + ' N'],
        ['Pull if frictionless', fmt(r.ideal, 1) + ' N'],
        ['Real pull', fmt(r.effort, 1) + ' N', true],
        ['Rope pulled per 1 m lift', fmt(r.rope, 0) + ' m'],
        ['Work in', fmt(r.workIn, 0) + ' J'],
        ['Work out', fmt(r.workOut, 0) + ' J'],
        ['Heat', fmt(r.heat, 0) + ' J'],
        ['Efficiency η', pct(r.efficiency), true]
      ].map(([k, v, key]) => `<div${key ? ' class="fe-key"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    };
    [strands, sheave, load].forEach((el) => el.addEventListener('input', upd)); upd();
  }

  /* ───────── the Ramp Lab ───────── */
  const canvas = $('fe-canvas');
  if (!canvas || !window.SimKit) return;
  const tilt = $('fe-tilt'), mu = $('fe-mu'), mass = $('fe-mass'), surface = $('fe-surface');
  const statusEl = $('fe-status'), readout = $('fe-readout');

  surface.innerHTML = F.SURFACES.map((s) => `<option value="${s.id}">${s.label} (μ ≈ ${s.mu})</option>`).join('') + '<option value="custom">Custom (use the slider)</option>';
  surface.value = 'wood';

  const params = () => ({ angle: +tilt.value, muS: +mu.value, mass: +mass.value });
  let st = F.createState(params());
  let lastKind = 'none'; // which energy story the bars tell: 'pull' | 'slide' | 'none'

  function syncLabels() {
    $('fe-tilt-o').textContent = fmt(+tilt.value, 1).replace(/\.0$/, '') + '°';
    $('fe-mu-o').textContent = fmt(+mu.value, 2);
    $('fe-mass-o').textContent = mass.value + ' kg';
  }
  tilt.addEventListener('input', () => { syncLabels(); wake(); });
  mass.addEventListener('input', () => { syncLabels(); wake(); });
  mu.addEventListener('input', () => {
    const match = F.SURFACES.find((s) => Math.abs(s.mu - +mu.value) < 0.005);
    surface.value = match ? match.id : 'custom';
    syncLabels(); wake();
  });
  surface.addEventListener('change', () => {
    const s = F.SURFACES.find((x) => x.id === surface.value);
    if (s) mu.value = s.mu;
    syncLabels(); wake();
  });
  let letGoHeld = false; // "Let go" pressed and the grip held: keep the pull's energy bars on show
  $('fe-pull').addEventListener('click', () => { F.startPull(st); lastKind = 'pull'; letGoHeld = false; wake(); });
  $('fe-let').addEventListener('click', () => {
    if (st.mode === 'pull') { st.mode = 'rest'; st.v = 0; }
    if (st.s <= 0) { setStatus('It is already at the bottom. Pull it up first, then let go.'); return; }
    if (F.forces(params()).holds) { st.mode = 'rest'; st.v = 0; letGoHeld = true; wake(); return; }
    letGoHeld = false; F.letGo(st); lastKind = 'slide'; wake();
  });
  $('fe-reset').addEventListener('click', () => { st = F.createState(params()); lastKind = 'none'; letGoHeld = false; sparks.length = 0; wake(); });

  /* drawing */
  const W = 760, H = 380;
  let ctx = null, scale = 1, ox = 0, oy = 0;
  const view = SimKit.canvas2d(canvas, {
    onResize(c, w, h) { ctx = c; scale = Math.min(w / W, h / H); ox = (w - W * scale) / 2; oy = (h - H * scale) / 2; }
  });
  ctx = view.ctx;

  const HINGE = { x: 46, y: 338 }, LPX = 340, BW = 56, BH = 34;
  const sparks = [];

  function arrow(x, y, dx, dy, color, label, lx, ly) {
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ux = dx / len, uy = dy / len;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx - ux * 8, y + dy - uy * 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * 11 - uy * 6, y + dy - uy * 11 + ux * 6);
    ctx.lineTo(x + dx - ux * 11 + uy * 6, y + dy - uy * 11 - ux * 6);
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '600 12px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + (lx || ux * 16), y + dy + (ly || uy * 16) + 4);
    }
  }

  function draw(p, f) {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const dpr = canvas.width / Math.max(1, view.width);
    c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    c.clearRect(-ox / scale, -oy / scale, view.width / scale, view.height / scale);
    c.fillStyle = '#132131'; c.fillRect(-ox / scale, -oy / scale, view.width / scale, view.height / scale);

    const th = p.angle * F.DEG, cos = Math.cos(th), sin = Math.sin(th);
    const top = { x: HINGE.x + LPX * cos, y: HINGE.y - LPX * sin };

    // ground and grid
    c.strokeStyle = '#1d3044'; c.lineWidth = 1;
    for (let gx = 0; gx <= 500; gx += 40) { c.beginPath(); c.moveTo(gx, 20); c.lineTo(gx, HINGE.y); c.stroke(); }
    c.strokeStyle = '#3a5068'; c.lineWidth = 2; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(10, HINGE.y + 1); c.lineTo(500, HINGE.y + 1); c.stroke(); c.setLineDash([]);

    // friction angle guide
    const rho = F.frictionAngle(p.muS);
    if (rho <= 75) {
      const r = rho * F.DEG;
      c.strokeStyle = 'rgba(255,154,60,.55)'; c.lineWidth = 1.5; c.setLineDash([6, 5]);
      c.beginPath(); c.moveTo(HINGE.x, HINGE.y); c.lineTo(HINGE.x + (LPX + 30) * Math.cos(r), HINGE.y - (LPX + 30) * Math.sin(r)); c.stroke();
      // legend in the top-left corner, clear of the block
      c.beginPath(); c.moveTo(16, 30); c.lineTo(46, 30); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#ffc078'; c.font = '600 12px ui-monospace, Menlo, monospace'; c.textAlign = 'left';
      c.fillText(`friction angle ρ = ${fmt(rho, 1)}°: steeper than this, it slips`, 54, 34);
    }

    // prop and ramp
    c.strokeStyle = '#5d7186'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(top.x, top.y + 6); c.lineTo(top.x, HINGE.y); c.stroke();
    c.save(); c.translate(HINGE.x, HINGE.y); c.rotate(-th);
    c.fillStyle = '#20354a'; c.fillRect(0, 0, LPX, 14);
    c.fillStyle = p.muS > 0.7 ? '#4a4f57' : p.muS < 0.2 ? '#9fd6f0' : '#8a6a3c';
    c.fillRect(0, -3, LPX, 4);
    c.fillStyle = '#9fb3c8'; c.fillRect(-4, -18, 6, 20); // stop at the bottom
    c.restore();
    c.fillStyle = '#5d7186'; c.beginPath(); c.arc(HINGE.x, HINGE.y, 6, 0, Math.PI * 2); c.fill();

    // angle arc
    c.strokeStyle = '#dbe7f1'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(HINGE.x, HINGE.y, 62, -th, 0); c.stroke();
    c.fillStyle = '#dbe7f1'; c.font = '700 14px ui-monospace, Menlo, monospace'; c.textAlign = 'left';
    c.fillText(`θ = ${fmt(p.angle, 1)}°`, HINGE.x + 70, HINGE.y + 22);

    // block
    const along = BW / 2 + 4 + (st.s / F.RAMP_LENGTH) * (LPX - BW - 8);
    const bx = HINGE.x + along * cos, by = HINGE.y - along * sin;
    c.save(); c.translate(bx, by); c.rotate(-th);
    c.fillStyle = '#7a5512'; c.strokeStyle = '#d6a24a'; c.lineWidth = 2;
    c.fillRect(-BW / 2, -BH - 1, BW, BH); c.strokeRect(-BW / 2, -BH - 1, BW, BH);
    c.fillStyle = '#fff3dc'; c.font = '700 12px ui-monospace, Menlo, monospace'; c.textAlign = 'center';
    c.fillText(p.mass + ' kg', 0, -BH / 2 + 3);
    // rope while pulling
    if (st.mode === 'pull' || (lastKind === 'pull' && !letGoHeld && st.mode === 'rest' && st.done && st.s >= F.RAMP_LENGTH)) {
      c.strokeStyle = '#ff9a3c'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(BW / 2, -BH / 2); c.lineTo(LPX - along + 26, -BH / 2); c.stroke();
    }
    c.restore();

    // forces, drawn from the block's centre; 60 px = its weight
    const cx = bx - (BH / 2) * sin, cy = by - (BH / 2) * cos;
    const k = 62 / f.weight;
    const up = { x: cos, y: -sin };          // up the slope
    const out = { x: -sin, y: -cos };        // away from the surface
    arrow(cx, cy, 0, f.weight * k, '#ff7a7a', 'weight', 0, 14);
    arrow(cx, cy, out.x * f.normal * k, out.y * f.normal * k, '#7fd1ff', 'N');
    let fr = 0;
    if (st.mode === 'pull') fr = -f.kinetic;
    else if (st.mode === 'slide' && st.v > 0) fr = f.kinetic;
    else fr = Math.min(f.downhill, f.maxStatic);
    arrow(bx, by, up.x * fr * k, up.y * fr * k, '#ffd166', 'friction', up.x * Math.sign(fr) * 30, up.y * Math.sign(fr) * 30 + 16);
    if (st.mode === 'pull') {
      const pf = F.pullForce(p);
      arrow(cx + up.x * (BW / 2), cy + up.y * (BW / 2), up.x * pf * k, up.y * pf * k, '#ff9a3c', `pull ${fmt(pf, 1)} N`, up.x * 30 + out.x * 18, up.y * 30 + out.y * 18);
    }

    // heat sparks at the contact
    if (st.v > 0 && f.kinetic > 0) {
      const rate = Math.min(6, f.kinetic * st.v / 4);
      for (let i = 0; i < rate; i++) {
        if (Math.random() > 0.6) continue;
        const t = (Math.random() - 0.5) * BW;
        sparks.push({ x: bx + up.x * t, y: by + up.y * t, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 40, life: 0.5 });
      }
    }
    for (const sp of sparks) {
      c.fillStyle = `rgba(255,${120 + Math.round(sp.life * 200)},60,${Math.min(1, sp.life * 2)})`;
      c.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
    }

    // energy bars
    drawBars(p);
  }

  function drawBars(p) {
    const c = ctx, x0 = 540, base = 338, maxH = 240;
    let title, bars;
    const th = p.angle * F.DEG;
    if (lastKind === 'pull') {
      const ref = Math.max(1, F.pullTrip(p).workIn);
      title = 'Pulling up';
      bars = [['Work in', st.workIn, '#ff9a3c', ref], ['Work out (height)', st.workOut, '#5cc8f0', ref], ['Heat', st.heat, '#ff6b4a', ref]];
    } else if (lastKind === 'slide' || st.slid) {
      const ref = Math.max(1, p.mass * F.G * st.start * Math.sin(th), st.lost);
      title = st.slid ? 'Sliding down' : 'Let go';
      bars = [['Height given up', st.lost, '#5cc8f0', ref], ['Motion', Math.max(0, st.lost - st.heat), '#8be28b', ref], ['Heat', st.heat, '#ff6b4a', ref]];
    } else {
      title = 'Energy (J)';
      bars = [['Work in', 0, '#ff9a3c', 1], ['Work out', 0, '#5cc8f0', 1], ['Heat', 0, '#ff6b4a', 1]];
    }
    c.fillStyle = '#9fb3c8'; c.font = '700 12px ui-monospace, Menlo, monospace'; c.textAlign = 'left';
    c.fillText(title.toUpperCase(), x0, 40);
    c.strokeStyle = '#3a5068'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0 - 6, base); c.lineTo(x0 + 200, base); c.stroke();
    bars.forEach(([label, val, color, ref], i) => {
      const bx = x0 + i * 68, h = Math.max(0, Math.min(1.05, val / ref)) * maxH;
      c.fillStyle = color; c.fillRect(bx, base - h, 44, h);
      c.fillStyle = '#f0f6fb'; c.font = '700 12px ui-monospace, Menlo, monospace'; c.textAlign = 'center';
      c.fillText(fmt(val, 1), bx + 22, base - h - 6);
      c.fillStyle = '#b9cbdb'; c.font = '11px system-ui, sans-serif';
      const words = label.split(' ');
      c.fillText(words.slice(0, 2).join(' '), bx + 22, base + 15);
      if (words.length > 2) c.fillText(words.slice(2).join(' '), bx + 22, base + 28);
    });
  }

  let statusText = '';
  function setStatus(text, slip) {
    if (text === statusText) return;
    statusText = text; statusEl.textContent = text;
    statusEl.classList.toggle('is-slip', !!slip);
  }

  let readoutKey = '';
  function updateReadout(p, f) {
    const muK = F.kineticMu(p.muS);
    const moving = st.v > 0;
    const friction = st.mode === 'pull' || moving ? f.kinetic : Math.min(f.downhill, f.maxStatic);
    const rows = [
      ['tan θ (slope)', fmt(Math.tan(p.angle * F.DEG), 2)],
      ['Friction angle ρ', fmt(F.frictionAngle(p.muS), 1) + '°', true],
      ['μs grip / μk slide', `${fmt(p.muS, 2)} / ${fmt(muK, 2)}`],
      ['Weight', fmt(f.weight, 1) + ' N'],
      ['Normal force N', fmt(f.normal, 1) + ' N'],
      ['Gravity down slope', fmt(f.downhill, 1) + ' N'],
      ['Grip available', fmt(f.maxStatic, 1) + ' N'],
      ['Friction now', fmt(friction, 1) + ' N'],
      ['Speed', fmt(st.v, 2) + ' m/s']
    ];
    if (lastKind === 'pull') {
      rows.push(['Work in', fmt(st.workIn, 1) + ' J'], ['Work out', fmt(st.workOut, 1) + ' J'], ['Heat', fmt(st.heat, 1) + ' J'],
        ['Efficiency η', st.workIn > 0 ? pct(st.workOut / st.workIn) : '–', true]);
    } else if (lastKind === 'slide' && st.slid) {
      rows.push(['Height given up', fmt(st.lost, 1) + ' J'], ['Heat', fmt(st.heat, 1) + ' J'], ['Motion energy', fmt(Math.max(0, st.lost - st.heat), 1) + ' J']);
    } else {
      rows.push(['Efficiency if pulled', pct(F.rampEfficiency(p.angle, muK)), true]);
    }
    const html = rows.map(([k, v, key]) => `<div${key ? ' class="fe-key"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    if (html !== readoutKey) { readoutKey = html; readout.innerHTML = html; }
  }

  function describe(p, f) {
    if (letGoHeld && f.holds && st.mode === 'rest') {
      setStatus(`You let go and it stayed put: ${fmt(p.angle, 1)}° is not steeper than ρ = ${fmt(F.frictionAngle(p.muS), 1)}°, so this ramp self-locks.`); return;
    }
    if (st.mode === 'pull') { setStatus(`Pulling at a steady ${F.PULL_SPEED} m/s with ${fmt(F.pullForce(p), 1)} N. Friction drags against you the whole way.`); return; }
    if (st.mode === 'slide' && st.v > 0) { setStatus(`Slipping! The ramp is steeper than the friction angle (${fmt(p.angle, 1)}° > ${fmt(F.frictionAngle(p.muS), 1)}°).`, true); return; }
    if (st.done && lastKind === 'pull' && st.s >= F.RAMP_LENGTH) {
      setStatus(`At the top. ${pct(st.workOut / st.workIn)} of your work became height; ${fmt(st.heat, 1)} J became heat. Now press Let go.`); return;
    }
    if (st.done && st.slid) {
      setStatus(st.s <= 0
        ? `Slid to the bottom: ${fmt(st.lost, 1)} J of height became ${fmt(Math.max(0, st.lost - st.heat), 1)} J of motion and ${fmt(st.heat, 1)} J of heat.`
        : `It slid ${fmt(st.start - st.s, 2)} m, then friction stopped it.`, true);
      return;
    }
    if (!f.holds) { setStatus('Resting against the stop at the bottom of the ramp.'); return; }
    if (f.holds) {
      setStatus(p.angle === 0 ? 'Flat: nothing pulls the block along the ramp.'
        : `Holding. Grip is using ${fmt(f.downhill, 1)} N of the ${fmt(f.maxStatic, 1)} N it has. ${lastKind === 'slide' ? 'It self-locks.' : ''}`);
    }
  }

  let awake = true;
  function wake() { awake = true; if (handle) handle.resume(); }

  let handle = null;
  function frame(dt) {
    dt = Math.min(dt, 1 / 20);
    const p = params(), f = F.forces(p);
    const steps = 4;
    for (let i = 0; i < steps; i++) F.step(st, p, dt / steps);
    if (st.mode === 'slide' && lastKind !== 'slide') { lastKind = 'slide'; letGoHeld = false; }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 120 * dt; sp.life -= dt;
      if (sp.life <= 0) sparks.splice(i, 1);
    }
    draw(p, f);
    updateReadout(p, f);
    describe(p, f);
    notify(p, f, dt);
    // nothing moving: stop drawing until a control changes (the canvas keeps its last picture)
    if (st.v === 0 && !sparks.length && awake && st.mode !== 'pull' && (f.holds || st.s <= 0)) {
      awake = false;
      if (handle) handle.pause();
    }
  }

  /* The 3D Friction Yard (friction-yard.mjs) draws the same block: it reads this state every frame
     instead of running a second copy of the physics. */
  const listeners = [];
  function notify(p, f, dt) { for (const fn of listeners) fn(p, f, dt || 0); }
  const ropeShown = () => st.mode === 'pull' || (lastKind === 'pull' && !letGoHeld && st.mode === 'rest' && st.done && st.s >= F.RAMP_LENGTH);
  window.FrictionRamp = {
    params, get state() { return st; }, get lastKind() { return lastKind; }, ropeShown,
    subscribe(fn) { listeners.push(fn); const p = params(); fn(p, F.forces(p), 0); },
    wake
  };

  syncLabels();
  { const p0 = params(), f0 = F.forces(p0); draw(p0, f0); updateReadout(p0, f0); describe(p0, f0); }
  const yardCanvas = document.querySelector('[data-fe-yard] canvas');
  handle = SimKit.loop(frame, { el: yardCanvas ? SimKit.stage(canvas, yardCanvas) : SimKit.stage(canvas) });
  if (view && view.resize) new ResizeObserver(() => { if (!awake) { const p = params(); draw(p, F.forces(p)); } }).observe(canvas.parentElement);
})();

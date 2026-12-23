/* Friction and Efficiency lesson: the explaining diagrams around the Ramp Lab.
 *   · the tilted-book picture for the friction-angle calculator (section 2)
 *   · "Zoom into the contact": rough surfaces, real contact spots, oil, and sliding (section 1)
 *   · the efficiency-vs-angle chart beside the Ramp Lab controls
 *   · the block-and-tackle drawing with each strand's tension (section 3)
 *   · the screw efficiency chart and live table (section 4)
 * All physics comes from friction-core.js (window.FrictionLab). */
(function () {
  'use strict';
  const F = window.FrictionLab;
  if (!F) return;
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const fmt = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '–');
  const svgEl = (parent, tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    parent.appendChild(e); return e;
  };
  const on = (els, fn) => els.forEach((e) => e && e.addEventListener('input', fn));

  /* ───────── 2 · the tilted book, drawn at the typed angle ───────── */
  const angSvg = $('fe-angle-svg'), angIn = $('fe-angle-in');
  if (angSvg && angIn) {
    const draw = () => {
      let a = parseFloat(angIn.value);
      if (!(a > 0 && a < 90)) a = 0;
      a = Math.min(a, 70);
      const r = a * F.DEG, L = 250, hx = 30, hy = 168;
      const tx = hx + L * Math.cos(r), ty = hy - L * Math.sin(r);
      angSvg.replaceChildren();
      svgEl(angSvg, 'path', { d: `M10 ${hy}H330`, stroke: '#6b7785', 'stroke-width': 2 });
      // rise and run
      svgEl(angSvg, 'path', { d: `M${hx} ${hy + 10}H${tx}`, stroke: '#1f6585', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
      svgEl(angSvg, 'path', { d: `M${tx} ${hy}V${ty}`, stroke: '#b65d0c', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' });
      svgEl(angSvg, 'text', { x: (hx + tx) / 2, y: hy + 26, fill: '#1f6585', 'text-anchor': 'middle', 'font-weight': 700 }, `run ${fmt(Math.cos(r) * 30, 1)} cm`);
      const riseRight = tx < 220;
      svgEl(angSvg, 'text', { x: riseRight ? tx + 8 : tx - 8, y: riseRight ? (hy + ty) / 2 : hy - 8, fill: '#b65d0c', 'font-weight': 700, 'text-anchor': riseRight ? 'start' : 'end' }, `rise ${fmt(Math.sin(r) * 30, 1)} cm`);
      // the book
      const g = svgEl(angSvg, 'g', { transform: `rotate(${-a} ${hx} ${hy})` });
      svgEl(g, 'rect', { x: hx, y: hy - 16, width: L, height: 16, rx: 3, fill: '#2f6f9f' });
      svgEl(g, 'rect', { x: hx + 4, y: hy - 13, width: L - 8, height: 4, fill: '#dfe9f2' });
      svgEl(g, 'ellipse', { cx: hx + L * 0.78, cy: hy - 20, rx: 17, ry: 4, fill: '#c99a2e', stroke: '#7c5c12', 'stroke-width': 1.5 });
      // angle arc
      const ar = 56;
      svgEl(angSvg, 'path', { d: `M${hx + ar} ${hy}A${ar} ${ar} 0 0 0 ${hx + ar * Math.cos(r)} ${hy - ar * Math.sin(r)}`, fill: 'none', stroke: '#1c2430', 'stroke-width': 2 });
      svgEl(angSvg, 'text', { x: hx + ar + 8, y: hy - 8, fill: '#1c2430', 'font-weight': 700 }, `ρ = ${fmt(a, 1).replace(/\.0$/, '')}°`);
      svgEl(angSvg, 'text', { x: 10, y: 22, fill: '#1c2430', 'font-weight': 700, 'font-size': 15 }, `μ = rise ÷ run = ${fmt(Math.tan(r), 2)}`);
      svgEl(angSvg, 'text', { x: 10, y: 40, fill: '#52606c', 'font-size': 12 }, 'A 30 cm book, raised until the coin slips');
      angSvg.setAttribute('aria-label', `A 30 centimetre book tilted ${fmt(a, 1)} degrees: rise ${fmt(Math.sin(r) * 30, 1)} cm over run ${fmt(Math.cos(r) * 30, 1)} cm, so mu is about ${fmt(Math.tan(r), 2)}.`);
    };
    angIn.addEventListener('input', draw); draw();
  }

  /* ───────── 1 · zoom into the contact ───────── */
  const cSvg = $('fe-contact-svg');
  if (cSvg) {
    const press = $('fe-press'), oil = $('fe-oil'), slideBtn = $('fe-contact-slide'), out = $('fe-contact-out');
    const W = 640, MID = 168, S = 46, NPTS = 320;
    // two different rough profiles, heights 0…1 (sum of sines with fixed phases: the same every visit)
    const rough = (x, ph) => {
      const v = 0.42 * Math.sin(x * 0.045 + ph) + 0.28 * Math.sin(x * 0.11 + ph * 2.3) + 0.18 * Math.sin(x * 0.23 + ph * 0.7) + 0.12 * Math.sin(x * 0.41 + ph * 1.9);
      return Math.max(0, Math.min(1, 0.5 + v * 0.62));
    };
    let shift = 0, sliding = false;
    const flashes = [];
    function render() {
      const p = +press.value / 100, lube = oil.checked;
      // the top surface's mean line comes down as you press harder; oil holds it up a little
      const D = 1.9 - 0.95 * Math.pow(p, 0.75) + (lube ? 0.32 : 0);
      const xs = [], bot = [], top = [], touch = [];
      for (let i = 0; i <= NPTS; i++) {
        const x = (i / NPTS) * W;
        let yb = MID - rough(x, 1.3) * S;
        let yt = MID - D * S + rough(x + shift, 4.1) * S;
        const t = yt >= yb;
        if (t) { const m = (yb + yt) / 2; yb = m; yt = m; }
        xs.push(x); bot.push(yb); top.push(yt); touch.push(t);
      }
      cSvg.replaceChildren();
      const defs = svgEl(cSvg, 'defs', {});
      const lg = svgEl(defs, 'linearGradient', { id: 'fe-c-top', x1: 0, y1: 0, x2: 0, y2: 1 });
      svgEl(lg, 'stop', { offset: 0, 'stop-color': '#7a5512' }); svgEl(lg, 'stop', { offset: 1, 'stop-color': '#b8821f' });
      const lb = svgEl(defs, 'linearGradient', { id: 'fe-c-bot', x1: 0, y1: 0, x2: 0, y2: 1 });
      svgEl(lb, 'stop', { offset: 0, 'stop-color': '#5d7186' }); svgEl(lb, 'stop', { offset: 1, 'stop-color': '#20354a' });
      const line = (ys) => xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('');
      if (lube) {
        // oil fills the gaps between the surfaces
        const oilPath = `${line(top)}L${W} ${bot[NPTS]}` + xs.slice().reverse().map((x, i) => `L${x.toFixed(1)} ${bot[NPTS - i].toFixed(1)}`).join('') + 'Z';
        svgEl(cSvg, 'path', { d: oilPath, fill: 'rgba(240,176,40,.55)' });
      }
      svgEl(cSvg, 'path', { d: `${line(bot)}L${W} 240L0 240Z`, fill: 'url(#fe-c-bot)' });
      svgEl(cSvg, 'path', { d: `${line(top)}L${W} 0L0 0Z`, fill: 'url(#fe-c-top)' });
      // contact spots
      let spots = 0, count = 0, startI = -1;
      for (let i = 0; i <= NPTS + 1; i++) {
        const t = i <= NPTS && touch[i];
        if (t) count++;
        if (t && startI < 0) startI = i;
        if (!t && startI >= 0) {
          spots++;
          const x1 = xs[startI], x2 = xs[i - 1], y = bot[Math.round((startI + i - 1) / 2)];
          svgEl(cSvg, 'path', { d: `M${x1 - 1} ${y}L${x2 + 1} ${y}`, stroke: '#ffef9a', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.35 });
          svgEl(cSvg, 'path', { d: `M${x1 - 1} ${y}L${x2 + 1} ${y}`, stroke: '#ff9a3c', 'stroke-width': 3.5, 'stroke-linecap': 'round' });
          startI = -1;
        }
      }
      // spots that just broke while sliding flash red for a moment
      for (const fl of flashes) svgEl(cSvg, 'circle', { cx: fl.x, cy: fl.y, r: 4 + (1 - fl.life) * 9, fill: 'none', stroke: '#ff5a4f', 'stroke-width': 2, opacity: Math.max(0, fl.life) });
      // labels and the press arrow
      svgEl(cSvg, 'text', { x: 14, y: 26, fill: '#fff3dc', 'font-weight': 700 }, 'BLOCK');
      svgEl(cSvg, 'text', { x: 14, y: 228, fill: '#dbe7f1', 'font-weight': 700 }, 'RAMP');
      const aw = 8 + p * 34;
      svgEl(cSvg, 'path', { d: `M${W - 46} 8V${8 + aw}`, stroke: '#47c6ff', 'stroke-width': 4 });
      svgEl(cSvg, 'path', { d: `M${W - 54} ${4 + aw}L${W - 46} ${18 + aw}L${W - 38} ${4 + aw}Z`, fill: '#47c6ff' });
      svgEl(cSvg, 'text', { x: W - 60, y: 22, fill: '#bfeaff', 'text-anchor': 'end', 'font-weight': 700 }, 'press N');
      if (sliding) {
        svgEl(cSvg, 'path', { d: 'M260 30H360', stroke: '#3ee08f', 'stroke-width': 4 });
        svgEl(cSvg, 'path', { d: 'M356 22L372 30L356 38Z', fill: '#3ee08f' });
        svgEl(cSvg, 'text', { x: 316, y: 54, fill: '#d6f0c2', 'text-anchor': 'middle', 'font-weight': 700 }, 'sliding');
      }
      const frac = count / (NPTS + 1);
      cSvg.setAttribute('aria-label', `Magnified edge of a block resting on a ramp. ${spots} contact spots touch, about ${Math.round(frac * 100)} percent of the surface.${lube ? ' Oil fills the gaps.' : ''}`);
      out.innerHTML = spots
        ? `<strong>${spots}</strong> contact spot${spots > 1 ? 's' : ''} · real contact ≈ <strong>${Math.max(1, Math.round(frac * 100))} %</strong> of the surface${lube ? ' · oil holds most peaks apart' : ''}`
        : 'Not touching at all: an oil film is carrying the whole load (that is how a well-oiled bearing runs).';
      return { touch, bot };
    }
    let prev = render();
    let handle = null;
    if (window.SimKit) {
      handle = SimKit.loop((dt) => {
        dt = Math.min(dt, 0.05);
        if (sliding) shift += dt * 60;
        for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].life -= dt * 2.2; if (flashes[i].life <= 0) flashes.splice(i, 1); }
        const now = render();
        // a spot that was touching and isn't any more has just been sheared apart
        if (sliding) for (let i = 2; i < now.touch.length; i += 6) if (prev.touch[i] && !now.touch[i] && flashes.length < 30) flashes.push({ x: (i / NPTS) * W, y: prev.bot[i], life: 1 });
        prev = now;
        if (!sliding && !flashes.length) handle.pause();
      }, { el: SimKit.stage(cSvg) });
      handle.pause();
    }
    on([press, oil], () => { prev = render(); });
    oil.addEventListener('change', () => { prev = render(); });
    if (slideBtn) slideBtn.addEventListener('click', () => {
      sliding = !sliding;
      slideBtn.setAttribute('aria-pressed', String(sliding));
      slideBtn.textContent = sliding ? 'Stop sliding' : 'Slide it';
      if (handle) handle.resume(); else prev = render();
    });
  }

  /* ───────── chart helper (canvas) ───────── */
  function chart(canvas, drawFn) {
    if (!canvas || !window.SimKit) return null;
    let ctx = null, w = 0, h = 0;
    const view = SimKit.canvas2d(canvas, { onResize(c, cw, ch) { ctx = c; w = cw; h = ch; redraw(); } });
    ctx = view.ctx; w = view.width; h = view.height;
    function redraw() { if (ctx && w > 0 && h > 0) { ctx.clearRect(0, 0, w, h); drawFn(ctx, w, h); } }
    return redraw;
  }
  function axes(c, box, xMax, xLabel, dark) {
    const ink = dark ? '#9fb3c8' : '#52606c', grid = dark ? '#22374b' : 'rgba(28,36,48,.12)';
    c.font = '11px ui-monospace, Menlo, monospace'; c.lineWidth = 1;
    for (let v = 0; v <= 100; v += 25) {
      const y = box.y + box.h - (v / 100) * box.h;
      c.strokeStyle = grid; c.beginPath(); c.moveTo(box.x, y); c.lineTo(box.x + box.w, y); c.stroke();
      c.fillStyle = ink; c.textAlign = 'right'; c.fillText(v + '%', box.x - 4, y + 4);
    }
    const step = xMax > 50 ? 15 : 10;
    for (let v = 0; v <= xMax; v += step) {
      const x = box.x + (v / xMax) * box.w;
      c.fillStyle = ink; c.textAlign = 'center'; c.fillText(v + '°', x, box.y + box.h + 14);
    }
    c.textAlign = 'center'; c.fillText(xLabel, box.x + box.w / 2, box.y + box.h + 28);
  }
  function curve(c, box, xMax, fn, color, width, dash) {
    c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash || []);
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const xv = (i / 200) * xMax, y = box.y + box.h - Math.max(0, Math.min(1, fn(xv))) * box.h, x = box.x + (xv / xMax) * box.w;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke(); c.setLineDash([]);
  }
  function lockZone(c, box, xMax, rho, dark) {
    const xr = box.x + (Math.min(rho, xMax) / xMax) * box.w;
    c.fillStyle = dark ? 'rgba(62,224,143,.14)' : 'rgba(46,125,79,.13)';
    c.fillRect(box.x, box.y, xr - box.x, box.h);
    c.strokeStyle = dark ? '#3ee08f' : '#2e7d4f'; c.setLineDash([4, 3]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(xr, box.y); c.lineTo(xr, box.y + box.h); c.stroke(); c.setLineDash([]);
    c.fillStyle = dark ? '#8ff0bd' : '#2e7d4f'; c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'left';
    if (xr - box.x > 46) c.fillText('holds', box.x + 5, box.y + 13);
    else c.fillText('holds ←', xr + 4, box.y + 13);
    // 50 % line
    const y50 = box.y + box.h / 2;
    c.strokeStyle = dark ? 'rgba(255,192,120,.6)' : 'rgba(182,93,12,.55)'; c.setLineDash([2, 3]);
    c.beginPath(); c.moveTo(box.x, y50); c.lineTo(box.x + box.w, y50); c.stroke(); c.setLineDash([]);
  }

  /* ───────── Ramp Lab: efficiency against angle ───────── */
  const effCanvas = $('fe-eff-chart');
  if (effCanvas) {
    const tilt = $('fe-tilt'), mu = $('fe-mu'), surface = $('fe-surface');
    const redraw = chart(effCanvas, (c, w, h) => {
      const box = { x: 36, y: 10, w: w - 46, h: h - 46 };
      const th = +tilt.value, muS = +mu.value, muK = F.kineticMu(muS), rho = F.frictionAngle(muS);
      lockZone(c, box, 60, rho, true);
      axes(c, box, 60, 'ramp angle θ', true);
      curve(c, box, 60, (a) => F.rampEfficiency(a, muK), '#ffc078', 2.5);
      const eff = F.rampEfficiency(th, muK);
      const x = box.x + (th / 60) * box.w, y = box.y + box.h - eff * box.h;
      c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#f0f6fb'; c.font = '700 12px ui-monospace, Menlo, monospace';
      c.textAlign = x > box.x + box.w - 70 ? 'right' : 'left';
      c.fillText(Math.round(eff * 100) + ' %', x + (c.textAlign === 'right' ? -8 : 8), Math.max(box.y + 12, y - 8));
      effCanvas.setAttribute('aria-label', `Efficiency of pulling up the ramp against its angle. At ${th} degrees it is ${Math.round(eff * 100)} percent. Ramps gentler than ${fmt(rho, 1)} degrees hold the block by themselves.`);
    });
    if (redraw) { on([tilt, mu], redraw); surface.addEventListener('change', redraw); }
  }

  /* ───────── 3 · block and tackle: every strand's tension ───────── */
  const tSvg = $('fe-tackle-svg');
  if (tSvg) {
    const strands = $('fe-strands'), sheave = $('fe-sheave'), load = $('fe-load');
    const draw = () => {
      const r = F.pulley({ strands: +strands.value, sheave: +sheave.value, mass: +load.value, lift: 1 });
      const n = r.strands, e = Math.min(1, +sheave.value);
      const gap = 46, x0 = 70, topY = 62, botY = 206, beamY = 22, R = gap / 2 - 2;
      const xs = Array.from({ length: n + 1 }, (_, k) => x0 + k * gap);
      const T = xs.map((_, k) => r.effort * Math.pow(e, k)); // T[0] is your hand, T[k] strand k
      const maxT = Math.max(...T);
      tSvg.replaceChildren();
      tSvg.setAttribute('viewBox', `0 0 ${Math.max(360, x0 + n * gap + 120)} 320`);
      svgEl(tSvg, 'rect', { x: 20, y: beamY - 10, width: x0 + n * gap + 30, height: 12, rx: 3, fill: '#5d7186' });
      for (let i = 0; i < 9; i++) svgEl(tSvg, 'path', { d: `M${30 + i * ((x0 + n * gap) / 8)} ${beamY - 10}l-8 -8`, stroke: '#5d7186', 'stroke-width': 2 });
      // top block housing
      const topWheels = [], botWheels = [];
      for (let k = 0; k < n; k++) (k % 2 === 0 ? topWheels : botWheels).push((xs[k] + xs[k + 1]) / 2);
      svgEl(tSvg, 'path', { d: `M${(xs[0] + xs[n]) / 2} ${beamY}V${topY - R - 6}`, stroke: '#9fb3c8', 'stroke-width': 4 });
      svgEl(tSvg, 'rect', { x: topWheels[0] - R - 6, y: topY - R - 8, width: topWheels[topWheels.length - 1] - topWheels[0] + 2 * R + 12, height: 10, rx: 3, fill: '#9fb3c8' });
      const lowY = botY + R + 8;
      const lx1 = n > 1 ? botWheels[0] - R - 6 : xs[1] - 30, lx2 = n > 1 ? botWheels[botWheels.length - 1] + R + 6 : xs[1] + 30;
      const bx1 = Math.min(lx1, n % 2 ? xs[n] - 8 : lx1), bx2 = Math.max(lx2, n % 2 ? xs[n] + 8 : lx2);
      const loadY = n > 1 ? lowY + 18 : botY + 14;
      // strands (width shows tension)
      const tcol = (t) => `hsl(${42 - 30 * (t / maxT - T[n] / maxT) / Math.max(0.0001, 1 - T[n] / maxT)}, 95%, 60%)`;
      for (let k = 1; k <= n; k++) {
        const fromTop = k % 2 === 1; // odd strands come down from a top wheel
        let y1 = topY, y2 = botY;
        if (k === n) { if (fromTop) y2 = n > 1 ? lowY - 4 : loadY; else y1 = beamY; }
        svgEl(tSvg, 'path', { d: `M${xs[k]} ${y1}V${y2}`, stroke: tcol(T[k]), 'stroke-width': 1.5 + 5 * T[k] / maxT, 'stroke-linecap': 'round' });
        svgEl(tSvg, 'text', { x: xs[k], y: 120 + (k % 2) * 22, fill: '#f0f6fb', 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, 'paint-order': 'stroke', stroke: '#132131', 'stroke-width': 4 }, fmt(T[k], 1));
      }
      // your hand's rope
      svgEl(tSvg, 'path', { d: `M${xs[0]} ${topY}V268`, stroke: '#3ee08f', 'stroke-width': 1.5 + 5 * T[0] / maxT, 'stroke-linecap': 'round' });
      svgEl(tSvg, 'path', { d: `M${xs[0] - 8} 262L${xs[0]} 280L${xs[0] + 8} 262Z`, fill: '#3ee08f' });
      svgEl(tSvg, 'text', { x: xs[0], y: 298, fill: '#8ff0bd', 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 12 }, `you pull ${fmt(r.effort, 1)} N`);
      // wheels: the rope wraps over the top ones and under the bottom ones; warm rims show their loss
      const rim = `rgba(255,107,74,${Math.min(1, (1 - e) * 6)})`;
      const wheel = (cx, cy, over) => {
        svgEl(tSvg, 'circle', { cx, cy, r: R, fill: '#1b2d40', stroke: rim, 'stroke-width': 3 });
        svgEl(tSvg, 'circle', { cx, cy, r: 3.5, fill: '#9fb3c8' });
        svgEl(tSvg, 'path', { d: `M${cx - R} ${cy}A${R} ${R} 0 0 ${over ? 1 : 0} ${cx + R} ${cy}`, fill: 'none', stroke: '#ffd23f', 'stroke-width': 3 });
      };
      topWheels.forEach((cx) => wheel(cx, topY, true));
      if (n > 1) {
        svgEl(tSvg, 'rect', { x: bx1, y: lowY - 2, width: bx2 - bx1, height: 10, rx: 3, fill: '#9fb3c8' });
        botWheels.forEach((cx) => wheel(cx, botY, false));
      }
      // the load
      const lc = n > 1 ? (bx1 + bx2) / 2 : xs[1];
      svgEl(tSvg, 'path', { d: `M${lc} ${n > 1 ? lowY + 8 : loadY}V${loadY + 2}`, stroke: '#9fb3c8', 'stroke-width': 3 });
      svgEl(tSvg, 'rect', { x: lc - 36, y: loadY + 2, width: 72, height: 40, rx: 4, fill: '#7a5512', stroke: '#d6a24a', 'stroke-width': 2 });
      svgEl(tSvg, 'text', { x: lc, y: loadY + 20, fill: '#fff3dc', 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 12 }, `${load.value} kg`);
      svgEl(tSvg, 'text', { x: lc, y: loadY + 35, fill: '#fff3dc', 'text-anchor': 'middle', 'font-size': 11 }, `${fmt(r.load, 0)} N`);
      // legend
      const lx = x0 + n * gap + 34;
      svgEl(tSvg, 'text', { x: lx, y: 90, fill: '#9fb3c8', 'font-size': 11, 'font-weight': 700 }, 'STRAND PULLS (N)');
      svgEl(tSvg, 'text', { x: lx, y: 108, fill: '#dbe7f1', 'font-size': 11 }, 'Each wheel passes on');
      svgEl(tSvg, 'text', { x: lx, y: 123, fill: '#dbe7f1', 'font-size': 11 }, `${Math.round(e * 100)} % of the pull,`);
      svgEl(tSvg, 'text', { x: lx, y: 138, fill: '#dbe7f1', 'font-size': 11 }, 'so strands far from');
      svgEl(tSvg, 'text', { x: lx, y: 153, fill: '#dbe7f1', 'font-size': 11 }, 'your hand carry less.');
      svgEl(tSvg, 'text', { x: lx, y: 178, fill: '#ffc078', 'font-size': 11, 'font-weight': 700 }, `They add up to ${fmt(r.load, 0)} N.`);
      tSvg.setAttribute('aria-label', `Block and tackle with ${n} supporting strand${n > 1 ? 's' : ''}. You pull ${fmt(r.effort, 1)} newtons; the strands carry ${T.slice(1).map((t) => fmt(t, 1)).join(', ')} newtons, which add up to the ${fmt(r.load, 0)} newton load.`);
    };
    on([strands, sheave, load], draw); draw();
  }

  /* ───────── 4 · screw efficiency chart and live table ───────── */
  const sCanvas = $('fe-screw-chart');
  if (sCanvas) {
    const muIn = $('fe-screw-mu'), muOut = $('fe-screw-mu-o'), caption = $('fe-screw-caption');
    const rows = [...document.querySelectorAll('tr[data-lead]')];
    let hover = null;
    const redraw = chart(sCanvas, (c, w, h) => {
      const mu = +muIn.value, rho = F.frictionAngle(mu);
      const box = { x: 40, y: 12, w: w - 54, h: h - 50 };
      lockZone(c, box, 45, rho, false);
      axes(c, box, 45, 'lead angle λ', false);
      curve(c, box, 45, (l) => F.screwEfficiency(l, 0.005), '#1f6585', 2, [6, 4]);
      curve(c, box, 45, (l) => F.screwEfficiency(l, mu), '#b65d0c', 3);
      c.fillStyle = '#1f6585'; c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'right';
      c.fillText('ball screw (rolling, μ ≈ 0.005)', box.x + box.w - 4, box.y + 14);
      rows.forEach((tr) => {
        const l = +tr.dataset.lead, eff = F.screwEfficiency(l, mu);
        const x = box.x + (l / 45) * box.w, y = box.y + box.h - eff * box.h, hot = tr === hover;
        c.fillStyle = l <= rho ? '#2e7d4f' : '#b65d0c';
        c.beginPath(); c.arc(x, y, hot ? 7 : 4.5, 0, Math.PI * 2); c.fill();
        if (hot) {
          c.fillStyle = '#1c2430'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = x > box.x + box.w * 0.6 ? 'right' : 'left';
          c.fillText(`${tr.cells[1].textContent}: ${Math.round(eff * 100)} %`, x + (c.textAlign === 'right' ? -10 : 10), y + 16);
        }
      });
      sCanvas.setAttribute('aria-label', `Screw efficiency against lead angle for mu ${fmt(mu, 2)}. Threads below ${fmt(rho, 1)} degrees self-lock and are under 50 percent efficient.`);
    });
    const sync = () => {
      const mu = +muIn.value, rho = F.frictionAngle(mu);
      muOut.textContent = fmt(mu, 2);
      if (caption) caption.textContent = `A steel screw in its nut, μ = ${fmt(mu, 2)}, so ρ ≈ ${fmt(rho, 1)}°`;
      rows.forEach((tr) => {
        const l = +tr.dataset.lead, eff = F.screwEfficiency(l, mu), holds = F.selfLocks(l, mu);
        tr.cells[2].textContent = Math.round(eff * 100) + ' %';
        tr.cells[3].textContent = holds ? 'Holds' : 'Slips back';
        tr.classList.toggle('fe-holds', holds);
      });
      if (redraw) redraw();
    };
    rows.forEach((tr) => {
      tr.addEventListener('mouseenter', () => { hover = tr; redraw && redraw(); });
      tr.addEventListener('mouseleave', () => { hover = null; redraw && redraw(); });
    });
    muIn.addEventListener('input', sync); sync();
  }
})();

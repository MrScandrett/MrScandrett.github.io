// Pygame Game Loop: the input, update, render loop and the collision boxes.
// Loaded by lessons/computer-science/graphics-and-games/pygame-game-loop.html
(function () {
  'use strict';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ══════════════════════════════════════════
     PYTHON CODE — displayed and phase-synced
     Each line: [phase, html]
  ══════════════════════════════════════════ */
  function py(parts) { return parts; }
  const CODE = [
    ['',       '<span class="k">import</span> <span class="va">pygame</span>  <span class="cm"># load the pygame library</span>'],
    ['',       ''],
    ['',       '<span class="va">pygame</span>.<span class="fn">init</span>()  <span class="cm"># start up all of pygame\'s subsystems</span>'],
    ['',       '<span class="va">screen</span> = <span class="va">pygame</span>.display.<span class="fn">set_mode</span>((<span class="nm">640</span>, <span class="nm">480</span>))  <span class="cm"># open a 640×480 game window</span>'],
    ['',       '<span class="va">clock</span>  = <span class="va">pygame</span>.time.<span class="fn">Clock</span>()  <span class="cm"># tracks time so we can measure each frame</span>'],
    ['',       '<span class="va">player</span> = <span class="va">pygame</span>.<span class="fn">Rect</span>(<span class="nm">280</span>, <span class="nm">440</span>, <span class="nm">80</span>, <span class="nm">16</span>)  <span class="cm"># paddle: x, y, width, height</span>'],
    ['',       '<span class="va">ball</span>   = <span class="va">pygame</span>.<span class="fn">Rect</span>(<span class="nm">80</span>, <span class="nm">60</span>, <span class="nm">24</span>, <span class="nm">24</span>)  <span class="cm"># ball: x, y, width, height</span>'],
    ['',       '<span class="va">vx</span>, <span class="va">vy</span>, <span class="va">score</span>, <span class="va">dt</span> = <span class="nm">200</span>, <span class="nm">160</span>, <span class="nm">0</span>, <span class="nm">0</span>  <span class="cm"># ball speed, score, frame time</span>'],
    ['',       ''],
    ['',       '<span class="va">running</span> = <span class="k">True</span>  <span class="cm"># stays True until the player quits</span>'],
    ['',       '<span class="k">while</span> <span class="va">running</span>:  <span class="cm"># the game loop — repeats every single frame</span>'],
    ['input',  '    <span class="cm"># ── 1 · INPUT ──────────────────────</span>'],
    ['input',  '    <span class="k">for</span> <span class="va">event</span> <span class="k">in</span> <span class="va">pygame</span>.event.<span class="fn">get</span>():  <span class="cm"># drain every event since last frame</span>'],
    ['input',  '        <span class="k">if</span> <span class="va">event</span>.type == <span class="va">pygame</span>.QUIT:  <span class="cm"># did the player click the ✕ button?</span>'],
    ['input',  '            <span class="va">running</span> = <span class="k">False</span>  <span class="cm"># stop the loop next time it checks</span>'],
    ['input',  '    <span class="va">keys</span> = <span class="va">pygame</span>.key.<span class="fn">get_pressed</span>()  <span class="cm"># snapshot of every key held right now</span>'],
    ['',       ''],
    ['update', '    <span class="cm"># ── 2 · UPDATE ─────────────────────</span>'],
    ['update', '    <span class="k">if</span> <span class="va">keys</span>[<span class="va">pygame</span>.K_LEFT]:  <span class="va">player</span>.x -= <span class="nm">300</span> * <span class="va">dt</span>  <span class="cm"># left held → slide paddle left</span>'],
    ['update', '    <span class="k">if</span> <span class="va">keys</span>[<span class="va">pygame</span>.K_RIGHT]: <span class="va">player</span>.x += <span class="nm">300</span> * <span class="va">dt</span>  <span class="cm"># right held → slide paddle right</span>'],
    ['update', '    <span class="va">ball</span>.x += <span class="va">vx</span> * <span class="va">dt</span>  <span class="cm"># move the ball horizontally this frame</span>'],
    ['update', '    <span class="va">ball</span>.y += <span class="va">vy</span> * <span class="va">dt</span>  <span class="cm"># move the ball vertically this frame</span>'],
    ['update', '    <span class="k">if</span> <span class="va">ball</span>.left &lt; <span class="nm">0</span> <span class="k">or</span> <span class="va">ball</span>.right &gt; <span class="nm">640</span>: <span class="va">vx</span> = -<span class="va">vx</span>  <span class="cm"># hit a side wall → bounce sideways</span>'],
    ['update', '    <span class="k">if</span> <span class="va">ball</span>.top &lt; <span class="nm">0</span>: <span class="va">vy</span> = -<span class="va">vy</span>  <span class="cm"># hit the ceiling → bounce down</span>'],
    ['update', '    <span class="k">if</span> <span class="va">player</span>.<span class="fn">colliderect</span>(<span class="va">ball</span>):  <span class="cm"># did the paddle just touch the ball?</span>'],
    ['update', '        <span class="va">score</span> += <span class="nm">1</span>  <span class="cm"># point scored</span>'],
    ['update', '        <span class="va">ball</span>.topleft = (<span class="nm">80</span>, <span class="nm">60</span>)  <span class="cm"># reset the ball to its start spot</span>'],
    ['',       ''],
    ['render', '    <span class="cm"># ── 3 · RENDER ─────────────────────</span>'],
    ['render', '    <span class="va">screen</span>.<span class="fn">fill</span>((<span class="nm">15</span>, <span class="nm">18</span>, <span class="nm">32</span>))  <span class="cm"># wipe the whole screen before redrawing</span>'],
    ['render', '    <span class="va">pygame</span>.draw.<span class="fn">rect</span>(<span class="va">screen</span>, (<span class="nm">55</span>, <span class="nm">118</span>, <span class="nm">171</span>), <span class="va">player</span>)  <span class="cm"># draw the paddle</span>'],
    ['render', '    <span class="va">pygame</span>.draw.<span class="fn">ellipse</span>(<span class="va">screen</span>, (<span class="nm">255</span>, <span class="nm">212</span>, <span class="nm">59</span>), <span class="va">ball</span>)  <span class="cm"># draw the ball</span>'],
    ['render', '    <span class="va">pygame</span>.display.<span class="fn">flip</span>()  <span class="cm"># show this finished frame on screen</span>'],
    ['render', '    <span class="va">dt</span> = <span class="va">clock</span>.<span class="fn">tick</span>(<span class="nm">60</span>) / <span class="nm">1000</span>  <span class="cm"># cap at 60 FPS, measure this frame\'s time</span>'],
    ['',       ''],
    ['',       '<span class="va">pygame</span>.<span class="fn">quit</span>()  <span class="cm"># clean up pygame when the loop ends</span>'],
  ];

  const codeBody = document.getElementById('code-body');
  const lineEls = CODE.map(function (row) {
    const el = document.createElement('span');
    el.className = 'cl';
    el.dataset.phase = row[0];
    el.innerHTML = row[1] || ' ';
    codeBody.appendChild(el);
    return el;
  });

  /* Starter panel shows the same code (independent copy for the copy button) */
  const starterBody = document.getElementById('starter-body');
  CODE.forEach(function (row) {
    const el = document.createElement('span');
    el.className = 'cl';
    el.innerHTML = row[1] || ' ';
    starterBody.appendChild(el);
  });

  document.getElementById('copy-btn').addEventListener('click', function () {
    const text = Array.from(starterBody.children).map(function (el) { return el.textContent; }).join('\n');
    const btn = this;
    navigator.clipboard.writeText(text).then(function () {
      btn.textContent = '✓ Copied!';
      setTimeout(function () { btn.textContent = '⧉ Copy'; }, 1600);
    });
  });

  /* ══════════════════════════════════════════
     THE GAME — a faithful port of catch.py
     Logic space: 640 x 480, scaled to canvas
  ══════════════════════════════════════════ */
  const GW = 640, GH = 480;
  const game = {
    player: { x: 280, y: 440, w: 80, h: 16 },
    ball: { x: 80, y: 60, w: 24, h: 24 },
    vx: 200, vy: 160, score: 0, dt: 1 / 60,
    left: false, right: false,
    flash: 0,
  };

  const canvas = document.getElementById('pg-canvas');
  const outer = document.getElementById('sim-outer');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = outer.clientWidth; H = outer.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR * W / GW, 0, 0, DPR * H / GH, 0, 0);
  }
  window.addEventListener('resize', resize);
  SimKit.frame('#pg-canvas', resize);

  /* keyboard input (the real INPUT phase) */
  window.addEventListener('keydown', function (e) { if (e.target.closest?.('[data-explain], [data-code-hints], #syntax-tip')) return;
    if (e.key === 'ArrowLeft')  { game.left = true;  e.preventDefault(); }
    if (e.key === 'ArrowRight') { game.right = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft')  game.left = false;
    if (e.key === 'ArrowRight') game.right = false;
  });
  function holdBtn(id, prop) {
    const el = document.getElementById(id);
    ['pointerdown'].forEach(function (ev) { el.addEventListener(ev, function (e) { game[prop] = true; e.preventDefault(); }); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { game[prop] = false; }); });
  }
  holdBtn('btn-left', 'left');
  holdBtn('btn-right', 'right');

  /* phase highlighting */
  const phEls = { input: document.getElementById('ph-input'), update: document.getElementById('ph-update'), render: document.getElementById('ph-render') };
  function litPhase(phase) {
    Object.keys(phEls).forEach(function (k) { phEls[k].classList.remove('lit-input', 'lit-update', 'lit-render'); });
    lineEls.forEach(function (el) { el.classList.remove('hl-input', 'hl-update', 'hl-render'); });
    if (!phase) return;
    phEls[phase].classList.add('lit-' + phase);
    lineEls.forEach(function (el) { if (el.dataset.phase === phase) el.classList.add('hl-' + phase); });
  }

  /* one full frame of the game — mirrors catch.py exactly */
  function phaseInput() {
    /* keys were captured by listeners; nothing to drain in JS */
  }
  function phaseUpdate(dt) {
    const g = game;
    if (g.left)  g.player.x -= 300 * dt;
    if (g.right) g.player.x += 300 * dt;
    g.player.x = clamp(g.player.x, 0, GW - g.player.w);
    g.ball.x += g.vx * dt;
    g.ball.y += g.vy * dt;
    if (g.ball.x < 0)              { g.ball.x = 0; g.vx = -g.vx; }
    if (g.ball.x + g.ball.w > GW)  { g.ball.x = GW - g.ball.w; g.vx = -g.vx; }
    if (g.ball.y < 0)              { g.ball.y = 0; g.vy = -g.vy; }
    if (g.ball.y + g.ball.h > GH)  { g.ball.y = GH - g.ball.h; g.vy = -g.vy; } /* floor bounce so browser demo never stalls */
    const a = g.player, b = g.ball;
    if (a.x + a.w > b.x && a.x < b.x + b.w && a.y + a.h > b.y && a.y < b.y + b.h) {
      g.score += 1;
      g.flash = 1;
      g.ball.x = 40 + Math.random() * (GW - 120);
      g.ball.y = 60;
      if (g.vy < 0) g.vy = -g.vy;
      document.getElementById('hud-score').textContent = 'SCORE ' + g.score;
    }
    if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 3);
  }
  function phaseRender() {
    const g = game;
    ctx.fillStyle = g.flash > 0 ? 'rgb(' + Math.round(15 + 40 * g.flash) + ',' + Math.round(18 + 60 * g.flash) + ',32)' : '#0f1220';
    ctx.fillRect(0, 0, GW, GH);
    /* faint grid — helps the "everything is redrawn" idea land */
    ctx.strokeStyle = 'rgba(55,118,171,0.08)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= GW; gx += 64) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, GH); ctx.stroke(); }
    for (let gy = 0; gy <= GH; gy += 64) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(GW, gy); ctx.stroke(); }
    ctx.fillStyle = '#3776ab';
    ctx.fillRect(g.player.x, g.player.y, g.player.w, g.player.h);
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.ellipse(g.ball.x + g.ball.w / 2, g.ball.y + g.ball.h / 2, g.ball.w / 2, g.ball.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ── run modes: 60fps / slow-motion / paused-step ── */
  let mode = 'run'; /* run | slow | pause */
  let slowTimer = null, slowStep = 0;
  const btnRun = document.getElementById('btn-run');
  const btnSlow = document.getElementById('btn-slow');
  const btnStep = document.getElementById('btn-step');

  function setMode(m) {
    mode = m;
    btnRun.classList.toggle('active', m === 'run');
    btnRun.textContent = m === 'run' ? '▶ Running' : '▶ Run';
    btnSlow.classList.toggle('active', m === 'slow');
    if (slowTimer) { clearInterval(slowTimer); slowTimer = null; }
    if (m === 'slow') {
      slowStep = 0;
      slowTimer = setInterval(slowBeat, 500 / 3); /* 3 sub-beats per 2fps frame */
      document.getElementById('hud-fps').textContent = '2 FPS';
    } else if (m === 'run') {
      litPhase(null);
      document.getElementById('hud-fps').textContent = '60 FPS';
    } else {
      document.getElementById('hud-fps').textContent = 'PAUSED';
    }
  }
  btnRun.addEventListener('click', function () { setMode('run'); });
  btnSlow.addEventListener('click', function () { setMode(mode === 'slow' ? 'pause' : 'slow'); });
  btnStep.addEventListener('click', function () {
    if (mode !== 'pause') setMode('pause');
    stepPhases();
  });

  function slowBeat() {
    const phases = ['input', 'update', 'render'];
    const p = phases[slowStep % 3];
    litPhase(p);
    if (p === 'input') phaseInput();
    if (p === 'update') phaseUpdate(0.5);   /* slow-mo dt: half a second per frame */
    if (p === 'render') phaseRender();
    slowStep++;
  }
  let pauseStep = 0;
  function stepPhases() {
    const phases = ['input', 'update', 'render'];
    const p = phases[pauseStep % 3];
    litPhase(p);
    if (p === 'input') phaseInput();
    if (p === 'update') phaseUpdate(1 / 60);
    if (p === 'render') phaseRender();
    pauseStep++;
  }

  let last = performance.now();
  function mainLoop(now) {
    SimKit.frame('#pg-canvas', mainLoop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!W || !H) return;
    if (mode === 'run') {
      phaseInput();
      phaseUpdate(dt);
      phaseRender();
    }
  }
  SimKit.frame('#pg-canvas', mainLoop);

  /* ══════════════════════════════════════════
     FRAME RATE LAB
  ══════════════════════════════════════════ */
  let labFps = 60, labMode = 'naive';
  let runnerX = 0, labAcc = 0, crossStart = performance.now(), lastCross = null;
  const runner = document.getElementById('race-runner');
  const track = document.getElementById('race-track');

  document.querySelectorAll('.fps-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.fps-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      labFps = parseInt(b.dataset.fps, 10);
      updateFpsVerdict();
    });
  });
  const modeNaive = document.getElementById('mode-naive');
  const modeDt = document.getElementById('mode-dt');
  modeNaive.addEventListener('click', function () { labMode = 'naive'; modeNaive.classList.add('active'); modeDt.classList.remove('active'); updateFpsVerdict(); });
  modeDt.addEventListener('click', function () { labMode = 'dt'; modeDt.classList.add('active'); modeNaive.classList.remove('active'); updateFpsVerdict(); });

  function updateFpsVerdict() {
    const v = document.getElementById('fps-verdict');
    if (labMode === 'naive') {
      if (labFps >= 60) v.innerHTML = '<strong>x += 4 per frame</strong> at 60 FPS = 240 pixels per second. Looks fine… but the speed is secretly chained to the frame rate.';
      else v.innerHTML = '<strong>Broken!</strong> Same code, but at ' + labFps + ' FPS the rocket only moves ' + (4 * labFps) + ' px/s instead of 240. On a slow computer, your whole game runs in slow motion — enemies, jumps, everything.';
    } else {
      v.innerHTML = '<strong>x += 240 * dt</strong> — dt is the real time the last frame took. Fewer frames → bigger dt → bigger steps. It looks choppier at ' + labFps + ' FPS, but it arrives at the same time. Speed now lives in the real world, not in the frame rate.';
    }
  }

  let labLast = performance.now();
  setInterval(function () {
    const now = performance.now();
    const elapsed = (now - labLast) / 1000;
    labLast = now;
    labAcc += elapsed;
    const frameTime = 1 / labFps;
    while (labAcc >= frameTime) {
      labAcc -= frameTime;
      /* one simulated frame */
      if (labMode === 'naive') runnerX += 4;           /* pixels per frame */
      else runnerX += 240 * frameTime;                  /* pixels per second */
    }
    const tw = track.clientWidth - 40;
    if (runnerX > tw) {
      lastCross = ((now - crossStart) / 1000).toFixed(2);
      crossStart = now;
      runnerX = 0;
    }
    runner.style.left = (6 + runnerX) + 'px';
  }, 1000 / 60);

  /* ══════════════════════════════════════════
     AABB LAB
  ══════════════════════════════════════════ */
  const stage = document.getElementById('aabb-stage');
  const rects = { a: document.getElementById('aabb-a'), b: document.getElementById('aabb-b') };
  const pos = { a: { x: 30, y: 60 }, b: { x: 210, y: 40 } };

  function placeRects() {
    rects.a.style.left = pos.a.x + 'px'; rects.a.style.top = pos.a.y + 'px';
    rects.b.style.left = pos.b.x + 'px'; rects.b.style.top = pos.b.y + 'px';
    checkAABB();
  }

  function checkAABB() {
    const a = { left: pos.a.x, top: pos.a.y, right: pos.a.x + 90, bottom: pos.a.y + 64 };
    const b = { left: pos.b.x, top: pos.b.y, right: pos.b.x + 70, bottom: pos.b.y + 84 };
    const checks = [a.right > b.left, a.left < b.right, a.bottom > b.top, a.top < b.bottom];
    checks.forEach(function (ok, i) {
      document.getElementById('chk-' + i).classList.toggle('true', ok);
    });
    const hit = checks.every(Boolean);
    stage.classList.toggle('hit', hit);
    const res = document.getElementById('aabb-result');
    res.textContent = 'player.colliderect(coin) → ' + (hit ? 'True' : 'False');
    res.classList.toggle('hit', hit);
  }

  let drag = null;
  stage.addEventListener('pointerdown', function (e) {
    const key = e.target === rects.a ? 'a' : (e.target === rects.b ? 'b' : null);
    if (!key) return;
    const sr = stage.getBoundingClientRect();
    drag = { key: key, dx: e.clientX - sr.left - pos[key].x, dy: e.clientY - sr.top - pos[key].y };
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) return;
    const sr = stage.getBoundingClientRect();
    const w = drag.key === 'a' ? 90 : 70, h = drag.key === 'a' ? 64 : 84;
    pos[drag.key].x = clamp(e.clientX - sr.left - drag.dx, 0, sr.width - w);
    pos[drag.key].y = clamp(e.clientY - sr.top - drag.dy, 0, sr.height - h);
    placeRects();
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) {
    stage.addEventListener(ev, function () { drag = null; });
  });

  /* keyboard access for the AABB lab */
  [rects.a, rects.b].forEach(function (el) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'Draggable box — use arrow keys to move');
    el.addEventListener('keydown', function (e) {
      const key = el === rects.a ? 'a' : 'b';
      const step = 8;
      const sr = stage.getBoundingClientRect();
      const w = key === 'a' ? 90 : 70, h = key === 'a' ? 64 : 84;
      if (e.key === 'ArrowLeft')  { pos[key].x = clamp(pos[key].x - step, 0, sr.width - w); e.preventDefault(); }
      if (e.key === 'ArrowRight') { pos[key].x = clamp(pos[key].x + step, 0, sr.width - w); e.preventDefault(); }
      if (e.key === 'ArrowUp')    { pos[key].y = clamp(pos[key].y - step, 0, sr.height - h); e.preventDefault(); }
      if (e.key === 'ArrowDown')  { pos[key].y = clamp(pos[key].y + step, 0, sr.height - h); e.preventDefault(); }
      placeRects();
    });
  });

  /* init */
  placeRects();
  updateFpsVerdict();
})();

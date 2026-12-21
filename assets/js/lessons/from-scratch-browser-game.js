/* from-scratch-browser-game.js
 * Interactive Canvas Game Studio featuring:
 *  - Blocks-first Scratch visual script editor (add, toggle, reorder, edit, JS hints)
 *  - Live Stage viewport + Build Steps 1–5 + Design / Explain inspectors
 *  - Editable Code view with safe sandboxed iframe runner
 *  - One-click standalone single-file HTML export
 */
(() => {
  'use strict';

  const root = document.getElementById('game-studio-primary');
  if (!root) return;

  /* ── Canvas & Core Refs ──────────────────────────────────────────────── */
  const canvas = document.getElementById('fs-canvas');
  const ctx = canvas.getContext('2d');
  const sandboxFrame = document.getElementById('fs-sandbox-frame');

  const W = 480;
  const H = 300;
  canvas.width = W;
  canvas.height = H;

  const $ = id => document.getElementById(id);
  const scoreHud = $('fs-hud-score');
  const bestHud = $('fs-hud-best');
  const livesHud = $('fs-hud-lives');
  const fpsHud = $('fs-hud-fps');
  const vpMode = $('fs-vp-mode');
  const vpTitle = $('fs-vp-title');
  const telemetryEl = $('fs-telemetry');
  const statusEl = $('fs-status');
  const codeEditor = $('fs-code-editor');
  const codeNote = $('fs-code-note');
  const codeErr = $('fs-code-error');
  const runCodeBtn = $('fs-btn-run-code');
  const syncCodeBtn = $('fs-btn-sync-code');
  const jsPreview = $('fs-js-preview');
  const explainStepTitle = $('fs-explain-step-title');
  const explainStepBody = $('fs-explain-step-body');
  const explainTryBtn = $('fs-explain-try');
  const aabbBox = $('fs-aabb-checks');
  const blocksCanvas = $('fs-blocks-canvas');
  const paletteScroll = $('fs-pal-scroll');
  const showJsCheck = $('fs-blocks-showjs');

  const ledEls = [
    $('fs-led-input'),
    $('fs-led-update'),
    $('fs-led-collide'),
    $('fs-led-render')
  ];

  /* ── Themes, Colors & Starter Templates ──────────────────────────────── */
  const THEMES = {
    midnight: {
      name: 'Midnight Grid', bg: '#0a0f1d', grid: 'rgba(59,130,246,0.1)',
      text: '#f8fafc', sub: '#93c5fd', enemy: '#ef4444', coin: '#fbbf24', heart: '#22c55e',
      overlay: 'rgba(2,6,23,0.62)'
    },
    crt: {
      name: 'Arcade CRT', bg: '#05140d', grid: 'rgba(16,185,129,0.12)',
      text: '#d1fae5', sub: '#6ee7b7', enemy: '#fb7185', coin: '#fde047', heart: '#34d399',
      overlay: 'rgba(2,20,12,0.72)'
    },
    sky: {
      name: 'Sky Daylight', bg: '#dbeafe', grid: 'rgba(29,78,216,0.11)',
      text: '#0f172a', sub: '#1e40af', enemy: '#dc2626', coin: '#d97706', heart: '#16a34a',
      overlay: 'rgba(239,246,255,0.78)'
    },
    blueprint: {
      name: 'Paper Blueprint', bg: '#0c3b6e', grid: 'rgba(255,255,255,0.15)',
      text: '#f8fafc', sub: '#bae6fd', enemy: '#fb923c', coin: '#fde047', heart: '#4ade80',
      overlay: 'rgba(7,35,66,0.72)'
    },
    forest: {
      name: 'Forest Night', bg: '#0f1f18', grid: 'rgba(134,239,172,0.09)',
      text: '#ecfdf5', sub: '#86efac', enemy: '#f97316', coin: '#facc15', heart: '#4ade80',
      overlay: 'rgba(8,22,15,0.72)'
    }
  };

  const PLAYER_COLORS = [
    { name: 'Blue', hex: '#3b82f6' },
    { name: 'Cyan', hex: '#06b6d4' },
    { name: 'Violet', hex: '#8b5cf6' },
    { name: 'Amber', hex: '#f59e0b' },
    { name: 'Emerald', hex: '#10b981' },
    { name: 'Rose', hex: '#f43f5e' }
  ];

  const TEMPLATES = {
    dodge: {
      title: 'Dodge Squares',
      theme: 'midnight',
      shape: 'robot',
      playerColor: '#3b82f6',
      speed: 4,
      playerSize: 28,
      lives: 3,
      enemySpeed: 2.2,
      spawnRate: 1.0,
      scoreMode: 'time',
      enemyRatio: 1.0,
      clearCanvas: true,
      hitboxes: false,
      particles: true,
      powerups: false,
      deltaTime: true,
      saveHighScore: true,
      wrapEdges: false,
      rainbowTrail: false,
      shield: false,
      scoreMultiplier: 1,
      speedRamp: true,
      enemyAction: 'hit1',
      starValue: 10,
      heartValue: 1,
      sound: false,
      hitLabel: 'Dodge the red squares!',
      desc: 'Classic dodge template: survive as red squares fall from the top.',
      stacks: {
        setup: ['title', 'theme', 'costume', 'size', 'lives'],
        loop: ['clear', 'move', 'spawn', 'deltaTime', 'speedRamp'],
        collide: ['hitEnemy', 'particles', 'highScore']
      }
    },
    catch: {
      title: 'Star Catcher',
      theme: 'blueprint',
      shape: 'ship',
      playerColor: '#06b6d4',
      speed: 5,
      playerSize: 30,
      lives: 3,
      enemySpeed: 2.3,
      spawnRate: 0.85,
      scoreMode: 'catch',
      enemyRatio: 0.42,
      clearCanvas: true,
      hitboxes: false,
      particles: true,
      powerups: true,
      deltaTime: true,
      saveHighScore: true,
      wrapEdges: true,
      rainbowTrail: false,
      shield: true,
      scoreMultiplier: 1,
      speedRamp: false,
      enemyAction: 'hit1',
      starValue: 10,
      heartValue: 1,
      sound: false,
      hitLabel: 'Catch gold stars (+10), dodge red!',
      desc: 'Catch template: stars add score, red hazards cost a life, edges wrap!',
      stacks: {
        setup: ['title', 'theme', 'costume', 'lives'],
        loop: ['clear', 'move', 'wrapEdges', 'spawn', 'powerups'],
        collide: ['hitStar', 'hitEnemy', 'hitHeart', 'shield', 'particles', 'highScore']
      }
    },
    collector: {
      title: 'Coin Surge',
      theme: 'forest',
      shape: 'cat',
      playerColor: '#f59e0b',
      speed: 6,
      playerSize: 28,
      lives: 4,
      enemySpeed: 2.8,
      spawnRate: 0.7,
      scoreMode: 'both',
      enemyRatio: 0.55,
      clearCanvas: true,
      hitboxes: false,
      particles: true,
      powerups: true,
      deltaTime: true,
      saveHighScore: true,
      wrapEdges: false,
      rainbowTrail: true,
      shield: true,
      scoreMultiplier: 2,
      speedRamp: true,
      enemyAction: 'hit1',
      starValue: 15,
      heartValue: 1,
      sound: true,
      hitLabel: '2× Coins + Hearts — high-speed survival!',
      desc: 'Turbo template with 2× score multiplier, rainbow trail, hearts & SFX!',
      stacks: {
        setup: ['title', 'theme', 'costume', 'lives'],
        loop: ['clear', 'move', 'rainbowTrail', 'spawn', 'powerups', 'speedRamp'],
        collide: ['hitStar', 'multiplier', 'hitEnemy', 'hitHeart', 'shield', 'particles', 'sound', 'highScore']
      }
    },
    blank: {
      title: 'My First Game',
      theme: 'midnight',
      shape: 'square',
      playerColor: '#3b82f6',
      speed: 4,
      playerSize: 32,
      lives: 3,
      enemySpeed: 2.0,
      spawnRate: 1.2,
      scoreMode: 'time',
      enemyRatio: 0.7,
      clearCanvas: true,
      hitboxes: false,
      particles: false,
      powerups: false,
      deltaTime: true,
      saveHighScore: false,
      wrapEdges: false,
      rainbowTrail: false,
      shield: false,
      scoreMultiplier: 1,
      speedRamp: false,
      enemyAction: 'hit1',
      starValue: 10,
      heartValue: 1,
      sound: false,
      hitLabel: 'Snap blocks from the left palette to build!',
      desc: 'Minimal starter — add blocks from the left palette to invent your own game.',
      stacks: {
        setup: ['title', 'costume'],
        loop: ['clear', 'move'],
        collide: ['hitEnemy']
      }
    }
  };

  const STEP_INFO = {
    1: {
      title: 'Step 1 · Stage & Coordinates',
      body: 'index.html creates a <canvas> grid (480×300). Hover or tap the viewport to see where (x, y) lives — (0, 0) is the TOP-left corner.',
      tryLabel: 'Next: Start the Loop →',
      nextStep: 2
    },
    2: {
      title: 'Step 2 · The Game Loop',
      body: 'requestAnimationFrame calls update() and render() ~60 times a second. Click Pause + Step to watch one frame happen at a time.',
      tryLabel: 'Next: Draw the Player →',
      nextStep: 3
    },
    3: {
      title: 'Step 3 · Clear & Draw',
      body: 'Every frame wipes the canvas with clearRect() and redraws shapes + score. Try toggling clearRect OFF to see the smear bug!',
      tryLabel: 'Next: Wire Up Keys →',
      nextStep: 4
    },
    4: {
      title: 'Step 4 · Keyboard Input',
      body: 'Each key is a light switch inside keys{}. Press Arrow keys or WASD and watch the switchboard lamps light up in Explain.',
      tryLabel: 'Next: Add Collision →',
      nextStep: 5
    },
    5: {
      title: 'Step 5 · AABB Collision',
      body: 'All pieces together! Red squares (and stars/hearts) fall from y = 0. When all 4 AABB checks turn true, a collision fires.',
      tryLabel: 'Toggle X-Ray Hitboxes',
      nextAction: 'xray'
    }
  };

  /* ── Mutable Studio Config & Active Block Program ────────────────────── */
  const config = {
    template: 'dodge',
    buildStep: 5,
    title: 'Dodge Squares',
    theme: 'midnight',
    shape: 'robot',
    playerColor: '#3b82f6',
    speed: 4,
    playerSize: 28,
    lives: 3,
    enemySpeed: 2.2,
    spawnRate: 1.0,
    scoreMode: 'time',
    enemyRatio: 1.0,
    clearCanvas: true,
    hitboxes: false,
    particles: true,
    powerups: false,
    deltaTime: true,
    saveHighScore: true,
    wrapEdges: false,
    rainbowTrail: false,
    shield: false,
    scoreMultiplier: 1,
    speedRamp: true,
    enemyAction: 'hit1', // 'hit1' | 'hit2' | 'safe' | 'score5' | 'ko'
    starValue: 10,
    heartValue: 1,
    sound: false
  };

  // Ordered, editable Scratch block stacks
  let stacks = { setup: [], loop: [], collide: [] };
  const disabledBlocks = new Set(); // block ids muted with the eye switch
  let activeStackFilter = 'all';
  let activeView = 'blocks'; // 'blocks' | 'stage' | 'code'
  let activeCodeFile = 'game.js';
  let customCodeMode = false;
  let customGameJs = '';
  let dragState = null;

  /* ── Scratch Block Library Definitions ───────────────────────────────── */
  const BLOCK_DEFS = {
    // SETUP stack
    title: {
      stack: 'setup', cat: 'sb-look', core: true, label: 'set game title',
      js: () => `document.title = '${config.title.replace(/'/g, "\\'")}';`
    },
    theme: {
      stack: 'setup', cat: 'sb-look', core: true, label: 'set backdrop',
      js: () => `canvas.style.background = '${THEMES[config.theme].bg}';`
    },
    costume: {
      stack: 'setup', cat: 'sb-look', core: true, label: 'set costume & color',
      js: () => `player.shape = '${config.shape}'; player.color = '${config.playerColor}';`
    },
    size: {
      stack: 'setup', cat: 'sb-look', label: 'set player size',
      js: () => `player.w = player.h = ${config.playerSize};`
    },
    lives: {
      stack: 'setup', cat: 'sb-var', core: true, label: 'set [lives]',
      js: () => `let lives = ${config.lives};`
    },

    // LOOP stack
    clear: {
      stack: 'loop', cat: 'sb-look', core: true, label: 'clear canvas (clearRect)',
      js: () => hasActive('clear') && config.clearCanvas
        ? `ctx.clearRect(0, 0, W, H);`
        : `// clearRect() disabled — leaves smear trail!`
    },
    move: {
      stack: 'loop', cat: 'sb-mot', core: true, label: 'if key pressed? move',
      js: () => `if (keys.ArrowRight) player.x += ${config.speed}; // +WASD`
    },
    wrapEdges: {
      stack: 'loop', cat: 'sb-mot', label: 'wrap around edges',
      js: () => `if (player.x > W) player.x = -player.w;`
    },
    rainbowTrail: {
      stack: 'loop', cat: 'sb-look', label: 'draw rainbow trail',
      js: () => `trail.push({ x: player.x, y: player.y, hue });`
    },
    spawn: {
      stack: 'loop', cat: 'sb-ctl', core: true, label: 'spawn falling objects',
      js: () => `if (spawnTimer > ${config.spawnRate} * 1000) spawn('${config.scoreMode}', vy=${config.enemySpeed});`
    },
    powerups: {
      stack: 'loop', cat: 'sb-ctl', label: 'spawn green +heart',
      js: () => `if (Math.random() < 0.12) spawnHeart();`
    },
    deltaTime: {
      stack: 'loop', cat: 'sb-ctl', label: 'frame-rate sync (dt)',
      js: () => `const dt = (now - lastTime) / 16.67;`
    },
    speedRamp: {
      stack: 'loop', cat: 'sb-var', label: 'speed up over time',
      js: () => `enemy.vy *= 1 + Math.min(0.8, score * 0.002);`
    },
    xray: {
      stack: 'loop', cat: 'sb-look', label: 'show X-Ray AABB boxes',
      js: () => `ctx.strokeRect(player.x, player.y, player.w, player.h);`
    },

    // COLLIDE stack
    hitEnemy: {
      stack: 'collide', cat: 'sb-var', core: true, label: 'if touching Enemy?',
      js: () => {
        const map = {
          hit1: `if (collides(player, e)) lives -= 1;`,
          hit2: `if (collides(player, e)) lives -= 2;`,
          safe: `if (collides(player, e)) /* harmless pass */;`,
          score5: `if (collides(player, e)) score += 5;`,
          ko: `if (collides(player, e)) gameOver();`
        };
        return map[config.enemyAction];
      }
    },
    hitStar: {
      stack: 'collide', cat: 'sb-var', label: 'if touching Star?',
      js: () => `if (collides(player, star)) score += ${config.starValue};`
    },
    hitHeart: {
      stack: 'collide', cat: 'sb-var', label: 'if touching Heart?',
      js: () => `if (collides(player, heart)) lives += ${config.heartValue};`
    },
    shield: {
      stack: 'collide', cat: 'sb-ctl', label: 'blink shield after hit',
      js: () => `shieldTimer = 1000; // 1s grace period`
    },
    multiplier: {
      stack: 'collide', cat: 'sb-var', label: 'score multiplier',
      js: () => `score += points * ${config.scoreMultiplier};`
    },
    particles: {
      stack: 'collide', cat: 'sb-look', label: 'particles & screen shake',
      js: () => `burst(cx, cy, color); shakeTimer = 10;`
    },
    sound: {
      stack: 'collide', cat: 'sb-snd', label: 'play beep & chime SFX',
      js: () => `playTone(freq, 0.1, 'sine'); // Web Audio API`
    },
    highScore: {
      stack: 'collide', cat: 'sb-var', label: 'save high score',
      js: () => `if (score > best) localStorage.setItem('best', score);`
    }
  };

  const PALETTE_GROUPS = [
    { name: 'Motion', color: '#3b82f6', cls: 'sb-mot', ids: ['move', 'wrapEdges'] },
    { name: 'Looks', color: '#8b5cf6', cls: 'sb-look', ids: ['clear', 'rainbowTrail', 'xray', 'particles', 'size'] },
    { name: 'Control', color: '#f59e0b', cls: 'sb-ctl', ids: ['spawn', 'powerups', 'shield', 'deltaTime'] },
    { name: 'Variables', color: '#ea580c', cls: 'sb-var', ids: ['hitEnemy', 'hitStar', 'hitHeart', 'multiplier', 'speedRamp', 'highScore'] },
    { name: 'Sound', color: '#c026d3', cls: 'sb-snd', ids: ['sound'] }
  ];

  function hasBlock(id) {
    return stacks.setup.includes(id) || stacks.loop.includes(id) || stacks.collide.includes(id);
  }
  function hasActive(id) {
    return hasBlock(id) && !disabledBlocks.has(id);
  }

  /* ── Runtime Game State ──────────────────────────────────────────────── */
  const keys = Object.create(null);
  let pointer = { x: W / 2, y: H / 2, inside: false };
  let player, entities, particles, popups, trail;
  let score = 0;
  let bonusScore = 0;
  let bestScore = 0;
  let lives = 3;
  let shieldTimer = 0;
  let started = false;
  let over = false;
  let paused = false;
  let frameCount = 0;
  let startTime = 0;
  let lastFrameTime = 0;
  let lastSpawnTime = 0;
  let lastDt = 16.67;
  let smoothFps = 60;
  let shakeTimer = 0;
  let rafId = null;
  let audioCtx = null;
  let activeLed = 0;

  /* ── Storage & Audio ─────────────────────────────────────────────────── */
  function hsKey() { return `classroomos-fsgame-best-${config.template}`; }
  function loadBest() {
    if (!hasActive('highScore') || !config.saveHighScore) return 0;
    try { return Number(localStorage.getItem(hsKey())) || 0; } catch { return 0; }
  }
  function saveBest(val) {
    if (!hasActive('highScore') || !config.saveHighScore) return;
    try { localStorage.setItem(hsKey(), String(val)); } catch { /* ignore */ }
  }

  function playTone(freq, dur = 0.09, type = 'sine', slideTo = null, gainVal = 0.08) {
    if (!config.sound || !hasActive('sound')) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
      g.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur + 0.01);
    } catch { /* audio unavailable */ }
  }

  function setStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.classList.toggle('is-error', isError);
  }

  /* ── Game Simulation ─────────────────────────────────────────────────── */
  function resetGame(autoStart = false) {
    const s = config.playerSize;
    player = {
      x: Math.round(W / 2 - s / 2),
      y: config.buildStep === 3 ? Math.round(H / 2 - s / 2) : H - s - 22,
      w: s,
      h: s
    };
    entities = [];
    particles = [];
    popups = [];
    trail = [];
    score = 0;
    bonusScore = 0;
    lives = config.lives;
    shieldTimer = 0;
    bestScore = loadBest();
    started = autoStart || config.buildStep < 5;
    over = false;
    frameCount = 0;
    startTime = performance.now();
    lastFrameTime = startTime;
    lastSpawnTime = 0;
    shakeTimer = 0;

    if (!config.clearCanvas || !hasActive('clear')) {
      ctx.fillStyle = THEMES[config.theme].bg;
      ctx.fillRect(0, 0, W, H);
    }
    updateHud(true);
    renderFrame();
  }

  function collides(a, b) {
    return a.x < b.x + b.w &&
           a.x + a.w > b.x &&
           a.y < b.y + b.h &&
           a.y + a.h > b.y;
  }

  function spawnEntity() {
    let kind = 'enemy';
    const usePowerups = config.powerups && hasActive('powerups');
    if (usePowerups && Math.random() < 0.13) {
      kind = 'heart';
    } else if (config.scoreMode === 'catch' || config.scoreMode === 'both') {
      kind = Math.random() < config.enemyRatio ? 'enemy' : 'coin';
    }
    const size = kind === 'enemy' ? 18 + Math.random() * 18 : 18;
    entities.push({
      kind,
      x: Math.random() * (W - size),
      y: -size,
      w: size,
      h: size,
      vy: config.enemySpeed * (0.75 + Math.random() * 0.55)
    });
  }

  function burst(x, y, color, count = 10) {
    if (!config.particles || !hasActive('particles')) return;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 3.0;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 2.5,
        life: 1,
        color
      });
    }
  }

  function addPopup(x, y, text, color) {
    if (!config.particles || !hasActive('particles')) return;
    popups.push({ x, y, text, color, life: 1 });
  }

  function stepSimulation(dtMs) {
    const useDt = config.deltaTime && hasActive('deltaTime');
    const dt = useDt ? Math.min(48, Math.max(4, dtMs)) / 16.67 : 1;
    lastDt = dtMs;
    frameCount++;

    player.w = config.playerSize;
    player.h = config.playerSize;
    if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dtMs);

    // Step 4+ movement (respects Move block being enabled!)
    if (config.buildStep >= 4 && !over && hasActive('move')) {
      const move = config.speed * dt;
      let moved = false;
      if (keys.ArrowLeft || keys.KeyA) { player.x -= move; moved = true; }
      if (keys.ArrowRight || keys.KeyD) { player.x += move; moved = true; }
      if (keys.ArrowUp || keys.KeyW) { player.y -= move; moved = true; }
      if (keys.ArrowDown || keys.KeyS) { player.y += move; moved = true; }

      if (config.wrapEdges && hasActive('wrapEdges')) {
        if (player.x > W) player.x = -player.w;
        else if (player.x + player.w < 0) player.x = W;
        player.y = Math.max(0, Math.min(H - player.h, player.y));
      } else {
        player.x = Math.max(0, Math.min(W - player.w, player.x));
        player.y = Math.max(0, Math.min(H - player.h, player.y));
      }

      if (moved && config.rainbowTrail && hasActive('rainbowTrail')) {
        trail.push({
          x: player.x + player.w / 2,
          y: player.y + player.h / 2,
          r: player.w * 0.4,
          hue: (frameCount * 9) % 360,
          life: 0.9
        });
        if (trail.length > 36) trail.shift();
      }
    }

    // Fade rainbow trail
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.04 * dt;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    // Step 5: full game loop
    if (config.buildStep === 5 && started && !over) {
      const now = performance.now();
      const mult = hasActive('multiplier') ? config.scoreMultiplier : 1;
      const timePts = config.scoreMode === 'catch' ? 0 : Math.floor((now - startTime) / 100) * mult;
      score = timePts + bonusScore;
      if (score > bestScore) { bestScore = score; saveBest(bestScore); }

      if (hasActive('spawn')) {
        const ramp = (config.speedRamp && hasActive('speedRamp')) ? Math.min(0.45, score * 0.0025) : 0;
        const intervalMs = Math.max(260, (config.spawnRate - ramp) * 1000);
        lastSpawnTime += dtMs;
        if (lastSpawnTime >= intervalMs) {
          spawnEntity();
          lastSpawnTime = 0;
        }
      }

      const rampMult = (config.speedRamp && hasActive('speedRamp')) ? (1 + Math.min(0.8, score * 0.002)) : 1;
      for (const e of entities) e.y += e.vy * dt * rampMult;

      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        if (collides(player, e)) {
          const cx = e.x + e.w / 2;
          const cy = e.y + e.h / 2;

          if (e.kind === 'enemy' && hasActive('hitEnemy')) {
            if (shieldTimer > 0 && config.enemyAction !== 'score5' && config.enemyAction !== 'safe') {
              entities.splice(i, 1);
              addPopup(cx, cy - 6, 'BLOCKED', '#7dd3fc');
              continue;
            }
            entities.splice(i, 1);
            if (config.enemyAction === 'score5') {
              const pts = 5 * mult;
              bonusScore += pts;
              burst(cx, cy, '#38bdf8', 9);
              addPopup(cx, cy - 6, `+${pts}`, '#7dd3fc');
              playTone(640, 0.08, 'sine', 880, 0.06);
              setStatus(`Enemy flipped to +${pts} points!`);
            } else if (config.enemyAction === 'safe') {
              addPopup(cx, cy - 6, 'SAFE', '#a7f3d0');
              setStatus('Enemy action is set to harmless — safe pass!');
            } else {
              const dmg = config.enemyAction === 'hit2' ? 2 : (config.enemyAction === 'ko' ? lives : 1);
              lives = Math.max(0, lives - dmg);
              if (config.shield && hasActive('shield')) shieldTimer = 1000;
              shakeTimer = (config.particles && hasActive('particles')) ? 10 : 0;
              burst(cx, cy, THEMES[config.theme].enemy, 14);
              addPopup(cx, cy - 8, `-${dmg} ♥`, '#fb7185');
              playTone(170, 0.14, 'sawtooth', 75, 0.09);
              setStatus(`Hit! AABB collision fired — lives left: ${lives}.`);
              if (lives <= 0) {
                over = true;
                started = false;
                playTone(220, 0.35, 'triangle', 85, 0.1);
                setStatus(`Game Over! Score: ${score}. Press Space/R or click canvas to play again.`);
              }
            }
          } else if (e.kind === 'coin' && (hasActive('hitStar') || config.scoreMode !== 'time')) {
            entities.splice(i, 1);
            const pts = config.starValue * mult;
            bonusScore += pts;
            score = (config.scoreMode === 'catch' ? 0 : Math.floor((now - startTime) / 100) * mult) + bonusScore;
            if (score > bestScore) { bestScore = score; saveBest(bestScore); }
            burst(cx, cy, THEMES[config.theme].coin, 9);
            addPopup(cx, cy - 6, `+${pts}`, '#fde047');
            playTone(620, 0.09, 'sine', 920, 0.07);
            setStatus(`Caught a star! +${pts} points.`);
          } else if (e.kind === 'heart' && (hasActive('hitHeart') || config.powerups)) {
            entities.splice(i, 1);
            lives = Math.min(9, lives + config.heartValue);
            burst(cx, cy, THEMES[config.theme].heart, 11);
            addPopup(cx, cy - 6, `+${config.heartValue} ♥`, '#4ade80');
            playTone(520, 0.12, 'sine', 780, 0.08);
            setStatus(`Power-up! +${config.heartValue} life.`);
          }
        } else if (e.y > H + 40) {
          entities.splice(i, 1);
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= 0.035 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 0.9 * dt; pop.life -= 0.025 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    updateHud();
  }

  /* ── Rendering ───────────────────────────────────────────────────────── */
  function drawPlayer(p, color, shape) {
    ctx.save();
    if (shieldTimer > 0 && Math.floor(shieldTimer / 80) % 2 === 0) ctx.globalAlpha = 0.5;
    ctx.fillStyle = over ? '#64748b' : color;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;

    if (shape === 'square') {
      ctx.fillRect(p.x, p.y, p.w, p.h);
    } else if (shape === 'circle') {
      ctx.beginPath(); ctx.arc(cx, cy, p.w / 2, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'ship') {
      ctx.beginPath();
      ctx.moveTo(cx, p.y);
      ctx.lineTo(p.x + p.w, p.y + p.h);
      ctx.lineTo(cx, p.y + p.h * 0.78);
      ctx.lineTo(p.x, p.y + p.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(cx, cy + p.h * 0.05, Math.max(3, p.w * 0.14), 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'cat') {
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.1, p.y + p.h * 0.3);
      ctx.lineTo(p.x + p.w * 0.25, p.y - p.h * 0.08);
      ctx.lineTo(p.x + p.w * 0.42, p.y + p.h * 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.9, p.y + p.h * 0.3);
      ctx.lineTo(p.x + p.w * 0.75, p.y - p.h * 0.08);
      ctx.lineTo(p.x + p.w * 0.58, p.y + p.h * 0.25);
      ctx.fill();
      ctx.beginPath(); ctx.roundRect(p.x, p.y + p.h * 0.12, p.w, p.h * 0.88, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(p.x + p.w * 0.26, p.y + p.h * 0.4, p.w * 0.15, p.h * 0.15);
      ctx.fillRect(p.x + p.w * 0.59, p.y + p.h * 0.4, p.w * 0.15, p.h * 0.15);
    } else {
      ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 6); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.fillRect(p.x + p.w * 0.22, p.y + p.h * 0.24, Math.max(3, p.w * 0.18), Math.max(3, p.h * 0.18));
      ctx.fillRect(p.x + p.w * 0.6, p.y + p.h * 0.24, Math.max(3, p.w * 0.18), Math.max(3, p.h * 0.18));
    }
    ctx.restore();
  }

  function drawStar(cx, cy, r, color) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function drawHeart(cx, cy, s, color) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.42);
    ctx.bezierCurveTo(cx - s * 0.65, cy + s * 0.05, cx - s * 0.55, cy - s * 0.48, cx, cy - s * 0.15);
    ctx.bezierCurveTo(cx + s * 0.55, cy - s * 0.48, cx + s * 0.65, cy + s * 0.05, cx, cy + s * 0.42);
    ctx.fill(); ctx.restore();
  }

  function getNearestEntity() {
    if (!entities.length) return null;
    const px = player.x + player.w / 2, py = player.y + player.h / 2;
    let best = null, bestDist = Infinity;
    for (const e of entities) {
      const dx = e.x + e.w / 2 - px, dy = e.y + e.h / 2 - py;
      const d = dx * dx + dy * dy;
      if (d < bestDist) { bestDist = d; best = e; }
    }
    return best;
  }

  function renderFrame() {
    const t = THEMES[config.theme];
    const shouldClear = (config.clearCanvas && hasActive('clear')) || config.buildStep < 3;
    ctx.save();
    if (shakeTimer > 0) {
      const amp = shakeTimer * 0.55;
      ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    }
    if (shouldClear) {
      ctx.fillStyle = t.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = t.grid;
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }

    if (config.buildStep === 1) {
      ctx.fillStyle = t.sub; ctx.font = '600 11px JetBrains Mono, monospace';
      ctx.fillText('(0, 0)', 8, 16); ctx.fillText(`(${W}, 0)`, W - 56, 16);
      ctx.fillText(`(0, ${H})`, 8, H - 8); ctx.fillText(`(${W}, ${H})`, W - 68, H - 8);
      const mx = Math.round(pointer.x), my = Math.round(pointer.y);
      ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(W, my); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 12px JetBrains Mono, monospace';
      ctx.fillText(`(${mx}, ${my})`, Math.min(W - 86, mx + 10), Math.max(20, my - 10));
      ctx.fillStyle = t.text; ctx.font = 'bold 16px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Step 1: Blank Canvas Stage', W / 2, H / 2 - 6);
      ctx.font = '12px Inter, sans-serif'; ctx.fillStyle = t.sub;
      ctx.fillText('Move mouse to inspect (x, y) coordinates', W / 2, H / 2 + 16);
      ctx.textAlign = 'left'; ctx.restore(); return;
    }

    if (config.buildStep === 2) {
      const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12);
      const cx = W / 2, cy = H / 2;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 42 + pulse * 14, 0, Math.PI * 2); ctx.stroke();
      const angle = (frameCount * 0.08) % (Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.beginPath(); ctx.arc(cx + Math.cos(angle) * 56, cy + Math.sin(angle) * 56, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = t.text; ctx.font = 'bold 20px JetBrains Mono, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Frame #${frameCount}`, cx, cy + 4);
      ctx.font = '12px Inter, sans-serif'; ctx.fillStyle = t.sub;
      ctx.fillText('requestAnimationFrame ticks ~60×/sec', cx, cy + 28);
      ctx.textAlign = 'left'; ctx.restore(); return;
    }

    // Rainbow trail
    for (const tr of trail) {
      ctx.fillStyle = `hsla(${tr.hue}, 90%, 62%, ${Math.max(0, tr.life * 0.6)})`;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r * tr.life, 0, Math.PI * 2); ctx.fill();
    }

    if (config.buildStep === 5) {
      for (const e of entities) {
        if (e.kind === 'enemy') {
          ctx.fillStyle = t.enemy; ctx.beginPath(); ctx.roundRect(e.x, e.y, e.w, e.h, 4); ctx.fill();
        } else if (e.kind === 'coin') {
          drawStar(e.x + e.w / 2, e.y + e.h / 2, e.w * 0.56, t.coin);
        } else {
          drawHeart(e.x + e.w / 2, e.y + e.h / 2, e.w * 0.92, t.heart);
        }
      }
    }

    drawPlayer(player, config.playerColor, config.shape);

    if (config.hitboxes || hasActive('xray')) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.strokeRect(player.x, player.y, player.w, player.h);
      for (const e of entities) {
        const hit = collides(player, e);
        ctx.strokeStyle = hit ? '#fde047' : (e.kind === 'enemy' ? '#fb7185' : '#4ade80');
        ctx.strokeRect(e.x, e.y, e.w, e.h);
      }
      ctx.setLineDash([]);
      ctx.fillStyle = '#38bdf8'; ctx.font = '600 10px JetBrains Mono, monospace';
      ctx.fillText(`(${Math.round(player.x)}, ${Math.round(player.y)})`, player.x, Math.max(12, player.y - 5));
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 12px JetBrains Mono, monospace'; ctx.textAlign = 'center';
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life); ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';

    if (config.buildStep === 3) {
      ctx.fillStyle = t.text; ctx.font = 'bold 14px Inter, sans-serif';
      ctx.fillText(`Score: ${score}`, 10, 22);
      ctx.fillStyle = t.sub; ctx.font = '11px Inter, sans-serif';
      ctx.fillText('Step 3: Static player drawn. Try Step 4 to move!', 10, H - 12);
    } else if (config.buildStep === 4) {
      ctx.fillStyle = t.text; ctx.font = 'bold 14px Inter, sans-serif';
      ctx.fillText(`x: ${Math.round(player.x)}  y: ${Math.round(player.y)}`, 10, 22);
      ctx.fillStyle = shouldClear ? t.sub : '#fde047'; ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(shouldClear ? 'Step 4: Use Arrow keys / WASD to move!' : 'clearRect() is OFF — move to see smear trail!', 10, H - 12);
    }

    if (config.buildStep === 5 && !started && !over) {
      const bob = Math.sin(frameCount * 0.08) * 3;
      ctx.fillStyle = t.overlay; ctx.fillRect(0, 0, W, H);
      drawPlayer({ x: W / 2 - config.playerSize / 2, y: H - config.playerSize - 24 + bob, w: config.playerSize, h: config.playerSize }, config.playerColor, config.shape);
      ctx.fillStyle = t.text; ctx.font = 'bold 21px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(config.title, W / 2, H / 2 - 22);
      ctx.fillStyle = t.sub; ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('Press Arrow keys / WASD or tap canvas to play', W / 2, H / 2 + 5);
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(TEMPLATES[config.template].hitLabel, W / 2, H / 2 + 26);
      ctx.textAlign = 'left';
    }

    if (config.buildStep === 5 && over) {
      ctx.fillStyle = 'rgba(2,6,23,0.72)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fb7185'; ctx.font = 'bold 24px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Game Over', W / 2, H / 2 - 18);
      ctx.fillStyle = '#fff'; ctx.font = '600 14px Inter, sans-serif';
      ctx.fillText(`Score: ${score}  ·  Best: ${bestScore}`, W / 2, H / 2 + 10);
      ctx.fillStyle = '#93c5fd'; ctx.font = '12px Inter, sans-serif';
      ctx.fillText('Press Space / R or click canvas to restart', W / 2, H / 2 + 34);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  }

  /* ── Telemetry & Live AABB Readout (dirty-checked & throttled) ───────── */
  let lastHudScore = '';
  let lastHudBest = '';
  let lastHudLives = '';
  let lastHudFps = '';
  let lastTelemetry = '';
  let lastAabbHtml = '';
  let lastSlowHudAt = 0;

  function updateHud(force = false) {
    const scoreTxt = `Score: ${score}`;
    if (force || scoreTxt !== lastHudScore) {
      lastHudScore = scoreTxt;
      scoreHud.textContent = scoreTxt;
    }

    const bestTxt = `Best: ${bestScore}`;
    if (force || bestTxt !== lastHudBest) {
      lastHudBest = bestTxt;
      bestHud.textContent = bestTxt;
    }

    const livesTxt = lives > 0 ? '♥'.repeat(Math.min(lives, 7)) + (lives > 7 ? `+${lives - 7}` : '') : '✕';
    if (force || livesTxt !== lastHudLives) {
      lastHudLives = livesTxt;
      livesHud.textContent = livesTxt;
    }

    // Key switchboard lamps stay instant for tactile feedback
    document.querySelectorAll('[data-key-lamp]').forEach(el => {
      el.classList.toggle('is-on', el.dataset.keyLamp.split(',').some(c => keys[c]));
    });

    // Throttle FPS, frame telemetry & AABB DOM updates so numbers stay rock-steady
    const now = performance.now();
    if (!force && now - lastSlowHudAt < 180) return;
    lastSlowHudAt = now;

    const fpsTxt = paused ? 'PAUSED' : `${Math.round(smoothFps)} FPS`;
    if (force || fpsTxt !== lastHudFps) {
      lastHudFps = fpsTxt;
      fpsHud.textContent = fpsTxt;
    }

    const activeKeys = Object.keys(keys).filter(k => keys[k]).map(k => k.replace('Arrow', '').replace('Key', ''));
    const telHtml =
      `F:<strong>${frameCount}</strong> dt:<strong>${lastDt.toFixed(1)}ms</strong> (${Math.round(player.x)},${Math.round(player.y)}) obj:<strong>${entities.length}</strong>` +
      (activeKeys.length ? ` [<strong>${activeKeys.join(',')}</strong>]` : '');
    if (force || telHtml !== lastTelemetry) {
      lastTelemetry = telHtml;
      telemetryEl.innerHTML = telHtml;
    }

    const html = (() => {
      const near = getNearestEntity();
      if (!near) return '<div class="fs-aabb-row"><span>Play to watch live AABB checks.</span></div>';
      const c1 = player.x < near.x + near.w;
      const c2 = player.x + player.w > near.x;
      const c3 = player.y < near.y + near.h;
      const c4 = player.y + player.h > near.y;
      const hit = c1 && c2 && c3 && c4;
      const row = (expr, ok) => `<div class="fs-aabb-row ${hit ? 'is-hit' : (ok ? 'is-true' : '')}"><span>${expr}</span><strong>${ok ? 'true' : 'false'}</strong></div>`;
      return row(`a.x(${Math.round(player.x)}) &lt; b.r(${Math.round(near.x + near.w)})`, c1) +
             row(`a.r(${Math.round(player.x + player.w)}) &gt; b.x(${Math.round(near.x)})`, c2) +
             row(`a.y(${Math.round(player.y)}) &lt; b.b(${Math.round(near.y + near.h)})`, c3) +
             row(`a.b(${Math.round(player.y + player.h)}) &gt; b.y(${Math.round(near.y)})`, c4);
    })();
    if (force || html !== lastAabbHtml) {
      lastAabbHtml = html;
      if (aabbBox) aabbBox.innerHTML = html;
      const sideAabb = $('fs-side-aabb');
      if (sideAabb) sideAabb.innerHTML = html;
    }
  }

  function pulseLeds() {
    activeLed = (activeLed + 1) % 4;
    ledEls.forEach((el, i) => { if (el) el.classList.toggle('is-lit', i === activeLed || paused); });
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (customCodeMode) return;
    if (paused) { lastFrameTime = now; return; }
    const dtMs = now - lastFrameTime;
    lastFrameTime = now;
    if (dtMs > 0 && dtMs < 200) smoothFps = smoothFps * 0.9 + (1000 / dtMs) * 0.1;
    if (frameCount % 6 === 0) pulseLeds();
    stepSimulation(dtMs);
    renderFrame();
  }

  /* ── Interactive Scratch Blocks Renderer & Palette ───────────────────── */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    for (const c of children) {
      if (c == null) continue;
      node.append(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }

  function makeSelect(options, value, ariaLabel, onChange) {
    const s = el('select', { 'aria-label': ariaLabel });
    for (const [val, label] of options) {
      const opt = el('option', { value: val, text: label });
      if (String(val) === String(value)) opt.selected = true;
      s.append(opt);
    }
    s.addEventListener('change', () => onChange(s.value));
    return s;
  }

  function makeNumber(value, min, max, step, ariaLabel, onInput) {
    const inp = el('input', { type: 'number', value: String(value), min: String(min), max: String(max), step: String(step), 'aria-label': ariaLabel });
    inp.addEventListener('input', () => onInput(Number(inp.value)));
    return inp;
  }

  function makeText(value, ariaLabel, onInput) {
    const inp = el('input', { type: 'text', value, maxlength: '32', 'aria-label': ariaLabel });
    inp.addEventListener('input', () => onInput(inp.value));
    return inp;
  }

  function buildBlockContent(id) {
    switch (id) {
      case 'title': return ['set title to', makeText(config.title, 'Game title', v => { config.title = v || 'My Game'; onBlockChange('Title updated.'); })];
      case 'theme': return ['set backdrop', makeSelect(Object.entries(THEMES).map(([k, v]) => [k, v.name]), config.theme, 'Backdrop theme', v => { config.theme = v; onBlockChange(`Backdrop → ${THEMES[v].name}`); })];
      case 'costume': {
        const swatches = el('span', { class: 'fs-blk-colors' }, PLAYER_COLORS.map(c => {
          const b = el('button', { type: 'button', class: 'fs-blk-swatch', title: c.name, 'aria-label': `Color ${c.name}`, 'aria-pressed': String(c.hex === config.playerColor) });
          b.style.background = c.hex;
          b.addEventListener('click', () => { config.playerColor = c.hex; onBlockChange(`Player color → ${c.name}`, true); });
          return b;
        }));
        return ['set costume', makeSelect([['robot', 'robot'], ['square', 'square'], ['circle', 'circle'], ['ship', 'ship'], ['cat', 'cat']], config.shape, 'Player costume', v => { config.shape = v; onBlockChange(`Costume → ${v}`); }), swatches];
      }
      case 'size': return ['set size to', makeNumber(config.playerSize, 16, 48, 2, 'Player size', v => { config.playerSize = Math.max(16, Math.min(48, v || 28)); onBlockChange(`Player size → ${config.playerSize}px`); }), 'px'];
      case 'lives': return ['set [lives] to', makeNumber(config.lives, 1, 9, 1, 'Starting lives', v => { config.lives = Math.max(1, Math.min(9, v || 3)); if (!started) lives = config.lives; onBlockChange(`Starting lives → ${config.lives}`); })];
      case 'clear': return ['clear canvas (clearRect):', makeSelect([['on', 'on'], ['off', 'off (smear!)']], config.clearCanvas ? 'on' : 'off', 'Clear canvas', v => { config.clearCanvas = v === 'on'; onBlockChange(config.clearCanvas ? 'clearRect() ON.' : 'Smear bug ON — move player!'); })];
      case 'move': return ['if', el('span', { class: 'fs-blk-bool', text: 'key pressed?' }), 'move', makeNumber(config.speed, 1, 12, 1, 'Player move speed', v => { config.speed = Math.max(1, Math.min(12, v || 4)); onBlockChange(`Move speed → ${config.speed} px/frame`); }), 'px'];
      case 'wrapEdges': return ['wrap player around screen edges'];
      case 'rainbowTrail': return ['leave rainbow trail behind player'];
      case 'xray': return ['show X-Ray AABB hitboxes'];
      case 'spawn': return [
        'every',
        makeNumber(config.spawnRate, 0.3, 2.5, 0.05, 'Spawn interval seconds', v => { config.spawnRate = Math.max(0.3, Math.min(2.5, v || 1)); onBlockChange(`Spawn rate → ${config.spawnRate}s`); }),
        's spawn',
        makeSelect([['time', 'enemies'], ['catch', 'stars + red'], ['both', 'both']], config.scoreMode, 'Spawn mode', v => {
          config.scoreMode = v; config.enemyRatio = v === 'time' ? 1.0 : 0.45;
          onBlockChange(`Mode → ${v === 'time' ? 'Dodge enemies' : (v === 'catch' ? 'Catch stars + dodge red' : 'Dodge + Catch')}`);
        }),
        'at speed',
        makeNumber(config.enemySpeed, 1, 6, 0.2, 'Fall speed', v => { config.enemySpeed = Math.max(1, Math.min(6, v || 2.2)); onBlockChange(`Fall speed → ${config.enemySpeed}`); })
      ];
      case 'powerups': return ['occasionally spawn green +heart power-up'];
      case 'deltaTime': return ['sync motion with deltaTime (60Hz normalize)'];
      case 'speedRamp': return ['speed up enemies as score climbs'];
      case 'hitEnemy': return [
        'if', el('span', { class: 'fs-blk-bool', text: 'touching Enemy?' }), 'then',
        makeSelect([['hit1', 'lives −1'], ['hit2', 'lives −2'], ['safe', 'do nothing'], ['score5', 'score +5'], ['ko', 'game over']], config.enemyAction, 'Enemy collision rule', v => { config.enemyAction = v; onBlockChange(`Enemy collision → ${v}`); })
      ];
      case 'hitStar': return ['if', el('span', { class: 'fs-blk-bool', text: 'touching Star?' }), 'score +', makeNumber(config.starValue, 1, 50, 1, 'Star points', v => { config.starValue = Math.max(1, Math.min(50, v || 10)); onBlockChange(`Star reward → +${config.starValue}`); })];
      case 'hitHeart': return ['if', el('span', { class: 'fs-blk-bool', text: 'touching Heart?' }), 'lives +', makeNumber(config.heartValue, 1, 3, 1, 'Heart lives', v => { config.heartValue = Math.max(1, Math.min(3, v || 1)); onBlockChange(`Heart reward → +${config.heartValue}`); })];
      case 'shield': return ['give 1s blinking shield after getting hit'];
      case 'multiplier': return ['multiply score by', makeSelect([['1', '1×'], ['2', '2×'], ['3', '3×'], ['5', '5×']], String(config.scoreMultiplier), 'Score multiplier', v => { config.scoreMultiplier = Number(v); onBlockChange(`Score multiplier → ${v}×`); })];
      case 'particles': return ['burst particles & screen shake on hit'];
      case 'sound': return ['play Web Audio beep / chime SFX'];
      case 'highScore': return ['save best score in localStorage'];
      default: return [id];
    }
  }

  function onBlockChange(msg, rerenderBlocks = false) {
    if (customCodeMode) exitCustomSandbox();
    syncDesignUI();
    refreshCodeView();
    if (rerenderBlocks) renderBlocks();
    if (msg) setStatus(msg);
    renderFrame();
  }

  function moveBlock(stackName, idx, dir) {
    const arr = stacks[stackName];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    renderBlocks();
    refreshCodeView();
    setStatus(`Reordered "${BLOCK_DEFS[arr[target]].label}" block.`);
  }

  function toggleBlockEnabled(id) {
    if (disabledBlocks.has(id)) {
      disabledBlocks.delete(id);
      if (id === 'clear') config.clearCanvas = true;
      if (id === 'xray') config.hitboxes = true;
      if (id === 'powerups') config.powerups = true;
      if (id === 'particles') config.particles = true;
      if (id === 'sound') config.sound = true;
      if (id === 'deltaTime') config.deltaTime = true;
      if (id === 'highScore') config.saveHighScore = true;
      if (id === 'wrapEdges') config.wrapEdges = true;
      if (id === 'rainbowTrail') config.rainbowTrail = true;
      if (id === 'shield') config.shield = true;
      if (id === 'speedRamp') config.speedRamp = true;
      setStatus(`Enabled "${BLOCK_DEFS[id].label}".`);
    } else {
      disabledBlocks.add(id);
      if (id === 'clear') config.clearCanvas = false;
      if (id === 'xray') config.hitboxes = false;
      setStatus(`Disabled "${BLOCK_DEFS[id].label}" — try playing to see what changed!`);
    }
    renderPalette();
    renderBlocks();
    syncDesignUI();
    refreshCodeView();
    renderFrame();
  }

  function removeBlock(stackName, id) {
    stacks[stackName] = stacks[stackName].filter(x => x !== id);
    disabledBlocks.delete(id);
    if (id === 'xray') config.hitboxes = false;
    if (id === 'powerups') config.powerups = false;
    if (id === 'wrapEdges') config.wrapEdges = false;
    if (id === 'rainbowTrail') config.rainbowTrail = false;
    if (id === 'shield') config.shield = false;
    if (id === 'sound') config.sound = false;
    if (id === 'multiplier') config.scoreMultiplier = 1;
    renderPalette();
    renderBlocks();
    syncDesignUI();
    refreshCodeView();
    setStatus(`Removed "${BLOCK_DEFS[id].label}" from script.`);
  }

  function addOrTogglePaletteBlock(id) {
    if (customCodeMode) exitCustomSandbox();
    const def = BLOCK_DEFS[id];
    if (!def) return;
    if (hasBlock(id)) {
      if (disabledBlocks.has(id)) {
        toggleBlockEnabled(id);
      } else if (!def.core) {
        removeBlock(def.stack, id);
      } else {
        setStatus(`"${def.label}" is already in the ${def.stack} script — edit it inline!`);
      }
      return;
    }
    stacks[def.stack].push(id);
    disabledBlocks.delete(id);
    if (id === 'powerups') config.powerups = true;
    if (id === 'xray') config.hitboxes = true;
    if (id === 'particles') config.particles = true;
    if (id === 'sound') { config.sound = true; playTone(540, 0.08, 'sine', 780, 0.07); }
    if (id === 'wrapEdges') config.wrapEdges = true;
    if (id === 'rainbowTrail') config.rainbowTrail = true;
    if (id === 'shield') config.shield = true;
    if (id === 'multiplier' && config.scoreMultiplier < 2) config.scoreMultiplier = 2;
    if (id === 'deltaTime') config.deltaTime = true;
    if (id === 'speedRamp') config.speedRamp = true;
    if (id === 'highScore') config.saveHighScore = true;
    if (id === 'hitStar' && config.scoreMode === 'time') { config.scoreMode = 'both'; config.enemyRatio = 0.5; }
    if (id === 'hitHeart') { config.powerups = true; if (!hasBlock('powerups')) stacks.loop.push('powerups'); }
    renderPalette();
    renderBlocks();
    syncDesignUI();
    refreshCodeView();
    renderFrame();
    setStatus(`Added "${def.label}" to the ${def.stack} script!`);
  }

  function renderPalette() {
    if (!paletteScroll) return;
    paletteScroll.innerHTML = '';
    for (const grp of PALETTE_GROUPS) {
      const catEl = el('div', { class: 'fs-pal-cat' }, [
        el('div', { class: 'fs-pal-label' }, [
          Object.assign(el('span', { class: 'fs-pal-dot' }), { style: `background:${grp.color}` }),
          grp.name
        ])
      ]);
      for (const id of grp.ids) {
        const def = BLOCK_DEFS[id];
        const active = hasActive(id);
        const btn = el('button', {
          type: 'button',
          class: `fs-pal-item ${def.cat}${active ? ' is-on' : ''}`,
          title: active ? `${def.label} (in script)` : `Add "${def.label}" to ${def.stack} script`,
          onclick: () => addOrTogglePaletteBlock(id)
        }, [
          el('span', { text: def.label }),
          el('span', { class: 'fs-pal-badge', text: active ? 'ON' : '+' })
        ]);
        catEl.append(btn);
      }
      paletteScroll.append(catEl);
    }
  }

  function renderBlocks() {
    if (!blocksCanvas) return;
    blocksCanvas.innerHTML = '';
    const stackMeta = [
      { key: 'setup', title: 'Setup Script', hat: 'when 🏳️ green flag clicked', hatCls: '' },
      { key: 'loop', title: 'Game Loop Script', hat: 'forever (60×/sec gameLoop)', hatCls: 'is-loop' },
      { key: 'collide', title: 'Collision & Rules Script', hat: 'check touching & feedback', hatCls: 'is-collide' }
    ];

    for (const meta of stackMeta) {
      if (activeStackFilter !== 'all' && activeStackFilter !== meta.key) continue;
      const list = stacks[meta.key];
      const card = el('section', { class: 'fs-stack-card', 'aria-label': meta.title }, [
        el('div', { class: 'fs-stack-meta' }, [
          el('span', { text: meta.title }),
          el('span', { text: `${list.length} block${list.length === 1 ? '' : 's'}` })
        ]),
        el('div', { class: `fs-sb-hat ${meta.hatCls}`, text: meta.hat })
      ]);

      list.forEach((id, idx) => {
        const def = BLOCK_DEFS[id];
        if (!def) return;
        const isOff = disabledBlocks.has(id);
        const blk = el('div', {
          class: `fs-blk ${def.cat}${isOff ? ' is-disabled' : ''}`,
          draggable: 'true',
          'data-block-id': id,
          'data-stack': meta.key
        });

        blk.addEventListener('dragstart', e => {
          dragState = { stack: meta.key, idx };
          blk.classList.add('is-dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        blk.addEventListener('dragend', () => {
          blk.classList.remove('is-dragging');
          blocksCanvas.querySelectorAll('.is-drop-target').forEach(n => n.classList.remove('is-drop-target'));
          dragState = null;
        });
        blk.addEventListener('dragover', e => {
          if (!dragState || dragState.stack !== meta.key) return;
          e.preventDefault();
          blk.classList.add('is-drop-target');
        });
        blk.addEventListener('dragleave', () => blk.classList.remove('is-drop-target'));
        blk.addEventListener('drop', e => {
          if (!dragState || dragState.stack !== meta.key) return;
          e.preventDefault();
          blk.classList.remove('is-drop-target');
          const from = dragState.idx;
          if (from === idx) return;
          const [item] = stacks[meta.key].splice(from, 1);
          stacks[meta.key].splice(idx, 0, item);
          renderBlocks();
          refreshCodeView();
          setStatus(`Moved "${def.label}".`);
        });

        const actions = el('span', { class: 'fs-blk-actions' }, [
          el('button', { type: 'button', class: 'fs-blk-act', title: 'Move block up', 'aria-label': `Move ${def.label} up`, text: '▲', onclick: () => moveBlock(meta.key, idx, -1) }),
          el('button', { type: 'button', class: 'fs-blk-act', title: 'Move block down', 'aria-label': `Move ${def.label} down`, text: '▼', onclick: () => moveBlock(meta.key, idx, 1) }),
          el('button', {
            type: 'button',
            class: `fs-blk-act${isOff ? ' is-off' : ''}`,
            title: isOff ? 'Enable block' : 'Disable block to test!',
            'aria-label': isOff ? `Enable ${def.label}` : `Disable ${def.label}`,
            text: isOff ? 'OFF' : 'ON',
            onclick: () => toggleBlockEnabled(id)
          }),
          !def.core ? el('button', { type: 'button', class: 'fs-blk-act', title: 'Remove block', 'aria-label': `Remove ${def.label}`, text: '×', onclick: () => removeBlock(meta.key, id) }) : null
        ]);

        const row = el('div', { class: 'fs-blk-row' }, [
          el('span', { class: 'fs-blk-handle', title: 'Drag to reorder', text: '⋮⋮' }),
          ...buildBlockContent(id),
          actions
        ]);

        const jsLine = el('pre', { class: 'fs-blk-js', text: (isOff ? '// disabled: ' : '') + def.js() });
        blk.append(row, jsLine);
        card.append(blk);
      });

      blocksCanvas.append(card);
    }
  }

  /* ── Code Generators & Sandbox Runner ────────────────────────────────── */
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function generateIndexHtml() {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(config.title)}</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="wrap">
    <h1>${escapeHtml(config.title)}</h1>
    <div class="hud">
      <span id="score">Score: 0</span>
      <span id="lives">Lives: ${config.lives}</span>
    </div>
    <canvas id="gameCanvas" width="${W}" height="${H}"></canvas>
    <p class="hint">Arrow keys / WASD to move · Space or R to restart</p>
  </main>
  <script src="game.js"></script>
</body>
</html>`;
  }

  function generateStyleCss() {
    const t = THEMES[config.theme];
    return `* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  background: ${t.bg}; color: ${t.text}; font-family: system-ui, sans-serif;
}
.wrap { text-align: center; padding: 16px; }
h1 { margin: 0 0 8px; font-size: 1.4rem; }
.hud { display: flex; justify-content: space-between; max-width: ${W}px; margin: 0 auto 6px; font: 700 0.9rem monospace; color: ${t.sub}; }
canvas { display: block; max-width: 100%; border: 2px solid ${config.playerColor}; border-radius: 8px; }`;
  }

  function generateGameJs() {
    const t = THEMES[config.theme];
    const clearOn = config.clearCanvas && hasActive('clear');
    const xrayOn = config.hitboxes || hasActive('xray');
    const wrapOn = config.wrapEdges && hasActive('wrapEdges');
    const mult = hasActive('multiplier') ? config.scoreMultiplier : 1;
    const powerOn = config.powerups && hasActive('powerups');
    const dtOn = config.deltaTime && hasActive('deltaTime');

    return `// ${config.title} — exported from ClassroomOS Canvas Studio
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

// 1. Settings synced from your Scratch Blocks & Design sliders
const SPEED = ${config.speed};
const PLAYER_SIZE = ${config.playerSize};
const PLAYER_COLOR = '${config.playerColor}';
const START_LIVES = ${config.lives};
const ENEMY_SPEED = ${config.enemySpeed};
const SPAWN_RATE = ${config.spawnRate}; // seconds
const CLEAR_CANVAS = ${clearOn};
const SHOW_HITBOXES = ${xrayOn};
const WRAP_EDGES = ${wrapOn};
const USE_DELTA_TIME = ${dtOn};
const SCORE_MODE = '${config.scoreMode}';
const SCORE_MULT = ${mult};
const POWERUPS = ${powerOn};
const ENEMY_ACTION = '${config.enemyAction}'; // hit1 | hit2 | safe | score5 | ko
const STAR_VALUE = ${config.starValue};
const HEART_VALUE = ${config.heartValue};
const ENEMY_RATIO = ${config.enemyRatio};

// 2. Game State
const keys = {};
let player = { x: W/2 - PLAYER_SIZE/2, y: H - PLAYER_SIZE - 20, w: PLAYER_SIZE, h: PLAYER_SIZE };
let entities = [], score = 0, bonus = 0, lives = START_LIVES;
let started = false, over = false, startTime = performance.now(), lastTime = startTime, spawnTimer = 0;

// 3. Keyboard Switchboard
const blockKeys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (blockKeys.includes(e.code)) e.preventDefault();
  if (!started && !over) { started = true; startTime = performance.now(); }
  if (over && (e.code === 'Space' || e.code === 'KeyR')) reset();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });

function reset() {
  player.x = W/2 - PLAYER_SIZE/2; player.y = H - PLAYER_SIZE - 20;
  entities = []; score = 0; bonus = 0; lives = START_LIVES;
  started = true; over = false; startTime = performance.now(); spawnTimer = 0;
}

// 4. AABB Collision Check (all 4 edges overlap)
function collides(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawn() {
  let kind = 'enemy';
  if (POWERUPS && Math.random() < 0.12) kind = 'heart';
  else if (SCORE_MODE !== 'time') kind = Math.random() < ENEMY_RATIO ? 'enemy' : 'coin';
  const size = kind === 'enemy' ? 18 + Math.random() * 18 : 18;
  entities.push({ kind, x: Math.random() * (W - size), y: -size, w: size, h: size, vy: ENEMY_SPEED });
}

// 5. Update (runs every frame)
function update(dtMs) {
  if (!started || over) return;
  const dt = USE_DELTA_TIME ? Math.min(48, dtMs) / 16.67 : 1;
  if (keys.ArrowLeft || keys.KeyA) player.x -= SPEED * dt;
  if (keys.ArrowRight || keys.KeyD) player.x += SPEED * dt;
  if (keys.ArrowUp || keys.KeyW) player.y -= SPEED * dt;
  if (keys.ArrowDown || keys.KeyS) player.y += SPEED * dt;
  if (WRAP_EDGES) {
    if (player.x > W) player.x = -player.w;
    else if (player.x + player.w < 0) player.x = W;
  } else {
    player.x = Math.max(0, Math.min(W - player.w, player.x));
  }
  player.y = Math.max(0, Math.min(H - player.h, player.y));

  spawnTimer += dtMs;
  if (spawnTimer > SPAWN_RATE * 1000) { spawn(); spawnTimer = 0; }
  const timePts = SCORE_MODE === 'catch' ? 0 : Math.floor((performance.now() - startTime) / 100) * SCORE_MULT;
  score = timePts + bonus;

  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i]; e.y += e.vy * dt;
    if (collides(player, e)) {
      entities.splice(i, 1);
      if (e.kind === 'enemy') {
        if (ENEMY_ACTION === 'score5') bonus += 5 * SCORE_MULT;
        else if (ENEMY_ACTION === 'hit2') lives -= 2;
        else if (ENEMY_ACTION === 'ko') lives = 0;
        else if (ENEMY_ACTION === 'hit1') lives -= 1;
        if (lives <= 0) over = true;
      } else if (e.kind === 'coin') bonus += STAR_VALUE * SCORE_MULT;
      else if (e.kind === 'heart') lives += HEART_VALUE;
    } else if (e.y > H + 40) entities.splice(i, 1);
  }
}

// 6. Render (clear, then redraw)
function render() {
  if (CLEAR_CANVAS) { ctx.fillStyle = '${t.bg}'; ctx.fillRect(0, 0, W, H); }
  for (const e of entities) {
    ctx.fillStyle = e.kind === 'enemy' ? '${t.enemy}' : (e.kind === 'coin' ? '${t.coin}' : '${t.heart}');
    ctx.fillRect(e.x, e.y, e.w, e.h);
    if (SHOW_HITBOXES) { ctx.strokeStyle = '#fde047'; ctx.strokeRect(e.x, e.y, e.w, e.h); }
  }
  ctx.fillStyle = PLAYER_COLOR; ctx.fillRect(player.x, player.y, player.w, player.h);
  if (SHOW_HITBOXES) { ctx.strokeStyle = '#38bdf8'; ctx.strokeRect(player.x, player.y, player.w, player.h); }
  const sEl = document.getElementById('score'), lEl = document.getElementById('lives');
  if (sEl) sEl.textContent = 'Score: ' + score;
  if (lEl) lEl.textContent = 'Lives: ' + Math.max(0, lives);
}

// 7. Game Loop
function gameLoop(now) { update(now - lastTime); lastTime = now; render(); requestAnimationFrame(gameLoop); }
requestAnimationFrame(gameLoop);`;
  }

  function buildStandaloneHtml(jsOverride = null) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(config.title)}</title><style>${generateStyleCss()}</style></head><body><main class="wrap"><h1>${escapeHtml(config.title)}</h1><div class="hud"><span id="score">Score: 0</span><span id="lives">Lives: ${config.lives}</span></div><canvas id="gameCanvas" width="${W}" height="${H}"></canvas><p class="hint">Arrow keys / WASD to move · Space or R to restart</p></main><script>\n${jsOverride !== null ? jsOverride : generateGameJs()}\n</script></body></html>`;
  }

  function refreshCodeView() {
    const js = generateGameJs();
    if (jsPreview) jsPreview.textContent = js;
    if (!codeEditor) return;
    if (customCodeMode && activeCodeFile === 'game.js') {
      codeNote.textContent = 'Custom Sandbox Mode: edit freely, then click ▶ Run to test in the live preview.';
      syncCodeBtn.hidden = false;
      return;
    }
    syncCodeBtn.hidden = !customCodeMode;
    if (activeCodeFile === 'index.html') {
      codeEditor.value = generateIndexHtml();
      codeNote.textContent = 'index.html — creates the <canvas> stage and loads style.css + game.js.';
    } else if (activeCodeFile === 'style.css') {
      codeEditor.value = generateStyleCss();
      codeNote.textContent = 'style.css — styles the page, backdrop, and HUD.';
    } else {
      codeEditor.value = js;
      codeNote.textContent = 'Synced 1:1 with your Scratch Blocks & Design sliders! Edit any line and press ▶ Run to fork.';
    }
  }

  function runCustomSandbox() {
    customGameJs = codeEditor.value;
    customCodeMode = true;
    codeErr.hidden = true;
    canvas.hidden = true;
    sandboxFrame.hidden = false;
    vpMode.textContent = 'CUSTOM CODE';
    vpMode.classList.add('is-sandbox');
    syncCodeBtn.hidden = false;

    const safeScript = customGameJs.replace(/<\/script/gi, '<\\/script');
    sandboxFrame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:grid;place-items:center;background:${THEMES[config.theme].bg};color:#fff;overflow:hidden;}canvas{max-width:100%;max-height:100%;}.hud{display:none;}</style></head><body><div class="hud"><span id="score"></span><span id="lives"></span></div><canvas id="gameCanvas" width="${W}" height="${H}"></canvas><script>window.addEventListener('error',e=>parent.postMessage({type:'fs-sandbox-err',msg:e.message},'*'));try{${safeScript}}catch(err){parent.postMessage({type:'fs-sandbox-err',msg:err.message},'*');}</script></body></html>`;
    setStatus('Running custom game.js in sandbox! Click inside the canvas to play.');
  }

  function exitCustomSandbox() {
    customCodeMode = false;
    sandboxFrame.hidden = true;
    sandboxFrame.srcdoc = '';
    canvas.hidden = false;
    vpMode.textContent = 'LIVE SYNC';
    vpMode.classList.remove('is-sandbox');
    codeErr.hidden = true;
    syncCodeBtn.hidden = true;
    refreshCodeView();
    resetGame(false);
    setStatus('Synced back to Blocks & Design!');
  }

  window.addEventListener('message', e => {
    if (e.source === sandboxFrame.contentWindow && e.data?.type === 'fs-sandbox-err') {
      codeErr.textContent = `JS Error: ${e.data.msg}`;
      codeErr.hidden = false;
      setStatus(`Code error: ${e.data.msg}`, true);
    }
  });

  /* ── View, Template & Control Synchronization ────────────────────────── */
  function setView(view) {
    activeView = view;
    root.dataset.view = view;
    document.querySelectorAll('[data-view-tab]').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.viewTab === view));
    });
    if (view === 'blocks') { renderPalette(); renderBlocks(); }
    if (view === 'code') refreshCodeView();
    renderFrame();
  }

  function syncDesignUI() {
    $('fs-title-input').value = config.title;
    $('fs-theme-select').value = config.theme;
    $('fs-shape-select').value = config.shape;
    $('fs-scoremode-select').value = config.scoreMode;

    const bindNum = (id, outId, val, unit = '') => {
      const elNode = $(id), outNode = $(outId);
      if (elNode) elNode.value = String(val);
      if (outNode) outNode.textContent = `${val}${unit}`;
    };
    bindNum('fs-speed', 'fs-speed-out', config.speed, ' px');
    bindNum('fs-size', 'fs-size-out', config.playerSize, ' px');
    bindNum('fs-lives', 'fs-lives-out', config.lives, '');
    bindNum('fs-enemy-speed', 'fs-enemy-speed-out', config.enemySpeed, ' px');
    bindNum('fs-spawn-rate', 'fs-spawn-rate-out', config.spawnRate, ' s');

    // Quick tune sliders under preview
    bindNum('fs-qt-speed', 'fs-qt-speed-out', config.speed, '');
    bindNum('fs-qt-lives', 'fs-qt-lives-out', config.lives, '');
    bindNum('fs-qt-fall', 'fs-qt-fall-out', config.enemySpeed, '');
    bindNum('fs-qt-rate', 'fs-qt-rate-out', config.spawnRate, 's');

    $('fs-opt-clear').checked = config.clearCanvas && hasActive('clear');
    $('fs-opt-hitboxes').checked = config.hitboxes || hasActive('xray');
    $('fs-opt-particles').checked = config.particles && hasActive('particles');
    $('fs-opt-powerups').checked = config.powerups && hasActive('powerups');
    $('fs-opt-dt').checked = config.deltaTime && hasActive('deltaTime');
    $('fs-opt-hs').checked = config.saveHighScore && hasActive('highScore');

    document.querySelectorAll('.fs-swatch').forEach(sw => {
      sw.setAttribute('aria-pressed', String(sw.dataset.color === config.playerColor));
    });
    document.querySelectorAll('[data-template]').forEach(btn => {
      const on = btn.dataset.template === config.template;
      btn.setAttribute('aria-selected', String(on));
      btn.classList.toggle('is-active', on);
    });
    document.querySelectorAll('[data-step]').forEach(btn => {
      const s = Number(btn.dataset.step);
      btn.classList.toggle('is-active', s === config.buildStep);
      btn.classList.toggle('is-done', s < config.buildStep);
    });

    const recipeMap = {
      speed: config.speed >= 7,
      catch: config.scoreMode === 'catch',
      powerups: config.powerups && hasActive('powerups'),
      smear: !config.clearCanvas || disabledBlocks.has('clear'),
      xray: config.hitboxes || hasActive('xray'),
      sound: config.sound && hasActive('sound')
    };
    document.querySelectorAll('[data-recipe]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Boolean(recipeMap[btn.dataset.recipe])));
    });

    const soundBtn = $('fs-btn-sound');
    soundBtn.setAttribute('aria-pressed', String(config.sound && hasActive('sound')));
    soundBtn.textContent = (config.sound && hasActive('sound')) ? '🔊 SFX' : '🔇 SFX';
    vpTitle.textContent = config.title;

    const info = STEP_INFO[config.buildStep];
    if (info && explainStepTitle) {
      explainStepTitle.textContent = info.title;
      explainStepBody.textContent = info.body;
      explainTryBtn.textContent = info.tryLabel;
    }
    if (!customCodeMode) refreshCodeView();
  }

  function applyTemplate(id) {
    const tpl = TEMPLATES[id];
    if (!tpl) return;
    if (customCodeMode) exitCustomSandbox();
    disabledBlocks.clear();
    Object.assign(config, {
      template: id,
      title: tpl.title,
      theme: tpl.theme,
      shape: tpl.shape,
      playerColor: tpl.playerColor,
      speed: tpl.speed,
      playerSize: tpl.playerSize,
      lives: tpl.lives,
      enemySpeed: tpl.enemySpeed,
      spawnRate: tpl.spawnRate,
      scoreMode: tpl.scoreMode,
      enemyRatio: tpl.enemyRatio,
      clearCanvas: tpl.clearCanvas,
      hitboxes: tpl.hitboxes,
      particles: tpl.particles,
      powerups: tpl.powerups,
      deltaTime: tpl.deltaTime,
      saveHighScore: tpl.saveHighScore,
      wrapEdges: tpl.wrapEdges,
      rainbowTrail: tpl.rainbowTrail,
      shield: tpl.shield,
      scoreMultiplier: tpl.scoreMultiplier,
      speedRamp: tpl.speedRamp,
      enemyAction: tpl.enemyAction,
      starValue: tpl.starValue,
      heartValue: tpl.heartValue,
      sound: tpl.sound,
      buildStep: 5
    });
    stacks = {
      setup: [...tpl.stacks.setup],
      loop: [...tpl.stacks.loop],
      collide: [...tpl.stacks.collide]
    };
    renderPalette();
    renderBlocks();
    syncDesignUI();
    resetGame(false);
    setStatus(`Loaded "${tpl.title}" Scratch template — edit any block or snap more from the palette!`);
  }

  function setBuildStep(step) {
    if (customCodeMode) exitCustomSandbox();
    config.buildStep = Math.max(1, Math.min(5, step));
    if (config.buildStep < 3) { config.clearCanvas = true; disabledBlocks.delete('clear'); }
    syncDesignUI();
    renderBlocks();
    resetGame(config.buildStep < 5);
    setStatus(STEP_INFO[config.buildStep].body);
  }

  function switchDockTab(tab) {
    document.querySelectorAll('[data-dock-tab]').forEach(btn => btn.setAttribute('aria-selected', String(btn.dataset.dockTab === tab)));
    document.querySelectorAll('[data-dock-pane]').forEach(pane => { pane.hidden = pane.dataset.dockPane !== tab; });
  }

  function switchSideTab(tab) {
    document.querySelectorAll('[data-side-tab]').forEach(btn => btn.setAttribute('aria-selected', String(btn.dataset.sideTab === tab)));
    document.querySelectorAll('[data-side-pane]').forEach(pane => { pane.hidden = pane.dataset.sideTab ? false : (pane.dataset.sidePane !== tab); });
  }

  function toggleRecipe(name) {
    if (customCodeMode) exitCustomSandbox();
    if (name === 'speed') { config.speed = config.speed >= 7 ? 4 : 8; setStatus(`Player speed → ${config.speed} px/frame.`); }
    else if (name === 'catch') {
      if (config.scoreMode === 'catch') { config.scoreMode = 'time'; config.enemyRatio = 1.0; setStatus('Switched to Dodge mode.'); }
      else { config.scoreMode = 'catch'; config.enemyRatio = 0.42; if (!hasBlock('hitStar')) stacks.collide.unshift('hitStar'); setStatus('Catch Mode ON — stars +10 score!'); }
    } else if (name === 'powerups') {
      addOrTogglePaletteBlock('powerups');
      return;
    } else if (name === 'smear') {
      if (hasBlock('clear')) toggleBlockEnabled('clear');
      else { config.clearCanvas = !config.clearCanvas; renderFrame(); }
      return;
    } else if (name === 'xray') {
      if (hasBlock('xray')) toggleBlockEnabled('xray');
      else { config.hitboxes = !config.hitboxes; renderPalette(); renderBlocks(); syncDesignUI(); renderFrame(); }
      return;
    } else if (name === 'sound') {
      if (hasBlock('sound')) toggleBlockEnabled('sound');
      else addOrTogglePaletteBlock('sound');
      return;
    }
    renderPalette(); renderBlocks(); syncDesignUI(); refreshCodeView(); renderFrame();
  }

  function exportHtml() {
    const html = buildStandaloneHtml(customCodeMode ? codeEditor.value : null);
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    const slug = (config.title || 'my-browser-game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-browser-game';
    a.href = url; a.download = `${slug}.html`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Exported "${slug}.html" — double-click to play anywhere offline!`);
  }

  /* ── Build Design Color Swatches ─────────────────────────────────────── */
  const swatchWrap = $('fs-swatches');
  if (swatchWrap) {
    PLAYER_COLORS.forEach(c => {
      const b = el('button', { type: 'button', class: 'fs-swatch', 'data-color': c.hex, title: c.name, 'aria-label': `Player color ${c.name}`, 'aria-pressed': String(c.hex === config.playerColor) });
      b.style.background = c.hex;
      b.addEventListener('click', () => { config.playerColor = c.hex; syncDesignUI(); renderBlocks(); renderFrame(); });
      swatchWrap.append(b);
    });
  }

  /* ── Event Bindings ──────────────────────────────────────────────────── */
  document.querySelectorAll('[data-view-tab]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.viewTab)));
  document.querySelectorAll('[data-template]').forEach(btn => btn.addEventListener('click', () => applyTemplate(btn.dataset.template)));
  document.querySelectorAll('[data-step]').forEach(btn => btn.addEventListener('click', () => setBuildStep(Number(btn.dataset.step))));
  document.querySelectorAll('[data-dock-tab]').forEach(btn => btn.addEventListener('click', () => switchDockTab(btn.dataset.dockTab)));
  document.querySelectorAll('[data-side-tab]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-side-tab]').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
    document.querySelectorAll('[data-side-pane]').forEach(p => { p.hidden = p.dataset.sidePane !== btn.dataset.sideTab; });
  }));

  document.querySelectorAll('[data-stack-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeStackFilter = btn.dataset.stackFilter;
      document.querySelectorAll('[data-stack-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      renderBlocks();
    });
  });

  if (showJsCheck) {
    showJsCheck.addEventListener('change', () => {
      blocksCanvas.classList.toggle('show-js', showJsCheck.checked);
    });
  }

  $('fs-pal-reset')?.addEventListener('click', () => applyTemplate(config.template));
  $('fs-pal-js')?.addEventListener('click', () => setView('code'));

  document.querySelectorAll('[data-file-select]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCodeFile = btn.dataset.fileSelect;
      document.querySelectorAll('[data-file-select]').forEach(b => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('[data-code-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.codeTab === activeCodeFile)));
      setView('code');
    });
  });
  document.querySelectorAll('[data-code-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCodeFile = btn.dataset.codeTab;
      document.querySelectorAll('[data-code-tab]').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
      document.querySelectorAll('[data-file-select]').forEach(b => b.classList.toggle('is-active', b.dataset.fileSelect === activeCodeFile));
      refreshCodeView();
    });
  });
  document.querySelectorAll('[data-recipe]').forEach(btn => btn.addEventListener('click', () => toggleRecipe(btn.dataset.recipe)));

  // Transport
  const playBtn = $('fs-btn-play');
  playBtn.addEventListener('click', () => {
    if (customCodeMode) return;
    paused = !paused;
    playBtn.setAttribute('aria-pressed', String(!paused));
    playBtn.textContent = paused ? '▶ Play' : '⏸ Pause';
    if (!paused && config.buildStep === 5 && !started && !over) { started = true; startTime = performance.now(); }
    setStatus(paused ? 'Paused! Click Step to advance 1 exact frame.' : 'Running at ~60 FPS.');
    updateHud(true);
  });
  $('fs-btn-step').addEventListener('click', () => {
    if (customCodeMode) return;
    if (!paused) { paused = true; playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Play'; }
    if (config.buildStep === 5 && !started && !over) { started = true; startTime = performance.now(); }
    stepSimulation(16.67); pulseLeds(); updateHud(true); renderFrame();
    setStatus(`Stepped 1 frame (Frame #${frameCount}, dt = 16.67ms).`);
  });
  $('fs-btn-reset').addEventListener('click', () => {
    if (customCodeMode) { runCustomSandbox(); return; }
    resetGame(false);
    setStatus('Reset! Press Arrow keys / WASD or tap canvas to play.');
  });
  $('fs-btn-sound').addEventListener('click', () => toggleRecipe('sound'));
  $('fs-btn-export').addEventListener('click', exportHtml);

  // Code toolbar
  runCodeBtn.addEventListener('click', () => {
    if (activeCodeFile !== 'game.js') {
      activeCodeFile = 'game.js';
      document.querySelectorAll('[data-code-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.codeTab === 'game.js')));
    }
    runCustomSandbox();
  });
  syncCodeBtn.addEventListener('click', exitCustomSandbox);
  $('fs-btn-copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(codeEditor.value); setStatus(`Copied ${activeCodeFile}!`); }
    catch { codeEditor.select(); setStatus(`Selected ${activeCodeFile} — press Ctrl/Cmd+C.`); }
  });

  // Design tab controls
  $('fs-title-input').addEventListener('input', e => { config.title = e.target.value || 'My Game'; vpTitle.textContent = config.title; refreshCodeView(); renderBlocks(); renderFrame(); });
  $('fs-theme-select').addEventListener('change', e => { config.theme = e.target.value; syncDesignUI(); renderBlocks(); renderFrame(); });
  $('fs-shape-select').addEventListener('change', e => { config.shape = e.target.value; syncDesignUI(); renderBlocks(); renderFrame(); });
  $('fs-scoremode-select').addEventListener('change', e => {
    config.scoreMode = e.target.value;
    config.enemyRatio = config.scoreMode === 'time' ? 1.0 : 0.45;
    if (config.scoreMode !== 'time' && !hasBlock('hitStar')) stacks.collide.unshift('hitStar');
    syncDesignUI(); renderPalette(); renderBlocks(); resetGame(started);
  });

  const wireRange = (id, key, fmt = Number) => {
    $(id)?.addEventListener('input', e => {
      config[key] = fmt(e.target.value);
      if (key === 'lives' && !started) lives = config.lives;
      syncDesignUI(); renderBlocks(); renderFrame();
    });
  };
  wireRange('fs-speed', 'speed', Number);
  wireRange('fs-size', 'playerSize', Number);
  wireRange('fs-lives', 'lives', Number);
  wireRange('fs-enemy-speed', 'enemySpeed', Number);
  wireRange('fs-spawn-rate', 'spawnRate', Number);
  wireRange('fs-qt-speed', 'speed', Number);
  wireRange('fs-qt-lives', 'lives', Number);
  wireRange('fs-qt-fall', 'enemySpeed', Number);
  wireRange('fs-qt-rate', 'spawnRate', Number);

  const wireCheck = (id, blockId, key) => {
    $(id)?.addEventListener('change', e => {
      config[key] = e.target.checked;
      if (e.target.checked) {
        disabledBlocks.delete(blockId);
        if (!hasBlock(blockId) && BLOCK_DEFS[blockId]) stacks[BLOCK_DEFS[blockId].stack].push(blockId);
      } else if (hasBlock(blockId)) {
        disabledBlocks.add(blockId);
      }
      if (key === 'saveHighScore') bestScore = loadBest();
      renderPalette(); renderBlocks(); syncDesignUI(); renderFrame();
    });
  };
  wireCheck('fs-opt-clear', 'clear', 'clearCanvas');
  wireCheck('fs-opt-hitboxes', 'xray', 'hitboxes');
  wireCheck('fs-opt-particles', 'particles', 'particles');
  wireCheck('fs-opt-powerups', 'powerups', 'powerups');
  wireCheck('fs-opt-dt', 'deltaTime', 'deltaTime');
  wireCheck('fs-opt-hs', 'highScore', 'saveHighScore');

  explainTryBtn.addEventListener('click', () => {
    const info = STEP_INFO[config.buildStep];
    if (info.nextAction === 'xray') toggleRecipe('xray');
    else if (info.nextStep) setBuildStep(info.nextStep);
  });

  // Canvas pointer handling
  function canvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  canvas.addEventListener('pointermove', e => {
    const c = canvasCoords(e);
    pointer.x = Math.max(0, Math.min(W, c.x)); pointer.y = Math.max(0, Math.min(H, c.y));
    pointer.inside = true;
    if (config.buildStep === 1) renderFrame();
  });
  canvas.addEventListener('pointerdown', () => {
    canvas.focus({ preventScroll: true });
    if (customCodeMode) return;
    if (config.buildStep === 5 && over) { resetGame(true); setStatus('Restarted!'); }
    else if (config.buildStep === 5 && !started) {
      started = true; startTime = performance.now(); paused = false;
      playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = '⏸ Pause';
      setStatus('Playing! Edit blocks on the left anytime.');
    }
  });

  // Keyboard handling
  const MOVE_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  function isTypingTarget(elNode) {
    return Boolean(elNode?.closest?.('input, textarea, select, [contenteditable="true"], [data-explain], [data-code-hints], #syntax-tip, dialog'));
  }
  document.addEventListener('keydown', e => {
    if (customCodeMode || isTypingTarget(e.target)) return;
    keys[e.code] = true;
    const isGameKey = MOVE_KEYS.has(e.code) || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code);
    if (MOVE_KEYS.has(e.code)) e.preventDefault();
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !e.altKey) { resetGame(config.buildStep === 5); return; }
    if (isGameKey && config.buildStep === 5) {
      if (over && e.code === 'Space') resetGame(true);
      else if (!started && !over) {
        started = true; startTime = performance.now(); paused = false;
        playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = '⏸ Pause';
      }
    }
  });
  document.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });

  // Touch D-pad
  document.querySelectorAll('[data-touch-dir]').forEach(btn => {
    const code = btn.dataset.touchDir;
    const down = e => {
      e.preventDefault(); keys[code] = true; btn.classList.add('is-down');
      if (config.buildStep === 5 && !started && !over) { started = true; startTime = performance.now(); }
      else if (config.buildStep === 5 && over) resetGame(true);
    };
    const up = () => { keys[code] = false; btn.classList.remove('is-down'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
  });

  // Companion lesson "Try in Studio" links
  document.querySelectorAll('[data-studio-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      setBuildStep(Number(btn.dataset.studioStep));
      const t = btn.dataset.studioTab;
      if (t === 'blocks') setView('blocks');
      else if (t === 'code') setView('code');
      else { setView('stage'); if (t) switchDockTab(t); }
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  document.querySelectorAll('[data-studio-recipe]').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.studioTab;
      if (t === 'blocks') setView('blocks');
      else if (t === 'code') setView('code');
      else if (t === 'design') { setView('stage'); switchDockTab('design'); }
      toggleRecipe(btn.dataset.studioRecipe);
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ── Boot directly into Blocks Main Screen with Dodge template ───────── */
  applyTemplate('dodge');
  setView('blocks');
  lastFrameTime = performance.now();
  rafId = requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => { if (rafId) cancelAnimationFrame(rafId); });
})();

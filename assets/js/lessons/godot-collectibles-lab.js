(() => {
  const lab = document.querySelector('[data-runner-lab]');
  if (!lab || !window.SimKit) return;

  const editor = lab.querySelector('[data-collectible-code]');
  const gutter = lab.querySelector('[data-code-gutter]');
  const feedback = lab.querySelector('[data-code-feedback]');
  const canvas = lab.querySelector('[data-runner-canvas]');
  const surface = SimKit.canvas2d(canvas, { box: canvas.parentElement, dpr: 2 });
  const ctx = surface.ctx;
  const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const isReducedMotion = () => reducedMotionQuery.matches;

  const starterCode = editor.value;
  const presets = {
    energy: { item_id: 'energy_cell', display_name: 'Energy Cell', value: 2, color: '#69e6ff', shape: 'crystal' },
    coin: { item_id: 'runner_coin', display_name: 'Runner Coin', value: 1, color: '#ffd166', shape: 'coin' },
    crystal: { item_id: 'sky_crystal', display_name: 'Sky Crystal', value: 3, color: '#c58cff', shape: 'diamond' },
    key: { item_id: 'vault_key', display_name: 'Vault Key', value: 1, color: '#ff8c79', shape: 'key' }
  };

  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);

  const iconForShape = shape => {
    if (shape === 'sphere' || shape === 'coin') return '●';
    if (shape === 'ring') return '○';
    if (shape === 'cube') return '■';
    if (shape === 'capsule') return '⬭';
    if (shape === 'key') return '⚷';
    return '◆';
  };

  // --- STATE ---
  let item = { ...presets.energy };
  const itemMeta = {
    energy_cell: { ...presets.energy },
    runner_coin: { ...presets.coin },
    sky_crystal: { ...presets.crystal },
    vault_key: { ...presets.key }
  };
  let modelStyle = {
    dimension: '2.5d',
    world: 'skyway',
    shape: 'crystal',
    detail: 'none',
    color: '#69e6ff',
    texture: 'smooth',
    width: 1,
    height: 1.2,
    depth: 0.65,
    twist: 15,
    roughness: 0.35,
    glow: true
  };

  let lane = 1;
  let targetLane = 1;
  let prevLane = 1;
  let distance = 0;
  let paused = false;
  let showHitboxes = false;
  let sfxEnabled = false;
  let spawnClock = 0.45;
  let crateClock = 1.9;
  let padClock = 2.6;
  let messageClock = 0;
  let boostTimer = 0;
  let playerPop = 0;
  let overlapFlash = 0;
  let hasCompiledOnce = false;
  let pickupsCollected = 0;
  let fakeHudCount = 0;

  let pickups = [];
  let crates = [];
  let boostPads = [];
  let particles = [];
  let popups = [];
  let trailPoints = [];
  let eventLog = [];

  const inventory = {};
  const storage = {};
  let builtCount = 0;
  let trailUnlocked = false;
  let shieldUnlocked = false;
  let activeSystemTab = 'inventory';
  let activeLeftTab = 'code';

  const bugs = { 'no-free': false, 'no-group': false, 'split-counter': false };
  const missions = { collect: false, code: false, forge: false, connect: false };

  // --- OPTIONAL WEB AUDIO SFX ---
  let audioCtx = null;
  const playTone = (type) => {
    if (!sfxEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === 'pickup') {
        const base = 440 + Math.min(item.value, 10) * 38;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now); osc.stop(now + 0.17);
      } else if (type === 'build' || type === 'buy') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        osc.frequency.setValueAtTime(783.99, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.26);
      } else if (type === 'boost') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(680, now + 0.18);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.23);
      } else if (type === 'move') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(290, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now); osc.stop(now + 0.06);
      } else if (type === 'bug') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.linearRampToValueAtTime(135, now + 0.12);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.16);
      } else if (type === 'transfer') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.setValueAtTime(493.88, now + 0.04);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.13);
      }
    } catch { /* Ignore audio block errors */ }
  };

  // --- CODE PARSING & SYNC ---
  const codeFor = data => `extends Area3D

signal collected(item_id: String, value: int)

@export var item_id := "${data.item_id}"
@export var display_name := "${data.display_name}"
@export var value := ${data.value}
@export var color := "${data.color}"
@export var shape := "${data.shape}"

func collect() -> void:
    collected.emit(item_id, value)
    queue_free()`;

  const updateGutter = () => {
    if (!gutter) return;
    const count = Math.max(1, editor.value.split('\n').length);
    gutter.innerHTML = Array.from({ length: count }, (_, i) => i + 1).join('<br>');
  };

  const syncGutterScroll = () => {
    if (gutter) gutter.scrollTop = editor.scrollTop;
  };

  const readString = (source, name) => {
    const match = source.match(new RegExp(`@export\\s+var\\s+${name}\\s*:?=\\s*["']([^"']+)["']`));
    return match ? match[1].trim() : '';
  };

  const parseCode = source => {
    const parsed = {
      item_id: readString(source, 'item_id'),
      display_name: readString(source, 'display_name'),
      color: readString(source, 'color'),
      shape: readString(source, 'shape')
    };
    const valueMatch = source.match(/@export\s+var\s+value\s*:?=\s*(-?\d+)/);
    parsed.value = valueMatch ? Number(valueMatch[1]) : NaN;
    if (!parsed.item_id || !/^[a-z][a-z0-9_]*$/.test(parsed.item_id)) {
      throw new Error('item_id needs lowercase letters, numbers, or underscores (e.g. "star_gem").');
    }
    if (!parsed.display_name) throw new Error('Add a display_name inside quotes.');
    if (!Number.isInteger(parsed.value) || parsed.value < 1 || parsed.value > 99) {
      throw new Error('value needs to be a whole number from 1 to 99.');
    }
    if (!/^#[0-9a-f]{6}$/i.test(parsed.color)) {
      throw new Error('color needs a 6-digit hex code like #69e6ff.');
    }
    if (!['diamond', 'coin', 'key', 'sphere', 'cube', 'crystal', 'capsule', 'ring'].includes(parsed.shape)) {
      throw new Error('Use a shape: crystal, diamond, coin, key, sphere, cube, capsule, or ring.');
    }
    if (!/collected\.emit\(\s*item_id\s*,\s*value\s*\)/.test(source)) {
      throw new Error('Keep collected.emit(item_id, value) inside collect().');
    }
    return parsed;
  };

  const updateActiveChip = () => {
    const chip = lab.querySelector('[data-active-chip]');
    if (chip) {
      chip.innerHTML = `<span class="gd-sr-swatch-dot" style="background:${item.color}"></span>${escapeHtml(item.shape)} · +${item.value}`;
    }
    const hudActive = lab.querySelector('[data-hud-active]');
    if (hudActive) hudActive.textContent = `${item.display_name} +${item.value}`;
  };

  // --- SIGNAL BUS & LOG ---
  const busOrder = ['area', 'emit', 'dict', 'changed', 'ui'];
  let pulseTimers = [];

  const pulseSignalBus = (nodes, tone = 'lit', message = '') => {
    pulseTimers.forEach(t => clearTimeout(t));
    pulseTimers = [];
    lab.querySelectorAll('[data-bus-node]').forEach(el => {
      el.classList.remove('is-lit', 'is-good', 'is-warn');
    });
    const cls = tone === 'good' ? 'is-good' : tone === 'warn' ? 'is-warn' : 'is-lit';
    const seq = nodes || busOrder;
    if (isReducedMotion()) {
      seq.forEach(id => lab.querySelector(`[data-bus-node="${id}"]`)?.classList.add(cls));
    } else {
      seq.forEach((id, idx) => {
        pulseTimers.push(window.setTimeout(() => {
          lab.querySelector(`[data-bus-node="${id}"]`)?.classList.add(cls);
        }, idx * 55));
      });
    }
    pulseTimers.push(window.setTimeout(() => {
      lab.querySelectorAll('[data-bus-node]').forEach(el => el.classList.remove('is-lit', 'is-good', 'is-warn'));
    }, 950));

    if (message) {
      const trace = lab.querySelector('[data-event-trace]');
      if (trace) trace.textContent = message;
      logEvent(message, tone);
    }
  };

  const logEvent = (text, tone = 'lit') => {
    const stamp = `${Math.floor(distance)}m`;
    eventLog.unshift({ stamp, text, tone });
    if (eventLog.length > 30) eventLog.length = 30;
    const countEl = lab.querySelector('[data-log-count]');
    if (countEl) countEl.textContent = String(eventLog.length);
    const list = lab.querySelector('[data-log-list]');
    if (!list) return;
    list.innerHTML = eventLog.length
      ? eventLog.map(entry => `<li class="${entry.tone === 'good' ? 'is-good' : entry.tone === 'warn' ? 'is-warn' : ''}">[${entry.stamp}] ${escapeHtml(entry.text)}</li>`).join('')
      : '<li class="gd-sr-log-empty">Collect, compile, deploy, build, buy, or store to see events flow here.</li>';
  };

  const setMessage = (text, mode = '') => {
    const el = lab.querySelector('[data-game-message]');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-hit', mode === 'hit');
    el.classList.toggle('is-bug', mode === 'bug');
    messageClock = mode === 'bug' ? 2.6 : 2.0;
  };

  // --- MISSIONS ---
  const completeMission = key => {
    if (missions[key]) return;
    missions[key] = true;
    updateMissionsUI();
    const total = Object.values(missions).filter(Boolean).length;
    if (total === 4) {
      setMessage('All 4 studio missions complete!', 'hit');
      playTone('buy');
    }
  };

  const updateMissionsUI = () => {
    const total = Object.values(missions).filter(Boolean).length;
    const countBtn = lab.querySelector('[data-mission-count]');
    if (countBtn) countBtn.textContent = `${total}/4`;
    const pill = lab.querySelector('[data-open-missions]');
    if (pill) pill.classList.toggle('is-complete', total === 4);
    const summary = lab.querySelector('[data-mission-summary]');
    if (summary) summary.textContent = `${total} / 4`;
    Object.entries(missions).forEach(([key, done]) => {
      const li = lab.querySelector(`[data-mission="${key}"]`);
      if (!li) return;
      li.classList.toggle('is-done', done);
      const check = li.querySelector('.gd-m-check');
      if (check) check.textContent = done ? '✓' : '○';
    });
  };

  // --- TOTALS & HUD ---
  const totalPack = () => Object.values(inventory).reduce((s, n) => s + n, 0);
  const totalChest = () => Object.values(storage).reduce((s, n) => s + n, 0);
  const currentAmount = () => inventory[item.item_id] || 0;

  const updateHud = () => {
    const realPack = totalPack();
    const shownPack = bugs['split-counter'] ? fakeHudCount : realPack;
    const drifting = bugs['split-counter'] && fakeHudCount !== realPack;

    const distEl = lab.querySelector('[data-distance]');
    if (distEl) distEl.textContent = `${String(Math.floor(distance)).padStart(3, '0')} m`;
    const packEl = lab.querySelector('[data-pack-count]');
    if (packEl) {
      packEl.textContent = String(shownPack);
      packEl.closest('.gd-sr-hud-cell')?.classList.toggle('is-drifting', drifting);
    }
    const driftTag = lab.querySelector('[data-hud-drift-tag]');
    if (driftTag) driftTag.hidden = !drifting;
    const driftBadge = lab.querySelector('[data-drift-badge]');
    if (driftBadge) driftBadge.hidden = !drifting;
    const chestEl = lab.querySelector('[data-chest-count]');
    if (chestEl) chestEl.textContent = String(totalChest());
    const tabBadge = lab.querySelector('[data-tab-pack-badge]');
    if (tabBadge) tabBadge.textContent = String(realPack);

    const eq = lab.querySelector('[data-equipped-badges]');
    if (eq) {
      const chips = [];
      if (builtCount > 0) chips.push(`⚡ ${builtCount} Boost Pad${builtCount === 1 ? '' : 's'}`);
      if (trailUnlocked) chips.push('✦ Trail On');
      if (shieldUnlocked) chips.push('◈ Shield On');
      eq.innerHTML = chips.map(c => `<span>${c}</span>`).join('');
    }
    updateActiveChip();
  };

  const renderDictionary = () => {
    const el = lab.querySelector('[data-dict-view]');
    if (!el) return;
    const entries = Object.entries(inventory).filter(([, qty]) => qty > 0);
    if (!entries.length) {
      el.textContent = '{ }  # empty dictionary';
      return;
    }
    el.textContent = '{ ' + entries.map(([k, v]) => `"${k}": ${v}`).join(', ') + ' }';
  };

  const loadCode = (markMission = true) => {
    try {
      const parsed = parseCode(editor.value);
      item = parsed;
      itemMeta[item.item_id] = { ...item };
      // Sync code edits straight into the runner visuals AND the 3D Forge
      modelStyle.color = item.color;
      modelStyle.shape = item.shape;
      feedback.textContent = `${item.display_name} compiled (+${item.value} each, ${item.shape}). Watch it drop!`;
      feedback.classList.remove('is-error');
      feedback.classList.add('is-ok');
      window.dispatchEvent(new CustomEvent('collectible-code-synced', { detail: { color: item.color, shape: item.shape } }));
      pickups = [];
      spawnClock = 0.12;
      if (markMission && hasCompiledOnce) completeMission('code');
      hasCompiledOnce = true;
      setMessage(`${item.display_name} compiled & queued!`, 'hit');
      pulseSignalBus(['emit', 'ui'], 'lit', `scene_compiled("${item.item_id}", +${item.value}) → spawn queue`);
      updateHud();
      renderSystem();
    } catch (error) {
      feedback.textContent = error.message;
      feedback.classList.add('is-error');
      feedback.classList.remove('is-ok');
      playTone('bug');
    }
  };

  // --- VISUAL JUICE HELPERS ---
  const spawnBurst = (x, y, color, count = 14) => {
    if (isReducedMotion()) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 65 + Math.random() * 145;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.5,
        color
      });
    }
  };

  const addPopup = (x, y, text, color) => {
    if (isReducedMotion()) return;
    popups.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  };

  const laneX = (laneIndex, z, width) => width / 2 + (laneIndex - 1) * width * (0.08 + z * 0.23);

  const projectedPoint = (laneIndex, z, width, height) => {
    if (modelStyle.dimension === '2d') {
      return { x: width * (0.9 - z * 0.76), y: height * (0.31 + laneIndex * 0.23), size: 22 };
    }
    if (modelStyle.dimension === '2.5d') {
      return {
        x: width / 2 + (laneIndex - 1) * width * (0.075 + z * 0.2) + (z - 0.5) * width * 0.05,
        y: height * (0.24 + z * 0.58),
        size: 8 + z * 24
      };
    }
    return { x: laneX(laneIndex, z, width), y: height * (0.23 + z * 0.59), size: 7 + z * 26 };
  };

  // --- COLLECT / SPEND ACTIONS ---
  const triggerCollect = (source = 'player', x = surface.width * 0.5, y = surface.height * 0.72) => {
    const isFakeCrate = source === 'crate';
    const isMultiBug = source === 'bug-repeat';
    inventory[item.item_id] = (inventory[item.item_id] || 0) + item.value;
    fakeHudCount += item.value;
    if (!isMultiBug && !isFakeCrate) {
      pickupsCollected += 1;
      if (pickupsCollected >= 2) completeMission('collect');
    }
    playerPop = 1;
    overlapFlash = 0.28;

    if (isFakeCrate) {
      playTone('bug');
      spawnBurst(x, y, '#ff7e75', 14);
      addPopup(x, y - 16, `BUG! +${item.value} (Crate)`, '#ff9c92');
      setMessage(`BUG: Decoy crate triggered body_entered!`, 'bug');
      pulseSignalBus(['area', 'emit', 'dict', 'changed', 'ui'], 'warn',
        `body_entered(Crate) [NO GROUP CHECK!] → collected.emit("${item.item_id}", ${item.value})`);
    } else if (isMultiBug) {
      playTone('bug');
      spawnBurst(x, y, '#ff948a', 6);
      addPopup(x, y - 18, `DOUBLE +${item.value}!`, '#ff9c92');
      setMessage(`BUG: Missing queue_free() fired again!`, 'bug');
      pulseSignalBus(['area', 'emit', 'dict', 'changed', 'ui'], 'warn',
        `body_entered(Player) [NO queue_free()!] → repeat collected.emit("${item.item_id}", ${item.value})`);
    } else {
      playTone('pickup');
      spawnBurst(x, y, item.color, 16);
      addPopup(x, y - 20, `+${item.value} ${item.display_name}`, '#ffe599');
      setMessage(`+${item.value} ${item.display_name}`, 'hit');
      pulseSignalBus(busOrder, 'lit',
        `body_entered(Player) → collected.emit("${item.item_id}", ${item.value}) → Inventory.changed`);
    }
    updateHud();
    renderSystem();
  };

  const move = direction => {
    if (paused) return;
    const next = Math.max(0, Math.min(2, targetLane + direction));
    if (next !== targetLane) {
      targetLane = next;
      playTone('move');
    }
  };

  const setLaneDirect = laneIndex => {
    if (paused) return;
    const clamped = Math.max(0, Math.min(2, laneIndex));
    if (clamped !== targetLane) {
      targetLane = clamped;
      playTone('move');
    }
  };

  const spawnPickup = (forcedLane = null) => {
    let nextLane = forcedLane ?? Math.floor(Math.random() * 3);
    if (forcedLane === null && pickups.length && nextLane === pickups[pickups.length - 1].lane) {
      nextLane = (nextLane + 1) % 3;
    }
    pickups.push({ lane: nextLane, z: 0, spin: Math.random() * Math.PI * 2, emitCooldown: 0 });
  };

  const spawnCrate = () => {
    const cLane = Math.floor(Math.random() * 3);
    crates.push({ lane: cLane, z: 0 });
  };

  const spawnBoostPad = () => {
    const pLane = Math.floor(Math.random() * 3);
    boostPads.push({ lane: pLane, z: 0 });
  };

  // --- DRAWING ---
  const drawBackground = (width, height, time) => {
    const horizonY = height * 0.21;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    const palettes = {
      ruins: ['#123832', '#4c7f67', '#d8ba78'],
      neon: ['#080b28', '#2a1556', '#e04198'],
      skyway: ['#103b58', '#4287a4', '#f2bd8b']
    };
    const [top, mid, bot] = palettes[modelStyle.world] || palettes.skyway;
    sky.addColorStop(0, top);
    sky.addColorStop(0.56, mid);
    sky.addColorStop(1, bot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Distant sun / moon disc
    ctx.save();
    const sunX = modelStyle.dimension === '2d' ? width * 0.78 : width * 0.5;
    const sunY = horizonY - height * 0.03;
    const sunR = Math.min(width, height) * 0.12;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR);
    if (modelStyle.world === 'neon') {
      sunGrad.addColorStop(0, 'rgba(255, 214, 102, 0.95)');
      sunGrad.addColorStop(0.65, 'rgba(255, 78, 184, 0.55)');
      sunGrad.addColorStop(1, 'rgba(255, 78, 184, 0)');
    } else if (modelStyle.world === 'ruins') {
      sunGrad.addColorStop(0, 'rgba(255, 240, 178, 0.85)');
      sunGrad.addColorStop(1, 'rgba(255, 240, 178, 0)');
    } else {
      sunGrad.addColorStop(0, 'rgba(255, 244, 210, 0.9)');
      sunGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Skyline silhouettes
    const count = 13;
    const bColor = modelStyle.world === 'ruins' ? '#1e463a' : modelStyle.world === 'neon' ? '#0f1238' : '#133246';
    ctx.fillStyle = bColor;
    for (let i = 0; i < count; i += 1) {
      const bw = width / 11;
      const bh = 22 + ((i * 37) % 52);
      const bx = i * bw - 10;
      if (modelStyle.world === 'ruins') {
        // Stepped pyramid silhouette
        ctx.fillRect(bx, horizonY - bh * 0.45, bw - 4, bh * 0.45);
        ctx.fillRect(bx + 6, horizonY - bh * 0.8, Math.max(8, bw - 16), bh * 0.35);
      } else {
        ctx.fillRect(bx, horizonY - bh, bw - 3, bh);
        if (modelStyle.world === 'neon') {
          ctx.fillStyle = i % 2 ? '#3be8ff' : '#ff4eb8';
          ctx.fillRect(bx + 4, horizonY - bh + 6, 2, Math.max(4, bh - 12));
          ctx.fillStyle = bColor;
        }
      }
    }

    // Track surface
    const roadBottom = width * 0.49;
    ctx.fillStyle = modelStyle.world === 'ruins' ? '#3d4c42' : modelStyle.world === 'neon' ? '#0a0f2e' : '#122c3a';
    if (modelStyle.dimension === '2d') {
      ctx.fillRect(0, height * 0.2, width, height * 0.7);
      ctx.strokeStyle = modelStyle.world === 'neon' ? 'rgba(63,232,255,0.52)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      [0, 1, 2].forEach(track => {
        const y = height * (0.31 + track * 0.23) + 26;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      });
      // Scrolling speed ticks
      if (!isReducedMotion()) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        const offset = (time / (boostTimer > 0 ? 5 : 11)) % 48;
        for (let x = -offset; x < width; x += 48) {
          ctx.beginPath(); ctx.moveTo(x, height * 0.2); ctx.lineTo(x, height * 0.9); ctx.stroke();
        }
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(width / 2 - width * 0.08, horizonY);
      ctx.lineTo(width / 2 + width * 0.08, horizonY);
      ctx.lineTo(width / 2 + roadBottom, height);
      ctx.lineTo(width / 2 - roadBottom, height);
      ctx.closePath();
      ctx.fill();

      // Glowing outer shoulders
      ctx.strokeStyle = boostTimer > 0 ? '#65e49b' : modelStyle.world === 'neon' ? '#ff4eb8' : 'rgba(122,217,255,0.55)';
      ctx.lineWidth = boostTimer > 0 ? 4 : 2.5;
      [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.moveTo(width / 2 + side * width * 0.08, horizonY);
        ctx.lineTo(width / 2 + side * roadBottom, height);
        ctx.stroke();
      });

      // Lane dividers
      ctx.strokeStyle = modelStyle.world === 'neon' ? 'rgba(63,232,255,0.55)' : 'rgba(255,255,255,0.44)';
      ctx.lineWidth = 2;
      ctx.setLineDash([14, 18]);
      ctx.lineDashOffset = isReducedMotion() ? 0 : (time / (boostTimer > 0 ? 7 : 15)) % 32;
      [-0.36, 0.36].forEach(offset => {
        ctx.beginPath();
        ctx.moveTo(width / 2 + offset * width * 0.08, horizonY);
        ctx.lineTo(width / 2 + offset * roadBottom, height);
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }
  };

  const drawBoostPad = (pad, width, height, time) => {
    const pt = projectedPoint(pad.lane, pad.z, width, height);
    const s = Math.max(10, pt.size * 1.15);
    ctx.save();
    ctx.translate(pt.x, pt.y + s * 0.25);
    ctx.fillStyle = 'rgba(101, 228, 155, 0.22)';
    ctx.strokeStyle = '#65e49b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-s, -s * 0.45, s * 2, s * 0.9, 6);
    ctx.fill(); ctx.stroke();
    // Animated chevrons
    const shift = isReducedMotion() ? 0 : Math.sin(time * 0.01) * 3;
    ctx.strokeStyle = '#d9ffe9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.1 + shift);
    ctx.lineTo(0, -s * 0.32 + shift);
    ctx.lineTo(s * 0.45, -s * 0.1 + shift);
    ctx.moveTo(-s * 0.45, s * 0.22 + shift);
    ctx.lineTo(0, 0 + shift);
    ctx.lineTo(s * 0.45, s * 0.22 + shift);
    ctx.stroke();
    ctx.restore();
  };

  const drawCrate = (crate, width, height) => {
    const pt = projectedPoint(crate.lane, crate.z, width, height);
    const s = pt.size;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.fillStyle = '#a33c35';
    ctx.strokeStyle = '#ff9c92';
    ctx.lineWidth = 2;
    ctx.fillRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
    ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.72); ctx.lineTo(s * 0.72, s * 0.72);
    ctx.moveTo(s * 0.72, -s * 0.72); ctx.lineTo(-s * 0.72, s * 0.72);
    ctx.stroke();
    if (showHitboxes) {
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#ff7e75';
      ctx.strokeRect(-s * 0.9, -s * 0.9, s * 1.8, s * 1.8);
      ctx.setLineDash([]);
      if (s > 14) {
        ctx.fillStyle = '#ffd0cb';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Crate', 0, -s * 1.05);
      }
    }
    ctx.restore();
  };

  const drawPickup = (pickup, width, height, time) => {
    const pt = projectedPoint(pickup.lane, pickup.z, width, height);
    const bob = isReducedMotion() ? 0 : Math.sin(time * 0.005 + pickup.spin) * (2 + pickup.z * 5);
    const x = pt.x;
    const y = pt.y + bob;
    const size = pt.size;
    const shape = item.shape || modelStyle.shape;
    const fillColor = item.color || modelStyle.color;

    // Ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, pt.y + size * 1.15, size * 0.75, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    const rot = (shape === 'coin' || shape === 'ring' || shape === 'sphere' || modelStyle.dimension === '2d')
      ? 0
      : Math.sin(pickup.spin) * 0.3 + (modelStyle.twist * Math.PI) / 180;
    ctx.rotate(rot);
    ctx.scale(modelStyle.width * 0.92, modelStyle.height * 0.92);
    ctx.shadowColor = fillColor;
    ctx.shadowBlur = modelStyle.glow ? 12 + pickup.z * 16 : 0;
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, pickup.z * 2);

    ctx.beginPath();
    if (shape === 'coin' || shape === 'sphere') {
      ctx.ellipse(0, 0, size * 0.78, size * 0.92, 0, 0, Math.PI * 2);
    } else if (shape === 'ring') {
      ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2);
    } else if (shape === 'key') {
      ctx.arc(-size * 0.25, 0, size * 0.36, 0, Math.PI * 2);
      ctx.rect(0, -size * 0.12, size * 0.82, size * 0.24);
      ctx.rect(size * 0.52, 0, size * 0.18, size * 0.34);
    } else if (shape === 'cube') {
      ctx.rect(-size * 0.72, -size * 0.72, size * 1.44, size * 1.44);
    } else if (shape === 'capsule') {
      ctx.roundRect(-size * 0.52, -size * 0.9, size * 1.04, size * 1.8, size * 0.5);
    } else {
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.76, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.76, 0);
      ctx.closePath();
    }

    if (shape === 'ring') {
      ctx.lineWidth = Math.max(5, size * 0.32);
      ctx.strokeStyle = fillColor;
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else {
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#071e2c';
      ctx.fillStyle = '#ffffff';
      if (modelStyle.texture === 'stripes') {
        for (let st = -size * 2; st < size * 2; st += Math.max(5, size * 0.4)) {
          ctx.beginPath(); ctx.moveTo(st, size * 1.3); ctx.lineTo(st + size * 1.7, -size * 1.3); ctx.stroke();
        }
      }
      if (modelStyle.texture === 'grid') {
        for (let g = -size; g <= size; g += Math.max(5, size * 0.45)) {
          ctx.beginPath(); ctx.moveTo(g, -size); ctx.lineTo(g, size);
          ctx.moveTo(-size, g); ctx.lineTo(size, g); ctx.stroke();
        }
      }
      if (modelStyle.texture === 'stone') {
        for (let d = 0; d < 14; d += 1) {
          ctx.beginPath();
          ctx.arc(((d * 17) % (size * 1.6)) - size * 0.8, ((d * 29) % (size * 1.6)) - size * 0.8, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.stroke();
    }

    // Attachments from 3D Forge
    if (modelStyle.detail === 'halo') {
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 1.25, size * 0.34, -0.32, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (modelStyle.detail === 'core') {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    if (modelStyle.detail === 'fins') {
      ctx.beginPath();
      ctx.moveTo(-size * 0.72, 0); ctx.lineTo(-size * 1.2, size * 0.45); ctx.lineTo(-size * 0.62, size * 0.4);
      ctx.moveTo(size * 0.72, 0); ctx.lineTo(size * 1.2, size * 0.45); ctx.lineTo(size * 0.62, size * 0.4);
      ctx.strokeStyle = '#ffd166';
      ctx.stroke();
    }
    ctx.restore();

    // Colorblind-friendly value badge when closer
    if (pickup.z > 0.3) {
      ctx.save();
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(6, 24, 36, 0.84)';
      ctx.fillText(`+${item.value}`, x + 1, y - size - 6);
      ctx.fillStyle = '#ffe7a3';
      ctx.fillText(`+${item.value}`, x, y - size - 7);
      ctx.restore();
    }

    // Godot Area3D hitbox overlay
    if (showHitboxes) {
      ctx.save();
      ctx.translate(x, pt.y);
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = overlapFlash > 0 ? '#ffd166' : '#65e49b';
      ctx.fillStyle = overlapFlash > 0 ? 'rgba(255,209,102,0.16)' : 'rgba(101,228,155,0.09)';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-size * 1.05, -size * 1.05, size * 2.1, size * 2.1);
      ctx.strokeRect(-size * 1.05, -size * 1.05, size * 2.1, size * 2.1);
      ctx.setLineDash([]);
      if (size > 14) {
        ctx.fillStyle = '#c8ffe0';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Area3D', 0, size * 1.32);
      }
      ctx.restore();
    }
  };

  const drawPlayer = (width, height, time) => {
    const pt = modelStyle.dimension === '2d'
      ? { x: width * 0.14, y: height * (0.31 + lane * 0.23) }
      : { x: laneX(lane, 1, width), y: height * 0.83 };
    const bob = isReducedMotion() ? 0 : Math.sin(time * (boostTimer > 0 ? 0.025 : 0.015)) * 3;
    const tilt = Math.max(-0.22, Math.min(0.22, (targetLane - lane) * 0.28));
    const scaleBoost = 1 + playerPop * 0.18;

    // Unlocked Runner Trail
    if (trailUnlocked && trailPoints.length > 1) {
      ctx.save();
      trailPoints.forEach((tp, idx) => {
        const alpha = (idx / trailPoints.length) * 0.72;
        ctx.fillStyle = `rgba(105, 230, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 4 + (idx / trailPoints.length) * 10, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pt.x, pt.y + bob);
    ctx.rotate(tilt);
    ctx.scale(scaleBoost, 1 / Math.max(0.85, Math.sqrt(scaleBoost)));

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 34, 22, 7, 0, 0, Math.PI * 2); ctx.fill();

    // Unlocked Shield Aura
    if (shieldUnlocked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.88)';
      ctx.fillStyle = 'rgba(255, 209, 102, 0.11)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Boost speed glow
    if (boostTimer > 0) {
      ctx.shadowColor = '#65e49b';
      ctx.shadowBlur = 22;
    } else {
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 14;
    }

    // Body
    ctx.fillStyle = '#ef7168';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, -16, 26, 33, 6);
    ctx.fill(); ctx.stroke();

    // Head
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -26, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Legs
    const stride = isReducedMotion() ? 0 : Math.sin(time * (boostTimer > 0 ? 0.03 : 0.017)) * 5;
    ctx.strokeStyle = '#eef9ff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 16); ctx.lineTo(-12, 31 + stride);
    ctx.moveTo(7, 16); ctx.lineTo(12, 31 - stride);
    ctx.stroke();

    if (showHitboxes) {
      ctx.shadowBlur = 0;
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = overlapFlash > 0 ? '#ffd166' : '#7ad9ff';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-22, -40, 44, 76);
      ctx.setLineDash([]);
      ctx.fillStyle = '#d8f4ff';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Player', 0, -45);
    }

    ctx.restore();
    return pt;
  };

  const draw = time => {
    const width = surface.width;
    const height = surface.height;
    drawBackground(width, height, time);

    // Draw boost pads under entities
    boostPads.forEach(pad => drawBoostPad(pad, width, height, time));
    // Sort depth back-to-front
    crates.forEach(c => drawCrate(c, width, height));
    pickups.slice().sort((a, b) => a.z - b.z).forEach(p => drawPickup(p, width, height, time));

    drawPlayer(width, height, time);

    // Particles
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Floating pop-ups
    popups.forEach(pop => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = '800 13px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#061824';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  };

  // --- SIMULATION LOOP ---
  const update = (dt, time) => {
    const capped = Math.min(dt, 0.05);
    if (!paused) {
      const speedMult = boostTimer > 0 ? 1.75 : 1;
      boostTimer = Math.max(0, boostTimer - capped);
      playerPop = Math.max(0, playerPop - capped * 5);
      overlapFlash = Math.max(0, overlapFlash - capped);

      prevLane = lane;
      if (isReducedMotion()) lane = targetLane;
      else lane += (targetLane - lane) * Math.min(1, capped * 14);

      distance += capped * 9 * speedMult;
      spawnClock -= capped * speedMult;
      if (spawnClock <= 0) {
        spawnPickup();
        spawnClock = 1.12;
      }

      if (bugs['no-group']) {
        crateClock -= capped;
        if (crateClock <= 0) { spawnCrate(); crateClock = 2.6; }
      } else {
        crates = [];
      }

      if (builtCount > 0) {
        padClock -= capped;
        if (padClock <= 0) { spawnBoostPad(); padClock = Math.max(1.8, 4.2 - builtCount * 0.45); }
      }

      // Move entities
      pickups.forEach(p => {
        p.z += capped * 0.4 * speedMult;
        p.spin += capped * 2.5;
        p.emitCooldown = Math.max(0, p.emitCooldown - capped);
      });
      crates.forEach(c => { c.z += capped * 0.42 * speedMult; });
      boostPads.forEach(b => { b.z += capped * 0.45 * speedMult; });

      // Pickup collisions
      pickups = pickups.filter(p => {
        const overlapping = p.z > 0.8 && p.z < 1.07 && Math.abs(p.lane - lane) < 0.42;
        if (overlapping) {
          const pt = projectedPoint(p.lane, p.z, surface.width, surface.height);
          if (bugs['no-free']) {
            if (p.emitCooldown <= 0) {
              triggerCollect('bug-repeat', pt.x, pt.y);
              p.emitCooldown = 0.14;
            }
            return p.z < 1.14;
          }
          triggerCollect('player', pt.x, pt.y);
          return false;
        }
        return p.z < 1.14;
      });

      // Decoy crate collisions (Bug 2)
      crates = crates.filter(c => {
        const overlapping = c.z > 0.8 && c.z < 1.07 && Math.abs(c.lane - lane) < 0.42;
        if (overlapping && bugs['no-group']) {
          const pt = projectedPoint(c.lane, c.z, surface.width, surface.height);
          triggerCollect('crate', pt.x, pt.y);
          return false;
        }
        return c.z < 1.14;
      });

      // Boost pad collisions
      boostPads = boostPads.filter(pad => {
        const hit = pad.z > 0.82 && pad.z < 1.05 && Math.abs(pad.lane - lane) < 0.44;
        if (hit) {
          boostTimer = 2.0;
          const pt = projectedPoint(pad.lane, pad.z, surface.width, surface.height);
          spawnBurst(pt.x, pt.y, '#65e49b', 18);
          addPopup(pt.x, pt.y - 20, 'BOOST!', '#88f7b8');
          setMessage('Boost pad triggered!', 'hit');
          playTone('boost');
          pulseSignalBus(['area', 'ui'], 'good', 'boost_pad.body_entered(Player) → speed × 1.75');
          return false;
        }
        return pad.z < 1.14;
      });

      // Trail points
      if (trailUnlocked && !isReducedMotion()) {
        const pt = modelStyle.dimension === '2d'
          ? { x: surface.width * 0.14, y: surface.height * (0.31 + lane * 0.23) }
          : { x: laneX(lane, 1, surface.width), y: surface.height * 0.83 + 12 };
        trailPoints.push(pt);
        if (trailPoints.length > 16) trailPoints.shift();
        trailPoints.forEach(tp => {
          if (modelStyle.dimension === '2d') tp.x -= capped * 160;
          else tp.y += capped * 120;
        });
      } else {
        trailPoints = [];
      }

      // Particles & popups
      particles = particles.filter(p => {
        p.x += p.vx * capped;
        p.y += p.vy * capped;
        p.vy += 260 * capped;
        p.life -= capped;
        return p.life > 0;
      });
      popups = popups.filter(pop => {
        pop.y -= 42 * capped;
        pop.life -= capped;
        return pop.life > 0;
      });

      messageClock -= capped;
      if (messageClock <= 0) {
        const el = lab.querySelector('[data-game-message]');
        if (el) {
          el.textContent = `Collect ${item.display_name} (+${item.value}) in any lane.`;
          el.classList.remove('is-hit', 'is-bug');
        }
      }
      updateHud();
    }
    draw(time);
  };

  // --- SYSTEMS WORKBENCH (INVENTORY / BUILD / SHOP / STORAGE) ---
  function renderSystem() {
    renderDictionary();
    const view = lab.querySelector('[data-system-view]');
    if (!view) return;
    const amount = currentAmount();
    const safeName = escapeHtml(item.display_name);
    const activeIcon = iconForShape(item.shape);

    if (activeSystemTab === 'inventory') {
      const owned = Object.entries(inventory).filter(([, qty]) => qty > 0);
      if (!owned.length) {
        view.innerHTML = `<div class="gd-empty-state">Your <code>Inventory.items</code> Dictionary is empty.<br>Steer into a pickup in the runner to fire your first signal!</div>`;
        return;
      }
      view.innerHTML = owned.map(([id, qty]) => {
        const meta = itemMeta[id] || { display_name: id, color: '#69e6ff', shape: 'crystal' };
        const isAct = id === item.item_id;
        return `<div class="gd-item-row ${isAct ? 'is-active-item' : ''}">
          <span class="gd-item-icon" style="--item-color:${escapeHtml(meta.color)}">${iconForShape(meta.shape)}</span>
          <div><b>${escapeHtml(meta.display_name)}${isAct ? ' (active)' : ''}</b><small>${escapeHtml(id)} · updated by Inventory.changed</small></div>
          <span class="gd-item-qty">× ${qty}</span>
        </div>`;
      }).join('') + `<p class="gd-system-note">Every slot reads from the single Dictionary below — switching presets keeps all collected items safe.</p>`;
      return;
    }

    if (activeSystemTab === 'build') {
      const cost = 3;
      const pct = Math.min(100, Math.round((amount / cost) * 100));
      const missing = Math.max(0, cost - amount);
      view.innerHTML = `
        <div class="gd-recipe-row">
          <span class="gd-item-icon" style="--item-color:#65e49b">⚡</span>
          <div>
            <b>Boost Pad (spawns on track!)</b>
            <small>Cost: ${cost} × ${safeName} · ${missing ? `collect ${missing} more` : 'ready to craft'}</small>
            <div class="gd-sr-progress"><span style="width:${pct}%"></span></div>
          </div>
          <button type="button" data-build ${amount < cost ? 'disabled' : ''}>Build</button>
        </div>
        <p class="gd-system-note">${builtCount ? `<strong>${builtCount} Boost Pad${builtCount === 1 ? '' : 's'}</strong> active in the runner! Drive over them for a speed surge.` : 'Craft a Boost Pad to prove crafting changes the live game world.'}</p>`;
      return;
    }

    if (activeSystemTab === 'shop') {
      const shieldCost = 4;
      const trailCost = 5;
      const shieldMissing = Math.max(0, shieldCost - amount);
      const trailMissing = Math.max(0, trailCost - amount);
      view.innerHTML = `
        <div class="gd-shop-row">
          <span class="gd-item-icon" style="--item-color:#ffd166">◈</span>
          <div>
            <b>Shield Aura</b>
            <small>${shieldUnlocked ? 'Unlocked & active around player' : `Cost: ${shieldCost} × ${safeName} · ${shieldMissing ? `need ${shieldMissing} more` : 'ready to buy'}`}</small>
            <div class="gd-sr-progress"><span style="width:${shieldUnlocked ? 100 : Math.min(100, Math.round(amount / shieldCost * 100))}%"></span></div>
          </div>
          <button type="button" data-buy="shield" class="${shieldUnlocked ? 'is-unlocked' : ''}" ${(shieldUnlocked || amount < shieldCost) ? 'disabled' : ''}>${shieldUnlocked ? 'Active ✓' : 'Buy'}</button>
        </div>
        <div class="gd-shop-row">
          <span class="gd-item-icon" style="--item-color:#69e6ff">✦</span>
          <div>
            <b>Runner Trail</b>
            <small>${trailUnlocked ? 'Unlocked & glowing behind player' : `Cost: ${trailCost} × ${safeName} · ${trailMissing ? `need ${trailMissing} more` : 'ready to buy'}`}</small>
            <div class="gd-sr-progress"><span style="width:${trailUnlocked ? 100 : Math.min(100, Math.round(amount / trailCost * 100))}%"></span></div>
          </div>
          <button type="button" data-buy="trail" class="${trailUnlocked ? 'is-unlocked' : ''}" ${(trailUnlocked || amount < trailCost) ? 'disabled' : ''}>${trailUnlocked ? 'Active ✓' : 'Buy'}</button>
        </div>
        <p class="gd-system-note">Locked buttons explain exact progress instead of silently failing.</p>`;
      return;
    }

    if (activeSystemTab === 'storage') {
      const ids = Array.from(new Set([
        item.item_id,
        ...Object.keys(inventory).filter(k => inventory[k] > 0),
        ...Object.keys(storage).filter(k => storage[k] > 0)
      ]));
      view.innerHTML = `<div class="gd-storage-grid">${ids.map(id => {
        const meta = itemMeta[id] || { display_name: id, color: '#69e6ff', shape: 'crystal' };
        const pQty = inventory[id] || 0;
        const cQty = storage[id] || 0;
        return `<div class="gd-storage-card">
          <div class="gd-storage-box"><span>PLAYER PACK</span><strong>${pQty} × ${escapeHtml(meta.display_name)}</strong></div>
          <div class="gd-transfer-actions">
            <button type="button" data-store="${escapeHtml(id)}" ${pQty < 1 ? 'disabled' : ''}>→ 1</button>
            <button type="button" data-take="${escapeHtml(id)}" ${cQty < 1 ? 'disabled' : ''}>← 1</button>
          </div>
          <div class="gd-storage-box"><span>CHEST</span><strong>${cQty} × ${escapeHtml(meta.display_name)}</strong></div>
        </div>`;
      }).join('')}</div><p class="gd-system-note">Transfer subtracts from one container before adding to the other — total never duplicates! (${activeIcon} active: ${safeName})</p>`;
    }
  }

  // --- TAB HELPERS (WITH KEYBOARD NAVIGATION) ---
  const activateLeftTab = tabId => {
    activeLeftTab = tabId;
    lab.querySelectorAll('[data-left-tab]').forEach(tab => {
      const sel = tab.dataset.leftTab === tabId;
      tab.setAttribute('aria-selected', String(sel));
      tab.setAttribute('tabindex', sel ? '0' : '-1');
      tab.classList.toggle('is-active', sel);
    });
    lab.querySelectorAll('[data-left-panel]').forEach(panel => {
      const match = panel.dataset.leftPanel === tabId;
      panel.hidden = !match;
      panel.classList.toggle('is-active', match);
    });
    if (tabId === 'forge') {
      window.dispatchEvent(new Event('resize'));
    }
    if (tabId === 'systems') renderSystem();
  };

  const activateSystemTab = tabId => {
    activeSystemTab = tabId;
    lab.querySelectorAll('[data-system-tab]').forEach(tab => {
      const sel = tab.dataset.systemTab === tabId;
      tab.setAttribute('aria-selected', String(sel));
      tab.setAttribute('tabindex', sel ? '0' : '-1');
      tab.classList.toggle('is-active', sel);
      if (sel) {
        const panel = lab.querySelector('[data-system-view]');
        panel?.setAttribute('aria-labelledby', tab.id);
      }
    });
    renderSystem();
  };

  const wireTabKeyboard = (selector, onActivate) => {
    const tabs = [...lab.querySelectorAll(selector)];
    tabs.forEach((tab, idx) => {
      tab.addEventListener('keydown', event => {
        let next = null;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        tabs[next].focus();
        const key = tabs[next].dataset.leftTab || tabs[next].dataset.systemTab;
        if (key) onActivate(key);
      });
    });
  };
  wireTabKeyboard('[data-left-tab]', activateLeftTab);
  wireTabKeyboard('[data-system-tab]', activateSystemTab);

  // --- EVENT HANDLERS ---
  lab.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.leftTab) activateLeftTab(button.dataset.leftTab);
    if (button.dataset.systemTab) activateSystemTab(button.dataset.systemTab);
    if (button.matches('[data-open-missions]')) activateLeftTab('debug');

    if (button.matches('[data-run-code]')) loadCode(true);
    if (button.matches('[data-reset-code]')) {
      editor.value = starterCode;
      updateGutter();
      loadCode(false);
    }
    if (button.matches('[data-copy-live-code]')) {
      try {
        await navigator.clipboard.writeText(editor.value);
        const orig = button.textContent;
        button.textContent = 'Copied ✓';
        window.setTimeout(() => { button.textContent = orig; }, 1400);
      } catch {
        feedback.textContent = 'Select the code and press Ctrl/Cmd+C to copy.';
      }
    }
    if (button.dataset.preset && presets[button.dataset.preset]) {
      lab.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('is-active', b === button));
      editor.value = codeFor(presets[button.dataset.preset]);
      updateGutter();
      loadCode(true);
    }

    if (button.dataset.dimensionQuick) {
      modelStyle.dimension = button.dataset.dimensionQuick;
      lab.querySelectorAll('[data-dimension-quick]').forEach(b => {
        const match = b.dataset.dimensionQuick === modelStyle.dimension;
        b.classList.toggle('is-active', match);
        b.setAttribute('aria-pressed', String(match));
      });
      window.dispatchEvent(new CustomEvent('collectible-dimension-change', { detail: { dimension: modelStyle.dimension } }));
      pulseSignalBus(['ui'], 'lit', `camera_mode("${modelStyle.dimension}")`);
    }

    if (button.matches('[data-toggle-hitboxes]')) {
      showHitboxes = !showHitboxes;
      button.setAttribute('aria-pressed', String(showHitboxes));
      window.dispatchEvent(new CustomEvent('collectible-dimension-change', { detail: { showHitboxes } }));
      setMessage(showHitboxes ? 'Area3D hitboxes visible.' : 'Hitboxes hidden.');
    }

    if (button.matches('[data-sfx-toggle]')) {
      sfxEnabled = !sfxEnabled;
      button.setAttribute('aria-pressed', String(sfxEnabled));
      const lbl = lab.querySelector('[data-sfx-label]');
      if (lbl) lbl.textContent = sfxEnabled ? 'On' : 'Off';
      if (sfxEnabled) playTone('pickup');
    }

    if (button.dataset.move === 'left') move(-1);
    if (button.dataset.move === 'right') move(1);
    if (button.matches('[data-spawn-now]')) {
      spawnPickup(Math.round(lane));
      setMessage(`Dropped ${item.display_name} ahead!`, 'hit');
    }

    if (button.matches('[data-pause-game]')) {
      paused = !paused;
      button.setAttribute('aria-pressed', String(paused));
      lab.querySelector('[data-pause-label]').textContent = paused ? 'Resume' : 'Pause';
      setMessage(paused ? 'Run paused.' : 'Run resumed.');
    }

    if (button.matches('[data-reset-run]')) {
      Object.keys(inventory).forEach(k => delete inventory[k]);
      Object.keys(storage).forEach(k => delete storage[k]);
      distance = 0; fakeHudCount = 0; builtCount = 0; boostTimer = 0;
      trailUnlocked = false; shieldUnlocked = false;
      pickups = []; crates = []; boostPads = []; particles = []; popups = []; trailPoints = [];
      spawnClock = 0.25;
      updateHud(); renderSystem();
      pulseSignalBus(['dict', 'changed', 'ui'], 'lit', 'Inventory.reset() → clean state');
      setMessage('Sandbox reset.');
    }

    if (button.matches('[data-toggle-log]')) {
      const drawer = lab.querySelector('[data-log-drawer]');
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      if (drawer) drawer.hidden = open;
    }

    if (button.matches('[data-clear-log]')) {
      eventLog = [];
      const countEl = lab.querySelector('[data-log-count]');
      if (countEl) countEl.textContent = '0';
      const list = lab.querySelector('[data-log-list]');
      if (list) list.innerHTML = '<li class="gd-sr-log-empty">Log cleared.</li>';
    }

    if (button.matches('[data-build]') && currentAmount() >= 3) {
      inventory[item.item_id] -= 3;
      builtCount += 1;
      spawnBoostPad();
      completeMission('connect');
      playTone('build');
      setMessage('Boost Pad crafted & placed on track!', 'hit');
      pulseSignalBus(['dict', 'changed', 'ui'], 'good',
        `recipe_valid → Inventory.spend("${item.item_id}", 3) → boost_pad instantiated`);
      updateHud(); renderSystem();
    }

    if (button.dataset.buy === 'shield' && !shieldUnlocked && currentAmount() >= 4) {
      inventory[item.item_id] -= 4;
      shieldUnlocked = true;
      completeMission('connect');
      playTone('buy');
      setMessage('Shield Aura unlocked & equipped!', 'hit');
      pulseSignalBus(['dict', 'changed', 'ui'], 'good',
        `purchase_valid → Inventory.spend("${item.item_id}", 4) → shield_aura enabled`);
      updateHud(); renderSystem();
    }

    if (button.dataset.buy === 'trail' && !trailUnlocked && currentAmount() >= 5) {
      inventory[item.item_id] -= 5;
      trailUnlocked = true;
      completeMission('connect');
      playTone('buy');
      setMessage('Runner Trail unlocked & glowing!', 'hit');
      pulseSignalBus(['dict', 'changed', 'ui'], 'good',
        `purchase_valid → Inventory.spend("${item.item_id}", 5) → runner_trail enabled`);
      updateHud(); renderSystem();
    }

    if (button.dataset.store) {
      const id = button.dataset.store;
      if ((inventory[id] || 0) >= 1) {
        inventory[id] -= 1;
        storage[id] = (storage[id] || 0) + 1;
        completeMission('connect');
        playTone('transfer');
        pulseSignalBus(['dict', 'changed', 'ui'], 'good', `transfer pack → chest: "${id}" × 1`);
        updateHud(); renderSystem();
      }
    }

    if (button.dataset.take) {
      const id = button.dataset.take;
      if ((storage[id] || 0) >= 1) {
        storage[id] -= 1;
        inventory[id] = (inventory[id] || 0) + 1;
        completeMission('connect');
        playTone('transfer');
        pulseSignalBus(['dict', 'changed', 'ui'], 'good', `transfer chest → pack: "${id}" × 1`);
        updateHud(); renderSystem();
      }
    }
  });

  lab.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('[data-world-select]')) {
      modelStyle.world = target.value;
      window.dispatchEvent(new CustomEvent('collectible-dimension-change', { detail: { world: modelStyle.world } }));
      pulseSignalBus(['ui'], 'lit', `world_loaded("${modelStyle.world}")`);
    }
    if (target.dataset.bug) {
      const bugId = target.dataset.bug;
      bugs[bugId] = target.checked;
      if (target.checked) {
        playTone('bug');
        if (bugId === 'no-group') spawnCrate();
        pulseSignalBus(['area', 'emit', 'dict'], 'warn', `BUG ON: ${bugId} enabled`);
        setMessage(`Bug active: ${bugId}`, 'bug');
      } else {
        pulseSignalBus(['ui'], 'good', `BUG FIXED: ${bugId} resolved`);
        setMessage(`Fixed ${bugId}!`, 'hit');
      }
      updateHud();
    }
  });

  editor.addEventListener('input', updateGutter);
  editor.addEventListener('scroll', syncGutterScroll);

  // Canvas pointer click/tap steers straight into the tapped lane; swipe steers left/right
  let touchStartX = null;
  canvas.addEventListener('pointerdown', event => {
    touchStartX = event.clientX;
    const rect = canvas.getBoundingClientRect();
    if (modelStyle.dimension === '2d') {
      const ry = (event.clientY - rect.top) / rect.height;
      setLaneDirect(ry < 0.42 ? 0 : ry < 0.66 ? 1 : 2);
    } else {
      const rx = (event.clientX - rect.left) / rect.width;
      setLaneDirect(rx < 0.36 ? 0 : rx < 0.64 ? 1 : 2);
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (touchStartX === null) return;
    const dx = event.clientX - touchStartX;
    if (Math.abs(dx) > 42) move(dx > 0 ? 1 : -1);
    touchStartX = null;
  });

  // Safe keyboard handling: never hijack inputs, sliders, selects, editors, or tablists
  window.addEventListener('keydown', event => {
    const tag = event.target?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || event.target?.isContentEditable) return;
    if (event.target?.getAttribute?.('role') === 'tab') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
      event.preventDefault();
      move(1);
    } else if (event.key.toLowerCase() === 'p' && document.activeElement === canvas) {
      lab.querySelector('[data-pause-game]')?.click();
    }
  });

  // Receive deployments from the 3D Forge
  window.addEventListener('collectible-model-deployed', event => {
    modelStyle = { ...modelStyle, ...event.detail };
    const mappedShape = event.detail.shape || modelStyle.shape;
    editor.value = editor.value
      .replace(/(@export\s+var\s+color\s*:?=\s*)["'][^"']+["']/, `$1"${modelStyle.color}"`)
      .replace(/(@export\s+var\s+shape\s*:?=\s*)["'][^"']+["']/, `$1"${mappedShape}"`);
    updateGutter();
    loadCode(false);
    completeMission('forge');
    playTone('build');
    pulseSignalBus(['emit', 'ui'], 'good',
      `asset_deployed("${modelStyle.shape}") → ${modelStyle.world}/${modelStyle.dimension} preset`);
    setMessage(`${modelStyle.shape} deployed from 3D Forge!`, 'hit');
  });

  // Initial render
  updateGutter();
  updateMissionsUI();
  updateHud();
  renderSystem();
  spawnPickup(1);
  SimKit.loop(update, { el: SimKit.stage(lab) });
})();

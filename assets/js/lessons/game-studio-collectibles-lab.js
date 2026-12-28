(() => {
  const lab = document.querySelector('[data-runner-lab]');
  if (!lab || !window.SimKit) return;

  const editor = lab.querySelector('[data-collectible-code]');
  const gutter = lab.querySelector('[data-code-gutter]');
  const feedback = lab.querySelector('[data-code-feedback]');
  const canvas = lab.querySelector('[data-runner-canvas]');
  // The 3D picture (game-studio-runner-view.mjs). It loads after the page, and the run waits for it.
  let view = null;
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

  const BUG_NAMES = { 'no-free': 'nothing makes it vanish', 'no-group': 'anything can collect it', 'split-counter': 'a second counter' };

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
  const ruleFor = data => ({
    name: `Collect ${data.display_name}`,
    when: { type: 'touch', thing: `#${data.item_id}`, again: 0 },
    do: [{ type: 'give', item: data.item_id, count: data.value }, { type: 'hide', thing: '@it' }]
  });
  const codeFor = data => JSON.stringify({
    item: { id: data.item_id, name: data.display_name },
    look: { shape: data.shape, color: data.color },
    rule: ruleFor(data)
  }, null, 1).replace(/\{\n\s+("type"[^{}]*?)\n\s+\}/g, (_, inner) => `{ ${inner.replace(/\n\s*/g, ' ')} }`).replace(/("(?:item|look)": )\{\n\s+([^{}]*?)\n\s+\}/g, (_, key, inner) => `${key}{ ${inner.replace(/\n\s*/g, ' ')} }`);

  const updateGutter = () => {
    if (!gutter) return;
    const count = Math.max(1, editor.value.split('\n').length);
    gutter.innerHTML = Array.from({ length: count }, (_, i) => i + 1).join('<br>');
  };

  const syncGutterScroll = () => {
    if (gutter) gutter.scrollTop = editor.scrollTop;
  };

  const parseCode = source => {
    let data;
    try { data = JSON.parse(source); } catch { throw new Error('This is not valid data yet. Look for a missing comma, quote or bracket.'); }
    const parsed = { item_id: data?.item?.id, display_name: String(data?.item?.name || '').trim(), color: data?.look?.color, shape: data?.look?.shape };
    if (!/^[a-z][a-z0-9_]*$/.test(parsed.item_id || '')) throw new Error('The item id needs lowercase letters, numbers or underscores, such as "star_gem".');
    if (!parsed.display_name) throw new Error('Give the item a name.');
    if (!/^#[0-9a-f]{6}$/i.test(parsed.color || '')) throw new Error('The color needs a 6-digit code like "#69e6ff".');
    if (!['diamond', 'coin', 'key', 'sphere', 'cube', 'crystal', 'capsule', 'ring'].includes(parsed.shape)) throw new Error('Use a shape: crystal, diamond, coin, key, sphere, cube, capsule or ring.');
    const { when, do: steps } = data.rule || {}, give = Array.isArray(steps) && steps.find(step => step?.type === 'give');
    if (when?.type !== 'touch') throw new Error('The rule needs "when": { "type": "touch" … }.');
    if (when.thing !== `#${parsed.item_id}`) throw new Error(`The rule watches "${when.thing}". It should watch "#${parsed.item_id}".`);
    if (!give) throw new Error('Add a "give" step, or the bag never changes.');
    if (give.item !== parsed.item_id) throw new Error(`The "give" step names "${give.item}". This item is "${parsed.item_id}".`);
    if (!Number.isInteger(give.count) || give.count < 1 || give.count > 99) throw new Error('"count" needs to be a whole number from 1 to 99.');
    if (!steps.some(step => step?.type === 'hide' && step.thing === '@it')) throw new Error('Add { "type": "hide", "thing": "@it" }, or the pickup stays after it is collected.');
    parsed.value = give.count;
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
      : '<li class="gd-sr-log-empty">Collect, apply, deploy, build, buy or store to see events here.</li>';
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
      el.textContent = 'The bag is empty';
      return;
    }
    el.textContent = entries.map(([k, v]) => `${itemMeta[k]?.display_name || k} × ${v}`).join('\n');
  };

  const loadCode = (markMission = true) => {
    try {
      const parsed = parseCode(editor.value);
      item = parsed;
      itemMeta[item.item_id] = { ...item };
      // Sync code edits straight into the runner visuals AND the 3D Forge
      modelStyle.color = item.color;
      modelStyle.shape = item.shape;
      feedback.textContent = `${item.display_name} ready (+${item.value} each, ${item.shape}). Watch it drop!`;
      feedback.classList.remove('is-error');
      feedback.classList.add('is-ok');
      window.dispatchEvent(new CustomEvent('collectible-code-synced', { detail: { color: item.color, shape: item.shape } }));
      pickups = [];
      spawnClock = 0.12;
      if (markMission && hasCompiledOnce) completeMission('code');
      hasCompiledOnce = true;
      setMessage(`${item.display_name} is on its way!`, 'hit');
      pulseSignalBus(['emit', 'ui'], 'lit', `Level updated: ${item.display_name}, +${item.value}`);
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

  const projectedPoint = (laneIndex, z) => view?.point(laneIndex, z) || { x: 0, y: 0 };

  // --- COLLECT / SPEND ACTIONS ---
  const triggerCollect = (source = 'player', x = canvas.clientWidth * 0.5, y = canvas.clientHeight * 0.72) => {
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
      setMessage(`BUG: a loose crate collected your item!`, 'bug');
      pulseSignalBus(['area', 'emit', 'dict', 'changed', 'ui'], 'warn',
        `When anything enters the area (it was a crate): put ${item.value} × ${item.display_name} in the bag`);
    } else if (isMultiBug) {
      playTone('bug');
      spawnBurst(x, y, '#ff948a', 6);
      addPopup(x, y - 18, `DOUBLE +${item.value}!`, '#ff9c92');
      setMessage(`BUG: it never vanished, so it paid out again!`, 'bug');
      pulseSignalBus(['area', 'emit', 'dict', 'changed', 'ui'], 'warn',
        `Touched again, and nothing made it vanish: put ${item.value} × ${item.display_name} in the bag`);
    } else {
      playTone('pickup');
      spawnBurst(x, y, item.color, 16);
      addPopup(x, y - 20, `+${item.value} ${item.display_name}`, '#ffe599');
      setMessage(`+${item.value} ${item.display_name}`, 'hit');
      pulseSignalBus(busOrder, 'lit',
        `When the player touches “${item.item_id}”: put ${item.value} × ${item.display_name} in the bag, then make it vanish`);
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
  const draw = dt => {
    view.draw(dt, {
      style: modelStyle, item, pickups, crates, boostPads, lane, targetLane, distance, paused, showHitboxes, overlapFlash,
      pop: playerPop, boost: boostTimer > 0, trail: trailUnlocked, shield: shieldUnlocked, still: isReducedMotion()
    });
    const { ctx } = view;
    ctx.save();
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.font = '800 14px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#061824';
    popups.forEach(pop => {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillText(pop.text, pop.x, pop.y);
    });
    ctx.restore();
  };

  // --- SIMULATION LOOP ---
  const update = dt => {
    if (!view) return;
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
        const overlapping = p.z > 0.92 && p.z < 1.02 && Math.abs(p.lane - lane) < 0.42;
        if (overlapping) {
          const pt = projectedPoint(p.lane, p.z);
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
        const overlapping = c.z > 0.92 && c.z < 1.02 && Math.abs(c.lane - lane) < 0.42;
        if (overlapping && bugs['no-group']) {
          const pt = projectedPoint(c.lane, c.z);
          triggerCollect('crate', pt.x, pt.y);
          return false;
        }
        return c.z < 1.14;
      });

      // Boost pad collisions
      boostPads = boostPads.filter(pad => {
        const hit = pad.z > 0.92 && pad.z < 1.02 && Math.abs(pad.lane - lane) < 0.44;
        if (hit) {
          boostTimer = 2.0;
          const pt = projectedPoint(pad.lane, pad.z);
          spawnBurst(pt.x, pt.y, '#65e49b', 18);
          addPopup(pt.x, pt.y - 20, 'BOOST!', '#88f7b8');
          setMessage('Boost pad triggered!', 'hit');
          playTone('boost');
          pulseSignalBus(['area', 'ui'], 'good', 'When the player touches the boost pad: speed up for 2 s');
          return false;
        }
        return pad.z < 1.14;
      });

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
    draw(capped);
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
        view.innerHTML = `<div class="gd-empty-state">The bag is empty.<br>Steer into a pickup in the runner to run your first rule.</div>`;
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
      }).join('') + `<p class="gd-system-note">Every slot reads the one bag below. Switching presets keeps what you collected.</p>`;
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
      }).join('')}</div><p class="gd-system-note">Each move takes from one side before it adds to the other, so nothing is ever doubled. (${activeIcon} active: ${safeName})</p>`;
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
      pulseSignalBus(['ui'], 'lit', `View: ${modelStyle.dimension}`);
    }

    if (button.matches('[data-toggle-hitboxes]')) {
      showHitboxes = !showHitboxes;
      button.setAttribute('aria-pressed', String(showHitboxes));
      window.dispatchEvent(new CustomEvent('collectible-dimension-change', { detail: { showHitboxes } }));
      setMessage(showHitboxes ? 'Touch boxes are showing.' : 'Touch boxes are hidden.');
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
      pickups = []; crates = []; boostPads = []; particles = []; popups = [];
      spawnClock = 0.25;
      updateHud(); renderSystem();
      pulseSignalBus(['dict', 'changed', 'ui'], 'lit', 'Level started again: the bag is empty');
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
        `The bag holds 3 × ${item.display_name}: take them, bring back the boost pad`);
      updateHud(); renderSystem();
    }

    if (button.dataset.buy === 'shield' && !shieldUnlocked && currentAmount() >= 4) {
      inventory[item.item_id] -= 4;
      shieldUnlocked = true;
      completeMission('connect');
      playTone('buy');
      setMessage('Shield Aura unlocked & equipped!', 'hit');
      pulseSignalBus(['dict', 'changed', 'ui'], 'good',
        `The bag holds 4 × ${item.display_name}: take them, switch the shield on`);
      updateHud(); renderSystem();
    }

    if (button.dataset.buy === 'trail' && !trailUnlocked && currentAmount() >= 5) {
      inventory[item.item_id] -= 5;
      trailUnlocked = true;
      completeMission('connect');
      playTone('buy');
      setMessage('Runner Trail unlocked & glowing!', 'hit');
      pulseSignalBus(['dict', 'changed', 'ui'], 'good',
        `The bag holds 5 × ${item.display_name}: take them, switch the trail on`);
      updateHud(); renderSystem();
    }

    if (button.dataset.store) {
      const id = button.dataset.store;
      if ((inventory[id] || 0) >= 1) {
        inventory[id] -= 1;
        storage[id] = (storage[id] || 0) + 1;
        completeMission('connect');
        playTone('transfer');
        pulseSignalBus(['dict', 'changed', 'ui'], 'good', `Bag to chest: 1 × ${itemMeta[id]?.display_name || id}`);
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
        pulseSignalBus(['dict', 'changed', 'ui'], 'good', `Chest to bag: 1 × ${itemMeta[id]?.display_name || id}`);
        updateHud(); renderSystem();
      }
    }
  });

  lab.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('[data-world-select]')) {
      modelStyle.world = target.value;
      window.dispatchEvent(new CustomEvent('collectible-dimension-change', { detail: { world: modelStyle.world } }));
      pulseSignalBus(['ui'], 'lit', `World: ${modelStyle.world}`);
    }
    if (target.dataset.bug) {
      const bugId = target.dataset.bug;
      bugs[bugId] = target.checked;
      if (target.checked) {
        playTone('bug');
        if (bugId === 'no-group') spawnCrate();
        pulseSignalBus(['area', 'emit', 'dict'], 'warn', `Bug switched on: ${BUG_NAMES[bugId]}`);
        setMessage(`Bug on: ${BUG_NAMES[bugId]}`, 'bug');
      } else {
        pulseSignalBus(['ui'], 'good', `Bug fixed: ${BUG_NAMES[bugId]}`);
        setMessage(`Fixed: ${BUG_NAMES[bugId]}`, 'hit');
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
    if (view) setLaneDirect(view.laneAt(event));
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
    editor.value = codeFor({ ...item, color: modelStyle.color, shape: mappedShape });
    updateGutter();
    loadCode(false);
    completeMission('forge');
    playTone('build');
    pulseSignalBus(['emit', 'ui'], 'good',
      `New look: ${modelStyle.shape}`);
    setMessage(`${modelStyle.shape} deployed from 3D Forge!`, 'hit');
  });

  // Initial render
  editor.value = codeFor(item);
  updateGutter();
  updateMissionsUI();
  updateHud();
  renderSystem();
  spawnPickup(1);
  import('./game-studio-runner-view.mjs')
    .then(m => m.createRunnerView(canvas))
    .then(made => { view = made; })
    .catch(error => console.warn(error));
  SimKit.loop(update, { el: SimKit.stage(lab) });
})();

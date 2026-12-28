(() => {
  'use strict';

  const studio = document.querySelector('[data-ai-studio]');
  if (!studio || !window.SimKit) return;

  const COLS = 20;
  const ROWS = 12;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PRESETS = {
    courtyard: {
      name: 'Courtyard',
      spawn: { x: 2.5, y: 9.5 },
      enemy: { x: 14.5, y: 3.5 },
      patrol: [
        { x: 14.5, y: 3.5 },
        { x: 16.5, y: 8.5 },
        { x: 8.5, y: 8.5 },
        { x: 8.5, y: 3.5 }
      ],
      cells: [
        { x: 10.5, y: 5.5 },
        { x: 17.5, y: 2.5 },
        { x: 14.5, y: 9.5 }
      ],
      walls: [
        [6, 3], [6, 4], [7, 3],
        [12, 5], [12, 6], [13, 5], [13, 6],
        [3, 6], [4, 6]
      ]
    },
    corridor: {
      name: 'Corridor',
      spawn: { x: 2.5, y: 6.0 },
      enemy: { x: 15.5, y: 6.0 },
      patrol: [
        { x: 15.5, y: 2.5 },
        { x: 15.5, y: 9.5 },
        { x: 6.5, y: 9.5 },
        { x: 6.5, y: 2.5 }
      ],
      cells: [
        { x: 11.5, y: 2.5 },
        { x: 11.5, y: 9.5 },
        { x: 17.5, y: 6.0 }
      ],
      walls: [
        [9, 0], [9, 1], [9, 4], [9, 5], [9, 6], [9, 7], [9, 10], [9, 11],
        [4, 3], [4, 4], [4, 7], [4, 8],
        [14, 4], [14, 7]
      ]
    },
    maze: {
      name: 'Maze',
      spawn: { x: 1.5, y: 10.5 },
      enemy: { x: 17.5, y: 2.5 },
      patrol: [
        { x: 17.5, y: 2.5 },
        { x: 17.5, y: 9.5 },
        { x: 7.5, y: 6.5 },
        { x: 7.5, y: 2.5 }
      ],
      cells: [
        { x: 4.5, y: 2.5 },
        { x: 12.5, y: 9.5 },
        { x: 17.5, y: 6.5 }
      ],
      walls: [
        [3, 2], [3, 3], [3, 4], [3, 5], [3, 8], [3, 9],
        [6, 4], [7, 4], [8, 4], [9, 4], [9, 5], [9, 6], [9, 7],
        [6, 8], [7, 8], [8, 8],
        [13, 1], [13, 2], [13, 3], [13, 4], [13, 7], [13, 8], [13, 9], [13, 10],
        [15, 5], [16, 5]
      ]
    },
    arena: {
      name: 'Open Arena',
      spawn: { x: 2.5, y: 6.0 },
      enemy: { x: 14.5, y: 6.0 },
      patrol: [
        { x: 14.5, y: 2.5 },
        { x: 17.0, y: 6.0 },
        { x: 14.5, y: 9.5 },
        { x: 9.5, y: 6.0 }
      ],
      cells: [
        { x: 10.0, y: 2.5 },
        { x: 10.0, y: 9.5 },
        { x: 17.5, y: 6.0 }
      ],
      walls: [
        [9, 5], [9, 6], [10, 5], [10, 6]
      ]
    }
  };

  const STATE_NAMES = { PATROL: 'Patrolling', ALERT: 'Surprised', CHASE: 'Chasing', INVESTIGATE: 'Searching', RETURN: 'Going back' };

  const CHALLENGE_META = [
    {
      id: 'full_loop',
      title: 'Complete Patrolling → Chasing → Going back → Patrolling',
      desc: 'Start a chase, get out of sight without being hit, and let the guard go back to its round.'
    },
    {
      id: 'break_los',
      title: 'Break line of sight with cover',
      desc: 'With “Walls block sight” on, step behind a wall inside the ring to end the chase.'
    },
    {
      id: 'survive_hit',
      title: 'Take one hit and escape',
      desc: 'With at least 0.5 s of safe time, take one hit and get away before a second.'
    },
    {
      id: 'nav_reroute',
      title: 'Make the guard go round a new wall',
      desc: 'Choose the Walls tool and click in front of the guard while it is walking.'
    }
  ];

  // DOM references
  const canvas = studio.querySelector('#ai-arena-canvas');

  const toastEl = studio.querySelector('[data-ai-toast]');
  const hudHpEl = studio.querySelector('[data-hud-hp]');
  const hudIframeBarEl = studio.querySelector('[data-hud-iframe]');
  const hudStateEl = studio.querySelector('[data-hud-state]');
  const hudCellsEl = studio.querySelector('[data-hud-cells]');
  const hudReasonEl = studio.querySelector('[data-hud-reason]');
  const fsmEdgeEl = studio.querySelector('[data-fsm-edge]');
  const fsmNodes = [...studio.querySelectorAll('[data-fsm-node]')];
  const logListEl = studio.querySelector('[data-signal-log]');
  const challengesWrap = studio.querySelector('[data-challenge-list]');
  const challengePillBtn = studio.querySelector('[data-challenge-pill]');
  const liveCodeEl = studio.querySelector('[data-live-code]');
  const liveStateTagEl = studio.querySelector('[data-live-state-tag]');
  const copyLiveBtn = studio.querySelector('[data-copy-live]');

  const speedInput = studio.querySelector('[data-param="speed"]');
  const radiusInput = studio.querySelector('[data-param="radius"]');
  const cooldownInput = studio.querySelector('[data-param="cooldown"]');
  const losCheckbox = studio.querySelector('[data-toggle="los"]');
  const investigateCheckbox = studio.querySelector('[data-toggle="investigate"]');
  const telegraphCheckbox = studio.querySelector('[data-toggle="telegraph"]');

  // Simulation state
  const state = {
    presetId: 'courtyard',
    paused: false,
    tool: 'move',
    modeTab: 'play',
    subTab: 'inspector',
    showNavMesh: true,
    showPath: true,
    showLOS: true,
    speed: 3.8,
    detectionRadius: 4.2,
    damageCooldown: 1.5,
    useLOS: true,
    useInvestigate: false,
    useTelegraph: true,

    grid: [],
    spawn: { x: 2.5, y: 9.5 },
    player: { x: 2.5, y: 9.5, radius: 0.34, hp: 3, maxHp: 3, moveTarget: null, hitFlash: 0, cooldownLeft: 0 },
    enemy: {
      x: 14.5,
      y: 3.5,
      angle: Math.PI,
      radius: 0.38,
      fsm: 'PATROL',
      patrolIndex: 0,
      path: [],
      pathGoal: null,
      repathTimer: 0,
      alertTimer: 0,
      scanTimer: 0,
      lastKnownPos: null,
      inArea: false,
      losClear: false,
      losHit: null,
      canSee: false,
      lastReason: 'Patrolling route'
    },
    patrolPoints: [],
    cells: [],
    collectedCells: 0,
    logs: [],
    keys: new Set(),
    pointerDown: false,
    toastTimer: 0,
    simTime: 0,

    // Challenge tracking
    challenges: {
      full_loop: false,
      break_los: false,
      survive_hit: false,
      nav_reroute: false
    },
    loopSawChase: false,
    loopTookDamage: false,
    surviveHitArmed: false,
    pendingRerouteCheck: false
  };

  // The 3D picture. It loads after the page, and the lab runs without it until then.
  let view = null;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function isWallCell(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return true;
    return state.grid[cy][cx] === 1;
  }

  function isWalkableWorld(wx, wy, pad = 0.25) {
    const checks = [
      [wx - pad, wy - pad],
      [wx + pad, wy - pad],
      [wx - pad, wy + pad],
      [wx + pad, wy + pad]
    ];
    for (const [px, py] of checks) {
      const cx = Math.floor(px);
      const cy = Math.floor(py);
      if (isWallCell(cx, cy)) return false;
    }
    return true;
  }

  function moveWithSlide(entity, dx, dy) {
    const pad = entity.radius * 0.88;
    const nx = clamp(entity.x + dx, pad, COLS - pad);
    if (isWalkableWorld(nx, entity.y, pad)) entity.x = nx;
    const ny = clamp(entity.y + dy, pad, ROWS - pad);
    if (isWalkableWorld(entity.x, ny, pad)) entity.y = ny;
  }

  function hasLineOfSight(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 0.05) return { clear: true, hitX: bx, hitY: by };
    const steps = Math.max(4, Math.ceil(d * 10));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const cx = Math.floor(px);
      const cy = Math.floor(py);
      if (isWallCell(cx, cy)) {
        return { clear: false, hitX: px, hitY: py };
      }
    }
    return { clear: true, hitX: bx, hitY: by };
  }

  function findNearestWalkableCell(wx, wy) {
    const sx = clamp(Math.floor(wx), 0, COLS - 1);
    const sy = clamp(Math.floor(wy), 0, ROWS - 1);
    if (!isWallCell(sx, sy)) return { cx: sx, cy: sy };
    let best = null;
    let bestD = Infinity;
    for (let r = 1; r < Math.max(COLS, ROWS); r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = sx + dx;
          const cy = sy + dy;
          if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) continue;
          if (!isWallCell(cx, cy)) {
            const dd = dx * dx + dy * dy;
            if (dd < bestD) {
              bestD = dd;
              best = { cx, cy };
            }
          }
        }
      }
      if (best) return best;
    }
    return { cx: sx, cy: sy };
  }

  function findPath(start, goal) {
    const s = findNearestWalkableCell(start.x, start.y);
    const g = findNearestWalkableCell(goal.x, goal.y);
    const key = (x, y) => y * COLS + x;
    const startKey = key(s.cx, s.cy);
    const goalKey = key(g.cx, g.cy);

    if (startKey === goalKey) {
      return [{ x: goal.x, y: goal.y }];
    }

    const open = new Set([startKey]);
    const cameFrom = new Map();
    const gScore = new Float32Array(COLS * ROWS).fill(Infinity);
    const fScore = new Float32Array(COLS * ROWS).fill(Infinity);
    gScore[startKey] = 0;
    fScore[startKey] = Math.hypot(g.cx - s.cx, g.cy - s.cy);

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]
    ];

    while (open.size > 0) {
      let current = -1;
      let bestF = Infinity;
      for (const k of open) {
        if (fScore[k] < bestF) {
          bestF = fScore[k];
          current = k;
        }
      }
      if (current === goalKey) break;
      open.delete(current);

      const cx = current % COLS;
      const cy = Math.floor(current / COLS);

      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (isWallCell(nx, ny)) continue;
        // Prevent corner-cutting around diagonal walls
        if (dx !== 0 && dy !== 0 && (isWallCell(cx + dx, cy) || isWallCell(cx, cy + dy))) continue;
        const nk = key(nx, ny);
        const tentative = gScore[current] + cost;
        if (tentative < gScore[nk]) {
          cameFrom.set(nk, current);
          gScore[nk] = tentative;
          fScore[nk] = tentative + Math.hypot(g.cx - nx, g.cy - ny);
          open.add(nk);
        }
      }
    }

    if (!cameFrom.has(goalKey)) {
      return [];
    }

    const raw = [];
    let cur = goalKey;
    while (cur !== undefined && cur !== startKey) {
      raw.push({ x: (cur % COLS) + 0.5, y: Math.floor(cur / COLS) + 0.5 });
      cur = cameFrom.get(cur);
    }
    raw.reverse();
    if (raw.length > 0 && !isWallCell(Math.floor(goal.x), Math.floor(goal.y))) {
      raw[raw.length - 1] = { x: goal.x, y: goal.y };
    }

    // String-pulling pass so paths cut corners cleanly
    const waypoints = [{ x: start.x, y: start.y }, ...raw];
    const smoothed = [];
    let anchor = 0;
    while (anchor < waypoints.length - 1) {
      let farthest = anchor + 1;
      for (let test = waypoints.length - 1; test > anchor + 1; test--) {
        if (clearCorridor(waypoints[anchor], waypoints[test])) {
          farthest = test;
          break;
        }
      }
      smoothed.push(waypoints[farthest]);
      anchor = farthest;
    }
    return smoothed;
  }

  function clearCorridor(a, b) {
    const r = 0.28;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return true;
    const nx = (-dy / len) * r;
    const ny = (dx / len) * r;
    return (
      hasLineOfSight(a.x, a.y, b.x, b.y).clear &&
      hasLineOfSight(a.x + nx, a.y + ny, b.x + nx, b.y + ny).clear &&
      hasLineOfSight(a.x - nx, a.y - ny, b.x - nx, b.y - ny).clear
    );
  }

  function setToast(message, tone = 'info') {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-alert', 'is-danger');
    if (tone === 'alert') toastEl.classList.add('is-alert');
    if (tone === 'danger') toastEl.classList.add('is-danger');
    state.toastTimer = 2.6;
  }

  function pushLog(message, tone = 'info') {
    const stamp = state.simTime.toFixed(1).padStart(4, '0');
    state.logs.unshift({ text: `[${stamp}s] ${message}`, tone });
    if (state.logs.length > 18) state.logs.length = 18;
    renderLog();
  }

  function renderLog() {
    if (!logListEl) return;
    logListEl.innerHTML = state.logs
      .map(entry => `<li data-tone="${entry.tone}">${escapeHtml(entry.text)}</li>`)
      .join('');
  }

  function unlockChallenge(id, label) {
    if (state.challenges[id]) return;
    state.challenges[id] = true;
    setToast(`Challenge complete: ${label}`, 'alert');
    pushLog(`Challenge unlocked: ${label}`, 'good');
    renderChallenges();
  }

  function renderChallenges() {
    const count = Object.values(state.challenges).filter(Boolean).length;
    if (challengePillBtn) {
      challengePillBtn.textContent = `Challenges: ${count} / ${CHALLENGE_META.length}`;
    }
    if (!challengesWrap) return;
    challengesWrap.innerHTML = CHALLENGE_META.map(item => {
      const done = state.challenges[item.id];
      return `
        <div class="gd-ai-challenge-item ${done ? 'is-done' : ''}">
          <span class="gd-ai-challenge-mark" aria-hidden="true">${done ? '✓' : '○'}</span>
          <div>
            <strong>${item.title}</strong>
            <span>${item.desc}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* The guard's states as Game Studio 3D stores them (rosetta3d/minds.mjs). */
  function buildStates() {
    const seen = state.useTelegraph ? 'alert' : 'chase', lost = state.useInvestigate ? 'search' : 'home', sees = { when: 'sees', to: seen };
    return [
      ['PATROL', { id: 'patrol', name: 'Patrolling', do: 'patrol', exits: [sees] }],
      ...(state.useTelegraph ? [['ALERT', { id: 'alert', name: 'Surprised', do: 'watch', says: 'Hey!', exits: [{ when: 'lost', value: 0.1, to: 'patrol' }, { when: 'after', value: 0.35, to: 'chase' }] }]] : []),
      ['CHASE', { id: 'chase', name: 'Chasing', do: 'chase', fast: true, exits: [{ when: 'lost', value: 0.1, to: lost }] }],
      ...(state.useInvestigate ? [['INVESTIGATE', { id: 'search', name: 'Searching', do: 'search', exits: [sees, { when: 'after', value: 6, to: 'home' }] }]] : []),
      ['RETURN', { id: 'home', name: 'Going back', do: 'home', exits: [sees, { when: 'arrives', to: 'patrol' }] }]
    ];
  }
  const stateText = data => {
    const { exits, ...rest } = data, q = value => JSON.stringify(value).replace(/([,:])(?=["\d{tf[])/g, '$1 ').replace(/^\{/, '{ ').replace(/\}$/, ' }');
    return `  ${q(rest).slice(0, -2)},\n    "exits": [${exits.map(e => `\n      ${q(e)}`).join(',')}\n    ] }`;
  };
  function buildPersonParts() {
    const states = buildStates();
    return [
      { block: 'HEADER', code: `{\n"name": "Guard",\n"walk": ${Math.min(4, state.speed * 0.72).toFixed(1)}, "run": ${state.speed.toFixed(1)},\n"sight": ${state.detectionRadius.toFixed(1)}, "view": 360,\n"stops": ${JSON.stringify(state.patrolPoints.map(pt => [pt.x, 0, pt.y]))},\n"states": [` },
      ...states.map(([block, data], i) => ({ block, code: stateText(data) + (i < states.length - 1 ? ',' : '') })),
      { block: 'FOOTER', code: ']\n}' }
    ];
  }

  function renderGeneratedCode() {
    if (!liveCodeEl) return;
    liveCodeEl.innerHTML = buildPersonParts()
      .map(part => `<span class="gd-ai-code-section ${part.block === state.enemy.fsm ? 'is-live' : ''}" data-state-block="${part.block}">${escapeHtml(part.code)}</span>`)
      .join('\n');
    if (liveStateTagEl) liveStateTagEl.textContent = `Now: ${STATE_NAMES[state.enemy.fsm]}`;
  }

  function syncActiveCodeHighlight() {
    if (!liveCodeEl) return;
    liveCodeEl.querySelectorAll('[data-state-block]').forEach(el => {
      el.classList.toggle('is-live', el.dataset.stateBlock === state.enemy.fsm);
    });
    if (liveStateTagEl) {
      liveStateTagEl.textContent = `Now: ${STATE_NAMES[state.enemy.fsm]}`;
    }
  }

  function updateStateUI(reason) {
    const fsm = state.enemy.fsm;
    if (reason) state.enemy.lastReason = reason;
    if (hudStateEl) {
      hudStateEl.textContent = STATE_NAMES[fsm];
      hudStateEl.dataset.state = fsm;
    }
    if (hudReasonEl) hudReasonEl.textContent = state.enemy.lastReason;
    if (fsmEdgeEl) fsmEdgeEl.textContent = `Last change: ${state.enemy.lastReason}`;

    fsmNodes.forEach(node => {
      const kind = node.dataset.fsmNode;
      node.classList.toggle('is-active', kind === fsm);
      if (kind === 'ALERT') node.classList.toggle('is-off', !state.useTelegraph);
      if (kind === 'INVESTIGATE') node.classList.toggle('is-off', !state.useInvestigate);
    });

    syncActiveCodeHighlight();
  }

  function updateHudTelemetry() {
    if (hudHpEl) {
      const hearts = '♥'.repeat(state.player.hp) + '♡'.repeat(Math.max(0, state.player.maxHp - state.player.hp));
      hudHpEl.textContent = `${hearts} (${state.player.hp}/${state.player.maxHp})`;
    }
    if (hudIframeBarEl) {
      const pct = state.damageCooldown > 0 ? clamp(state.player.cooldownLeft / state.damageCooldown, 0, 1) * 100 : 0;
      hudIframeBarEl.style.width = `${pct.toFixed(0)}%`;
    }
    if (hudCellsEl) {
      hudCellsEl.textContent = `${state.collectedCells} / ${state.cells.length}`;
    }
  }

  function setFsmState(nextState, reason, tone = 'info') {
    const prev = state.enemy.fsm;
    if (prev === nextState) return;
    state.enemy.fsm = nextState;

    if (nextState === 'CHASE') {
      state.loopSawChase = true;
      state.loopTookDamage = false;
    }
    if (nextState === 'PATROL' && prev === 'RETURN') {
      if (state.loopSawChase && !state.loopTookDamage) {
        unlockChallenge('full_loop', 'The whole loop');
      }
      if (state.surviveHitArmed) {
        unlockChallenge('survive_hit', 'One hit, then escape');
        state.surviveHitArmed = false;
      }
      state.loopSawChase = false;
    }

    pushLog(`${STATE_NAMES[prev]} → ${STATE_NAMES[nextState]}: ${reason}`, tone);
    updateStateUI(reason);
  }

  function bakeNavMesh(announce = false) {
    recomputeEnemyPath(true);
    if (announce) {
      pushLog('Working out which squares can be walked on', 'info');
      setToast('The guard is finding a new way round');
      if (state.enemy.path.length > 0) {
        state.pendingRerouteCheck = true;
      }
    }
  }

  function recomputeEnemyPath(force = false) {
    const enemy = state.enemy;
    let goal = null;
    if (enemy.fsm === 'PATROL' || enemy.fsm === 'RETURN') {
      goal = state.patrolPoints[enemy.patrolIndex] || null;
    } else if (enemy.fsm === 'CHASE') {
      goal = { x: state.player.x, y: state.player.y };
    } else if (enemy.fsm === 'INVESTIGATE') {
      goal = enemy.lastKnownPos;
    } else if (enemy.fsm === 'ALERT') {
      enemy.path = [];
      enemy.pathGoal = null;
      return;
    }
    if (!goal) {
      enemy.path = [];
      enemy.pathGoal = null;
      return;
    }
    if (!force && enemy.pathGoal && dist(enemy.pathGoal, goal) < 0.2 && enemy.path.length > 0) return;
    enemy.path = findPath({ x: enemy.x, y: enemy.y }, goal);
    enemy.pathGoal = { x: goal.x, y: goal.y };
  }

  function loadPreset(presetId) {
    const preset = PRESETS[presetId] || PRESETS.courtyard;
    state.presetId = presetId;
    state.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    for (const [wx, wy] of preset.walls) {
      if (wy >= 0 && wy < ROWS && wx >= 0 && wx < COLS) {
        state.grid[wy][wx] = 1;
      }
    }
    state.spawn = { ...preset.spawn };
    state.player.x = preset.spawn.x;
    state.player.y = preset.spawn.y;
    state.player.hp = state.player.maxHp;
    state.player.moveTarget = null;
    state.player.hitFlash = 0;
    state.player.cooldownLeft = 0;

    state.patrolPoints = preset.patrol.map(p => ({ ...p }));
    state.cells = preset.cells.map(c => ({ x: c.x, y: c.y, taken: false }));
    state.collectedCells = 0;

    state.enemy.x = preset.enemy.x;
    state.enemy.y = preset.enemy.y;
    state.enemy.angle = Math.PI;
    state.enemy.fsm = 'PATROL';
    state.enemy.patrolIndex = 0;
    state.enemy.path = [];
    state.enemy.pathGoal = null;
    state.enemy.repathTimer = 0;
    state.enemy.alertTimer = 0;
    state.enemy.scanTimer = 0;
    state.enemy.lastKnownPos = null;
    state.enemy.lastReason = `Loaded ${preset.name}`;
    state.loopSawChase = false;
    state.loopTookDamage = false;
    state.surviveHitArmed = false;
    state.pendingRerouteCheck = false;

    state.logs = [];
    pushLog(`Level ready: ${preset.name} (walkable squares found)`, 'good');
    setToast(`${preset.name} ready — move with WASD or click arena`);
    bakeNavMesh(false);
    updateStateUI(`Loaded ${preset.name}`);
    updateHudTelemetry();
  }

  function stepPlayer(dt) {
    const p = state.player;
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.cooldownLeft > 0) p.cooldownLeft = Math.max(0, p.cooldownLeft - dt);

    let vx = 0;
    let vy = 0;
    if (state.keys.has('KeyW') || state.keys.has('ArrowUp')) vy -= 1;
    if (state.keys.has('KeyS') || state.keys.has('ArrowDown')) vy += 1;
    if (state.keys.has('KeyA') || state.keys.has('ArrowLeft')) vx -= 1;
    if (state.keys.has('KeyD') || state.keys.has('ArrowRight')) vx += 1;

    if (vx !== 0 || vy !== 0) {
      p.moveTarget = null;
      const len = Math.hypot(vx, vy);
      const playerSpeed = 4.6;
      moveWithSlide(p, (vx / len) * playerSpeed * dt, (vy / len) * playerSpeed * dt);
    } else if (p.moveTarget) {
      const dx = p.moveTarget.x - p.x;
      const dy = p.moveTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.14) {
        p.moveTarget = null;
      } else {
        const playerSpeed = 4.6;
        const step = Math.min(d, playerSpeed * dt);
        moveWithSlide(p, (dx / d) * step, (dy / d) * step);
      }
    }

    // Collect Energy Cells
    for (const cell of state.cells) {
      if (!cell.taken && dist(p, cell) < 0.68) {
        cell.taken = true;
        state.collectedCells++;
        pushLog(`The player touches a “cell”: ${state.collectedCells} of ${state.cells.length}`, 'good');
        setToast(`Collected Energy Cell (${state.collectedCells}/${state.cells.length})`);
      }
    }
  }

  function triggerDamage() {
    const p = state.player;
    if (p.cooldownLeft > 0) return;

    p.hp -= 1;
    p.hitFlash = 0.28;
    p.cooldownLeft = state.damageCooldown > 0 ? state.damageCooldown : 0.15;
    state.loopTookDamage = true;

    if (state.damageCooldown >= 0.5) {
      state.surviveHitArmed = true;
    }

    pushLog(`The player touches “Guard”: take 1 heart (${p.hp} of ${p.maxHp} left)`, 'danger');

    if (p.hp <= 0) {
      p.hp = p.maxHp;
      p.x = state.spawn.x;
      p.y = state.spawn.y;
      p.moveTarget = null;
      p.cooldownLeft = 1.0;
      state.surviveHitArmed = false;
      setToast('Out of hearts. Back to the start.', 'danger');
      pushLog('The player runs out of hearts: back to the start', 'danger');
      if (state.enemy.fsm === 'CHASE' || state.enemy.fsm === 'ALERT') {
        setFsmState('RETURN', 'the player went back to the start', 'info');
        recomputeEnemyPath(true);
      }
    } else {
      setToast(`Lost a heart · safe for ${state.damageCooldown.toFixed(1)} s`, 'danger');
    }
  }

  function stepEnemy(dt) {
    const e = state.enemy;
    const p = state.player;
    const d = dist(e, p);
    const inArea = d <= state.detectionRadius;
    const los = hasLineOfSight(e.x, e.y, p.x, p.y);
    const canSee = inArea && (!state.useLOS || los.clear);

    e.inArea = inArea;
    e.losClear = los.clear;
    e.losHit = los;
    e.canSee = canSee;

    // Detection transitions
    if (canSee) {
      e.lastKnownPos = { x: p.x, y: p.y };
      if (e.fsm === 'PATROL' || e.fsm === 'RETURN' || e.fsm === 'INVESTIGATE') {
        if (state.useTelegraph) {
          e.alertTimer = 0.35;
          setFsmState('ALERT', 'they see the player', 'alert');
          setToast('Hey! The guard has seen you.', 'alert');
          recomputeEnemyPath(true);
        } else {
          setFsmState('CHASE', 'they see the player', 'danger');
          setToast('Guard is chasing!', 'danger');
          recomputeEnemyPath(true);
        }
      }
    } else {
      if (e.fsm === 'ALERT') {
        setFsmState('PATROL', 'they lost the player again', 'info');
        recomputeEnemyPath(true);
      } else if (e.fsm === 'CHASE') {
        if (state.useLOS && inArea && !los.clear) {
          unlockChallenge('break_los', 'Break Line of Sight');
        }
        if (state.useInvestigate && e.lastKnownPos) {
          e.scanTimer = 1.6;
          setFsmState('INVESTIGATE', state.useLOS && inArea ? 'a wall is in the way' : 'the player is out of range', 'alert');
          setToast('Lost you. Searching where you were last seen.', 'alert');
        } else {
          setFsmState('RETURN', state.useLOS && inArea ? 'a wall is in the way' : 'the player is out of range', 'info');
          setToast('You escaped. The guard is going back.');
        }
        recomputeEnemyPath(true);
      }
    }

    // State execution
    if (e.fsm === 'ALERT') {
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      e.alertTimer -= dt;
      if (e.alertTimer <= 0) {
        if (e.canSee) {
          setFsmState('CHASE', 'time is up', 'danger');
          setToast('Guard is chasing!', 'danger');
          recomputeEnemyPath(true);
        } else {
          setFsmState('PATROL', 'they lost the player again', 'info');
          recomputeEnemyPath(true);
        }
      }
      return;
    }

    if (e.fsm === 'CHASE') {
      e.repathTimer -= dt;
      if (e.repathTimer <= 0) {
        e.repathTimer = 0.12;
        recomputeEnemyPath(true);
      }
    } else if (e.fsm === 'PATROL') {
      const target = state.patrolPoints[e.patrolIndex];
      if (target && dist(e, target) < 0.3) {
        e.patrolIndex = (e.patrolIndex + 1) % state.patrolPoints.length;
        recomputeEnemyPath(true);
      } else if (e.path.length === 0) {
        recomputeEnemyPath(true);
      }
    } else if (e.fsm === 'RETURN') {
      const target = state.patrolPoints[e.patrolIndex];
      if (target && dist(e, target) < 0.32) {
        setFsmState('PATROL', 'they get there', 'good');
        e.patrolIndex = (e.patrolIndex + 1) % state.patrolPoints.length;
        recomputeEnemyPath(true);
      } else if (e.path.length === 0) {
        recomputeEnemyPath(true);
      }
    } else if (e.fsm === 'INVESTIGATE') {
      if (e.lastKnownPos && dist(e, e.lastKnownPos) < 0.32) {
        e.path = [];
        e.angle += Math.sin(state.simTime * 4.5) * 2.4 * dt;
        e.scanTimer -= dt;
        if (e.scanTimer <= 0) {
          setFsmState('RETURN', 'time is up', 'info');
          recomputeEnemyPath(true);
        }
      } else if (e.path.length === 0) {
        recomputeEnemyPath(true);
      }
    }

    // Follow the path
    if (e.path.length > 0) {
      while (e.path.length > 0 && dist(e, e.path[0]) < 0.22) {
        e.path.shift();
      }
      if (e.path.length > 0) {
        const next = e.path[0];
        const dx = next.x - e.x;
        const dy = next.y - e.y;
        const len = Math.hypot(dx, dy);
        if (len > 0.001) {
          const activeSpeed = e.fsm === 'CHASE' ? state.speed : state.speed * 0.72;
          const step = Math.min(len, activeSpeed * dt);
          moveWithSlide(e, (dx / len) * step, (dy / len) * step);

          // Smooth facing turn
          const targetAngle = Math.atan2(dy, dx);
          let diff = targetAngle - e.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          e.angle += diff * Math.min(1, dt * 10);

          if (state.pendingRerouteCheck) {
            unlockChallenge('nav_reroute', 'New way round');
            state.pendingRerouteCheck = false;
          }
        }
      }
    }

    // Physical contact hitbox check
    if (dist(e, p) < e.radius + p.radius) {
      triggerDamage();
    }
  }

  function pointerToWorld(evt) {
    const at = view.pick(evt);
    const wx = clamp(at.x, 0.4, COLS - 0.4);
    const wy = clamp(at.y, 0.4, ROWS - 0.4);
    return { wx, wy, cx: Math.floor(wx), cy: Math.floor(wy) };
  }

  function toggleWallAt(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return;
    const pcx = Math.floor(state.player.x);
    const pcy = Math.floor(state.player.y);
    const ecx = Math.floor(state.enemy.x);
    const ecy = Math.floor(state.enemy.y);
    const scx = Math.floor(state.spawn.x);
    const scy = Math.floor(state.spawn.y);
    if ((cx === pcx && cy === pcy) || (cx === ecx && cy === ecy) || (cx === scx && cy === scy)) {
      setToast('Cannot place a wall directly on Player, Enemy, or SpawnPad', 'alert');
      return;
    }
    state.grid[cy][cx] = state.grid[cy][cx] === 1 ? 0 : 1;
    bakeNavMesh(true);
  }

  function handleCanvasPointer(evt, isInitial) {
    if (!view) return;
    const { wx, wy, cx, cy } = pointerToWorld(evt);
    if (state.tool === 'move') {
      if (!isWallCell(cx, cy)) {
        state.player.moveTarget = { x: wx, y: wy };
      }
    } else if (state.tool === 'walls' && isInitial) {
      toggleWallAt(cx, cy);
    } else if (state.tool === 'patrol' && isInitial) {
      if (isWallCell(cx, cy)) {
        setToast('Put stops on open floor', 'alert');
        return;
      }
      const existingIdx = state.patrolPoints.findIndex(pt => Math.hypot(pt.x - wx, pt.y - wy) < 0.7);
      if (existingIdx !== -1) {
        if (state.patrolPoints.length <= 2) {
          setToast('Keep at least 2 stops', 'alert');
          return;
        }
        state.patrolPoints.splice(existingIdx, 1);
        state.enemy.patrolIndex = state.enemy.patrolIndex % state.patrolPoints.length;
        pushLog(`Took a stop away (${state.patrolPoints.length} left)`, 'info');
      } else {
        if (state.patrolPoints.length >= 6) {
          state.patrolPoints.shift();
        }
        state.patrolPoints.push({ x: cx + 0.5, y: cy + 0.5 });
        pushLog(`Added stop ${state.patrolPoints.length}`, 'good');
      }
      recomputeEnemyPath(true);
    }
  }

  canvas.addEventListener('pointerdown', evt => {
    canvas.focus({ preventScroll: true });
    state.pointerDown = true;
    handleCanvasPointer(evt, true);
  });
  window.addEventListener('pointermove', evt => {
    if (!state.pointerDown || state.tool !== 'move') return;
    handleCanvasPointer(evt, false);
  });
  window.addEventListener('pointerup', () => {
    state.pointerDown = false;
  });

  // Keyboard movement
  window.addEventListener('keydown', evt => {
    const tag = evt.target && evt.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(evt.code)) {
      if (evt.code.startsWith('Arrow') && document.activeElement === canvas) {
        evt.preventDefault();
      }
      state.keys.add(evt.code);
    }
  });
  window.addEventListener('keyup', evt => {
    state.keys.delete(evt.code);
  });

  // Topbar & Mode tabs
  const modeTabs = [...studio.querySelectorAll('[data-ai-tab]')];
  const modePanels = [...studio.querySelectorAll('[data-ai-panel]')];
  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.aiTab;
      state.modeTab = target;
      modeTabs.forEach(btn => {
        const active = btn.dataset.aiTab === target;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      modePanels.forEach(panel => {
        panel.hidden = panel.dataset.aiPanel !== target;
      });
      if (target === 'code') renderGeneratedCode();
    });
  });

  // Right sub-tabs
  const subTabs = [...studio.querySelectorAll('[data-ai-subtab]')];
  const subPanels = [...studio.querySelectorAll('[data-ai-subpanel]')];
  function setSubTab(target) {
    state.subTab = target;
    subTabs.forEach(btn => {
      const active = btn.dataset.aiSubtab === target;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    subPanels.forEach(panel => {
      panel.hidden = panel.dataset.aiSubpanel !== target;
    });
  }
  subTabs.forEach(tab => tab.addEventListener('click', () => setSubTab(tab.dataset.aiSubtab)));
  if (challengePillBtn) {
    challengePillBtn.addEventListener('click', () => {
      modeTabs.find(t => t.dataset.aiTab === 'play')?.click();
      setSubTab('challenges');
    });
  }

  // Map preset, Play/Pause, Reset
  const presetSelect = studio.querySelector('#ai-map-preset');
  if (presetSelect) {
    presetSelect.addEventListener('change', () => loadPreset(presetSelect.value));
  }
  const pauseBtn = studio.querySelector('[data-ai-pause]');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      state.paused = !state.paused;
      pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', String(state.paused));
      setToast(state.paused ? 'Simulation paused' : 'Simulation running');
    });
  }
  const resetBtn = studio.querySelector('[data-ai-reset]');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => loadPreset(state.presetId));
  }

  // Stage tools & overlay toggles
  const toolBtns = [...studio.querySelectorAll('[data-ai-tool]')];
  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.tool = btn.dataset.aiTool;
      toolBtns.forEach(b => b.classList.toggle('is-active', b === btn));
      if (state.tool === 'walls') setToast('Click any tile to place or remove a wall');
      if (state.tool === 'patrol') setToast('Click the floor to add a stop, or a stop to remove it');
      if (state.tool === 'move') setToast('Click floor or use WASD to move Player');
    });
  });

  studio.querySelectorAll('[data-ai-overlay]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.aiOverlay;
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(next));
      if (key === 'navmesh') state.showNavMesh = next;
      if (key === 'path') state.showPath = next;
      if (key === 'los') state.showLOS = next;
    });
  });

  // Inspector sliders & switches
  if (speedInput) {
    const out = studio.querySelector('[data-out="speed"]');
    speedInput.addEventListener('input', () => {
      state.speed = Number(speedInput.value);
      if (out) out.textContent = `${state.speed.toFixed(1)} m/s`;
      renderGeneratedCode();
    });
  }
  if (radiusInput) {
    const out = studio.querySelector('[data-out="radius"]');
    radiusInput.addEventListener('input', () => {
      state.detectionRadius = Number(radiusInput.value);
      if (out) out.textContent = `${state.detectionRadius.toFixed(1)} m`;
    });
  }
  if (cooldownInput) {
    const out = studio.querySelector('[data-out="cooldown"]');
    cooldownInput.addEventListener('input', () => {
      state.damageCooldown = Number(cooldownInput.value);
      if (out) out.textContent = `${state.damageCooldown.toFixed(1)} s`;
    });
  }
  if (losCheckbox) {
    losCheckbox.addEventListener('change', () => {
      state.useLOS = losCheckbox.checked;
      pushLog(`Walls ${state.useLOS ? 'block sight' : 'no longer block sight'}`, 'info');
      renderGeneratedCode();
    });
  }
  if (investigateCheckbox) {
    investigateCheckbox.addEventListener('change', () => {
      state.useInvestigate = investigateCheckbox.checked;
      if (!state.useInvestigate && state.enemy.fsm === 'INVESTIGATE') {
        setFsmState('RETURN', 'searching switched off', 'info');
        recomputeEnemyPath(true);
      }
      updateStateUI();
      renderGeneratedCode();
    });
  }
  if (telegraphCheckbox) {
    telegraphCheckbox.addEventListener('change', () => {
      state.useTelegraph = telegraphCheckbox.checked;
      if (!state.useTelegraph && state.enemy.fsm === 'ALERT') {
        setFsmState('CHASE', 'warning switched off', 'danger');
      }
      updateStateUI();
      renderGeneratedCode();
    });
  }

  const clearLogBtn = studio.querySelector('[data-clear-log]');
  if (clearLogBtn) {
    clearLogBtn.addEventListener('click', () => {
      state.logs = [];
      renderLog();
    });
  }

  if (copyLiveBtn && liveCodeEl) {
    copyLiveBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(liveCodeEl.textContent);
        copyLiveBtn.textContent = 'Copied';
      } catch {
        copyLiveBtn.textContent = 'Select code';
      }
      setTimeout(() => { copyLiveBtn.textContent = 'Copy data'; }, 1600);
    });
  }

  // Main simulation loop (pauses when off-screen or tab hidden via SimKit)
  SimKit.loop(dt => {
    if (!state.paused) {
      state.simTime += dt;
      stepPlayer(dt);
      stepEnemy(dt);
      if (state.toastTimer > 0) {
        state.toastTimer -= dt;
      }
      updateHudTelemetry();
    }
    view?.draw(dt, reducedMotion);
  }, { el: canvas, maxDt: 0.05 });

  // Initial state
  loadPreset('courtyard');
  import('./game-studio-people-view.mjs')
    .then(m => m.createPeopleView(canvas, state))
    .then(made => { view = made; })
    .catch(error => console.warn(error));
  renderChallenges();
  renderGeneratedCode();

  // ============================================================================
  // Below-the-studio Lesson Interactivity (Scene Tree + Code Breakdown)
  // ============================================================================

  const NODE_DOCS = {
    enemy: { title: 'Guard', desc: 'One person in the level. Everything below belongs to it, so a copy of the guard is a complete second guard.', tip: 'Tip: give several guards the same tag, such as “guard”, and one rule can speak about all of them.' },
    mesh: { title: 'Height and color', desc: 'How tall the person is and what color they wear, so the player can tell a guard from a villager.', tip: 'Tip: use one color for danger all through your game.' },
    collision: { title: 'Walk and run speed', desc: 'Two speeds in metres per second. “Fast” states use the run speed.', tip: 'Watch out: the player runs at 4.5 m/s. A guard that runs faster can never be outrun, only hidden from.' },
    agent: { title: 'Stops', desc: 'The places a patrol visits, in order: round and round, there and back, or one time.', tip: 'Watch out: a stop inside a wall cannot be reached. Play once and watch a whole round.' },
    detect: { title: 'Sight and view', desc: 'How far the person sees, and how wide. A guard sees 9 m through an angle of 120°. Walls block sight.', tip: 'Tip: 120° leaves a wide blind side. Sneaking up from behind is a choice you give the player.' },
    hitbox: { title: 'Rules about the guard', desc: 'What touching the guard means is a rule: take a heart, send the player back, or start a conversation.', tip: 'Tip: seeing and hurting are separate, so you can change one without breaking the other.' },
    los: { title: 'States', desc: 'What the guard can be doing, and the ways out of each one. It is always in exactly one state.', tip: 'Tip: open the People list in Play to watch the state change live.' }
  };

  const nodeButtons = [...document.querySelectorAll('[data-enemy-node]')];
  const nodeReadout = document.getElementById('enemyNodeReadout');
  if (nodeButtons.length && nodeReadout) {
    const renderNodeDoc = id => {
      const info = NODE_DOCS[id];
      if (!info) return;
      nodeButtons.forEach(btn => btn.classList.toggle('is-active', btn.dataset.enemyNode === id));
      nodeReadout.innerHTML = `<strong>${escapeHtml(info.title)}</strong><p>${escapeHtml(info.desc)}</p><p class="gd-tree-tip">${escapeHtml(info.tip)}</p>`;
    };
    nodeButtons.forEach(btn => btn.addEventListener('click', () => renderNodeDoc(btn.dataset.enemyNode)));
  }

  const CODE_PARTS = {
    enum: '<strong>id and name:</strong> The id is how exits point at a state. The name is what you read in the People list while you play.',
    sync: '<strong>do:</strong> The one thing the guard does in this state. “patrol” walks the stops, “chase” runs after the player, and “search” goes to where the player was last seen.',
    patrol: '<strong>exits:</strong> The ways out, read from the top. The first one that comes true is taken, so put the most urgent first.',
    chase: '<strong>value:</strong> Seconds or metres, depending on the exit. “lost, 2” means the guard has not seen the player for 2 seconds.',
    move: '<strong>fast:</strong> Uses the run speed. Leave it out and the guard walks.',
    signals: '<strong>says:</strong> Words shown over the guard’s head when the state begins. It is the fairest warning you can give.'
  };

  const codePartBtns = [...document.querySelectorAll('[data-code-part]')];
  const codeExplainEl = document.getElementById('enemyCodeExplain');
  if (codePartBtns.length && codeExplainEl) {
    codePartBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.codePart;
        if (!CODE_PARTS[key]) return;
        codePartBtns.forEach(b => b.classList.toggle('is-active', b === btn));
        codeExplainEl.innerHTML = CODE_PARTS[key];
      });
    });
  }
})();

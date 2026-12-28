/* 2D Game Engines: K–12 First Game Studio & Engine Finder
 * Uses SimKit (canvas2d, loop, theme) with zero external CDN dependencies.
 */
(() => {
  'use strict';

  const WORLD_W = 640;
  const WORLD_H = 380;
  const TILE = 32;
  const COLS = 20;
  const ROWS = 12;

  const THEMES = {
    pixel: {
      label: 'Classic Pixel',
      skyTop: '#16213e',
      skyBot: '#0f3460',
      tile: '#3b82f6',
      tileTop: '#93c5fd',
      tileEdge: '#1e3a8a',
      player: '#10b981',
      playerHi: '#a7f3d0',
      playerEye: '#052e16',
      coin: '#fbbf24',
      coinHi: '#fef3c7',
      hazard: '#f43f5e',
      enemy: '#c084fc',
      goal: '#22c55e',
      grid: 'rgba(148,163,184,0.12)',
      star: 'rgba(255,255,255,0.45)',
      accent: '#38bdf8',
      playerShape: 'bot'
    },
    space: {
      label: 'Space Lab',
      skyTop: '#090d1f',
      skyBot: '#1b143b',
      tile: '#6366f1',
      tileTop: '#c4b5fd',
      tileEdge: '#312e81',
      player: '#38bdf8',
      playerHi: '#e0f2fe',
      playerEye: '#0c4a6e',
      coin: '#fde047',
      coinHi: '#fef9c3',
      hazard: '#fb7185',
      enemy: '#f97316',
      goal: '#4ade80',
      grid: 'rgba(165,180,252,0.13)',
      star: 'rgba(224,242,254,0.72)',
      accent: '#a78bfa',
      playerShape: 'astro'
    },
    forest: {
      label: 'Forest Quest',
      skyTop: '#10332d',
      skyBot: '#1e5645',
      tile: '#78350f',
      tileTop: '#4ade80',
      tileEdge: '#451a03',
      player: '#fb923c',
      playerHi: '#ffedd5',
      playerEye: '#431407',
      coin: '#facc15',
      coinHi: '#fef9c3',
      hazard: '#ef4444',
      enemy: '#e879f9',
      goal: '#34d399',
      grid: 'rgba(209,250,229,0.12)',
      star: 'rgba(254,240,138,0.42)',
      accent: '#86efac',
      playerShape: 'fox'
    },
    ocean: {
      label: 'Ocean Dive',
      skyTop: '#082f49',
      skyBot: '#0369a1',
      tile: '#0f766e',
      tileTop: '#5eead4',
      tileEdge: '#134e4a',
      player: '#fde047',
      playerHi: '#fefce8',
      playerEye: '#422006',
      coin: '#fb7185',
      coinHi: '#ffe4e6',
      hazard: '#f97316',
      enemy: '#a78bfa',
      goal: '#6ee7b7',
      grid: 'rgba(186,230,253,0.14)',
      star: 'rgba(224,242,254,0.52)',
      accent: '#7dd3fc',
      playerShape: 'sub'
    }
  };

  // Default 20x12 tilemaps ('.'=empty, '#'=solid, 'C'=coin, 'X'=hazard, 'G'=goal, 'P'=spawn)
  const DEFAULT_PLATFORMER_MAP = [
    '....................',
    '....................',
    '...............C.G..',
    '.............#####..',
    '........C...........',
    '......#####...C.....',
    '..P..........####...',
    '######..C...........',
    '.......####..X......',
    '....C.......####..C.',
    '####################',
    '####################'
  ];

  const DEFAULT_MAZE_MAP = [
    '####################',
    '#P..C...#.....C...G#',
    '#.##.##.#.###.###.##',
    '#....#....#...#....#',
    '####.#.####.#.#.##.#',
    '#C...#......#...#..#',
    '#.####.####.#####..#',
    '#.#..C.#..#.....#C.#',
    '#.#.##.#..###.#.#..#',
    '#...#..X......#....#',
    '#.C.#..#..C...#..C.#',
    '####################'
  ];

  const PRESETS = {
    k2: {
      label: 'K–2 Easy',
      gravity: 520,
      jumpForce: 400,
      moveSpeed: 165,
      spawnRate: 1.5,
      fireCooldown: 0.18,
      useGravity: true,
      solidWorld: true,
      coyote: true,
      juice: true,
      hitboxes: false,
      codeLang: 'blocks'
    },
    g35: {
      label: '3–5 Arcade',
      gravity: 780,
      jumpForce: 430,
      moveSpeed: 215,
      spawnRate: 1.05,
      fireCooldown: 0.22,
      useGravity: true,
      solidWorld: true,
      coyote: true,
      juice: true,
      hitboxes: false,
      codeLang: 'kaplay'
    },
    g68: {
      label: '6–8 Challenge',
      gravity: 980,
      jumpForce: 455,
      moveSpeed: 245,
      spawnRate: 0.72,
      fireCooldown: 0.26,
      useGravity: true,
      solidWorld: true,
      coyote: true,
      juice: true,
      hitboxes: false,
      codeLang: 'phaser'
    },
    g912: {
      label: '9–12 Dev Debug',
      gravity: 920,
      jumpForce: 445,
      moveSpeed: 230,
      spawnRate: 0.9,
      fireCooldown: 0.22,
      useGravity: true,
      solidWorld: true,
      coyote: true,
      juice: true,
      hitboxes: true,
      codeLang: 'godot'
    }
  };

  const ENGINES = [
    {
      name: 'ScratchJr',
      grades: ['k2'],
      level: ['nocode'],
      devices: ['tablet', 'browser'],
      genres: ['story', 'platformer', 'catch'],
      cost: 'Free',
      setup: 'Instant app',
      lang: 'Icon blocks',
      summary: 'Word-free picture blocks designed for early readers to animate characters, tap triggers, and tell interactive stories.',
      watch: 'Built for simple scenes — move to Scratch when students want scores, lives, or keyboard physics.',
      link: 'https://www.scratchjr.org/',
      linkLabel: 'ScratchJr.org'
    },
    {
      name: 'Scratch',
      grades: ['k2', 'g35', 'g68'],
      level: ['nocode', 'blocks'],
      devices: ['browser', 'tablet'],
      genres: ['catch', 'maze', 'platformer', 'shooter', 'story', 'puzzle'],
      cost: 'Free',
      setup: 'Instant in browser',
      lang: 'Visual blocks',
      summary: 'Snap-together loops, events, variables, and sprites let kids make their first playable game in one class period and remix safely.',
      watch: 'No built-in tilemap or gravity engine — students build physics with simple variable blocks.',
      link: 'https://scratch.mit.edu/',
      linkLabel: 'Scratch.mit.edu'
    },
    {
      name: 'MakeCode Arcade',
      grades: ['g35', 'g68'],
      level: ['blocks', 'firstcode'],
      devices: ['browser', 'tablet'],
      genres: ['platformer', 'maze', 'catch', 'shooter'],
      cost: 'Free',
      setup: 'Instant in browser',
      lang: 'Blocks ↔ JS / Python',
      summary: 'Purpose-built retro 2D game maker with a sprite editor, tilemaps, physics, and one-click toggle between blocks and JavaScript or Python.',
      watch: 'Uses a fixed 160×120 retro screen — great for pixel art, less suited for high-res UI.',
      link: 'https://arcade.makecode.com/',
      linkLabel: 'MakeCode Arcade'
    },
    {
      name: 'GDevelop',
      grades: ['g35', 'g68', 'g912'],
      level: ['nocode', 'blocks', 'firstcode'],
      devices: ['browser', 'desktop'],
      genres: ['platformer', 'maze', 'shooter', 'puzzle', 'story'],
      cost: 'Free core (open source)',
      setup: 'Browser or install',
      lang: 'Event sheets + optional JS',
      summary: 'No-code condition/action rules with pro features: platformer behaviors, tilemaps, cameras, particles, and web/mobile export.',
      watch: 'Free web account limits cloud exports; local desktop version is fully unrestricted.',
      link: 'https://gdevelop.io/',
      linkLabel: 'GDevelop.io'
    },
    {
      name: 'Construct 3',
      grades: ['g35', 'g68', 'g912'],
      level: ['nocode', 'blocks'],
      devices: ['browser', 'tablet'],
      genres: ['platformer', 'shooter', 'puzzle', 'maze', 'catch'],
      cost: 'Free tier / paid license',
      setup: 'Instant in browser',
      lang: 'Event sheets + optional JS',
      summary: 'Polished Chromebook-friendly 2D editor with rock-solid drag-and-drop behaviors, tilemaps, and fast playtesting.',
      watch: 'Free tier caps total events (50), so bigger multi-level games need a school or paid plan.',
      link: 'https://www.construct.net/',
      linkLabel: 'Construct.net'
    },
    {
      name: 'Kaplay',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['browser', 'desktop'],
      genres: ['platformer', 'catch', 'maze', 'shooter'],
      cost: 'Free (open source)',
      setup: '1 script tag',
      lang: 'JavaScript / TypeScript',
      summary: 'Short, friendly component syntax (`add([sprite(), area(), body()])`) makes Kaplay ideal for a first text-coded game or game jam.',
      watch: 'Smaller plugin ecosystem than Phaser or Godot for very large RPGs or complex UI.',
      link: 'https://kaplayjs.com/docs/guides/creating_your_first_game/',
      linkLabel: 'Kaplay Docs'
    },
    {
      name: 'Rosetta 2D',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['browser', 'desktop'],
      genres: ['platformer', 'maze', 'catch'],
      cost: 'Free (ClassroomOS)',
      setup: '1 ES module',
      lang: 'JavaScript',
      summary: 'Our class’s tiny readable 2D engine using the exact vocabulary (Scene, Node, fixedUpdate, Body, TileMap) of Godot, Unity, and Phaser.',
      watch: 'Needs a local server (like Live Server) for ES modules — best after trying basic JS.',
      link: 'rosetta-2d.html',
      linkLabel: 'Open Rosetta 2D'
    },
    {
      name: 'Plain HTML5 Canvas',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['browser', 'desktop'],
      genres: ['catch', 'maze', 'shooter', 'puzzle'],
      cost: 'Free (built into browser)',
      setup: '0 installs',
      lang: 'JavaScript',
      summary: 'Zero libraries: write the exact game loop, keyboard handler, AABB collision math, and draw calls yourself to understand how engines work.',
      watch: 'You build every system by hand — switch to an engine when projects grow beyond 1–2 screens.',
      link: 'from-scratch-browser-game.html',
      linkLabel: 'From Scratch Lesson'
    },
    {
      name: 'Pygame / Pygame Zero',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['desktop'],
      genres: ['catch', 'maze', 'shooter', 'platformer'],
      cost: 'Free (open source)',
      setup: 'Python + pip install',
      lang: 'Python',
      summary: 'A favorite for CS classes already learning Python. Pygame Zero removes boilerplate; full Pygame exposes the explicit event and render loop.',
      watch: 'Harder to share on Chromebooks or phones than browser engines.',
      link: 'pygame-game-loop.html',
      linkLabel: 'Pygame Loop Lesson'
    },
    {
      name: 'Phaser 3',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['browser', 'desktop'],
      genres: ['platformer', 'maze', 'shooter', 'puzzle'],
      cost: 'Free (open source)',
      setup: '1 script tag or Vite',
      lang: 'JavaScript / TypeScript',
      summary: 'Industry-proven 2D web framework with structured Scenes, Arcade & Matter physics, Tiled tilemaps, tweens, cameras, and huge docs.',
      watch: 'More setup boilerplate (`preload`, `create`, `update`) than Kaplay for tiny prototypes.',
      link: 'https://docs.phaser.io/phaser/getting-started/making-your-first-phaser-game',
      linkLabel: 'Phaser 3 Docs'
    },
    {
      name: 'Godot 4',
      grades: ['g68', 'g912'],
      level: ['firstcode', 'fluent'],
      devices: ['desktop'],
      genres: ['platformer', 'maze', 'shooter', 'puzzle', 'story'],
      cost: 'Free (MIT open source)',
      setup: 'Small download (~60 MB)',
      lang: 'GDScript (Python-like) / C#',
      summary: 'Dedicated 2D renderer, node/scene tree, built-in TileMapLayer, animation editor, and one-click export to web, Windows, macOS, and mobile.',
      watch: 'Needs a laptop/desktop (web editor has limits on some managed Chromebooks).',
      link: 'https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html',
      linkLabel: 'Godot Docs: First 2D Game'
    },
    {
      name: 'GameMaker',
      grades: ['g68', 'g912'],
      level: ['blocks', 'firstcode', 'fluent'],
      devices: ['desktop'],
      genres: ['platformer', 'maze', 'shooter', 'puzzle'],
      cost: 'Free non-commercial',
      setup: 'Desktop install',
      lang: 'GML Visual or GML code',
      summary: 'Famous indie 2D powerhouse (Undertale, Celeste prototypes). Built-in sprite editor, room editor, and smooth block-to-code transition.',
      watch: 'Commercial console/store publishing requires a license; great free learning tier.',
      link: 'https://gamemaker.io/',
      linkLabel: 'GameMaker.io'
    },
    {
      name: 'Unity 2D',
      grades: ['g912'],
      level: ['fluent'],
      devices: ['desktop'],
      genres: ['platformer', 'shooter', 'puzzle', 'story'],
      cost: 'Free Personal plan',
      setup: 'Large install (GBs)',
      lang: 'C#',
      summary: 'Widely used pro studio engine for 2D & 3D with C# scripting, Tile Palettes, Animator graphs, and broad portfolio/career transfer.',
      watch: 'Heavy disk/RAM needs and steeper setup make it overkill for a first 1-week 2D project.',
      link: 'https://unity.com/',
      linkLabel: 'Unity.com'
    },
    {
      name: 'Twine',
      grades: ['g35', 'g68', 'g912'],
      level: ['nocode', 'firstcode'],
      devices: ['browser', 'desktop'],
      genres: ['story', 'puzzle'],
      cost: 'Free (open source)',
      setup: 'Instant in browser',
      lang: 'Passage links + HTML/CSS/JS',
      summary: 'Node-based branching story tool for Choose-Your-Own-Adventure, mysteries, and interactive fiction — exports one portable HTML file.',
      watch: 'Not made for twitch action or physics; pair with art/audio for rich narrative games.',
      link: 'https://twinery.org/',
      linkLabel: 'Twinery.org'
    }
  ];

  // Lightweight procedural Web Audio SFX
  class TinyAudio {
    constructor() {
      this.ctx = null;
      this.enabled = false;
    }
    unlock() {
      if (!this.enabled) return;
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    tone(freq, endFreq, dur, type = 'square', vol = 0.08) {
      if (!this.enabled || !this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch { /* audio blocked */ }
    }
    jump() { this.tone(240, 520, 0.11, 'triangle', 0.09); }
    coin() { this.tone(660, 990, 0.12, 'sine', 0.08); }
    shoot() { this.tone(720, 180, 0.09, 'sawtooth', 0.05); }
    hit() { this.tone(180, 65, 0.18, 'sawtooth', 0.1); }
    win() {
      if (!this.enabled || !this.ctx) return;
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => this.tone(f, f * 1.02, 0.14, 'triangle', 0.08), i * 85);
      });
    }
  }

  function cloneGrid(rows) {
    return rows.map((r) => r.split(''));
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function escHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  // -------------------------------------------------------------------------
  // Studio Controller
  // -------------------------------------------------------------------------
  function initStudio() {
    const canvas = document.getElementById('ge-canvas');
    if (!canvas || !window.SimKit) return;

    const frameWrap = canvas.parentElement;
    const sizer = window.SimKit.canvas2d(canvas, { box: frameWrap });
    const ctx = sizer.ctx;
    const audio = new TinyAudio();

    const state = {
      genre: 'platformer',
      theme: 'pixel',
      preset: 'g35',
      running: true,
      codeLang: 'kaplay',
      inspTab: 'rules',
      brush: '#',
      painting: false,
      frame: 0,
      time: 0,
      status: 'playing', // playing | won | lost
      score: 0,
      lives: 3,
      streak: 0,
      hitstop: 0,
      shake: 0,
      lastEvent: 'Ready! Use ← → / A D and Space (or touch buttons).',
      lastPhase: 0,
      phaseFlash: 0,
      // Tunable physics/rules
      gravity: 780,
      jumpForce: 430,
      moveSpeed: 215,
      spawnRate: 1.05,
      fireCooldown: 0.22,
      useGravity: true,
      solidWorld: true,
      coyote: true,
      juice: true,
      hitboxes: false,
      // Editable maps
      maps: {
        platformer: cloneGrid(DEFAULT_PLATFORMER_MAP),
        maze: cloneGrid(DEFAULT_MAZE_MAP)
      },
      // Custom imported or pixel-painted sprites (32x32 PNG data URLs)
      sprites: {},
      spriteImgs: {},
      activeSlot: 'player',
      // Phase 1–4 toggles & multi-scene state
      sceneIdx: 0,
      level2Maps: {
        platformer: cloneGrid([
          '....................',
          '..................G.',
          '...............####.',
          '..........C.........',
          '........#####.......',
          '...C................',
          '.#####........C.....',
          '.............###..X.',
          '..P...X..C..####.###',
          '####.###.###........',
          '####################',
          '####################'
        ]),
        maze: cloneGrid([
          '####################',
          '#P...#....C...#...G#',
          '#.##.#.######.#.##.#',
          '#..#.#......#.#..#.#',
          '##.#.######.#.##.#.#',
          '#..#...C..#...#..#.#',
          '#.######.##.###.##.#',
          '#.#....#..X..#..C..#',
          '#.#.##.#####.#.###.#',
          '#...#C...#...#.....#',
          '#.######...#######.#',
          '####################'
        ])
      },
      undoStack: [],
      redoStack: [],
      movingPlat: false,
      platform: null,
      reducedMotion: false,
      highContrast: false,
      // Runtime entities
      player: null,
      coins: [],
      hazards: [],
      enemies: [],
      bullets: [],
      particles: [],
      goal: null,
      spawnTimer: 0,
      stars: Array.from({ length: 42 }, (_, i) => ({
        x: (i * 157 + 23) % WORLD_W,
        y: (i * 97 + 19) % WORLD_H,
        r: (i % 3 === 0 ? 1.8 : 1.1),
        sp: 8 + (i % 5) * 6
      }))
    };

    const keys = { left: false, right: false, up: false, down: false, action: false, actionJust: false };

    // UI references
    const elHudScore = document.getElementById('ge-hud-score');
    const elHudLives = document.getElementById('ge-hud-lives');
    const elHudState = document.getElementById('ge-hud-state');
    const elHudHint = document.getElementById('ge-hud-hint');
    const elTelemetry = document.getElementById('ge-telemetry');
    const elEvent = document.getElementById('ge-event');
    const elPlayBtn = document.getElementById('ge-btn-play');
    const elSoundBtn = document.getElementById('ge-btn-sound');
    const elCodeOut = document.getElementById('ge-mini-code');
    const elBuildMapNote = document.getElementById('ge-build-note');
    const elBrushGrid = document.getElementById('ge-brush-grid');
    const elPhaseEls = [0, 1, 2, 3].map((i) => document.getElementById('ge-phase-' + i));

    const ctrlGravity = document.getElementById('ge-gravity');
    const ctrlJump = document.getElementById('ge-jump');
    const ctrlSpeed = document.getElementById('ge-speed');
    const ctrlSpawn = document.getElementById('ge-spawn');
    const ctrlUseGrav = document.getElementById('ge-use-gravity');
    const ctrlSolid = document.getElementById('ge-solid-world');
    const ctrlCoyote = document.getElementById('ge-coyote');
    const ctrlJuice = document.getElementById('ge-juice');
    const ctrlHitboxes = document.getElementById('ge-hitboxes');
    const ctrlTheme = document.getElementById('ge-theme');

    const outGravity = document.getElementById('ge-gravity-out');
    const outJump = document.getElementById('ge-jump-out');
    const outSpeed = document.getElementById('ge-speed-out');
    const outSpawn = document.getElementById('ge-spawn-out');

    const wrapGravity = document.getElementById('ge-wrap-gravity');
    const wrapJump = document.getElementById('ge-wrap-jump');
    const wrapSpawn = document.getElementById('ge-wrap-spawn');
    const wrapCoyote = document.getElementById('ge-wrap-coyote');
    const wrapUseGrav = document.getElementById('ge-wrap-use-gravity');

    function activeMap() {
      const pool = state.sceneIdx === 1 ? state.level2Maps : state.maps;
      return pool[state.genre] || state.maps.platformer;
    }

    function pushUndo() {
      const snap = JSON.stringify(activeMap().map((r) => r.join('')));
      if (state.undoStack[state.undoStack.length - 1] === snap) return;
      state.undoStack.push(snap);
      if (state.undoStack.length > 35) state.undoStack.shift();
      state.redoStack.length = 0;
      syncUndoButtons();
      saveAutosave();
    }

    function syncUndoButtons() {
      const u = document.getElementById('ge-btn-undo');
      const r = document.getElementById('ge-btn-redo');
      if (u) u.disabled = state.undoStack.length === 0;
      if (r) r.disabled = state.redoStack.length === 0;
    }

    function saveAutosave() {
      try {
        localStorage.setItem('classroomos:2d-studio-autosave:v1', JSON.stringify({
          genre: state.genre,
          theme: state.theme,
          sceneIdx: state.sceneIdx,
          level1: state.maps.platformer.map((r) => r.join('')),
          level2: state.level2Maps.platformer.map((r) => r.join('')),
          maze1: state.maps.maze.map((r) => r.join('')),
          maze2: state.level2Maps.maze.map((r) => r.join(''))
        }));
      } catch { /* storage blocked */ }
    }

    function spawnParticles(x, y, color, count = 10, speed = 150) {
      if (!state.juice) return;
      const n = state.reducedMotion ? Math.max(2, Math.round(count * 0.4)) : count;
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
        const mag = speed * (0.35 + Math.random() * 0.85);
        state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag - 25,
          life: 0.35 + Math.random() * 0.28,
          maxLife: 0.63,
          r: 2.5 + Math.random() * 2.5,
          color
        });
      }
    }

    function addShake(amount) {
      if (!state.juice) return;
      const mult = state.reducedMotion ? 0.2 : 1;
      state.shake = Math.max(state.shake, amount * mult);
    }

    function resetEntities() {
      state.frame = 0;
      state.time = 0;
      state.status = 'playing';
      state.score = 0;
      state.lives = 3;
      state.streak = 0;
      state.hitstop = 0;
      state.shake = 0;
      state.particles = [];
      state.bullets = [];
      state.coins = [];
      state.hazards = [];
      state.enemies = [];
      state.goal = null;
      state.spawnTimer = 0.25;

      if (state.genre === 'platformer') {
        const map = activeMap();
        state.platform = { x: 256, y: 176, w: 72, h: 12, startX: 256, dx: 96, t: 0 };
        let px = 64;
        let py = 192;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const ch = map[r][c];
            if (ch === 'P') { px = c * TILE + 4; py = r * TILE + 4; }
            else if (ch === 'C') state.coins.push({ x: c * TILE + 8, y: r * TILE + 8, w: 16, h: 16, got: false });
            else if (ch === 'X') state.hazards.push({ x: c * TILE + 3, y: r * TILE + 12, w: 26, h: 20 });
            else if (ch === 'G') state.goal = { x: c * TILE + 4, y: r * TILE - 4, w: 24, h: 36 };
          }
        }
        state.player = {
          x: px, y: py, w: 24, h: 26, vx: 0, vy: 0,
          grounded: false, coyoteTimer: 0, jumpBuf: 0, face: 1, invuln: 0, fireTimer: 0
        };
        state.enemies.push({ x: 240, y: 298, w: 26, h: 22, vx: 58, minX: 64, maxX: 380 });
        state.lastEvent = 'Platformer ready. Reach the flag and collect coins!';
      } else if (state.genre === 'maze') {
        const map = activeMap();
        let px = 36;
        let py = 36;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const ch = map[r][c];
            if (ch === 'P') { px = c * TILE + 5; py = r * TILE + 5; }
            else if (ch === 'C') state.coins.push({ x: c * TILE + 8, y: r * TILE + 8, w: 16, h: 16, got: false });
            else if (ch === 'X') state.enemies.push({ x: c * TILE + 4, y: r * TILE + 4, w: 24, h: 24, vx: 72, vy: 0, patrol: true });
            else if (ch === 'G') state.goal = { x: c * TILE + 2, y: r * TILE + 2, w: 28, h: 28 };
          }
        }
        state.player = { x: px, y: py, w: 22, h: 22, vx: 0, vy: 0, grounded: false, face: 1, invuln: 0, fireTimer: 0 };
        state.lastEvent = 'Top-Down Maze ready. Collect all gems, then reach the door!';
      } else if (state.genre === 'catch') {
        state.player = { x: WORLD_W / 2 - 28, y: WORLD_H - 54, w: 56, h: 24, vx: 0, vy: 0, grounded: true, face: 1, invuln: 0, fireTimer: 0 };
        state.lastEvent = 'Catch & Dodge ready. Catch 10 stars, dodge hazards!';
      } else if (state.genre === 'shooter') {
        state.player = { x: WORLD_W / 2 - 16, y: WORLD_H - 54, w: 32, h: 24, vx: 0, vy: 0, grounded: true, face: 1, invuln: 0, fireTimer: 0 };
        spawnShooterWave();
        state.lastEvent = 'Space Shooter ready. Move with arrows, press Space to fire!';
      }
      updateHud();
      render();
    }

    function spawnShooterWave() {
      state.enemies = [];
      const cols = 7;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          state.enemies.push({
            x: 84 + c * 70,
            y: 42 + r * 44,
            w: 30,
            h: 22,
            vx: 48 + (1.5 - state.spawnRate) * 26,
            alive: true
          });
        }
      }
    }

    function syncControlVisibility() {
      const g = state.genre;
      wrapGravity.hidden = g !== 'platformer';
      wrapJump.hidden = g !== 'platformer';
      wrapCoyote.hidden = g !== 'platformer';
      wrapUseGrav.hidden = g !== 'platformer';
      wrapSpawn.hidden = g !== 'catch' && g !== 'shooter';

      const isTile = g === 'platformer' || g === 'maze';
      elBrushGrid.hidden = !isTile;
      elBuildMapNote.textContent = isTile
        ? 'Click or drag directly on the canvas to paint tiles, coins, hazards, or the goal. Switch back to Play anytime!'
        : 'In Catch & Shooter, levels are spawned by rules! Tune Spawn Rate in Rules or inspect the generated code in Code.';
      if (elHudHint) {
        if (g === 'platformer') elHudHint.textContent = '← → / A D move · Space jump';
        else if (g === 'maze') elHudHint.textContent = '← → ↑ ↓ or WASD move';
        else if (g === 'catch') elHudHint.textContent = '← → / A D or drag to catch';
        else elHudHint.textContent = '← → move · Space fire';
      }
    }

    function syncCodeMirror() {
      if (!elCodeOut) return;
      elCodeOut.textContent = buildCodeSnippet(state.codeLang);
    }

    function buildCodeSnippet(lang) {
      const g = state.genre;
      const spd = Math.round(state.moveSpeed);
      const grav = state.useGravity ? Math.round(state.gravity) : 0;
      const jmp = Math.round(state.jumpForce);
      const solid = state.solidWorld;
      const coyote = state.coyote;
      const juice = state.juice;
      const sr = state.spawnRate.toFixed(2);

      if (lang === 'blocks') {
        if (g === 'platformer') {
          return [
            '// Scratch / MakeCode Visual Blocks',
            'WHEN green flag clicked',
            `  set speed to (${spd})`,
            `  set gravity to (${grav})`,
            '  FOREVER:',
            '    IF <key right pressed?> THEN change x by speed',
            '    IF <key left pressed?> THEN change x by -speed',
            `    change vy by (${grav ? '-' + grav : '0'} * dt)`,
            solid ? '    IF <touching floor?> THEN stop falling' : '    // Solid floor OFF -> falls right through!',
            `    IF <key space pressed?> AND <on ground${coyote ? ' or coyote' : ''}?>`,
            `      set vy to (${jmp})`,
            juice ? '    IF <touching coin?> THEN play chime + pop!' : '    IF <touching coin?> THEN change score by 1'
          ].join('\n');
        }
        if (g === 'maze') {
          return [
            '// Scratch / MakeCode Visual Blocks',
            'WHEN green flag clicked',
            `  set speed to (${spd})`,
            '  FOREVER:',
            '    read arrow keys -> change x / y',
            solid ? '    IF <touching wall?> THEN move back!' : '    // Solid walls OFF -> walk through walls!',
            '    IF <touching gem?> THEN hide gem, score + 1',
            '    IF <touching door?> AND <all gems?> THEN SAY "You win!"'
          ].join('\n');
        }
        if (g === 'catch') {
          return [
            '// Scratch / MakeCode Visual Blocks',
            'WHEN green flag clicked -> set score to 0, lives to 3',
            `EVERY (${sr}) seconds: spawn Star or Hazard at random x`,
            'FOREVER:',
            `  move basket left/right at speed (${spd})`,
            '  IF <touching Star?> THEN score + 1' + (juice ? ' + sparkle!' : ''),
            '  IF <touching Hazard?> THEN lives - 1' + (juice ? ' + shake!' : ''),
            '  IF <score = 10> THEN SAY "You win!"'
          ].join('\n');
        }
        return [
          '// Scratch / MakeCode Visual Blocks',
          'WHEN green flag clicked -> spawn alien wave',
          'FOREVER:',
          `  move ship left/right at speed (${spd})`,
          '  IF <key space pressed?> THEN create laser clone',
          '  IF <laser touching alien?> THEN score + 1' + (juice ? ' + boom!' : '')
        ].join('\n');
      }

      if (lang === 'kaplay') {
        if (g === 'platformer') {
          return [
            `// Kaplay (JavaScript) — live settings`,
            `kaplay({ width: 640, height: 380 });`,
            `setGravity(${grav});`,
            `const player = add([`,
            `  rect(24, 26), pos(64, 192),`,
            `  area(), ${solid ? 'body(),' : '// body() off: no solid floor!'}`,
            `  "player"`,
            `]);`,
            `onKeyDown("left",  () => player.move(-${spd}, 0));`,
            `onKeyDown("right", () => player.move( ${spd}, 0));`,
            `onKeyPress("space", () => player.isGrounded() && player.jump(${jmp}));`,
            `player.onCollide("coin", (c) => {`,
            `  destroy(c); score++;`,
            juice ? `  shake(3); addKaboom(c.pos);` : `  // Juice OFF`,
            `});`
          ].join('\n');
        }
        if (g === 'maze') {
          return [
            `// Kaplay — Top-Down Maze`,
            `kaplay({ width: 640, height: 380 });`,
            `const player = add([`,
            `  rect(22, 22), pos(36, 36),`,
            `  area(), ${solid ? 'body(),' : '// solid OFF'} "player"`,
            `]);`,
            `onKeyDown("left",  () => player.move(-${spd}, 0));`,
            `onKeyDown("right", () => player.move( ${spd}, 0));`,
            `onKeyDown("up",    () => player.move(0, -${spd}));`,
            `onKeyDown("down",  () => player.move(0,  ${spd}));`,
            `player.onCollide("gem", (g) => { destroy(g); score++; });`
          ].join('\n');
        }
        if (g === 'catch') {
          return [
            `// Kaplay — Catch & Dodge`,
            `loop(${sr}, () => {`,
            `  const good = Math.random() > 0.35;`,
            `  add([circle(10), pos(rand(30, 610), 0),`,
            `       move(DOWN, 190), area(), good ? "star" : "bomb"]);`,
            `});`,
            `onKeyDown("left",  () => basket.move(-${spd}, 0));`,
            `onKeyDown("right", () => basket.move( ${spd}, 0));`,
            `basket.onCollide("star", (s) => { destroy(s); score++; });`
          ].join('\n');
        }
        return [
          `// Kaplay — Space Shooter`,
          `onKeyDown("left",  () => ship.move(-${spd}, 0));`,
          `onKeyDown("right", () => ship.move( ${spd}, 0));`,
          `onKeyPress("space", () => add([`,
          `  rect(4, 12), pos(ship.pos), move(UP, 420), area(), "laser"`,
          `]));`,
          `onCollide("laser", "alien", (l, a) => {`,
          `  destroy(l); destroy(a); score++;${juice ? ' shake(4);' : ''}`,
          `});`
        ].join('\n');
      }

      if (lang === 'phaser') {
        if (g === 'platformer') {
          return [
            `// Phaser 3 Scene — live settings`,
            `class GameScene extends Phaser.Scene {`,
            `  create() {`,
            `    this.player = this.physics.add.sprite(64, 192, "hero");`,
            `    this.player.body.setGravityY(${grav});`,
            solid ? `    this.physics.add.collider(this.player, this.walls);` : `    // collider disabled!`,
            `    this.cursors = this.input.keyboard.createCursorKeys();`,
            `  }`,
            `  update() {`,
            `    const v = this.cursors.left.isDown ? -${spd} :`,
            `              this.cursors.right.isDown ? ${spd} : 0;`,
            `    this.player.setVelocityX(v);`,
            `    if (this.cursors.space.isDown && this.player.body.blocked.down)`,
            `      this.player.setVelocityY(-${jmp});`,
            `  }`,
            `}`
          ].join('\n');
        }
        return [
          `// Phaser 3 — ${g.toUpperCase()}`,
          `update() {`,
          `  const body = this.player.body;`,
          `  body.setVelocity(0);`,
          `  if (this.cursors.left.isDown)  body.setVelocityX(-${spd});`,
          `  if (this.cursors.right.isDown) body.setVelocityX( ${spd});`,
          g === 'maze'
            ? `  if (this.cursors.up.isDown)    body.setVelocityY(-${spd});\n  if (this.cursors.down.isDown)  body.setVelocityY( ${spd});`
            : `  if (Phaser.Input.Keyboard.JustDown(this.space)) this.fireOrAct();`,
          solid ? `  this.physics.collide(this.player, this.worldLayer);` : `  // Solid collision OFF`,
          `}`
        ].join('\n');
      }

      if (lang === 'rosetta') {
        return [
          `// Rosetta 2D — classroom engine`,
          `class Player extends Body {`,
          `  fixedUpdate(dt) {`,
          `    const move = this.game.input.vector('left','right','up','down');`,
          `    this.vx = move.x * ${spd};`,
          g === 'platformer'
            ? `    this.vy += ${grav} * dt;\n    if (this.game.input.down('jump') && this.onFloor)\n      this.vy = -${jmp};`
            : g === 'maze'
              ? `    this.vy = move.y * ${spd};`
              : `    if (this.game.input.pressed('action')) this.act();`,
          solid ? `    // solid collisions resolved by Body` : `    // solid collisions turned OFF`,
          `  }`,
          `}`
        ].join('\n');
      }

      if (lang === 'godot') {
        return [
          `# Godot 4 (GDScript) — live settings`,
          `extends CharacterBody2D`,
          `const SPEED = ${spd}.0`,
          `const JUMP_VELOCITY = -${jmp}.0`,
          `const GRAVITY = ${grav}.0`,
          ``,
          `func _physics_process(delta):`,
          g === 'platformer'
            ? `  if not is_on_floor(): velocity.y += GRAVITY * delta\n  if Input.is_action_just_pressed("ui_accept") and is_on_floor():\n    velocity.y = JUMP_VELOCITY`
            : g === 'maze'
              ? `  velocity.y = Input.get_axis("ui_up", "ui_down") * SPEED`
              : `  # Action timer / spawner rate: ${sr}s`,
          `  velocity.x = Input.get_axis("ui_left", "ui_right") * SPEED`,
          solid ? `  move_and_slide()` : `  position += velocity * delta  # No collision!`
        ].join('\n');
      }

      // pygame
      return [
        `# Python / Pygame — live settings`,
        `SPEED, GRAVITY, JUMP = ${spd}, ${grav}, -${jmp}`,
        `while running:`,
        `  dt = clock.tick(60) / 1000`,
        `  keys = pygame.key.get_pressed()`,
        `  vx = (keys[pygame.K_RIGHT] - keys[pygame.K_LEFT]) * SPEED`,
        g === 'platformer'
          ? `  vy += GRAVITY * dt\n  if keys[pygame.K_SPACE] and grounded: vy = JUMP`
          : g === 'maze'
            ? `  vy = (keys[pygame.K_DOWN] - keys[pygame.K_UP]) * SPEED`
            : `  # spawn every ${sr}s`,
        `  player.x += vx * dt`,
        solid ? `  resolve_collisions(player, solids)` : `  # solid collisions disabled!`,
        `  screen.fill((15, 23, 42)); draw(); pygame.display.flip()`
      ].join('\n');
    }

    // Tilemap lookup helper
    function isSolidTile(map, c, r) {
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return state.solidWorld;
      return map[r][c] === '#';
    }

    function moveWithTileCollision(ent, map, dt) {
      // Horizontal
      ent.x += ent.vx * dt;
      if (state.solidWorld) {
        const left = Math.floor(ent.x / TILE);
        const right = Math.floor((ent.x + ent.w - 0.01) / TILE);
        const top = Math.floor(ent.y / TILE);
        const bot = Math.floor((ent.y + ent.h - 0.01) / TILE);
        for (let r = top; r <= bot; r++) {
          for (let c = left; c <= right; c++) {
            if (isSolidTile(map, c, r)) {
              if (ent.vx > 0) ent.x = c * TILE - ent.w;
              else if (ent.vx < 0) ent.x = (c + 1) * TILE;
              ent.vx = 0;
            }
          }
        }
      }
      // Vertical
      ent.y += ent.vy * dt;
      let hitFloor = false;
      if (state.solidWorld) {
        const left = Math.floor(ent.x / TILE);
        const right = Math.floor((ent.x + ent.w - 0.01) / TILE);
        const top = Math.floor(ent.y / TILE);
        const bot = Math.floor((ent.y + ent.h - 0.01) / TILE);
        for (let r = top; r <= bot; r++) {
          for (let c = left; c <= right; c++) {
            if (isSolidTile(map, c, r)) {
              if (ent.vy > 0) {
                ent.y = r * TILE - ent.h;
                hitFloor = true;
              } else if (ent.vy < 0) {
                ent.y = (r + 1) * TILE;
              }
              ent.vy = 0;
            }
          }
        }
      }
      return hitFloor;
    }

    function stepSimulation(dt, isManualStep) {
      if (state.hitstop > 0) {
        state.hitstop = Math.max(0, state.hitstop - dt);
        return;
      }

      state.frame++;
      state.time += dt;
      state.shake = Math.max(0, state.shake - dt * 22);

      // Update particles even on win/lose screen
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }

      // Background star drift
      state.stars.forEach((s) => {
        s.y = (s.y + s.sp * dt * (state.genre === 'shooter' ? 3.5 : 0.4)) % WORLD_H;
      });

      if (state.status !== 'playing') {
        updateHud();
        return;
      }

      const p = state.player;
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.fireTimer > 0) p.fireTimer = Math.max(0, p.fireTimer - dt);

      const moveX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const moveY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (moveX !== 0) p.face = moveX;

      if (state.genre === 'platformer') {
        p.vx = moveX * state.moveSpeed;
        if (state.useGravity) p.vy = Math.min(680, p.vy + state.gravity * dt);
        else p.vy = moveY * state.moveSpeed * 0.7;

        if (keys.actionJust || keys.up) {
          p.jumpBuf = state.coyote ? 0.14 : 0.02;
        } else if (p.jumpBuf > 0) {
          p.jumpBuf = Math.max(0, p.jumpBuf - dt);
        }

        if (p.grounded) p.coyoteTimer = state.coyote ? 0.12 : 0;
        else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

        if (state.useGravity && p.jumpBuf > 0 && (p.grounded || p.coyoteTimer > 0)) {
          p.vy = -state.jumpForce;
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpBuf = 0;
          audio.jump();
          spawnParticles(p.x + p.w / 2, p.y + p.h, THEMES[state.theme].playerHi, 7, 90);
          state.lastEvent = `Jump! Velocity set to vy = −${Math.round(state.jumpForce)} px/s.`;
        }

        const hitFloor = moveWithTileCollision(p, activeMap(), dt);
        p.grounded = hitFloor;

        // Phase 3: Moving Platform carries player cleanly
        if (state.movingPlat && state.platform) {
          const pl = state.platform;
          const oldX = pl.x;
          pl.t += dt * 1.1;
          pl.x = pl.startX + (0.5 - 0.5 * Math.cos(pl.t)) * pl.dx;
          const dmx = pl.x - oldX;
          if (p.vy >= 0 && p.x + p.w > pl.x && p.x < pl.x + pl.w && Math.abs((p.y + p.h) - pl.y) < 10) {
            p.y = pl.y - p.h;
            p.vy = 0;
            p.x += dmx;
            p.grounded = true;
          }
        }

        if (!state.solidWorld && p.y > WORLD_H + 10) {
          state.lastEvent = 'No solid floor! Player fell straight through the world — reset or turn Solid ON.';
        } else if (hitFloor && isManualStep) {
          state.lastEvent = `Solid collision resolved! Floor stopped player at y = ${Math.round(p.y)} px.`;
        } else if (!state.useGravity && isManualStep) {
          state.lastEvent = 'Gravity OFF: vertical speed stays 0 unless you press Up/Down.';
        } else if (isManualStep) {
          state.lastEvent = `Frame ${state.frame}: moved to (${Math.round(p.x)}, ${Math.round(p.y)}), vy=${Math.round(p.vy)}.`;
        }

        if (state.solidWorld) p.x = clamp(p.x, 0, WORLD_W - p.w);

        // Coins
        state.coins.forEach((c) => {
          if (!c.got && aabb(p, c)) {
            c.got = true;
            state.score += 1;
            audio.coin();
            spawnParticles(c.x + 8, c.y + 8, THEMES[state.theme].coin, 10, 140);
            state.lastEvent = `Collected coin! Score = ${state.score}.`;
          }
        });

        // Enemies patrol
        state.enemies.forEach((e) => {
          e.x += e.vx * dt;
          if (e.x < e.minX || e.x + e.w > e.maxX) e.vx *= -1;
          if (p.invuln <= 0 && aabb(p, e)) {
            if (p.vy > 40 && p.y + p.h - e.y < 14) {
              p.vy = -state.jumpForce * 0.7;
              state.score += 2;
              e.x = -999;
              audio.coin();
              addShake(5);
              spawnParticles(e.x, e.y, THEMES[state.theme].enemy, 14, 180);
              state.lastEvent = 'Stomped enemy! +2 score.';
            } else {
              damagePlayer('Hit by enemy! −1 life.');
            }
          }
        });

        // Spikes
        state.hazards.forEach((h) => {
          if (p.invuln <= 0 && aabb(p, h)) damagePlayer('Touched hazard! −1 life.');
        });

        // Goal
        if (state.goal && aabb(p, state.goal)) {
          state.status = 'won';
          audio.win();
          spawnParticles(state.goal.x + 12, state.goal.y + 12, THEMES[state.theme].goal, 22, 200);
          state.lastEvent = `Goal reached! Final score: ${state.score}. Press Reset to play again!`;
        }
      } else if (state.genre === 'maze') {
        p.vx = moveX * state.moveSpeed;
        p.vy = moveY * state.moveSpeed;
        moveWithTileCollision(p, state.maps.maze, dt);
        p.x = clamp(p.x, 0, WORLD_W - p.w);
        p.y = clamp(p.y, 0, WORLD_H - p.h);

        let leftCoins = 0;
        state.coins.forEach((c) => {
          if (!c.got && aabb(p, c)) {
            c.got = true;
            state.score++;
            audio.coin();
            spawnParticles(c.x + 8, c.y + 8, THEMES[state.theme].coin, 10, 120);
            state.lastEvent = `Gem collected! Score = ${state.score}.`;
          }
          if (!c.got) leftCoins++;
        });

        state.enemies.forEach((e) => {
          e.x += e.vx * dt;
          const col = Math.floor((e.vx > 0 ? e.x + e.w : e.x) / TILE);
          const row = Math.floor((e.y + e.h / 2) / TILE);
          if (isSolidTile(activeMap(), col, row)) e.vx *= -1;
          if (p.invuln <= 0 && aabb(p, e)) damagePlayer('Caught by patrol guard! −1 life.');
        });

        if (state.goal && aabb(p, state.goal)) {
          if (leftCoins === 0) {
            state.status = 'won';
            audio.win();
            spawnParticles(state.goal.x + 14, state.goal.y + 14, THEMES[state.theme].goal, 24, 200);
            state.lastEvent = `Escaped the maze! All gems collected!`;
          } else {
            state.lastEvent = `Door locked — collect ${leftCoins} more gem${leftCoins === 1 ? '' : 's'}!`;
          }
        }
        if (isManualStep) {
          state.lastEvent = `Frame ${state.frame}: maze player at (${Math.round(p.x)}, ${Math.round(p.y)}), gems left: ${leftCoins}.`;
        }
      } else if (state.genre === 'catch') {
        p.vx = moveX * state.moveSpeed * 1.3;
        p.x = clamp(p.x + p.vx * dt, 0, WORLD_W - p.w);
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = Math.max(0.28, state.spawnRate * (0.75 + Math.random() * 0.45));
          const isBad = Math.random() < 0.34;
          state.coins.push({
            x: 24 + Math.random() * (WORLD_W - 48),
            y: -18,
            w: 22,
            h: 22,
            vy: 145 + (1.6 - state.spawnRate) * 65 + Math.random() * 40,
            bad: isBad,
            got: false
          });
        }
        for (let i = state.coins.length - 1; i >= 0; i--) {
          const item = state.coins[i];
          item.y += item.vy * dt;
          if (aabb(p, item)) {
            if (item.bad) {
              state.streak = 0;
              damagePlayer('Caught a hazard! −1 life.');
            } else {
              state.score++;
              state.streak++;
              audio.coin();
              spawnParticles(item.x + 11, item.y + 11, THEMES[state.theme].coin, 10, 140);
              state.lastEvent = `Caught star! Score ${state.score}/10 (streak ${state.streak}).`;
              if (state.score >= 10) {
                state.status = 'won';
                audio.win();
                state.lastEvent = 'You caught 10 stars — YOU WIN!';
              }
            }
            state.coins.splice(i, 1);
          } else if (item.y > WORLD_H + 24) {
            state.coins.splice(i, 1);
          }
        }
        if (isManualStep) {
          state.lastEvent = `Frame ${state.frame}: ${state.coins.length} falling item(s), basket x=${Math.round(p.x)}.`;
        }
      } else if (state.genre === 'shooter') {
        p.vx = moveX * state.moveSpeed * 1.2;
        p.x = clamp(p.x + p.vx * dt, 10, WORLD_W - p.w - 10);
        if ((keys.action || keys.up) && p.fireTimer <= 0) {
          p.fireTimer = state.fireCooldown;
          state.bullets.push({ x: p.x + p.w / 2 - 3, y: p.y - 8, w: 6, h: 14, vy: -420 });
          audio.shoot();
          state.lastEvent = 'Laser spawned! Moves up every frame at −420 px/s.';
        }
        for (let i = state.bullets.length - 1; i >= 0; i--) {
          const b = state.bullets[i];
          b.y += b.vy * dt;
          if (b.y < -20) { state.bullets.splice(i, 1); continue; }
          for (const e of state.enemies) {
            if (e.alive && aabb(b, e)) {
              e.alive = false;
              state.bullets.splice(i, 1);
              state.score += 1;
              addShake(3);
              if (state.juice) state.hitstop = 0.025;
              audio.hit();
              spawnParticles(e.x + e.w / 2, e.y + e.h / 2, THEMES[state.theme].enemy, 12, 165);
              state.lastEvent = `Alien hit! Score = ${state.score}.`;
              break;
            }
          }
        }
        let hitEdge = false;
        let aliveCount = 0;
        state.enemies.forEach((e) => {
          if (!e.alive) return;
          aliveCount++;
          e.x += e.vx * dt;
          if (e.x < 18 || e.x + e.w > WORLD_W - 18) hitEdge = true;
        });
        if (hitEdge) {
          state.enemies.forEach((e) => {
            if (!e.alive) return;
            e.vx *= -1;
            e.y += 18;
            if (e.y + e.h >= p.y) {
              state.status = 'lost';
              audio.hit();
              state.lastEvent = 'Aliens reached your ship! Reset to try again.';
            }
          });
        }
        if (aliveCount === 0) {
          state.status = 'won';
          audio.win();
          state.lastEvent = `Wave cleared! Final score: ${state.score}!`;
        }
        if (isManualStep) {
          state.lastEvent = `Frame ${state.frame}: ${state.bullets.length} laser(s), ${aliveCount} alien(s) remaining.`;
        }
      }

      keys.actionJust = false;
      updateHud();
    }

    function damagePlayer(msg) {
      state.lives--;
      state.player.invuln = 1.1;
      addShake(7);
      audio.hit();
      spawnParticles(state.player.x + state.player.w / 2, state.player.y + state.player.h / 2, THEMES[state.theme].hazard, 14, 170);
      state.lastEvent = msg;
      if (state.lives <= 0) {
        state.status = 'lost';
        state.lastEvent = 'Out of lives! Press Reset to play again.';
      } else if (state.genre === 'platformer') {
        state.player.x = 64;
        state.player.y = 192;
        state.player.vy = 0;
      }
    }

    function updateHud() {
      if (elHudScore) elHudScore.textContent = `Score: ${state.score}`;
      if (elHudLives) elHudLives.textContent = '♥ '.repeat(Math.max(0, state.lives)).trim() || '0';
      if (elHudState) {
        elHudState.textContent = state.status === 'won'
          ? 'WIN!'
          : state.status === 'lost'
            ? 'GAME OVER'
            : state.running ? '60 FPS' : 'PAUSED';
      }
      if (elTelemetry && state.player) {
        elTelemetry.innerHTML =
          `<span><strong>F#${state.frame}</strong></span>` +
          `<span>x=<strong>${Math.round(state.player.x)}</strong> y=<strong>${Math.round(state.player.y)}</strong></span>` +
          `<span>vx=<strong>${Math.round(state.player.vx)}</strong> vy=<strong>${Math.round(state.player.vy)}</strong></span>` +
          `<span>${state.solidWorld ? 'Solid:ON' : 'Solid:OFF'} · ${state.useGravity ? 'Grav:ON' : 'Grav:OFF'}</span>`;
      }
      if (elEvent) elEvent.textContent = state.lastEvent;
      elPhaseEls.forEach((el, i) => {
        if (!el) return;
        const lit = state.running
          ? (Math.floor(state.time * 8) % 4 === i)
          : (state.lastPhase === i);
        el.classList.toggle('is-lit', lit);
      });
    }

    function drawPlayerSprite(t, p) {
      const x = p.x;
      const y = p.y;
      const w = p.w;
      const h = p.h;
      if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;

      const customPlayer = state.spriteImgs.player;
      if (customPlayer) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(customPlayer, x, y, w, h);
        ctx.globalAlpha = 1;
        return;
      }

      if (state.genre === 'shooter') {
        ctx.fillStyle = t.player;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x + w * 0.7, y + h * 0.78);
        ctx.lineTo(x + w * 0.3, y + h * 0.78);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = t.playerHi;
        ctx.fillRect(x + w / 2 - 4, y + 6, 8, 8);
      } else if (state.genre === 'catch') {
        ctx.fillStyle = t.player;
        ctx.fillRect(x, y + 4, w, h - 4);
        ctx.fillStyle = t.playerHi;
        ctx.fillRect(x - 3, y, w + 6, 7);
        ctx.fillStyle = t.playerEye;
        ctx.fillRect(x + 12, y + 12, 8, 4);
        ctx.fillRect(x + w - 20, y + 12, 8, 4);
      } else {
        // Rounded square character with expressive eyes
        ctx.fillStyle = t.player;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.fill();
        ctx.fillStyle = t.playerHi;
        ctx.fillRect(x + 4, y + 3, w - 8, 5);
        const eyeOff = p.face >= 0 ? 3 : -3;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + w / 2 - 6 + eyeOff, y + 9, 5, 5);
        ctx.fillRect(x + w / 2 + 1 + eyeOff, y + 9, 5, 5);
        ctx.fillStyle = t.playerEye;
        ctx.fillRect(x + w / 2 - 4 + eyeOff, y + 11, 2.5, 2.5);
        ctx.fillRect(x + w / 2 + 3 + eyeOff, y + 11, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;
    }

    function render() {
      const cw = sizer.width;
      const ch = sizer.height;
      const t = THEMES[state.theme];

      ctx.save();
      // Background fill across entire canvas
      const grad = ctx.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, t.skyTop);
      grad.addColorStop(1, t.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);

      // Fit 640x380 virtual world cleanly centered
      const scale = Math.min(cw / WORLD_W, ch / WORLD_H);
      const ox = (cw - WORLD_W * scale) / 2;
      const oy = (ch - WORLD_H * scale) / 2;
      const sx = state.shake > 0.1 ? (Math.random() - 0.5) * state.shake * 2 : 0;
      const sy = state.shake > 0.1 ? (Math.random() - 0.5) * state.shake * 2 : 0;

      ctx.translate(ox + sx, oy + sy);
      ctx.scale(scale, scale);

      // Subtle teaching grid
      ctx.strokeStyle = t.grid;
      ctx.lineWidth = 1;
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath(); ctx.moveTo(c * TILE, 0); ctx.lineTo(c * TILE, WORLD_H); ctx.stroke();
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath(); ctx.moveTo(0, r * TILE); ctx.lineTo(WORLD_W, r * TILE); ctx.stroke();
      }

      // Background stars
      ctx.fillStyle = t.star;
      state.stars.forEach((s) => ctx.fillRect(s.x, s.y, s.r, s.r));

      // Tilemap for platformer / maze
      if (state.genre === 'platformer' || state.genre === 'maze') {
        const map = activeMap();
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            if (map[r][c] === '#') {
              const tx = c * TILE;
              const ty = r * TILE;
              ctx.globalAlpha = state.solidWorld ? 1 : 0.42;
              if (state.spriteImgs.tile) {
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(state.spriteImgs.tile, tx, ty, TILE, TILE);
              } else {
                ctx.fillStyle = t.tile;
                ctx.fillRect(tx, ty, TILE, TILE);
                ctx.fillStyle = t.tileTop;
                ctx.fillRect(tx, ty, TILE, 5);
                ctx.strokeStyle = t.tileEdge;
                ctx.lineWidth = 1;
                ctx.strokeRect(tx + 0.5, ty + 0.5, TILE - 1, TILE - 1);
              }
              ctx.globalAlpha = 1;
            }
          }
        }
        // Moving Platform draw (Phase 3)
        if (state.genre === 'platformer' && state.movingPlat && state.platform) {
          const pl = state.platform;
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(pl.x, pl.y, pl.w, 3);
          if (state.highContrast) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
          }
        }
      }

      // Goal
      if (state.goal) {
        const g = state.goal;
        if (state.genre === 'platformer') {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(g.x + 4, g.y, 4, g.h);
          ctx.fillStyle = t.goal;
          ctx.beginPath();
          ctx.moveTo(g.x + 8, g.y + 2);
          ctx.lineTo(g.x + 28, g.y + 10);
          ctx.lineTo(g.x + 8, g.y + 18);
          ctx.closePath();
          ctx.fill();
        } else {
          const unlocked = state.coins.every((c) => c.got);
          ctx.fillStyle = unlocked ? t.goal : '#64748b';
          ctx.fillRect(g.x, g.y, g.w, g.h);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(g.x + 3, g.y + 3, g.w - 6, g.h - 6);
        }
      }

      // Hazards
      state.hazards.forEach((h) => {
        if (state.spriteImgs.hazard) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(state.spriteImgs.hazard, h.x, h.y, h.w, h.h);
          return;
        }
        ctx.fillStyle = t.hazard;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y + h.h);
        ctx.lineTo(h.x + h.w / 2, h.y);
        ctx.lineTo(h.x + h.w, h.y + h.h);
        ctx.closePath();
        ctx.fill();
      });

      // Coins / falling stars
      state.coins.forEach((c) => {
        if (c.got) return;
        const bob = state.genre === 'catch' ? 0 : Math.sin(state.time * 4 + c.x * 0.1) * 2.5;
        const img = c.bad ? state.spriteImgs.hazard : state.spriteImgs.coin;
        if (img) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, c.x, c.y + bob, c.w, c.h);
          return;
        }
        ctx.fillStyle = c.bad ? t.hazard : t.coin;
        ctx.beginPath();
        ctx.arc(c.x + c.w / 2, c.y + c.h / 2 + bob, c.w / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c.bad ? '#fff1f2' : t.coinHi;
        ctx.beginPath();
        ctx.arc(c.x + c.w / 2 - 2, c.y + c.h / 2 - 2 + bob, c.w * 0.18, 0, Math.PI * 2);
        ctx.fill();
      });

      // Enemies
      state.enemies.forEach((e) => {
        if (e.alive === false) return;
        if (state.spriteImgs.enemy) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(state.spriteImgs.enemy, e.x, e.y, e.w, e.h);
          return;
        }
        ctx.fillStyle = t.enemy;
        ctx.beginPath();
        ctx.roundRect(e.x, e.y, e.w, e.h, 6);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(e.x + 5, e.y + 6, 5, 5);
        ctx.fillRect(e.x + e.w - 10, e.y + 6, 5, 5);
      });

      // Bullets
      ctx.fillStyle = '#38bdf8';
      state.bullets.forEach((b) => ctx.fillRect(b.x, b.y, b.w, b.h));

      // Player
      if (state.player) drawPlayerSprite(t, state.player);

      // Particles
      state.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.r / 2, pt.y - pt.r / 2, pt.r, pt.r);
      });
      ctx.globalAlpha = 1;

      // Dev X-Ray Hitboxes & Velocity Vectors
      if ((state.hitboxes || state.highContrast) && state.player) {
        ctx.strokeStyle = state.highContrast ? '#ffffff' : '#22d3ee';
        ctx.lineWidth = state.highContrast ? 2.5 : 1.6;
        ctx.strokeRect(state.player.x, state.player.y, state.player.w, state.player.h);
        // Velocity arrow
        ctx.beginPath();
        const cx = state.player.x + state.player.w / 2;
        const cy = state.player.y + state.player.h / 2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + state.player.vx * 0.14, cy + state.player.vy * 0.14);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(248,113,113,0.9)';
        ctx.lineWidth = 1.2;
        state.hazards.forEach((h) => ctx.strokeRect(h.x, h.y, h.w, h.h));
        state.enemies.forEach((e) => {
          if (e.alive !== false) ctx.strokeRect(e.x, e.y, e.w, e.h);
        });
        ctx.strokeStyle = 'rgba(250,204,21,0.8)';
        state.coins.forEach((c) => {
          if (!c.got) ctx.strokeRect(c.x, c.y, c.w, c.h);
        });
      }

      // Build-mode tile cursor banner
      if (state.inspTab === 'build' && (state.genre === 'platformer' || state.genre === 'maze')) {
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        ctx.fillRect(10, WORLD_H - 30, 232, 22);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillText(`BUILD MODE: click canvas (${state.brush === '.' ? 'Erase' : state.brush})`, 18, WORLD_H - 15);
      }

      // Win / Lose Banner
      if (state.status !== 'playing') {
        ctx.fillStyle = 'rgba(15,23,42,0.74)';
        ctx.fillRect(140, 125, 360, 118);
        ctx.strokeStyle = state.status === 'won' ? '#34d399' : '#fb7185';
        ctx.lineWidth = 3;
        ctx.strokeRect(140, 125, 360, 118);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.status === 'won' ? 'YOU WIN!' : 'GAME OVER', WORLD_W / 2, 174);
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(`Score: ${state.score}  ·  Press Reset or R to play again`, WORLD_W / 2, 208);
        ctx.textAlign = 'left';
      }

      ctx.restore();
    }

    // Paint tile on canvas click/drag
    function paintAtClient(clientX, clientY) {
      if (state.inspTab !== 'build' || (state.genre !== 'platformer' && state.genre !== 'maze')) return;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
      const ox = (rect.width - WORLD_W * scale) / 2;
      const oy = (rect.height - WORLD_H * scale) / 2;
      const wx = (px - ox) / scale;
      const wy = (py - oy) / scale;
      const c = Math.floor(wx / TILE);
      const r = Math.floor(wy / TILE);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
      const map = activeMap();
      if (state.brush === 'G' || state.brush === 'P') {
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            if (map[rr][cc] === state.brush) map[rr][cc] = '.';
          }
        }
      }
      if (state.brush !== 'P' && map[r][c] === 'P') return; // preserve player spawn unless replacing it
      if (map[r][c] === state.brush) return;
      pushUndo();
      map[r][c] = state.brush;
      saveAutosave();
      resetEntities();
      state.lastEvent = `Painted "${state.brush}" at tile (${c}, ${r}). Press Play to test!`;
      updateHud();
    }

    // Export standalone playable single-file HTML5 game
    function exportPlayableHtml() {
      const t = THEMES[state.theme];
      const payload = JSON.stringify({
        genre: state.genre,
        theme: t,
        gravity: state.useGravity ? state.gravity : 0,
        jumpForce: state.jumpForce,
        moveSpeed: state.moveSpeed,
        spawnRate: state.spawnRate,
        fireCooldown: state.fireCooldown,
        solidWorld: state.solidWorld,
        coyote: state.coyote,
        juice: state.juice,
        map: state.maps[state.genre] ? state.maps[state.genre].map((r) => r.join('')) : [],
        sprites: state.sprites
      });

      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>My 2D Game (${escHtml(state.genre)})</title><style>body{margin:0;background:#0b1120;color:#f8fafc;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}canvas{border:3px solid ${t.accent};border-radius:12px;max-width:96vw;height:auto;background:${t.skyTop}}.bar{display:flex;justify-content:space-between;width:640px;max-width:96vw;margin-bottom:8px;font-weight:700}button{font:inherit;padding:6px 12px;border-radius:8px;border:0;background:${t.player};color:#052e16;font-weight:800;cursor:pointer}</style></head><body><div><div class="bar"><span id="hud">Score: 0 · Lives: 3</span><button id="rst">Reset</button></div><canvas id="c" width="640" height="380"></canvas></div><script>
const CFG=${payload};const IM={};Object.entries(CFG.sprites||{}).forEach(([k,u])=>{const i=new Image();i.src=u;IM[k]=i});const cv=document.getElementById('c'),cx=cv.getContext('2d'),hud=document.getElementById('hud'),T=32,COLS=20,ROWS=12;
let keys={},p,coins=[],haz=[],enemies=[],bullets=[],parts=[],goal=null,score=0,lives=3,status='playing',timer=0.3,shake=0;
function aabb(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function burst(x,y,col){if(!CFG.juice)return;for(let i=0;i<10;i++){const a=Math.random()*6.28,s=60+Math.random()*110;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:0.45,c:col})}}
function reset(){score=0;lives=3;status='playing';coins=[];haz=[];enemies=[];bullets=[];parts=[];goal=null;timer=0.3;shake=0;
if(CFG.genre==='platformer'||CFG.genre==='maze'){let px=64,py=192;CFG.map.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='P'){px=c*T+4;py=r*T+4}if(ch==='C')coins.push({x:c*T+8,y:r*T+8,w:16,h:16,g:0});if(ch==='X')haz.push({x:c*T+3,y:r*T+12,w:26,h:20});if(ch==='G')goal={x:c*T+4,y:r*T,w:24,h:32}}));p={x:px,y:py,w:24,h:24,vx:0,vy:0,gr:0,ft:0}}
else if(CFG.genre==='catch'){p={x:292,y:326,w:56,h:24,vx:0,vy:0}}
else{p={x:304,y:326,w:32,h:24,vx:0,vy:0,ft:0};for(let r=0;r<2;r++)for(let c=0;c<7;c++)enemies.push({x:84+c*70,y:42+r*44,w:30,h:22,vx:55,a:1})}}
const solid=(c,r)=>(c<0||c>=COLS||r<0||r>=ROWS)?CFG.solidWorld:CFG.map[r][c]==='#';
function mv(dt){p.x+=p.vx*dt;if(CFG.solidWorld){for(let r=Math.floor(p.y/T);r<=Math.floor((p.y+p.h-0.01)/T);r++)for(let c=Math.floor(p.x/T);c<=Math.floor((p.x+p.w-0.01)/T);c++)if(solid(c,r)){p.x=p.vx>0?c*T-p.w:(c+1)*T;p.vx=0}}p.y+=p.vy*dt;p.gr=0;if(CFG.solidWorld){for(let r=Math.floor(p.y/T);r<=Math.floor((p.y+p.h-0.01)/T);r++)for(let c=Math.floor(p.x/T);c<=Math.floor((p.x+p.w-0.01)/T);c++)if(solid(c,r)){if(p.vy>0){p.y=r*T-p.h;p.gr=1}else p.y=(r+1)*T;p.vy=0}}}
window.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();keys[e.code]=1;if(e.code==='KeyR')reset()};window.onkeyup=e=>keys[e.code]=0;document.getElementById('rst').onclick=reset;
reset();let last=performance.now();function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;shake=Math.max(0,shake-dt*20);
const mx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),my=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
if(status==='playing'){if(CFG.genre==='platformer'){p.vx=mx*CFG.moveSpeed;p.vy+=CFG.gravity*dt;if((keys.Space||keys.ArrowUp)&&p.gr)p.vy=-CFG.jumpForce;mv(dt);coins.forEach(c=>{if(!c.g&&aabb(p,c)){c.g=1;score++;burst(c.x,c.y,CFG.theme.coin)}});haz.forEach(h=>{if(aabb(p,h)){lives--;p.x=64;p.y=192;p.vy=0;shake=6;if(lives<=0)status='lost'}});if(goal&&aabb(p,goal))status='won'}
else if(CFG.genre==='maze'){p.vx=mx*CFG.moveSpeed;p.vy=my*CFG.moveSpeed;mv(dt);coins.forEach(c=>{if(!c.g&&aabb(p,c)){c.g=1;score++;burst(c.x,c.y,CFG.theme.coin)}});if(goal&&aabb(p,goal)&&coins.every(c=>c.g))status='won'}
else if(CFG.genre==='catch'){p.x=Math.max(0,Math.min(584,p.x+mx*CFG.moveSpeed*1.3*dt));timer-=dt;if(timer<=0){timer=CFG.spawnRate;coins.push({x:20+Math.random()*600,y:-18,w:22,h:22,vy:175,b:Math.random()<0.33})}for(let i=coins.length-1;i>=0;i--){const c=coins[i];c.y+=c.vy*dt;if(aabb(p,c)){if(c.b){lives--;shake=6;if(lives<=0)status='lost'}else{score++;burst(c.x,c.y,CFG.theme.coin);if(score>=10)status='won'}coins.splice(i,1)}else if(c.y>400)coins.splice(i,1)}}
else{p.x=Math.max(8,Math.min(600,p.x+mx*CFG.moveSpeed*1.2*dt));p.ft=Math.max(0,p.ft-dt);if((keys.Space||keys.ArrowUp)&&p.ft<=0){p.ft=CFG.fireCooldown;bullets.push({x:p.x+13,y:p.y-8,w:6,h:14,vy:-420})}for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.y+=b.vy*dt;if(b.y<-20)bullets.splice(i,1);else for(const e of enemies)if(e.a&&aabb(b,e)){e.a=0;bullets.splice(i,1);score++;shake=3;burst(e.x,e.y,CFG.theme.enemy);break}}let edge=0,alive=0;enemies.forEach(e=>{if(!e.a)return;alive++;e.x+=e.vx*dt;if(e.x<12||e.x+e.w>628)edge=1});if(edge)enemies.forEach(e=>{e.vx*=-1;e.y+=16});if(!alive)status='won'}}
for(let i=parts.length-1;i>=0;i--){const pt=parts[i];pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.l-=dt;if(pt.l<=0)parts.splice(i,1)}
cx.save();cx.imageSmoothingEnabled=false;if(shake)cx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);cx.fillStyle=CFG.theme.skyTop;cx.fillRect(0,0,640,380);
if(CFG.genre==='platformer'||CFG.genre==='maze')CFG.map.forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#'){if(IM.tile&&IM.tile.complete)cx.drawImage(IM.tile,c*T,r*T,T,T);else{cx.fillStyle=CFG.theme.tile;cx.fillRect(c*T,r*T,T,T);cx.fillStyle=CFG.theme.tileTop;cx.fillRect(c*T,r*T,T,5)}}}));
if(goal){cx.fillStyle=CFG.theme.goal;cx.fillRect(goal.x,goal.y,goal.w,goal.h)}
haz.forEach(h=>{if(IM.hazard&&IM.hazard.complete)cx.drawImage(IM.hazard,h.x,h.y,h.w,h.h);else{cx.fillStyle=CFG.theme.hazard;cx.fillRect(h.x,h.y,h.w,h.h)}});
coins.forEach(c=>{if(c.g)return;const k=c.b?'hazard':'coin';if(IM[k]&&IM[k].complete)cx.drawImage(IM[k],c.x,c.y,c.w,c.h);else{cx.fillStyle=c.b?CFG.theme.hazard:CFG.theme.coin;cx.beginPath();cx.arc(c.x+c.w/2,c.y+c.h/2,c.w/2,0,6.28);cx.fill()}});
enemies.forEach(e=>{if(e.a){if(IM.enemy&&IM.enemy.complete)cx.drawImage(IM.enemy,e.x,e.y,e.w,e.h);else{cx.fillStyle=CFG.theme.enemy;cx.fillRect(e.x,e.y,e.w,e.h)}}});
cx.fillStyle='#38bdf8';bullets.forEach(b=>cx.fillRect(b.x,b.y,b.w,b.h));
if(IM.player&&IM.player.complete)cx.drawImage(IM.player,p.x,p.y,p.w,p.h);else{cx.fillStyle=CFG.theme.player;cx.fillRect(p.x,p.y,p.w,p.h)}
parts.forEach(pt=>{cx.fillStyle=pt.c;cx.fillRect(pt.x,pt.y,4,4)});
cx.restore();hud.textContent='Score: '+score+' · Lives: '+lives+(status!=='playing'?' · '+status.toUpperCase()+'!':'');requestAnimationFrame(loop)}requestAnimationFrame(loop);
</script></body></html>`;

      const blob = new Blob([html], { type: 'text/html' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `my-${state.genre}-game.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      state.lastEvent = `Exported my-${state.genre}-game.html — open it in any browser to play!`;
      updateHud();
    }

    function applyPreset(id) {
      const pr = PRESETS[id];
      if (!pr) return;
      state.preset = id;
      state.gravity = pr.gravity;
      state.jumpForce = pr.jumpForce;
      state.moveSpeed = pr.moveSpeed;
      state.spawnRate = pr.spawnRate;
      state.fireCooldown = pr.fireCooldown;
      state.useGravity = pr.useGravity;
      state.solidWorld = pr.solidWorld;
      state.coyote = pr.coyote;
      state.juice = pr.juice;
      state.hitboxes = pr.hitboxes;
      state.codeLang = pr.codeLang;

      ctrlGravity.value = String(pr.gravity); outGravity.textContent = pr.gravity + ' px/s²';
      ctrlJump.value = String(pr.jumpForce); outJump.textContent = pr.jumpForce + ' px/s';
      ctrlSpeed.value = String(pr.moveSpeed); outSpeed.textContent = pr.moveSpeed + ' px/s';
      ctrlSpawn.value = String(pr.spawnRate); outSpawn.textContent = pr.spawnRate.toFixed(2) + ' s';
      ctrlUseGrav.checked = pr.useGravity;
      ctrlSolid.checked = pr.solidWorld;
      ctrlCoyote.checked = pr.coyote;
      ctrlJuice.checked = pr.juice;
      ctrlHitboxes.checked = pr.hitboxes;

      document.querySelectorAll('.ge-preset-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.preset === id);
      });
      document.querySelectorAll('.ge-code-pill').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.codeLang === pr.codeLang));
      });
      syncCodeMirror();
      state.lastEvent = `Loaded "${pr.label}" preset.`;
      updateHud();
    }

    function setGenre(g) {
      state.genre = g;
      document.querySelectorAll('.ge-genre-tab').forEach((t) => {
        const active = t.dataset.genre === g;
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      syncControlVisibility();
      resetEntities();
      syncCodeMirror();
    }

    function setInspectorTab(tabId) {
      state.inspTab = tabId;
      document.querySelectorAll('.ge-insp-tab').forEach((t) => {
        const active = t.dataset.insp === tabId;
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.ge-insp-pane').forEach((pane) => {
        pane.hidden = pane.id !== 'ge-pane-' + tabId;
      });
      if (tabId === 'code') syncCodeMirror();
      render();
    }

    // Wire top genre tabs
    document.querySelectorAll('.ge-genre-tab').forEach((tab, idx, arr) => {
      tab.addEventListener('click', () => setGenre(tab.dataset.genre));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next = e.key === 'ArrowRight' ? (idx + 1) % arr.length : (idx - 1 + arr.length) % arr.length;
        arr[next].focus();
        setGenre(arr[next].dataset.genre);
      });
    });

    // Wire "Try in Lab" buttons in the lesson body
    document.querySelectorAll('[data-launch-genre]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setGenre(btn.dataset.launchGenre);
        state.running = true;
        elPlayBtn.setAttribute('aria-pressed', 'true');
        elPlayBtn.textContent = '⏸ Pause';
        document.getElementById('engine-studio-primary').scrollIntoView({ behavior: 'smooth', block: 'start' });
        canvas.focus({ preventScroll: true });
      });
    });

    // Run controls
    elPlayBtn.addEventListener('click', () => {
      state.running = !state.running;
      elPlayBtn.setAttribute('aria-pressed', String(state.running));
      elPlayBtn.textContent = state.running ? '⏸ Pause' : '▶ Play';
      updateHud();
    });

    document.getElementById('ge-btn-step').addEventListener('click', () => {
      state.running = false;
      elPlayBtn.setAttribute('aria-pressed', 'false');
      elPlayBtn.textContent = '▶ Play';
      state.lastPhase = (state.lastPhase + 1) % 4;
      stepSimulation(0.05, true);
      render();
    });

    document.getElementById('ge-btn-reset').addEventListener('click', resetEntities);

    elSoundBtn.addEventListener('click', () => {
      audio.enabled = !audio.enabled;
      audio.unlock();
      elSoundBtn.setAttribute('aria-pressed', String(audio.enabled));
      elSoundBtn.textContent = audio.enabled ? '🔊 SFX On' : '🔇 SFX Off';
    });

    // Inspector tabs
    document.querySelectorAll('.ge-insp-tab').forEach((tab) => {
      tab.addEventListener('click', () => setInspectorTab(tab.dataset.insp));
    });

    // Presets
    document.querySelectorAll('.ge-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    // Sliders & toggles
    ctrlTheme.addEventListener('change', () => { state.theme = ctrlTheme.value; render(); syncCodeMirror(); });
    ctrlGravity.addEventListener('input', () => { state.gravity = Number(ctrlGravity.value); outGravity.textContent = state.gravity + ' px/s²'; syncCodeMirror(); });
    ctrlJump.addEventListener('input', () => { state.jumpForce = Number(ctrlJump.value); outJump.textContent = state.jumpForce + ' px/s'; syncCodeMirror(); });
    ctrlSpeed.addEventListener('input', () => { state.moveSpeed = Number(ctrlSpeed.value); outSpeed.textContent = state.moveSpeed + ' px/s'; syncCodeMirror(); });
    ctrlSpawn.addEventListener('input', () => { state.spawnRate = Number(ctrlSpawn.value); outSpawn.textContent = state.spawnRate.toFixed(2) + ' s'; syncCodeMirror(); });

    ctrlUseGrav.addEventListener('change', () => { state.useGravity = ctrlUseGrav.checked; syncCodeMirror(); updateHud(); });
    ctrlSolid.addEventListener('change', () => { state.solidWorld = ctrlSolid.checked; syncCodeMirror(); updateHud(); render(); });
    ctrlCoyote.addEventListener('change', () => { state.coyote = ctrlCoyote.checked; syncCodeMirror(); });
    ctrlJuice.addEventListener('change', () => { state.juice = ctrlJuice.checked; syncCodeMirror(); });
    ctrlHitboxes.addEventListener('change', () => { state.hitboxes = ctrlHitboxes.checked; render(); });
    document.getElementById('ge-moving-plat')?.addEventListener('change', (e) => {
      state.movingPlat = e.target.checked;
      state.lastEvent = state.movingPlat ? 'Moving Platform ON! Jump on the cyan platform.' : 'Moving Platform OFF.';
      updateHud(); render();
    });
    document.getElementById('ge-a11y-motion')?.addEventListener('change', (e) => {
      state.reducedMotion = e.target.checked;
      state.lastEvent = state.reducedMotion ? 'Reduced Motion ON (gentler shake & particles).' : 'Reduced Motion OFF.';
      updateHud();
    });
    document.getElementById('ge-a11y-contrast')?.addEventListener('change', (e) => {
      state.highContrast = e.target.checked;
      render();
    });

    // Phase 1: Undo / Redo & Multi-Scene Level 1 / Level 2
    document.getElementById('ge-btn-undo')?.addEventListener('click', () => {
      if (!state.undoStack.length) return;
      const cur = JSON.stringify(activeMap().map((r) => r.join('')));
      state.redoStack.push(cur);
      const prev = JSON.parse(state.undoStack.pop());
      const pool = state.sceneIdx === 1 ? state.level2Maps : state.maps;
      pool[state.genre] = cloneGrid(prev);
      syncUndoButtons(); saveAutosave(); resetEntities();
      state.lastEvent = 'Undid last map edit.'; updateHud();
    });
    document.getElementById('ge-btn-redo')?.addEventListener('click', () => {
      if (!state.redoStack.length) return;
      const cur = JSON.stringify(activeMap().map((r) => r.join('')));
      state.undoStack.push(cur);
      const next = JSON.parse(state.redoStack.pop());
      const pool = state.sceneIdx === 1 ? state.level2Maps : state.maps;
      pool[state.genre] = cloneGrid(next);
      syncUndoButtons(); saveAutosave(); resetEntities();
      state.lastEvent = 'Redid map edit.'; updateHud();
    });
    document.querySelectorAll('[data-scene-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sceneIdx = Number(btn.dataset.sceneIdx);
        document.querySelectorAll('[data-scene-idx]').forEach((b) => b.classList.toggle('is-active', b === btn));
        state.undoStack.length = 0; state.redoStack.length = 0; syncUndoButtons();
        resetEntities();
        state.lastEvent = `Switched to Level ${state.sceneIdx + 1}.`; updateHud();
      });
    });

    // Phase 2: Shared ClassroomOS Asset Locker
    const LOCKER_KEY = 'classroomos:asset-locker:v1';
    document.getElementById('ge-btn-locker-save')?.addEventListener('click', () => {
      try {
        const all = JSON.parse(localStorage.getItem(LOCKER_KEY) || '{}');
        all['2d-game-lab-sprites'] = { kind: 'sprite-pack', sprites: state.sprites, savedAt: new Date().toISOString() };
        localStorage.setItem(LOCKER_KEY, JSON.stringify(all));
        if (elImportStatus) elImportStatus.textContent = `Saved ${Object.keys(state.sprites).length} sprite(s) to Asset Locker!`;
      } catch {
        if (elImportStatus) elImportStatus.textContent = 'Storage blocked — use Sprites .zip instead.';
      }
    });
    document.getElementById('ge-btn-locker-load')?.addEventListener('click', () => {
      try {
        const all = JSON.parse(localStorage.getItem(LOCKER_KEY) || '{}');
        const pack = all['2d-game-lab-sprites'];
        if (!pack || !pack.sprites) {
          if (elImportStatus) elImportStatus.textContent = 'Asset Locker is empty — save sprites first!';
          return;
        }
        Object.entries(pack.sprites).forEach(([slot, url]) => setCustomSprite(slot, url));
        if (elImportStatus) elImportStatus.textContent = `Loaded ${Object.keys(pack.sprites).length} sprite(s) from Asset Locker!`;
      } catch {
        if (elImportStatus) elImportStatus.textContent = 'Could not read Asset Locker.';
      }
    });

    // Build brushes
    document.querySelectorAll('.ge-brush-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.brush = btn.dataset.brush;
        document.querySelectorAll('.ge-brush-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });

    document.getElementById('ge-btn-clear-map').addEventListener('click', () => {
      if (state.genre !== 'platformer' && state.genre !== 'maze') return;
      pushUndo();
      const pool = state.sceneIdx === 1 ? state.level2Maps : state.maps;
      pool[state.genre] = Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLS }, (_, c) => {
          if (r === ROWS - 1) return '#';
          if (r === ROWS - 2 && c === 2) return 'P';
          if (r === ROWS - 2 && c === COLS - 3) return 'G';
          return '.';
        })
      );
      resetEntities();
      state.lastEvent = 'Level cleared to a starter floor! Click tiles to design your own.';
      updateHud();
    });

    document.getElementById('ge-btn-restore-map').addEventListener('click', () => {
      if (state.genre === 'platformer') state.maps.platformer = cloneGrid(DEFAULT_PLATFORMER_MAP);
      if (state.genre === 'maze') state.maps.maze = cloneGrid(DEFAULT_MAZE_MAP);
      resetEntities();
    });

    document.getElementById('ge-btn-test-map').addEventListener('click', () => {
      setInspectorTab('rules');
      state.running = true;
      elPlayBtn.setAttribute('aria-pressed', 'true');
      elPlayBtn.textContent = '⏸ Pause';
      canvas.focus({ preventScroll: true });
    });

    // Code mirror language buttons
    document.querySelectorAll('.ge-code-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.codeLang = pill.dataset.codeLang;
        document.querySelectorAll('.ge-code-pill').forEach((b) => b.setAttribute('aria-pressed', String(b === pill)));
        syncCodeMirror();
      });
    });

    document.getElementById('ge-btn-copy-code').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      navigator.clipboard?.writeText(elCodeOut.textContent || '').then(() => {
        btn.textContent = '✓ Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
      }).catch(() => {});
    });

    // ---------------------------------------------------------------------
    // Assets: custom sprite upload, 8x8 pixel pad, project/Tiled import
    // ---------------------------------------------------------------------
    const elExportStatus = document.getElementById('ge-export-status');
    const elImportStatus = document.getElementById('ge-import-status');
    const elSlotPreview = document.getElementById('ge-slot-preview');
    const elSlotStatus = document.getElementById('ge-slot-status');
    const elPixelGrid = document.getElementById('ge-pixel-grid');
    const elSwatches = document.getElementById('ge-swatches');

    const PALETTE = ['#10b981', '#38bdf8', '#fbbf24', '#f43f5e', '#a855f7', '#fb923c', '#f8fafc', '#0f172a', ''];
    let paintColor = PALETTE[0];
    let pxPainting = false;
    const pixelBuf = {};

    function defaultPixelsFor(slot) {
      if (slot === 'coin') {
        return [
          '','','y','y','y','y','','',
          '','y','w','y','y','y','y','',
          'y','w','y','y','y','y','y','y',
          'y','y','y','y','y','y','y','y',
          'y','y','y','y','y','y','y','y',
          'y','y','y','y','y','y','y','y',
          '','y','y','y','y','y','y','',
          '','','y','y','y','y','',''
        ].map((k) => k === 'y' ? '#fbbf24' : k === 'w' ? '#fef3c7' : '');
      }
      if (slot === 'hazard') {
        return Array.from({ length: 64 }, (_, i) => {
          const r = Math.floor(i / 8), c = i % 8;
          return (r >= 2 && Math.abs(c - 3.5) <= (r - 1.4) * 0.7) ? '#f43f5e' : '';
        });
      }
      return Array.from({ length: 64 }, (_, i) => {
        const r = Math.floor(i / 8), c = i % 8;
        if (slot === 'tile') return r < 2 ? '#93c5fd' : '#3b82f6';
        if (r === 0 || r === 7 || c === 0 || c === 7) return '';
        if (r === 3 && (c === 2 || c === 5)) return '#0f172a';
        return slot === 'enemy' ? '#a855f7' : '#10b981';
      });
    }

    function setCustomSprite(slot, dataUrl) {
      if (!dataUrl) {
        delete state.sprites[slot];
        delete state.spriteImgs[slot];
        syncSlotUi();
    syncIdeChrome();
        render();
        return;
      }
      state.sprites[slot] = dataUrl;
      const img = new Image();
      img.onload = () => {
        state.spriteImgs[slot] = img;
        syncSlotUi();
    syncIdeChrome();
        render();
      };
      img.src = dataUrl;
    }

    function syncSlotUi() {
      const slot = state.activeSlot;
      document.querySelectorAll('.ge-slot-btn').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.slot === slot));
      });
      const url = state.sprites[slot];
      if (elSlotPreview) {
        elSlotPreview.hidden = !url;
        if (url) elSlotPreview.src = url;
      }
      if (elSlotStatus) elSlotStatus.textContent = url ? 'Custom PNG' : 'Built-in';
      renderPixelPad();
    }

    function renderPixelPad() {
      if (!elPixelGrid) return;
      const buf = (pixelBuf[state.activeSlot] ||= defaultPixelsFor(state.activeSlot));
      elPixelGrid.innerHTML = '';
      buf.forEach((col, i) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'ge-px-cell';
        cell.style.background = col || 'transparent';
        cell.setAttribute('aria-label', `Pixel ${i % 8 + 1}, ${Math.floor(i / 8) + 1}`);
        const paint = () => {
          buf[i] = paintColor;
          cell.style.background = paintColor || 'transparent';
        };
        cell.addEventListener('pointerdown', (e) => { e.preventDefault(); pxPainting = true; paint(); });
        cell.addEventListener('pointerenter', () => { if (pxPainting) paint(); });
        elPixelGrid.appendChild(cell);
      });
    }
    window.addEventListener('pointerup', () => { pxPainting = false; });

    if (elSwatches) {
      PALETTE.forEach((col, idx) => {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'ge-swatch';
        sw.style.background = col || 'repeating-conic-gradient(#cbd5e1 0 25%,#fff 0 50%) 0 0/8px 8px';
        sw.title = col ? `Color ${col}` : 'Eraser (transparent)';
        sw.setAttribute('aria-pressed', String(idx === 0));
        sw.addEventListener('click', () => {
          paintColor = col;
          elSwatches.querySelectorAll('.ge-swatch').forEach((b) => b.setAttribute('aria-pressed', String(b === sw)));
        });
        elSwatches.appendChild(sw);
      });
    }

    document.querySelectorAll('.ge-slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSlot = btn.dataset.slot;
        syncSlotUi();
    syncIdeChrome();
      });
    });

    document.getElementById('ge-btn-apply-pixel')?.addEventListener('click', () => {
      const buf = (pixelBuf[state.activeSlot] ||= defaultPixelsFor(state.activeSlot));
      const off = document.createElement('canvas');
      off.width = 32; off.height = 32;
      const oc = off.getContext('2d');
      buf.forEach((col, i) => {
        if (!col) return;
        const c = i % 8; const r = Math.floor(i / 8);
        oc.fillStyle = col;
        oc.fillRect(c * 4, r * 4, 4, 4);
      });
      setCustomSprite(state.activeSlot, off.toDataURL('image/png'));
      if (elImportStatus) elImportStatus.textContent = `Applied custom ${state.activeSlot} sprite! It will appear in all exports.`;
      state.lastEvent = `Updated custom ${state.activeSlot} sprite!`;
      updateHud();
    });

    document.getElementById('ge-btn-clear-slot')?.addEventListener('click', () => {
      setCustomSprite(state.activeSlot, null);
      if (elImportStatus) elImportStatus.textContent = `Restored built-in ${state.activeSlot} sprite.`;
    });

    document.getElementById('ge-upload-sprite')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const off = document.createElement('canvas');
          off.width = 32; off.height = 32;
          const oc = off.getContext('2d');
          oc.imageSmoothingEnabled = false;
          oc.drawImage(img, 0, 0, 32, 32);
          setCustomSprite(state.activeSlot, off.toDataURL('image/png'));
          if (elImportStatus) elImportStatus.textContent = `Imported ${file.name} → ${state.activeSlot} slot (32×32 PNG).`;
          state.lastEvent = `Imported custom sprite "${file.name}" for ${state.activeSlot}!`;
          updateHud();
        };
        img.onerror = () => { if (elImportStatus) elImportStatus.textContent = 'Could not read that image file.'; };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    // Helper for triggering downloads
    function downloadBlob(data, filename, mime) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }

    function exportConfigPayload() {
      return {
        genre: state.genre,
        theme: THEMES[state.theme],
        themeId: state.theme,
        gravity: state.gravity,
        jumpForce: state.jumpForce,
        moveSpeed: state.moveSpeed,
        spawnRate: state.spawnRate,
        useGravity: state.useGravity,
        solidWorld: state.solidWorld,
        coyote: state.coyote,
        juice: state.juice,
        mapRows: activeMap().map((r) => Array.isArray(r) ? r.join('') : r)
      };
    }

    async function doExportEngine(target) {
      const bridge = window.RosettaStudioBridge;
      if (!bridge) {
        if (elExportStatus) elExportStatus.textContent = 'Rosetta 2D exporter is loading — try again in a second (requires local server/HTTP).';
        return;
      }
      try {
        const cfg = exportConfigPayload();
        const res = target === 'godot'
          ? await bridge.exportGodotZip(cfg, state.sprites)
          : await bridge.exportPhaserZip(cfg, state.sprites);
        downloadBlob(res.bytes, `my-${state.genre}-${target}.zip`, 'application/zip');
        const msg = target === 'godot'
          ? `Exported Godot 4 project (${res.fileCount} files) — unzip & open project.godot!`
          : `Exported Phaser 3 project (${res.fileCount} files) — unzip & open with Live Server!`;
        if (elExportStatus) elExportStatus.textContent = msg;
        state.lastEvent = msg;
        updateHud();
      } catch (err) {
        if (elExportStatus) elExportStatus.textContent = `Export failed: ${err.message}`;
      }
    }

    function doExportSprites() {
      const bridge = window.RosettaStudioBridge;
      if (!bridge) {
        if (elExportStatus) elExportStatus.textContent = 'Rosetta 2D exporter is still loading.';
        return;
      }
      const res = bridge.exportSpritesZip(state.sprites, THEMES[state.theme]);
      downloadBlob(res.bytes, `my-${state.genre}-sprites.zip`, 'application/zip');
      const msg = `Exported ${res.fileCount} sprite files + sprites.json!`;
      if (elExportStatus) elExportStatus.textContent = msg;
      if (elImportStatus) elImportStatus.textContent = msg;
    }

    document.getElementById('ge-btn-export-godot')?.addEventListener('click', () => doExportEngine('godot'));
    document.getElementById('ge-btn-export-phaser')?.addEventListener('click', () => doExportEngine('phaser'));
    document.getElementById('ge-btn-export-sprites')?.addEventListener('click', doExportSprites);
    document.getElementById('ge-btn-export-sprites-2')?.addEventListener('click', doExportSprites);

    document.getElementById('ge-btn-export-tiled')?.addEventListener('click', () => {
      const bridge = window.RosettaStudioBridge;
      if (!bridge) {
        if (elExportStatus) elExportStatus.textContent = 'Tiled exporter is still loading.';
        return;
      }
      const json = bridge.exportTiledJson(exportConfigPayload());
      downloadBlob(json, `my-${state.genre}-level.tiled.json`, 'application/json');
      if (elExportStatus) elExportStatus.textContent = 'Exported Tiled JSON map! Opens in Tiled, Godot, Unity, Phaser & GameMaker.';
    });

    document.getElementById('ge-btn-export-project')?.addEventListener('click', () => {
      const save = {
        format: 'classroomos-rosetta-project-v1',
        exportedAt: new Date().toISOString(),
        config: exportConfigPayload(),
        sprites: state.sprites
      };
      downloadBlob(JSON.stringify(save, null, 2), `my-${state.genre}.rosetta.json`, 'application/json');
      if (elExportStatus) elExportStatus.textContent = 'Saved .rosetta.json project (map + rules + custom sprites)! Reload in Assets tab anytime.';
    });

    document.getElementById('ge-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '');
          const data = JSON.parse(text);
          if (data.format === 'classroomos-rosetta-project-v1' && data.config) {
            const c = data.config;
            state.genre = c.genre || 'platformer';
            state.theme = c.themeId && THEMES[c.themeId] ? c.themeId : state.theme;
            state.gravity = Number(c.gravity ?? state.gravity);
            state.jumpForce = Number(c.jumpForce ?? state.jumpForce);
            state.moveSpeed = Number(c.moveSpeed ?? state.moveSpeed);
            state.spawnRate = Number(c.spawnRate ?? state.spawnRate);
            state.useGravity = c.useGravity !== false;
            state.solidWorld = c.solidWorld !== false;
            state.coyote = c.coyote !== false;
            state.juice = c.juice !== false;
            if (Array.isArray(c.mapRows) && (state.genre === 'platformer' || state.genre === 'maze')) {
              state.maps[state.genre] = cloneGrid(c.mapRows.slice(0, ROWS));
            }
            state.sprites = {}; state.spriteImgs = {};
            if (data.sprites && typeof data.sprites === 'object') {
              Object.entries(data.sprites).forEach(([slot, url]) => {
                if (typeof url === 'string' && url.startsWith('data:image/')) setCustomSprite(slot, url);
              });
            }
            ctrlTheme.value = state.theme;
            ctrlGravity.value = String(state.gravity); outGravity.textContent = state.gravity + ' px/s²';
            ctrlJump.value = String(state.jumpForce); outJump.textContent = state.jumpForce + ' px/s';
            ctrlSpeed.value = String(state.moveSpeed); outSpeed.textContent = state.moveSpeed + ' px/s';
            ctrlSpawn.value = String(state.spawnRate); outSpawn.textContent = state.spawnRate.toFixed(2) + ' s';
            ctrlUseGrav.checked = state.useGravity;
            ctrlSolid.checked = state.solidWorld;
            ctrlCoyote.checked = state.coyote;
            ctrlJuice.checked = state.juice;
            setGenre(state.genre);
            syncSlotUi();
    syncIdeChrome();
            if (elImportStatus) elImportStatus.textContent = `Loaded project "${file.name}" (${Object.keys(state.sprites).length} custom sprites)!`;
          } else if (data.type === 'map' || Array.isArray(data.layers)) {
            const bridge = window.RosettaStudioBridge;
            if (!bridge) throw new Error('Rosetta 2D bridge not ready yet.');
            const res = bridge.importTiledJson(text, COLS, ROWS);
            const targetGenre = state.genre === 'maze' ? 'maze' : 'platformer';
            state.maps[targetGenre] = cloneGrid(res.rows);
            setGenre(targetGenre);
            if (elImportStatus) elImportStatus.textContent = `Imported Tiled map (${res.width}×${res.height}, ${res.importedCount} tiles/objects)!`;
          } else {
            throw new Error('Unrecognized file. Use a .rosetta.json project or Tiled .json/.tmj map.');
          }
        } catch (err) {
          if (elImportStatus) elImportStatus.textContent = `Import error: ${err.message}`;
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Live Scene Tree & Build Mode badge wiring (IDE chrome)
    const elBuildBadge = document.getElementById('ge-build-badge');
    const elToolMode = document.getElementById('ge-tool-mode');
    const elTreeCoins = document.getElementById('ge-tree-coins');
    const elTreeHazards = document.getElementById('ge-tree-hazards');
    const elTreeCount = document.getElementById('ge-tree-count');

    function syncIdeChrome() {
      const painting = state.inspTab === 'build' && (state.genre === 'platformer' || state.genre === 'maze');
      if (elBuildBadge) {
        elBuildBadge.textContent = painting ? 'PAINT MODE' : 'PLAY MODE';
        elBuildBadge.style.color = painting ? '#fbbf24' : '#6ee7b7';
      }
      if (elToolMode) elToolMode.textContent = painting ? 'ACTIVE' : '';
      if (elTreeCoins) elTreeCoins.textContent = `×${state.coins.filter((c) => !c.got).length}`;
      if (elTreeHazards) elTreeHazards.textContent = `×${state.hazards.length + state.enemies.filter((e) => e.alive !== false).length}`;
      if (elTreeCount) elTreeCount.textContent = String(4 + (state.goal ? 1 : 0) + (state.movingPlat ? 1 : 0));
    }

    document.querySelectorAll('[data-tree-insp]').forEach((row) => {
      row.addEventListener('click', () => {
        document.querySelectorAll('.ge-tree-row').forEach((r) => r.classList.toggle('is-selected', r === row));
        setInspectorTab(row.dataset.treeInsp);
        syncIdeChrome();
      });
    });

    document.querySelectorAll('.ge-brush-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.genre === 'platformer' || state.genre === 'maze') {
          setInspectorTab('build');
          syncIdeChrome();
        }
      });
    });

    const origSetInsp = setInspectorTab;
    setInspectorTab = (tabId) => { origSetInsp(tabId); syncIdeChrome(); };

    const origUpdateHud = updateHud;
    updateHud = () => { origUpdateHud(); syncIdeChrome(); };

    syncSlotUi();
    syncIdeChrome();

    document.getElementById('ge-btn-export-html').addEventListener('click', exportPlayableHtml);

    // Canvas pointer (build paint OR catch drag)
    canvas.addEventListener('pointerdown', (e) => {
      audio.unlock();
      canvas.focus({ preventScroll: true });
      if (state.inspTab === 'build' && (state.genre === 'platformer' || state.genre === 'maze')) {
        state.painting = true;
        paintAtClient(e.clientX, e.clientY);
      } else if (state.genre === 'catch' && state.player) {
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
        const ox = (rect.width - WORLD_W * scale) / 2;
        const wx = (e.clientX - rect.left - ox) / scale;
        state.player.x = clamp(wx - state.player.w / 2, 0, WORLD_W - state.player.w);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (state.painting) {
        paintAtClient(e.clientX, e.clientY);
      } else if (e.buttons === 1 && state.genre === 'catch' && state.player) {
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / WORLD_W, rect.height / WORLD_H);
        const ox = (rect.width - WORLD_W * scale) / 2;
        const wx = (e.clientX - rect.left - ox) / scale;
        state.player.x = clamp(wx - state.player.w / 2, 0, WORLD_W - state.player.w);
      }
    });
    window.addEventListener('pointerup', () => { state.painting = false; });

    // Keyboard controls (only prevent scrolling when focused on studio)
    const mapKey = (code, down) => {
      if (code === 'ArrowLeft' || code === 'KeyA') keys.left = down;
      else if (code === 'ArrowRight' || code === 'KeyD') keys.right = down;
      else if (code === 'ArrowUp' || code === 'KeyW') keys.up = down;
      else if (code === 'ArrowDown' || code === 'KeyS') keys.down = down;
      else if (code === 'Space') {
        if (down && !keys.action) keys.actionJust = true;
        keys.action = down;
      }
    };

    const studioEl = document.getElementById('engine-studio-primary');
    window.addEventListener('keydown', (e) => {
      const inStudio = studioEl.contains(document.activeElement);
      const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '');
      if (typing) return;
      if (inStudio && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
        audio.unlock();
        mapKey(e.code, true);
      } else if (inStudio && e.code === 'KeyR') {
        resetEntities();
      }
    });
    window.addEventListener('keyup', (e) => mapKey(e.code, false));

    // Touch buttons
    document.querySelectorAll('[data-touch-key]').forEach((btn) => {
      const k = btn.dataset.touchKey;
      const set = (on) => {
        btn.classList.toggle('is-down', on);
        if (k === 'action' && on && !keys.action) keys.actionJust = true;
        keys[k] = on;
        if (on) audio.unlock();
      };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
      btn.addEventListener('pointerup', () => set(false));
      btn.addEventListener('pointerleave', () => set(false));
      btn.addEventListener('pointercancel', () => set(false));
    });

    // Resize sync
    window.addEventListener('creation-app-resize', () => { sizer.resize(); render(); });

    // Start
    syncControlVisibility();
    resetEntities();
    syncCodeMirror();

    window.SimKit.loop((dt) => {
      if (state.running) stepSimulation(dt, false);
      render();
    }, { el: canvas, maxDt: 0.05 });
  }

  // -------------------------------------------------------------------------
  // Grade-Band Pathway Tabs
  // -------------------------------------------------------------------------
  function initGradeBands() {
    const tabs = [...document.querySelectorAll('.ge-band-tab')];
    const panels = [...document.querySelectorAll('.ge-band-panel')];
    if (!tabs.length) return;

    function select(id) {
      tabs.forEach((t) => {
        const active = t.dataset.band === id;
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      panels.forEach((p) => { p.hidden = p.id !== 'ge-band-' + id; });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => select(tab.dataset.band));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next = e.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
        tabs[next].focus();
        select(tabs[next].dataset.band);
      });
    });

    document.querySelectorAll('[data-filter-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sel = document.getElementById('ef-grade');
        if (sel) {
          sel.value = btn.dataset.filterGrade;
          sel.dispatchEvent(new Event('change'));
        }
        document.getElementById('engine-finder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  // -------------------------------------------------------------------------
  // Interactive Engine Finder
  // -------------------------------------------------------------------------
  function initEngineFinder() {
    const grid = document.getElementById('ef-grid');
    const meta = document.getElementById('ef-meta');
    if (!grid) return;

    const fGrade = document.getElementById('ef-grade');
    const fLevel = document.getElementById('ef-level');
    const fDevice = document.getElementById('ef-device');
    const fGenre = document.getElementById('ef-genre');

    function render() {
      const g = fGrade.value;
      const lv = fLevel.value;
      const dv = fDevice.value;
      const gn = fGenre.value;

      const scored = ENGINES.map((eng) => {
        let score = 0;
        let hits = 0;
        let req = 0;
        if (g !== 'all') { req++; if (eng.grades.includes(g)) { score += 3; hits++; } }
        if (lv !== 'all') { req++; if (eng.level.includes(lv)) { score += 3; hits++; } }
        if (dv !== 'all') { req++; if (eng.devices.includes(dv)) { score += 2; hits++; } }
        if (gn !== 'all') { req++; if (eng.genres.includes(gn)) { score += 2; hits++; } }
        return { eng, score, hits, req, perfect: req === 0 || hits === req };
      })
        .filter((x) => x.req === 0 || x.hits > 0)
        .sort((a, b) => b.score - a.score || b.hits - a.hits);

      const topCount = scored.filter((x) => x.perfect).length;
      meta.textContent = reqText(scored.length, topCount, g !== 'all' || lv !== 'all' || dv !== 'all' || gn !== 'all');

      grid.innerHTML = scored.slice(0, 9).map(({ eng, perfect, req }) => {
        const badge = req === 0 ? eng.cost : (perfect ? '★ Top match' : 'Good fit');
        const linkAttr = eng.link.startsWith('http') ? ' target="_blank" rel="noopener"' : '';
        return `
          <article class="ge-engine-card${perfect && req > 0 ? ' is-top' : ''}">
            <div class="ge-engine-head">
              <h3>${escHtml(eng.name)}</h3>
              <span class="ge-match-badge">${escHtml(badge)}</span>
            </div>
            <div class="ge-eng-meta">${escHtml(eng.lang)} · ${escHtml(eng.setup)} · ${escHtml(eng.cost)}</div>
            <p>${escHtml(eng.summary)}</p>
            <div class="ge-eng-watch"><strong>Watch out:</strong> ${escHtml(eng.watch)}</div>
            <div class="ge-eng-tags">
              ${eng.grades.map((gr) => `<span class="ge-tag">${escHtml(gradeLabel(gr))}</span>`).join('')}
            </div>
            <a class="ge-eng-link" href="${escHtml(eng.link)}"${linkAttr}>${escHtml(eng.linkLabel)} →</a>
          </article>`;
      }).join('');
    }

    function reqText(shown, top, filtered) {
      if (!filtered) return `Showing ${Math.min(shown, 9)} of ${ENGINES.length} K–12 2D game tools — pick filters above to narrow down your match.`;
      if (!shown) return 'No exact match found. Try broadening the Device or Coding Level filter.';
      return `Found ${shown} matching tool${shown === 1 ? '' : 's'} (${top} exact match${top === 1 ? '' : 'es'}). Showing top picks first.`;
    }

    function gradeLabel(code) {
      return { k2: 'K–2', g35: '3–5', g68: '6–8', g912: '9–12' }[code] || code;
    }

    [fGrade, fLevel, fDevice, fGenre].forEach((el) => el.addEventListener('change', render));
    render();
  }

  // -------------------------------------------------------------------------
  // Lesson Code Comparison Tabs & Side Panel Tabs
  // -------------------------------------------------------------------------
  function initCodeTabs() {
    const tabs = [...document.querySelectorAll('.code-tab')];
    const panes = [...document.querySelectorAll('.code-pane')];
    if (!tabs.length) return;

    function activate(tab) {
      const target = tab.dataset.codeTarget;
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panes.forEach((p) => {
        const on = p.id === target;
        p.classList.toggle('active', on);
        p.hidden = !on;
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next = e.key === 'ArrowRight' ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
        tabs[next].focus();
        activate(tabs[next]);
      });
    });

    document.querySelectorAll('.code-copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-block')?.querySelector('pre');
        if (!pre) return;
        navigator.clipboard?.writeText(pre.textContent || '').then(() => {
          btn.textContent = '✓ Copied';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
        }).catch(() => {});
      });
    });

    document.querySelectorAll('.ll-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.ll-tab').forEach((t) => t.setAttribute('aria-selected', 'false'));
        document.querySelectorAll('.ll-pane').forEach((p) => p.classList.remove('ll-active'));
        tab.setAttribute('aria-selected', 'true');
        document.getElementById(tab.dataset.pane)?.classList.add('ll-active');
      });
    });
  }

  initStudio();
  initGradeBands();
  initEngineFinder();
  initCodeTabs();
})();

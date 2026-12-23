(() => {
  'use strict';

  const root = document.querySelector('#pleistocene-reserve');
  if (!root) return;

  const $ = sel => root.querySelector(sel);
  const canvas = $('#pr-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  const scriptUrl = document.currentScript ? document.currentScript.src : location.href;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Logical map dimensions (95 x 60 m at 12 units/m) and HUD space (960 x 600)
  const UNITS = 12;
  const W = 95 * UNITS; // 1140
  const H = 60 * UNITS; // 720
  const COLS = Math.ceil(W / 64);
  const ROWS = Math.ceil(H / 64);
  const MAP_SCALE = Math.min(960 / W, 600 / H);
  const MARGIN = (960 - W * MAP_SCALE) / 2;

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const nearest = (pt, list) => list.reduce((a, b) => (dist(a, pt) < dist(b, pt) ? a : b));

  // Geography: Northern Glacier Edge, Meltwater River, Kettle Ponds & Spring
  let meltdownRisk = 18;
  let meltdownFlood = 0; // 0..1 during Great Meltdown disaster animation
  const glacierY = x => 72 + 12 * Math.sin(x / 145) + 7 * Math.cos(x / 63) - Math.max(0, meltdownRisk - 65) * 0.35;
  const riverX = y => W - 135 + 42 * Math.sin(y / 118) + 18 * Math.sin(y / 54);
  const pools = [
    { x: 315, y: 215, r: 42, spring: false },
    { x: 525, y: 492, r: 48, spring: false },
    { x: 665, y: 632, r: 38, spring: true }
  ];

  // Climate Eras: 420 model days (14 months of 30 days) from 21.0 ka to 11.7 ka
  const TOTAL_DAYS = 420;
  const ERAS = [
    { maxDay: 90, name: 'Last Glacial Maximum', kaStart: 21.0, kaEnd: 18.0, warm: 0.08, shrubRate: 0.14, hazardEvery: 26, dryFactor: 0.25 },
    { maxDay: 195, name: 'Early Deglaciation', kaStart: 18.0, kaEnd: 14.7, warm: 0.22, shrubRate: 0.28, hazardEvery: 20, dryFactor: 0.40 },
    { maxDay: 300, name: 'Bølling–Allerød Warm Pulse', kaStart: 14.7, kaEnd: 12.9, warm: 0.46, shrubRate: 0.42, hazardEvery: 14, dryFactor: 0.65 },
    { maxDay: 420, name: 'Younger Dryas Swing', kaStart: 12.9, kaEnd: 11.7, warm: 0.28, shrubRate: 0.30, hazardEvery: 17, dryFactor: 0.45 }
  ];

  function getEra(d) {
    const clamped = Math.min(d, TOTAL_DAYS - 1);
    let prevMax = 0;
    for (const era of ERAS) {
      if (clamped < era.maxDay) {
        const t = (clamped - prevMax) / (era.maxDay - prevMax);
        const ka = era.kaStart + (era.kaEnd - era.kaStart) * t;
        return { ...era, ka, progress: t };
      }
      prevMax = era.maxDay;
    }
    return { ...ERAS[ERAS.length - 1], ka: 11.7, progress: 1 };
  }

  function hasWater(pool, eraWarm) {
    return pool.spring || eraWarm < 0.40;
  }

  const permanent = p => Math.min(riverX(p.y) - p.x - 32, p.y - glacierY(p.x) - 22);

  function bank(p, eraWarm) {
    let q = { x: riverX(p.y) - 38, y: p.y };
    for (const pool of pools) {
      if (hasWater(pool, eraWarm)) {
        const d = dist(p, pool) || 1;
        if (d - pool.r < dist(p, q)) {
          q = {
            x: pool.x + (p.x - pool.x) * (pool.r + 6) / d,
            y: pool.y + (p.y - pool.y) * (pool.r + 6) / d
          };
        }
      }
    }
    return q;
  }

  // Deterministic plot layout (~185 plots across the steppe valley)
  let seedRng = 419;
  const rand01 = () => ((seedRng = (Math.imul(seedRng, 1664525) + 1013904223) >>> 0) / 4294967296);

  const plots = [];
  const campBase = { x: W - 268, y: 312 };
  while (plots.length < 185) {
    const x = 34 + rand01() * (W - 190);
    const y = 108 + rand01() * (H - 140);
    const p = { x, y };
    if (y - glacierY(x) < 28) continue;
    if (riverX(y) - x < 54) continue;
    if (pools.some(q => dist(p, q) < q.r + 16)) continue;
    if (dist(p, campBase) < 42) continue;
    if (plots.some(q => dist(p, q) < 36)) continue;
    plots.push({
      x,
      y,
      i: plots.length,
      rock: rand01() < 0.14 && y > 155,
      grass: 58,
      shrub: 18,
      soil: 86,
      frost: 84,
      hazard: ''
    });
  }

  const rocks = plots.filter(p => p.rock);
  const barriers = [
    ...rocks.map(p => ({ x: p.x, y: p.y + 3, r: 16 })),
    { x: campBase.x, y: campBase.y, r: 28 }
  ];

  const overlaps = (x, y, b, r) => (x - b.x) ** 2 + (y - b.y) ** 2 < (b.r + r) ** 2;
  const nearby = Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = (i % COLS) * 64 + 32;
    const y = Math.floor(i / COLS) * 64 + 32;
    return barriers.filter(b => Math.abs(b.x - x) < b.r + 65 && Math.abs(b.y - y) < b.r + 65);
  });

  // 9 Pleistocene Species
  const SPECIES = [
    { id: 0, name: 'Woolly Mammoth', guild: 'herb', biomass: 3.4, speed: 24, size: 1.05, note: 'Keystone grazer: knocks down dark shrubs and compacts snow to insulate permafrost.' },
    { id: 1, name: 'Steppe Musk Ox', guild: 'herb', biomass: 1.6, size: 0.72, speed: 25, note: 'Cold-adapted bulk grazer forming protective herds on open mammoth steppe.' },
    { id: 2, name: 'Irish Elk', guild: 'herb', biomass: 1.8, size: 0.88, speed: 30, note: 'Giant antlered browser-grazer balancing tall steppe grasses and woody shoots.' },
    { id: 3, name: 'Giant Ground Sloth', guild: 'herb', biomass: 2.2, size: 0.90, speed: 20, note: 'Heavy woody browser that suppresses dark boreal shrub expansion.' },
    { id: 4, name: 'Steppe Horse', guild: 'herb', biomass: 1.3, size: 0.74, speed: 35, note: 'Fast open-steppe grazer that moves briskly when predators patrol.' },
    { id: 5, name: 'Saber-tooth Cat', guild: 'pred', biomass: 2.1, size: 0.74, speed: 36, note: 'Apex ambush predator: keeps grazer herds moving and prevents overgrazing.' },
    { id: 6, name: 'Steppe Wolf', guild: 'pred', biomass: 1.3, size: 0.56, speed: 38, note: 'Agile pack hunter regulating fast steppe grazers and generating carrion.' },
    { id: 7, name: 'Short-faced Bear', guild: 'pred', biomass: 2.3, size: 0.86, speed: 28, note: 'Towering valley omnivore and scavenger patrolling river corridors.' },
    { id: 8, name: 'Teratorn Condor', guild: 'scav', biomass: 0.0, size: 0.70, speed: 52, note: 'Soaring Pleistocene scavenger circling over carrion and recycling soil nutrients.' }
  ];

  // Visual traces & effects
  const TRACK_LIMIT = 768;
  const RING_LIMIT = 48;
  const traces = { time: 0, steps: [], rings: [], fx: [], stepIndex: 0, ringIndex: 0 };
  const tufts = plots.flatMap(p =>
    Array.from({ length: 8 }, (_, i) => {
      const ang = i * 2.39996 + p.i;
      const rad = 9 * Math.sqrt(i + 0.3);
      return {
        p,
        x: p.x + rad * Math.cos(ang),
        y: p.y + rad * Math.sin(ang),
        angle: ang,
        pressed: -Infinity,
        lean: 0,
        height: 0.06 + 0.045 * Math.sin(ang) ** 2
      };
    }).filter(b => permanent(b) > 6 && !pools.some(q => dist(q, b) < q.r + 5))
  );
  const grassBins = Array.from({ length: COLS * ROWS }, (_, i) =>
    tufts.filter(b => Math.abs(b.x - ((i % COLS) * 64 + 32)) < 46 && Math.abs(b.y - (Math.floor(i / COLS) * 64 + 32)) < 46)
  );

  // State
  let days = 0;
  let elapsed = 0;
  let speed = 1;
  let resumeSpeed = 1;
  let previous = 0;
  let skyTime = 10;
  let lighting = 0;
  let flat = false;
  let ecoMap = false;
  let tool = 0;
  let energy = 18;
  let mode = 'playing'; // 'playing' | 'disaster' | 'gameover' | 'victory'
  let endless = false;
  let disasterTimer = 0;
  let selectedPlot = null;
  let following = null;
  let drag = null;
  let beacon = null; // { x, y, ttl }
  let carrion = { x: 260, y: 270, food: 0.8 };
  let animals = [];
  let nextAnimalId = 1;
  let herds = [];
  let icebergs = [];
  let reserve3D = null;
  let paintedEra = -1;

  // Metrics & history
  let stats = {
    grass: 60,
    herbBio: 55,
    predBio: 50,
    permafrost: 78,
    albedo: 64,
    permafrostTemp: -4.2,
    balancedCount: 4,
    driver: 'Balanced ecosystem',
    peakRisk: 18
  };

  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 1920;
  groundCanvas.height = 1200;

  function clearAt(a, x, y) {
    const r = a.r;
    if (x < r + 8 || y < glacierY(x) + r + 8 || y > H - r - 8 || x > riverX(y) - 34 - r * 1.15) return false;
    const era = getEra(days);
    for (const pool of pools) {
      if (hasWater(pool, era.warm) && overlaps(x, y, pool, r)) return false;
    }
    const bin = nearby[(x >> 6) + COLS * (y >> 6)];
    if (bin) {
      for (const b of bin) if (overlaps(x, y, b, r)) return false;
    }
    for (const b of animals) {
      if (b !== a && b.k !== 8 && Math.abs(x - b.x) < r + b.r && overlaps(x, y, b, r)) return false;
    }
    return true;
  }

  function settle(a) {
    if (a.k === 8 || clearAt(a, a.x, a.y)) return;
    for (let i = 1; i < 4000; i++) {
      const ang = i * 2.39996323 + a.id;
      const rad = 6 * Math.sqrt(i);
      const x = clamp(a.x + rad * Math.cos(ang), 40, W - 180);
      const y = clamp(a.y + rad * Math.sin(ang), 115, H - 35);
      if (clearAt(a, x, y)) {
        a.x = x;
        a.y = y;
        a.vx = 0;
        a.vy = 0;
        return;
      }
    }
  }

  function spawnAnimal(k, x, y, opts = {}) {
    const spec = SPECIES[k];
    const young = Boolean(opts.young);
    const a = {
      id: nextAnimalId++,
      k,
      x,
      y,
      r: (k === 0 ? 25 : k === 3 ? 21 : k === 2 ? 20 : 17) * (young ? 0.72 : 1),
      vx: 0,
      vy: 0,
      heading: (nextAnimalId * 1.7) % (Math.PI * 2),
      flip: false,
      young,
      male: opts.male ?? (nextAnimalId % 3 === 0),
      herdKey: opts.herdKey ?? null,
      group: null,
      mother: null,
      offspring: null,
      energy: opts.energy ?? 76,
      thirst: opts.thirst ?? 18,
      fear: 0,
      alert: 0,
      alarmCooldown: 0,
      think: 0,
      mode: k === 8 ? 'Circling' : 'Foraging',
      p: { x, y },
      height: k === 8 ? 0.55 : 0,
      side: nextAnimalId % 2 ? 1 : -1,
      blocked: 0,
      last: { x, y },
      signal: null,
      threat: null,
      huntCooldown: 12 + (nextAnimalId % 8)
    };
    settle(a);
    animals.push(a);
    return a;
  }

  function rebuildHerds() {
    herds = [];
    for (const a of animals) {
      a.group = null;
      a.mother = null;
      a.offspring = null;
    }
    const keys = new Set(animals.filter(a => a.herdKey !== null).map(a => a.herdKey));
    for (const key of keys) {
      const members = animals.filter(a => a.herdKey === key);
      if (members.length < 2) continue;
      const mother = members.find(m => !m.young && !m.male) || members[0];
      const young = members.find(m => m.young) || null;
      const herd = { key, members, mother, young, leader: mother, goal: mother.p };
      if (young && mother !== young) {
        mother.offspring = young;
        young.mother = mother;
      }
      for (const m of members) m.group = herd;
      herds.push(herd);
    }
  }

  function populateInitial() {
    animals = [];
    nextAnimalId = 1;
    const starter = [
      // Woolly Mammoths (herd 1)
      [0, 340, 250, 1, false], [0, 376, 268, 1, false], [0, 355, 290, 1, true],
      // Woolly Mammoths (herd 2)
      [0, 620, 420, 2, false], [0, 650, 445, 2, true],
      // Steppe Musk Oxen
      [1, 210, 360, 3, false], [1, 245, 385, 3, false], [1, 222, 412, 3, true],
      // Irish Elk
      [2, 460, 195, 4, false], [2, 495, 218, 4, false],
      // Giant Ground Sloth
      [3, 710, 250, null, false],
      // Steppe Horses
      [4, 480, 560, 5, false], [4, 520, 575, 5, false], [4, 496, 602, 5, true],
      // Predators: Saber-tooth, Steppe Wolves, Short-faced Bear
      [5, 195, 535, null, false],
      [6, 610, 175, 6, false], [6, 645, 192, 6, false],
      [7, 795, 495, null, false],
      // Teratorn Condor
      [8, 280, 280, null, false]
    ];
    for (const [k, x, y, herdKey, young] of starter) {
      spawnAnimal(k, x, y, { herdKey, young });
    }
    rebuildHerds();
  }

  function addFx(x, y, color, radius = 64) {
    traces.fx.push({ x, y, color, radius, time: traces.time, duration: 1.1 });
  }

  function resetTraces() {
    traces.time = 0;
    traces.stepIndex = 0;
    traces.ringIndex = 0;
    traces.steps.length = 0;
    traces.rings.length = 0;
    traces.fx.length = 0;
    for (const b of tufts) b.pressed = -Infinity;
  }

  function start() {
    days = 0;
    elapsed = 0;
    speed = 1;
    resumeSpeed = 1;
    previous = 0;
    skyTime = 10;
    lighting = 0;
    tool = 0;
    energy = 18;
    meltdownRisk = 18;
    meltdownFlood = 0;
    mode = 'playing';
    endless = false;
    disasterTimer = 0;
    following = null;
    drag = null;
    beacon = null;
    icebergs = [];
    carrion = { x: 260, y: 270, food: 0.75 };
    for (const p of plots) {
      p.grass = 54 + ((p.i * 19) % 24);
      p.shrub = 16 + ((p.i * 11) % 16);
      p.soil = 86;
      p.frost = 84;
      p.hazard = '';
    }
    // Start with one mild thaw slump so the player immediately sees how alerts work
    const starterHazard = plots.find(p => p.y < 230 && p.x > 250 && p.x < 650) || plots[0];
    starterHazard.hazard = 'Thaw slump';
    starterHazard.frost = 44;
    selectedPlot = starterHazard;

    resetTraces();
    populateInitial();
    computeMetrics();
    stats.peakRisk = meltdownRisk;
    paintedEra = -1;
    $('#pr-outcome').hidden = true;
    $('#pr-social').hidden = true;
    reserve3D?.home();
    updateUI('Protect permafrost by keeping Steppe Grass, Megaherbivores, Predators, and Shrubs in balance.');
  }

  function computeMetrics() {
    const n = plots.length || 1;
    const avgGrass = plots.reduce((s, p) => s + p.grass, 0) / n;
    const avgShrub = plots.reduce((s, p) => s + p.shrub, 0) / n;
    const avgFrost = plots.reduce((s, p) => s + p.frost, 0) / n;
    const avgSoil = plots.reduce((s, p) => s + p.soil, 0) / n;

    let herbRaw = 0;
    let predRaw = 0;
    for (const a of animals) {
      const spec = SPECIES[a.k];
      const w = spec.biomass * (a.young ? 0.65 : 1);
      if (spec.guild === 'herb') herbRaw += w;
      else if (spec.guild === 'pred') predRaw += w;
    }
    // Target healthy herbivore raw biomass ~24 (index ~58%), predator ~7.5 (index ~52%)
    const herbBio = clamp((herbRaw / 41) * 100, 0, 100);
    const predBio = clamp((predRaw / 14.5) * 100, 0, 100);
    const hazards = plots.filter(p => p.hazard).length;
    const permafrost = clamp(avgFrost * 0.62 + (100 - avgShrub) * 0.28 + avgSoil * 0.10 - hazards * 3.5, 0, 100);
    const albedo = clamp(24 + avgGrass * 0.44 + permafrost * 0.24 - avgShrub * 0.34, 8, 92);

    const inBand = (val, lo, hi) => val >= lo && val <= hi;
    const okGrass = inBand(avgGrass, 45, 82);
    const okHerb = inBand(herbBio, 40, 78);
    const okPred = inBand(predBio, 35, 75);
    const okFrost = permafrost >= 50;
    const balancedCount = [okGrass, okHerb, okPred, okFrost].filter(Boolean).length;

    let driver = 'Ecosystem balanced — permafrost cooling';
    if (hazards >= 3) driver = `${hazards} active thaw/methane sites bleeding heat`;
    else if (avgShrub > 42 || permafrost < 50) driver = 'Dark boreal shrubs absorbing sunlight & thawing permafrost';
    else if (avgGrass < 45) driver = herbBio > 78 ? 'Overgrazing stripping reflective steppe grass' : 'Steppe grass depleted — seed steppe or guide herds';
    else if (herbBio < 40) driver = 'Too few megaherbivores to trample snow & clear brush';
    else if (herbBio > 78) driver = 'Herbivore boom threatening steppe grass cover';
    else if (predBio < 35) driver = 'Predator crash — herds clustering & overgrazing';
    else if (predBio > 75) driver = 'Too many predators stressing grazer herds';

    const temp = (-6.2 + (meltdownRisk / 100) * 8.4).toFixed(1);
    stats = {
      grass: avgGrass,
      shrub: avgShrub,
      herbBio,
      predBio,
      permafrost,
      albedo,
      permafrostTemp: Number(temp),
      balancedCount,
      hazards,
      driver,
      peakRisk: Math.max(stats.peakRisk || 0, meltdownRisk)
    };
  }

  function warnNeighbors(witness, danger) {
    if (witness.alarmCooldown > 0) return;
    witness.alarmCooldown = 4;
    for (const b of animals) {
      if (b === witness || SPECIES[b.k].guild !== 'herb') continue;
      if (dist(witness, b) > 140) continue;
      b.alert = 1.8;
      b.fear = Math.max(b.fear, 36);
      b.signal = witness;
      b.threat = { x: danger.x, y: danger.y };
    }
  }

  function decideAnimal(a) {
    const era = getEra(days);
    const spec = SPECIES[a.k];
    if (a.k === 8) {
      // Teratorn Condor circles over carrion or patrols valley
      a.mode = carrion.food > 0.05 ? 'Scavenging' : 'Circling';
      a.p = carrion.food > 0.05 ? carrion : campBase;
      return;
    }

    const shore = bank(a, era.warm);
    if (a.thirst > 66 || (a.mode === 'Seeking water' && a.thirst > 14)) {
      a.mode = 'Seeking water';
      a.p = shore;
      return;
    }

    if (spec.guild === 'pred') {
      const prey = animals.filter(b => SPECIES[b.k].guild === 'herb');
      if (a.k === 7 && carrion.food > 0.25 && a.energy < 70) {
        a.mode = 'Scavenging';
        a.p = carrion;
        return;
      }
      if (prey.length && (a.energy < 65 || a.huntCooldown <= 0)) {
        const target = nearest(a, prey);
        a.mode = 'Stalking';
        a.p = target;
        return;
      }
      a.mode = 'Patrolling';
      a.p = plots[(Math.floor(days / 3) * 17 + a.id * 11) % plots.length];
      return;
    }

    // Herbivore herd cohesion
    if (a.group && a.fear < 25) {
      const partner = a.mother || a.offspring;
      if (partner && dist(a, partner) > (a.young ? 80 : 145)) {
        a.mode = a.young ? 'Following mother' : 'Tending calf';
        a.p = partner;
        return;
      }
    }

    // Migration beacon attraction
    if (beacon && dist(a, beacon) < 420 && a.energy > 28) {
      const nearbyPlots = plots.filter(p => dist(p, beacon) < 120);
      if (nearbyPlots.length) {
        a.mode = 'Migrating to beacon';
        a.p = nearbyPlots[a.id % nearbyPlots.length];
        return;
      }
    }

    if (a.energy > 86 && a.fear < 15) {
      a.mode = 'Resting';
      a.p = { x: a.x, y: a.y };
      return;
    }

    // Forage choice: Mammoth & Sloth seek shrubby plots too; grazers seek high grass
    let best = -Infinity;
    let choice = plots[0];
    const shrubLover = a.k === 0 || a.k === 3;
    for (const p of plots) {
      const d = dist(a, p);
      const crowd = animals.filter(b => b !== a && b.p === p).length;
      const foodVal = shrubLover ? p.grass * 0.65 + p.shrub * 0.95 : p.grass * 1.05;
      const score = foodVal - d * 0.22 - crowd * 15 - (p.hazard ? 18 : 0);
      if (score > best) {
        best = score;
        choice = p;
      }
    }
    a.mode = shrubLover && choice.shrub > choice.grass ? 'Browsing' : 'Foraging';
    a.p = choice;
  }

  function stepAnimals(dt) {
    if (dt > 0.05) {
      for (let left = dt; left > 1e-6; left -= 0.05) stepAnimals(Math.min(0.05, left));
      return;
    }
    traces.time += dt;

    // Update FX rings & beacon
    traces.fx = traces.fx.filter(f => traces.time - f.time < f.duration);

    const era = getEra(days);
    for (const a of animals) {
      if (a.k === 8) {
        const ang = traces.time * 0.62 + a.id;
        const target = carrion.food > 0.05 ? carrion : { x: W * 0.42, y: H * 0.48 };
        const rad = carrion.food > 0.05 ? 36 + 32 * Math.sin(traces.time * 0.4) : 135;
        const tx = target.x + Math.cos(ang) * rad;
        const ty = target.y + Math.sin(ang) * rad * 0.62;
        const frac = Math.min(1, dt * 1.6);
        a.x += (tx - a.x) * frac;
        a.y += (ty - a.y) * frac;
        a.heading = -ang - Math.PI / 2;
        a.height = carrion.food > 0.05 ? 0.16 + 0.18 * Math.abs(Math.sin(traces.time * 0.5)) : 0.62;
        a.mode = carrion.food > 0.05 && dist(a, carrion) < 48 ? 'Scavenging' : 'Circling';
        if (a.mode === 'Scavenging') carrion.food = Math.max(0, carrion.food - dt * 0.08);
        continue;
      }

      const spec = SPECIES[a.k];
      a.thirst = clamp(a.thirst + dt * (0.9 + era.warm * 1.1), 0, 100);
      a.energy = clamp(a.energy - dt * (a.mode === 'Fleeing' ? 2.1 : 0.8), 0, 100);
      a.fear = Math.max(0, a.fear - 15 * dt);
      a.alert = Math.max(0, a.alert - dt);
      a.alarmCooldown = Math.max(0, a.alarmCooldown - dt);
      a.huntCooldown = Math.max(0, a.huntCooldown - dt);
      a.think -= dt;

      // Predator proximity check for herbivores
      if (spec.guild === 'herb') {
        let threat = null;
        for (const p of animals) {
          if (SPECIES[p.k].guild === 'pred' && dist(a, p) < 88) {
            threat = p;
            break;
          }
        }
        if (threat) {
          warnNeighbors(a, threat);
          const d = dist(a, threat) || 1;
          a.fear = Math.min(100, a.fear + 75 * dt);
          a.mode = 'Fleeing';
          a.p = { x: a.x + 110 * (a.x - threat.x) / d, y: a.y + 110 * (a.y - threat.y) / d };
          a.think = 0.55;
        }
      }

      if (a.think <= 0) {
        decideAnimal(a);
        a.think = 1.1 + (a.id % 5) * 0.16;
      }

      // Drinking
      const shore = bank(a, era.warm);
      if (a.mode === 'Seeking water' && dist(a, shore) < a.r + 14) {
        a.thirst = 0;
        a.mode = 'Drinking';
        a.think = 0.7;
        traces.rings[traces.ringIndex++ % RING_LIMIT] = { x: shore.x + 8, y: shore.y, time: traces.time };
      }

      // Feeding / Trampling / Hunting
      if (spec.guild === 'herb' && a.p && typeof a.p.grass === 'number' && dist(a, a.p) < 38 && a.mode !== 'Fleeing' && a.mode !== 'Seeking water') {
        const bite = Math.min(a.p.grass, dt * (a.k === 0 ? 1.55 : a.k === 1 ? 1.15 : 0.85));
        a.p.grass = Math.max(0, a.p.grass - bite);
        a.energy = Math.min(100, a.energy + bite * 6.5);
        // Mammoths & Ground Sloths trample/browse dark shrubs & compact snow into permafrost!
        if (a.k === 0 || a.k === 3) {
          a.p.shrub = Math.max(0, a.p.shrub - dt * (a.k === 0 ? 1.8 : 2.3));
          if (a.k === 0) a.p.frost = Math.min(100, a.p.frost + dt * 0.9);
        } else if (a.k === 2) {
          a.p.shrub = Math.max(0, a.p.shrub - dt * 0.9);
        }
        a.mode = a.p.shrub > a.p.grass && (a.k === 0 || a.k === 3) ? 'Browsing' : 'Grazing';
      } else if (spec.guild === 'pred' && a.mode === 'Stalking' && a.p && dist(a, a.p) < a.r + (a.p.r || 16) + 12) {
        // Predator scatters prey and culls excess herbivores when population exceeds 15
        const herbs = animals.filter(b => SPECIES[b.k].guild === 'herb');
        if (herbs.length > 15 && a.huntCooldown <= 0 && a.p.k !== undefined) {
          const victim = a.p;
          if (following === victim) following = a;
          animals = animals.filter(b => b !== victim);
          rebuildHerds();
          carrion = { x: victim.x, y: victim.y, food: 1.0 };
          addFx(victim.x, victim.y, '#e15f32', 42);
          a.energy = Math.min(100, a.energy + 38);
          a.huntCooldown = 16;
          a.mode = 'Feeding';
        } else {
          a.energy = Math.min(100, a.energy + 18);
          a.huntCooldown = 9;
          a.mode = 'Patrolling';
        }
      }

      // Movement
      const stop = a.mode === 'Resting' || a.mode === 'Drinking' || a.mode === 'Grazing' || a.mode === 'Browsing';
      const target = a.p || a;
      const gap = dist(a, target) || 0.001;
      const baseSpd = a.mode === 'Fleeing' ? spec.speed * 1.45 : a.mode === 'Stalking' ? spec.speed * 1.15 : spec.speed;
      const pace = stop ? 0 : Math.min(gap * 4, baseSpd);
      let vx = ((target.x - a.x) / gap) * pace;
      let vy = ((target.y - a.y) / gap) * pace;

      for (const b of animals) {
        if (b === a || b.k === 8) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const near = a.r + b.r + 8;
        if (dx * dx + dy * dy < near * near) {
          const len = Math.hypot(dx, dy) || 1;
          const push = ((near - len) * 0.8) / len;
          vx += dx * push;
          vy += dy * push;
        }
      }

      const blend = 1 - Math.exp(-dt * 5);
      a.vx += (vx - a.vx) * blend;
      a.vy += (vy - a.vy) * blend;
      const spd = Math.min(48, Math.hypot(a.vx, a.vy));
      const desired = Math.atan2(a.vy, a.vx);
      const lastX = a.x;
      const lastY = a.y;
      let moved = false;

      if (spd > 0.5) {
        for (const offset of [0, 0.55, -0.55, 1.15, -1.15, 1.7, -1.7]) {
          const ang = desired + offset * a.side;
          const nx = a.x + Math.cos(ang) * spd * dt;
          const ny = a.y + Math.sin(ang) * spd * dt;
          if (!clearAt(a, nx, ny)) continue;
          a.x = nx;
          a.y = ny;
          moved = true;
          if (offset < 0) a.side *= -1;
          break;
        }
      }

      if (moved && spd > 4) {
        const delta = Math.atan2(lastY - a.y, a.x - lastX) - a.heading;
        a.heading += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) * blend, -dt * 3.6, dt * 3.6);
        a.flip = a.x < lastX;
        if (Math.random() < dt * 2.5) {
          traces.steps[traces.stepIndex++ % TRACK_LIMIT] = {
            x: a.x,
            y: a.y,
            size: spec.size,
            heading: a.heading,
            time: traces.time,
            duration: 5
          };
          for (const b of grassBins[(a.x >> 6) + COLS * (a.y >> 6)] || []) {
            if ((b.x - a.x) ** 2 + (b.y - a.y) ** 2 < 144) {
              b.pressed = traces.time;
              b.lean = a.heading;
            }
          }
        }
      }
    }
  }

  function advanceDay() {
    days++;
    const era = getEra(days);
    if (beacon) {
      beacon.ttl--;
      if (beacon.ttl <= 0) beacon = null;
    }

    // Periodic carrion supply for Condor & Bear
    if (days % 22 === 0) {
      const p = plots[(days * 7) % plots.length];
      carrion = { x: p.x, y: p.y, food: 0.9 };
    }

    // Update plots: grass, shrub encroachment, permafrost & hazards
    for (const p of plots) {
      const nearGrazers = animals.filter(a => SPECIES[a.k].guild === 'herb' && dist(a, p) < 42).length;
      const grassGrowth = (0.36 + (p.soil / 100) * 0.34) * (1 - p.shrub / 135) - era.warm * 0.25 - nearGrazers * 0.16;
      p.grass = clamp(p.grass + grassGrowth, 0, 100);

      // Shrubs expand when mammoth/sloth pressure is low and climate warms
      const shrubPush = era.shrubRate * (1 - nearGrazers * 0.35) - (stats.herbBio > 55 ? 0.12 : 0);
      p.shrub = clamp(p.shrub + shrubPush, 0, 100);

      // Permafrost frost decays under active hazards or dark shrub cover, recovers when albedo & grass are healthy
      const albedoLocal = (p.grass * 0.65 - p.shrub * 0.5) / 100;
      const frostDelta = albedoLocal * 0.45 - era.warm * 0.42 - (p.hazard ? 2.4 : 0);
      p.frost = clamp(p.frost + frostDelta, 0, 100);

      // Soil health
      const soilDelta = (p.grass > 35 ? 0.12 : -0.32) - (p.hazard ? 0.6 : 0);
      p.soil = clamp(p.soil + soilDelta, 0, 100);
    }

    // Spawn climate/thaw hazards periodically
    if (days % era.hazardEvery === 0) {
      const clean = plots.filter(p => !p.hazard);
      if (clean.length) {
        const candidate = clean[(days * 13 + Math.floor(meltdownRisk)) % clean.length];
        candidate.hazard = candidate.shrub > 45 ? 'Brush surge' : candidate.y < 230 ? 'Methane seep' : era.warm > 0.35 ? 'Thaw slump' : 'Erosion';
        candidate.frost = Math.max(10, candidate.frost - 20);
        addFx(candidate.x, candidate.y, '#d94826', 44);
      }
    }

    // Natural population births & starvation
    if (days % 15 === 0) {
      const herbs = animals.filter(a => SPECIES[a.k].guild === 'herb');
      const preds = animals.filter(a => SPECIES[a.k].guild === 'pred');
      if (stats.grass > 54 && herbs.length < 22) {
        const parent = herbs[(days / 15) % herbs.length];
        if (parent) {
          spawnAnimal(parent.k, parent.x + 24, parent.y + 18, { herdKey: parent.herdKey, young: true });
          rebuildHerds();
        }
      } else if (stats.grass < 24 && herbs.length > 3) {
        const weak = herbs.sort((a, b) => a.energy - b.energy)[0];
        if (following === weak) following = null;
        animals = animals.filter(a => a !== weak);
        carrion = { x: weak.x, y: weak.y, food: 0.9 };
        rebuildHerds();
      }

      if (stats.herbBio > 52 && preds.length < 7 && days % 30 === 0) {
        const parent = preds[0];
        if (parent) spawnAnimal(parent.k, parent.x + 20, parent.y + 16, { herdKey: parent.herdKey });
      } else if (stats.herbBio < 24 && preds.length > 1) {
        const weakPred = preds[preds.length - 1];
        if (following === weakPred) following = null;
        animals = animals.filter(a => a !== weakPred);
      }
    }

    // Compute metrics & drive Great Meltdown Risk
    computeMetrics();

    // Energy regeneration every 10 days
    if (days % 10 === 0) {
      const bonus = stats.balancedCount === 4 ? 1 : 0;
      energy = Math.min(30, energy + 2 + bonus);
      paintedEra = -1;
    }

    // Meltdown Risk dynamics:
    // Healthy 4/4 balance cools permafrost (-0.55/day); 3/4 slowly warms; <=2/4 heats rapidly
    const balanceTerm = stats.balancedCount === 4 ? -0.55 : stats.balancedCount === 3 ? 0.28 : stats.balancedCount === 2 ? 1.25 : 2.35;
    const albedoTerm = (54 - stats.albedo) * 0.042;
    const hazardTerm = stats.hazards * 0.34;
    const eraTerm = era.warm * 0.72;
    const deltaRisk = balanceTerm + albedoTerm + hazardTerm + eraTerm;
    meltdownRisk = clamp(meltdownRisk + deltaRisk, 0, 100);
    stats.peakRisk = Math.max(stats.peakRisk, meltdownRisk);

    // Check Great Meltdown Game Over vs Holocene Victory
    if (meltdownRisk >= 100 && mode === 'playing') {
      triggerGreatMeltdown();
      return;
    }
    if (!endless && days >= TOTAL_DAYS && mode === 'playing') {
      triggerVictory();
      return;
    }
  }

  function triggerGreatMeltdown() {
    mode = 'disaster';
    disasterTimer = 0;
    following = null;
    $('#pr-social').hidden = true;
    // Spawn calving glacier blocks
    icebergs = Array.from({ length: 14 }, (_, i) => ({
      x: 70 + i * 74,
      y: glacierY(70 + i * 74) + 10,
      vy: 28 + (i % 4) * 14,
      vx: ((i % 3) - 1) * 12,
      size: 16 + (i % 3) * 9,
      rot: i * 0.7
    }));
    updateUI('ALERT: Permafrost threshold breached — THE GREAT MELTDOWN has begun!');
  }

  function finishGreatMeltdown() {
    mode = 'gameover';
    speed = 0;
    const card = $('#pr-outcome-card');
    card.dataset.kind = 'gameover';
    $('#pr-outcome-tag').textContent = 'NATURAL DISASTER · GAME OVER';
    $('#pr-outcome-title').textContent = 'The Great Meltdown';
    $('#pr-outcome-summary').textContent =
      `Runaway thaw overwhelmed the reserve at ${getEra(days).ka.toFixed(1)} ka. Primary trigger: ${stats.driver}. ` +
      'Lost albedo and active methane/thaw vents triggered rapid glacial calving and valley flooding.';
    $('#pr-out-era').textContent = `${getEra(days).ka.toFixed(1)} ka`;
    $('#pr-out-days').textContent = `Day ${days}`;
    $('#pr-out-albedo').textContent = `${Math.round(stats.albedo)}%`;
    $('#pr-outcome-continue').hidden = true;
    $('#pr-outcome').hidden = false;
    updateUI('Game Over: The Great Meltdown flooded the reserve. Rewind Epoch to rebalance the ecosystem.');
  }

  function triggerVictory() {
    mode = 'victory';
    speed = 0;
    const card = $('#pr-outcome-card');
    card.dataset.kind = 'victory';
    $('#pr-outcome-tag').textContent = '11.7 KA · HOLOCENE THRESHOLD';
    $('#pr-outcome-title').textContent = 'Reserve Preserved';
    $('#pr-outcome-summary').textContent =
      'You balanced steppe grass, megaherbivores, apex predators, and permafrost across 9,300 years of orbital and climate swings—preventing the Great Meltdown.';
    $('#pr-out-era').textContent = '11.7 ka';
    $('#pr-out-days').textContent = `${animals.length} fauna`;
    $('#pr-out-albedo').textContent = `${Math.round(stats.albedo)}%`;
    $('#pr-outcome-continue').hidden = false;
    $('#pr-outcome').hidden = false;
    updateUI('Victory! You guided the Pleistocene reserve safely to the 11.7 ka Holocene boundary.');
  }

  // God-Game Tools
  const TOOL_NAMES = [
    'Inspect',
    'Seed Steppe · 2',
    '+ Grazer · 3',
    '+ Predator · 3',
    'Refreeze · 2',
    'Guide Herd · 1',
    'Relocate · 1',
    'Eco Map'
  ];
  const TOOL_HINTS = [
    'Inspect: Drag to pan. Click an animal to follow it, or click terrain to inspect grass, shrubs, and frost.',
    'Seed Steppe (2 ⚡): Click ground to restore golden steppe grass, suppress dark shrubs, and raise albedo.',
    '+ Grazer (3 ⚡): Choose Woolly Mammoth, Musk Ox, Irish Elk, Ground Sloth, or Horse, then click open ground.',
    '+ Predator (3 ⚡): Choose Saber-tooth, Wolf, or Bear, then click ground to balance grazer pressure.',
    'Refreeze (2 ⚡): Click a red ! hazard or sidebar alert to seal methane seeps, thaw slumps, or brush surges.',
    'Guide Herd (1 ⚡): Place a migration mineral beacon to pull grazers and mammoths toward overgrown brush.',
    'Relocate (1 ⚡): Click near any animal to gently relocate it out of an overcrowded trophic tier.',
    'Eco Map: Toggle thermal plot badges (Grass % · Teal = balanced, Amber = stressed).'
  ];

  const toolsBar = $('#pr-tools');
  const toolButtons = [];
  TOOL_NAMES.forEach((label, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.dataset.tool = String(idx);
    btn.onclick = () => {
      if (idx === 7) {
        ecoMap = !ecoMap;
      } else {
        tool = idx;
        if (idx !== 0) stopFollowing();
      }
      updateUI(TOOL_HINTS[idx]);
    };
    toolsBar.append(btn);
    toolButtons.push(btn);
  });

  // Species summon selector
  const summonSelect = document.createElement('select');
  summonSelect.id = 'pr-summon-species';
  summonSelect.setAttribute('aria-label', 'Choose species to summon');
  [
    [0, 'Mammoth (grazer)'],
    [1, 'Musk Ox (grazer)'],
    [2, 'Irish Elk (browser)'],
    [3, 'Ground Sloth (browser)'],
    [4, 'Steppe Horse (grazer)'],
    [5, 'Saber-tooth (predator)'],
    [6, 'Steppe Wolf (predator)'],
    [7, 'Short-faced Bear (predator)']
  ].forEach(([val, text]) => {
    const opt = document.createElement('option');
    opt.value = String(val);
    opt.textContent = text;
    summonSelect.append(opt);
  });
  summonSelect.onchange = () => {
    const k = Number(summonSelect.value);
    tool = SPECIES[k].guild === 'pred' ? 3 : 2;
    updateUI(`Selected ${SPECIES[k].name} — click open ground to summon (3 ⚡).`);
  };
  toolsBar.append(summonSelect);

  // Find wildlife selector
  const findSelect = document.createElement('select');
  findSelect.id = 'pr-find-species';
  findSelect.setAttribute('aria-label', 'Find wildlife');
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = 'Find wildlife';
  findSelect.append(placeholder);
  SPECIES.forEach(s => {
    const opt = document.createElement('option');
    opt.value = String(s.id);
    opt.textContent = s.name;
    findSelect.append(opt);
  });
  findSelect.onchange = () => {
    const k = Number(findSelect.value);
    const matches = animals.filter(a => a.k === k);
    if (matches.length) {
      tool = 0;
      const nextIdx = (matches.indexOf(following) + 1) % matches.length;
      followAnimal(matches[nextIdx]);
    } else {
      updateUI(`No living ${SPECIES[k].name} in the valley right now — summon one with + Grazer / + Predator!`);
    }
    findSelect.value = '';
  };
  toolsBar.append(findSelect);

  // Speed buttons
  const speedWrap = $('#pr-speed');
  for (const rate of [0, 0.5, 1, 2, 4]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.value = String(rate);
    b.textContent = rate ? `${rate}×` : 'Pause';
    b.onclick = () => changeSpeed(rate);
    speedWrap.append(b);
  }

  function changeSpeed(rate) {
    if (mode !== 'playing') return;
    if (rate) resumeSpeed = rate;
    speed = rate;
    previous = 0;
    updateUI(rate ? `Simulation running at ${rate}×` : 'Paused · Plan ecosystem actions or adjust herds, then press Play.');
  }

  function stopFollowing() {
    if (!following) return;
    following = null;
    $('#pr-social').hidden = true;
  }

  function followAnimal(a) {
    following = a;
    reserve3D?.track();
    updateUI();
  }

  $('#pr-kin').onclick = () => {
    if (!following?.group) return;
    const target = following.mother || following.group.young;
    if (target) followAnimal(target);
  };
  $('#pr-leader').onclick = () => {
    if (following?.group?.leader) followAnimal(following.group.leader);
  };
  $('#pr-unfollow').onclick = () => {
    stopFollowing();
    updateUI(TOOL_HINTS[tool]);
  };

  function refreezePlot(p) {
    if (!p) return;
    if (energy < 2) return updateUI('Need 2 ⚡ Stewardship Energy to Refreeze & stabilize.');
    if (!p.hazard && p.frost >= 88 && p.shrub <= 15) {
      return updateUI('This plot’s permafrost is already stable.');
    }
    energy -= 2;
    const hadHazard = Boolean(p.hazard);
    const oldHazard = p.hazard;
    p.hazard = '';
    p.frost = clamp(p.frost + 44, 0, 100);
    p.shrub = clamp(p.shrub - 28, 0, 100);
    p.soil = clamp(p.soil + 22, 0, 100);
    meltdownRisk = clamp(meltdownRisk - (hadHazard ? 4.5 : 1.5), 0, 100);
    addFx(p.x, p.y, '#8fd3df', 66);
    computeMetrics();
    updateUI(hadHazard ? `Refroze ${oldHazard}! Meltdown risk dropped.` : 'Permafrost compacted & stabilized (-2 ⚡).');
  }

  function applyToolAt(pt) {
    if (mode !== 'playing') return;
    if (pt.x < 18 || pt.x > W - 18 || pt.y < 18 || pt.y > H - 18) return;
    const p = nearest(pt, plots);
    selectedPlot = p;

    if (tool === 0) {
      const nearAnimal = animals.length ? nearest(pt, animals) : null;
      if (nearAnimal && dist(pt, nearAnimal) < 42) {
        followAnimal(nearAnimal);
        return;
      }
      stopFollowing();
      const status = [
        p.y < 230 ? 'North Ridge' : p.y > 490 ? 'South Basin' : 'Central Steppe',
        `Grass ${Math.round(p.grass)}%`,
        `Shrubs ${Math.round(p.shrub)}%`,
        `Permafrost ${Math.round(p.frost)}%`,
        p.hazard || 'Stable'
      ].join(' · ');
      return updateUI(status);
    }

    if (tool === 1) {
      // Seed Steppe
      if (energy < 2) return updateUI('Need 2 ⚡ Energy to Seed Steppe.');
      energy -= 2;
      for (const q of plots) {
        if (dist(q, pt) < 92) {
          q.grass = clamp(q.grass + 38, 0, 100);
          q.shrub = clamp(q.shrub - 30, 0, 100);
          q.soil = clamp(q.soil + 22, 0, 100);
        }
      }
      addFx(pt.x, pt.y, '#9fd96c', 88);
      computeMetrics();
      return updateUI('Seeded golden mammoth-steppe grasses & cleared dark scrub (-2 ⚡).');
    }

    if (tool === 2 || tool === 3) {
      if (energy < 3) return updateUI('Need 3 ⚡ Energy to summon megafauna.');
      if (animals.length >= 34) return updateUI('Valley carrying capacity reached (34 fauna). Use Relocate to make room.');
      let chosen = Number(summonSelect.value);
      if (tool === 2 && SPECIES[chosen].guild !== 'herb') {
        chosen = 0;
        summonSelect.value = '0';
      } else if (tool === 3 && SPECIES[chosen].guild !== 'pred') {
        chosen = 5;
        summonSelect.value = '5';
      }
      energy -= 3;
      const nearbyMatch = animals.find(a => a.k === chosen && a.herdKey !== null);
      const added = spawnAnimal(chosen, pt.x, pt.y, { herdKey: nearbyMatch ? nearbyMatch.herdKey : null });
      rebuildHerds();
      addFx(added.x, added.y, SPECIES[chosen].guild === 'pred' ? '#e15f32' : '#f0c766', 54);
      computeMetrics();
      return updateUI(`Summoned ${SPECIES[chosen].name} (-3 ⚡). ${SPECIES[chosen].note}`);
    }

    if (tool === 4) {
      const haz = plots.filter(q => q.hazard);
      const target = haz.length && dist(pt, nearest(pt, haz)) < 68 ? nearest(pt, haz) : p;
      return refreezePlot(target);
    }

    if (tool === 5) {
      if (energy < 1) return updateUI('Need 1 ⚡ Energy to place a Migration Beacon.');
      energy -= 1;
      beacon = { x: pt.x, y: pt.y, ttl: 24 };
      addFx(pt.x, pt.y, '#f7dc9a', 96);
      return updateUI('Migration beacon placed! Grazers & mammoths will drift here for 24 days (-1 ⚡).');
    }

    if (tool === 6) {
      if (!animals.length) return updateUI('No animals to relocate.');
      const target = nearest(pt, animals);
      if (dist(pt, target) > 65) return updateUI('Click closer to an animal to relocate it out of the reserve.');
      if (animals.length <= 4) return updateUI('Keep at least a core reserve population.');
      if (energy < 1) return updateUI('Need 1 ⚡ Energy to relocate wildlife.');
      energy -= 1;
      if (following === target) stopFollowing();
      addFx(target.x, target.y, '#8fd3df', 44);
      animals = animals.filter(a => a !== target);
      rebuildHerds();
      computeMetrics();
      return updateUI(`Relocated ${SPECIES[target.k].name} to neighboring steppe (-1 ⚡).`);
    }
  }

  function statusTag(val, lo, hi, allowHigh = false) {
    if (allowHigh) {
      if (val >= lo) return { status: 'ok', text: 'Stable' };
      if (val >= lo - 18) return { status: 'warn', text: 'Thawing' };
      return { status: 'crit', text: 'Critical' };
    }
    if (val >= lo && val <= hi) return { status: 'ok', text: 'Balanced' };
    if (val < lo) return { status: val < lo - 18 ? 'crit' : 'warn', text: 'Too low' };
    return { status: val > hi + 14 ? 'crit' : 'warn', text: 'Too high' };
  }

  function updateTrackingBar() {
    const bar = $('#pr-social');
    bar.hidden = !following;
    if (!following) return;
    const spec = SPECIES[following.k];
    const h = following.group;
    $('#pr-kin').hidden = !h || !(following.mother || h.young);
    $('#pr-leader').hidden = !h;
    if (h) {
      const kin = following.mother || h.young;
      if (kin) $('#pr-kin').textContent = (following.mother ? 'Mother #' : 'Calf #') + kin.id;
      $('#pr-leader').textContent = `Guide #${h.leader.id}`;
      $('#pr-leader').disabled = following === h.leader;
    }
    $('#pr-behavior').textContent = `${spec.name} #${following.id} · ${following.mode} · Energy ${Math.round(following.energy)}% · Thirst ${Math.round(following.thirst)}%`;
    $('#pr-hint').textContent = spec.note;
  }

  function updateUI(msg) {
    const era = getEra(days);
    $('#pr-epoch').textContent = `${era.ka.toFixed(1)} ka · Day ${days}`;

    const banner = $('#pr-wave-banner');
    if (mode === 'disaster') {
      banner.dataset.level = 'danger';
      banner.textContent = 'CATASTROPHE: THE GREAT MELTDOWN — Ice wall collapsing!';
    } else if (meltdownRisk >= 75) {
      banner.dataset.level = 'danger';
      banner.textContent = `MELTDOWN WARNING (${Math.round(meltdownRisk)}%) — ${stats.driver}`;
    } else if (era.warm >= 0.40) {
      banner.dataset.level = 'warn';
      banner.textContent = `${era.name}: Warm pulse — ponds dried, shrubs surging!`;
    } else {
      banner.dataset.level = 'calm';
      banner.textContent = `${era.name} · ${stats.balancedCount}/4 tiers balanced`;
    }

    // Meltdown box
    const mBox = $('#pr-meltdown-box');
    mBox.dataset.state = meltdownRisk >= 72 ? 'danger' : meltdownRisk >= 45 ? 'warn' : 'ok';
    $('#pr-meltdown-pct').textContent = `${Math.round(meltdownRisk)}%`;
    $('#pr-meltdown-fill').style.width = `${clamp(meltdownRisk, 2, 100)}%`;
    $('#pr-temp-val').textContent = `${stats.permafrostTemp > 0 ? '+' : ''}${stats.permafrostTemp.toFixed(1)}°C`;
    $('#pr-albedo-val').textContent = `Albedo ${Math.round(stats.albedo)}%`;
    $('#pr-energy-val').textContent = `⚡ ${energy}`;

    // 4 Ecosystem balance meters
    const meters = [
      { key: 'grass', label: 'Steppe Grass', val: stats.grass, lo: 45, hi: 82, highOk: false },
      { key: 'herb', label: 'Megaherbivores', val: stats.herbBio, lo: 40, hi: 78, highOk: false },
      { key: 'pred', label: 'Apex Predators', val: stats.predBio, lo: 35, hi: 75, highOk: false },
      { key: 'frost', label: 'Permafrost & Shrubs', val: stats.permafrost, lo: 50, hi: 100, highOk: true }
    ];
    const levelsEl = $('#pr-levels');
    if (!levelsEl.children.length) {
      for (const m of meters) {
        const row = document.createElement('div');
        row.className = 'pr-level-row';
        row.dataset.key = m.key;
        row.innerHTML =
          `<div class="pr-level-head"><b>${m.label}</b><span><strong class="pr-lvl-num"></strong> <span class="pr-level-badge"></span></span></div>` +
          `<div class="pr-level-track"><div class="pr-optimal-band" style="left:${m.lo}%;width:${m.hi - m.lo}%"></div><div class="pr-level-fill"></div></div>`;
        levelsEl.append(row);
      }
    }
    for (const m of meters) {
      const row = levelsEl.querySelector(`[data-key="${m.key}"]`);
      const tag = statusTag(m.val, m.lo, m.hi, m.highOk);
      row.dataset.status = tag.status;
      row.querySelector('.pr-lvl-num').textContent = `${Math.round(m.val)}%`;
      const badge = row.querySelector('.pr-level-badge');
      badge.dataset.status = tag.status;
      badge.textContent = tag.text;
      row.querySelector('.pr-level-fill').style.width = `${clamp(m.val, 2, 100)}%`;
    }

    // Active hazard alerts
    const alertsEl = $('#pr-alerts');
    const hazPlots = plots.filter(p => p.hazard).sort((a, b) => a.frost - b.frost);
    for (const btn of [...alertsEl.children]) {
      if (!hazPlots.includes(btn.plot)) btn.remove();
    }
    for (const p of hazPlots) {
      let btn = [...alertsEl.children].find(b => b.plot === p);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.plot = p;
        btn.onclick = () => refreezePlot(p);
        alertsEl.append(btn);
      }
      const zone = p.y < 230 ? 'North' : p.y > 490 ? 'South' : 'Central';
      btn.textContent = `${zone} · ${p.hazard} (Frost ${Math.round(p.frost)}%) → Refreeze · 2`;
    }

    // Diagnosis
    $('#pr-diagnosis').innerHTML = `<strong>Ecosystem read:</strong> ${stats.driver}.`;

    if (msg) $('#pr-hint').textContent = msg;
    updateTrackingBar();

    toolButtons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === 7 ? ecoMap : i === tool));
    });
    for (const b of speedWrap.children) {
      b.setAttribute('aria-pressed', String(Number(b.value) === speed));
    }
    paint();
  }

  // Pointer & keyboard interaction on canvas
  const screenPoint = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 960 / r.width, y: (e.clientY - r.top) * 600 / r.height };
  };
  const toWorld = pt => (reserve3D && !flat ? reserve3D.pick(pt) : { x: (pt.x - MARGIN) / MAP_SCALE, y: pt.y / MAP_SCALE });

  canvas.onpointerdown = e => {
    const pt = screenPoint(e);
    const world = toWorld(pt);
    if (world.alert) {
      refreezePlot(world.p);
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    drag = { pt, pan: tool === 0 || e.shiftKey || e.button === 2, moved: false };
  };

  canvas.onpointermove = e => {
    if (!drag) return;
    const pt = screenPoint(e);
    if (dist(pt, drag.pt) < 4) return;
    drag.moved = true;
    if (drag.pan && reserve3D && !flat) {
      stopFollowing();
      reserve3D.pan(drag.pt, pt);
    }
    drag.pt = pt;
  };

  canvas.onpointerup = e => {
    if (drag && !drag.moved) {
      applyToolAt(toWorld(screenPoint(e)));
    }
    drag = null;
  };
  canvas.onlostpointercapture = canvas.onpointercancel = () => { drag = null; };
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.onwheel = e => {
    if (reserve3D && !flat) {
      e.preventDefault();
      reserve3D.zoom(Math.exp(-e.deltaY * 0.001));
    }
  };
  canvas.onkeydown = e => {
    const dir = { ArrowLeft: [45, 0], ArrowRight: [-45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45] }[e.key];
    if (dir && reserve3D && !flat) {
      e.preventDefault();
      stopFollowing();
      reserve3D.pan({ x: 0, y: 0 }, { x: dir[0], y: dir[1] });
    }
    if (e.key === 'Enter') applyToolAt(toWorld({ x: 480, y: 300 }));
  };

  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.repeat && !$('#pr-guide-dialog').open) {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (root.contains(document.activeElement) || document.activeElement === document.body) {
        e.preventDefault();
        changeSpeed(speed ? 0 : resumeSpeed);
      }
    }
  });
  document.addEventListener('visibilitychange', () => { previous = 0; });

  $('#pr-guide').onclick = () => { $('#pr-guide-dialog').showModal(); previous = 0; };
  $('#pr-guide-dialog').onclose = () => { previous = 0; };
  $('#pr-reset').onclick = () => { start(); };
  $('#pr-outcome-retry').onclick = () => { start(); };
  $('#pr-outcome-continue').onclick = () => {
    endless = true;
    mode = 'playing';
    speed = 1;
    $('#pr-outcome').hidden = true;
    updateUI('Endless Holocene Sanctuary mode — keep your Pleistocene refuge balanced!');
  };

  // 2D Painterly Fallback + Overlay Renderer
  let seedBrush = 19;
  function randBrush() {
    seedBrush = (Math.imul(seedBrush, 1664525) + 1013904223) >>> 0;
    return seedBrush / 4294967296;
  }
  function oval(x, y, w, h, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(color, width, ...coords) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
    ctx.stroke();
  }

  function render2DGround() {
    seedBrush = 41;
    ctx.lineCap = 'round';
    const era = getEra(days);
    ctx.fillStyle = era.warm > 0.35 ? '#a98448' : '#c49d56';
    ctx.fillRect(0, 0, W, H);

    for (const p of plots) {
      const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 76);
      const col = p.shrub > 45 ? 'hsl(105, 34%, 30%)' : p.grass > 50 ? 'hsl(43, 56%, 56%)' : 'hsl(24, 42%, 44%)';
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - 76, p.y - 76, 152, 152);
    }

    // Steppe grass flecks & autumn rust tundra patches
    for (let i = 0; i < 2400; i++) {
      const x = randBrush() * W;
      const y = 92 + randBrush() * (H - 92);
      oval(x, y, randBrush() * 11, randBrush() * 3.5, i % 3 ? '#7c3c1e1c' : '#ffe49e26');
    }

    // Northern Glacier Wall
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, glacierY(x));
    ctx.closePath();
    ctx.fillStyle = '#c8ecf2';
    ctx.fill();
    ctx.strokeStyle = '#7bb9c9';
    ctx.lineWidth = 4;
    ctx.stroke();

    // River
    const rPath = Array.from({ length: Math.ceil(H / 6) + 4 }, (_, i) => [riverX(i * 6 - 10), i * 6 - 10]).flat();
    for (const [w, col] of [[68, '#8b7748'], [52, '#629ca1'], [34, '#347d8c']]) line(col, w, ...rPath);

    // Kettle ponds
    for (const pool of pools) {
      oval(pool.x, pool.y, pool.r, pool.r, hasWater(pool, era.warm) ? '#3a8b96' : '#a77e4e');
    }

    // Rocks & boreal shrubs
    for (const p of plots) {
      if (p.rock) {
        oval(p.x + 2, p.y + 3, 12, 7, '#5a493b');
        oval(p.x, p.y, 10, 6, '#968779');
      } else if (p.shrub > 24) {
        const s = 0.55 + (p.shrub / 100) * 0.7;
        oval(p.x, p.y - 6 * s, 14 * s, 9 * s, '#2f4526');
        oval(p.x - 4 * s, p.y - 10 * s, 10 * s, 7 * s, '#415d30');
      }
    }

    groundCanvas.getContext('2d').drawImage(canvas, 0, 0);
    paintedEra = Math.floor(days / 10);
  }

  function drawAnimal2D(a, t) {
    const spec = SPECIES[a.k];
    const s = spec.size * (a.young ? 0.72 : 1);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.scale((a.flip ? -1 : 1) * s, s);

    if (a.k === 8) {
      // Teratorn Condor
      const flap = Math.sin(t * 5) * 6;
      oval(0, -18, 12, 5, '#3b332e');
      line('#26211e', 5, -2, -18, -22, -24 + flap, 2, -18, 22, -24 + flap);
      oval(11, -18, 5, 3, '#c89b74');
      ctx.restore();
      return;
    }

    oval(0, 0, 15, 4, 'rgba(20, 18, 14, 0.35)');
    const palette = {
      0: ['#593b28', '#8a5d3b'],
      1: ['#332720', '#544033'],
      2: ['#7a5738', '#a97b4f'],
      3: ['#735334', '#9e784b'],
      4: ['#b8925a', '#dfbe82'],
      5: ['#cc8e3d', '#eab45e'],
      6: ['#727370', '#9ea09b'],
      7: ['#4a3525', '#6e4e35']
    }[a.k];

    for (const dx of [-8, -4, 5, 9]) line(palette[0], 2.8, dx, -10, dx, 0);
    oval(0, -12, 14, 7.5, palette[0]);
    oval(0, -13, 12, 6, palette[1]);
    oval(12, -15, 6.5, 5, palette[1]);

    if (a.k === 0) {
      // Mammoth trunk & tusks
      line(palette[1], 3.2, 16, -13, 21, -5, 19 + Math.sin(t * 2) * 2, 0);
      line('#fff2cc', 2.2, 15, -12, 23, -10, 26, -15);
    } else if (a.k === 2) {
      // Giant palmate antlers
      line('#d9bf8e', 2.6, 11, -19, 3, -30, -5, -28);
      line('#d9bf8e', 2.6, 13, -19, 20, -30, 25, -26);
    } else if (a.k === 5) {
      // Saber-tooth fangs
      line('#fff7e2', 2, 17, -12, 17, -5);
    }
    ctx.restore();
  }

  function drawOverlay(project) {
    const t = traces.time;
    // Migration beacon
    if (beacon) {
      const v = project(beacon);
      const pulse = 10 + 6 * Math.sin(t * 4);
      ctx.strokeStyle = '#f7dc9a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y, pulse, pulse * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f7dc9a';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`BEACON (${beacon.ttl}d)`, v.x, v.y - 14);
    }

    // God-power FX shockwaves
    for (const fx of traces.fx) {
      const age = (t - fx.time) / fx.duration;
      const v = project(fx);
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      const rx = fx.radius * age * (reserve3D && !flat ? 0.9 : MAP_SCALE);
      ctx.beginPath();
      ctx.ellipse(v.x, v.y, rx, rx * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Eco Map plot badges
    if (ecoMap) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px system-ui';
      for (const p of plots) {
        if (p.i % 2 !== 0 && !p.hazard) continue;
        const v = project(p);
        const ok = p.grass >= 45 && p.shrub <= 40 && p.frost >= 45 && !p.hazard;
        ctx.fillStyle = p.hazard ? '#9a3118' : ok ? '#155c47' : '#a86315';
        ctx.fillRect(v.x - 16, v.y - 8, 32, 15);
        ctx.fillStyle = '#fff';
        ctx.fillText(`${Math.round(p.grass)}%`, v.x, v.y + 3);
      }
    }

    // Follow ring
    if (following) {
      const v = project(following, following.height || 0);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (following.group) {
        for (const m of following.group.members) {
          if (m === following) continue;
          const u = project(m);
          ctx.strokeStyle = m === following.group.leader ? '#ffd166' : '#c7f5d9';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(u.x, u.y, 16, 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
  }

  function draw2D(t) {
    ctx.save();
    ctx.clearRect(0, 0, 960, 600);
    ctx.translate(MARGIN, 0);
    ctx.scale(MAP_SCALE, MAP_SCALE);
    if (paintedEra !== Math.floor(days / 10)) render2DGround();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(groundCanvas, 0, 0, 960, 600);
    ctx.translate(MARGIN, 0);
    ctx.scale(MAP_SCALE, MAP_SCALE);

    // Grass tufts & footprints
    for (const b of tufts) {
      const bend = Math.max(0, 1 - (t - b.pressed) / 2.5);
      const h = (0.25 + 0.75 * (b.p.grass / 100)) * b.height * 64;
      line(b.p.grass > 45 ? '#8aa34388' : '#855c2e66', 1, b.x, b.y, b.x + Math.cos(b.lean) * bend * 4, b.y - h);
    }

    // Active hazards & methane bubbles
    for (const p of plots) {
      if (!p.hazard) continue;
      oval(p.x, p.y, 14, 9, 'rgba(185, 45, 22, 0.35)');
      const bob = (t * 2 + p.i) % 1;
      oval(p.x + Math.sin(t * 3 + p.i) * 5, p.y - bob * 20, 4, 4, p.hazard === 'Methane seep' ? '#8bf2ff' : '#ff9852');
    }

    for (const a of animals) drawAnimal2D(a, reduced ? 0 : t);

    // Great Meltdown Floodwater + Icebergs in 2D
    if (meltdownFlood > 0) {
      ctx.fillStyle = `rgba(38, 134, 156, ${0.58 * meltdownFlood})`;
      ctx.fillRect(0, 0, W, H);
      for (const b of icebergs) {
        oval(b.x, b.y, b.size, b.size * 0.7, '#dff6fa');
      }
    }

    drawOverlay(p => p);

    // Alert pins
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px system-ui';
    for (const p of plots) {
      if (!p.hazard) continue;
      oval(p.x, p.y - 16, 10, 10, '#be3215');
      ctx.fillStyle = '#fff';
      ctx.fillText('!', p.x, p.y - 12);
    }
    ctx.restore();
  }

  function paint() {
    const t = traces.time;
    if (reserve3D && !flat) reserve3D.render(t);
    else draw2D(t);
  }

  // Main animation loop
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || $('#pr-guide-dialog').open) {
      previous = 0;
      return;
    }
    if (!previous) {
      previous = now;
      return;
    }
    if (now - previous < (reduced ? 180 : 40)) return;

    const rawDt = Math.min(0.25, (now - previous) / 1000);
    previous = now;

    if (mode === 'disaster') {
      disasterTimer += rawDt;
      meltdownFlood = clamp(disasterTimer / 2.2, 0, 1);
      for (const b of icebergs) {
        b.x += b.vx * rawDt;
        b.y += b.vy * rawDt;
      }
      paint();
      if (disasterTimer >= 2.2) finishGreatMeltdown();
      return;
    }

    if (mode !== 'playing' || !speed) return;

    let dt = rawDt * speed;
    if (!reduced && !lighting) skyTime += dt * 0.18 / Math.sqrt(speed);
    const beforeDay = days;
    while (dt > 0) {
      const step = Math.min(1 - elapsed, dt);
      stepAnimals(step);
      dt -= step;
      elapsed += step;
      if (elapsed >= 1) {
        elapsed = 0;
        advanceDay();
        if (mode !== 'playing') break;
      }
    }
    if (beforeDay !== days) updateUI();
    else {
      if (following) updateTrackingBar();
      if (!reduced) paint();
    }
  }

  start();
  requestAnimationFrame(frame);

  // Dynamic Three.js 3D renderer
  if (window.WebGL2RenderingContext) {
    const bundleUrl = new URL('../../vendor/three-bundle.min.js', scriptUrl);
    import(bundleUrl.href)
      .then(({ THREE }) => {
        reserve3D = createReserve3D(THREE);
        $('#pr-camera').hidden = false;
        $('#pr-view').onclick = () => {
          flat = !flat;
          $('#pr-view').textContent = flat ? '3D view' : '2D map';
          $('#pr-out').hidden = $('#pr-home').hidden = $('#pr-zoom').hidden = $('#pr-rotate').hidden = flat;
          $('.pr-world').hidden = flat;
          paintedEra = -1;
          paint();
        };
        paint();
      })
      .catch(err => {
        reserve3D = null;
        $('#pr-camera').hidden = true;
        paint();
        console.warn('Pleistocene Reserve using 2D canvas fallback:', err);
      });
  }

  function createReserve3D(T) {
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(1536, 960, false);
    renderer.domElement.className = 'pr-world';
    canvas.before(renderer.domElement);

    const scene = new T.Scene();
    const sky = new T.HemisphereLight(0xeef8ff, 0x9b7e5c, 1.65);
    scene.add(sky);
    const sun = new T.DirectionalLight(0xfff1d6, 2.0);
    sun.position.set(-6, 11, 4);
    scene.add(sun);

    const material = new T.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
    const temp = new T.Object3D();
    const color = new T.Color();

    function batch(geo, max, mat = material) {
      const m = new T.InstancedMesh(geo, mat, max);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    }

    const iceMat = new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.08, flatShading: true });
    const glacier = batch(new T.BoxGeometry(1, 1, 1), 160, iceMat);
    const foliage = batch(new T.DodecahedronGeometry(1, 0), plots.length * 4 + 260);
    const trunks = batch(new T.CylinderGeometry(0.55, 0.9, 1, 6), plots.length * 2 + 40);
    const body = batch(new T.IcosahedronGeometry(1, 1), 1400);
    const bones = batch(new T.CylinderGeometry(0.7, 1, 1, 6), 1600);
    const stems = batch(new T.ConeGeometry(1, 1, 4), tufts.length);
    const prints = batch(new T.CylinderGeometry(1, 1, 1, 7), TRACK_LIMIT);
    const bubbles = batch(new T.IcosahedronGeometry(1, 0), 120);
    const waveShape = new T.RingGeometry(0.84, 1, 24);
    waveShape.rotateX(-Math.PI / 2);
    const waves = batch(waveShape, RING_LIMIT, new T.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false }));

    const X = p => (p.x - W / 2) / 78;
    const Z = p => (p.y - H / 2) / 78;

    const cam = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 80);
    let angle = 0.56;
    let scale = 0.88;
    let center = { x: W / 2, y: H / 2 };

    function positionCam() {
      if (following) center = { x: following.x, y: following.y };
      const x = X(center);
      const z = Z(center);
      const focus = following?.height ?? (following ? SPECIES[following.k].size * 0.2 : 0);
      const height = following ? 14 - 7 * clamp((scale - 3) / 4, 0, 1) : 14;
      cam.position.set(x + 20 * Math.sin(angle), height + focus, z + 20 * Math.cos(angle));
      cam.lookAt(x, focus, z);
      cam.zoom = scale;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }

    function home() { stopFollowing(); scale = 0.88; center = { x: W / 2, y: H / 2 }; positionCam(); paint(); }
    function track() { scale = Math.max(scale, 4.6); positionCam(); paint(); }
    function zoom(f) { scale = clamp(scale * f, 0.82, 8.5); positionCam(); paint(); }
    function pan(from, to) {
      const a = pick(from, true);
      const b = pick(to, true);
      center = { x: clamp(center.x + a.x - b.x, 0, W), y: clamp(center.y + a.y - b.y, 0, H) };
      positionCam();
      paint();
    }

    const presets = [10, 7.5, 13, 17.5, 22.5];
    $('#pr-sky').onclick = () => {
      lighting = (lighting + 1) % presets.length;
      skyTime = presets[lighting];
      paint();
    };
    $('#pr-rotate').onclick = () => { angle += Math.PI / 2; positionCam(); paint(); };
    $('#pr-zoom').onclick = () => zoom(1.38);
    $('#pr-out').onclick = () => zoom(0.72);
    $('#pr-home').onclick = home;
    positionCam();

    const vec = new T.Vector3();
    function project(p, h = 0) {
      vec.set(X(p), h, Z(p)).project(cam);
      return { x: 480 * (1 + vec.x), y: 300 * (1 - vec.y) };
    }

    const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    const ray = new T.Raycaster();
    let pins = [];
    function pick(pt, ignore = false) {
      if (!ignore) {
        for (const pin of pins) if (dist(pt, pin) < 15) return pin;
      }
      ray.setFromCamera({ x: pt.x / 480 - 1, y: 1 - pt.y / 300 }, cam);
      ray.ray.intersectPlane(groundPlane, vec);
      return { x: vec.x * 78 + W / 2, y: vec.z * 78 + H / 2 };
    }

    // Terrain mesh (180x180)
    const surface = new T.PlaneGeometry(42, 42, 180, 180);
    surface.rotateX(-Math.PI / 2);
    const coords = surface.attributes.position;
    const colors = new T.BufferAttribute(new Float32Array(coords.count * 3), 3);
    surface.setAttribute('color', colors);
    const terrainMesh = new T.Mesh(surface, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }));
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const waterMat = new T.MeshStandardMaterial({ color: 0x2b8f9c, roughness: 0.34, transparent: true, opacity: 0.88 });
    const waterMesh = new T.Mesh(new T.PlaneGeometry(42, 42), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.065;
    scene.add(waterMesh);

    function put(mesh, x, y, z, w, h, d, tint, rotY = 0, tilt = 0) {
      if (mesh.count >= mesh.instanceMatrix.count) return;
      temp.position.set(x, y, z);
      temp.scale.set(w, h, d);
      temp.rotation.set(0, rotY, tilt, 'YXZ');
      temp.updateMatrix();
      mesh.setMatrixAt(mesh.count, temp.matrix);
      mesh.setColorAt(mesh.count++, color.set(tint));
    }

    function upload(...meshes) {
      for (const m of meshes) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }

    const patches = [];
    for (const p of plots) {
      const col = Math.round((X(p) + 21) * 180 / 42);
      const row = Math.round((Z(p) + 21) * 180 / 42);
      for (let j = -2; j <= 2; j++) {
        for (let k = -2; k <= 2; k++) {
          const i = (row + j) * 181 + col + k;
          if (i < 0 || i >= coords.count) continue;
          const d = Math.hypot(coords.getX(i) - X(p), coords.getZ(i) - Z(p));
          if (d < 0.55) patches.push({ p, i, weight: 1 - d * 1.7 });
        }
      }
    }

    const colPeat = new T.Color(0x6e4a2f);
    const colGold = new T.Color(0xd2a44c);
    const colRust = new T.Color(0xaa5528);
    const colShrub = new T.Color(0x364d29);
    const colSnow = new T.Color(0xddeff4);
    const colWater = new T.Color(0x388894);

    function rebuildTerrain() {
      const era = getEra(days);
      for (let i = 0; i < coords.count; i++) {
        const u = coords.getX(i);
        const v = coords.getZ(i);
        const x = u * 78 + W / 2;
        const y = v * 78 + H / 2;
        const edge = Math.max(0, Math.abs(u) - W / 156 - 0.5, Math.abs(v) - H / 156 - 0.5);
        const n = 0.5 + 0.18 * Math.sin(3 * u + Math.sin(4 * v)) + 0.14 * Math.cos(2 * v - u);
        let shore = Math.abs(x - riverX(y)) - 32;
        for (const pool of pools) if (hasWater(pool, era.warm)) shore = Math.min(shore, Math.hypot(x - pool.x, y - pool.y) - pool.r);
        const gl = y - glacierY(x);
        const ridge = gl < 0 ? Math.min(1.3, -gl * 0.015) : 0;
        const hill = Math.min(2.6, edge * 0.4) * n + ridge;
        coords.setY(i, shore < 0 ? Math.max(-0.28, shore * 0.015) : hill + n * 0.02);

        if (gl < 8) color.copy(colSnow).lerp(colWater, n * 0.15);
        else if (shore < 10) color.set(0xc9a86b);
        else color.copy(colGold).lerp(colRust, n * 0.45);
        colors.setXYZ(i, color.r, color.g, color.b);
      }
      for (const b of patches) {
        b.r = colors.getX(b.i);
        b.g = colors.getY(b.i);
        b.b = colors.getZ(b.i);
      }
      coords.needsUpdate = true;
      colors.needsUpdate = true;
      surface.computeVertexNormals();
    }

    function updatePlotColors() {
      for (const b of patches) {
        const p = b.p;
        if (p.hazard) color.set(0x8c3522);
        else if (p.shrub > 44) color.copy(colGold).lerp(colShrub, clamp((p.shrub - 25) / 65, 0, 1));
        else if (p.grass < 32) color.copy(colPeat).lerp(colGold, p.grass / 32);
        else color.copy(colGold).lerp(colSnow, clamp((p.frost - 68) / 55, 0, 0.35));
        const k = clamp(b.weight * 0.78, 0, 1);
        colors.setXYZ(b.i, b.r + (color.r - b.r) * k, b.g + (color.g - b.g) * k, b.b + (color.b - b.b) * k);
      }
      colors.needsUpdate = true;
    }

    function buildProps() {
      rebuildTerrain();
      glacier.count = foliage.count = trunks.count = 0;
      // Northern Glacier Ice Wall
      for (let x = 20; x <= W - 20; x += 48) {
        const gy = glacierY(x);
        const h = 0.55 + 0.3 * Math.sin(x * 0.05) - meltdownFlood * 0.35;
        put(glacier, X({ x }), Math.max(0.1, h * 0.5), Z({ y: gy - 26 }), 0.75, Math.max(0.12, h), 0.72, 0xc9eef7, (x % 3) * 0.14);
      }
      // Rocks & Boreal Scrub
      for (const p of plots) {
        const px = X(p);
        const pz = Z(p);
        if (p.rock) {
          for (let j = 0; j < 3; j++) {
            put(foliage, px + j * 0.08 - 0.08, 0.05, pz + (j % 2) * 0.05, 0.11, 0.09, 0.10, 0x8e8378, j);
          }
        } else if (p.shrub > 20) {
          const s = 0.45 + (p.shrub / 100) * 0.85;
          put(trunks, px, 0.14 * s, pz, 0.045 * s, 0.32 * s, 0.045 * s, 0x5c3e2b);
          put(foliage, px, 0.34 * s, pz, 0.21 * s, 0.17 * s, 0.19 * s, p.shrub > 55 ? 0x263f21 : 0x456330);
        }
      }
      upload(glacier, foliage, trunks);
    }

    function elevation(x, z) {
      const col = clamp((x + 21) * 180 / 42, 0, 179.9);
      const row = clamp((z + 21) * 180 / 42, 0, 179.9);
      const i = Math.floor(col) + 181 * Math.floor(row);
      return coords.getY(i) || 0;
    }

    function renderFauna3D(a, t) {
      const spec = SPECIES[a.k];
      const s = spec.size * (a.young ? 0.7 : 1);
      const x = X(a);
      const z = Z(a);
      const co = Math.cos(a.heading);
      const si = Math.sin(a.heading);
      const floor = a.k === 8 ? a.height : elevation(x, z);
      const pos = (u, v, w) => [x + s * (u * co + w * si), floor + s * v, z + s * (w * co - u * si)];
      const part = (u, v, w, l, h, d, tint, pitch = 0) => put(body, ...pos(u, v, w), s * l, s * h, s * d, tint, a.heading, pitch);
      const rod = (u, v, w, U, V, W, r, tint) => {
        const p = pos(u, v, w);
        const q = pos(U, V, W);
        const dx = q[0] - p[0];
        const dy = q[1] - p[1];
        const dz = q[2] - p[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 0.0001) return;
        if (bones.count >= bones.instanceMatrix.count) return;
        temp.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
        temp.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz).normalize());
        temp.scale.set(r * s, len + 0.25 * r * s, r * s);
        temp.updateMatrix();
        bones.setMatrixAt(bones.count, temp.matrix);
        bones.setColorAt(bones.count++, color.set(tint));
      };

      const walk = a.mode === 'Resting' || a.mode === 'Grazing' ? 0 : Math.sin(t * 7 + a.id);
      if (a.k === 8) {
        const flap = 0.09 * Math.sin(t * 4);
        part(0, 0.08, 0, 0.16, 0.07, 0.07, 0x3f342d);
        part(0.13, 0.12, 0, 0.06, 0.05, 0.05, 0xd4a682);
        for (const side of [-1, 1]) rod(0, 0.09, 0, -0.02, 0.12 + flap, side * 0.56, 0.07, 0x2a2420);
        return;
      }

      const coat = [0x784f34, 0x47382e, 0x9b6d43, 0x8b673c, 0xc8a369, 0xd49642, 0x8c8d88, 0x5c412d][a.k];
      const dark = 0x27201c;
      const ivory = 0xfff0cc;
      const y = a.k === 0 ? 0.26 : a.k === 3 ? 0.25 : 0.21;

      // Body & shoulder
      part(0, y, 0, 0.20, a.k === 0 ? 0.15 : 0.10, a.k === 0 ? 0.13 : 0.09, coat);
      part(0.10, y + 0.02, 0, 0.11, a.k === 0 ? 0.14 : 0.09, a.k === 0 ? 0.12 : 0.08, coat);

      // 4 animated legs
      for (const side of [-1, 1]) {
        for (const end of [-1, 1]) {
          const swing = walk * 0.055 * side * end;
          rod(end * 0.11 + swing, y - 0.02, side * 0.055, end * 0.11 - swing * 0.5, 0.02, side * 0.055, a.k === 0 ? 0.044 : 0.025, coat);
        }
      }

      // Neck & head
      const hx = a.k === 2 ? 0.24 : 0.21;
      const hy = a.k === 2 ? y + 0.13 : a.k === 3 ? y + 0.11 : y + 0.04;
      rod(0.12, y + 0.02, 0, hx, hy, 0, a.k === 0 ? 0.085 : 0.052, coat);
      part(hx, hy, 0, a.k === 0 ? 0.10 : 0.078, a.k === 0 ? 0.105 : 0.066, 0.07, coat);

      if (a.k === 0) {
        // Woolly Mammoth dome, trunk, curved tusks
        part(hx + 0.01, hy + 0.06, 0, 0.075, 0.065, 0.065, coat);
        const tip = 0.28 + 0.04 * Math.sin(t * 2);
        rod(hx + 0.05, hy - 0.01, 0, tip, hy - 0.10, 0, 0.036, coat);
        rod(tip, hy - 0.10, 0, tip + 0.03, 0.05, 0, 0.024, coat);
        for (const side of [-1, 1]) {
          rod(hx + 0.05, hy - 0.04, side * 0.04, hx + 0.16, hy - 0.09, side * 0.06, 0.015, ivory);
          rod(hx + 0.16, hy - 0.09, side * 0.06, hx + 0.22, hy - 0.01, side * 0.07, 0.012, ivory);
        }
      } else if (a.k === 1) {
        // Musk Ox shaggy hump & downward curved horns
        part(0.06, y + 0.09, 0, 0.12, 0.08, 0.11, 0x3b2c22);
        for (const side of [-1, 1]) rod(hx + 0.01, hy + 0.04, side * 0.02, hx - 0.01, hy - 0.01, side * 0.11, 0.018, ivory);
      } else if (a.k === 2) {
        // Irish Elk giant palmate antlers
        for (const side of [-1, 1]) {
          rod(hx, hy + 0.04, side * 0.02, hx - 0.04, hy + 0.14, side * 0.16, 0.014, 0xd8be8c);
          part(hx - 0.05, hy + 0.16, side * 0.19, 0.11, 0.02, 0.08, 0xd8be8c);
        }
      } else if (a.k === 5) {
        // Saber-tooth long canines
        for (const side of [-1, 1]) rod(hx + 0.05, hy - 0.01, side * 0.022, hx + 0.055, hy - 0.09, side * 0.022, 0.008, ivory);
      } else if (a.k === 6) {
        // Steppe Wolf ears & tail
        for (const side of [-1, 1]) rod(hx - 0.01, hy + 0.03, side * 0.025, hx - 0.02, hy + 0.08, side * 0.03, 0.011, dark);
        rod(-0.14, y + 0.02, 0, -0.26, y - 0.02, 0, 0.015, coat);
      } else if (a.k === 7) {
        // Short-faced Bear broad muzzle & rounded ears
        part(hx + 0.05, hy - 0.01, 0, 0.055, 0.042, 0.048, 0x8b6a4e);
      }
    }

    const backdrop = $('.pr-board');
    const daylight = new T.Color(0xfff4dc);
    const twilight = new T.Color(0xf69a63);
    const meltdownTint = new T.Color(0xff5a36);

    function illuminate() {
      const hour = skyTime % 24;
      const phase = ((hour - 6) * Math.PI) / 12;
      const height = Math.sin(phase);
      const elev = Math.abs(height);
      const light = T.MathUtils.smoothstep(height, -0.24, 0.4);
      const moon = height < 0;
      const stress = clamp((meltdownRisk - 55) / 45, 0, 1);

      sun.position.set((moon ? -1 : 1) * 16 * Math.cos(phase), 5 + 15 * elev, 3);
      sun.color.copy(moon ? color.set(0x98baff) : twilight).lerp(daylight, moon ? 0 : elev).lerp(meltdownTint, stress * 0.55);
      sun.intensity = (moon ? 1.05 : 2.15) * Math.min(1, elev * 5);
      sky.color.set(0x88a4ff).lerp(daylight, light).lerp(meltdownTint, stress * 0.3);
      sky.groundColor.set(0x6d618f).lerp(twilight, light);
      sky.intensity = 1.0 + 0.6 * light;
      backdrop.style.background = `radial-gradient(ellipse at center, hsl(${205 - light * 45 - stress * 130} ${28 + stress * 25}% ${18 + light * 20}%), #0c1b1d)`;
      const hStr = String(Math.floor(hour)).padStart(2, '0');
      const mStr = String(Math.floor((hour % 1) * 60)).padStart(2, '0');
      $('#pr-sky').textContent = `${lighting ? '◆ ' : moon ? '☾ ' : '☀ '}${hStr}:${mStr}`;
    }

    let builtStep = -1;
    function render(t) {
      if (builtStep !== Math.floor(days / 10) || mode === 'disaster') {
        buildProps();
        builtStep = Math.floor(days / 10);
      }
      updatePlotColors();

      // Water level rises during Great Meltdown
      waterMesh.position.y = -0.065 + meltdownFlood * 0.52;

      body.count = bones.count = stems.count = prints.count = bubbles.count = waves.count = 0;

      for (const b of tufts) {
        const bx = X(b);
        const bz = Z(b);
        const gY = elevation(bx, bz);
        const h = b.height * (0.25 + 0.75 * (b.p.grass / 100));
        const tint = b.p.grass > 50 ? 0xc2aa4c : 0x795a33;
        put(stems, bx, gY + h * 0.45, bz, 0.018, h, 0.015, tint, b.angle, 0.15);
      }

      for (const m of traces.steps) {
        const age = t - m.time;
        if (age >= m.duration) continue;
        const sx = X(m);
        const sz = Z(m);
        put(prints, sx, elevation(sx, sz) + 0.004, sz, 0.03 * m.size, 0.003, 0.02 * m.size, 0x6a492c, m.heading);
      }

      // Methane / thaw bubbles on active hazard plots
      for (const p of plots) {
        if (!p.hazard) continue;
        const px = X(p);
        const pz = Z(p);
        const bob = ((t * 1.8 + p.i) % 1) * 0.25;
        put(bubbles, px + Math.sin(t * 2 + p.i) * 0.06, elevation(px, pz) + 0.08 + bob, pz, 0.05, 0.05, 0.05, p.hazard === 'Methane seep' ? 0x8ef3ff : 0xff7b42);
      }

      // Calving icebergs during Great Meltdown
      for (const b of icebergs) {
        put(body, X(b), 0.12 + meltdownFlood * 0.3, Z(b), 0.25, 0.22, 0.25, 0xd8f5fc, b.rot);
      }

      // Drinking ripples
      for (const r of traces.rings) {
        const age = t - r.time;
        if (age >= 1.2) continue;
        const rad = 0.03 + age * 0.22;
        put(waves, X(r), -0.058, Z(r), rad, 1, rad, 0xc4f8f3);
      }

      for (const a of animals) renderFauna3D(a, reduced ? 0 : t);

      if (carrion.food > 0.05) {
        const cx = X(carrion);
        const cz = Z(carrion);
        put(body, cx, elevation(cx, cz) + 0.02, cz, 0.09, 0.05 * carrion.food, 0.07, 0x733a28);
      }

      upload(body, bones, stems, prints, bubbles, waves);
      positionCam();
      illuminate();
      renderer.render(scene, cam);

      // 2D HUD overlay on top of WebGL canvas
      ctx.clearRect(0, 0, 960, 600);
      pins = [];
      drawOverlay(project);
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px system-ui';
      for (const p of plots) {
        if (!p.hazard) continue;
        const v = project(p, 0.38);
        pins.push({ x: v.x, y: v.y, p, alert: true });
        oval(v.x, v.y, 11, 11, '#be3215');
        ctx.fillStyle = '#fff';
        ctx.fillText('!', v.x, v.y + 4);
      }
    }

    return { render, pick, pan, zoom, home, track };
  }

  // Expose read-only state hook for verification
  window.__pleistoceneReserve = {
    getState: () => ({
      mode,
      days,
      era: getEra(days).name,
      ka: Number(getEra(days).ka.toFixed(2)),
      meltdownRisk: Number(meltdownRisk.toFixed(2)),
      energy,
      animalsCount: animals.length,
      hazardsCount: plots.filter(p => p.hazard).length,
      stats: { ...stats },
      is3D: Boolean(reserve3D && !flat)
    }),
    restart: () => start()
  };
})();

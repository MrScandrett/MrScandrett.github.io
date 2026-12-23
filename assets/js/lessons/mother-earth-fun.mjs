import { computeClimate, clamp } from './climate-model.mjs';
import { hazardPools } from './earth-emergencies.mjs';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed() {
  return 1000 + Math.floor(Math.random() * 9000);
}

export function seedFromUrl() {
  if (typeof location === 'undefined') return null;
  const raw = new URLSearchParams(location.search).get('seed');
  if (!raw || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? n : null;
}

export const DECK = [
  // Original 6 events (indices 0–5)
  { title: 'A growing grid', story: 'New cities need power. Coal plants add 8 ppm CO₂.', effect: { co2: 8 }, kind: 'setback' },
  { title: 'Amazon drought', story: 'Fires reduce regional vegetation.', effect: { deforest: 5 }, kind: 'setback' },
  { title: 'Pipeline rupture', story: 'A gas leak adds 200 ppb methane.', effect: { ch4: 200 }, kind: 'setback' },
  { title: 'Freight boom', story: 'Diesel shipping adds 10 ppm CO₂.', effect: { co2: 10 }, kind: 'setback' },
  { title: 'Frontier roads', story: 'New farmland replaces vegetation.', effect: { deforest: 6 }, kind: 'setback' },
  { title: 'Thawing north', story: 'Warming soils release 150 ppb methane.', effect: { ch4: 150 }, kind: 'setback' },
  // Extra setbacks
  { title: 'Cattle boom', story: 'Ranches clear forest and add 120 ppb methane.', effect: { deforest: 3, ch4: 120 }, kind: 'setback' },
  { title: 'Air-conditioning surge', story: 'Heat waves spike power demand. +9 ppm CO₂.', effect: { co2: 9 }, kind: 'setback' },
  // Boons
  { title: 'Solar price crash', story: 'Panels are cheaper than ever. Clean power costs 1 credit less this turn.', effect: {}, kind: 'boon', perk: 'cheapClean' },
  { title: 'Green bond windfall', story: 'Investors back your plan. +2 credits this turn.', effect: {}, kind: 'boon', perk: 'bonus' },
  { title: 'Landfill gas law', story: 'New rules capture dump methane. −120 ppb methane.', effect: { ch4: -120 }, kind: 'boon' },
  { title: 'Schoolyard forests', story: 'Students plant millions of trees. Forest loss −3 points.', effect: { deforest: -3 }, kind: 'boon' }
];

export const DEFAULT_RUN = [0, 1, 2, 3, 4, 5];

function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function drawRun(seed) {
  const rand = rng(seed);
  const pool = shuffle(Array.from({ length: DECK.length - 1 }, (_, i) => i + 1), rand);
  const picks = [];
  let boons = 0;
  for (const idx of pool) {
    if (picks.length === 5) break;
    if (DECK[idx].kind === 'boon') {
      if (boons >= 2) continue;
      boons++;
    }
    picks.push(idx);
  }
  if (boons === 0) {
    const firstBoon = pool.find(idx => DECK[idx].kind === 'boon');
    picks[picks.length - 1] = firstBoon;
  }
  const cards = [DECK[0], ...picks.map(i => DECK[i])];
  const hazards = new Array(6);
  for (let r = 0; r < hazardPools.length; r++) {
    const order = shuffle(Array.from({ length: hazardPools[r].length }, (_, i) => i), rand);
    hazards[r] = order[0];
    hazards[r + 3] = order[1];
  }
  return { seed, cards, hazards };
}

export function scoreOf(s, protectedCount = 0) {
  const temp = computeClimate(s).tempAnomaly;
  const rWarm = clamp((2.5 - temp) / (2.5 - 1.5), 0, 1);
  const rForest = clamp((50 - s.deforest) / (50 - 25), 0, 1);
  const rFood = clamp((s.food - 70) / (100 - 70), 0, 1);
  const rWater = clamp((s.water - 70) / (100 - 70), 0, 1);
  const goals = [
    { id: 'warming', label: 'Warming', icon: '🌡', value: temp, text: `${temp >= 0 ? '+' : ''}${temp.toFixed(2)}°C`, ok: rWarm >= 1, ratio: rWarm },
    { id: 'forest', label: 'Forest loss', icon: '🌳', value: s.deforest, text: `${Math.round(s.deforest)}%`, ok: rForest >= 1, ratio: rForest },
    { id: 'food', label: 'Food', icon: '🌾', value: s.food, text: `${Math.floor(s.food)}%`, ok: rFood >= 1, ratio: rFood },
    { id: 'water', label: 'Water', icon: '💧', value: s.water, text: `${Math.floor(s.water)}%`, ok: rWater >= 1, ratio: rWater }
  ];
  const sum = goals.reduce((acc, g) => acc + g.ratio * 250, 0);
  const total = Math.round(sum) + 25 * protectedCount;
  const stars = total >= 900 ? 3 : total >= 700 ? 2 : total >= 450 ? 1 : 0;
  return { total, stars, goals };
}

export const ADVISORS = {
  warming: {
    name: 'Dr. Okafor',
    role: 'Climate scientist',
    icon: '🔬',
    lines: {
      ok: [
        "Warming is holding near 1.5°C. Keep that clean power coming.",
        "The energy budget is close to balance. The ocean will thank us."
      ],
      warn: [
        "We're drifting past 1.5°C. Clean power or methane capture would pull us back.",
        "Every tenth of a degree matters. Methane capture is a cheap quick win."
      ],
      danger: [
        "This path runs hot, and ice sheets don't negotiate. Fund clean power now!",
        "This forecast is well above 2°C. We need big cuts this turn."
      ]
    }
  },
  forest: {
    name: 'Ranger Tupã',
    role: 'Forest ranger',
    icon: '🌳',
    lines: {
      ok: [
        "The canopy is recovering. I heard howler monkeys back in the valley!",
        "Forest loss is under control. The birds are noisy again."
      ],
      warn: [
        "Chainsaws are winning. Restoring forests would turn this around.",
        "More farms means fewer trees. Watch that forest number."
      ],
      danger: [
        "We're losing whole forests. Restore them before the rains stop coming.",
        "The forest edge is retreating every year. Act now!"
      ]
    }
  },
  food: {
    name: 'Farmer Ruiz',
    role: 'Food council',
    icon: '🌾',
    lines: {
      ok: [
        "Granaries are full. A good harvest is coming.",
        "Plenty on the table this decade."
      ],
      warn: [
        "Harvests are thin. More farmland or water would help.",
        "Prices are creeping up at the market."
      ],
      danger: [
        "Shortages ahead! People can't eat promises.",
        "Fields are failing. Protect the harvest!"
      ]
    }
  },
  water: {
    name: 'Engineer Das',
    role: 'Water works',
    icon: '💧',
    lines: {
      ok: [
        "Reservoirs look healthy. The pumps are humming.",
        "Taps are flowing in every city."
      ],
      warn: [
        "Water's getting tight. Reuse could stretch every drop.",
        "Reservoirs are dropping faster than they refill."
      ],
      danger: [
        "Taps are running dry. Reuse water before expanding farms!",
        "Rationing is next if we don't fix the water supply."
      ]
    }
  }
};

const GOAL_ORDER = ['warming', 'forest', 'food', 'water'];

export function advise(score, turn) {
  let target = score.goals[0];
  for (const g of score.goals) {
    if (g.ratio < target.ratio) target = g;
  }
  const speakerId = target.ok ? GOAL_ORDER[turn % 4] : target.id;
  const chosen = score.goals.find(g => g.id === speakerId) || target;
  const tier = chosen.ratio >= 1 ? 'ok' : chosen.ratio >= 0.5 ? 'warn' : 'danger';
  const advisor = ADVISORS[speakerId];
  return {
    name: advisor.name,
    role: advisor.role,
    icon: advisor.icon,
    line: advisor.lines[tier][turn % 2]
  };
}

export function emergencyAdvisor(event) {
  const advisor = event.system === 'food' ? ADVISORS.food : ADVISORS.water;
  return {
    name: advisor.name,
    role: advisor.role,
    icon: advisor.icon,
    line: `Crews are standing by in the ${event.name}. Your call, Council!`
  };
}

export const TITLES = [
  'A Hard Century',
  'Hanging On',
  'Steady Steward',
  'Guardian of Mother Earth'
];

const BEST_KEY = 'mother-earth-best';

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(n) {
  try {
    const prev = loadBest();
    if (n > prev) {
      localStorage.setItem(BEST_KEY, String(n));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function banner(host, title, line, tone = '') {
  if (!host) return;
  host.querySelectorAll('.turn-banner').forEach(el => el.remove());
  const el = document.createElement('div');
  el.className = tone ? `turn-banner ${tone}` : 'turn-banner';
  el.setAttribute('aria-hidden', 'true');
  const strong = document.createElement('strong');
  strong.textContent = title;
  const span = document.createElement('span');
  span.textContent = line;
  el.append(strong, span);
  host.append(el);
  setTimeout(() => el.remove(), 2200);
}

const CONFETTI_HUES = [160, 45, 200, 320, 90];

export function confetti(host) {
  if (!host) return;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.setProperty('--fallh', `${(host.clientHeight || 580) + 20}px`);
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('i');
    piece.style.setProperty('--x', `${Math.random() * 100}%`);
    piece.style.setProperty('--d', `${(Math.random() * 0.8).toFixed(2)}s`);
    piece.style.setProperty('--h', String(CONFETTI_HUES[i % CONFETTI_HUES.length]));
    piece.style.setProperty('--r', `${Math.round((Math.random() * 2 - 1) * 540)}deg`);
    wrap.append(piece);
  }
  host.append(wrap);
  setTimeout(() => wrap.remove(), 3500);
}

export function floatDelta(el, n) {
  if (!el || !n) return;
  const span = document.createElement('span');
  span.className = `score-delta ${n >= 0 ? 'up' : 'down'}`;
  span.setAttribute('aria-hidden', 'true');
  span.textContent = `${n >= 0 ? '+' : ''}${n}`;
  const remove = () => span.remove();
  span.addEventListener('animationend', remove, { once: true });
  el.append(span);
  setTimeout(remove, 1200);
}

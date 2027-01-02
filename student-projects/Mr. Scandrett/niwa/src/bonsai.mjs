/* bonsai.mjs: the living tree, as numbers (pure). Everything that can happen to it is here; tree-view.mjs draws it.
 *
 * The rules follow real bonsai care, sped up: water when the surface starts to dry and never leave the pot soggy, feed while the
 * tree is growing, trim new shoots, wire a branch and take the wire off before it bites, give sun but shelter maples from the
 * worst heat, and repot every couple of years at the end of winter.
 *
 * Time only moves through step(tree, days), in small slices, so one long step and many short ones end in the same place. */
import { SEASON_DAYS, YEAR_DAYS, rains, seasonOf, termOf, warmth } from './calendar.mjs';

export const SPECIES = {
  pine: { name: 'Black pine', jp: '黒松', romaji: 'kuromatsu', thirst: 0.8, growth: 0.9, evergreen: true, about: 'Tough and slow. Loves full sun and hates wet feet.' },
  maple: { name: 'Japanese maple', jp: '紅葉', romaji: 'momiji', thirst: 1.15, growth: 1.1, scorches: true, about: 'Turns red in autumn. Thirsty, and its leaves scorch in the great heat.' },
  cherry: { name: 'Flowering cherry', jp: '桜', romaji: 'sakura', thirst: 1.25, growth: 1, about: 'Blossoms for a few days each spring. Drinks more than the others.' },
};
export const STYLES = {
  chokkan: { name: 'Formal upright', jp: '直幹', about: 'A straight trunk, like a tree alone in an open field.' },
  moyogi: { name: 'Informal upright', jp: '模様木', about: 'The trunk curves but the top stands over the roots.' },
  shakan: { name: 'Slanting', jp: '斜幹', about: 'Leaning, as if the wind always blew one way.' },
  kengai: { name: 'Cascade', jp: '懸崖', about: 'Falling below the pot, like a pine on a sea cliff.' },
};
export const PADS = 9, WIRE_SETS = 16, WIRE_BITES = 26;   // days until the bend holds; days until the wire cuts in
const SLICE = 0.05, clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function newTree({ species = 'pine', day = 12, generation = 1, seed = 1 } = {}) {
  return { species: SPECIES[species] ? species : 'pine', generation, seed, day, born: day, water: 0.72, food: 0.6, health: 0.85, pests: 0, roots: 0.25, soggy: 0, shade: 0, place: 'sun',
    shoots: Array.from({ length: PADS }, (_, i) => 0.25 + 0.05 * (i % 4)), style: 'moyogi', from: 'moyogi', bend: 1, wire: null, scars: 0, alive: true, cause: '', care: { water: 0, feed: 0, trim: 0, wire: 0, pests: 0, repot: 0 } };
}
const rand = (t) => { t.seed = (t.seed * 1103515245 + 12345) % 2147483648; return t.seed / 2147483648; };
export const isGrowing = (day) => { const s = seasonOf(day).id; return s === 'spring' || s === 'summer' || termOf(day) < 16 && s === 'autumn'; };
export const thirstAt = (t, day = t.day) => SPECIES[t.species].thirst * (0.06 + 0.18 * warmth(day)) * (t.place === 'sun' ? 1 : 0.62);

function slice(t, dt) {
  const kind = SPECIES[t.species], warm = warmth(t.day), growing = isGrowing(t.day), open = t.place !== 'eaves';
  t.water = clamp(t.water - thirstAt(t) * dt + (open && rains(t.day) ? 0.55 * dt : 0));
  t.soggy = t.water > 0.9 ? t.soggy + dt : Math.max(0, t.soggy - dt * 1.5);
  t.food = clamp(t.food - (growing ? 0.028 : 0.006) * dt, 0, 1.3);
  t.shade = open ? Math.max(0, t.shade - dt * 2) : t.shade + (growing ? dt : 0);
  // Aphids and mites find a tree in warm, still weather, and a weak tree first.
  if (t.pests > 0) t.pests = clamp(t.pests + 0.07 * (0.4 + warm) * dt); else if (warm > 0.45 && rand(t) < 0.03 * (1.6 - t.health) * dt) t.pests = 0.12;
  t.roots = clamp(t.roots + (growing ? 0.0075 : 0) * dt, 0, 1.3);

  let harm = 0, worst = '', most = 0;
  const hurt = (amount, cause) => { harm += amount; if (amount > most) { most = amount; worst = cause; } };
  if (t.water < 0.15) hurt(0.05 + 0.09 * (1 - t.water / 0.15), 'thirst');
  if (t.soggy > 2.5) hurt(0.05, 'root rot from soggy soil');
  if (t.food < 0.05) hurt(0.012, 'hunger'); if (t.food > 1) hurt(0.05, 'too much fertilizer');
  if (t.pests > 0.35) hurt(0.05 * t.pests, 'pests');
  if (t.roots > 1) hurt(0.014, 'crowded roots');
  if (t.shade > 8) hurt(0.016, 'too little sun');
  if (kind.scorches && t.place === 'sun' && termOf(t.day) >= 10 && termOf(t.day) <= 11) hurt(0.035, 'scorched leaves');
  if (t.wire) {
    t.wire += dt; t.bend = clamp(t.wire / WIRE_SETS);
    if (t.wire > WIRE_BITES) { t.scars = clamp(t.scars + 0.03 * dt); hurt(0.012, 'wire cutting into the bark'); }
  }
  t.health = clamp(t.health - harm * dt + (harm ? 0 : 0.035 * dt * (growing ? 1 : 0.5)));
  const push = 0.05 * kind.growth * warm * (growing ? 1 : 0) * t.health * (0.4 + Math.min(t.food, 1));
  for (let i = 0; i < PADS; i++) t.shoots[i] = Math.min(1.4, t.shoots[i] + push * (0.75 + 0.5 * ((i * 7) % 5) / 4) * dt);
  t.day += dt;
  if (t.health <= 0) { t.alive = false; t.cause = worst || 'neglect'; }
}
/* `floor`: while you are away the neighbour keeps the tree from falling below this health. */
export function step(t, days, floor = 0) {
  let left = days;
  while (left > 1e-9) {
    const dt = Math.min(SLICE, left); left -= dt;
    if (!t.alive) { t.day += dt; continue; }
    slice(t, dt);
    if (floor && t.health < floor) { t.health = floor; t.alive = true; t.cause = ''; t.water = Math.max(t.water, 0.5); t.soggy = 0; }
  }
  return t;
}

/* Time away: a real day is three garden days, and never more than six, so a weekend does not cost anyone their tree. */
export const daysAway = (ms) => clamp(ms / 864e5 * 3, 0, 6);
export function catchUp(t, ms) { const days = daysAway(ms), before = t.health; if (t.alive) step(t, days, Math.min(before, 0.35)); return { days, looked: days > 0.5 }; }

/* ── What you can do. Each returns a sentence about what happened. ── */
export const actions = {
  water(t) {
    const was = t.water; t.water = clamp(t.water + 0.5); t.care.water++;
    if (was > 0.8) return 'The soil was still wet. Roots need air too: wait until the surface starts to dry.';
    return was < 0.15 ? 'The dry soil drinks it up. That was close.' : 'Water runs out of the drainage holes. The whole root ball is wet.';
  },
  feed(t) {
    t.food += 0.35; t.care.feed++;
    if (t.food > 1) return 'That is too much. Extra fertilizer burns roots instead of helping.';
    return isGrowing(t.day) ? 'Rapeseed cakes on the soil. They feed the roots a little at each watering.' : 'The tree is resting, so it will hardly use this until spring.';
  },
  trim(t, i) {
    if (!(i >= 0 && i < PADS)) return ''; const was = t.shoots[i]; t.shoots[i] = 0.06; t.care.trim++;
    if (was < 0.2) { t.health = clamp(t.health - 0.03, 0.02); return 'There was nothing to trim there. Cutting good leaves costs the tree energy.'; }
    return 'The long shoots come off and light reaches the inner leaves.';
  },
  mist(t) { const had = t.pests > 0.02; t.pests = 0; t.care.pests++; return had ? 'You rinse the pests from under the leaves.' : 'You rinse the leaves. No pests today.'; },
  move(t, place) { t.place = place; return place === 'eaves' ? 'Under the eaves: shade, and no rain.' : 'Out in the open: full sun, and any rain that falls.'; },
  wire(t, style) {
    if (t.wire) return 'Take the old wire off first.'; if (!STYLES[style] || style === t.style) return 'The trunk already has that shape.';
    t.from = t.style; t.style = style; t.bend = 0; t.wire = 1e-6; t.care.wire++;
    return `Copper wire on. The bend needs about ${WIRE_SETS} days to hold. Take the wire off before day ${WIRE_BITES}.`;
  },
  unwire(t) {
    if (!t.wire) return 'There is no wire to take off.'; const early = t.bend < 1; t.wire = null;
    if (early) { const keep = t.bend; t.bend = keep; return `Too early: the trunk springs back and holds ${Math.round(keep * 100)}% of the bend.`; }
    return t.scars > 0.05 ? 'The wire left marks in the bark. They take years to fade.' : 'The bend holds, and the bark is clean.';
  },
  repot(t) {
    const spring = termOf(t.day) < 4 || termOf(t.day) > 21; t.care.repot++;
    if (t.roots < 0.45) { t.health = clamp(t.health - 0.15, 0.02); return 'The roots had plenty of room. Repotting for no reason sets the tree back.'; }
    t.roots = 0.1; t.soggy = 0; t.water = Math.max(t.water, 0.6);
    if (!spring) { t.health = clamp(t.health - 0.22, 0.02); return 'Repotted, but in the wrong season: it shocks the tree. Late winter to early spring is best.'; }
    return 'A third of the roots trimmed, fresh gritty soil in. Just before spring growth is the right time.';
  },
};

/* What the tree is showing, most urgent first. level 2: act now. level 1: soon. */
export function needs(t) {
  if (!t.alive) return [{ id: 'dead', level: 2, text: `The tree has died: ${t.cause}.` }];
  const out = [], say = (id, level, text) => out.push({ id, level, text });
  if (t.water < 0.15) say('water', 2, 'The soil is bone dry'); else if (t.water < 0.36) say('water', 1, 'The surface is drying');
  if (t.soggy > 2.5) say('soggy', 2, 'The soil is soggy: stop watering, move it under the eaves'); else if (t.soggy > 1.2) say('soggy', 1, 'The soil has been wet a while');
  if (t.pests > 0.35) say('pests', 2, 'Pests are spreading'); else if (t.pests > 0) say('pests', 1, 'A few pests under the leaves');
  if (t.food > 1) say('burn', 2, 'Too much fertilizer'); else if (t.food < 0.05) say('feed', 2, 'Starving'); else if (t.food < 0.25 && isGrowing(t.day)) say('feed', 1, 'Leaves are getting pale: feed it');
  if (t.wire > WIRE_BITES - 1) say('wire', 2, 'The wire is cutting into the bark'); else if (t.wire && t.bend >= 1) say('wire', 1, 'The bend has set: take the wire off');
  if (SPECIES[t.species].scorches && t.place === 'sun' && termOf(t.day) >= 10 && termOf(t.day) <= 11) say('scorch', 2, 'The great heat is scorching the leaves');
  if (t.shade > 8) say('shade', 1, 'It needs more sun');
  if (t.roots > 1) say('repot', 1, 'The roots fill the pot: repot in late winter');
  if (Math.max(...t.shoots) > 0.8) say('trim', 1, 'Long shoots are hiding its shape');
  return out.sort((a, b) => b.level - a.level);
}
export const shape = (t) => clamp(1 - t.shoots.reduce((n, s) => n + Math.max(0, s - 0.3), 0) / PADS) * (0.7 + 0.3 * t.bend) * (1 - 0.3 * t.scars);
export const beauty = (t) => (t.alive ? clamp(0.5 * t.health + 0.5 * shape(t)) : 0);
/* Trunks thicken with age, quickly at first. */
export const girth = (t) => 0.75 + 0.5 * (1 - Math.exp(-(t.day - t.born) / (YEAR_DAYS * 3)));

const num = (v, lo, hi, usual) => (Number.isFinite(v) ? clamp(v, lo, hi) : usual);
/* A saved tree, rebuilt field by field. Anything odd becomes an ordinary value. */
export function readTree(s) {
  if (!s || typeof s !== 'object') return null;
  const t = newTree({ species: s.species, generation: Math.round(num(s.generation, 1, 999, 1)), seed: num(s.seed, 0, 2147483647, 1), day: num(s.day, 0, 1e6, 12) });
  Object.assign(t, { born: num(s.born, 0, t.day, t.day), water: num(s.water, 0, 1, 0.7), food: num(s.food, 0, 1.3, 0.6), health: num(s.health, 0, 1, 0.8), pests: num(s.pests, 0, 1, 0), roots: num(s.roots, 0, 1.3, 0.3), soggy: num(s.soggy, 0, 99, 0), shade: num(s.shade, 0, 999, 0),
    place: ['sun', 'eaves'].includes(s.place) ? s.place : 'sun', style: STYLES[s.style] ? s.style : 'moyogi', from: STYLES[s.from] ? s.from : 'moyogi', bend: num(s.bend, 0, 1, 1), wire: s.wire > 0 ? num(s.wire, 0, 999, null) : null, scars: num(s.scars, 0, 1, 0), alive: s.alive !== false, cause: String(s.cause || '').slice(0, 60) });
  if (Array.isArray(s.shoots) && s.shoots.length === PADS) t.shoots = s.shoots.map((v) => num(v, 0, 1.4, 0.3));
  for (const k of Object.keys(t.care)) t.care[k] = Math.round(num(s.care?.[k], 0, 1e6, 0));
  return t;
}
export { SEASON_DAYS, YEAR_DAYS };
export const ageOf = (t) => t.day - t.born;

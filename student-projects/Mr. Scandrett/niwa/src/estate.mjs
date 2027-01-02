/* estate.mjs: the nursery business and the family (pure). Seeds and pots become trees; trees become coins; coins become room for more.
 *
 * One tree is always on the care bench (state.tree). The others are rows: in a rack, or out in the garden on one of the SITES.
 * A tree standing in the garden does not use up a rack space, so favorites are never in the way of the business.
 * Crafts are part of the business too: folded paper sells in the shop, and a bowl mended with gold sells as it is, or becomes a pot.
 * Nothing here draws or plays a sound: trade() and call() change the numbers, nursery.mjs and script.js show them. */
import { SPECIES, ageOf, beauty, newTree, readTree, step } from './bonsai.mjs';
import { MODELS } from './folds.mjs';
import { BEDS, CROPS, MOST_FRUIT, SHAPES, SPOOL, SPOOL_COST, canClamp, fruitPrice, growth } from './fruit.mjs';

export const prices = { pine: 6, maple: 10, cherry: 14 };
export const pots = { earth: ['Earthenware', '#895037'], jade: ['Celadon', '#77aa99'], blue: ['Indigo', '#375675'] };
/* A bowl mended with gold is a pot as well. Each one is its own (the seed is how it broke), so bowls are kept as a list, not a count. */
export const GOLD = ['Gold-mended bowl', '#c9973a'], potInfo = (pot) => (pot === 'gold' ? GOLD : pots[pot] || ['Family pot', '#754636']);
export const KIT_COST = 30, BOWL_PRICE = 55, PAPER_COST = 6, PACK = 5, MOST_BOWLS = 12, MOST_WORKS = 60, FULL_PRICE = 3;   // folded pieces a day the shop takes at full price
export const SIZES = { small: { name: 'Small', across: '7.5 cm', sheets: 1, scale: 0.72, worth: 0.8 }, medium: { name: 'Medium', across: '15 cm', sheets: 1, scale: 1, worth: 1 }, large: { name: 'Large', across: '30 cm', sheets: 2, scale: 1.18, worth: 1.6 } };
/* Printed papers. The woodblock is bought once; after that every sheet can be printed with it. */
export const DESIGNS = {
  plain: { name: 'Plain dye', jp: '無地', cost: 0, worth: 0 }, ichimatsu: { name: 'Checks', jp: '市松', cost: 0, worth: 1 }, seigaiha: { name: 'Waves', jp: '青海波', cost: 20, worth: 3 },
  asanoha: { name: 'Hemp leaf', jp: '麻の葉', cost: 30, worth: 4 }, sakura: { name: 'Blossom', jp: '桜', cost: 40, worth: 5 }, kinpaku: { name: 'Gold leaf', jp: '金箔', cost: 90, worth: 10 },
};
/* Places to stand a favorite. Saves hold the index, so add to the end and never reorder. */
export const sites = [
  { name: 'Gate', x: -2.1, z: 11.7 }, { name: 'Pond', x: 3.9, z: 4.7 }, { name: 'Sand court', x: -5.4, z: 4.6 }, { name: 'Veranda', x: 3.3, z: -8.2 },
  { name: 'Bridge', x: 7.5, z: 8.9 }, { name: 'Koto stage', x: 15, z: -6.1 }, { name: 'Shed', x: 10.3, z: 11.9 }, { name: 'Tea house corner', x: -7.7, z: -10.2 },
];
export const POT_COST = 8, KILN_COST = 45, GROWN = 3, SEEDS_AT = 10, BASKETS = 2;   // days until a tree sells; days until it gives seed; baskets a day
export const capacity = (e) => 4 + e.racks * 3;
export const stored = (e) => 1 + e.rows.filter((r) => r.site === null).length;       // the bench counts as one
export const shown = (e) => e.rows.filter((r) => r.site !== null).length;
export const rackCost = (e) => 60 + e.racks * 35;
export const value = (t) => (!t.alive || ageOf(t) < GROWN ? 0 : prices[t.species] + 8 + Math.round(18 * beauty(t) + Math.min(30, ageOf(t) - GROWN) + Math.min(8, t.care.trim * 2)));
/* A gold bowl raises the price by more than it earns alone, and a better tree shows it off better. */
export const goldBonus = (t) => 60 + Math.round(40 * beauty(t));
export const price = (row) => { const n = value(row.tree); return n && row.pot === 'gold' ? n + goldBonus(row.tree) : n; };
const today = (state) => Math.floor(state.tree.day), soldToday = (state) => (state.estate.shop.day === today(state) ? state.estate.shop.n : 0);
export const fullPriceLeft = (state) => Math.max(0, FULL_PRICE - soldToday(state));
export const workPrice = (state, w) => { const full = Math.round((3 + MODELS[w.model].steps.length + DESIGNS[w.design].worth) * SIZES[w.size].worth); return fullPriceLeft(state) ? full : Math.ceil(full / 2); };
export const kitToday = (state) => state.estate.kitDay !== today(state);
/* Pine seed is always on the ground. The others come from a grown tree of your own. */
export const canSeed = (state, species) => species === 'pine' || [state.tree, ...state.estate.rows.map((r) => r.tree)].some((t) => t.alive && t.species === species && ageOf(t) >= SEEDS_AT);
export const basketsLeft = (state) => { const g = state.estate.gathered; return g.day === Math.floor(state.tree.day) ? BASKETS - g.n : BASKETS; };

const count = (n, max = 999, fallback = 0) => (Number.isSafeInteger(n) && n >= 0 ? Math.min(n, max) : fallback);
const own = (o, k) => Object.hasOwn(o, k), siteOf = (n) => (Number.isInteger(n) && sites[n] ? n : null);
const isSeed = (n) => Number.isFinite(n) && n >= 0 && n <= 1;
const readPot = (o) => (o?.pot === 'gold' && isSeed(o.bowl) ? { pot: 'gold', bowl: o.bowl } : { pot: own(pots, o?.pot) ? o.pot : null, bowl: null });
const readWork = (w) => (w && own(MODELS, w.model) && own(SIZES, w.size) && own(DESIGNS, w.design) ? { model: w.model, size: w.size, design: w.design, color: Number.isInteger(w.color) && w.color >= 0 && w.color < 8 ? w.color : null } : null);
const readBed = (b) => (b && own(CROPS, b.crop) && Number.isFinite(b.planted) ? { crop: b.crop, planted: b.planted, mold: own(SHAPES, b.mold) ? b.mold : null } : null);
/* Pots on and off the shelf. `bowl` picks one of the gold bowls. */
const hasPot = (e, key, bowl) => (key === 'gold' ? (bowl === undefined ? e.bowls.length > 0 : e.bowls.includes(bowl)) : own(pots, key) && e.pots[key] > 0);
function takePot(e, key, bowl = e.bowls.at(-1)) { if (key === 'gold') { e.bowls.splice(e.bowls.indexOf(bowl), 1); return { pot: 'gold', bowl }; } e.pots[key]--; return { pot: key, bowl: null }; }
function shelve(e, { pot, bowl }) { if (pot === 'gold') e.bowls.push(bowl); else if (pot) e.pots[pot] = Math.min(999, e.pots[pot] + 1); }
/* The bench tree has died: its pot is washed and goes back on the shelf. */
export function clearBench(e) { shelve(e, e.bench); e.bench = { pot: null, bowl: null, keep: false, site: null }; }
export function estate(data) {
  const stock = (keys, had) => Object.fromEntries(Object.keys(keys).map((k) => [k, count(had?.[k])]));
  const e = {
    coins: count(data?.coins, 1e9, 32), racks: count(data?.racks, 4), sold: count(data?.sold, 1e6), seal: data?.seal === true, kiln: data?.kiln === true,
    seeds: stock(prices, data?.seeds), pots: stock(pots, data?.pots), clay: count(data?.clay, 999, 2), gathered: { day: count(data?.gathered?.day, 1e6), n: count(data?.gathered?.n, BASKETS) },
    bench: { ...readPot(data?.bench), keep: !!data?.bench?.keep, site: data?.bench?.keep ? siteOf(data.bench.site) : null },
    rows: [], visits: count(data?.visits, 1e6), nextVisit: Number.isFinite(data?.nextVisit) ? Math.max(0, Math.min(1200, data.nextVisit)) : 0, last: count(data?.last, 3, 3), dare: readDare(data?.dare), won: count(data?.won, 1e6),
    kits: count(data?.kits, 99, 1), kitDay: Number.isSafeInteger(data?.kitDay) ? data.kitDay : -1, paper: count(data?.paper, 999, 5), shop: { day: count(data?.shop?.day, 1e6), n: count(data?.shop?.n, 1e6) },
    bowls: (Array.isArray(data?.bowls) ? data.bowls : []).filter(isSeed).slice(0, 99), works: (Array.isArray(data?.works) ? data.works : []).map(readWork).filter(Boolean).slice(0, MOST_WORKS), designs: Object.keys(DESIGNS).filter((k) => !DESIGNS[k].cost || (Array.isArray(data?.designs) && data.designs.includes(k))),
  };
  // The fruit garden: one watermelon seed and enough filament for one mold to begin with, in older gardens too.
  e.fruitSeeds = data?.fruitSeeds ? stock(CROPS, data.fruitSeeds) : { ...stock(CROPS), suika: 1 }; e.molds = stock(SHAPES, data?.molds); e.filament = count(data?.filament, 999, 1);
  e.beds = Array.from({ length: BEDS }, (_, i) => readBed(data?.beds?.[i])); e.fruits = (Array.isArray(data?.fruits) ? data.fruits : []).filter((f) => f && own(CROPS, f.crop) && (f.shape === null || own(SHAPES, f.shape))).slice(0, MOST_FRUIT).map(({ crop, shape }) => ({ crop, shape }));
  if (!data) { e.seeds.maple = 1; e.pots.earth = 1; }
  const used = new Set();
  for (const row of Array.isArray(data?.rows) ? data.rows : []) {
    if (!own(SPECIES, row?.tree?.species)) continue;
    const tree = readTree(row.tree); if (!tree?.alive) continue;
    const keep = !!row.keep, at = keep ? siteOf(row.site) : null, site = used.has(at) ? null : at;
    if (site === null && stored(e) >= capacity(e)) continue;
    if (site !== null) used.add(site);
    e.rows.push({ tree, keep, site, ...readPot(row) });
  }
  return e;
}

/* Hana waters and feeds everything that is not on the bench. She does not trim: shape is the keeper's work, and it sets the price. */
export function tend(state) {
  for (const { tree } of state.estate.rows) {
    const days = Math.min(6, state.tree.day - tree.day); if (days <= 0) continue;
    if (tree.water < 0.34) tree.water = 0.72; if (tree.food < 0.18) tree.food = 0.6;
    step(tree, days, Math.min(tree.health, 0.55));
  }
}

/* A tree coming off the bench goes back to its place in the garden if that is still free, or else needs a rack space. */
const homeOf = (e, except) => (e.bench.site !== null && !e.rows.some((r) => r !== except && r.site === e.bench.site) ? e.bench.site : null);
export function canBench(state, key) {
  const e = state.estate, row = e.rows[key]; if (!row || !state.tree.alive) return false;
  return stored(e) - (row.site === null ? 1 : 0) + (homeOf(e, row) === null ? 1 : 0) <= capacity(e);
}
/* Does one thing, and says whether it happened. A refused trade changes nothing. */
export function trade(state, action, key, arg, bowl) {
  const e = state.estate, row = e.rows[key], pay = (n) => { if (e.coins < n) return false; e.coins -= n; return true; };
  switch (action) {
    case 'seed': if (!own(prices, key) || e.seeds[key] >= 999 || !pay(prices[key])) return false; e.seeds[key]++; break;
    case 'pot': if (!own(pots, key) || e.pots[key] >= 999 || !pay(POT_COST)) return false; e.pots[key]++; break;
    case 'gather': {
      const species = key ?? 'pine', left = basketsLeft(state);
      if (!own(prices, species) || !canSeed(state, species) || left <= 0 || e.clay >= 999 || e.seeds[species] >= 999) return false;
      e.gathered = { day: Math.floor(state.tree.day), n: BASKETS - left + 1 }; e.clay++; e.seeds[species]++; break;
    }
    case 'kiln': if (e.kiln || !pay(KILN_COST)) return false; e.kiln = true; break;
    case 'make': { const clay = e.kiln ? 1 : 2; if (!own(pots, key) || e.clay < clay || e.pots[key] >= 999) return false; e.clay -= clay; e.pots[key]++; break; }
    case 'plant':
      if (!own(prices, key) || !e.seeds[key] || !hasPot(e, arg, bowl) || stored(e) >= capacity(e)) return false;
      e.seeds[key]--; e.rows.push({ ...takePot(e, arg, bowl), site: null, keep: false, tree: newTree({ species: key, day: state.tree.day, generation: 1 + Math.floor(Math.random() * 998) }) }); break;
    case 'rack': if (e.racks >= 4 || !pay(rackCost(e))) return false; e.racks++; break;
    case 'bench': {
      if (!canBench(state, key)) return false;
      const back = homeOf(e, row), { pot, bowl: seed, keep } = e.bench; e.rows[key] = { pot, bowl: seed, keep, site: back, tree: state.tree };
      state.tree = row.tree; state.display = null; e.bench = { pot: row.pot, bowl: row.bowl, keep: row.keep, site: row.site }; break;
    }
    case 'keep':
      if (key === 'bench') { e.bench.keep = !e.bench.keep; if (!e.bench.keep) e.bench.site = null; break; }
      if (!row || (row.site !== null && stored(e) >= capacity(e))) return false; row.keep = !row.keep; if (!row.keep) row.site = null; break;
    case 'place':
      if (!row || !row.keep || (arg !== null && (siteOf(arg) === null || e.rows.some((r) => r.site === arg))) || (arg === null && row.site !== null && stored(e) >= capacity(e))) return false;
      row.site = arg; break;
    case 'repot': {   // into another pot from the shelf; the old one goes back
      const at = key === 'bench' ? e.bench : row; if (!at || (key === 'bench' && !state.tree.alive) || at.pot === arg && arg !== 'gold' || !hasPot(e, arg, bowl)) return false;
      const was = { pot: at.pot, bowl: at.bowl }; Object.assign(at, takePot(e, arg, bowl)); shelve(e, was); break;
    }
    case 'paper': if (e.paper + PACK > 999 || !pay(PAPER_COST)) return false; e.paper += PACK; break;
    case 'kit': if (!kitToday(state) || e.kits >= 99 || !pay(KIT_COST)) return false; e.kits++; e.kitDay = today(state); break;
    case 'design': if (!own(DESIGNS, key) || e.designs.includes(key) || !pay(DESIGNS[key].cost)) return false; e.designs.push(key); break;
    case 'fold': { const w = readWork(key); if (!w || !e.designs.includes(w.design) || e.paper < SIZES[w.size].sheets || e.works.length >= MOST_WORKS) return false; e.paper -= SIZES[w.size].sheets; e.works.push(w); break; }
    case 'mend': if (!isSeed(key) || !e.kits || e.bowls.includes(key) || e.bowls.length >= MOST_BOWLS) return false; e.kits--; e.bowls.push(key); break;
    case 'sellbowl': if (!e.bowls.includes(key)) return false; e.bowls.splice(e.bowls.indexOf(key), 1); e.coins += BOWL_PRICE; break;
    case 'sellwork': { const w = e.works[key]; if (!w) return false; e.coins += workPrice(state, w); e.shop = { day: today(state), n: soldToday(state) + 1 }; e.works.splice(key, 1); break; }
    case 'fruitseed': if (!own(CROPS, key) || e.fruitSeeds[key] >= 999 || !pay(CROPS[key].cost)) return false; e.fruitSeeds[key]++; break;
    case 'filament': if (e.filament + SPOOL > 999 || !pay(SPOOL_COST)) return false; e.filament += SPOOL; break;
    case 'print': if (!own(SHAPES, key) || !e.filament || e.molds[key] >= 999) return false; e.filament--; e.molds[key]++; break;
    case 'sow': if (e.beds[key] !== null || !own(CROPS, arg) || !e.fruitSeeds[arg]) return false; e.fruitSeeds[arg]--; e.beds[key] = { crop: arg, planted: state.tree.day, mold: null }; break;
    case 'clamp': if (!e.beds[key] || !own(SHAPES, arg) || !e.molds[arg] || !canClamp(e.beds[key], state.tree.day)) return false; e.molds[arg]--; e.beds[key].mold = arg; break;
    case 'harvest': { const bed = e.beds[key]; if (!bed || growth(bed, state.tree.day) < 1 || e.fruits.length >= MOST_FRUIT) return false; if (bed.mold) e.molds[bed.mold]++; e.fruits.push({ crop: bed.crop, shape: bed.mold }); e.beds[key] = null; break; }
    case 'sellfruit': if (!e.fruits[key]) return false; e.coins += fruitPrice(e.fruits[key]); e.fruits.splice(key, 1); break;
    case 'sell': if (!row || row.keep || !value(row.tree)) return false; e.coins += price(row); e.sold++; e.rows.splice(key, 1); break;
    default: return false;
  }
  if (e.sold >= 3 && e.racks && shown(e) >= 2) e.seal = true;
  return true;
}

/* ── The family ──────────────────────────────────────────────────────
 * A relative comes now and then, furious, and leaves you a dare. The next one to come settles it: done, and the purse pays out;
 * not done, and the family charges a small fee. They never take a tree. */
/* The joke: nobody in the family has ever heard of you, and your name is not from anywhere near here. The joke is on them, never on the name.
 * You inherit for who you are: you made the world happier, with skillful patience and a calm mind. Each relative fails one of the three. */
export const family = [
  { name: 'Aunt Chiyo', color: '#903645', wants: 'sales',
    angry: 'I kept this family’s accounts for thirty years. You are not in them. Who are you?',
    again: 'I went through the family tree again. All 412 names. Still no you.',
    sealed: 'The seal is real. I had it checked. Twice. So I have added you to the family tree. In pencil.',
    why: 'The deed asks for skillful patience. I have plenty! I once waited four whole minutes for tea. And it goes to a stranger, with a name I had to ask the lawyer to spell.' },
  { name: 'Cousin Ren', color: '#354970', wants: 'coins',
    angry: 'Cousin? I have met all my cousins. You are not one. Your bonsai days are numbered.',
    again: 'Still here? I asked the whole valley about your name. The postman thought it was a brand of soup.',
    sealed: 'Fine. It is yours. I have been practicing your name. I still think the pond would hold forty cars.',
    why: 'The deed asks for a calm mind. I AM CALM! I am the calmest person in this family! And it goes to somebody none of us has ever met.' },
  { name: 'Uncle Isao', color: '#65412b', wants: 'shown',
    angry: 'I am furious. I had a buyer for this whole hillside. Then the lawyer read out your name, and we all said: “Who?”',
    again: 'I came to see the garden fail. I have been telling the neighbors that you are a spelling mistake.',
    sealed: 'The buyer went away. He said the garden was too beautiful to knock down. Hmph. I tell people we are related now.',
    why: 'The deed asks who made the world a happier place. I made it a more expensive place. Is that not close enough? And your name is not from any valley on my map.' },
];
const DARES = {
  sales: { most: 1e6, have: (e) => e.sold, next: (e) => e.sold + (e.sold < 6 ? 2 : 4), text: (n, more) => `Sell ${more} more tree${more === 1 ? '' : 's'} before one of us comes back.`, short: 'trees sold' },
  coins: { most: 1e9, have: (e) => e.coins, next: (e) => Math.max(60, Math.ceil((e.coins + 40) / 20) * 20), text: (n) => `Have ${n} coins in the purse when we come back.`, short: 'coins in the purse' },
  shown: { most: sites.length, have: shown, next: (e) => shown(e) + 1, text: (n) => `Have ${n} favorite${n === 1 ? '' : 's'} standing in the garden when we come back.`, short: 'favorites in the garden' },
};
function readDare(d) { return d && own(DARES, d.kind) && Number.isSafeInteger(d.goal) && d.goal > 0 && d.goal <= DARES[d.kind].most && Number.isSafeInteger(d.from) && family[d.from] ? { kind: d.kind, goal: d.goal, from: d.from, text: String(d.text || '').slice(0, 120) } : null; }
export const dareState = (e) => { if (!e.dare) return null; const d = DARES[e.dare.kind], have = Math.min(e.dare.goal, d.have(e)); return { have, goal: e.dare.goal, done: have >= e.dare.goal, short: d.short }; };
export const prize = (e) => 20 + Math.min(40, e.won * 5), FEE = 8;

/* Counts down to the next visit. True once someone is due; they stay due until call(). */
export function due(e, seconds, random = Math.random) {
  if (!e.nextVisit) e.nextVisit = 300 + Math.floor(random() * 420);
  e.nextVisit = Math.max(0.001, e.nextVisit - seconds); return e.nextVisit <= 0.001;
}
/* Someone arrives: settles the last dare, and sets another. Never the same person twice running. */
export function call(e, random = Math.random) {
  e.nextVisit = 480 + Math.floor(random() * 720);
  const was = e.last; e.last = was === 3 ? Math.floor(random() * 3) : (was + 1 + Math.floor(random() * 2)) % 3; e.visits++;
  const who = family[e.last], old = dareState(e), lines = [e.seal ? who.sealed : e.visits <= family.length ? who.angry : who.again]; let settled = null;
  if (old) {
    if (old.done) { const coins = prize(e); e.coins = Math.min(1e9, e.coins + coins); e.won++; settled = { won: true, coins }; lines.push(`You did what ${family[e.dare.from].name} asked. A promise is a promise: ${coins} coins.`); }
    else { const coins = Math.min(FEE, e.coins); e.coins -= coins; settled = { won: false, coins }; lines.push(`You did not do what ${family[e.dare.from].name} asked: ${old.have} of ${old.goal} ${old.short}. ${coins ? `The family fee is ${coins} coins.` : 'There is not even a coin here to charge you.'} Work harder.`); }
  }
  let kind = who.wants; if (kind === 'shown' && shown(e) >= sites.length) kind = 'sales';
  const d = DARES[kind], goal = d.next(e); e.dare = { kind, goal, from: e.last, text: d.text(goal, goal - d.have(e)) };
  lines.push(e.dare.text); return { ...who, lines, settled };
}

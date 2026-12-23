/* A guitarist's left hand: which finger goes where, whether a hand can reach it, and what it costs to get from one grip
   to the next. Pure. Frets run low string to high, a number per string (0 open) or anything else for a muted one.
   Reach is measured in millimetres on a full-size neck, so four frets are a stretch at the nut and easy at the tenth. */
const SCALE = 648;
export const OPEN = [40, 45, 50, 55, 59, 64];             // sounding pitch of each open string, low to high
export const place = fret => SCALE * (1 - 2 ** (-fret / 12));
const on = f => typeof f === 'number' && f >= 0;
// From one finger to another along the neck, in mm: comfortable, then as far as it goes.
const REACH = { 12: [54, 66], 23: [36, 46], 34: [36, 50], 13: [72, 88], 24: [68, 82], 14: [101, 116] };
// How many strings each finger can lie across.
const ACROSS = [0, 6, 2, 3, 2];

export const sounding = frets => frets.flatMap((f, s) => on(f) ? [OPEN[s] + f] : []).sort((a, b) => a - b);
export const span = frets => { const f = frets.filter(x => on(x) && x > 0); return f.length ? Math.max(...f) - Math.min(...f) : 0; };

/* The easiest way to hold a grip: { fingers: per string, 0 open, 1 index to 4 little, null muted;
   barres: [{ finger, fret, from, to }]; home: the fret the index finger is over (null when only open strings sound); cost }.
   null when four fingers can't do it. */
const memo = new Map();
export function holdGrip(frets) {
  const key = frets.map(f => on(f) ? f : 'x').join();
  if (!memo.has(key)) { if (memo.size > 60000) memo.clear(); memo.set(key, hold(frets)); }
  return memo.get(key);
}
function hold(frets) {
  const notes = frets.flatMap((f, s) => on(f) && f > 0 ? [{ s, f }] : []).sort((a, b) => a.f - b.f || a.s - b.s);
  const opens = frets.some(f => f === 0);
  if (!notes.length) return { fingers: frets.map(f => f === 0 ? 0 : null), barres: [], home: null, cost: 0 };
  let best = null;
  (function next(i, last, used, cost) {
    if (best && cost >= best.cost) return;
    if (i === notes.length) {
      const sum = cost + posture(used, notes[0].f, opens);
      if (!best || sum < best.cost) best = { used: [...used], cost: sum };
      return;
    }
    const first = notes[i];
    for (let j = i; j < notes.length && notes[j].f === first.f; j++) {
      const to = notes[j].s, across = to - first.s + 1;
      const under = frets.slice(first.s, to + 1);
      if (under.some(f => on(f) && f < first.f)) break;              // a barre would stop this string too high
      for (let finger = last + 1; finger <= 4; finger++) {
        if (across > ACROSS[finger]) continue;
        let own = .15 + (finger === 4 ? .15 : 0);
        if (j > i) {
          own += finger === 1 ? (across > 2 ? 1.1 : .5) * (first.f < 4 ? 1.3 : 1) : across > 2 ? 1.4 : 1;
          own += .5 * under.filter(f => !on(f)).length;               // it has to miss a string it lies across
          // Flattened, a finger other than the index also stops the next thinner string.
          if (finger > 1 && on(frets[to + 1]) && frets[to + 1] < first.f) own += .9;
        }
        used.push({ finger, fret: first.f, from: first.s, to });
        if (reaches(used)) next(j + 1, finger, used, cost + own);
        used.pop();
      }
    }
  })(0, 0, [], 0);
  if (!best) return null;
  const fingers = frets.map(f => f === 0 ? 0 : null);
  best.used.forEach(u => { for (let s = u.from; s <= u.to; s++) if (frets[s] === u.fret) fingers[s] = u.finger; });
  return { fingers, barres: best.used.filter(u => u.to > u.from), home: homeOf(best.used), cost: best.cost };
}
const gap = (a, b) => place(b.fret) - place(a.fret);
function reaches(used) {
  const b = used[used.length - 1];
  return used.every(a => a === b || gap(a, b) <= REACH[a.finger * 10 + b.finger][1]);
}
// Where the index finger is, or would be: one fret for each finger.
function homeOf(used) {
  const index = used.find(u => u.finger === 1);
  return index ? index.fret : Math.max(1, Math.min(...used.map(u => u.fret - u.finger + 1)));
}
function posture(used, low, opens) {
  const home = homeOf(used);
  // Among open strings at the second fret, the index finger waits at the first.
  let cost = (used[0].finger === 1) === (opens && low === 2) ? .1 : 0;
  used.forEach((a, i) => {
    cost += .3 * Math.abs(a.fret - home + 1 - a.finger);
    used.slice(i + 1).forEach(b => { const [easy] = REACH[a.finger * 10 + b.finger]; cost += Math.max(0, gap(a, b) - easy) / 10; });
  });
  return cost;
}

/* The work of changing grips. `a` and `b` are { frets, hand } with hand from holdGrip(). A finger that stays put is an anchor,
   one that slides along its string is a guide; moving the whole hand costs by distance, and open strings buy time. */
export function changeCost(a, b) {
  if (!a.hand || !b.hand) return 6;
  const ha = a.hand, hb = b.hand;
  let cost = 0, kept = 0;
  const was = where(a), is = where(b);
  for (let finger = 1; finger <= 4; finger++) {
    const p = was[finger], q = is[finger];
    if (!q) { if (p) cost += .05; continue; }
    if (p && p.s === q.s && p.f === q.f && p.to === q.to) { kept++; continue; }
    if (p && p.s === q.s) cost += .15;                                // a guide: it slides, still on the string
    else cost += p ? .3 + .05 * Math.abs(p.s - q.s) : .25;
  }
  if (ha.home !== null && hb.home !== null) {
    const move = Math.abs(ha.home - hb.home);
    cost += move > 1 ? .3 + .3 * move : .1 * move;                      // one fret is a lean, not a shift
  }
  if (hb.barres.length && !kept) cost += .2;
  return cost - .35 * kept;
}
const wheres = new WeakMap();
function where(g) {
  if (!wheres.has(g.hand)) {
    const out = [];
    g.hand.fingers.forEach((k, s) => { if (k > 0) { if (out[k]) out[k].to = s; else out[k] = { s, f: g.frets[s], to: s }; } });
    wheres.set(g.hand, out);
  }
  return wheres.get(g.hand);
}

/* Holding part of a grip while one more note is played: which finger can take (s, f), or -1. An open string needs none (0). */
export function spareFinger(held, s, f) {
  if (f === 0) return 0;
  const used = [];
  held.hand.fingers.forEach((k, st) => { if (k > 0 && on(held.frets[st])) used.push({ finger: k, fret: held.frets[st], from: st, to: st }); });
  // Already lying across that string at that fret.
  const lying = held.hand.barres.find(b => b.fret === f && s >= b.from && s <= b.to + (b.finger === 1 ? 5 : 0));
  if (lying) return lying.finger;
  const home = held.hand.home ?? Math.max(1, f - 1);
  let best = -1, low = Infinity;
  for (let finger = 1; finger <= 4; finger++) {
    if (used.some(u => u.finger === finger)) continue;
    const next = { finger, fret: f };
    const fits = used.every(u => {
      const [a, b] = u.finger < finger ? [u, next] : [next, u];
      const d = gap(a, b);
      return d >= 0 && d <= REACH[a.finger * 10 + b.finger][1];
    });
    const cost = Math.abs(f - home + 1 - finger);
    if (fits && cost < low) { low = cost; best = finger; }
  }
  return best;
}

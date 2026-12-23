// Practising a piece: which bars ask the most, how the speed climbs, and what has been held. Pure; needs an analysed model.
// "Hard" here means counted from the page (speed, jumps, notes outside the key…). What a passage feels like is for the player to say.
import { tempoAt } from './clock.mjs';
import { keyAlters, tiesFrom, barNumber } from './model.mjs';

const NEAR = 0.02, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), five = x => Math.round(x / 5) * 5;
const TENS = ['', '', '', '', '', '', '', 'an octave', 'a ninth', 'a tenth', 'an eleventh', 'a twelfth', 'a thirteenth', 'a fourteenth', 'two octaves'];

// Everything struck on each staff, in time order: { t, bar, midis, low, high, odd }. `plays(ev)` limits it to one player's part.
function attacks(model, plays) {
  return model.staves.map((st, si) => {
    const at = new Map(), held = new Map();
    st.bars.forEach((bar, bi) => {
      const alters = keyAlters(model.barMeta[bi].key ?? model.key ?? 0);
      bar.events.filter(e => e.kind === 'note' && e.pitches?.length && e.dur > 0).sort((a, b) => a.abs - b.abs).forEach(ev => {
        const key = Math.round(ev.abs * 96);
        ev.pitches.forEach(p => {
          const id = ev.voice + ':' + p.midi, on = held.get(id) === key; held.delete(id);
          if (tiesFrom(ev, p)) held.set(id, Math.round((ev.abs + ev.dur) * 96));
          if (on || !plays(ev)) return;
          const g = at.get(key) || at.set(key, { t: ev.abs, bar: bi, notes: [] }).get(key);
          if (!g.notes.some(n => n.midi === p.midi)) g.notes.push({ midi: p.midi, d: p.diatonic, odd: p.a !== alters[p.l] });
        });
      });
    });
    return [...at.values()].sort((a, b) => a.t - b.t).map(g => { g.notes.sort((a, b) => a.midi - b.midi); return { ...g, low: g.notes[0], high: g.notes[g.notes.length - 1], odd: g.notes.filter(n => n.odd).length }; });
  });
}

// What each bar asks of the hands, at full speed.
export function demandsOf(model, plays = () => true) {
  const staves = attacks(model, plays), bars = model.barStart.map((start, bi) => {
    const len = model.staves[0].bars[bi].length; return { bar: bi, seconds: len * 60 / tempoAt(model, start), rate: 0, leap: 0, jump: 0, odd: 0, notes: 0, cross: false, wide: 0 };
  });
  staves.forEach((list, si) => {
    const keys = /piano|harpsichord|organ|celesta|keyboard/i.test(model.staves[si].instrument || model.score.instrument || 'piano');
    list.forEach((g, i) => {
      const b = bars[g.bar], spq = 60 / tempoAt(model, g.t); b.notes += g.notes.length; b.odd += g.odd;
      // Speed over six notes in a row, so one quick ornament doesn't count as a fast passage.
      const six = list[i + 5]; if (six && six.t > g.t) b.rate = Math.max(b.rate, 5 / ((six.t - g.t) * spq));
      const next = list[i + 1]; if (next) {
        const gap = (next.t - g.t) * spq, up = Math.abs(next.high.midi - g.high.midi), down = Math.abs(next.low.midi - g.low.midi), far = Math.min(up, down);
        if (far >= 12 && gap < 1 && gap > 0.05) { const load = far / 12 / gap; if (load > b.leap) { b.leap = load; b.jump = Math.min(Math.abs(next.high.d - g.high.d), Math.abs(next.low.d - g.low.d)); } }
      }
      if (keys && (g.high.midi - g.low.midi > 12 || g.notes.length >= 4)) b.wide++;
    });
  });
  // Three against two: one staff splits a beat in three while another splits it in halves or quarters.
  bars.forEach(b => {
    const len = model.staves[0].bars[b.bar].length, start = model.barStart[b.bar];
    for (let q = 0; q < len - NEAR && !b.cross; q++) {
      const parts = staves.map(list => list.filter(g => g.bar === b.bar && g.t > start + q + NEAR && g.t < start + q + 1 - NEAR).map(g => g.t - start - q)), is = (list, of) => list.some(x => of.some(y => Math.abs(x - y) < NEAR));
      const three = parts.map(l => is(l, [1 / 3, 2 / 3])), two = parts.map(l => is(l, [0.25, 0.5, 0.75]) && !is(l, [1 / 3, 2 / 3])); b.cross = three.some(Boolean) && two.some(Boolean);
    }
    b.score = 3 * Math.min(1.5, b.rate / 8) + 1.5 * Math.min(1.5, b.leap / 5) + (b.odd >= 2 ? Math.min(1, 2 * b.odd / b.notes) : 0) + (b.cross ? 0.8 : 0) + Math.min(0.7, b.wide * 0.15);
  });
  return { bars, staves };
}

// Up to `most` short passages that ask clearly more than the rest, first to last, each with its reasons.
export function hardSpots(model, plays, most = 4) {
  const { bars, staves } = demandsOf(model, plays), used = bars.filter(b => b.notes); if (used.length < 6) return [];
  const mid = list => { const s = list.slice().sort((a, b) => a - b); return s[s.length >> 1]; };
  const usual = mid(used.map(b => b.score)), top = Math.max(...bars.map(b => b.rate)), size = clamp(Math.round(5 / mid(used.map(b => b.seconds))), 1, 4);
  // Bars that come back note for note are one job, not several.
  const sign = bi => staves.map(l => l.filter(g => g.bar === bi).map(g => Math.round((g.t - model.barStart[bi]) * 96) + ':' + g.notes.map(n => n.midi)).join()).join('|'), signs = bars.map((_, i) => sign(i));
  const spots = [];
  for (let a = 0; a + size <= bars.length; a++) { const w = bars.slice(a, a + size); if (w.every(b => b.notes)) spots.push({ from: a, to: a + size - 1, score: w.reduce((s, b) => s + b.score, 0) / size, sign: signs.slice(a, a + size).join('/') }); }
  spots.sort((x, y) => y.score - x.score || x.from - y.from);
  const picked = [];
  for (const s of spots) {
    if (picked.length >= most || s.score < Math.max(0.9, usual * 1.2)) break;
    const free = o => !picked.some(p => [p, ...p.also].some(q => q.from <= o.to && o.from <= q.to));
    if (!free(s)) continue;
    const w = bars.slice(s.from, s.to + 1), best = k => Math.max(...w.map(b => b[k])), sum = k => w.reduce((n, b) => n + b[k], 0), rate = best('rate'), why = [];
    if (rate >= 4) why.push((rate >= top * 0.97 ? 'the quickest notes in the piece, ' : 'quick notes, ') + 'about ' + Math.round(rate) + ' a second at full speed');
    const jump = w.reduce((x, b) => (b.leap > x.leap ? b : x)); if (jump.leap >= 2) why.push('a jump of ' + (jump.jump > 14 ? 'more than two octaves' : TENS[jump.jump] || 'an octave') + ' with little time');
    if (sum('odd') >= 3) why.push((sum('odd') > 12 ? 'many' : sum('odd')) + ' notes outside the key signature');
    if (w.some(b => b.cross)) why.push('three notes against two or four');
    if (sum('wide') >= 3) why.push('wide or full chords');
    if (!why.length) continue;
    const also = spots.filter(o => o !== s && o.sign === s.sign && (o.to < s.from || o.from > s.to) && free(o));
    // Name the first time it comes.
    const all = [s, ...also].sort((x, y) => x.from - y.from); picked.push({ ...s, from: all[0].from, to: all[0].to, also: all.slice(1), why, rate });
  }
  return picked.sort((a, b) => a.from - b.from);
}

// A first speed that leaves about four notes a second to play, between 40% and 70%.
export const startSpeed = rate => (rate > 0 ? clamp(five(400 / rate), 40, 70) : 60);
export const rateOf = (model, from, to, plays) => Math.max(0, ...demandsOf(model, plays).bars.slice(from, to + 1).map(b => b.rate));

// ── One practice run ──────────────────────────────────────────────────────
// how: 'ask' climbs when the player says it was clean `need` times running; 'auto' climbs every `need` passes; 'stay' keeps one speed.
// Only the player's own word counts as holding a speed, so 'auto' never earns a checkpoint.
export function createRun({ start = 60, goal = 100, step = 10, need = 2, how = 'ask' } = {}) {
  const run = { percent: Math.min(start, goal), goal, need, how, passes: 0, clean: 0, missed: 0, held: 0, done: false };
  const climb = () => { run.clean = 0; if (run.percent >= goal) { run.done = true; return 'done'; } run.percent = Math.min(goal, run.percent + step); return 'up'; };
  return Object.assign(run, {
    pass() { run.passes++; if (how !== 'auto') return 'same'; if (++run.clean < need) return 'same'; return run.percent >= goal ? (run.clean = 0, 'same') : climb(); },
    good() { run.missed = 0; if (++run.clean < need && how !== 'stay') return 'same'; if (how === 'stay' && run.clean < need) return 'same'; run.held = Math.max(run.held, run.percent); return how === 'stay' ? (run.clean = 0, run.done = run.percent >= goal, run.done ? 'done' : 'same') : climb(); },
    miss() { run.clean = 0; if (++run.missed < 2 || run.percent <= 40) return 'same'; run.missed = 0; run.percent = Math.max(40, run.percent - step); return 'down'; }
  });
}

// ── What has been held ────────────────────────────────────────────────────
// entry: { best, days, at }. Coming back after longer and longer gaps is what makes a passage stay learned.
const GAPS = [1, 3, 7, 14, 30], DAY = 864e5, dayOf = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
export const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export function hold(entry, percent, now) { const was = clean(entry); return { best: Math.max(was?.best || 0, percent), days: (was?.days || 0) + (was?.at === now ? 0 : 1), at: now }; }
export function clean(e) { return e && Number.isFinite(e.best) && e.best >= 40 && e.best <= 130 && Number.isInteger(e.days) && e.days > 0 && /^\d{4}-\d\d-\d\d$/.test(e.at) ? { best: e.best, days: e.days, at: e.at } : null; }
export function statusOf(entry, now, goal = 100) {
  const e = clean(entry); if (!e) return { kind: 'new', text: 'Not held yet' };
  const ago = Math.max(0, dayOf(now) - dayOf(e.at)), when = ago === 0 ? 'today' : ago === 1 ? 'yesterday' : ago + ' days ago';
  if (e.best < goal) return { kind: 'part', text: 'Held at ' + e.best + '%, ' + when };
  return ago >= GAPS[Math.min(e.days, GAPS.length) - 1] ? { kind: 'due', text: 'Full speed ' + when + '. Time to check it again' } : { kind: 'done', text: '✓ Full speed, ' + when };
}

// Measures the player highlighted or marked as checkpoints, joined where they touch (at most four bars together).
export function markedSpots(marks, count) {
  const out = []; Object.keys(marks || {}).map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < count && (marks[i]?.highlight || marks[i]?.checkpoint)).sort((a, b) => a - b).forEach(i => {
    const last = out[out.length - 1]; if (last && last.to === i - 1 && i - last.from < 4) last.to = i; else out.push({ from: i, to: i });
  }); return out;
}
export function nameOf(model, from, to) {
  const a = barNumber(model, from), b = barNumber(model, to), end = b === 0 ? 'the pickup' : b; return a === b ? (a === 0 ? 'Pickup' : 'Bar ' + a) : a === 0 ? 'Pickup to bar ' + end : 'Bars ' + a + '–' + end;
}

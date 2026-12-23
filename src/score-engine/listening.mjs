// Guided listening: what a listener can be told about a piece from its notes alone. Pure; needs an analysed model.
// Phrases are the breaths of the top line; motifs are short ideas that come back, moved, turned over or stretched.
// Everything reported here is counted or compared, never guessed: when nothing recurs, nothing is claimed.
import { barIndexOf, barNumber } from './model.mjs';
const NEAR = 0.02;
const LETTERS = 'CDEFGAB';
const sign = n => (n > 0 ? 1 : n < 0 ? -1 : 0);

export function noteName(p) { return LETTERS[p.l] + (['𝄫', '♭', '', '♯', '𝄪'][p.a + 2] || ''); }

// One entry per attack in each voice: a tied note is one long note. { t, end, d (diatonic), midi, p, ids, staff, voice }
export function voiceLines(model) {
  const lines = [];
  model.staves.forEach((st, si) => {
    const byVoice = {};
    st.bars.forEach(bar => bar.events.forEach(ev => {
      if (ev.kind !== 'note' || ev.hidden && !ev.pitches || !ev.pitches || !ev.pitches.length) return;
      (byVoice[ev.voice] ||= []).push(ev);
    }));
    Object.keys(byVoice).forEach(v => {
      const notes = [];
      byVoice[v].sort((a, b) => a.abs - b.abs).forEach(ev => {
        const p = ev.pitches.reduce((a, b) => (b.midi > a.midi ? b : a)), last = notes[notes.length - 1];
        if (last && last.tied && Math.abs(last.end - ev.abs) < NEAR && last.midi === p.midi) {
          last.end = ev.abs + ev.dur; last.tied = !!ev.tie; last.ids.push(ev.i); last.events.push(ev); return;
        }
        notes.push({ t: ev.abs, end: ev.abs + ev.dur, d: p.diatonic, midi: p.midi, p, tied: !!ev.tie, ids: [ev.i], events: [ev], bar: ev.bar, staff: si, voice: +v });
      });
      if (notes.length) lines.push({ staff: si, voice: +v, notes });
    });
  });
  return lines;
}

// The line a listener follows: the highest thing sounding, so an accompaniment under a held note is left out.
export function topLine(lines) {
  const all = lines.flatMap(l => l.notes).sort((a, b) => a.t - b.t || b.midi - a.midi), top = [];
  let held = [];
  all.forEach(n => {
    held = held.filter(h => h.end > n.t + NEAR);
    if (!held.some(h => h.midi >= n.midi && h !== n)) top.push(n);
    held.push(n);
  });
  return top;
}

const round = x => Math.round(x * 48) / 48;
// The usual bar: a cadenza written as one enormous bar must not count.
const beatsIn = model => { const all = model.staves[0].bars.map(b => b.length).sort((a, b) => a - b); return all[all.length >> 1] || 4; };

// ── Motifs ────────────────────────────────────────────────────────────────
// Every run of 4 to 9 notes in a voice, no longer than two bars and with no real rest inside it.
function windows(line, li, bar) {
  const out = [], ns = line.notes;
  for (let i = 0; i < ns.length; i++) for (let n = 4; n <= 9 && i + n <= ns.length; n++) {
    const a = ns[i], z = ns[i + n - 1], prev = ns[i + n - 2];
    if (z.t - a.t > bar * 2 + NEAR || z.t - prev.end > 0.5 + NEAR) break;
    const steps = [], gaps = [];
    for (let k = i + 1; k < i + n; k++) { steps.push(ns[k].d - ns[k - 1].d); gaps.push(round(ns[k].t - ns[k - 1].t)); }
    const long = z.end - z.t >= 1.9 * gaps[gaps.length - 1];
    out.push({ line: li, i, n, t: a.t, end: long ? Math.min(z.end, z.t + bar) : z.end, steps, gaps, long });
  }
  return out;
}
const keyOf = (w, steps = w.steps, k = 1) => w.gaps.map(g => round(g * k)).join() + '|' + steps.join() + '|' + (w.long ? 'L' : '');

// How much a shape stands out: varied rhythm and direction, not a scale, a trill or a rocking accompaniment.
function character(w) {
  const rhythm = new Set(w.gaps).size + (w.long ? 1 : 0), kinds = new Set(w.steps.map(s => (Math.abs(s) > 1 ? 2 * sign(s) : s))).size;
  let c = 0.35 + 0.4 * Math.min(2, rhythm - 1) + 0.18 * Math.min(3, kinds - 1);
  if (w.steps.every(s => s === 0)) c *= 0.15;
  if (rhythm === 1 && kinds === 1) c *= 0.25;
  // Equal notes that keep coming back to the same pitches (Alberti bass, broken chords, trills) are a texture, not a tune.
  if (rhythm === 1) {
    const at = [0]; w.steps.forEach(s => at.push(at[at.length - 1] + s));
    if ([2, 3, 4].some(p => at.length > p && at.filter((d, k) => k >= p && d === at[k - p]).length >= (at.length - p) * (w.n < 6 ? 0.5 : 0.6))) c *= 0.25;
  }
  // A figure that repeats inside itself is an accompaniment pattern.
  for (let p = 1; p <= w.steps.length / 2; p++) if (w.steps.every((s, k) => k < p || (s === w.steps[k - p] && w.gaps[k] === w.gaps[k - p]))) { c *= rhythm === 1 ? 0.3 : 0.5; break; }
  return c;
}
// Is idea s a stretch of idea g?
function inside(s, g) {
  if (s.n >= g.n) return false;
  for (let k = 0; k + s.n <= g.n; k++) if (s.steps.every((v, i) => v === g.steps[k + i]) && s.gaps.every((v, i) => v === g.gaps[k + i])) return true;
  return false;
}
function apart(list) {
  const out = [], until = {};
  list.sort((a, b) => a.t - b.t).forEach(w => { if (!(until[w.line] > w.i)) { out.push(w); until[w.line] = w.i + w.n - 1; } });
  return out;
}

export function findMotifs(model, { most = 3 } = {}) {
  const lines = voiceLines(model), bar = beatsIn(model), groups = new Map(), all = [];
  lines.forEach((line, li) => windows(line, li, bar).forEach(w => {
    all.push(w); const k = keyOf(w);
    (groups.get(k) || groups.set(k, []).get(k)).push(w);
  }));
  const total = model.barStart[model.count - 1] + bar, main = lines.map(l => l.notes.reduce((s, n) => s + n.midi, 0) / l.notes.length), high = Math.max(...main);
  groups.forEach(list => list.sort((a, b) => a.t - b.t || a.line - b.line));
  const scored = [], near = nearby(groups);
  groups.forEach((list, k) => {
    const flipped = groups.get(keyOf(list[0], list[0].steps.map(s => -s))) || [];
    // An idea and its mirror image are one idea, named after whichever is heard first.
    if (flipped[0] && flipped !== list && flipped[0].t < list[0].t) return;
    const hits = apart(flipped === list ? list : list.concat(flipped, near(list[0])));
    if (hits.length < 3 || hits[0].t < list[0].t) return;
    const first = hits[0], times = new Set(hits.map(h => Math.round(h.t))).size;
    if (times < 3) return;                                           // doublings in other instruments are one hearing
    const spread = (hits[hits.length - 1].t - first.t) / total;
    const fresh = first.i === 0 || first.t - lines[first.line].notes[first.i - 1].end > NEAR ? 1.5 : 1;
    const score = fresh * character(first) * Math.log2(1 + times) ** 1.6 * (0.7 + 0.06 * first.n) * (1.25 - 0.5 * Math.min(1, first.t / total)) * (0.7 + 0.5 * spread) * (main[first.line] > high - 14 ? 1 : 0.7);
    scored.push({ first, score, times });
  });
  scored.sort((a, b) => b.score - a.score);
  const taken = [], motifs = [];
  for (let g of scored) {
    // The core rather than a chain of it: Beethoven's four notes, not the eight of two in a row.
    const core = scored.find(s => s.score > g.score * 0.4 && s.times >= g.times * 2.5 && inside(s.first, g.first));
    if (core) g = core;
    if (motifs.length >= most || (motifs.length && g.score < motifs[0].score * 0.35)) break;
    let found = occurrences(g.first, groups, lines, near);
    // Heard earlier at another speed: that is the first hearing, and the rest are described from it.
    if (found[0].change !== 'first') found = occurrences(found[0], groups, lines, near);
    const covered = found.filter(o => taken.some(t => t.line === o.line && o.i < t.i + t.n - 1 && t.i < o.i + o.n - 1)).length;
    if (covered > found.length * 0.25) continue;
    motifs.push({ name: 'ABC'[motifs.length], score: g.score, notes: g.first.n, places: found });
    taken.push(...found);
  }
  return motifs.sort((a, b) => a.places[0].t - b.places[0].t).map((m, i) => ({ ...m, name: 'ABC'[i] }));
}

// Every place the idea is heard, and how each differs from the first.
// The same rhythm and direction with one leap a step wider or narrower. Only for ideas with a rhythm of their own:
// in a run of equal notes that would match anything.
function nearby(groups) {
  const byRhythm = new Map(), shape = w => w.gaps.join() + '|' + w.steps.map(sign).join() + '|' + w.long;
  groups.forEach(list => { const k = shape(list[0]); (byRhythm.get(k) || byRhythm.set(k, []).get(k)).push(list); });
  return w => (new Set(w.gaps).size + (w.long ? 1 : 0) < 2 ? [] : (byRhythm.get(shape(w)) || []).filter(l => {
    const off = l[0].steps.reduce((s, v, i) => s + Math.abs(v - w.steps[i]), 0);
    return off === 1;
  }).flat());
}

function occurrences(first, groups, lines, near) {
  const kinds = [['', keyOf(first)], ['upside down', keyOf(first, first.steps.map(s => -s))], ['twice as slow', keyOf(first, first.steps, 2)], ['twice as fast', keyOf(first, first.steps, 0.5)]];
  const list = [], seen = new Set();
  kinds.forEach(([how, k]) => { if (!seen.has(k)) (groups.get(k) || []).forEach(w => list.push({ ...w, how })); seen.add(k); });
  near(first).forEach(w => { if (!list.some(o => o.line === w.line && o.i === w.i)) list.push({ ...w, how: 'one leap changed' }); });
  const start = lines[first.line].notes[first.i];
  return apart(list).map(w => {
    const ns = lines[w.line].notes.slice(w.i, w.i + w.n), by = ns[0].d - start.d;
    return { ...w, staff: lines[w.line].staff, voice: lines[w.line].voice, by, notes: ns, ids: ns.flatMap(n => n.ids), bar: ns[0].bar,
      change: w.t === first.t && w.line === first.line ? 'first' : [w.how, by === 0 ? '' : Math.abs(by) % 7 === 0 ? (Math.abs(by) === 7 ? 'an octave ' : 'octaves ') + (by > 0 ? 'higher' : 'lower') : by > 0 ? 'higher' : 'lower'].filter(Boolean).join(', ') || 'the same notes' };
  });
}

// ── Phrases ───────────────────────────────────────────────────────────────
// Where the top line breathes: rests, long notes, slur ends, held notes and the printed sections. Phrases of about
// four bars are preferred, as nearly all of this music is built, but a clear breath wins over a count.
// keyAt(beat) → { pc, name, home } is the key at that moment, when it has been worked out (architecture.mjs).
export function phrasesOf(model, lines = voiceLines(model), keyAt = null) {
  const top = topLine(lines), bar = beatsIn(model), starts = model.barStart, end = starts[model.count - 1] + model.staves[0].bars[model.count - 1].length;
  if (top.length < 4) return [];
  const barAt = t => { let k = 0; while (k + 1 < model.count && starts[k + 1] <= t + NEAR) k++; return k; };
  const forced = new Set((model.score.sections || []).map(s => barIndexOf(model, s.bar)).filter(b => b > 0));
  const slurEnds = new Set((model.slurs || []).map(s => s.to.i)), gapsAll = top.slice(1).map((n, k) => n.t - top[k].t).sort((a, b) => a - b), usual = gapsAll[gapsAll.length >> 1] || 1;
  const cuts = [{ k: 0, t: 0, s: 0 }];
  for (let k = 1; k < top.length; k++) {
    const n = top[k], prev = top[k - 1], rest = Math.max(0, n.t - prev.end), long = n.t - prev.t, b = barAt(n.t), into = n.t - starts[b], left = starts[b] + model.staves[0].bars[b].length - n.t;
    let s = Math.min(1.2, rest / bar * 3) + 0.45 * Math.min(2, Math.max(0, Math.log2(long / usual))) + (prev.events.some(e => e.fermata) ? 1.5 : 0) + (prev.ids.some(i => slurEnds.has(i)) ? 0.5 : 0);
    s += into < NEAR ? 0.35 : left <= bar / 4 + NEAR ? 0.15 : left <= bar / 2 + NEAR ? 0 : -0.35;
    const near = into < NEAR ? b : left <= bar / 2 + NEAR ? b + 1 : -1;
    cuts.push({ k, t: n.t, s, force: forced.has(near) ? near : -1 });
  }
  // One start per section: the pickup into it if the line clearly breathes there, else its barline.
  forced.forEach(b => {
    const some = cuts.filter(c => c.force === b); if (!some.length) return;
    const best = some.reduce((x, y) => (y.s > x.s + 0.01 ? y : x)); some.forEach(c => { c.must = c === best; });
  });
  const best = new Array(cuts.length + 1).fill(-Infinity), from = [], span = c => (c < cuts.length ? cuts[c].t : end);
  best[0] = 0;
  const lead = model.pickup ? model.staves[0].bars[0].length : 0;
  for (let j = 1; j <= cuts.length; j++) for (let i = j - 1; i >= 0; i--) {
    const bars = (span(j) - (i ? cuts[i].t : lead)) / bar;
    if (bars > 10.5 && i < j - 1 && best[j] > -Infinity) break;
    const off = Math.log2(Math.max(0.25, bars) / 4), even = Math.abs(bars - Math.round(bars / 2) * 2) < 0.2 ? 0.25 : 0;
    const v = best[i] + (j < cuts.length ? cuts[j].s + (cuts[j].must ? 6 : 0) : 0) - 0.55 - 0.9 * off * off * (bars < 4 ? 1.4 : 1) + even;
    if (v > best[j]) { best[j] = v; from[j] = i; }
  }
  const ends = []; for (let j = cuts.length; j > 0; j = from[j]) ends.unshift(j);
  const list = ends.map((j, n) => {
    const i = from[j], notes = top.slice(cuts[i].k, j < cuts.length ? cuts[j].k : top.length), t = i ? cuts[i].t : 0, z = span(j);
    return { n: n + 1, from: t, to: z, notes, bar: barAt(t), lastBar: barAt(z - 2 * NEAR) };
  });
  return describe(list, model, bar, lines, keyAt);
}
const pace = f => f.notes.length / Math.max(0.5, f.to - f.from);
export function likeness(a, b, bar, beat) {
  const shape = f => f.notes.map((n, k) => ({ t: round(n.t - f.at), d: n.d, up: k ? n.d - f.notes[k - 1].d : null }));
  const A = shape(a), B = new Map(shape(b).map(n => [n.t, n])); let rhythm = 0, tune = 0, start = 0;
  const by = {}; A.forEach(n => { const m = B.get(n.t); if (m) { rhythm++; by[n.d - m.d] = (by[n.d - m.d] || 0) + 1; } });
  const [move, same] = Object.entries(by).sort((x, y) => y[1] - x[1])[0] || [0, 0];
  A.forEach(n => { const m = B.get(n.t); if (m && String(n.d - m.d) === move && n.t < bar - NEAR) start++; });
  tune = same / Math.max(A.length, B.size);
  // The same tune with extra notes: what is sounding on each beat, compared beat by beat.
  const beats = Math.floor(Math.min(a.to - a.at, b.to - b.at) / beat + NEAR), on = (f, t) => { let d = null; for (const n of f.notes) { if (n.t > f.at + t * beat + NEAR) break; d = n.d; } return d; };
  const moves = {}; for (let t = 0; t < beats; t++) { const x = on(a, t), y = on(b, t); if (x != null && y != null) moves[x - y] = (moves[x - y] || 0) + 1; }
  const [boneMove, boneSame] = Object.entries(moves).sort((x, y) => y[1] - x[1])[0] || [0, 0];
  // Heavily decorated returns: does each beat of the plain tune still turn up somewhere inside the same beat?
  let kept = 0, asked = 0;
  for (let t = 0; t < beats; t++) {
    const y = on(b, t); if (y == null) continue; asked++;
    const from = a.at + t * beat; if (a.notes.some(n => n.t < from + beat - NEAR && n.end > from + NEAR && (n.d - y) % 7 === 0 && Math.abs(n.d - y) <= 7)) kept++;
  }
  return { kept: asked >= 6 ? kept / asked : 0, sized: Math.min(a.to - a.at, b.to - b.at) / Math.max(a.to - a.at, b.to - b.at), bones: beats >= 6 ? boneSame * beat / Math.max(a.to - a.at, b.to - b.at) : 0, boneBy: +boneMove, tune, rhythm: rhythm / Math.max(A.length, B.size), start: start / Math.max(1, A.filter(n => n.t < bar - NEAR).length), startNotes: start, by: +move };
}

// The key note, from the printed key ("E♭ major"); null when the key is not a plain major or minor one.
export function homeNote(model) {
  const m = /^([A-G])\s*(♭|♯|-?flat|-?sharp|b|#)?\s*(major|minor)/i.exec(model.score.keyName || '');
  if (!m) return null;
  const a = /♭|flat|b/.test(m[2] || '') ? -1 : m[2] ? 1 : 0;
  return { name: m[1].toUpperCase() + (a < 0 ? '♭' : a > 0 ? '♯' : ''), midi: ([0, 2, 4, 5, 7, 9, 11][LETTERS.indexOf(m[1].toUpperCase())] + a + 12) % 12 };
}
function lowest(lines, t) {
  let low = null;
  lines.forEach(l => l.notes.forEach(n => { if (n.t <= t + NEAR && n.end > t + NEAR) n.events[0].pitches.forEach(p => { if (!low || p.midi < low.midi) low = p; }); }));
  return low;
}

// The outline of a phrase in one word.
export function shapeFrom(f) {
  const first = f.notes[0], last = f.notes[f.notes.length - 1], hi = f.notes.reduce((a, b) => (b.midi > a.midi ? b : a)), lo = f.notes.reduce((a, b) => (b.midi < a.midi ? b : a));
  const at = (hi.t - f.from) / (f.to - f.from), rise = last.midi - first.midi;
  return hi.midi - lo.midi <= 4 ? 'level' : at > 0.25 && at < 0.8 && hi.midi - first.midi >= 3 && hi.midi - last.midi >= 3 ? 'arch' : rise >= 5 ? 'up' : rise <= -5 ? 'down' : 'wave';
}
function describe(list, model, bar, lines, keyAt) {
  // Compare phrases from their first barline, so a pickup that differs doesn't hide a returning tune.
  list.forEach(f => { const next = model.barStart.find(s => s > f.from - NEAR); f.at = next != null && next - f.from <= bar / 2 + NEAR ? next : f.from; });
  list.forEach((f, k) => {
    const says = f.says = [], last = f.notes[f.notes.length - 1], hi = f.notes.reduce((a, b) => (b.midi > a.midi ? b : a));
    // Named by its full bars: a pickup belongs to the phrase it leads into.
    const after = list[k + 1], start = model.barStart.findLastIndex(s => s <= f.at + NEAR), stop = after ? model.barStart.findLastIndex(s => s < after.at - NEAR) : model.count - 1;
    const a = barNumber(model, k ? start : 0), b = barNumber(model, Math.max(start, stop));
    f.first = start;
    f.label = a === b ? (a === 0 ? 'Pickup' : 'Bar ' + a) : 'Bars ' + a + '–' + b;
    let twin = null;
    for (let j = 0; j < k; j++) { const m = likeness(f, list[j], bar, model.ts.num > 3 && model.ts.num % 3 === 0 ? 12 / model.ts.den : 1); m.deck = pace(f) > 0.9 * pace(list[j]) && m.sized > 0.8 && m.kept >= 0.75; m.all = Math.max(m.tune, m.bones * 0.9, m.deck ? m.kept * 0.7 : 0) + 0.2 * m.start; if (!twin || m.all > twin.m.all + 0.02) twin = { f: list[j], m }; }
    const where = by => (by === 0 ? '' : Math.abs(by) === 7 ? 'an octave ' + (by > 0 ? 'higher' : 'lower') : by > 0 ? 'higher' : 'lower');
    if (twin && twin.m.tune > 0.9) { f.like = twin.f.n; f.kind = twin.m.by ? 'moved' : 'same'; says.push(twin.m.by ? 'The tune of phrase ' + twin.f.n + ', ' + where(twin.m.by) + '.' : 'The same tune as phrase ' + twin.f.n + '.'); }
    else if (twin && twin.m.tune > 0.5) { f.like = twin.f.n; f.kind = 'varied'; says.push('A changed version of phrase ' + twin.f.n + (twin.m.by ? ', ' + where(twin.m.by) : '') + '.'); }
    else if (twin && (twin.m.bones > 0.6 || twin.m.deck)) {
      const more = pace(f) > 1.15 * pace(twin.f), less = pace(f) < pace(twin.f) / 1.15, by = twin.m.bones > 0.6 ? where(twin.m.boneBy) : '';
      f.like = twin.f.n; f.kind = 'varied'; says.push('Phrase ' + twin.f.n + ' again' + (more ? ', decorated with extra notes' : less ? ' in a plainer form' : ', changed') + (by ? ' and moved ' + by : '') + '.');
    }
    else if (twin && twin.m.start > 0.95 && twin.m.startNotes >= 3) { f.like = twin.f.n; f.kind = 'starts'; says.push('Starts like phrase ' + twin.f.n + (twin.m.by ? ', ' + where(twin.m.by) : '') + ', then goes its own way.'); }
    // No match is not proof that a phrase is new (it may be heavily decorated), so nothing is said.
    else f.kind = 'unmatched';
    const top = noteName(hi.p) + hi.p.o;
    f.shape = shapeFrom(f);
    says.push({ level: 'The top line stays within a few notes.', arch: 'The top line climbs to ' + top + ' in bar ' + barNumber(model, hi.bar) + ', then comes back down.', up: 'The top line ends higher than it began, reaching ' + top + '.', down: 'The top line ends lower than it began.', wave: 'The top line rises and falls; its highest note is ' + top + ', in bar ' + barNumber(model, hi.bar) + '.' }[f.shape]);
    const was = list[k - 1];
    if (was && pace(f) > 1.6 * pace(was)) says.push('More notes to the beat than before.');
    else if (was && pace(f) < pace(was) / 1.6) says.push('Fewer notes to the beat than before.');
    const breath = k + 1 < list.length ? list[k + 1].notes[0].t - last.end : 0, hold = last.end - last.t;
    if (k + 1 === list.length) says.push('The last phrase.');
    else if (last.events.some(e => e.fermata)) says.push('It stops on a held note.');
    else if (breath >= bar / 4 - NEAR) says.push('Then there is a breath.');
    else if (hold >= bar / 2 - NEAR) says.push('It ends on a long note.');
    const main = homeNote(model), local = keyAt && keyAt(last.t), moved = local && main && local.pc !== main.midi;
    const home = moved ? { name: local.name, midi: local.pc } : main, bass = lines && lowest(lines, last.t);
    if (home && bass) {
      const pc = home.midi, tune = last.midi % 12, under = bass.midi % 12;
      if (tune === pc && under === pc) f.close = 'home', says.push(moved ? 'It comes to rest in a new key, ' + home.name + '.' : 'It comes home to ' + home.name + '.');
      else if (under === (pc + 7) % 12 && [2, 7, 11].includes((tune - pc + 12) % 12)) f.close = 'open', says.push(moved ? 'It stops short of a rest in ' + home.name + ', like a question.' : 'It stops away from home, like a question.');
    }
  });
  return list;
}

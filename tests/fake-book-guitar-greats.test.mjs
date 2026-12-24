// Tab in the manner of Wes Montgomery and Bill Evans: textbook shapes, then every tune in the library.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Q, parseChordBar } from '../src/fake-book/chords.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';
import { harmonize } from '../src/fake-book/reharm.mjs';
import { mod, NAT, parseKey } from '../src/fake-book/pitches.mjs';
import { OPEN, holdGrip } from '../src/fake-book/guitar-hand.mjs';
import { arrangeOnsets, cleanPlan } from '../src/fake-book/tab-arrange.mjs';
import { GREATS, IDEAS, arcOf, evansGrips, ideasIn, jazzChords } from '../src/fake-book/guitar-greats.mjs';
import { enrich } from '../src/fake-book/piano-styles.mjs';

const pcOf = p => mod(NAT[p.l] + p.a, 12), near = (a, b) => Math.abs(a - b) < 1e-6;
const barOf = (t, start) => { const s = t.scoreBars?.find(b => start >= b.start - 1e-6 && start < b.start + b.len - 1e-6); return s ? s.bar : start < 0 ? 0 : Math.floor(start / t.M + 1e-6) + 1; };
function arrange(t, style, chart = t.chords) {
  const jazz = jazzChords(chart, t.key, t.events), chords = chart.map((c, i) => ({ start: c.start, dur: c.dur, rootPC: pcOf(c.root), bassPC: null, type: { suffix: c.q, intervals: Q[c.q].iv }, jazz: jazz[i] }));
  const melody = t.events.filter(e => e.p).map(e => ({ start: e.start, dur: e.dur, midi: e.p.midi, bar: barOf(t, e.start) }));
  const events = arrangeOnsets({ melody, bass: [], chords, sections: cleanPlan([{ from: 1 }], t.bars), style, position: 'auto', meter: t.meter,
    barStart: b => t.scoreBars?.find(x => x.bar === b)?.start ?? (b - 1) * t.M, fits: () => true });
  return { events, chords, melody };
}
const all = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes, load = id => parseTune(all.find(t => t.id === id));
const sounds = e => e.grip.map(([s, f]) => OPEN[6 - s] + f).sort((a, b) => a - b), pcs = e => sounds(e).map(n => mod(n, 12)).sort((a, b) => a - b).join();
const chord = (name, start = 0, dur = 4) => ({ ...parseChordBar(name, { M: 4 }, 1)[0], start, dur });
const jazzOf = (names, key) => jazzChords(names.split(' ').map((n, i) => chord(n, i * 4)), parseKey(key), []);

test('a triad becomes the four-note chord its key has', () => {
  const C = parseKey('C'), Am = parseKey('A', true);
  const q = (name, key, next) => enrich(chord(name), { key, next: next && chord(next, 4) }).q;
  assert.deepEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'].map(n => q(n, C)), ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5']);
  assert.equal(q('Fm', C), 'm6', 'iv in major has the 6th, which is in C; E♭ isn’t');
  assert.equal(q('D', C), '7'); assert.equal(q('E', C, 'Am'), '7');
  assert.equal(enrich(chord('C'), { key: C, over: [{ start: 0, dur: 2, p: { midi: 72 } }] }).q, '6', 'no major 7th a half step under a held root');
  if (Am.minor) assert.deepEqual(['Am', 'D', 'E'].map(n => q(n, Am)), ['m7', '7', '7']);
  assert.equal(q('C9', C), '9', 'a chord that names its color keeps it');
});

test('Wes: Auld Lang Syne is F6 and its passing diminished chord', () => {
  const { events } = arrange(load('auld-lang-syne'), 'wes'), at = b => events.find(e => near(e.start, b));
  assert.equal(pcs(at(0)), '0,2,5,9', 'F6 under F');
  assert.equal(pcs(at(5.5)), '2,5,8,11', 'the F between two Gs is a passing note');
  assert.equal(at(5.5).idea, 'passing');
  assert.equal(pcs(at(6)), '2,4,7,10', 'Gm6 over C7: 5, ♭7, 9 and 3');
  assert.equal(at(6).idea, 'minor5');
  assert.equal(pcs(at(7)), '2,4,9,10', 'A is the 13th of C7, not a passing note');
});

test('Wes: drop 2 on neighboring strings, octaves two strings apart, and the arc in order', () => {
  const t = load('auld-lang-syne');
  for (const e of arrange(t, 'wes').events.filter(e => e.grip.length === 4)) {
    const s = e.grip.map(g => g[0]), n = sounds(e), close = [n[0] + 12, ...n.slice(1)].sort((a, b) => a - b);
    assert.equal(Math.max(...s) - Math.min(...s), 3); assert.ok(close[3] - close[0] < 12, 'closes up when the dropped note goes back'); assert.equal(close.indexOf(n[0] + 12), 2);
  }
  for (const e of arrange(t, 'wesOctaves').events) { const n = sounds(e), s = e.grip.map(g => g[0]); assert.equal(n.length, 2); assert.equal(n[1] - n[0], 12); assert.equal(s[1] - s[0], 2); }
  const stages = arrange(t, 'wesArc').events.map(e => e.stage).filter((s, i, a) => s !== a[i - 1]);
  assert.deepEqual(stages, ['single', 'octaves', 'chords']);
  const cuts = (n, f = arcOf(1, n)) => Array.from({ length: n }, (_, i) => f(i + 1)).filter((s, i, a) => i && s !== a[i - 1]).length;
  for (let n = 3; n <= 80; n++) assert.equal(cuts(n), 2, n + ' bars have all three stages');
});

test('Evans: rootless A and B, “So What” in 4ths, and triads over the 3rd and 7th', () => {
  const [d, g, c] = jazzOf('Dm7 G7 Cmaj7', 'C');
  assert.deepEqual(new Set(c.rootless), new Set([4, 7, 11, 2]), 'E G B D for Cmaj7');
  assert.deepEqual(new Set(d.rootless), new Set([3, 7, 10, 2]), 'F A C E for Dm7'); assert.ok(!g.rootless.includes(0));
  assert.deepEqual(g.upper.map(t => t.join()), ['9,1,4', '2,6,9'], 'E and A major triads over G7');
  assert.equal(jazzOf('G7 Cm7', 'C')[0].upper[0].join(), '8,0,3', 'E♭ major over G7 on the way to C minor');
  // So What: D G C F A, whose top four a guitar plays straight across.
  const quartal = evansGrips({ rootPC: 2, jazz: { ...d, root: 2 } }, 65, 4).filter(x => x.idea === 'quartal');
  assert.ok(quartal.some(x => x.frets.map(f => f ?? 'x').join() === 'x,5,5,5,6,x'), 'D G C F');
  for (const top of [64, 65, 67, 69, 71, 72]) for (const j of [d, g, c]) for (const x of evansGrips({ rootPC: j.root, jazz: j }, top, 4)) assert.ok(holdGrip(x.frets));
});

const JAZZ = { theorySevenths: true, theoryNinths: true, theoryApproach: true, theoryColor: true, theoryFlatNine: true, theoryTritone: true, theoryPassing: true };
const tunes = all.map(parseTune).filter(t => t.chords.length > 1 && t.events.some(e => e.p));
// The most of the library's chords that may go without a 3rd or 7th, and of its hand moves that may jump over four frets.
const LIMITS = { wes: { bare: [.04, .06], jumps: .04 }, evans: { bare: [.02, .02], jumps: .02 }, wesOctaves: { jumps: .01 }, wesArc: { jumps: .03 } };
for (const style of GREATS) for (const jazz of [0, 1]) test(`every tune: ${style}, ${jazz ? 'jazz chords' : 'as written'}`, () => {
  let seen = 0, bare = 0, moves = 0, jumps = 0, notes = 0, struck = 0;
  for (const t of tunes) {
    const { events, chords, melody } = arrange(t, style, jazz ? harmonize(t, JAZZ) : t.chords), id = t.raw.id;
    const shift = events.find(e => e.mel !== null).mel - melody[0].midi;
    assert.equal(mod(shift, 12), 0);
    for (const n of melody) {
      const e = events.find(x => near(x.start, n.start));
      assert.ok(e && Math.max(...sounds(e)) + 12 === n.midi + shift, `${id} beat ${n.start}: the tune is on top, unchanged`);
    }
    let home = null;
    for (const [i, e] of events.entries()) {
      const where = `${id} beat ${e.start}`, pressed = e.grip.filter(([, f]) => f);
      assert.ok(!i || e.start > events[i - 1].start + 1e-6, where + ': one event at a time');
      assert.equal(new Set(e.grip.map(([s]) => s)).size, e.grip.length, where);
      assert.ok(e.hold > e.start, where); assert.ok(e.grip.every(([, f]) => f >= 0 && f <= 17), where);
      for (const [s, f] of e.grip) assert.ok(f ? e.fingers[s] >= 1 && e.fingers[s] <= 4 : !e.fingers[s], where + ': a finger for each fret');
      for (const [s, f] of pressed) for (const [r, g] of pressed) { if (e.fingers[s] === e.fingers[r]) assert.equal(f, g, where); if (e.fingers[s] > e.fingers[r]) assert.ok(f >= g, where + ': fingers in order'); }
      if (e.idea && e.idea !== 'rest') assert.ok(IDEAS[style === 'evans' ? 'evans' : 'wes'][e.idea], where + ': ' + e.idea);
      if (pressed.length) { const at = Math.min(...pressed.map(([s, f]) => f - e.fingers[s] + 1)); if (home !== null) { moves++; if (Math.abs(at - home) > 4) jumps++; } home = at; }
      if (e.idea && e.idea !== 'answer') { struck++; notes += e.grip.length; }
    }
    if (LIMITS[style].bare) for (const c of chords) {
      const end = c.start + c.dur - 1e-6, heard = new Set([...events.filter(e => e.start >= c.start - 1e-6 && e.start < end).flatMap(sounds), ...melody.filter(n => n.start < end && n.start + n.dur > c.start + 1e-6).map(n => n.midi)].map(n => mod(n - c.rootPC, 12)));
      const third = c.type.intervals.find(n => n === 3 || n === 4), seventh = c.type.intervals.find(n => n === 10 || n === 11);
      // On purpose: a 6th under a tune resting on the root of a major 7th chord, and a suspended 4th for a tune holding one.
      const swapped = n => (n === 11 && heard.has(0)) || (n === 4 && heard.has(5));
      seen++; if ([third, seventh].some(n => n !== undefined && !heard.has(n) && !swapped(n))) bare++;
    }
  }
  if (process.env.SHOW) console.log(style, jazz, 'bare', (100 * bare / seen).toFixed(1), 'jumps', (100 * jumps / moves).toFixed(1), 'notes', (notes / struck).toFixed(2));
  if (seen) assert.ok(bare / seen < LIMITS[style].bare[jazz], `${(100 * bare / seen).toFixed(1)}% of chords miss a 3rd or 7th`);
  assert.ok(jumps / moves < LIMITS[style].jumps, `${(100 * jumps / moves).toFixed(1)}% of moves jump more than four frets`);
});

test('the page can say which ideas an arrangement uses, and where', () => {
  const { events } = arrange(load('auld-lang-syne'), 'wes'), found = ideasIn('wes', events);
  assert.ok(['drop2', 'passing', 'minor5', 'answer'].every(k => found.some(x => x.idea === k && x.why && x.starts.length)));
});

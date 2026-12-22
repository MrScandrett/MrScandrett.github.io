import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const f of ['music-notation','lessons/notation-gen','lessons/saxophone-fingerings','lessons/inst-gen']) (0, eval)(readFileSync('assets/js/' + f + '.js', 'utf8'));
const G = globalThis.InstrumentGen, NG = globalThis.NotationGen, Sax = globalThis.SaxFingerings;
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const each = fn => G.SETS.forEach((S, i) => { for (let n = 0; n < 200; n++) fn(G.make(i, seeded(n * 97 + i)), S, i); });

test('every line can be answered on its own instrument', () => each((p, S) => {
  if (p.surface === 'pick') return;
  assert.equal(p.columns.length, 8);
  p.columns.forEach((c, i) => {
    if (p.surface === 'keys') { assert.ok(c.sound >= S.span[0] && c.sound <= S.span[1], S.title); assert.ok(G.judge(p, i, c.sound) && !G.judge(p, i, c.sound + 1)); }
    if (p.surface === 'neck') { const spots = G.places(S, c.sound); assert.ok(spots.length, S.title + ' ' + G.nameOf(c)); assert.ok(spots.every(s => G.judge(p, i, s)) && !G.judge(p, i, [spots[0][0], spots[0][1] + 1])); }
    if (p.surface === 'horn') { for (const v of G.fingering(c).variants) assert.ok(G.judge(p, i, [...v.keys].reverse())); assert.ok(!G.judge(p, i, ['L1','R3'])); }
    if (p.surface === 'kit') assert.ok(c.hits.length && c.hits.every(h => G.KIT[h] && G.judge(p, i, h)) && new Set(c.hits).size === c.hits.length);
    if (p.surface === 'names') assert.equal(G.answers(p).filter(a => G.judge(p, i, a)).length, 1);
    assert.ok(G.clue(p, i) && !/undefined|NaN/.test(G.clue(p, i)));
    if (i && p.surface !== 'kit' && !p.part) assert.notEqual(c.d, p.columns[i - 1].d);
  });
}));

test('printed accidentals are the ones a reader needs', () => each(p => {
  if (!p.columns?.[0]?.heads || p.surface === 'pick') return;
  for (const clef of p.clefs) {
    const own = p.columns.flatMap(c => c.heads.map(h => ({ ...h, bar: c.bar }))).filter(h => h.clef === clef);
    assert.deepEqual(NG.sounding(own, p.key), own.map(h => h.a), G.SETS[p.set].title);
  }
}));

test('written and sounding pitch agree with the instruments', () => {
  assert.deepEqual(G.places(G.SETS[4], 40), [[5, 0]]);               // written E3 is the open low E, heard as E2
  assert.equal(G.midi(23) + G.NECKS.guitar.shift, 40);
  each(p => { if (p.inst === 'guitar' && p.columns?.length) for (const c of p.columns) assert.equal(c.sound, G.midi(c.d, c.a) - 12); });
  const hears = (horn, d, a = 0) => G.nameOf(G.move({ d, a }, G.HORNS[horn], 1));
  assert.deepEqual(['alto','bari','tenor','trumpet','clarinet','horn'].map(h => hears(h, 35)), ['E♭','E♭','B♭','B♭','B♭','F']);
  assert.equal(hears('alto', 31, 1), 'A');                           // F♯ on alto is concert A
  for (const H of Object.values(G.HORNS)) assert.equal(G.midi(35 + H.d) + (H.in.length > 1 ? -1 : 0), G.midi(35) + H.semis, H.name);
});

test('transposed keys match transposed notes', () => {
  assert.equal(G.keyName(-3), 'E♭'); assert.equal(G.keyName(6), 'F♯'); assert.equal(G.keyName(-1), 'F'); assert.equal(G.keyName(5), 'B');
  for (const H of Object.values(G.HORNS)) for (let k = -4; k <= 3; k++) {
    const l = ((k * 4) % 7 + 7) % 7, home = { d: 28 + l, a: NG.keyOf(l, k) };
    assert.equal(G.nameOf(G.move(home, H, -1)), G.keyName(k + H.key), H.name + ' in ' + G.keyName(k));
  }
});

test('questions have four different answers and one right one', () => each((p, S) => {
  if (p.surface !== 'pick') return;
  assert.equal(p.choices.length, 4, S.title);
  assert.equal(new Set(p.choices.map(c => c.id)).size, 4);
  assert.equal(p.choices.filter(c => c.id === p.correct).length, 1);
  assert.doesNotMatch(p.prompt + p.why + JSON.stringify(p.choices), /undefined|NaN/);
  if (p.form === 'hear') assert.equal(p.sounds[0] % 12, G.midi(28 + 'CDEFGAB'.indexOf(p.correct[0]), { '♭':-1, '♯':1 }[p.correct[1]] || 0) % 12);
}));

test('chord shapes are the chords they are called', () => {
  for (const [inst, shapes] of Object.entries(G.CHORDS)) for (const [name, shape] of Object.entries(shapes)) {
    assert.equal(shape.length, G.NECKS[inst].strings.length);
    const want = new Set(G.chordNotes(inst, name).map(n => G.midi('CDEFGAB'.indexOf(n[0]), { '♭':-1, '♯':1 }[n[1]] || 0) % 12));
    const got = new Set(G.chordMidis(inst, name).map(m => m % 12));
    for (const pc of got) assert.ok(want.has(pc), inst + ' ' + name);
    // A 7th chord may leave out its 5th, never its root, 3rd or 7th.
    assert.ok(got.size >= Math.min(3, want.size) && [...want].every((pc, i) => got.has(pc) || i === 2), inst + ' ' + name + ' is missing a note');
    if (inst === 'guitar') assert.equal(Math.min(...G.chordMidis(inst, name)) % 12, [...want][0], name + ' has its root in the bass');
  }
  assert.deepEqual(G.chordNotes('ukulele', 'B♭'), ['B♭','D','F']);
  assert.deepEqual(G.chordNotes('guitar', 'B7'), ['B','D♯','F♯','A']);
});

test('syllables follow Do, and the choir keeps its voices in order', () => {
  const at = (key, d) => { const p = { set: 21, key, columns: [{ d }] }; return G.answer(p, 0); };
  assert.equal(at(2, 29), 'Do'); assert.equal(at(-3, 30), 'Do'); assert.equal(at(1, 31), 'Ti'); assert.equal(at(-1, 34), 'Fa');
  for (const phrase of G.CHOIR) phrase.forEach((chord, i) => {
    assert.ok(chord[0] > chord[1] && chord[1] > chord[2] && chord[2] > chord[3], 'voices cross');
    const letters = new Set(chord.map(d => d % 7));
    assert.ok([[0,2,4],[3,5,0],[4,6,1],[5,0,2]].some(t => [...letters].every(l => t.includes(l)) && letters.has(t[1])), 'chord ' + i);
    if (!i) return;
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
      const was = phrase[i - 1], gap = c => (c[a] - c[b]) % 7;
      if (was[a] !== chord[a] && gap(was) === gap(chord) && [0,4].includes(gap(chord))) assert.fail('parallel ' + (gap(chord) + 1) + 's at ' + i);
    }
  });
});

test('violin fingers follow the letters', () => {
  const p = { set: 12, surface: 'neck', inst: 'violin', columns: [{ d: 31, a: 1, sound: 66 }, { d: 33, a: 0, sound: 69 }] };
  assert.match(G.clue(p, 0), /F♯ is on the D string, finger 2/);
  assert.match(G.clue(p, 1), /A is the A string, open/);
  const third = { ...p, set: 13, columns: [{ d: 32, a: 0, sound: 67 }] };
  assert.match(G.clue(third, 0), /G is on the D string, finger 1/);
  each(q => { if (q.inst === 'violin') q.columns.forEach((_, i) => { const f = /finger (-?\d+)/.exec(G.clue(q, i)); if (f) assert.ok(+f[1] >= 1 && +f[1] <= 4, G.clue(q, i)); }); });
});

test('pictures are complete and give nothing away', () => each((p, S) => {
  if (p.picture) assert.match(p.picture, /^<svg/);
  if (!p.columns) return;
  const html = G.svg(p, { at: 0 });
  assert.doesNotMatch(html, /NaN|undefined/, S.title);
  const label = /aria-label="([^"]*)"/.exec(html)[1];
  assert.doesNotMatch(label, /\b[A-G][♯♭]?\b|snare|kick|hat/i, S.title);
}));

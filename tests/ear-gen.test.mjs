import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const f of ['music-notation','lessons/notation-gen','lessons/rhythm-gen','lessons/ear-gen']) (0, eval)(readFileSync('assets/js/' + f + '.js', 'utf8'));
const E = globalThis.EarGen, NG = globalThis.NotationGen, RG = globalThis.RhythmGen;
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const each = (want, fn) => { let ran = 0; E.SETS.forEach((s, i) => { if (want(s)) for (let n = 0; n < 150; n++) { ran++; fn(E.make(i, { random: seeded(n * 97 + i) }), s, i); } }); assert.ok(ran); };

test('melodies stay in range, in key, and draw on the staff', () => each(s => s.style === 'melody' || s.kind === 'sing', (q, s) => {
  assert.ok(q.target.every(x => x >= s.low && x <= s.high), s.title);
  assert.ok(new Set(q.target).size > 1);
  for (const step of q.target) {
    const p = E.pitch(q, step), m = E.midi(q, step);
    assert.ok(p.d >= 26 && p.d <= 41, s.title + ' ' + p.d);
    // Every step belongs to the key's major scale, counted from Do.
    assert.equal((m - E.midi(q, 0) + 24) % 12, [0,2,4,5,7,9,11][(step + 7) % 7]);
  }
  if (s.kind === 'sing') assert.ok(q.target.every((x, i) => x !== q.target[i - 1]), 'a repeated note can’t be heard as new');
  else {
    assert.ok(E.check(q, q.target).ok);
    const slip = [...q.target]; slip[2]++;
    assert.deepEqual([E.check(q, slip).hits, E.check(q, slip).wrong], [q.target.length - 2, 2]);
    assert.ok(!E.staff(q, q.target).includes('?<') && !/NaN|undefined/.test(E.staff(q, [])));
  }
  if (q.bars) assert.equal(q.bars.join('').length, q.target.length);
}));

test('both kinds of Do name the same note correctly', () => {
  const g = { key: 1, do: 32, low: 0 };
  assert.deepEqual([0,2,6].map(s => ['movable','fixed','letters'].map(x => E.name(g, s, x)).join(' ')), ['Do Sol G','Mi Ti B','Ti Fa♯ F♯']);
  const c = E.SETS.findIndex(s => s.style === 'names');
  for (let n = 0; n < 200; n++) {
    const q = E.make(c, { random: seeded(n) }), step = q.notes[0].d - q.do;
    assert.equal(q.correct, E.name(q, step, q.prompt.includes('movable') ? 'movable' : 'fixed'));
    assert.equal(q.choices.length, 4);
  }
  assert.equal(E.keyName({ key: 0, do: 35, low: -2, minor: true }), 'A minor');
});

test('every question has one right answer and something to hear', () => each(s => s.kind === 'choose', (q, s) => {
  assert.equal(q.choices.filter(c => c.id === q.correct).length, 1, s.title);
  assert.equal(new Set(q.choices.map(c => c.label)).size, q.choices.length);
  assert.ok(q.sounds.length > 1 && q.why && !/undefined/.test(q.why));
  if (s.style === 'interval') { const m = q.sounds.slice(0, 2).map(x => x.midi); assert.equal(Math.abs(m[1] - m[0]), Number(q.correct)); }
}));

test('chords are spelled right and move smoothly', () => {
  const pcs = { I:[0,4,7], ii:[2,5,9], IV:[5,9,0], V:[7,11,2], vi:[9,0,4] };
  each(s => s.style === 'chords' || s.style === 'cadence', q => {
    const tonic = E.midi(q, 0), notes = E.performance(q);
    q.target.forEach((id, i) => {
      const mine = notes.filter(n => n.at === i);
      assert.equal(mine.length, 4);
      assert.deepEqual([...new Set(mine.map(n => (n.midi - tonic + 48) % 12))].sort(), [...pcs[id]].sort(), id);
      assert.equal((mine[0].midi - tonic + 48) % 12, pcs[id][0], 'root in the bass');
      if (i) assert.ok(mine.slice(1).every((n, k) => Math.abs(n.midi - notes[(i - 1) * 4 + 1 + k].midi) <= 5));
    });
    assert.ok(!q.given || ['I','V','vi'].includes(q.target.at(-1)));
  });
});

test('written rhythms fill the bar and are checked beat by beat', () => {
  each(s => s.style === 'rhythm', (q, s) => {
    for (const b of q.bars) assert.equal(E.ticks(b).length, 48, b);
    assert.ok(s.need.some(c => q.bars.join('').includes(c)), q.bars.join());
    assert.ok([...q.bars.join('')].every(k => q.choices.includes(k)), 'every value can be entered');
    assert.ok(!'rx'.includes(q.bars[0][0]) && !q.bars.at(-1).endsWith('r'));
    let entry = '';
    for (const k of q.bars.join('')) { assert.ok(E.fits(q, entry, k)); entry += k; }
    assert.ok(E.checkRhythm(q, entry).ok && E.room(q, entry) === 0);
    assert.ok(!/NaN|Infinity/.test(E.rhythmSvg(q, entry.slice(0, 2))));
  });
  const q = { bars: ['qeeh'] };
  assert.deepEqual(E.checkRhythm(q, 'qqh').right, [true, false, true, true]);
  assert.equal(E.checkRhythm(q, 'qqh').keep, 1);
  assert.ok(E.checkRhythm({ bars: ['qrh'] }, 'qxxh').ok, 'two eighth rests sound like a quarter rest');
  assert.ok(!E.checkRhythm({ bars: ['qrh'] }, 'hh').ok, 'a held note is not a rest');
  assert.ok(!E.fits({ bars: ['', ''] }, 'qqq', 'h'), 'no note crosses the barline');
});

test('singing is judged on the first steady note, in any octave', () => {
  const run = (ear, midi, from, seconds, wobble = 0) => { let r; for (let t = 0; t < seconds; t += .03) r = ear.feed({ t: from + t, midi: midi === null ? null : midi + wobble * Math.sin(t * 35), clarity: .95 }); return r; };
  let ear = E.listenFor(67);
  assert.equal(run(ear, 55.2, 0, .3).state, 'moving');
  assert.equal(run(ear, 55.2, .3, .4).state, 'right');
  assert.equal(ear.first, true);
  ear = E.listenFor(67);
  const low = run(ear, 65.8, 0, .7);
  assert.equal(low.state, 'wrong'); assert.ok(low.cents < -100);
  assert.equal(run(ear, 67, .7, .8).state, 'right');
  assert.equal(ear.first, false, 'sliding to it is not a first try');
  assert.equal(run(E.listenFor(67), 67, 0, .8, .3).state, 'right', 'vibrato is fine');
  assert.equal(run(E.listenFor(67), null, 0, 1).state, 'quiet');
  // The last note is still ringing when the next one is due.
  ear = E.listenFor(69, { ignore: 67 });
  assert.equal(run(ear, 67, 0, 1).state, 'quiet'); assert.equal(ear.first, null);
  assert.equal(run(ear, 69, 1, .8).state, 'right'); assert.equal(ear.first, true);
});

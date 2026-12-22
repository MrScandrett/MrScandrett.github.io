import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const f of ['music-notation','lessons/notation-gen','lessons/sight-gen']) (0, eval)(readFileSync('assets/js/' + f + '.js', 'utf8'));
const G = globalThis.SightGen, NG = globalThis.NotationGen, C = globalThis.MusicNotation.clefs;
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const mod = n => ((n % 7) + 7) % 7;
const each = fn => G.LEVELS.forEach((L, i) => { for (let n = 0; n < 250; n++) fn(G.make(i, { random: seeded(n * 131 + i), clef: n % 2 ? 'bass' : 'treble', tonic: n % 3 ? null : n % 12 }), L, i); });
const line = (p, clef) => p.notes.filter(n => n.clef === clef).sort((a, b) => a.at - b.at);
const clefs = p => p.grand ? ['treble','bass'] : [p.clef];

test('every bar is full in every hand, and every note is near the staff', () => each((p, L) => {
  for (const clef of clefs(p)) for (const [b, bar] of p.bars.entries()) {
    const own = [...p.notes, ...p.rests].filter(n => n.clef === clef && n.bar === b).sort((a, z) => a.at - z.at);
    let at = bar.at;
    for (const n of own) { assert.ok(Math.abs(n.at - at) < 1e-9, L.title); at += n.len; }
    assert.ok(Math.abs(at - bar.at - bar.len) < 1e-9, L.title + ' ' + bar.meter);
  }
  for (const n of p.notes) { const s = n.pitch.diatonic - C[n.clef].bottom; assert.ok(s >= -2 && s <= 9, L.title + ' ' + n.name); }
}));

test('phrases begin and end at home, with chord notes on the beat', () => {
  const tones = { I:[0,2,4], ii:[1,3,5], IV:[3,5,0], V:[4,6,1], vi:[5,0,2] };
  each((p, L) => {
    for (const clef of clefs(p)) {
      const notes = line(p, clef);
      assert.equal(mod(notes.at(-1).step), 0, L.title);
      assert.equal(notes.at(-1).pitch.midi % 12, p.tonic);
      for (const n of notes) if (n.strong) assert.ok(tones[n.chord].includes(mod(n.step)), L.title);
      if (!p.grand) notes.slice(1).forEach((n, i) => { const gap = Math.abs(n.step - notes[i].step); assert.ok(gap <= (n.strong ? 7 : 1) , L.title + ' leap ' + gap); });
    }
  });
});

test('minor raises the leading tone, resolves it, and never leaps an augmented 2nd', () => {
  let raised = 0;
  each(p => {
    if (!p.minor) { assert.ok(p.notes.every(n => n.sign === undefined)); return; }
    for (const clef of clefs(p)) line(p, clef).forEach((n, i, all) => {
      const next = all[i + 1];
      if (n.chord === 'V' && mod(n.step) === 6) { raised++; assert.equal((p.tonic - n.pitch.midi % 12 + 12) % 12, 1); }
      if (next && Math.abs(next.step - n.step) === 1) assert.ok(Math.abs(next.pitch.midi - n.pitch.midi) <= 2);
      if (next && next.chord !== 'V' && n.chord === 'V' && mod(n.step) === 6 && clef === 'treble') assert.equal(next.step, n.step + 1);
    });
  });
  assert.ok(raised > 200);
});

test('printed accidentals are the ones a reader needs', () => each(p => {
  for (const clef of clefs(p)) {
    const notes = line(p, clef).map(n => ({ d: n.pitch.diatonic, bar: n.bar, sign: n.sign }));
    assert.deepEqual(NG.sounding(notes, p.key), line(p, clef).map(n => n.pitch.a));
  }
}));

test('the hands grow more independent', () => {
  each((p, L) => {
    const [r, l] = [line(p, 'treble'), line(p, 'bass')];
    if (L.hands === 'steady') assert.ok(l.every(n => n.len >= 2));
    if (L.hands === 'turns') p.bars.forEach((_, b) => assert.ok(Math.min(r.filter(n => n.bar === b).length, l.filter(n => n.bar === b).length) === 1));
    if (L.hands === 'canon') {
      const lead = r.filter(n => n.bar < 3), answer = l.filter(n => n.bar < 4);
      assert.equal(answer.length, lead.length);
      answer.forEach((n, i) => {
        assert.equal(n.at - lead[i].at, p.bars[0].len);
        assert.equal((lead[i].pitch.midi - n.pitch.midi) % 12, 0, 'the same tune, octaves apart');
        assert.ok(lead[i].pitch.midi > n.pitch.midi);
      });
    }
  });
});

test('the answer remembers the question', () => {
  each((p, L, i) => {
    if (i === 0) { const r = b => p.notes.filter(n => n.bar === b).map(n => n.code).join(''); assert.equal(r(2), r(0)); }
    if (i === 2) { const t = b => p.notes.filter(n => n.bar === b).map(n => n.name + n.code + (n.artic || '')).join(); assert.equal(t(4), t(0)); }
  });
});

test('expression reaches the player', () => {
  each((p, L) => {
    assert.ok(p.dynamics.length >= 2 && p.dynamics[0].id !== p.dynamics[1].id);
    for (let t = 0; t < p.total; t += .5) { const v = G.loudness(p, t); assert.ok(v >= .35 && v <= .95); }
    for (const n of p.notes) assert.equal(n.hold, n.artic === 'staccato' ? n.len / 2 : n.len);
    for (const [a, b] of p.slurs) assert.ok(a.clef === b.clef && a.bar === b.bar && a.at < b.at);
  });
  const p = { dynamics: [{ at: 0, id: 'p' }, { at: 8, id: 'f' }], hairpins: [{ from: 4, to: 8, up: true }] };
  assert.deepEqual([0, 4, 6, 8].map(t => +G.loudness(p, t).toFixed(2)), [.35, .35, .65, .95]);
});

test('beats, count-ins and tempo follow the meter', () => {
  each(p => {
    assert.equal(p.pulses.length, p.bars.reduce((n, b) => n + b.beats.length, 0));
    const clicks = G.countIn(p);
    assert.ok(clicks.length >= 3 && clicks[0].accent && clicks.length % p.bars[0].beats.length === 0);
    assert.equal(G.quarter(p, 60), p.compound ? 2 / 3 : 1);
  });
});

test('the picture is complete', () => each(p => {
  const { html, width, x } = G.svg(p, { names: true, colors: true });
  assert.ok(!/NaN|undefined|Infinity/.test(html));
  const places = p.notes.map(n => x(n.at));
  assert.ok(Math.max(...places) < width - 20);
  for (const clef of clefs(p)) line(p, clef).slice(1).forEach((n, i) => assert.ok(x(n.at) - x(line(p, clef)[i].at) >= 25));
  // Beams only join eighths inside one beat.
  for (const n of p.notes) if (n.beam) assert.ok(p.notes.filter(m => m.clef === n.clef && m.beam === n.beam).every(m => m.pulse === n.pulse && m.code === 'e'));
}));

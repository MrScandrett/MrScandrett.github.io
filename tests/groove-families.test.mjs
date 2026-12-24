import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// "One groove, many ways" (drum lesson): every version must be a playable bar that keeps what its page says stays the same.
const require = createRequire(import.meta.url);
const F = require('../assets/js/lessons/groove-families-data.js');
const R = require('../assets/js/rhythm-engine.js');
const G = require('../assets/js/lessons/groove-sheet-core.js');
const each = fn => F.FAMILIES.forEach(f => f.versions.forEach((v, i) => fn(f, v, `${f.id} ${i + 1} (${v.name})`)));

test('eight versions a page, each a different bar', () => {
  assert.equal(new Set(F.FAMILIES.map(f => f.id)).size, F.FAMILIES.length);
  F.FAMILIES.forEach(f => {
    assert.equal(f.versions.length, 8, f.id);
    assert.equal(f.mix.length, 2, f.id);
    const seen = f.versions.map(v => JSON.stringify([G.cleanTracks(v.tracks, '4/4', v.splits), v.swing || 0, v.swingUnit || '']));
    assert.equal(new Set(seen).size, 8, `${f.id} repeats a version`);
  });
});

test('every track is exactly one bar in known lanes and marks', () => {
  each((f, v, at) => Object.entries(v.tracks).forEach(([lane, s]) => {
    assert.ok(G.LANES.includes(lane), `${at}: ${lane}`);
    assert.equal(s.length, R.cellCount('4/4', v.splits, R.groupOf(lane)), `${at}: ${lane} length`);
    assert.match(s, /^[-xXg]+$/, at);
  }));
});

test('what a page says stays the same does stay the same', () => {
  each((f, v, at) => f.keep.forEach(k => k.at.forEach(cell => {
    const marks = k.lanes.map(lane => (v.tracks[lane] || '')[cell]).filter(ch => ch && ch !== '-');
    assert.ok(k.loud ? marks.includes('X') : marks.length, `${at}: ${k.lanes} at ${cell}`);
  })));
  const rock = F.byId('rock').versions;
  rock.forEach(v => assert.deepEqual([v.tracks.hat, v.tracks.snare], [rock[0].tracks.hat, rock[0].tracks.snare], 'only the kick moves'));
});

test('two hands can play it', () => {
  each((f, v, at) => {
    const hands = Object.entries(v.tracks).filter(([lane]) => lane !== 'kick').map(([, s]) => s);
    for (let i = 0; i < hands[0].length; i++) assert.ok(hands.filter(s => s[i] !== '-').length <= 2, `${at}: three hands at ${i}`);
    const { hat = '', ohat = '' } = v.tracks;
    for (let i = 0; i < ohat.length; i++) assert.ok(ohat[i] === '-' || !hat[i] || hat[i] === '-', `${at}: hi-hat open and closed at ${i}`);
  });
  const linear = Object.values(F.byId('funk').versions[6].tracks);
  for (let i = 0; i < 16; i++) assert.ok(linear.filter(s => s[i] !== '-').length <= 1, `linear funk overlaps at ${i}`);
});

test('claves are spelled as the textbooks give them', () => {
  const hits = s => [...s].flatMap((ch, i) => (ch === '-' ? [] : [i]));
  const [son32, son23, bo, kick, rumba, bossa, tresillo] = F.byId('clave').versions.map(v => v.tracks);
  assert.deepEqual(hits(son32.snare), [0, 3, 6, 10, 12]);
  assert.deepEqual(hits(son23.snare), hits(son32.snare).map(i => (i + 8) % 16).sort((a, b) => a - b));
  assert.deepEqual([...bo.tomLo].flatMap((ch, i) => (ch === 'X' ? [i] : [])), hits(son32.snare));
  assert.deepEqual(hits(kick.kick), hits(son32.snare));
  assert.deepEqual(hits(rumba.snare), [0, 3, 7, 10, 12]);
  assert.deepEqual(hits(bossa.snare), [0, 3, 6, 10, 13]);
  assert.deepEqual(hits(tresillo.kick), [0, 3, 6, 8, 11, 14]);
});

test('words fit the page and the homework sheet', () => {
  each((f, v, at) => {
    assert.ok(F.TECHNIQUES[v.tech], `${at}: ${v.tech}`);
    assert.ok(v.name.length <= 28 && v.from.length <= 74 && v.desc.length <= 84, `${at} is too long`);
    const saved = G.makePattern({ ...v, title: v.name, note: v.desc });
    assert.deepEqual(G.parseHash(G.hashFor(saved)).tracks, G.cleanTracks(v.tracks, '4/4', v.splits), `${at}: link`);
    const steps = F.tempoSteps(v.tempo);
    assert.ok(steps[0] < steps[1] && steps[1] < steps[2], `${at}: ${steps}`);
  });
});

test('the technique finder lists every version once, and no empty technique', () => {
  const finder = F.techniqueFinder();
  assert.equal(finder.reduce((n, t) => n + t.uses.length, 0), F.FAMILIES.length * 8);
  finder.forEach(t => assert.ok(t.uses.length >= 3, `${t.label} has ${t.uses.length}`));
});

/* ---------- exercise pages ---------- */
const D = require('../assets/js/lessons/drum-drills-data.js');
const drill = fn => D.PAGES.forEach(p => p.versions.forEach(v => fn(p, v, `${p.id} no. ${v.n} (${v.desc})`)));

test('sixteen exercise pages of twelve different bars, numbered straight through', () => {
  assert.equal(D.PAGES.length, 16);
  const ids = [...F.FAMILIES, ...D.PAGES].map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
  let n = 0;
  D.PAGES.forEach(p => {
    assert.equal(p.versions.length, 12, p.id);
    p.versions.forEach(v => assert.equal(v.n, ++n));
    const seen = p.versions.map(v => JSON.stringify([v.tracks, v.sticking, v.splits]));
    assert.equal(new Set(seen).size, 12, `${p.id} repeats an exercise`);
  });
});

test('every exercise is one playable bar that keeps what its page says', () => {
  drill((p, v, at) => {
    const meter = v.meter || '4/4';
    Object.entries(v.tracks).forEach(([lane, s]) => {
      assert.ok(G.LANES.includes(lane), at);
      assert.equal(s.length, R.cellCount(meter, v.splits, R.groupOf(lane)), `${at}: ${lane} length`);
      assert.match(s, /^[-xXg]+$/, at);
    });
    if (v.splits) assert.deepEqual(R.cleanSplits(v.splits, meter), Object.fromEntries(Object.entries(v.splits).filter(([, l]) => l.some(k => k !== 4))), at);
    const hands = Object.entries(v.tracks).filter(([lane]) => lane !== 'kick').map(([, s]) => s);
    for (let i = 0; i < hands[0].length; i++) assert.ok(hands.filter(s => s[i] !== '-').length <= 2, `${at}: three hands at ${i}`);
    p.keep.forEach(k => k.at.forEach(cell => {
      const marks = k.lanes.map(lane => (v.tracks[lane] || '')[cell]).filter(ch => ch && ch !== '-');
      assert.ok(k.loud ? marks.includes('X') : marks.length, `${at}: ${k.lanes} at ${cell}`);
    }));
    assert.ok(F.TECHNIQUES[v.tech] && v.desc.length <= 60, `${at}: caption`);
  });
});

test('stickings match the notes and say what their page says', () => {
  drill((p, v, at) => {
    if (!v.sticking) return;
    assert.equal(v.sticking.replace(/[RL]/g, 'x'), v.tracks.snare.replace(/[^-]/g, 'x'), `${at}: a hand for every note`);
  });
  const page = id => D.PAGES.find(p => p.id === id).versions, hands = v => v.sticking.replace(/-/g, '');
  page('singles').forEach(v => assert.doesNotMatch(hands(v), /RR|LL/, v.desc));
  page('doubles').forEach(v => assert.doesNotMatch(hands(v), /RRR|LLL/, v.desc));
  const strokes = { Five: 5, Six: 6, Seven: 7, Nine: 9, Ten: 10, Eleven: 11, Thirteen: 13, Fifteen: 15 };
  page('rolls').forEach(v => {
    const count = strokes[v.desc.split('-')[0]];
    if (count) assert.equal(hands(v).length % count, 0, `${v.desc} has ${hands(v).length} strokes`);
  });
});

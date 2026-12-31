// The printable guitar guides: what they say about a chord must match the shape they draw.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const source = read('assets/js/lessons/guitar-chords.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source.slice(0, source.indexOf('\n})();') + 6), sandbox);
const GT = sandbox.window.GuitarTheory;
const G = require('../assets/js/lessons/guitar-guides-basics.js');
require('../assets/js/lessons/guitar-guides-chords.js');
require('../assets/js/lessons/guitar-guides-scales.js');
require('../assets/js/lessons/guitar-guides-techniques.js');
require('../assets/js/lessons/guitar-guides-practice.js');
const { STEPS, PRINTS } = require('../assets/js/lessons/guitar-path.js');
const { PIECES, STRUM_PATTERNS } = require('../assets/js/lessons/guitar-pieces.js');
const at = name => { // finger -> [string number, fret]
  const c = G.chord(GT, name), out = {};
  c.frets.forEach((fret, i) => { if (fret > 0) out[c.fingers[i]] = [6 - i, fret]; });
  return out;
};

test('every open chord has only its own notes, its root in the bass, and every note of the formula', () => {
  const open = [4, 9, 2, 7, 11, 4];
  for (const name of [...G.MAJOR, ...G.MINOR]) {
    const c = G.chord(GT, name);
    const notes = c.frets.flatMap((f, i) => (typeof f === 'number' ? [(open[i] + f - c.root + 12) % 12] : []));
    assert.deepEqual([...new Set(notes)].sort((a, b) => a - b), [...c.type.intervals], name);
    assert.equal(notes[0], 0, `${name}: root in the bass`);
    assert.ok(c.frets.every(f => f === 'x' || f <= 3), `${name}: stays in open position`);
  }
});

test('major to minor lowers exactly one note by one fret', () => {
  for (const minor of G.MINOR) {
    const move = G.oneMove(G.chord(GT, minor[0]), G.chord(GT, minor));
    assert.ok(move && move.from - move.to === 1, minor);
  }
});

test('the strum hint counts the strings that ring', () => {
  assert.equal(G.strum(G.chord(GT, 'E')), 'Strum all 6 strings');
  assert.equal(G.strum(G.chord(GT, 'C')), 'Strum 5 strings');
  assert.equal(G.strum(G.chord(GT, 'D')), 'Strum 4 strings');
});

test('the finger moves described for each change are the real ones', () => {
  assert.deepEqual(G.CHANGES.map(c => c.slice(0, 2).join('-')), ['E-Am', 'Am-C', 'G-D']);
  const e = at('E'), am = at('Am'), c = at('C'), g = at('G'), d = at('D');
  for (const f of [1, 2, 3]) assert.deepEqual(am[f], [e[f][0] - 1, e[f][1]], `E to Am, finger ${f}`);
  assert.deepEqual([c[1], c[2], c[3]], [am[1], am[2], [5, 3]]);
  assert.deepEqual([g[3], d[3]], [[1, 3], [2, 3]]);
});

test('every guide has a page, a unique id and a link that exists in the lesson', () => {
  const lesson = read('lessons/music/instruments/guitar.html');
  assert.equal(new Set(G.GUIDES.map(g => g.id)).size, G.GUIDES.length);
  for (const g of G.GUIDES) {
    const body = g.body(GT);
    assert.doesNotMatch(body, /undefined|NaN|null/, g.id);
    assert.ok(lesson.includes(`id="${g.link}"`) || STEPS.some(s => s.id === g.link), g.id);   // the tuner's section is built by script
  }
});

test('sheets are numbered in shelf order, First steps before Chords', () => {
  assert.deepEqual(G.GUIDES.map(g => g.sheet), G.GUIDES.map((g, i) => 'G' + (i + 1)));
  const order = G.GUIDES.map(g => G.GROUPS.indexOf(g.group));
  assert.ok(order.every((n, i) => n >= 0 && (!i || n >= order[i - 1])));
  assert.equal(G.GUIDES[0].id, 'parts-and-tuning');
});

test('tab strings are numbered thin to thick and named right', () => {
  assert.deepEqual([6, 5, 4, 3, 2, 1].map(s => G.noteName(s, 0)), ['E', 'A', 'D', 'G', 'B', 'E']);
  assert.deepEqual([6, 5, 4, 3, 2, 1].map(s => G.midi(s, 0)), [40, 45, 50, 55, 59, 64]);
  assert.deepEqual(G.BASICS.WORDS.map(w => w[0]), ['E', 'A', 'D', 'G', 'B', 'E']);
});

test('tuning by ear: each fretted note is the next open string, same octave', () => {
  assert.equal(G.BASICS.BY_EAR.length, 5);
  for (const [s, f] of G.BASICS.BY_EAR) assert.equal(G.midi(s, f), G.midi(s - 1, 0), `string ${s} fret ${f}`);
});

test('Ode to Joy on paper is the tune the lesson plays, note for note, and fills four bars', () => {
  const tune = PIECES.find(p => p.id === 'ode-to-joy').notes;
  assert.deepEqual(G.BASICS.ODE.map(([s, f, finger]) => [G.midi(s, f), finger]), tune.map(n => [n.midi, n.finger]));
  assert.equal(tune.reduce((sum, n) => sum + (n.beats || 1), 0), 16);
  assert.deepEqual(tune.slice(12).map(n => n.beats), [1.5, 0.5, 2]);   // the page counts these 1 (2), &, 3 (4)
});

test('each tab symbol does what its words say', () => {
  const by = Object.fromEntries(G.BASICS.SYMBOLS.map(s => [s.name, s]));
  assert.equal(G.BASICS.SYMBOLS.length, 16);
  const rise = name => { const n = by[name].notes; return G.midi(...n[1]) - G.midi(...n[0]); };
  for (const name of ['Hammer-on', 'Slide up', 'Bend', 'Trill']) assert.ok(rise(name) > 0, name);
  for (const name of ['Pull-off', 'Slide down', 'Tap']) assert.ok(rise(name) < 0, name);
  for (const name of ['Hammer-on', 'Pull-off', 'Slide up', 'Slide down', 'Bend', 'Trill', 'Tap']) assert.equal(new Set(by[name].notes.map(n => n[0])).size, 1, `${name}: one string`);
  for (const s of G.BASICS.SYMBOLS) for (const n of s.how.match(/(?<=fret |wire |of |to |between |and |Pick )\d+/g) || []) assert.ok(s.notes.some(x => x[1] === Number(n)), `${s.name} names fret ${n}`);
  const c = G.chord(GT, 'C');
  for (const [s, f] of by['Let ring'].notes) assert.equal(c.frets[6 - s], f, 'let ring is a C chord');
});

test('the lick stays in A minor pentatonic, joins only notes on one string, and its counts line up', () => {
  const notes = G.BASICS.LICK.filter(x => !x.bar);
  assert.equal(notes.length, G.BASICS.LICK_COUNT.length);
  notes.forEach((x, i) => {
    assert.ok([9, 0, 2, 4, 7].includes(G.midi(...x.n) % 12), String(x.n));
    if (!x.join) return;
    assert.equal(notes[i + 1].n[0], x.n[0]);
    assert.equal(Math.sign(notes[i + 1].n[1] - x.n[1]), x.join === 'h' ? 1 : -1);
  });
});

test('the finger ladder uses one finger per fret', () => {
  assert.equal(G.BASICS.LADDER.length, 12);
  for (const [, fret, finger] of G.BASICS.LADDER) assert.equal(fret - finger, 4);
});

const C = G.CHORDS, OPEN = [4, 9, 2, 7, 11, 4];
const sounded = c => c.frets.flatMap((f, i) => (typeof f === 'number' ? [(OPEN[i] + f - c.root + 12) % 12] : []));
const grips = [
  ...C.SHAPES.flatMap(([form, , names]) => names.map(n => [n, form])),
  ...C.FAMILIES.flatMap(f => f.list.map(n => [n])), ...C.ONE_FINGER.map(n => [n]), ...C.PLAY.flatMap(p => p[1].map(n => [n])), ...C.FIND
];

test('every chord drawn on the chord sheets has the right notes, root in the bass, and a hand that can hold it', () => {
  for (const [name, form] of grips) {
    const c = G.chord(GT, name, form), notes = sounded(c), where = `${name} ${form || ''} ${c.frets} / ${c.fingers}`;
    const want = [...c.type.intervals].filter(iv => name !== 'C7' || form || iv !== 7);   // open C7 leaves out the 5th, and the sheet says so
    assert.deepEqual([...new Set(notes)].sort((a, b) => a - b), want.sort((a, b) => a - b), where);
    assert.equal(notes[0], 0, `${where}: root in the bass`);
    c.frets.forEach((f, i) => {
      if (f === 0) return assert.equal(c.fingers[i], 'o', where);
      if (f === 'x') return assert.equal(c.fingers[i], 'x', where);
      assert.ok(c.fingers[i] >= 1 && c.fingers[i] <= 4, where);
      c.frets.forEach((g, j) => { if (g > 0 && c.fingers[i] < c.fingers[j]) assert.ok(f <= g, where); if (g > 0 && c.fingers[i] === c.fingers[j]) assert.equal(f, g, where); });
    });
  }
});

test('movable shapes use the standard fingers, and finger 1 is on the root', () => {
  const standard = { E: { '': '134211', m: '134111', 7: '131211', m7: '131111' }, A: { '': 'x12341', m: 'x13421', 7: 'x13141', m7: 'x13121' } };
  for (const [form, , names] of C.SHAPES) for (const n of names) {
    const c = G.chord(GT, n, form), low = form === 'E' ? 0 : 1;
    assert.equal(c.fingers.join(''), standard[form][n.slice(1)], n);
    assert.deepEqual([c.fingers[low], c.frets[low]], [1, 3], n);
  }
  assert.equal(G.chord(GT, 'G5').fingers.join(''), '134xxx');
  assert.equal(G.chord(GT, 'E5').fingers.join(''), 'o12xxx');
  assert.equal(G.strum(G.chord(GT, 'G5')), 'Only strings 6, 5, 4');
});

test('E, F and G are one shape, slid one fret and then two more', () => {
  const [e, f, g] = [G.chord(GT, 'E'), G.chord(GT, 'F'), G.chord(GT, 'G', 'E')];
  assert.deepEqual([...f.frets], [...e.frets].map(x => x + 1));
  assert.deepEqual([...g.frets], [...f.frets].map(x => x + 2));
});

test('the root finder names the note at each fret, and the answers agree with it', () => {
  const pc = n => [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(n[0])] + (n[1] === '♯' ? 1 : n[1] === '♭' ? -1 : 0);
  for (const [string, open] of [[6, 4], [5, 9]]) for (let f = 1; f <= 12; f++) for (const n of C.rootNote(string, f).split('/')) assert.equal((pc(n) + 12) % 12, (open + f) % 12, `string ${string} fret ${f}`);
  for (const [name, form] of C.FIND) {
    const letter = name.match(/^[A-G][♯♭]?/)[0];
    assert.ok(C.rootNote(form === 'E' ? 6 : 5, C.barreFret(G.chord(GT, name, form))).split('/').includes(letter), name);
  }
});

test('one note changes the A chord: only string 2 sounds different, one fret at a time', () => {
  const shapes = C.ONE_FINGER.map(n => G.chord(GT, n).frets);
  assert.deepEqual(shapes.map(s => s[4]), [0, 1, 2, 3]);
  for (const s of shapes) assert.deepEqual([...s.filter((_, i) => i !== 4)], ['x', 0, 2, 2, 0]);
});

test('chord recipes are spelled the way musicians spell them', () => {
  const spelled = Object.fromEntries(C.RECIPES.map(([s]) => [s, C.notesOf(GT, 'C' + s).join(' ')]));
  assert.deepEqual(spelled, { '': 'C E G', m: 'C E♭ G', 5: 'C G', sus2: 'C D G', sus4: 'C F G', dim: 'C E♭ G♭', aug: 'C E G♯', 7: 'C E G B♭', maj7: 'C E G B', m7: 'C E♭ G B♭', 6: 'C E G A', add9: 'C E G D' });
  assert.deepEqual(C.BUILD.map(n => C.notesOf(GT, n).join(' ')), ['G B D', 'D F♯ A', 'A C♯ E', 'E G♯ B', 'F A C', 'B♭ D F']);
});

test('every key has its seven chords, seven letters, and the usual pattern', () => {
  const names = (pc, scale) => C.keyChords(GT, pc, scale).map(c => c.name).join(' ');
  assert.equal(new Set(C.KEYS).size, 12);
  C.KEYS.forEach((pc, i) => {
    const row = C.keyChords(GT, pc);
    assert.equal(row.map(c => c.roman).join(' '), 'I ii iii IV V vi vii°');
    assert.equal(new Set(row.map(c => c.note[0])).size, 7);
    assert.equal(C.KEYS[(i + 1) % 12], (pc + 7) % 12);
    // the relative minor uses the same seven chords
    const minor = names((pc + 9) % 12, 'aeolian').split(' ');
    if (pc !== 6) assert.deepEqual([...minor].sort(), names(pc).split(' ').sort());   // F♯ major's partner may be written E♭ minor
  });
  assert.equal(names(0), 'C Dm Em F G Am B°');
  assert.equal(names(4), 'E F♯m G♯m A B C♯m D♯°');
  assert.equal(names(3), 'E♭ Fm Gm A♭ B♭ Cm D°');
  assert.equal(names(6), 'F♯ G♯m A♯m B C♯ D♯m E♯°');
  assert.equal(names(9, 'aeolian'), 'Am B° C Dm Em F G');
  assert.equal(names(11, 'aeolian'), 'Bm C♯° D Em F♯m G A');
  assert.deepEqual(C.SONGS.map(s => C.inKey(GT, 7, s[1]).join(' ')), ['G C D', 'G D Em C', 'G Em C D', 'Am D G']);
  assert.equal(C.inKey(GT, 9, C.BLUES).join(' '), 'A A A A D D A A E D A E');
});

const S = G.SCALES, sc = key => S.scale(GT, key);
const spell = { 1: 0, '♭2': 1, 2: 2, '♭3': 3, 3: 4, 4: 5, '♭5': 6, 5: 7, '♭6': 8, 6: 9, '♭7': 10, 7: 11, R: 0, 8: 0 };

test('the note map is right on every string, and C is where the squares are', () => {
  assert.deepEqual(Object.keys(S.NATURAL).map(Number), [0, 2, 4, 5, 7, 9, 11]);
  assert.equal(Object.values(S.NATURAL).join(''), 'CDEFGAB');
  for (const [s, a, t, b] of S.OCTAVES) { assert.equal(G.midi(t, b) - G.midi(s, a), 12); assert.equal(s - t, 2); }
  for (const [s, f] of S.HUNT) assert.ok(S.NATURAL[G.midi(s, f) % 12], `string ${s} fret ${f} has a plain letter`);
  assert.deepEqual([3, 5, 7].map(f => G.noteName(6, f)), ['G', 'A', 'B']);
  assert.deepEqual([3, 5, 7].map(f => G.noteName(5, f)), ['C', 'D', 'E']);
});

test('scale shapes hold every scale note in order, labelled right, inside one hand', () => {
  for (const [shapes, key] of [[S.MAJOR_SHAPES, 'ionian'], [S.MINOR_SHAPES, 'aeolian']]) for (const { pc, base, string } of shapes) {
    const type = sc(key), notes = S.position(pc, type, base), where = `${key} from string ${string}`;
    notes.forEach((n, i) => {
      assert.equal(G.midi(n.s, n.f), n.midi, where);
      assert.equal(spell[n.t], (n.midi - pc) % 12, where);
      assert.equal(n.root, n.t === '1', where);
      assert.ok(n.f >= base - 1 && n.f <= base + 4, `${where}: fret ${n.f}`);
      if (!n.stretch) assert.equal(n.finger, n.f - base + 1);
      if (i) assert.ok(S.steps(type).includes(n.midi - notes[i - 1].midi), `${where}: no gap before ${n.t}`);
      if (i) assert.ok(n.s <= notes[i - 1].s, `${where}: strings run low to high`);
    });
    const run = S.octave(pc, type, base, string);
    assert.deepEqual(run.map(n => n.midi - run[0].midi), [...type.intervals, 12], where);
    assert.ok(run.every(n => !n.stretch) && run[0].s === string, `${where}: the octave starts on the square`);
  }
  const c = S.position(0, sc('ionian'), 2);
  assert.ok(c.some(n => n.s === 2 && n.f === 6) && !c.some(n => n.f === 1), 'C major takes the high F on string 2');
});

test('scale recipes and relatives', () => {
  const wh = key => S.steps(sc(key)).map(n => (n === 2 ? 'W' : 'H')).join(' ');
  assert.equal(wh('ionian'), 'W W H W W W H');
  assert.equal(wh('aeolian'), 'W H W W H W W');
  for (const pc of [0, 7, 2, 5]) assert.deepEqual([...S.names(GT, pc, sc('ionian'))].sort(), [...S.names(GT, (pc + 9) % 12, sc('aeolian'))].sort());
  assert.equal(S.names(GT, 9, sc('harmonicMinor')).join(' '), 'A B C D E F G♯');
  assert.equal(S.names(GT, 9, sc('melodicMinor')).join(' '), 'A B C D E F♯ G♯');
  const body = Object.fromEntries(G.GUIDES.map(g => [g.id, g.body(GT)]));
  assert.ok(body['major-scale'].includes(wh('ionian')) && body['minor-scale'].includes(wh('aeolian')));
});

test('the five pentatonic boxes are the standard ones, and they link up', () => {
  const boxes = [0, 1, 2, 3, 4, 5].map(k => S.pentBox(9, k));
  assert.deepEqual(boxes[0].map(n => n.f), [5, 8, 5, 7, 5, 7, 5, 7, 5, 8, 5, 8]);
  assert.deepEqual(boxes.map(b => Math.min(...b.map(n => n.f))), [5, 7, 9, 12, 14, 17]);
  assert.equal(S.finger(boxes[0]).map(n => n.finger).join(''), '141313131414');
  boxes.forEach((b, k) => {
    for (const n of b) {
      assert.equal(G.midi(n.s, n.f), n.midi);
      assert.equal(spell[n.t], (n.midi - 9) % 12);
      assert.equal(n.root, (n.midi - 9) % 12 === 0);
      if (k) assert.equal(boxes[k - 1].filter(m => m.s === n.s && m.f === n.f).length + (boxes[k + 1] || S.pentBox(9, k + 1)).filter(m => m.s === n.s && m.f === n.f).length, 1, 'each dot is shared with one neighbor');
    }
  });
  const blue = S.withBlue(9, boxes[0]).filter(n => n.blue);
  assert.deepEqual(blue.map(n => [n.s, n.f]), [[5, 6], [3, 8]]);
  assert.equal(S.names(GT, 0, sc('majorPent')).slice().sort().join(''), S.names(GT, 9, sc('minorPent')).slice().sort().join(''));
});

test('the blues lick stays inside box 1 and the blue note', () => {
  const box = S.withBlue(9, S.pentBox(9, 0));
  for (const n of S.LICK.filter(Boolean)) assert.ok(box.some(b => b.s === n[0] && b.f === n[1]), String(n));
});

test('CAGED: five shapes of one chord, in order up the neck, each a playable shape of its letter', () => {
  const open = { C: 'x32010', A: 'x02220', G: '320003', E: '022100', D: 'xx0232' };
  for (const name of ['C', 'G']) for (const form of S.CAGED) {
    const c = S.cagedShape(GT, name, form), where = `${name}, ${form} shape: ${c.frets} / ${c.fingers}`;
    const notes = c.frets.flatMap((f, i) => (typeof f === 'number' ? [(OPEN[i] + f) % 12] : []));
    assert.deepEqual([...new Set(notes)].sort((a, b) => a - b), [0, 4, 7].map(iv => (iv + c.root) % 12).sort((a, b) => a - b), where);
    assert.equal(c.frets.map(f => (f === 'x' ? 'x' : f - c.low)).join(''), open[form], where);
    c.frets.forEach((f, i) => { if (f > 0) c.frets.forEach((g, j) => { if (g > 0 && c.fingers[i] < c.fingers[j]) assert.ok(f <= g, where); if (g > 0 && c.fingers[i] === c.fingers[j]) assert.equal(f, g, where); }); });
  }
  assert.deepEqual(S.CAGED.map(f => S.cagedShape(GT, 'C', f).low), [0, 3, 5, 8, 10]);
  assert.deepEqual(S.CAGED.map(f => S.cagedShape(GT, 'C', f).rootStrings.join('')), ['52', '53', '631', '641', '42']);
});

test('intervals: names, notes and maps agree with the frets', () => {
  const pc = n => [0, 2, 4, 5, 7, 9, 11]['CDEFGAB'.indexOf(n[0])] + (n[1] === '♭' ? -1 : 0);
  S.INTERVALS.forEach(([n, name, short], i) => {
    assert.equal(n, i + 1);
    assert.equal(pc(S.FROM_C[n]), n % 12, name);
    assert.equal(spell[short], n % 12, name);
    const number = name.match(/\d/)?.[0];
    if (number) assert.equal(short.replace('♭', ''), number, name);
  });
  for (const m of S.MAPS) {
    const dots = S.around(m);
    assert.deepEqual(dots.map(d => d.iv).sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const d of dots) { assert.equal(G.midi(d.s, d.f) - G.midi(m.s, m.f), d.iv); assert.equal(spell[d.t], d.iv % 12); }
  }
  assert.deepEqual(S.MAPS.map(m => S.around(m).find(d => d.iv === 12).f - m.f), [2, 2, 3]);
});

const Q = G.TECHNIQUES;
const midisIn = events => new Set(events.flatMap(n => [G.midi(n.s, n.f || 0), ...(n.to || []).map(([, up]) => G.midi(n.s, n.f || 0) + up)]));

test('every technique has a short definition, a picture and a sound', () => {
  assert.equal(Q.LIST.length, 28);
  assert.equal(new Set(Q.LIST.map(t => t.id)).size, 28);
  assert.deepEqual(Q.SETS.map((_, k) => Q.LIST.filter(t => t.set === k).length), [12, 8, 8]);
  const sheet = G.GUIDES.find(g => g.id === 'techniques').body(GT);
  for (const t of Q.LIST) {
    assert.ok(t.what.length <= 82, `${t.name}: three printed lines at most`);
    assert.ok(t.how && sheet.includes(t.what) && !/NaN|undefined/.test(Q.mini(t)), t.name);
    assert.ok(t.play.every(n => n.t >= 0 && n.d > 0 && t.strings.includes(n.s)), t.name);
  }
});

test('what you hear is what the tab shows', () => {
  for (const t of Q.LIST) {
    const shown = t.cols.flat().map(n => G.midi(n[0], n[1] || 0));
    const between = t.id === 'slide' ? [shown[0] + 1] : [];   // a slide passes over the fret in the middle
    assert.deepEqual([...midisIn(t.play)].sort(), [...new Set([...shown, ...between])].sort(), t.name);
    assert.equal(G.midi(t.play[0].s, t.play[0].f || 0), shown[0], `${t.name} starts on the first note`);
    if (t.plain) { assert.deepEqual([...midisIn(Q.plain(t))].sort(), [...new Set(shown)].sort(), t.name); assert.ok(Q.plain(t).every(n => !n.to && !n.fx && !n.vib)); }
    for (const n of t.play) for (const [when, , takes] of n.to || []) assert.ok(when + takes < n.d, `${t.name}: the note still rings when it moves`);
  }
});

test('joined notes are picked once, and move the way their name says', () => {
  const get = id => Q.LIST.find(t => t.id === id);
  for (const id of ['hammer-on', 'pull-off', 'legato', 'trill', 'slide', 'bend', 'bend-release', 'vibrato']) assert.equal(get(id).play.length, 1, id);
  const ups = id => get(id).play[0].to.map(m => m[1]);
  assert.deepEqual(ups('hammer-on'), [2]);
  assert.deepEqual(ups('pull-off'), [-2]);
  assert.deepEqual(ups('bend-release'), [2, 0]);
  assert.ok(ups('trill').every((n, i) => n === (i % 2 ? 0 : 2)));
  // The two sheets that name the same signs agree about them.
  for (const [sign, id] of [['h', 'hammer-on'], ['p', 'pull-off'], ['~', 'vibrato'], ['tr', 'trill'], ['P.M.', 'palm-mute'], ['x', 'muted'], ['t', 'tapping'], ['&lt; &gt;', 'harmonic'], ['( )', 'ghost']]) {
    assert.ok(G.BASICS.SYMBOLS.some(s => s.sign === sign) && get(id).sign === sign, id);
  }
});

test('picking patterns: eight counts, downs on numbers, and only notes of the chord you hold', () => {
  for (const [name, p] of Q.STRUMS) { assert.equal(p.length, 8, name); [...p].forEach((c, i) => assert.ok(c === '-' || c === 'DU'[i % 2], name)); }
  assert.equal(Q.PICKING.indexOf(null), 8);
  assert.equal(Q.PICKING.length, 17);
  const c = G.chord(GT, 'C');
  for (const o of [Q.FINGERS, Q.TRAVIS]) {
    assert.equal(o.notes.length, o.hand.length);
    assert.equal(o.notes.length, o.count.length);
    o.notes.forEach(([s, f], i) => { assert.equal(c.frets[6 - s], f); assert.equal(o.hand[i], s >= 4 ? 'p' : { 3: 'i', 2: 'm', 1: 'a' }[s]); });
  }
  assert.deepEqual(Q.TRAVIS.count.filter((_, i) => Q.TRAVIS.hand[i] === 'p'), ['1', '2', '3', '4']);
});

test('note values fill one bar, and every strum pattern has one stroke per count', () => {
  const P = G.PRACTICE;
  for (const v of P.VALUES) { assert.equal(v.beats * v.count.length, 4, v.name); }
  assert.deepEqual(P.PATTERNS.slice(0, 4).map(p => [p.name, p.slots]), STRUM_PATTERNS.map(p => [p.name, p.slots.join('').replaceAll('.', '-')]), 'paper and lesson teach the same four');
  for (const p of P.PATTERNS) {
    assert.equal(p.slots.length, p.count.length, p.name);
    assert.equal(p.count.length, { '4/4': 8, '3/4': 6, '6/8': 6 }[p.meter], p.name);
    if (p.meter !== '6/8') [...p.slots].forEach((c, i) => assert.ok(c === '-' || (i % 2 ? c === 'U' : c !== 'U'), `${p.name}: downs on numbers, ups between`));
  }
});

test('the practice plan matches the lesson and points at real sheets', () => {
  const P = G.PRACTICE, html = read('lessons/music/instruments/guitar.html');
  assert.equal(P.RITUAL.reduce((n, r) => n + r[0], 0), 15);
  assert.deepEqual([...html.matchAll(/<time>(\d+) min<\/time>/g)].slice(0, 5).map(m => Number(m[1])), P.RITUAL.map(r => r[0]));
  const ids = G.GUIDES.map(g => g.id);
  for (const id of [...P.WEEKS.flatMap(w => w[1]), ...P.CAN.map(c => c[1])]) assert.ok(ids.includes(id), id);
});

test('every step and tool offers its guides, and every guide is offered somewhere', () => {
  const ids = G.GUIDES.map(g => g.id), html = read('lessons/music/instruments/guitar.html');
  for (const s of STEPS) assert.ok(PRINTS[s.id]?.length, s.id);
  for (const id of Object.values(PRINTS).flat()) assert.ok(ids.includes(id), id);
  assert.deepEqual(ids.filter(id => !Object.values(PRINTS).flat().includes(id)), []);
  for (const id of Object.keys(PRINTS)) assert.ok(html.includes(`id="${id}"`) || id === 'first-sound', id);
});

test('all guides in one printout keep their own styles, sheet numbers and links', () => {
  assert.equal(G.scopeCss('.page .a:is(b,c),.page.mono,.pageant,d{x:1}', 'g'), '.page:where(.g) .a:is(b,c),.page:where(.g).mono,:where(.g) .pageant,:where(.g) d{x:1}');
  assert.equal(G.GUIDES.length, 19);
  for (const g of G.GUIDES) assert.ok(!/@|\{[^}]*\{/.test(g.css), `${g.id}: plain rules only`);
  const all = G.printout(GT, G.GUIDES, 'https://example.test/guitar.html', true);
  assert.deepEqual(all.pages.map(p => p.sheet), G.GUIDES.map((_, i) => 'G' + (i + 1)));
  assert.ok(all.pages.every((p, i) => p.cls === `g-${G.GUIDES[i].id} mono` && p.qr.endsWith('#' + G.GUIDES[i].link)));
});

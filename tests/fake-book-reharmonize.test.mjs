// The whole-tune reharmonizer: substitutions, secondary dominants, borrowed and passing chords (reharm-plan.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseTune } from '../src/fake-book/melody.mjs';
import { chordName, chordTones, shiftChord, parseChordBar } from '../src/fake-book/chords.mjs';
import { parseKey, keyPc, MAJOR_KEYS } from '../src/fake-book/pitches.mjs';
import { pcOf, fits, beatUnit } from '../src/fake-book/harmony-fit.mjs';
import { LEVELS, TAKES, KIND, planReharm, suggest, whyChange, moveChange } from '../src/fake-book/reharm-plan.mjs';
import { harmonize, HARMONY_FLAGS } from '../src/fake-book/reharm.mjs';
import { voiceChords, clearPianoSpacing } from '../src/fake-book/voicing.mjs';

const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune);
const levels = Object.keys(LEVELS).filter(l => l !== 'off');
const chart = (chords, melody, more = {}) => parseTune({ id: 'x', key: 'C', mode: 'major', meter: [4, 4], melody, chords, ...more });
const idea = (t, i, kind) => suggest(t, t.chords, i, { most: 99 }).filter(x => x.kind === kind).map(x => x.parts.map(chordName).join(' '));
const near = (a, b) => Math.abs(a - b) < 1e-6;

test('each idea is the one in a harmony textbook', () => {
  // Written out by hand: chart, melody, which chord, the idea, what it should be.
  for (const [chords, melody, i, kind, wanted, more] of [
    ['C | F | C', 'G4w | A4w | G4w', 1, 'relative', 'Dm'],
    ['C | C | F | C', 'G4w | E4w | A4w | G4w', 1, 'relative', 'Am'],
    ['C | G7 | C', 'G4w | D5w | C5w', 1, 'two', 'Dm7 G7'],
    ['Am | E7 | Am', 'A4w | B4w | A4w', 1, 'two', 'Bø7 E7', { key: 'A', mode: 'minor' }],
    ['C | Dm | G7 | C', 'G4w | A4w | G4w | C5w', 0, 'secondary', 'C A7'],
    ['C | F | C', 'G4w | A4w | G4w', 0, 'secondary', 'C C7'],
    ['C | Dm | G7 | C', 'G4w | A4w | G4w | C5w', 0, 'chain', 'C Eø7 A7'],
    ['C | F | C', 'G4w | C5w | G4w', 1, 'minorFour', 'F Fm'],
    ['C | Dm | G7 | C', 'G4w | F4w | G4w | C5w', 1, 'minorTwo', 'Dø7'],
    ['C | G7 | C', 'G4w | F4w | E4w', 1, 'backdoor', 'Fm7 B♭7'],
    ['C | G7 | C', 'G4w | r4w | E4w', 1, 'climb', 'A♭ B♭'],
    ['C | G7 | C', 'G4w | F4w | E4w', 1, 'tritone', 'D♭7'],
    ['C | Dm | G7 | C', 'G4w | A4w | G4w | C5w', 0, 'dimUp', 'C C♯°7'],
    ['Em | Dm | G7 | C', 'G4h A4h | F4w | G4w | C5w', 0, 'dimDown', 'Em E♭°7'],
    ['C | F | C', 'G4w | A4w | G4w', 0, 'bass', 'C C/E'],
    ['C | G7 | C | F | C', 'G4w | G4w | C5w | A4w | G4w', 2, 'surprise', 'A♭'],
    ['Am | E7 | Am', 'C5w | B4w | A4w', 2, 'picardy', 'A', { key: 'A', mode: 'minor' }],
    ['Am | Dm | E7 | Am', 'C5w | D5w | B4w | A4w', 1, 'flatTwo', 'B♭', { key: 'A', mode: 'minor' }],
  ]) assert.ok(idea(chart(chords, melody, more), i, kind).includes(wanted), kind + ': wanted ' + wanted + ', got ' + idea(chart(chords, melody, more), i, kind));
});

test('an idea that fights the melody is never offered', () => {
  // G♯ in E7 is a half step under a held A; a held E belongs to no F minor chord with E♭… or D♭7.
  assert.deepEqual(idea(chart('C | Am | C', 'A4w | A4w | C5w'), 0, 'secondary'), []);
  assert.deepEqual(idea(chart('C | F | C', 'G4w | A4w | G4w'), 1, 'minorFour'), []);
  assert.deepEqual(idea(chart('C | G7 | C', 'G4w | D5w | C5w'), 1, 'tritone'), []);
});

test('every tune, every level: the melody fits, the time is kept and the ends stay put', () => {
  for (const t of tunes) for (const reharm of levels) for (const reharmTake of [0, 1, 4]) {
    const id = [t.raw.id, reharm, reharmTake].join(' '), { chords, changes } = planReharm(t, { reharm, reharmTake });
    chords.forEach((c, i) => {
      if (i) assert.ok(near(chords[i - 1].start + chords[i - 1].dur, c.start), id + ' gap at bar ' + c.bar);
      assert.ok(chordTones(c).every(x => Math.abs(x.a) <= 2), id);
    });
    assert.ok(near(chords[0].start, t.chords[0].start) && near(chords.at(-1).start + chords.at(-1).dur, t.chords.at(-1).start + t.chords.at(-1).dur), id);
    if (pcOf(t.chords[0]) === keyPc(t.key)) assert.equal(chordName(chords[0]), chordName(t.chords[0]), id + ' opens at home');
    assert.equal(pcOf(chords.at(-1)), pcOf(t.chords.at(-1)), id + ' ends where it did');
    for (const x of changes) {
      for (const p of x.parts) if (chordName(p) !== chordName(x.old)) assert.ok(fits(p, t.events, beatUnit(t)), id + ' bar ' + x.bar + ' ' + chordName(p));
      const why = whyChange(x, t.key);
      assert.ok(KIND[x.kind] && why.length > 20 && why.length < 170 && !/undefined|null|NaN|  /.test(why), id + ': ' + why);
    }
    const bars = new Set(t.chords.map(c => c.bar)).size;
    assert.ok(new Set(changes.map(x => x.bar)).size / bars <= LEVELS[reharm].share + 1e-9, id + ' changes too much');
  }
});

test('a chord that leads somewhere gets there', () => {
  let led = 0;
  for (const t of tunes) for (const reharm of levels) for (const x of planReharm(t, { reharm }).changes) {
    const made = x.parts.at(-1), move = x.next && (pcOf(x.next) - pcOf(made) + 12) % 12;
    const wanted = { secondary: [5], home: [5], chain: [5], tritone: [11], slide: [11], dimUp: [1], dimDown: [11], backdoor: [2], climb: [2] }[x.kind];
    if (wanted) { led++; assert.ok(wanted.includes(move), [t.raw.id, x.bar, x.kind, chordName(made), x.next && chordName(x.next)].join(' ')); }
  }
  assert.ok(led > 1500, String(led));
});

test('each level goes further, and the library uses every family of idea', () => {
  const share = {}, kinds = {};
  for (const reharm of levels) {
    let bars = 0, changed = 0; kinds[reharm] = {};
    for (const t of tunes) {
      const { changes } = planReharm(t, { reharm });
      bars += new Set(t.chords.map(c => c.bar)).size; changed += new Set(changes.map(x => x.bar)).size;
      changes.forEach(x => { kinds[reharm][KIND[x.kind]] = (kinds[reharm][KIND[x.kind]] || 0) + 1; });
    }
    share[reharm] = changed / bars;
  }
  assert.ok(share.gentle > .18 && share.colorful > share.gentle + .1 && share.bold > share.colorful + .1, JSON.stringify(share));
  assert.ok(!kinds.gentle['Secondary dominant'] && !kinds.gentle['Borrowed chord'] && !kinds.colorful['Tritone substitution']);
  for (const k of ['Secondary dominant', 'Borrowed chord', 'Passing chord', 'Relative chord', 'ii–V']) assert.ok(kinds.colorful[k] > 100, k + ' ' + kinds.colorful[k]);
  assert.ok(kinds.bold['Tritone substitution'] > 100);
  const total = Object.values(kinds.colorful).reduce((a, b) => a + b, 0);
  assert.ok(Math.max(...Object.values(kinds.colorful)) / total < .4, 'no one idea takes over');
});

test('off is the tune itself, a version is the same every time, and other versions differ', () => {
  const t = tunes.find(x => x.raw.id === 'ode-to-joy'), names = o => planReharm(t, o).chords.map(c => chordName(c) + c.start).join();
  assert.equal(planReharm(t, { reharm: 'off' }).chords, t.chords);
  assert.equal(planReharm(t, { reharm: 'silly' }).chords, t.chords);
  assert.equal(names({ reharm: 'bold' }), planReharm(parseTune(t.raw), { reharm: 'bold' }).chords.map(c => chordName(c) + c.start).join());
  assert.ok(new Set([...Array(TAKES).keys()].map(reharmTake => names({ reharm: 'bold', reharmTake }))).size >= 4);
});

test('the student’s own bars win, nothing else moves, and a chord aimed at one is taken back', () => {
  let undone = 0;
  for (const t of tunes.slice(0, 60)) {
    const free = planReharm(t, { reharm: 'bold' });
    for (const x of free.changes.slice(0, 6)) {
      const locked = { [x.bar]: t.chords.filter(c => c.bar === x.bar) }, now = planReharm(t, { reharm: 'bold' }, { locked });
      assert.ok(now.chords.every(c => c.bar !== x.bar) && now.changes.every(c => c.bar !== x.bar));
      const before = b => free.chords.filter(c => c.bar === b).map(chordName).join(' '), after = b => now.chords.filter(c => c.bar === b).map(chordName).join(' ');
      for (const b of new Set(t.chords.map(c => c.bar))) if (b > x.bar) assert.equal(after(b), before(b), t.raw.id);
      const full = [...now.chords, ...locked[x.bar]].sort((a, b) => a.start - b.start);
      for (const c of now.changes) if (['secondary', 'chain'].includes(c.kind)) {
        const made = c.parts.at(-1), next = full.find(y => y.start > made.start + 1e-6);
        assert.equal((pcOf(next) - pcOf(made) + 12) % 12, 5, t.raw.id + ' bar ' + c.bar);
      }
      if (now.changes.length < free.changes.filter(c => c.bar !== x.bar).length) undone++;
    }
  }
  assert.ok(undone > 5, 'the case came up ' + undone + ' times');
});

test('a written bass line is respected', () => {
  const t = tunes.find(x => x.raw.id === 'auld-lang-syne'), roots = t.chords.map(c => ({ start: c.start, dur: c.dur, pcs: [pcOf(c)] }));
  for (const reharm of levels) for (const x of planReharm(t, { reharm }, { bass: roots }).changes) for (const p of x.parts) if (chordName(p) !== chordName(x.old))
    for (const b of roots) if (Math.min(b.start + b.dur, p.start + p.dur) - Math.max(b.start, p.start) >= 1) assert.ok(chordTones(p).some(y => y.pc === b.pcs[0]), chordName(p));
});

test('it works with every other harmony setting, in every key, and stays playable', () => {
  const everything = Object.fromEntries(HARMONY_FLAGS.map(f => [f, true]));
  for (const t of tunes.filter((_, i) => i % 4 === 0)) for (const settings of [{ theorySevenths: true, theoryNinths: true, theoryColor: true }, everything]) {
    const out = harmonize(t, { ...settings, reharm: 'bold' });
    out.forEach((c, i) => { if (i) assert.ok(near(out[i - 1].start + out[i - 1].dur, c.start), t.raw.id); });
    voiceChords(out, 'smooth').forEach((n, i) => assert.ok(clearPianoSpacing(n, out[i]), t.raw.id));
  }
  const t = tunes.find(x => x.raw.id === 'ode-to-joy');
  for (const k of MAJOR_KEYS) for (const x of planReharm(t, { reharm: 'bold' }).changes) {
    const key = parseKey(k, false), moved = moveChange(x, t.key, key);
    assert.doesNotMatch(whyChange(moved, key), /undefined|null/, k);
    // What the page writes into a bar edit reads back as the same chords.
    for (const p of moved.parts) {
      const [back] = parseChordBar(chordName(p).replace(/♭/g, 'b').replace(/♯/g, '#').replace(/𝄫/g, 'bb'), { M: 4 }, 1);
      assert.deepEqual(chordTones(back).map(n => n.pc), chordTones(p).map(n => n.pc));
    }
  }
});

/* ================================================================ the page */
async function page(t, stored, tune = {}) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=chart', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document, errors = [];
  w.addEventListener('error', e => errors.push(e.message));
  t.after(() => w.close());
  w.localStorage.setItem('fakebook:v1', JSON.stringify({ tune: 'chart', ...stored }));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; w.HTMLAnchorElement.prototype.click = () => {};
  w.fetch = async () => ({ json: async () => ({ tunes: [{ id: 'chart', category: 'Test', title: 'Chart', composer: 'Test', year: '2026', style: 'Test', level: 'Test', key: 'C', mode: 'major', meter: [4, 4],
    tempo: 96, band: 'swing', feel: 'straight', pickup: 1, melody: 'G4q | C5e D5e E5e F5e G5h | A5q G5q E5h | C5w', chords: 'C | F | C', about: 'Test', source: 'Test', ...tune }] }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15));
  await settle();
  assert.deepEqual(errors, []);
  let queue = null; const real = w.FakeBookExport.fromQueue;
  w.FakeBookExport.fromQueue = (q, o) => { queue = q; return real(q, o); };
  return { w, d, errors, count: sel => d.querySelectorAll('[data-fb-sheet] ' + sel).length,
    async set(sel, value) { const c = d.querySelector(sel); if (c.type === 'checkbox') c.checked = value; else c.value = value; c.dispatchEvent(new w.Event('change', { bubbles: true })); await settle(); },
    async press(sel) { d.querySelector(sel).click(); await settle(); },
    chart() { return [...d.querySelectorAll('[data-fb-chord-select] option')].map(o => o.textContent); },
    queue() { d.querySelector('[data-fb-export-midi]').click(); assert.deepEqual(errors, []); return queue; } };
}

const song = { melody: 'G4w | A4w | A4w | G4w | C5w | A4w | G4w | C5w', chords: 'C | C | F | C | Am | F | G7 | C', pickup: 0 };
const bar = (p, n) => p.chart().filter(x => x.startsWith('Bar ' + n + ':')).map(x => x.split(': ')[1]).join(' ');
const harmony = async p => { p.d.querySelector('#fbTools').hidden = false; p.d.querySelector('#fbPane-harmony').hidden = false; await p.set('[data-fb-theory="theoryInterval"]', 'off'); };

test('page: a level changes the sheet and the sound, and says why', async t => {
  const p = await page(t, {}, song), plain = p.chart(), before = p.queue();
  await harmony(p);
  await p.set('[data-fb-theory="reharm"]', 'bold');
  const now = p.chart(), after = p.queue(), notes = q => q.filter(e => e.kind === 'mel').map(e => [e.b, e.m, e.dur]);
  assert.notDeepEqual(now, plain);
  assert.deepEqual(notes(after), notes(before), 'the melody is untouched');
  assert.notDeepEqual(after.filter(e => e.kind === 'pno' || e.kind === 'bass').map(e => [e.b, e.m]), before.filter(e => e.kind === 'pno' || e.kind === 'bass').map(e => [e.b, e.m]));
  const rows = [...p.d.querySelectorAll('.fb-reharm-list li')];
  assert.ok(rows.length && rows.every(r => r.querySelector('.fb-reharm-why').textContent.length > 25));
  assert.equal(p.d.querySelector('[data-fb-reharm-next]').hidden, false);
  await p.press('[data-fb-reharm-next]');
  assert.notDeepEqual(p.chart(), now, 'another version');
  await p.set('[data-fb-theory="reharm"]', 'off');
  assert.deepEqual(p.chart(), plain); assert.equal(p.d.querySelectorAll('.fb-reharm-list li').length, 0);
  assert.deepEqual(p.errors, []);
});

test('page: one bar can go back to the original, and Undo brings the new chords again', async t => {
  const p = await page(t, { reharm: 'bold' }, song);
  await harmony(p);
  const keep = p.d.querySelector('[data-reharm-keep]'), n = keep.dataset.bar, was = bar(p, n), original = song.chords.split(' | ')[n - 1];
  assert.notEqual(was, original);
  await p.press('[data-reharm-keep]');
  assert.equal(bar(p, n), original);
  await p.press('[data-fb-edit-undo]');
  assert.equal(bar(p, n), was);
});

test('page: a bar offers reharmonizations with reasons, and using one writes both chords with their beats', async t => {
  const p = await page(t, { instr: 'bb', key: 'C' }, song);
  await p.press('[data-fb-selected-shapes]');
  const ideas = [...p.d.querySelectorAll('.fb-alt-idea')];
  assert.ok(ideas.length >= 3, ideas.length + ' ideas for bar 1');
  const two = ideas.find(b => /\s/.test(b.dataset.altText));
  assert.ok(two.querySelector('small').textContent.length > 25);
  two.click(); await new Promise(r => setTimeout(r, 15));
  assert.equal(p.chart().filter(x => x.startsWith('Bar 1:')).length, two.dataset.altText.split(' ').length);
});

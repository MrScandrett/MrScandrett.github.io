// Instrument arrangements: ranges, transposition, fingerings and articulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseTune } from '../src/fake-book/melody.mjs';
import { INSTR, PLAYERS, shiftKey, shiftBetween } from '../src/fake-book/pitches.mjs';
import { INSTRUMENTS, LEVELS, fitPhrases, placeTune, movedCount, easiestKey } from '../src/fake-book/instruments.mjs';
import { CHARTS, planFingers, drawFingering } from '../src/fake-book/fingerings.mjs';
import { ARTICULATION, articulateLine, planBreaths } from '../src/fake-book/articulation.mjs';

const line = (midis, dur = 1) => midis.map((midi, i) => ({ midi, start: i * dur, dur }));
const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune).filter(t => t.events.some(e => e.p));
const sung = (t, semis = 0) => t.events.filter(e => e.p).map(e => ({ start: e.start, dur: e.dur, midi: e.p.midi + semis }));
const compound = t => t.meter[1] === 8 && t.meter[0] % 3 === 0;

test('fingerings are the ones in a method book', () => {
  const valves = f => f.valves.join('') || '0';
  const check = (chart, from, wanted, read) => wanted.split(' ').forEach((w, i) => assert.equal(read(CHARTS[chart].list(from + i)[0]), w, chart + ' ' + (from + i)));
  // F♯3 up to high C, a half step at a time.
  check('trumpet', 54, '123 13 23 12 1 2 0 123 13 23 12 1 2 0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0', valves);
  check('horn', 55, '0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0', valves);
  // E2 to B♭4.
  check('trombone', 40, '7 6 5 4 3 2 1 7 6 5 4 3 2 1 5 4 3 2 1 4 3 2 1 3 2 1 3 2 3 2 1', f => String(f.pos));
  check('recorder', 60, '01234567 0123456h7 0123456 012345h6 012345', f => f.keys.join(''));
  assert.deepEqual(['T', '1', '2', '3', 'ef'], CHARTS.flute.list(67)[0].keys);
  assert.deepEqual(CHARTS.flute.list(74)[0].keys, ['T', '2', '3', '4', '5', '6'], 'middle D: first finger up, no E♭ key');
  for (let m = 52; m <= 65; m++) assert.deepEqual(CHARTS.clarinet.list(m + 19)[0].keys, ['rg', ...CHARTS.clarinet.list(m)[0].keys], 'a clarinet overblows a 12th');
});

test('every note in an instrument’s range has a fingering that can be drawn', () => {
  for (const [id, p] of Object.entries(INSTRUMENTS)) {
    for (const level of ['start', 'easy']) assert.ok(p[level][0] >= p.full[0] && p[level][1] <= p.full[1], id + ' ' + level);
    assert.ok(p.start[0] >= p.easy[0] && p.start[1] <= p.easy[1] && p.start[1] - p.start[0] >= 12, id);
    if (!CHARTS[p.chart]) continue;
    for (let m = p.full[0]; m <= p.full[1]; m++) for (const f of CHARTS[p.chart].list(m)) {
      assert.ok(f.name, `${id} ${m}`);
      assert.doesNotMatch(drawFingering(p.chart, f, 'X'), /undefined|NaN/, `${id} ${m}`);
    }
    assert.match(drawFingering(p.chart, null, 'X'), /above or below/);
    assert.ok(PLAYERS[id], id + ' can be chosen under I play');
  }
});

test('slide and hand positions are planned across the tune', () => {
  const travel = fs => fs.slice(1).reduce((s, f, i) => s + Math.abs(f.pos - fs[i].pos), 0);
  const run = line([60, 62, 60, 62, 63, 62, 60], .5), planned = planFingers('trombone', run);
  assert.ok(travel(planned) < travel(run.map(n => CHARTS.trombone.list(n.midi)[0])), 'less slide than the usual positions');
  const scale = planFingers('cello', line([36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 54, 55, 57, 59, 61, 62]));
  assert.ok(scale.every(f => f.base === null || f.base === 2), 'a D major scale stays in first position');
  assert.deepEqual(planFingers('bass', line([40, 41, 42, 43, 45], .5)).map(f => f.label + f.finger), ['E0', 'E1', 'E2', 'E3', 'A0']);
});

test('a tune that fits is left alone; one that doesn’t moves by phrases', () => {
  assert.deepEqual(fitPhrases(line([60, 62, 64]), [60, 72]), [0, 0, 0]);
  const two = [...line([60, 62, 64, 65]), ...line([79, 77, 76, 74]).map(n => ({ ...n, start: n.start + 5 }))];
  assert.deepEqual(fitPhrases(two, [60, 74]), [0, 0, 0, 0, -1, -1, -1, -1], 'the change comes in the rest');
  assert.equal(movedCount([0, 0, -1]), 1);
});

test('every tune fits every instrument at every level', () => {
  for (const [id, p] of Object.entries(INSTRUMENTS)) for (const level of Object.keys(LEVELS)) {
    let seams = 0, notes = 0;
    for (const t of tunes) {
      const ins = INSTR[PLAYERS[id].instr], semis = shiftBetween(t.key, shiftKey(t.key, ins.letters, ins.semis)).semis, from = sung(t, semis);
      const { notes: out, moved } = placeTune(from, p.center || ins.center, p[level]);
      out.forEach((n, i) => {
        assert.ok(n.midi >= p[level][0] && n.midi <= p[level][1], `${id} ${level} ${t.raw.title}`);
        assert.ok((n.midi - from[i].midi) % 12 === 0, 'only whole octaves');
        if (i && n.midi - from[i].midi !== out[i - 1].midi - from[i - 1].midi) seams++;
      });
      notes += out.length; assert.ok(moved <= .5 + 1e-9 || level !== 'full', t.raw.title);
      if (level === 'full' && CHARTS[p.chart]) assert.ok(planFingers(p.chart, out).every(Boolean), `${id} ${t.raw.title}`);
    }
    assert.ok(seams / notes < (level === 'full' ? .012 : level === 'easy' ? .02 : .12), `${id} ${level}: ${seams} changes of octave`);
  }
});

test('the easiest key is offered only when it is really easier', () => {
  const at = (key, sharps, notes) => ({ key, sharps, notes });
  const high = line([79, 81, 83, 84]), mid = line([65, 67, 69, 70]);
  assert.equal(easiestKey('trumpet', [at('C', 2, high), at('B♭', 0, mid)], 'C', 'full').key, 'B♭');
  assert.equal(easiestKey('trumpet', [at('C', 2, high), at('B♭', 0, mid)], 'B♭', 'full'), null);
});

test('articulation: slurs are whole, never on a repeated note, and lengths make sense', () => {
  for (const style of Object.keys(ARTICULATION)) for (const family of ['wind', 'bow']) for (const t of tunes) {
    const notes = sung(t), breaths = new Set(planBreaths(notes, { bar: t.M })), marks = articulateLine(notes, { style, family, bar: t.M, beat: compound(t) ? 1.5 : 1, breaths });
    let open = false;
    marks.forEach((m, i) => {
      const where = `${style} ${t.raw.title} ${i}`;
      if (m.slur === 'start') { assert.ok(!open, where); open = true; } else if (m.slur) assert.ok(open, where);
      if (m.slur === 'in' || m.slur === 'end') { assert.notEqual(notes[i].midi, notes[i - 1].midi, where); assert.ok(!breaths.has(i - 1), 'no slur across a breath'); }
      else assert.ok(!open || m.slur === 'start', where);
      if (m.slur === 'end') open = false;
      assert.ok(m.length > .4 && m.length <= 1.02, where);
      if (family === 'bow' && style !== 'off') assert.equal(!!m.bow, m.slur !== 'in' && m.slur !== 'end', 'one bow for each slur');
      if (style === 'off') assert.deepEqual(m, { length: 1 });
    });
    assert.ok(!open);
  }
});

test('breaths come where there is air to take one', () => {
  const notes = [...line([60, 62, 64, 65]), ...line([67, 65, 64, 62]).map(n => ({ ...n, start: n.start + 5 }))];
  assert.deepEqual(planBreaths(notes, { seconds: 4, spb: .6 }), [3]);
  let long = 0, all = 0;
  for (const t of tunes) {
    const n = sung(t), spb = 60 / (t.raw.tempo || 100); let from = 0;
    for (const i of [...planBreaths(n, { seconds: 7, spb, bar: t.M }), n.length - 1]) { all++; if ((n[i].start + n[i].dur - n[from].start) * spb > 9) long++; from = i + 1; }
  }
  assert.ok(long / all < .01, long + ' of ' + all);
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
    row() { return [...d.querySelectorAll('[data-fb-sheet] .fb-sx')].map(x => x.getAttribute('aria-label')); },
    tune() { d.querySelector('[data-fb-export-midi]').click(); assert.deepEqual(errors, []); return queue.filter(e => e.kind === 'mel'); } };
}

test('page: each instrument gets its own fingerings for the note as written', async t => {
  const p = await page(t, {});
  for (const [id, first] of [['trumpet', /^A, Valves 1 and 2/], ['trombone', /position/], ['clarinet', /^A, .*throat A key/i], ['flute', /^G, Thumb/], ['recorder', /^G, Cover the thumb hole/], ['horn', /^D, Valve 1/], ['cello', /string/]]) {
    await p.set('[data-fb-player]', id);
    if (!p.d.querySelector('[data-study="saxFingers"]').checked) await p.set('[data-study="saxFingers"]', true);
    const row = p.row();
    assert.equal(row.length, 10, id + ' has one for each note');
    assert.match(row[0], first, id); assert.match(p.d.querySelector('[data-fb-sax-key]').textContent, new RegExp(CHARTS[id].title));
  }
  await p.set('[data-fb-player]', 'alto');
  if (!p.d.querySelector('[data-study="saxFingers"]').checked) await p.set('[data-study="saxFingers"]', true);
  assert.match(p.row()[0], /fingering/); assert.match(p.d.querySelector('[data-fb-sax-key]').textContent, /saxophone/);
  assert.deepEqual(p.errors, []);
});

test('page: notes I know keeps the tune in reach, and says so', async t => {
  const p = await page(t, { player: 'trumpet', instr: 'bb' }, { melody: 'C4q | E4h G4h | C5h E5h | G5h C6h' }), before = p.tune().map(e => e.m);
  await p.set('[data-study="noteRange"]', 'start');
  const after = p.tune().map(e => e.m);
  assert.ok(after.every(m => m + 2 >= 60 && m + 2 <= 74), after.join());
  after.forEach((m, i) => assert.ok((m - before[i]) % 12 === 0));
  assert.match(p.d.querySelector('[data-study-hint]').textContent, /moved an octave/);
  await p.set('[data-study="fitNotes"]', false);
  assert.ok(p.tune().some(e => e.m + 2 > 74 || e.m + 2 < 60), 'and it can be switched off');
});

test('page: the easiest key button moves the tune, then goes away', async t => {
  const p = await page(t, { player: 'trumpet', instr: 'bb', key: 'B' }), easy = p.d.querySelector('[data-fb-easy-key]');
  assert.equal(easy.hidden, false); assert.match(easy.textContent, /you read/);
  await p.press('[data-fb-easy-key]');
  assert.notEqual(p.d.querySelector('[data-fb-key]').value, 'B'); assert.equal(p.d.querySelector('[data-fb-easy-key]').hidden, true);
});

test('page: articulation is drawn and heard, without moving a note', async t => {
  const p = await page(t, { player: 'flute' }), plain = p.tune();
  assert.equal(p.count('.fb-slur'), 0); assert.ok(plain.every(e => e.len === undefined));
  await p.set('[data-study="articulation"]', 'classical');
  const heard = p.tune();
  assert.ok(p.count('.fb-slur') > 0 && p.count('.fb-stac') > 0);
  assert.deepEqual(heard.map(e => [e.b, e.m, e.dur]), plain.map(e => [e.b, e.m, e.dur]));
  assert.ok(heard.some(e => e.len === .5) && heard.some(e => e.len > 1));
  assert.doesNotMatch(p.d.querySelector('[data-fb-sheet] svg').outerHTML, /NaN|undefined/);
  await p.set('[data-fb-player]', 'violin'); await p.set('[data-study="articulation"]', 'smooth');
  assert.ok([...p.d.querySelectorAll('[data-fb-sheet] .fb-stroke title')].some(x => /bow/.test(x.textContent)));
  await p.set('[data-fb-player]', 'piano');
  assert.equal(p.count('.fb-slur'), 0, 'a pianist’s sheet stays plain');
});

// The band as one group: room for the tune, empty chairs, piano and guitar together, growing (ensemble-space / -lineup / -panel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseTune } from '../src/fake-book/melody.mjs';
import { parseChordBar, toneInfo } from '../src/fake-book/chords.mjs';
import { mod, parseKey } from '../src/fake-book/pitches.mjs';
import { voiceChords } from '../src/fake-book/voicing.mjs';
import { STYLES } from '../src/fake-book/band.mjs';
import { makeRoom, lowerBass, rootOf } from '../src/fake-book/ensemble-space.mjs';
import { playBand, sitting, strengthAt, guitarShapes, PLAYERS_IN_BAND } from '../src/fake-book/ensemble-lineup.mjs';
import { whoPlaysWhere, bandNotes } from '../src/fake-book/ensemble-panel.mjs';

const E = 1e-6, near = (a, b) => Math.abs(a - b) < E;
const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune).filter(t => t.chords.length && !t.chordsOnly);
const chart = (text, dur = 4) => text.split(' ').map((x, i) => ({ ...parseChordBar(x, { M: 4 }, 1)[0], start: i * dur, dur, bar: i + 1 }));
const line = (midi, start, dur, who = 'tune') => ({ midi, start, end: start + dur, who });
const hit = (ms, ci = 0, t = 0, dur = 1) => ({ kind: 'pno', t, dur, vel: .5, ci, ms });
const one = (name, ms, lines, more = {}) => makeRoom([hit(ms)], { chords: chart(name), lines, ...more })[0];

test('a chord makes room the way a pianist would', () => {
  assert.deepEqual(one('C', [55, 60, 64], [line(72, 0, 1)]).ms, [55, 60, 64], 'nothing in the way: exactly the diagram');
  assert.ok(one('C', [60, 64, 67], [line(64, 0, 1)]).ms.every(m => m <= 64), 'nothing above a tune on E4');
  const d7 = one('G7', [55, 59, 62, 65], [line(64, 0, 1)]);                  // the tune's E is a half step from F, the 7th
  assert.ok(!d7.ms.some(m => Math.abs(m - 64) === 1) && d7.ms.some(m => m % 12 === 5) === !d7.room.left.some(x => x.midi % 12 === 5));
  assert.ok(one('Cmaj7', [48, 52, 55, 59], [], { bass: [line(50, 0, 1, 'bass')] }).ms.every(m => m > 50), 'never under the bass');
  assert.ok(one('Am7', [57, 60, 64, 67], [line(60, 0, 1), line(64, 0, 1, 'voices')]).ms.length < 4, 'singers get room too');
  assert.ok(one('C', [48, 52, 55], [line(45, 0, 1)]).ms.every(m => m > 45), 'over a low tune the chords stay above');
});

test('the same chord doesn’t hop from octave to octave, and other events are left alone', () => {
  const events = [0, 1, 2, 3].map(t => hit([60, 64, 67], 0, t, .8)).concat({ kind: 'drum', name: 'kick', t: 0, vel: .5 });
  const lines = [line(76, 0, 1), line(65, 1, 1), line(76, 2, 1), line(65, 3, 1)], out = makeRoom(events, { chords: chart('C'), lines });
  assert.equal(new Set(out.filter(e => e.ms).map(e => e.room?.octave || 0)).size, 1);
  assert.equal(out.at(-1), events.at(-1));
  assert.deepEqual(events[1].ms, [60, 64, 67], 'the diagram’s own notes are never changed');
});

test('a tune down in the bass sends the bass player lower, by whole bars', () => {
  const bass = [0, 1, 2, 3].map(t => ({ kind: 'bass', t, dur: .9, m: 43 + t, vel: .7 })), low = lowerBass(bass, [line(45, 0, 4)], 4);
  assert.deepEqual(low.map(e => e.m), [31, 32, 33, 34]);
  assert.equal(lowerBass(bass, [line(72, 0, 4)], 4), bass);
  assert.deepEqual(lowerBass(bass.map(e => ({ ...e, m: 38 })), [line(40, 0, 4)], 4).map(e => e.m), [38, 38, 38, 38], 'not below its lowest string');
});

const setup = (t, mode = 'smooth', center = 72) => {
  const w = t.events.reduce((s, e) => s + (e.p ? e.dur : 0), 0), mean = t.events.reduce((s, e) => s + (e.p ? e.p.midi * e.dur : 0), 0) / (w || 1), k = 12 * Math.round((center - mean) / 12);
  const melody = t.events.map(e => ({ ...e, p: e.p ? { ...e.p, midi: e.p.midi + k } : null }));
  return { style: t.raw.band, meter: t.M, from: 1, to: t.bars, bars: t.bars, loop: true, pass: 0, sections: t.sectionsByBar, melody, pickup: t.pickup, key: t.key, humanize: 55,
    chords: t.chords, voicings: voiceChords(t.chords, mode, [], { melody, key: t.key }), lines: melody.filter(e => e.p).map(e => line(e.p.midi, e.start, e.dur)) };
};
const third = (o, e) => m => toneInfo(o.chords[e.ci].q, m - rootOf(o.chords[e.ci]))?.role === 'third';
function crowding(o, events) {
  const n = { hits: 0, over: 0, half: 0 };
  for (const e of events) if (e.kind === 'pno' && !e.cover) {
    const now = o.lines.filter(x => x.start <= e.t + E && x.end > e.t + E); n.hits++;
    if (now.some(x => e.ms.some(m => m > x.midi))) n.over++;
    if (now.some(x => e.ms.some(m => Math.abs(m - x.midi) === 1))) n.half++;
  }
  return n;
}

test('every tune: only notes from the diagram, chords keep their 3rd, nothing is under the bass', () => {
  for (const mode of ['smooth', 'root', 'open', 'quartal']) {
    const total = { room: { hits: 0, over: 0, half: 0 }, plain: { hits: 0, over: 0, half: 0 } };
    for (const t of tunes) {
      const o = setup(t, mode), events = playBand(o), bass = events.filter(e => e.kind === 'bass');
      for (const e of events) {
        assert.ok(e.t >= -E && e.t < t.bars * t.M && (!('dur' in e) || e.dur > 0) && e.vel > 0 && e.vel <= 1, t.raw.id);
        if (e.kind !== 'pno') continue;
        const drawn = o.voicings[e.ci], move = e.room?.octave || 0;
        assert.ok(e.ms.length >= Math.min(2, drawn.length) && e.ms.every(m => drawn.includes(m - move)), t.raw.id + ' plays the diagram’s shape');
        const has = third(o, e);
        assert.ok(!drawn.some(has) || e.ms.some(has) || o.lines.some(x => x.start <= e.t + E && x.end > e.t && has(x.midi)), t.raw.id + ' keeps major or minor at ' + e.t);
      }
      const a = crowding(o, events), b = crowding(o, playBand({ ...o, adaptive: false }));
      for (const k of ['hits', 'over', 'half']) { total.room[k] += a[k]; total.plain[k] += b[k]; }
      for (const e of events) if (e.kind === 'pno') assert.ok(!bass.some(x => x.t <= e.t + E && x.t + x.dur > e.t + E && Math.min(...e.ms) <= x.m), t.raw.id + ' ' + mode + ' under the bass at ' + e.t);
    }
    const rate = (x, k) => x[k] / x.hits;
    // Measured when this was written: half-step rubs 5–7% → about 2%; chords over the tune fall by a quarter to a half.
    assert.ok(rate(total.room, 'half') < .032, mode + ' half steps ' + rate(total.room, 'half').toFixed(3));
    assert.ok(rate(total.room, 'over') < rate(total.plain, 'over') * .8, mode + ' over the tune');
  }
});

test('an empty chair: the others cover, unless the student has that part', () => {
  const o = { ...setup(tunes.find(t => t.raw.id === 'saints')), live: true };
  const kinds = events => [...new Set(events.map(e => e.kind))].sort();
  const noBass = playBand({ ...o, sitOut: ['bass'] }), left = noBass.filter(e => e.cover === 'bass');
  assert.deepEqual(kinds(noBass), ['drum', 'pno']);
  assert.ok(left.length >= o.bars && left.every(e => e.ms.length === 1 && e.ms[0] >= 36 && e.ms[0] <= 48));
  assert.ok(o.chords.every(c => left.some(e => near(e.t, c.start) && mod(e.ms[0], 12) === mod(rootOf(c), 12))), 'a root under every chord');
  assert.ok(playBand({ ...o, sitOut: ['bass'], comp: 'guitar' }).filter(e => e.cover).every(e => e.ms[0] >= 40 && e.guitar), 'inside a guitar’s range');
  assert.ok(!playBand({ ...o, sitOut: ['bass'], mine: 'bass' }).some(e => e.cover), 'the student is the bass player');
  assert.ok(!playBand({ ...o, sitOut: ['bass'], adaptive: false }).some(e => e.cover || e.kind === 'bass'));
  const noChords = playBand({ ...o, sitOut: ['chords'] }), tenths = noChords.filter(e => e.cover === 'chords');
  assert.deepEqual(kinds(noChords), ['bass', 'drum']);
  assert.ok(tenths.length && tenths.every(e => { const c = o.chords.findLast(x => x.start <= e.t + E); return toneInfo(c.q, e.m - rootOf(c)).role === 'third' && e.m >= 50 && e.m <= 64; }));
  assert.deepEqual(kinds(playBand({ ...o, sitOut: ['drums'] })), ['bass', 'pno']);
  assert.deepEqual(playBand({ ...o, sitOut: PLAYERS_IN_BAND }), []);
  assert.deepEqual([...sitting(['bass', 'tuba', 3])], ['bass']); assert.equal(sitting(null).size, 0);
});

test('every style and line-up plays in time, with one busy chord player when there are two', () => {
  for (const [style, s] of Object.entries(STYLES)) for (const meter of s.meters) for (const comp of ['piano', 'guitar', 'both']) for (const sitOut of [[], ['bass'], ['chords'], ['drums'], ['bass', 'drums']]) for (const shape of ['steady', 'build']) for (const loop of [true, false]) {
    const chords = chart('Dm7 G7 C Am7 Dm7 G7 C C', meter), o = { style, meter, from: 1, to: 8, bars: 8, loop, pass: 0, melody: [], lines: [], chords, key: parseKey('C', false), voicings: voiceChords(chords, 'smooth'), comp, sitOut, shape, humanize: 55 };
    const events = playBand(o), id = [style, meter, comp, sitOut, shape, loop].join(' ');
    assert.ok(events.every(e => e.t >= -E && e.t < 8 * meter && (!('dur' in e) || (e.dur > 0 && e.t + e.dur <= 8 * meter + .01))), id);
    if (!sitOut.includes('chords')) for (const c of chords) assert.ok(events.some(e => e.kind === 'pno' && !e.cover && e.ci === chords.indexOf(c)), id + ' plays chord ' + c.bar);
    if (comp !== 'both' || sitOut.includes('chords')) continue;
    const by = p => events.filter(e => e.kind === 'pno' && !e.cover && (e.player === 'guitar') === p).length;
    assert.ok(by(true) && by(false), id + ' has both');
    if (['rock', 'bossa', 'waltz', 'twobeat', 'jig'].includes(style)) assert.ok(by(false) <= by(true), id);
  }
  const shapes = guitarShapes(chart('C F Bb E A7 Dm7'), parseKey('F', false));
  assert.ok(shapes.every(ms => ms.length === 3 && ms[0] >= 48 && ms.at(-1) <= 72));
});

test('Build up starts small, then grows', () => {
  const o = { ...setup(tunes.find(t => t.raw.band === 'swing' && t.bars >= 16)), shape: 'build' }, loud = es => es.reduce((s, e) => s + e.vel, 0) / es.length;
  const passes = [0, 1, 2].map(pass => playBand({ ...o, pass }));
  assert.ok(passes[0].length < passes[1].length && passes[1].length <= passes[2].length);
  assert.ok(loud(passes[0]) < loud(passes[1]) && loud(passes[1]) < loud(passes[2]));
  assert.ok(passes[0].filter(e => e.kind === 'bass').length < passes[1].filter(e => e.kind === 'bass').length, 'a bass in two');
  const levels = Array.from({ length: 32 }, (_, i) => strengthAt(i + 1, { shape: 'build', loop: false, bars: 32, pass: 0 }));
  assert.deepEqual([levels[0], levels[31]], [0, 2]); assert.ok(levels.every((x, i) => !i || x === levels[i - 1] || i % 4 === 0), 'it changes on a new phrase');
  assert.deepEqual(playBand({ ...o, live: false, pass: 0 }), playBand({ ...o, live: false, shape: 'steady' }), 'the MIDI file keeps the plain pattern');
});

test('the notes say only what the band really does', () => {
  for (const id of ['saints', 'greensleeves']) {
    const o = setup(tunes.find(t => t.raw.id === id), 'root', 66), events = playBand(o), opts = { adaptiveBand: true, compTone: 'piano', sitOut: [], bandShape: 'steady' };
    const notes = bandNotes({ events, lines: o.lines, named: o.chords, opts, meter: o.meter });
    assert.ok(notes.length && notes.every(n => n.text.length > 8 && /[.]$/.test(n.text)));
    for (const n of notes) if (n.chord) assert.ok(events.some(e => e.room && 1 + Math.floor((e.t + E) / o.meter) === n.bar), id + ' bar ' + n.bar);
  }
  const rows = whoPlaysWhere({ events: [hit([60, 64]), { kind: 'bass', t: 0, m: 40 }], lines: [line(72, 0, 1)], written: null });
  assert.deepEqual(rows.map(r => [r.id, r.lo, r.hi]), [['tune', 72, 72], ['piano', 60, 64], ['bass', 40, 40]]);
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
    tempo: 96, band: 'swing', feel: 'straight', pickup: 0, melody: 'E4w | F4w | D4w | C4w', chords: 'C | F | G7 | C', about: 'Test', source: 'Test', ...tune }] }) });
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
  d.querySelector('#fbTools').hidden = false; d.querySelector('#fbPane-band').hidden = false;
  d.getElementById('fakebook').dispatchEvent(new w.CustomEvent('fakebook:tab', { detail: 'band' }));
  return { w, d, errors, saved: () => JSON.parse(w.localStorage.getItem('fakebook:v1')), notes: () => d.querySelector('[data-fb-ensemble-notes]').textContent,
    async set(sel, value) { const c = d.querySelector(sel); if (c.type === 'checkbox') c.checked = value; else c.value = value; c.dispatchEvent(new w.Event('change', { bubbles: true })); await settle(); },
    queue() { d.querySelector('[data-fb-export-midi]').click(); assert.deepEqual(errors, []); return queue; } };
}
const kinds = q => [...new Set(q.map(e => e.kind))].filter(k => ['mel', 'pno', 'bass', 'drum'].includes(k)).sort().join();

test('page: players sit out and come back, the panel follows, and Undo works', async t => {
  const p = await page(t, {}), rows = () => [...p.d.querySelectorAll('.fb-ens-map li')].map(li => li.dataset.part).join();
  assert.equal(kinds(p.queue()), 'bass,drum,mel,pno');
  await p.set('[data-fb-player-in="bass"]', false);
  assert.deepEqual(p.saved().sitOut, ['bass']);
  assert.equal(rows(), 'tune,piano,drums'); assert.match(p.notes(), /left hand plays the low notes/);
  assert.equal(kinds(p.queue()), 'drum,mel,pno', 'the MIDI file has the same players');
  p.d.querySelector('[data-fb-undo]').click(); await new Promise(r => setTimeout(r, 15));
  assert.equal(p.d.querySelector('[data-fb-player-in="bass"]').checked, true); assert.equal(rows(), 'tune,piano,bass,drums');
  await p.set('[data-fb-comp-tone]', 'both');
  assert.equal(rows(), 'tune,piano,guitar,bass,drums');
  await p.set('[data-fb-adaptive]', false);
  assert.match(p.notes(), /nobody makes room/);
  await p.set('[data-fb-mode]', 'click');
  assert.match(p.notes(), /band is resting/); assert.equal(p.d.querySelector('[data-fb-ensemble-map]').hidden, true);
});

test('page: solo piano keeps its written part, and a damaged setting can’t stop the page', async t => {
  const p = await page(t, { player: 'piano', posInst: 'piano', voicing: 'stride', sitOut: ['tuba', null], bandShape: 'gone', compTone: 'kazoo' });
  assert.equal(p.saved().bandShape, 'steady'); assert.match(p.notes(), /two hands \(Stride\)/);
  assert.equal(kinds(p.queue()), 'drum,mel,pno', 'the left hand is the bass');
  await p.set('[data-fb-player-in="chords"]', false);
  assert.equal(kinds(p.queue()), 'bass,drum,mel', 'without the piano, the bass player is back');
  assert.match(p.notes(), /chords are yours/);
});

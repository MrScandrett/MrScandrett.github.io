// Voice leading: the planner weighs the whole tune, and these are the results it has to keep.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { Q, parseChordBar } from '../src/fake-book/chords.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';
import { harmonize } from '../src/fake-book/reharm.mjs';
import { mod } from '../src/fake-book/pitches.mjs';
import { voiceChords, voiceCandidates, voiceMoves, averageMove, againstMelody, tendencies, transition, clearLowIntervals, COST, LED } from '../src/fake-book/voicing.mjs';

const tunes = JSON.parse(readFileSync('data/fake-book.json', 'utf8')).tunes.map(parseTune).filter(t => t.chords.length > 1);
const chart = text => text.split('|').flatMap((bar, i) => parseChordBar(bar.trim(), { M: 4 }, i + 1)).map((c, i) => ({ ...c, start: i * 4, dur: 4 }));
const NAT = [0, 2, 4, 5, 7, 9, 11], rootOf = c => mod(NAT[c.root.l] + c.root.a, 12);

test('the planner finds the cheapest route there is, chorus after chorus', () => {
  const chords = chart('Dm7 | G7b9 | Cmaj7 | A7'), melody = [{ p: { midi: 65 }, start: 0, dur: 6 }, { p: { midi: 64 }, start: 8, dur: 8 }];
  const over = c => melody.filter(e => e.start < c.start + c.dur && e.start + e.dur > c.start);
  for (const mode of LED) {
    const layers = chords.map((c, i) => voiceCandidates(c, mode, { next: chords[(i + 1) % chords.length], over: over(c) }));
    const price = route => route.reduce((sum, v, i) => {
      const p = (i || route.length) - 1;
      return sum + v.register + againstMelody(chords[i], v.notes, over(chords[i])) + transition(mode, tendencies(chords[p], chords[i]), route[p].notes, v.notes) * (i ? 1 : COST.seam);
    }, 0);
    let best = Infinity;
    (function every(route) {
      if (route.length === chords.length) { best = Math.min(best, price(route)); return; }
      for (const v of layers[route.length]) every([...route, v]);
    })([]);
    const chosen = voiceChords(chords, mode, [], { melody }).map((n, i) => layers[i].find(v => v.notes.join() === n.join()));
    assert.ok(Math.abs(price(chosen) - best) < 1e-9, mode);
  }
});

test('7ths, leading tones, suspensions and flat ninths go where they want to go', () => {
  const names = (a, b) => tendencies(chart(a)[0], chart(b)[0]).map(t => [t.pc, ...t.to]);
  assert.deepEqual(names('G7', 'C'), [[5, -1], [11, 1]], 'F falls to E, B rises to C');
  assert.deepEqual(names('G7b9', 'Cm'), [[5, -2], [11, 1], [8, -1]]);
  assert.deepEqual(names('Dm7', 'G7'), [[0, -1]], 'C falls to B');
  assert.deepEqual(names('Csus4', 'C'), [[5, -1]]);
  assert.deepEqual(names('G7', 'Cmaj7'), [[5, -1]], 'B is in Cmaj7, so it stays');
  for (const key of ['C', 'F', 'Bb', 'Eb', 'Ab', 'E', 'A', 'D', 'G']) {
    const v = voiceChords(chart({ C: 'Dm7 | G7 | C', F: 'Gm7 | C7 | F', Bb: 'Cm7 | F7 | Bb', Eb: 'Fm7 | Bb7 | Eb', Ab: 'Bbm7 | Eb7 | Ab', E: 'F#m7 | B7 | E', A: 'Bm7 | E7 | A', D: 'Em7 | A7 | D', G: 'Am7 | D7 | G' }[key]), 'smooth');
    const tonic = mod({ C: 0, F: 5, Bb: 10, Eb: 3, Ab: 8, E: 4, A: 9, D: 2, G: 7 }[key], 12), seventh = v[1].find(m => mod(m, 12) === mod(tonic + 5, 12)), lead = v[1].find(m => mod(m, 12) === mod(tonic + 11, 12));
    assert.ok(v[2].includes(seventh - 1), key + ': the 7th falls to the 3rd'); assert.ok(v[2].includes(lead + 1), key + ': the leading tone rises home');
  }
});

test('no chord asks one hand for more than five notes, and what is left out is never the 3rd, the 7th or an altered tone', () => {
  for (const name of ['C13', 'C13#11', 'Cmaj13#11', 'Cm11', 'Cm13', 'C13b9', 'C13#9', 'C9#11']) for (const mode of ['smooth', 'common', 'open']) {
    const [c] = chart(name), [notes] = voiceChords([c], mode), heard = new Set(notes.map(m => mod(m, 12)));
    assert.ok(notes.length <= 5, name + ' ' + mode);
    Q[c.q].iv.forEach((iv, i) => { if (![0, 7, 14].includes(iv)) assert.ok(heard.has(mod(iv, 12)), `${name} ${mode} keeps degree ${Q[c.q].lo[i] + 1}`); });
  }
});

test('chords make room for the tune when they can', () => {
  const chords = chart('C | F | G7 | C'), low = [{ p: { midi: 67 }, start: 0, dur: 16 }], top = v => Math.max(...v.map(n => n.at(-1)));
  assert.ok(top(voiceChords(chords, 'smooth', [], { melody: low })) <= 67);
  assert.deepEqual(voiceChords(chords, 'smooth', [], { melody: [] }), voiceChords(chords, 'smooth'));
});

test('a shape the student picked stays, and its neighbours lead into it', () => {
  const chords = chart('C | F | G7 | C'), pick = [67, 72, 76], fixed = [null, null, null, pick];
  for (const mode of LED) {
    const free = voiceChords(chords, mode), led = voiceChords(chords, mode, [], { fixed });
    assert.deepEqual(led[3], pick);
    // These two styles weigh the notes they add as well as the distance, so only the others must be the shortest way round.
    if (!['rootless', 'quartal'].includes(mode)) assert.ok(averageMove(led) <= averageMove([...free.slice(0, 3), pick]) + 1e-9, mode);
  }
  assert.deepEqual(voiceChords(chords, 'root', [], { fixed })[3], pick);
});

test('voice moves pair every note once', () => {
  assert.deepEqual(voiceMoves([59, 62, 65, 67], [60, 64, 67]), [{ from: 59, to: 60 }, { from: 62, to: null }, { from: 65, to: 64 }, { from: 67, to: 67 }]);
  assert.deepEqual(voiceMoves([60, 64], [60, 64, 67]).at(-1), { from: null, to: 67 });
  assert.equal(averageMove([[60, 64, 67], [60, 65, 69]]), 1);
});

test('across the library: small steps, held notes, settled 7ths, clear of the bass, and out of the tune’s way', () => {
  const jazz = { theorySevenths: true, theoryNinths: true, theoryApproach: true, theoryColor: true, theoryFlatNine: true, theoryTritone: true, theoryPassing: true };
  for (const [label, chordsOf, limits] of [['as written', t => t.chords, { move: .95, settled: .985, above: .16 }], ['jazz', t => harmonize(t, jazz), { move: 1, settled: .965, above: .24 }]]) {
    let wants = 0, settled = 0, over = 0, sung = 0, moved = 0;
    for (const t of tunes) {
      const chords = chordsOf(t), melody = t.events.filter(e => e.p), v = voiceChords(chords, 'smooth', [], { melody });
      moved += averageMove(v);
      v.forEach((notes, i) => {
        assert.ok(notes.length <= 5 && notes.at(-1) - notes[0] <= 12, `${t.raw?.id} fits one hand`);
        assert.ok(clearLowIntervals([55, ...notes].sort((a, b) => a - b)), 'clear of a G3 bass');
        for (const e of melody) {
          const d = Math.min(e.start + e.dur, chords[i].start + chords[i].dur) - Math.max(e.start, chords[i].start);
          if (d > 1e-6) { sung += d; if (notes.at(-1) > e.p.midi) over += d; }
        }
        if (i) for (const w of tendencies(chords[i - 1], chords[i])) {
          const from = v[i - 1].filter(m => mod(m, 12) === w.pc);
          if (from.length) { wants++; if (from.some(m => w.to.some(o => notes.includes(m + o)))) settled++; }
        }
      });
    }
    assert.ok(moved / tunes.length < limits.move, `${label}: ${(moved / tunes.length).toFixed(2)} half steps a voice`);
    assert.ok(settled / wants > limits.settled, `${label}: ${(100 * settled / wants).toFixed(1)}% settle`);
    assert.ok(over / sung < limits.above, `${label}: above the tune ${(100 * over / sung).toFixed(1)}% of the time`);
  }
});

/* ================================================================ on the page */
async function explorer(t, chords, stored = {}) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=chart', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document, bars = chords.split('|');
  t.after(() => w.close());
  for (const [k, v] of Object.entries(stored)) w.localStorage.setItem(k, JSON.stringify(v));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.fetch = async () => ({ json: async () => ({ tunes: [{ id: 'chart', category: 'Test', title: 'Chart', composer: 'Test', year: '2026', style: 'Test', level: 'Test', key: 'C', mode: 'major', meter: [4, 4],
    tempo: 96, band: 'swing', feel: 'straight', pickup: 0, melody: bars.map(() => 'C6w').join(' | '), chords, about: 'Test', source: 'Test' }] }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15));
  await settle();
  return { w, d, text: s => d.querySelector(s).textContent, async press(s) { d.querySelector(s).click(); await settle(); },
    moves: () => [...d.querySelectorAll('[data-fb-moves] li')].map(li => li.textContent) };
}

test('page: the explorer shows where each note goes next, on piano and guitar', async t => {
  const p = await explorer(t, 'G7 | C');
  await p.press('[data-engine-inst="piano"]');
  assert.equal(p.text('[data-fb-moves-title]'), 'How it moves to C (bar 2)');
  assert.ok(p.moves().includes('Down a half step, settles F → E'), p.moves().join(' · '));
  assert.ok(p.moves().includes('Up a half step, settles B → C')); assert.ok(p.moves().includes('Stays G'));
  assert.match(p.text('[data-fb-voicing-tip]'), /each note in this tune moves about [\d.]+ half steps at a chord change\. In root position it would be [\d.]+\.$/);
  await p.press('[data-fb-chord-step="1"]');
  assert.equal(p.text('[data-fb-moves-title]'), 'Back to the start, G7 (bar 1)');
  await p.press('[data-engine-inst="guitar"]'); assert.ok(p.moves().length >= 3);
  await p.press('[data-engine-inst="violin"]'); assert.equal(p.d.querySelector('[data-fb-moves]').hidden, true, 'one note at a time has no voices to lead');
});

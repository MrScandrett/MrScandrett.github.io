import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

// Semitones above home, written out by hand so a wrong formula can't check itself.
const ADDED = {
  'Hungarian major': [0, 3, 4, 6, 7, 9, 10],
  'Neapolitan minor': [0, 1, 3, 5, 7, 8, 11],
  'Neapolitan major': [0, 1, 3, 5, 7, 9, 11],
  'Enigmatic minor': [0, 1, 3, 6, 7, 10, 11],
  'Enigmatic': [0, 1, 4, 6, 8, 10, 11],
  'Composite II': [0, 1, 4, 6, 7, 8, 11],
  'Ionian ♭5': [0, 2, 4, 5, 6, 9, 11],
  'Locrian ♮7': [0, 1, 3, 5, 6, 8, 11],
  'Persian': [0, 1, 4, 5, 6, 8, 11],
  'Kumoi': [0, 2, 3, 7, 9],
  'Hirojoshi': [0, 2, 3, 7, 8],
  'Pelog (six-note form)': [0, 1, 3, 7, 8, 10],
  'Dominant sus': [0, 2, 5, 7, 9, 10],
  'Bebop dominant': [0, 2, 4, 5, 7, 9, 10, 11],
  'Bebop Dorian': [0, 2, 3, 4, 5, 7, 9, 10],
  'Bebop major': [0, 2, 4, 5, 7, 8, 9, 11],
  'Bebop Locrian ♮2': [0, 2, 3, 5, 6, 7, 8, 10],
  'Eight-tone Spanish': [0, 1, 3, 4, 5, 6, 8, 10]
};

function open(query = '') {
  const { window: w } = new JSDOM(fs.readFileSync('lessons/music/theory/scales-and-modes.html', 'utf8'), {
    url: 'https://example.org/scales-and-modes.html' + query, runScripts: 'outside-only'
  });
  w.MusicModes = { Sound: { stopAll() {} }, etFreq: n => n };
  w.matchMedia = () => ({ matches: false });
  for (const f of ['../music-notation', 'harmony-map', 'scale-library']) {
    w.eval(fs.readFileSync(`assets/js/lessons/${f}.js`, 'utf8'));
  }
  return w;
}
const pick = (w, id, value) => {
  const el = w.document.getElementById(id);
  if (typeof value === 'number') el.selectedIndex = value; else el.value = value;
  el.onchange();
};

test('the added scales show the right notes and a spelling note', () => {
  const w = open();
  try {
    for (const [name, semitones] of Object.entries(ADDED)) {
      pick(w, 'slScale', name);
      assert.match(w.document.getElementById('slStatus').textContent, new RegExp(` ${name.replace(/[()]/g, '\\$&')} `));
      const shown = [...w.document.querySelectorAll('.sl-notes [data-note]')].map(b => Number(b.dataset.note));
      assert.deepEqual(shown, [...semitones, 12], name);
      assert.ok(w.document.querySelector('.sl-spelling'), name + ' has a spelling note');
    }
  } finally { w.close(); }
});

// The homes with the most accidentals: F♯ and D♭ from the menu; E♯, A♯ and C♭ only from a link.
test('every scale draws from the hardest home notes', () => {
  for (const [query, home] of [['', 6], ['', 1], ['?key=F♯&mode=Locrian', 5], ['?key=B&mode=Locrian', 10], ['?key=G♭&mode=Lydian', 11]]) {
    const w = open(query);
    try {
      pick(w, 'slRoot', home);
      for (const { name } of w.FakeBookScales) {
        pick(w, 'slScale', name);
        const text = w.document.getElementById('slStudy').textContent;
        assert.doesNotMatch(text, /♯♯|♭♭|undefined|NaN/, `${name} ${home} ${query}`);
      }
    } finally { w.close(); }
  }
});

test('stacked chords without a standard name show their intervals', () => {
  const w = open();
  try {
    pick(w, 'slScale', 'Persian');
    w.document.querySelector('[data-view="chords"]').click();
    const chords = [...w.document.querySelectorAll('.sl-chord-btn')].map(b => b.textContent);
    assert.match(chords[0], /1 3 ♭5Cmaj7♭5/);
    assert.ok(chords.some(c => c.includes('stack')));
    assert.ok(!chords.some(c => c.includes('other')));
  } finally { w.close(); }
});

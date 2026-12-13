import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { parseTune } from '../src/fake-book/melody.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('Fake Book melodies play once through both perfect and missed rounds', () => {
  const book = JSON.parse(read('data/fake-book.json'));
  const { window } = new JSDOM(read('lessons/computer-science/graphics-and-games/game-tutorials/rhythm.html'),
    { runScripts: 'outside-only', url: 'https://example.test/' });
  try {
    const doc = window.document;
    window.matchMedia = () => ({ matches: false });
    window.eval(read('assets/js/lessons/rhythm-songs.js'));
    window.eval(read('assets/js/game-tutorial-kit.js'));
    let engine, tones, result;
    window.GameTutorial.sound.tone = frequency => tones.push(frequency);
    window.GameTutorial.canvasGame = options => {
      engine = options;
      return { restart: options.reset, end: summary => { result = summary; } };
    };
    window.eval(doc.querySelector('script:not([src])').textContent);
    const select = doc.querySelector('#c-song');
    assert.equal(window.RhythmSongs.length, 12);
    for (const song of window.RhythmSongs) {
      const tune = parseTune(book.tunes.find(t => t.id === song.id));
      const melody = tune.events.filter(e => e.p);
      const pitches = [...new Set(melody.map(e => e.p.midi))].sort((a,b) => a-b);
      for (const play of [false, true]) {
        tones = [];
        result = null;
        select.value = song.id;
        select.dispatchEvent(new window.Event('change'));
        for (let i = 0; i < 15000 && !result; i++) {
          const count = tones.length;
          engine.update();
          if (play && tones.length > 4 && count !== tones.length) {
            const midi = melody[tones.length - 5].p.midi;
            engine.onPress('l' + Math.floor(3 * pitches.indexOf(midi) / pitches.length));
          }
        }
        assert.deepEqual(tones.slice(4), melody.map(e => 440 * 2 ** ((e.p.midi - 69) / 12)), song.id);
        assert.ok(result?.sub.includes(play ? '100% accuracy' : melody.length + ' Miss · 0% accuracy'), song.id);
      }
    }
  } finally {
    window.close();
  }
});

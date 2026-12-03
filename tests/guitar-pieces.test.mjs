import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const gp = require('../assets/js/lessons/guitar-pieces.js');

test('guitar pieces use valid standard-tuning strings, frets, fingers, and MIDI pitches', () => {
  assert.ok(gp.PIECES.length >= 5);
  const seenIds = new Set();
  for (const piece of gp.PIECES) {
    assert.ok(!seenIds.has(piece.id), `duplicate piece id ${piece.id}`);
    seenIds.add(piece.id);
    assert.ok(piece.tempo >= 40 && piece.tempo <= 160, `${piece.id} tempo`);
    assert.ok(piece.notes.length >= 8, `${piece.id} note count`);
    for (const n of piece.notes) {
      assert.ok(n.string >= 0 && n.string <= 5, `${piece.id} string ${n.string}`);
      assert.ok(n.fret >= 0 && n.fret <= 12, `${piece.id} fret ${n.fret}`);
      assert.ok(n.finger >= 0 && n.finger <= 4, `${piece.id} finger ${n.finger}`);
      assert.equal(n.midi, gp.OPENS[n.string] + n.fret, `${piece.id} midi`);
    }
  }
});

test('guitar strumming patterns have 8 valid eighth-note slots', () => {
  assert.ok(gp.STRUM_PATTERNS.length >= 4);
  for (const pat of gp.STRUM_PATTERNS) {
    assert.equal(pat.slots.length, 8, `${pat.id} slots`);
    for (const tok of pat.slots) {
      assert.ok(['D', 'U', 'B', '.'].includes(tok), `${pat.id} bad token ${tok}`);
    }
  }
});

test('guitar visual guides render guitar-specific SVG diagrams without keyboard labels', () => {
  const src = fs.readFileSync(path.join(root, 'assets/js/lessons/instrument-visual-guides.js'), 'utf8');
  function makeEl(tag) {
    return {
      tagName: tag.toUpperCase(),
      className: '',
      dataset: {},
      children: [],
      textContent: '',
      append(...nodes) { this.children.push(...nodes); }
    };
  }
  const sandbox = {
    window: {},
    document: { createElement: makeEl },
    encodeURIComponent
  };
  vm.runInNewContext(src, sandbox);
  const fn = sandbox.window.instrumentVisualGuide;
  assert.equal(typeof fn, 'function');

  for (const id of ['anatomy', 'setup', 'reading', 'intervals', 'chordtypes', 'builder', 'triad-assistance', 'arpeggios', 'voicings', 'progressions', 'playapiece']) {
    const fig = fn({ id }, 'guitar');
    const img = fig.children[0];
    const cap = fig.children[1];
    assert.match(img.src, /^data:image\/svg\+xml;charset=utf-8,/);
    const svg = decodeURIComponent(img.src.replace('data:image/svg+xml;charset=utf-8,', ''));
    assert.match(svg, /^<svg [^>]*viewBox="0 0 366 110"/);
    assert.doesNotMatch(img.alt + ' ' + cap.textContent, /keyboard|white key|black key/i, `${id} should be guitar-specific`);
  }
});

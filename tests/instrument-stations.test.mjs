import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Core = require('../assets/js/lessons/instrument-stations-core.js');

// Station boards as the instrument lessons build them (stage, label), in board order.
const BOARDS = {
  piano: 'm:Keyboard|s:Hand position|r:Reading music|b:Touch & coordination|b:Intervals|b:Chord types|b:Triad assistant|b:Triad routes|b:Voicings|p:Play a piece|p:Next pieces|c:Reflection|r:Take-home page|r:Instrument history|r:Learning goals, materials and extensions|r:Vocabulary|r:Practice list',
  guitar: 'm:Strings and frets|s:Hold and tune|r:Reading tab|b:Intervals|b:Chord types|b:Triad assistant|b:Triad routes|b:Voicings|p:Play a piece|p:Next pieces|c:Reflection|r:Take-home page|r:Instrument history|r:Learning goals, materials and extensions|r:Vocabulary|r:Practice list',
  violin: 'm:Parts|s:Hold|s:Bow ready|s:Bridge|s:Tune|r:Think in violin|b:Finger patterns & scales|p:Song bank|c:Check|r:Take-home page|r:Glossary',
  saxophone: 'm:History|m:Sound|s:Set up|s:Care|r:Keys|r:Reading|r:Transposing|b:Chord routes|c:Check|r:Take-home page',
  drums: 'm:Parts|s:Set up|r:Notation|b:Technique|b:Beats|b:Backbeat|b:Rudiments|p:Fills|c:Check|r:Take-home page',
  ukulele: 'm:Why the notes change|s:First sound|c:Show what you learned|r:History',
  kalimba: 's:First sound|r:Read the numbers|c:Show what you learned|r:History',
  modes: 'm:Timeline|b:Genera|b:Octave species|b:Ethos & places|b:Boethius & church modes|b:Seven modes|p:Modes in the wild|p:Melakarta|p:Listen|p:Play|p:Compose|c:Exit ticket|r:Tuning limits'
};
const STAGE = { m: 'meet', s: 'setup', r: 'read', b: 'build', p: 'play', c: 'check' };
const board = text => text.split('|').map((row, i, all) => {
  const [k, label] = row.split(':');
  // A second "r" after the play/check stages is Reference, as in the lessons.
  const later = all.slice(0, i).some(r => /^[pc]:/.test(r));
  return { label, stage: k === 'r' && later ? 'reference' : STAGE[k] };
});

test('every station on a board gets its own emblem', () => {
  for (const [name, text] of Object.entries(BOARDS)) {
    const stations = board(text);
    const picks = Core.emblems(stations);
    assert.equal(new Set(picks).size, picks.length, `${name}: ${stations.map((s, i) => s.label + '=' + picks[i]).join(', ')}`);
    picks.forEach(p => assert.ok(Core.ICONS[p], `${name}: ${p} is drawn`));
  }
});

test('emblems follow the topic, not just the stage', () => {
  const pick = (label, stage = 'build') => Core.emblems([{ label, stage }])[0];
  assert.equal(pick('Keyboard', 'meet'), 'keyboard');
  assert.equal(pick('Reading tab', 'read'), 'tab');
  assert.equal(pick('Chord types'), 'contrast');
  assert.equal(pick('Triad assistant'), 'wand');
  assert.equal(pick('Voicings'), 'layers');
  assert.equal(pick('Backbeat'), 'backbeat');
  assert.equal(pick('Beats'), 'metronome');
  assert.equal(pick('Next pieces', 'play'), 'playlist');
  assert.equal(pick('Vocabulary', 'reference'), 'book');
});

test('every emblem a station can be given is drawn and draws clean SVG', () => {
  const stations = Object.keys(Core.ICONS).map(label => ({ label, stage: 'build' }));
  for (const s of stations) for (const name of Core.emblemsFor(s)) assert.ok(Core.ICONS[name], `${name} is drawn`);
  for (const name of Object.keys(Core.ICONS)) {
    const svg = Core.iconSvg(name);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 24 24"[^>]*aria-hidden="true"/);
    assert.ok(!/undefined|NaN/.test(svg), `${name} draws clean SVG`);
  }
  // Even an oversized board of unrecognized topics has visually distinct emblems.
  const many = Array.from({ length: Object.keys(Core.ICONS).length + 3 }, (_, i) => ({ label: 'Station ' + i, stage: 'reference' }));
  assert.equal(new Set(Core.emblems(many).map(name => Core.iconSvg(name))).size, many.length);
});

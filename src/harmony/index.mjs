/* Chords & Extended Harmony, the lesson page. Built to assets/js/lessons/harmony.js by npm run build:engines.
 * Loads after harmony-map.js (the key in the address) and harmony-deck.js (the drawings and the one shared sound). */
import { $ } from './dom.mjs';
import { createLevels } from './levels.mjs';
import { createBuilder } from './builder.mjs';
import { createVoicingCards } from './voicing-cards.mjs';
import { createStudio } from './studio.mjs';
import { createReference } from './reference-panel.mjs';
import { createStacked } from './stacked-panel.mjs';

const deck = window.HarmonyDeck, sound = deck.sound;
const levels = createLevels($('main-content'), $('ch-levels'), $('ch-level-note'));
let builder;
const cards = createVoicingCards({ sound, onPick: c => builder.setChord(c) });
const reference = createReference({ sound, onOpen: c => builder.open(c) });
createStacked({ sound, onOpen: c => builder.open(c) });
const studio = createStudio({ levels, sound, onOpen: (c, key) => builder.open(c, key) });
builder = createBuilder({
  levels, sound,
  onChord(chord, key) { deck.update({ chord, key }); cards.show(chord); reference.follow(chord); },
  onAdd: c => studio.add(c),
  onUseKey(key) {
    studio.useKey(key);
    location.hash = 'playground';
    $('cp-loop-key').focus({ preventScroll: true });
  }
});
window.AudioKit?.onStop?.(() => sound.stop());
document.addEventListener('keydown', e => { if (e.key === 'Escape') sound.stop(); });
window.addEventListener('pagehide', () => sound.stop());

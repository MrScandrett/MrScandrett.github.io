// Pitches of every bar and hand as MIDI numbers, for check-braille.py.
import { right, left, inner } from './transcription.mjs';
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = text => [...text.replace(/@\S+/g, '').matchAll(/([A-G])(#|b)?(\d)/g)].map(m => PC[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1));
console.log(JSON.stringify(right.map((r, i) => ({ R: midi(r), L: midi(left[i] + ' ' + inner[i]) }))));

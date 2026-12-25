/* A small piano picture. Notes are { midi, label, d } from the harmony engine; `mark` overrides a key's color class. */
import { svg } from './dom.mjs';

const WHITE = [0, 2, 4, 5, 7, 9, 11], isWhite = m => WHITE.includes(m % 12);
// The whole octaves that hold these pitches.
export const rangeOf = midis => [Math.floor(Math.min(...midis) / 12) * 12, Math.ceil((Math.max(...midis) + 1) / 12) * 12 - 1];
export function keyboard(notes, [low, high]) {
  const whites = [];
  for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const w = 12, H = 58, W = whites.length * w;
  const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'cv-keys' });
  svg('title', {}, pic, notes.map(n => n.label).join(', ') + ' on a piano');
  const on = new Map(notes.map(n => [n.midi, n]));
  const key = (m, x, width, height, black) => {
    const n = on.get(m);
    svg('rect', { x, y: .5, width, height, rx: 1.5, class: (black ? 'is-black' : 'is-white') + (n ? n.mark ? ' ' + n.mark : n.d === 1 && !n.added ? ' is-root' : n.d > 7 ? ' is-ext' : ' is-on' : '') }, pic);
  };
  whites.forEach((m, i) => key(m, i * w + .5, w - 1, H - 1, false));
  whites.forEach((m, i) => { if (!isWhite(m + 1) && m < high) key(m + 1, (i + 1) * w - 3.6, 7.2, 35, true); });
  // Middle C, so register can be compared from card to card.
  const c4 = whites.indexOf(60);
  if (c4 >= 0) svg('text', { x: c4 * w + w / 2, y: H - 4, class: 'cv-c4' }, pic, 'C4');
  return pic;
}

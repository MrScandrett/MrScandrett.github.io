/* Two live pictures of a progression: where each chord sits between Home, Away and Pull, and how each voice moves.
 * The second one draws the notes that are really played, so changing the voicing style changes the picture. */
import { voiceMoves } from '../fake-book/voicing.mjs';
import { analyse, noteText, scaleChord, symbolText, tones } from './theory.mjs';
import { timeline, totalBeats } from './progression.mjs';
import { svg } from './dom.mjs';

const FILL = ['#beeeda', '#c7eaff', '#e2d6ff', '#cdeeb8', '#ffdb9b', '#ffd3e5', '#ffcfc4'], EDGE = ['#047857', '#1d4ed8', '#6d28d9', '#15803d', '#b45309', '#be185d', '#b91c1c'], INK = '#14261f';
const PLACE = [[78, 72], [210, 132], [78, 196], [210, 72], [342, 72], [78, 134], [342, 132]];
const COLUMN = { Home: 78, Away: 210, Color: 210, Pull: 342 };
const label = (parent, x, y, text, size, fill = INK, more = {}) => svg('text', { x, y, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif', 'font-size': size, 'font-weight': 700, fill, ...more }, parent, text);
const page = (W, H, title) => {
  const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'cp-viz-svg' });
  svg('title', {}, pic, title);
  svg('rect', { width: W, height: H, rx: 12, fill: '#fffdf7', stroke: '#cbd5e1', 'stroke-width': 1.5 }, pic);
  return pic;
};

export function gravityMap(p, playing) {
  const nodes = PLACE.map(([x, y], i) => { const c = scaleChord(p.key, i, 3); return { x, y, step: i, name: symbolText(c), roman: analyse(c, p.key).roman, used: false }; });
  // A scale chord uses its own circle whatever its size (C and Cmaj9 are both home); a chord from outside gets a new one.
  const rows = { 78: 0, 210: 0, 342: 0 };
  const path = p.chords.map(({ c }) => {
    const a = analyse({ ...c, bass: null }, p.key), name = symbolText({ ...c, bass: null });
    let node = a.outside.length ? nodes.find(n => n.outside && n.name === name) : nodes[a.step];
    if (!node) {
      const x = COLUMN[a.role], row = rows[x]++;
      node = { x, y: (x === 78 ? 258 : 194) + row * 54, step: a.step, name, roman: a.applied && a.applied !== 'subV7' ? a.applied : a.roman, outside: true };
      nodes.push(node);
    }
    node.used = true;
    return node;
  });
  const H = Math.max(240, ...nodes.map(n => n.y + 38)), pic = page(420, H, 'Path through the progression: ' + path.map(n => n.name).join(', '));
  svg('path', { d: 'M0 1 10 5 0 9z', fill: '#334155' }, svg('marker', { id: 'cp-viz-arrow', viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, svg('defs', {}, pic)));
  [[14, 'HOME', '#ecfdf5', '#065f46'], [146, 'AWAY', '#eff6ff', '#1e40af'], [278, 'PULL', '#fffbeb', '#92400e']].forEach(([x, name, fill, ink]) => {
    svg('rect', { x, y: 12, width: 128, height: H - 24, rx: 10, fill }, pic);
    label(pic, x + 64, 31, name, 10, ink, { 'letter-spacing': 1 });
  });
  path.forEach((a, i) => {
    const b = path[(i + 1) % path.length], now = playing === i, last = i === path.length - 1;
    if (a === b || path.length < 2) return;
    const len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, bend = 16 + (i % 2) * 8;
    const sx = a.x + ux * 24, sy = a.y + uy * 24, ex = b.x - ux * 27, ey = b.y - uy * 27;
    svg('path', { d: `M${sx} ${sy}Q${(sx + ex) / 2 - uy * bend} ${(sy + ey) / 2 + ux * bend} ${ex} ${ey}`, fill: 'none', stroke: now ? '#0f172a' : '#64748b',
      'stroke-width': now ? 3 : 1.6, 'stroke-dasharray': last ? '5 3' : 'none', 'marker-end': 'url(#cp-viz-arrow)' }, pic);
  });
  nodes.forEach(n => {
    const now = path[playing] === n;
    const g = svg('g', { opacity: n.used || !path.length ? 1 : .5 }, pic);
    svg('circle', { cx: n.x, cy: n.y, r: now ? 26 : 23, fill: FILL[n.step], stroke: now ? '#0f172a' : EDGE[n.step], 'stroke-width': now ? 3.5 : n.used ? 2.2 : 1, 'stroke-dasharray': n.outside ? '4 2' : 'none' }, g);
    label(g, n.x, n.y - 2, n.roman, n.roman.length > 5 ? 9 : 12);
    label(g, n.x, n.y + 11, n.name, n.name.length > 5 ? 8 : 9.5);
  });
  return pic;
}

export function voiceRibbon(p, voices, playing) {
  const n = p.chords.length;
  if (!n) { const empty = page(420, 240, 'No chords yet'); label(empty, 210, 124, 'Add chords to see how the voices move.', 12, '#475569'); return empty; }
  const W = Math.max(420, 60 + n * 52), H = 240, beats = totalBeats(p), starts = timeline(p), all = voices.flatMap(v => v.hand);
  const low = Math.min(...all) - 2, high = Math.max(...all) + 2, pic = page(W, H, 'How each voice moves from chord to chord');
  // Chords sit where they fall in time, unless short ones would run into each other.
  const even = starts.some((s, i) => i && (s.start - starts[i - 1].start) / beats * (W - 76) < 40);
  const x = i => n === 1 ? W / 2 : 46 + (even ? i / (n - 1) : starts[i].start / starts[n - 1].start) * (W - 82), y = m => 40 + (high - m) / (high - low) * (H - 84);
  for (let c = Math.ceil(low / 12) * 12; c <= high; c += 12) {
    svg('line', { x1: 34, x2: W - 14, y1: y(c), y2: y(c), stroke: '#cbd5e1', 'stroke-dasharray': '3 3' }, pic);
    label(pic, 20, y(c) + 3, 'C' + (c / 12 - 1), 9.5, '#475569');
  }
  p.chords.forEach(({ c }, i) => {
    if (playing === i) svg('rect', { x: x(i) - 20, y: 10, width: 40, height: H - 20, rx: 8, fill: FILL[analyse(c, p.key).step], opacity: .6 }, pic);
    label(pic, x(i), 24, analyse(c, p.key).roman, 10.5);
    label(pic, x(i), H - 14, symbolText(c), symbolText(c).length > 6 ? 8 : 9.5, '#334155');
    if (i < n - 1) voiceMoves(voices[i].hand, voices[i + 1].hand).forEach(m => {
      if (m.from === null || m.to === null) return;
      const held = m.from === m.to;
      svg('line', { x1: x(i), y1: y(m.from), x2: x(i + 1), y2: y(m.to), stroke: held ? '#15803d' : '#64748b', 'stroke-width': held ? 3.2 : 1.8 }, pic);
    });
  });
  voices.forEach((v, i) => {
    const names = tones(p.chords[i].c);
    v.hand.forEach(m => {
      const dot = svg('circle', { cx: x(i), cy: y(m), r: playing === i ? 6.5 : 5, fill: FILL[analyse(p.chords[i].c, p.key).step], stroke: '#14261f', 'stroke-width': 1.4 }, pic);
      const t = names.find(x => x.pc === m % 12);
      if (t) svg('title', {}, dot, noteText(t) + ' (' + t.token + ')');
    });
  });
  return pic;
}

/* "One chord, many voicings": the chord from the builder, played several ways, each drawn on the same stretch of keyboard
 * so a class can see what moved, what doubled in width and what was left out. */
import { parseChord, symbolText, tones } from './theory.mjs';
import { voicings } from './voicings.mjs';
import { $, el, svg } from './dom.mjs';

const WHITE = [0, 2, 4, 5, 7, 9, 11], isWhite = m => WHITE.includes(m % 12);
function keyboard(v, low, high) {
  const whites = [];
  for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const w = 12, H = 58, W = whites.length * w;
  const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', class: 'cv-keys' });
  svg('title', {}, pic, v.notes.map(n => n.label).join(', ') + ' on a piano');
  const on = new Map(v.notes.map(n => [n.midi, n]));
  const key = (m, x, width, height, black) => {
    const n = on.get(m);
    svg('rect', { x, y: .5, width, height, rx: 1.5, class: (black ? 'is-black' : 'is-white') + (n ? n.d === 1 && !n.added ? ' is-root' : n.d > 7 ? ' is-ext' : ' is-on' : '') }, pic);
  };
  whites.forEach((m, i) => key(m, i * w + .5, w - 1, H - 1, false));
  whites.forEach((m, i) => { if (!isWhite(m + 1) && m < high) key(m + 1, (i + 1) * w - 3.6, 7.2, 35, true); });
  // Middle C, so register can be compared from card to card.
  const c4 = whites.indexOf(60);
  if (c4 >= 0) svg('text', { x: c4 * w + w / 2, y: H - 4, class: 'cv-c4' }, pic, 'C4');
  return pic;
}

export function createVoicingCards({ sound, onPick }) {
  let list = [], chord = null;
  const say = text => { $('cv-status').textContent = text; };
  const playAt = (v, at = 0) => v.notes.map(n => ({ midi: n.midi, at, length: 1.9, level: .5 }));
  const mark = i => $('cv-cards').querySelectorAll('article').forEach((card, n) => card.classList.toggle('is-playing', n === i));
  let timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; mark(-1); };
  sound.onStop(clear);
  const hear = i => sound.play(playAt(list[i])).then(on => { if (on) { mark(i); timers.push(setTimeout(clear, 1900)); } }).catch(e => say(e.message));

  $('cv-all').onclick = () => {
    const gap = 2.1;
    sound.play(list.flatMap((v, i) => playAt(v, i * gap))).then(on => {
      if (!on) return;
      list.forEach((v, i) => timers.push(setTimeout(() => { mark(i); say(v.name + ': ' + v.notes.map(n => n.label).join(' ')); }, i * gap * 1000)));
      timers.push(setTimeout(clear, list.length * gap * 1000));
    }).catch(e => say(e.message));
  };
  $('cv-stop').onclick = () => { sound.stop(); say('Stopped.'); };
  document.querySelectorAll('[data-cv-chord]').forEach(b => { b.onclick = () => onPick(parseChord(b.dataset.cvChord)); });

  function show(c) {
    if (chord && symbolText(chord) === symbolText(c)) return;
    chord = c;
    list = voicings(c);
    const all = list.flatMap(v => v.notes.map(n => n.midi)), low = Math.floor(Math.min(...all) / 12) * 12, high = Math.ceil((Math.max(...all) + 1) / 12) * 12 - 1;
    $('cv-title').textContent = (list.length === 1 ? 'One way' : list.length + ' ways') + ' to voice ' + symbolText(c);
    $('cv-formula').textContent = 'The name says: ' + tones(c, { full: true }).map(t => t.name + ' (' + t.token + ')').join(' · ') + (c.bass ? ', with a written bass note' : '');
    $('cv-cards').replaceChildren(...list.map((v, i) => el('article', { className: 'cv-card' },
      el('header', {}, el('h3', { textContent: v.name }), el('button', { type: 'button', textContent: '▶ Hear', 'aria-label': 'Hear ' + symbolText(c) + ', ' + v.name, onclick: () => hear(i) })),
      keyboard(v, low, high),
      el('p', { className: 'cv-notes', textContent: v.notes.map(n => n.label).join(' · ') }),
      el('p', { textContent: v.idea }),
      el('ul', { className: 'cv-facts' }, el('li', { textContent: v.hands.text }),
        v.band && el('li', { textContent: 'Needs a bass player' }),
        v.crowded && el('li', { textContent: 'Low notes close together sound muddy' }),
        ...v.left.map(t => el('li', { textContent: 'Leaves out ' + t.name + ' (' + t.token + '): ' + t.why })))
    )));
    say('Hear them one after another, then say what changed.');
  }
  return { show };
}

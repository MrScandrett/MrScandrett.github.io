/* The chord builder at the top of the lesson: pick a key and a scale chord, or type any chord, and see and hear it. */
import { CATALOG, KEYS, MODES, analyse, bassTone, chordTitle, colorNote, inversion, keyFromParent, makeChord, makeKey, modeText, noteText,
  parentOf, parseChord, scaleChord, scaleNotes, stack, symbolText, tones, transpose, pcOf } from './theory.mjs';
import { $, el, fillQualities, pick } from './dom.mjs';

const SIZES = [[3, '3 notes'], [4, '4 notes'], [5, '5 notes']];
const same = (a, b) => noteText(a) === noteText(b);

export function createBuilder({ levels, sound, onChord, onAdd, onUseKey }) {
  const H = window.HarmonyMap;
  if (H.mode !== 0 && H.mode !== 5) levels.need(3);   // a link from the circle or the scale library can ask for any mode
  let key = keyFromParent(H.key, H.mode), size = 4, chord = null, degree = 0;
  const bigEnough = () => Math.min(size, [3, 4, 5, 5][levels.now - 1]);
  chord = scaleChord(key, 0, bigEnough());

  const sizeButtons = SIZES.map(([n, label]) => el('button', { type: 'button', textContent: label, onclick() { size = n; setDegree(degree < 0 ? 0 : degree); } }));
  $('size').append(...sizeButtons);
  $('degrees').append(...Array.from({ length: 7 }, (_, i) => el('button', { type: 'button', onclick() { setDegree(i); hear(); } })));

  const play = (notes, label) => sound.play(notes).then(on => { if (on) $('status').textContent = label; })
    .catch(() => { $('status').textContent = 'Audio unavailable. Check browser sound settings.'; });
  const together = (list, at = 0, length = 2.4) => list.map(n => ({ midi: n.midi, at, length, level: .55 }));
  const hear = () => play(together(stack(chord)), symbolText(chord));

  function setDegree(i) { degree = i; chord = scaleChord(key, i, bigEnough()); render(); }
  function setChord(c) {
    chord = c;
    degree = scaleNotes(key).findIndex(n => same(n, c.root));
    const entry = CATALOG.find(e => e.q === c.q);
    if (entry) levels.need(entry.level);
    if (c.bass) levels.need(2);
    render();
  }

  function menus() {
    const modes = MODES.map((m, i) => [i, m]).filter(([i]) => levels.now > 2 || i === 0 || i === 5 || i === key.mode);
    $('mode').replaceChildren(...modes.map(([i, m]) => new Option(m.plain ? (levels.now < 3 ? m.plain : m.plain + ' (' + m.name + ')') : m.name, i)));
    $('mode').value = key.mode;
    // The menu names home notes. Its values stay the parent major scales, which is what links between the lessons carry.
    $('key').replaceChildren(...KEYS.map(k => new Option(noteText(keyFromParent(k, key.mode).tonic), k)));
    $('key').value = noteText(parentOf(key));
    fillQualities($('quality'), levels.now, chord.q);
    const all = tones(chord, { full: true });
    $('bass').replaceChildren(...all.map((t, i) => new Option(i ? t.name + ' in the bass' : 'Root position', i ? t.name : '')));
    pick($('bass'), chord.bass ? noteText(chord.bass) : '', chord.bass ? noteText(chord.bass) + ' in the bass' : '');
    const count = bigEnough();
    sizeButtons.forEach((b, i) => { b.hidden = SIZES[i][0] > [3, 4, 5, 5][levels.now - 1]; b.setAttribute('aria-pressed', String(SIZES[i][0] === count)); });
  }

  function render() {
    menus();
    const info = analyse(chord, key), kept = tones(chord), notes = stack(chord), color = colorNote(key), title = modeText(key), parent = noteText(parentOf(key));
    $('prompt').textContent = title + ' · ' + (color
      ? 'Its color note is ' + color.note + (color.instead === color.note ? '' : '; plain ' + color.like + ' would have ' + color.instead) + '. Same notes as ' + parent + ' major, with a different home.'
      : key.mode === 5 && levels.now > 1 ? 'Same notes as ' + parent + ' major, with a different home.' : 'Tap a chord to hear it.');
    [...$('degrees').children].forEach((button, i) => {
      const c = scaleChord(key, i, bigEnough()), a = analyse(c, key);
      button.replaceChildren(el('small', { textContent: a.roman }), symbolText(c));
      button.dataset.role = a.role;
      button.setAttribute('aria-pressed', String(i === degree && same(c.root, chord.root)));
      button.setAttribute('aria-label', symbolText(c) + ', ' + a.roman + ', ' + a.role);
    });
    $('symbol').textContent = symbolText(chord);
    const turned = inversion(chord), entry = CATALOG.find(e => e.q === chord.q);
    $('description').textContent = [chordTitle(chord.q), chord.bass && turned.name + (turned.figure ? ' (figured bass ' + turned.figure + ')' : ''),
      info.outside.length ? 'Outside the scale: ' + info.outside.join(', ') : 'All notes in the scale'].filter(Boolean).join(' · ');
    const extra = [];
    if (info.applied === 'subV7') extra.push('Can stand in for V7: they share a 3rd and a 7th.');
    else if (info.applied) extra.push('Works as ' + info.applied + ' when that chord comes next.');
    if (info.borrowed) extra.push('Borrowed from ' + info.borrowed + '.');
    if (kept.length < tones(chord, { full: true }).length) extra.push('Dashed notes belong to the full formula, but players leave them out.');
    if (levels.now > 1 && entry?.also.length) extra.push('Also written ' + entry.also.map(a => noteText(chord.root) + a.replace(/b/g, '♭').replace(/#/g, '♯')).join(', ') + '.');
    $('meaning').textContent = extra.join(' ');
    $('tones').replaceChildren(...notes.map(n => {
      const root = n.d === 1 && !n.added, kind = root ? 'Root' : n.added ? 'Bass' : n.d > 7 ? 'Ext' : '', loose = !n.added && !kept.some(t => t.d === n.d);
      const button = el('button', { type: 'button', onclick: () => play(together([n], 0, 1.6), n.name + ' · ' + n.token + (root ? ' (Root)' : '')) },
        el('small', { textContent: n.token + (kind ? ' · ' + kind : '') }), n.name);
      if (root) button.dataset.role = 'root';
      button.classList.toggle('extension', n.d > 7);
      button.classList.toggle('is-loose', loose);
      button.setAttribute('aria-label', n.name + ', ' + n.token + (kind ? ', ' + kind.replace('Ext', 'extension').toLowerCase() : '') + (loose ? ', often left out' : '') + '. Tap to hear.');
      return button;
    }));
    $('status').textContent = 'Tap any note to hear it. Numbers count from ' + noteText(chord.root) + ', the root.';
    $('cadence').textContent = 'Hear ' + MODES[key.mode].cadence.map(i => analyse(scaleChord(key, i, 3), key).roman).join('–');
    $('circle').href = 'circle-of-fifths.html' + H.query(parent, key.mode) + '#fifths-circle';
    $('scales').href = 'scales-and-modes.html' + H.query(parent, key.mode) + '#scale-library';
    onChord(chord, key);
  }

  $('key').onchange = () => {
    const next = keyFromParent($('key').value, key.mode);
    chord = transpose(chord, key, next);
    key = next;
    degree = scaleNotes(key).findIndex(n => same(n, chord.root));
    render();
  };
  // A new scale keeps the home note where it can: C major → C Dorian, so the ear compares like with like.
  $('mode').onchange = () => {
    const mode = Number($('mode').value), home = KEYS.map(k => keyFromParent(k, mode));
    key = home.find(k => same(k.tonic, key.tonic)) || home.find(k => pcOf(k.tonic) === pcOf(key.tonic)) || makeKey('C', mode);
    setDegree(0);
  };
  $('quality').onchange = () => { chord = makeChord(chord.root, $('quality').value); render(); };
  $('bass').onchange = () => { chord = makeChord(chord.root, chord.q, $('bass').value || null); render(); };
  $('type').onsubmit = event => {
    event.preventDefault();
    try { setChord(parseChord($('type-in').value)); $('type-in').removeAttribute('aria-invalid'); hear(); }
    catch (error) { $('type-in').setAttribute('aria-invalid', 'true'); $('status').textContent = error.message; }
  };
  $('block').onclick = hear;
  $('roll').onclick = () => { const s = stack(chord); play(s.map((n, i) => ({ midi: n.midi, at: i * .32, length: 1.7 })), s.map(n => n.name).join(' → ')); };
  $('compare').onclick = () => {
    const low = 48 + pcOf(key.tonic), scale = scaleNotes(key), line = scale.map((n, i) => ({ midi: low + (pcOf(n) - pcOf(key.tonic) + 12) % 12, at: i * .29, length: .56 }));
    play([...line, { midi: low + 12, at: 2.03, length: .6 }, ...together(stack(chord), 2.6)], scale.map(noteText).join(' ') + ' → ' + symbolText(chord));
  };
  $('cadence').onclick = () => {
    const list = MODES[key.mode].cadence.map(i => scaleChord(key, i, bigEnough()));
    let top = 60;
    const notes = list.flatMap((c, i) => {
      // Each chord in the inversion nearest the one before, over its own root.
      const options = tones(c).map(t => stack({ ...c, bass: t.d === 1 ? null : { l: t.l, a: t.a } }, { full: false }).map(n => n.midi)).flatMap(m => [m, m.map(x => x + 12)]);
      const mean = m => m.reduce((a, b) => a + b, 0) / m.length, best = options.sort((a, b) => Math.abs(mean(a) - top) - Math.abs(mean(b) - top))[0];
      top = mean(best);
      return [36 + pcOf(c.root), ...best].map(midi => ({ midi, at: i * 1.35, length: 1.9, level: .5 }));
    });
    play(notes, modeText(key) + ': ' + list.map(symbolText).join(' → '));
  };
  $('stop').onclick = () => { sound.stop(); $('status').textContent = 'Stopped'; };
  $('add-loop').onclick = () => { $('status').textContent = onAdd(chord) ? symbolText(chord) + ' is in your progression below.' : 'Your progression is full. Remove a chord to make room.'; };
  $('to-loop').onclick = () => onUseKey(key.mode === 5 ? key : makeKey(parentOf(key), 0));
  document.querySelectorAll('[data-example]').forEach(button => button.onclick = () => {
    key = makeKey('C', 0);
    setChord(makeChord('C', button.dataset.example));
    show();
    hear();
  });
  function show() {
    $('chord-library').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const card = $('chord-library').querySelector('article');
    card.classList.remove('is-spotlight'); void card.offsetWidth; card.classList.add('is-spotlight');
    $('block').focus({ preventScroll: true });
  }
  levels.onChange(() => {
    if (levels.now < 3 && key.mode !== 0 && key.mode !== 5) key = makeKey(parentOf(key), 0), degree = 0;
    // Turning the level down brings a chord it doesn't teach back to the scale chord on the same step.
    const known = (CATALOG.find(e => e.q === chord.q)?.level || 4) <= levels.now && (!chord.bass || levels.now > 1);
    if (!known) setDegree(Math.max(0, degree)); else render();
  });
  render();
  return { open(c, k) { if (k) key = k; setChord(c); show(); }, get chord() { return chord; }, setChord };
}

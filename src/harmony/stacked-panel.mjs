/* Polychords and chords in 4ths, drawn and played from stacked.mjs. */
import { KEYS, noteText, readNote, symbolText } from './theory.mjs';
import { LOWER, UPPER, fourths, otherNames, polychord, soWhat, walk } from './stacked.mjs';
import { $, el } from './dom.mjs';
import { keyboard, rangeOf } from './keyboard.mjs';

const TRY = [['C', '7', 'D', ''], ['C', '7', 'E♭', ''], ['C', '7', 'A', ''], ['C', 'maj7', 'G', ''], ['C', 'm7', 'B♭', ''], ['C', '7', 'G♭', ''], ['C', 'bass', 'E', 'm']];
const list = words => words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words.at(-1);

export function createStacked({ sound, onOpen }) {
  const chord = (notes, at = 0, length = 2.4) => notes.map(n => ({ midi: n.midi, at, length, level: .5 }));

  /* ---- polychords ---- */
  let poly;
  const tell = text => { $('pc-why').textContent = text; };
  const play = notes => sound.play(chord(notes)).catch(e => tell(e.message));
  $('pc-high').replaceChildren(...['', 'm'].map(q => {
    const group = el('optgroup', { label: q ? 'Minor' : 'Major' });
    group.append(...UPPER[q].map(n => new Option(n + q, n + '|' + q)));
    return group;
  }));
  $('pc-low').replaceChildren(...KEYS.map(k => new Option(k, k)));
  $('pc-kind').replaceChildren(...LOWER.map(([q, name]) => new Option(name[0].toUpperCase() + name.slice(1), q)));
  const presets = TRY.map(([low, q, high, hq]) => {
    const p = polychord(low, q, high, hq);
    return el('button', { type: 'button', textContent: p.high + ' over ' + (p.bass ? 'a ' + p.low + ' bass' : p.low), onclick() {
      set(low, q, high, hq);
      play([...poly.lower, ...poly.upper]);
    } });
  });
  $('pc-presets').append(...presets);
  function set(low, q, high, hq) {
    $('pc-low').value = low; $('pc-kind').value = q; $('pc-high').value = high + '|' + hq;
    showPoly();
  }
  function showPoly() {
    const [high, hq] = $('pc-high').value.split('|'), low = $('pc-low').value, q = $('pc-kind').value;
    poly = polychord(low, q, high, hq);
    presets.forEach((b, i) => b.setAttribute('aria-pressed', String(TRY[i].join() === [low, q, high, hq].join())));
    $('pc-name').replaceChildren(...(poly.bass ? [poly.high + '/' + poly.low] : [el('span', { textContent: poly.high }), el('span', { textContent: poly.low })]));
    const tokens = poly.added.map(t => t.name + ' (' + t.token + ')'), one = poly.name?.chord || poly.slash;
    $('pc-sum').textContent = one
      ? poly.high + ' over ' + poly.low + ' sounds like ' + symbolText(one) + (poly.name?.without ? ' without its ' + poly.name.without : '') + '.'
      : 'No single chord in our library has exactly these notes, so the two-chord name says it best.';
    tell((poly.added.length ? 'Over ' + poly.low + ', the top triad adds ' + list(tokens) + '.' : 'The top triad adds nothing new. It doubles notes that are already there.')
      + (poly.rubs.length ? ' Listen for the rub: ' + list(poly.rubs.map(r => r.high + ' sits a half step from ' + r.low)) + '.' : ''));
    const notes = [...poly.lower.map(n => ({ ...n, mark: 'is-lower' })), ...poly.upper.map(n => ({ ...n, mark: 'is-upper' }))];
    $('pc-keys').replaceChildren(keyboard(notes, rangeOf(notes.map(n => n.midi))));
    $('pc-open').hidden = !one;
    $('pc-open').onclick = () => onOpen(one);
  }
  for (const id of ['pc-high', 'pc-low', 'pc-kind']) $(id).onchange = showPoly;
  $('pc-both').onclick = () => play([...poly.lower, ...poly.upper]);
  $('pc-bottom').onclick = () => play(poly.lower);
  $('pc-top').onclick = () => play(poly.upper);
  $('pc-stop').onclick = () => sound.stop();
  set(...TRY[0]);

  /* ---- 4ths ---- */
  const KINDS = [[3, '3 notes'], [4, '4 notes'], [5, '5 notes'], ['so', '“So What” shape']];
  let kind = 3, stackNow;
  const say = text => { $('q-status').textContent = text; };
  const run = (notes, text) => sound.play(notes).then(on => { if (on) say(text); }).catch(e => say(e.message));
  $('q-low').replaceChildren(...KEYS.map(k => new Option(k, k)));
  const kinds = KINDS.map(([k, label]) => el('button', { type: 'button', textContent: label, onclick() { kind = k; showFourths(); $('q-hear').click(); } }));
  $('q-kind').append(...kinds);
  function showFourths() {
    const root = readNote($('q-low').value), so = kind === 'so';
    stackNow = so ? soWhat(root) : fourths(root, kind);
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(KINDS[i][0] === kind)));
    const names = otherNames(stackNow).map(symbolText);
    $('q-name').textContent = so ? 'So What' : noteText(root) + ' Q(' + kind + ')';
    $('q-sum').textContent = stackNow.map(n => n.name).join(' · ');
    $('q-why').textContent = (so ? 'Three perfect 4ths with a major 3rd on top. ' : '') + 'The same notes can also be called ' + list(names).replace(/ and ([^ ]+)$/, ' or $1') + '.'
      + (stackNow.length === 5 ? ' Its five notes make a pentatonic scale.' : '');
    $('q-keys').replaceChildren(keyboard(stackNow.map(n => ({ ...n, mark: 'is-lower' })), rangeOf(stackNow.map(n => n.midi))));
  }
  $('q-low').onchange = showFourths;
  $('q-hear').onclick = () => run(chord(stackNow), stackNow.map(n => n.name).join(' '));
  $('q-roll').onclick = () => run(stackNow.map((n, i) => ({ midi: n.midi, at: i * .4, length: 1.8 })), stackNow.map(n => n.name).join(' → '));
  $('q-walk').onclick = () => {
    const steps = walk(readNote($('q-low').value));
    run(steps.flatMap((s, i) => chord(s, i * .8, .9)), $('q-low').value + ' major, three notes at a time: ' + steps.map(s => s.map(n => n.name).join(' ')).join(' → '));
  };
  $('q-stop').onclick = () => { sound.stop(); say('Stopped.'); };
  showFourths();
}

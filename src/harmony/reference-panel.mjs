/* The chord reference: every library chord as a button, with its card opening under the group it belongs to. */
import { CATALOG, KEYS, makeChord, noteText, parseChord, readNote, stack, symbolText, tones } from './theory.mjs';
import { GROUPS, about, find, neighbours } from './reference.mjs';
import { $, el } from './dom.mjs';
import { keyboard, rangeOf } from './keyboard.mjs';

export function createReference({ sound, onOpen }) {
  let root = readNote('C'), open = 'maj7';
  const say = text => { $('cr-status').textContent = text; };
  const play = (notes, text) => sound.play(notes).then(on => { if (on) say(text); }).catch(e => say(e.message));
  const heard = q => stack(makeChord(root, q), { full: false });
  const hear = q => play(heard(q).map(n => ({ midi: n.midi, at: 0, length: 2.2, level: .5 })), symbolText(makeChord(root, q)));

  const chips = new Map(), panel = el('article', { className: 'cr-panel', id: 'cr-panel' });
  const groups = GROUPS.map(g => {
    const row = el('div', { className: 'cr-chips cp-presets' }, ...g.list.map(e => {
      const b = el('button', { type: 'button', title: e.title, onclick() { pick(e.q, b); hear(e.q); } });
      chips.set(e.q, b);
      return b;
    }));
    return { node: el('div', { className: 'cr-group' }, el('h3', { textContent: g.title }), row), list: g.list };
  });
  $('cr-groups').append(...groups.map(g => g.node));

  // The card may leave the group above, which would pull the page up under the reader's finger. Keep that button still.
  function pick(q, held) {
    const before = held?.getBoundingClientRect().top;
    open = q;
    render();
    if (held?.isConnected) window.scrollBy({ top: held.getBoundingClientRect().top - before, behavior: 'instant' });
  }
  function render() {
    const c = makeChord(root, open), name = symbolText(c), entry = CATALOG.find(e => e.q === open), full = tones(c, { full: true }), kept = tones(c);
    chips.forEach((b, q) => {
      const t = CATALOG.find(e => e.q === q).title;
      b.textContent = symbolText(makeChord(root, q));
      b.setAttribute('aria-pressed', String(q === open));
      b.setAttribute('aria-label', b.textContent + ', ' + t);
    });
    const [what, sounds, used] = about(open, root), left = full.filter(t => !kept.some(k => k.d === t.d));
    const near = neighbours(open), notes = heard(open);
    const other = entry.also.map(a => noteText(root) + a.replace(/b(?=\d)/g, '♭').replace(/#/g, '♯'));
    panel.replaceChildren(...[
      el('div', {}, el('h4', { textContent: name }), el('p', { textContent: entry.title }),
        el('dl', {}, el('dt', { textContent: 'What it is' }), el('dd', { textContent: what }), el('dt', { textContent: 'How it sounds' }), el('dd', { textContent: sounds }),
          el('dt', { textContent: 'Where it is used' }), el('dd', { textContent: used }))),
      el('div', {}, el('p', { className: 'cr-notes', textContent: full.map(t => t.name + ' (' + t.token + ')').join(' · ') }), keyboard(notes, rangeOf(notes.map(n => n.midi))),
        left.length > 0 && el('p', { className: 'cp-small', textContent: 'Played here without ' + left.map(t => t.name + ' (' + t.token + ')').join(' and ') + ', as players usually do.' }),
        other.length > 0 && el('p', { className: 'cp-small', textContent: 'Also written ' + other.join(', ') + '.' })),
      near.length > 0 && el('div', { className: 'cr-near cp-presets' }, el('span', { textContent: 'Change one note:' }),
        ...near.map(n => el('button', { type: 'button', textContent: n.from + ' → ' + n.to + ' ' + symbolText(makeChord(root, n.q)), onclick() {
          pick(n.q);
          hear(n.q);
          panel.querySelector('.cp-primary').focus({ preventScroll: true });
        } }))),
      el('div', { className: 'cp-actions' }, el('button', { type: 'button', className: 'cp-primary', textContent: '▶ Hear it', onclick: () => hear(open) }),
        el('button', { type: 'button', textContent: 'One note at a time', onclick: () => play(notes.map((n, i) => ({ midi: n.midi, at: i * .34, length: 1.6 })), notes.map(n => n.name).join(' → ')) }),
        el('button', { type: 'button', textContent: 'Open in chord builder', onclick: () => onOpen(makeChord(root, open)) }),
        el('button', { type: 'button', textContent: '■ Stop', onclick: () => { sound.stop(); say('Stopped.'); } }))].filter(Boolean));
    groups.find(g => g.list.some(e => e.q === open)).node.append(panel);
  }
  function search() {
    const text = $('cr-find').value, hits = find(text);
    chips.forEach((b, q) => { b.hidden = !hits.includes(q); });
    groups.forEach(g => { g.node.hidden = !g.list.some(e => hits.includes(e.q)); });
    if (hits.length && !hits.includes(open)) { open = hits[0]; render(); }
    say(!text.trim() ? '' : hits.length ? hits.length + (hits.length === 1 ? ' chord' : ' chords') : 'No chord matches “' + text.trim() + '.” Try a word like minor, or a name like Cm9.');
  }

  $('cr-root').replaceChildren(...KEYS.map(k => new Option(k, k)));
  const setRoot = r => {
    root = r;
    const name = noteText(r);
    if (![...$('cr-root').options].some(o => o.value === name)) $('cr-root').add(new Option(name, name));
    $('cr-root').value = name;
  };
  $('cr-root').onchange = () => { setRoot(readNote($('cr-root').value)); render(); };
  $('cr-find').oninput = () => {
    // A whole chord name brings its root along: Fm9 shows Fm9, not Cm9.
    if (/^\s*[A-G]/.test($('cr-find').value)) try { const c = parseChord($('cr-find').value); if (chips.has(c.q)) { setRoot(c.root); render(); } } catch { /* still typing */ }
    search();
  };
  render();
  return {
    // The chord in the builder above, when the library has it.
    follow(c) {
      if (!chips.has(c.q) || $('cr-find').value) return;
      setRoot(c.root);
      open = c.q;
      render();
    }
  };
}

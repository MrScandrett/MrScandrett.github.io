/* The progression studio: build a progression from any chords, edit it, hear it and take it to the Fake Book.
 * progression.mjs holds the music; this file draws it. Every edit is one undo step. */
import { analyse, makeChord, makeKey, modeText, noteText, parseChord, readNote, suffixText, symbolText, tones, CATALOG } from './theory.mjs';
import * as P from './progression.mjs';
import { $, el, fillQualities, pick } from './dom.mjs';
import { gravityMap, voiceRibbon } from './viz.mjs';

const STORE = 'classroomos:chord-playground:v1';
const plain = name => name.replace('♯', '#').replace('♭', 'b');
// [name, first level, chords as written in C major or A minor]
const STARTERS = {
  0: [['Home & back', 1, 'C F G C'], ['Pop loop', 1, 'C G Am F'], ['Doo-wop', 1, 'C Am F G'], ['Jazz landing', 2, 'Dm7 G7 Cmaj7:8'], ['Turnaround', 3, 'Cmaj9 A7 Dm9 G13'], ['Backdoor', 4, 'Fmaj7 Fm7 Bb9 Cmaj9']],
  5: [['Minor home', 1, 'Am Dm E Am'], ['Epic loop', 1, 'Am F C G'], ['Falling bass', 2, 'Am Am/G Fmaj7 E7'], ['Minor landing', 2, 'Bm7b5 E7 Am7:8'], ['Minor jazz', 4, 'Am9 Dm9 Bb7#11 E7b9']]
};

export function createStudio({ levels, sound, onOpen }) {
  let first = null;
  try { first = P.load(JSON.parse(localStorage.getItem(STORE))); } catch { /* optional storage */ }
  const h = P.history(first || P.fromDegrees(P.create(), [0, 4, 5, 3]));
  let at = h.now.chords.length ? 0 : -1, size = 3, playing = -1, run = null, deck = null, voicedFor = null, voices = [];
  const say = text => { $('cp-loop-status').textContent = text; };
  const p = () => h.now, minor = () => p().key.mode === 5, bigEnough = () => levels.now === 1 ? 3 : size;
  const heard = () => { if (voicedFor !== p()) { voicedFor = p(); voices = P.voiced(p()); } return voices; };
  const secondsPerBeat = () => 60 / Number($('cp-loop-tempo').value);

  /* ---------------------------------------------------------- playing */
  const chordNotes = (i, at0, seconds) => { const v = heard()[i]; return [{ midi: v.bass, at: at0, length: seconds, level: .55 }, ...v.hand.map(midi => ({ midi, at: at0, length: seconds, level: .5 }))]; };
  const hear = i => sound.play(chordNotes(i, 0, 1.4), { instrument: p().sound }).catch(e => say(e.message));
  const preview = c => sound.play(P.voiced({ ...p(), chords: [{ c, beats: 4 }] }).flatMap(v => [v.bass, ...v.hand]).map(midi => ({ midi, at: 0, length: 1.2, level: .5 })), { instrument: p().sound }).catch(e => say(e.message));
  function halt() {
    if (run) { clearInterval(run.timer); run = null; }
    playing = -1;
    $('cp-loop-play').textContent = '▶ Play';
    $('cp-loop-play').setAttribute('aria-pressed', 'false');
    $('cp-loop').querySelectorAll('.cp-playing').forEach(n => n.classList.remove('cp-playing'));
    pictures();
  }
  sound.onStop(halt);
  /* Chords are placed on the audio clock a little ahead of time, so the beat stays even while the page is busy. An edit
   * is heard from the next chord on. */
  async function start() {
    if (!p().chords.length) return;
    let clock;
    try { clock = await sound.ready(p().sound, heard().flatMap(v => [v.bass, ...v.hand])); } catch (e) { say(e.message); return; }
    if (!clock) return;
    const me = run = { next: Math.max(0, at), time: clock.currentTime + .08, shown: [], timer: 0 };
    $('cp-loop-play').textContent = '♫ Playing';
    $('cp-loop-play').setAttribute('aria-pressed', 'true');
    const tick = () => {
      if (run !== me) return;
      const list = p().chords;
      if (!list.length) { sound.stop(); return; }
      while (me.time < clock.currentTime + .35) {
        if (me.next >= list.length) {
          if (!$('cp-loop-repeat').checked) { if (clock.currentTime > me.time) sound.stop(); break; }
          me.next = 0;
        }
        const seconds = list[me.next].beats * secondsPerBeat();
        sound.schedule(chordNotes(me.next, 0, seconds * .94), me.time, p().sound);
        me.shown.push({ i: me.next, time: me.time });
        me.time += seconds; me.next++;
      }
      while (me.shown.length && me.shown[0].time <= clock.currentTime) light(me.shown.shift().i);
    };
    me.timer = setInterval(tick, 40);
    tick();
  }
  function light(i) {
    if (!p().chords[i]) return;
    playing = i;
    [...$('cp-loop').children].forEach((n, k) => n.classList.toggle('cp-playing', k === i));
    const c = p().chords[i].c, a = analyse(c, p().key);
    say('Chord ' + (i + 1) + ' of ' + p().chords.length + ': ' + symbolText(c) + ' · ' + a.roman + ' · ' + a.role);
    deck?.show({ chord: c, key: p().key });
    pictures();
  }

  /* ---------------------------------------------------------- editing */
  function store() {
    try { localStorage.setItem(STORE, JSON.stringify({ ...P.save(p()), tempo: Number($('cp-loop-tempo').value) })); } catch { /* optional */ }
  }
  function commit(next, text) {
    if (next === p()) return false;
    h.push(next);
    at = Math.min(at, next.chords.length - 1);
    if (at < 0 && next.chords.length) at = 0;
    render(); store();
    if (text) say(text);
    return true;
  }
  function addChord(c, quiet) {
    if (p().chords.length >= P.MAX) { say('That is ' + P.MAX + ' chords, the most one progression holds. Remove one to make room.'); return false; }
    const list = p().chords;
    at = list.length;
    commit(P.add(p(), c), 'Added ' + symbolText(c) + ' · ' + analyse(c, p().key).roman + '.');
    if (!run && !quiet) preview(c);
    return true;
  }
  function select(i, listen) {
    at = i;
    [...$('cp-loop').children].forEach((n, k) => { n.classList.toggle('cp-selected', k === i); n.querySelector('button').setAttribute('aria-pressed', String(k === i)); });
    editor();
    if (listen && !run) hear(i);
  }
  const focusCard = () => $('cp-loop').children[at]?.querySelector('button').focus();
  function shift(by) {
    const from = at, to = Math.max(0, Math.min(p().chords.length - 1, at + by));
    if (to === from) return;
    at = to;
    commit(P.move(p(), from, to), symbolText(p().chords[from].c) + ' moved to place ' + (to + 1) + '.');
  }
  function drop() {
    const gone = p().chords[at];
    if (gone) commit(P.remove(p(), at), 'Removed ' + symbolText(gone.c) + '. Undo brings it back.');
  }

  /* Drag a card to a new place: anywhere on it with a mouse, by its grip on a touch screen (so the page still scrolls). */
  function draggable(card, i) {
    card.addEventListener('pointerdown', down => {
      if (down.button || (down.pointerType !== 'mouse' && !down.target.closest('.cp-grip'))) return;
      const sx = down.clientX, sy = down.clientY;
      let to = null;
      const moved = e => {
        if (to === null && Math.hypot(e.clientX - sx, e.clientY - sy) < 7) return;
        e.preventDefault();
        card.classList.add('is-dragging');
        card.style.translate = (e.clientX - sx) + 'px ' + (e.clientY - sy) + 'px';
        const cards = [...$('cp-loop').children], rects = cards.map(n => n.getBoundingClientRect());
        to = i;
        let best = Infinity;
        rects.forEach((r, k) => {
          const home = k === i ? { x: r.x - (e.clientX - sx), y: r.y - (e.clientY - sy) } : r;
          const d = Math.hypot(home.x + r.width / 2 - e.clientX, (home.y + r.height / 2 - e.clientY) * 2);
          if (d < best) { best = d; to = k; }
        });
        cards.forEach((n, k) => { n.classList.toggle('drop-before', k === to && to < i); n.classList.toggle('drop-after', k === to && to > i); });
      };
      const end = e => {
        removeEventListener('pointermove', moved); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        card.classList.remove('is-dragging'); card.style.translate = '';
        $('cp-loop').querySelectorAll('.drop-before, .drop-after').forEach(n => n.classList.remove('drop-before', 'drop-after'));
        if (to === null) return;
        // The click that ends a drag is not a press on the card.
        const swallow = c => { c.stopPropagation(); c.preventDefault(); };
        addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
        if (e.type === 'pointerup' && to !== i) { at = to; commit(P.move(p(), i, to), symbolText(p().chords[i].c) + ' moved to place ' + (to + 1) + '.'); }
      };
      addEventListener('pointermove', moved, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
  }

  /* ---------------------------------------------------------- drawing */
  function face(c, key) {
    const a = analyse(c, key);
    return { a, nodes: [el('strong', { textContent: a.roman }), el('span', { textContent: symbolText(c) }), el('small', { textContent: a.role })] };
  }
  function palettes() {
    $('cp-palette').replaceChildren(...P.palette(p().key, bigEnough(), levels.now).map(group => el('div', { className: 'cp-palette-group', role: 'group', 'aria-label': group.name, style: '--n:' + group.chords.length },
      el('p', { className: 'cp-palette-name' }, el('b', { textContent: group.name }), group.note && ' · ' + group.note),
      el('div', { className: 'cp-palette' }, ...group.chords.map(c => {
        const { a, nodes } = face(c, p().key);
        // Offered here as a dominant of another chord, so C7 in C pulls toward F, whatever it does in a blues.
        const applied = group.name === 'Secondary dominants' && a.applied, role = applied ? 'Pull' : a.role;
        if (applied) { nodes[0].textContent = applied; nodes[2].textContent = role; }
        return el('button', { type: 'button', className: 'cp-chord cp-degree-' + (a.step + 1), 'aria-label': symbolText(c) + ', ' + nodes[0].textContent + ', ' + role + '. Hear and add.', onclick: () => addChord(c) }, ...nodes);
      })))));
  }
  function cards() {
    $('cp-loop').classList.toggle('cp-loop-empty', !p().chords.length);
    if (!p().chords.length) { $('cp-loop').replaceChildren(el('li', { textContent: 'Your stage is empty. Tap a chord above to start.' })); return; }
    $('cp-loop').replaceChildren(...p().chords.map(({ c, beats }, i) => {
      const { a, nodes } = face(c, p().key);
      const card = el('li', { className: 'cp-card cp-degree-' + (a.step + 1) + (i === at ? ' cp-selected' : '') + (i === playing ? ' cp-playing' : '') },
        el('button', { type: 'button', 'aria-pressed': String(i === at), 'aria-label': 'Chord ' + (i + 1) + ': ' + symbolText(c) + ', ' + a.roman + ', ' + beats + (beats === 1 ? ' beat' : ' beats'), onclick: () => select(i, true) },
          ...nodes.slice(0, 2), el('small', { className: 'cp-beats', textContent: beats + (beats === 1 ? ' beat' : ' beats') })),
        el('span', { className: 'cp-grip', 'aria-hidden': 'true', textContent: '⠿' }));
      card.style.flexGrow = beats;
      draggable(card, i);
      return card;
    }));
  }
  function editor() {
    const x = p().chords[at];
    $('cp-edit').hidden = !x;
    if (!x) return;
    const a = analyse(x.c, p().key);
    $('cp-edit-name').textContent = symbolText(x.c);
    $('cp-edit-job').textContent = [a.roman, a.role, a.applied && a.applied !== 'subV7' && 'works as ' + a.applied, a.outside.length && 'outside the key: ' + a.outside.join(', ')].filter(Boolean).join(' · ');
    fillQualities($('cp-edit-type'), Math.max(levels.now, 2), x.c.q);
    $('cp-edit-bass').replaceChildren(...tones(x.c, { full: true }).map((t, i) => new Option(i ? t.name : 'Root (' + t.name + ')', i ? t.name : '')));
    pick($('cp-edit-bass'), x.c.bass ? noteText(x.c.bass) : '', x.c.bass ? noteText(x.c.bass) : '');
    $('cp-edit-beats').value = String(x.beats);
    $('cp-edit-left').disabled = at === 0;
    $('cp-edit-right').disabled = at === p().chords.length - 1;
    if (!run) deck?.show({ chord: x.c, key: p().key });
  }
  function pictures() {
    $('cp-viz-map').replaceChildren(gravityMap(p(), playing));
    $('cp-viz-voices').replaceChildren(voiceRibbon(p(), heard(), playing));
  }
  function render() {
    const now = p();
    $('cp-loop-key').replaceChildren(...P.tonicsFor(minor()).map(t => new Option(t, plain(t))));
    $('cp-loop-key').value = plain(noteText(now.key.tonic));
    $('cp-loop-mode').value = minor() ? 'minor' : 'major';
    $('cp-loop-style').value = now.style;
    $('cp-instrument').value = now.sound;
    const style = P.STYLES.find(s => s.id === now.style);
    $('cp-style-tip').textContent = style.tip;
    $('cp-loop-undo').disabled = !h.canUndo; $('cp-loop-redo').disabled = !h.canRedo;
    $('cp-loop-play').disabled = $('cp-loop-clear').disabled = !now.chords.length;
    const beats = P.totalBeats(now);
    $('cp-loop-count').textContent = now.chords.length + (now.chords.length === 1 ? ' chord' : ' chords') + ' · ' + beats + ' beats' + (beats % 4 ? '' : ' · ' + beats / 4 + (beats === 4 ? ' bar' : ' bars'));
    document.querySelectorAll('[data-cp-size]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.cpSize) === bigEnough())));
    $('cp-starters').replaceChildren(el('span', { textContent: 'Try a starter:' }), ...STARTERS[now.key.mode].filter(s => s[1] <= levels.now).map(([name, , text]) => el('button', { type: 'button', textContent: name, onclick() {
      const base = P.create({ tonic: minor() ? 'A' : 'C', minor: minor(), chords: text.split(' ').map(t => [t.split(':')[0], Number(t.split(':')[1]) || 4]) });
      at = 0;
      commit({ ...p(), chords: P.setKey(base, p().key.tonic).chords }, name + ' in ' + modeText(p().key) + '. Press Play, then change one chord.');
    } })));
    palettes(); cards(); editor(); pictures();
  }

  /* ---------------------------------------------------------- controls */
  $('cp-loop-style').append(...P.STYLES.map(s => new Option(s.label, s.id)));
  $('cp-instrument').replaceChildren(...P.SOUNDS.map(([id, name]) => new Option(name, id)));
  $('cp-edit-beats').append(...P.BEATS.map(n => new Option(n + (n === 1 ? ' beat' : ' beats'), n)));
  $('cp-loop-tempo').value = h.now.tempo;
  $('cp-loop-bpm').textContent = h.now.tempo + ' BPM';
  const setKey = () => commit(P.setKey(p(), readNote($('cp-loop-key').value), minor()), 'Now in ' + $('cp-loop-key').selectedOptions[0].textContent + '. New notes, same pattern.');
  $('cp-loop-key').onchange = setKey;
  $('cp-loop-mode').onchange = () => {
    const wantMinor = $('cp-loop-mode').value === 'minor', name = noteText(p().key.tonic), list = P.tonicsFor(wantMinor);
    const same = list.includes(name) ? name : list.find(t => readPc(t) === readPc(name));
    commit(P.setKey(p(), same, wantMinor), 'Same home note, now ' + (wantMinor ? 'minor' : 'major') + '. Play it and compare.');
  };
  const readPc = t => { const n = readNote(t); return ([0, 2, 4, 5, 7, 9, 11][n.l] + n.a + 12) % 12; };
  $('cp-loop-style').onchange = () => commit({ ...p(), style: $('cp-loop-style').value }, 'Same chords, new voicing.');
  $('cp-instrument').onchange = () => { h.replace({ ...p(), sound: $('cp-instrument').value }); voicedFor = null; store(); };
  $('cp-loop-tempo').addEventListener('change', store);
  $('cp-loop-play').onclick = () => { if (run) sound.stop(); else start(); };
  $('cp-loop-stop').onclick = () => { sound.stop(); say('Stopped.'); };
  // Undo is for the music. The instrument you are listening on stays as you set it.
  const travel = (go, text) => { const now = p().sound; go(); h.replace({ ...p(), sound: now }); at = Math.min(Math.max(at, 0), p().chords.length - 1); render(); store(); say(text); };
  $('cp-loop-undo').onclick = () => travel(h.undo, 'Undone.');
  $('cp-loop-redo').onclick = () => travel(h.redo, 'Redone.');
  $('cp-loop-clear').onclick = () => { sound.stop(); commit({ ...p(), chords: [] }, 'Cleared. Undo brings it back.'); };
  document.querySelectorAll('[data-cp-size]').forEach(b => { b.onclick = () => { size = Number(b.dataset.cpSize); render(); }; });
  $('cp-type').onsubmit = event => {
    event.preventDefault();
    const box = $('cp-type-in');
    try { if (addChord(parseChord(box.value))) box.value = ''; box.removeAttribute('aria-invalid'); }
    catch (error) { box.setAttribute('aria-invalid', 'true'); say(error.message); }
  };
  const edit = (patch, text) => { commit(P.change(p(), at, patch), text); if (!run && patch.c) hear(at); };
  $('cp-edit-type').onchange = () => { const c = makeChord(p().chords[at].c.root, $('cp-edit-type').value, p().chords[at].c.bass); edit({ c }, 'Now ' + symbolText(c) + ' (' + (CATALOG.find(e => e.q === c.q)?.title || suffixText(c.q)).toLowerCase() + ').'); };
  $('cp-edit-bass').onchange = () => { const old = p().chords[at].c, c = makeChord(old.root, old.q, $('cp-edit-bass').value || null); edit({ c }, 'Now ' + symbolText(c) + '.'); };
  $('cp-edit-beats').onchange = () => edit({ beats: Number($('cp-edit-beats').value) }, symbolText(p().chords[at].c) + ' lasts ' + $('cp-edit-beats').selectedOptions[0].textContent + '.');
  $('cp-edit-left').onclick = () => shift(-1);
  $('cp-edit-right').onclick = () => shift(1);
  $('cp-edit-copy').onclick = () => { const i = at; at = i + 1; if (!commit(P.duplicate(p(), i), 'Copied ' + symbolText(p().chords[i].c) + '.')) at = i; };
  $('cp-edit-remove').onclick = drop;
  $('cp-edit-open').onclick = () => onOpen(p().chords[at].c, p().key);
  $('cp-loop').addEventListener('keydown', e => {
    if (!p().chords.length || e.ctrlKey || e.metaKey) return;
    // Tab can reach a card without choosing it. The keys act on the card that has the focus.
    const card = e.target.closest('li'), by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (card) at = [...$('cp-loop').children].indexOf(card);
    if (by && e.altKey) shift(by);
    else if (by) select(Math.max(0, Math.min(p().chords.length - 1, at + by)), true);
    else if (e.key === 'Delete' || e.key === 'Backspace') drop();
    else return;
    e.preventDefault();
    focusCard();
  });
  $('playground').addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches('input[type="text"], textarea')) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    e.preventDefault();
    const onCard = e.target.closest('#cp-loop');
    (key === 'y' || e.shiftKey ? $('cp-loop-redo') : $('cp-loop-undo')).click();
    if (onCard) focusCard();   // the cards are drawn again, so hand the focus back
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) sound.stop(); });
  window.MusicSongBridge?.addButton($('cp-loop-actions'), () => p().chords.length ? {
    title: 'My progression in ' + modeText(p().key), key: plain(noteText(p().key.tonic)), mode: minor() ? 'minor' : 'major',
    tempo: Number($('cp-loop-tempo').value), chords: P.bars(p()), from: 'Chords & Extended Harmony'
  } : null);
  if (window.HarmonyDeck) deck = window.HarmonyDeck.mount($('cp-loop-deck').appendChild(el('div')),
     { mode: 'inline', instrument: 'piano', own: true });
  levels.onChange(render);
  render();
  return {
    add: c => addChord(c, true),
    useKey(key) {
      const m = key.mode === 5;
      let next = p();
      // Home note first, then major or minor, so the chords already there travel with the key.
      if (m !== minor()) next = P.setKey(next, P.tonicsFor(m).includes(noteText(next.key.tonic)) ? next.key.tonic : m ? 'A' : 'C', m);
      commit(P.setKey(next, key.tonic, m), 'Now in ' + modeText(makeKey(key.tonic, key.mode)) + '.');
    }
  };
}

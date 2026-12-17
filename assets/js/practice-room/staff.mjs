import { cardMidi } from './core.mjs';

const durations = new Map([[.5, '8'], [1, '4'], [1.5, '4.'], [2, '2'], [4, '1']]);
const chromatic = 'C C# D D# E F F# G G# A A# B'.split(' ');

export function measures(card) {
  const bars = [];
  let beat = 0;
  cardMidi(card).forEach((midi, i) => {
    // Guitar is written one octave above sounding pitch. Sax cards already use written notes.
    const pitch = card.keys?.[i] ?? card.notes?.[i].note ?? chromatic[midi % 12] + Math.floor(midi / 12);
    const length = card.beats?.[i] ?? card.beatsPerNote ?? 1;
    if (!beat) bars.push({ from: i, tokens: [] });
    const bar = bars.at(-1);
    bar.tokens.push(pitch + '/' + durations.get(length));
    bar.to = i + 1;
    beat = (beat + length) % 4;
  });
  return bars;
}

export function practiceStaff(card, el, saved, onSelect, onNote) {
  const bars = measures(card);
  if (!bars.length || !window.ScoreEngine || !window.MusicNotation) return null;
  const notation = window.MusicNotation;
  const engine = window.ScoreEngine;
  const paper = el('div', { class: 'pr-paper', tabindex: '0', role: 'region', 'aria-label': card.title + ' sheet music' });
  const controls = el('div', { class: 'pr-reading' });
  const choices = el('div', { class: 'pr-reading', role: 'group', 'aria-label': 'Choose measures to play' });
  const root = el('div', { class: 'pr-staff' }, controls, paper, choices);
  const guided = card.move === 'chunk';
  let selected = bars[saved?.measure] || saved?.measure === -1 ? saved.measure : guided ? -2 : -1;
  let fingers = saved?.fingers !== false;
  let active = -1;
  let events = [];
  function mark(i) {
    active = i;
    paper.querySelector('.pr-current')?.classList.remove('pr-current');
    const note = events[i];
    if (!note) return;
    note.classList.add('pr-current');
    const rect = note.getBoundingClientRect();
    const frame = paper.getBoundingClientRect();
    if (rect.right > frame.right - 12 || rect.left < frame.left + 12)
      paper.scrollLeft += rect.left - frame.left - frame.width / 3;
  }
  function select(index) {
    selected = index;
    [...choices.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i - (guided ? 2 : 1) === index)));
    paper.querySelectorAll('.se-measure').forEach(rect => rect.classList.toggle('pr-selected', Number(rect.dataset.measure) === index));
  }
  function draw() {
    const model = engine.prepare({
      id: 'practice-' + card.id, time: '4/4', justifyLast: true,
      staves: [{ clef: 'treble', notes: bars.map(bar => bar.tokens.join(' ')).join(' | ') }],
      fingerings: fingers ? [card.fingers || (card.inst === 'violin' ? card.notes.map(n => n.label) : [])] : []
    });
    engine.analyse(model);
    const layout = engine.engrave(model, Math.max(560, 130 + 50 * cardMidi(card).length));
    paper.innerHTML = `<svg class="se-score" data-contrast-guard-skip viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}">${layout.svg}</svg>`;
    events = [...paper.querySelectorAll('.se-ev')];
    events.forEach(node => {
      const i = Number(node.dataset.i);
      node.onclick = () => onNote(i);
    });
    paper.querySelectorAll('.se-measure').forEach(rect => {
      rect.onclick = () => choose(Number(rect.dataset.measure));
    });
    select(selected);
    mark(active);
  }
  function choose(index) {
    select(index);
    onSelect();
    if (index >= 0) mark(bars[index].from);
  }
  function button(host, title, pressed, action) {
    const btn = el('button', { type: 'button', 'aria-pressed': String(pressed), text: title });
    btn.onclick = () => btn.setAttribute('aria-pressed', String(action()));
    host.append(btn);
  }
  for (const [key, label] of [['pitchNames', 'Names'], ['noteColors', 'Colors']]) {
    button(controls, label, notation.preferences[key], () => {
      notation.setPreferences({ [key]: !notation.preferences[key] });
      draw();
      return notation.preferences[key];
    });
  }
  button(controls, 'Fingerings', fingers, () => { fingers = !fingers; draw(); return fingers; });
  if (bars.length > 1 || guided) {
    [...(guided ? ['Guided part'] : []), 'All measures', ...bars.map((_, i) => 'Bar ' + (i + 1))].forEach((title, i) =>
      button(choices, title, selected === i - (guided ? 2 : 1), () => { choose(i - (guided ? 2 : 1)); return true; }));
  }
  draw();
  return { root, mark, range: () => selected === -2 ? null : selected === -1 ? [0, bars.at(-1).to] : [bars[selected].from, bars[selected].to],
    settings: () => ({ measure: selected, fingers }) };
}

// "Listen to one part": hear the melody, the bass, a section or a single line on its own, in front of the rest, or left out to play yourself.
// What belongs to each part comes from parts.mjs; the player does the sound, this file the buttons and the faded notes.
import { partsOf, levelFor } from './parts.mjs';
import { barNumber } from './model.mjs';

const MODES = [['alone', 'On its own'], ['front', 'In front'], ['without', 'Leave it out']];
const KINDS = [['role', 'Layers'], ['section', 'Sections'], ['line', 'Single lines']];
const MANY = 8;

// api: { goTo(beat, bar), beat(), focus(level | null), reset() } — reset clears the staff checkboxes, so two controls never fight.
export function installParts(fig, box, before, model, motifs, api, el) {
  const found = partsOf(model, motifs); if (!found) return null;
  const { parts } = found, panel = el('div', { class: 'se-parts' }), events = [];
  model.staves.forEach(st => st.bars.forEach((bar, bi) => bar.events.forEach(ev => { if (ev.kind === 'note' && ev.pitches?.length) events.push({ ev, bi, roles: found.eventRoles(ev) }); })));
  events.sort((a, b) => a.ev.abs - b.ev.abs);
  const byIndex = new Map();
  let chosen = null, mode = 'alone', entries = [], resting = null;

  const button = (text, act) => { const b = el('button', { type: 'button', class: 'se-listen-button', 'aria-pressed': 'false' }, text); b.addEventListener('click', act); return b; };
  const chips = new Map(), pickers = [], every = button('Everything', () => choose(null));
  panel.append(el('strong', {}, 'Listen to one part'));
  let first = true;
  KINDS.forEach(([kind, name]) => {
    const list = parts.filter(p => p.kind === kind); if (!list.length && !first) return;
    const row = el('div', { class: 'se-part-choices', role: 'group', 'aria-label': name });
    row.append(el('span', { class: 'se-part-kind' }, name));
    if (first) { row.append(every); first = false; if (!list.length) row.querySelector('.se-part-kind').textContent = 'All'; }
    if (list.length <= MANY) list.forEach(p => { const b = button(p.label, () => choose(p === chosen ? null : p)); chips.set(p, b); row.append(b); });
    else {
      const pick = el('select', { class: 'se-part-pick', 'aria-label': 'Listen to a single line' });
      pick.append(el('option', { value: '' }, 'Choose a line…'), ...list.map(p => el('option', { value: p.id }, p.label)));
      pick.addEventListener('change', () => choose(parts.find(p => p.id === pick.value) || null));
      pickers.push(pick); row.append(pick);
    }
    panel.append(row);
  });
  const how = el('div', { class: 'se-part-choices', role: 'group', 'aria-label': 'How to hear it' }), modes = MODES.map(([id, label]) => { const b = button(label, () => { mode = id; apply(); }); how.append(b); return [id, b]; });
  how.prepend(el('span', { class: 'se-part-kind' }, 'Hear it'));
  // The same choice inside Score settings, for full screen, where this panel is out of sight.
  const twin = api.settings && el('select', { class: 'se-part-pick' });
  if (twin) {
    twin.append(el('option', { value: '' }, 'Everything'), ...parts.map(p => el('option', { value: p.id }, p.label)));
    twin.addEventListener('change', () => choose(parts.find(p => p.id === twin.value) || null));
    const label = el('label', { class: 'se-part-twin' }); label.append(el('span', {}, 'Listen to'), twin); api.settings.querySelector('legend').after(label);
  }
  const says = el('span', { role: 'status' }), jump = button('Next entrance ›', () => { const t = nextFrom(api.beat()); if (t) { api.goTo(t.ev.abs, t.bi); at(t.ev.abs); } });
  jump.removeAttribute('aria-pressed');
  const foot = el('div', { class: 'se-part-now' }); foot.append(says, jump); panel.append(how, foot);

  const inside = x => chosen && [...x.roles].some(r => chosen.has(x.ev.staff, x.ev.voice, r));
  // Entrances: the first note after at least a bar's rest.
  const nextFrom = beat => entries.find(x => x.ev.abs > beat + 0.02) || entries[0];
  const name = () => (chosen.kind !== 'line' && !/[A-Z]/.test(chosen.label.slice(1)) ? 'the ' + chosen.label.toLowerCase() : chosen.label);
  function tell() {
    if (!chosen) says.textContent = 'You are hearing every part.';
    else if (resting) says.textContent = chosen.label + ': resting' + (resting.next ? ' until ' + place(resting.next.bi) + '.' : ' to the end.');
    else says.textContent = mode === 'alone' ? 'Hearing only ' + name() + '.' : mode === 'front' ? 'Hearing ' + name() + ' in front, the rest quietly behind.' : 'Everything except ' + name() + '. Play or sing that part yourself.';
  }
  const place = bi => { const n = barNumber(model, bi); return n === 0 ? 'the pickup' : 'bar ' + n; };

  function choose(part) { chosen = part; apply(); }
  function apply() {
    resting = null; entries = [];
    if (chosen) {
      let end = -Infinity;
      events.forEach(x => { if (!inside(x)) return; if (x.ev.abs - end >= model.barMeta[x.bi].ts.len - 0.02) entries.push(x); end = Math.max(end, x.ev.abs + x.ev.dur); });
      api.reset();
    }
    api.focus(chosen && ((staff, voice, role) => levelFor(mode, chosen, chosen.has(staff, voice, role))));
    every.setAttribute('aria-pressed', String(!chosen)); chips.forEach((b, p) => b.setAttribute('aria-pressed', String(p === chosen)));
    pickers.forEach(s => { s.value = chosen && [...s.options].some(o => o.value === chosen.id) ? chosen.id : ''; s.classList.toggle('is-on', !!s.value); });
    if (twin) twin.value = chosen ? chosen.id : '';
    modes.forEach(([id, b]) => { b.setAttribute('aria-pressed', String(!!chosen && id === mode)); });
    how.hidden = !chosen; jump.hidden = entries.length < 2;
    paint(); at(api.beat()); tell();
  }
  const level = ev => { const x = byIndex.get(ev); return !chosen || !x ? 1 : Math.max(...[...x.roles].map(r => levelFor(mode, chosen, chosen.has(ev.staff, ev.voice, r)))); };
  events.forEach(x => byIndex.set(x.ev, x));

  // Notes outside the part fade in the score; what is left out stays dark, because that is the part to read.
  function paint() {
    const svg = fig.querySelector('.se-score'); if (!svg) return;
    svg.classList.toggle('has-part', !!chosen);
    const on = new Set(events.filter(inside).map(x => String(x.ev.i)));
    svg.querySelectorAll('.se-ev').forEach(n => n.classList.toggle('is-part', on.has(n.dataset.i)));
  }
  function at(beat) {
    if (!chosen) return;
    let was = resting; resting = null;
    // In a long rest, say so: silence should never look like a fault.
    let last = null, next = null;
    for (const x of entries) { if (x.ev.abs <= beat + 0.02) last = x; else { next = x; break; } }
    const stop = next ? next.ev.abs : Infinity;
    if (!last || !events.some(x => x.ev.abs < stop - 0.02 && x.ev.abs + x.ev.dur > beat + 0.02 && inside(x))) resting = { next };
    if (!!was !== !!resting || was?.next !== resting?.next) tell();
  }
  let seen = -1;
  fig.addEventListener('score:draw', paint);
  box.insertBefore(panel, before); apply();
  return {
    found, parts, level, choose, clear() { if (chosen) choose(null); }, get chosen() { return chosen; },
    at(beat) { const step = Math.floor(beat * 2); if (step !== seen) { seen = step; at(beat); } }
  };
}

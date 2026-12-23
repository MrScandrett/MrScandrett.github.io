/* rosetta3d/quest-editor.mjs: the "Hearts and bag" card of the Build panel, and the goal fields under Selected.
 *
 *   const quest = createQuestEditor({ later, scene, commit, attempt });  quest.refresh();
 *   quest.goal(scene, zone, set) → fields for one goal; set(fields) saves them
 */
import { ICONS, LOSE, MAX_HEARTS, loops } from './quest.mjs';
import { refocus } from './panel-edits.mjs';
import { goalsOf } from './rules.mjs';
import { addItem, nameOf, patchItem, removeItem, setHealth } from './scene-edit.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

export function createQuestEditor({ later, scene, commit, attempt, redraw }) {
  let was = {}, focusNext = null;
  const word = (label, input) => el('label', { className: 'gs-word' }, el('span', { textContent: label }), input);
  const number = (label, value, set, { min, max, step = 1 }) => {
    const input = el('input', { type: 'number', value, min, max, step, inputMode: 'decimal' });
    input.addEventListener('change', () => { const n = Number(input.value); if (input.value.trim() === '' || !Number.isFinite(n)) { refresh(true); redraw(); return; } later(() => set(Math.min(max, Math.max(min, n)))); });
    return el('label', { className: 'gs-num' }, el('span', { textContent: label }), input);
  };
  const pick = (options, value, set) => { const s = el('select'); s.append(...options.map(([v, t]) => new Option(t, v))); s.value = value; s.addEventListener('change', () => later(() => set(s.value))); return s; };

  $('gs-health').addEventListener('change', () => attempt(() => commit(setHealth(scene(), $('gs-health').checked ? {} : null))));
  $('gs-add-item').addEventListener('click', () => attempt(() => { const made = addItem(scene()); focusNext = made.id; commit(made.scene); }));

  function item(t) {
    const li = el('li', {}), name = el('input', { type: 'text', value: t.name, maxLength: 24, autocomplete: 'off' }), gone = el('button', { type: 'button', textContent: '✕', ariaLabel: `Delete the item ${t.name}`, title: `Delete the item ${t.name}` }); li.dataset.item = t.id;
    name.addEventListener('change', () => later(() => commit(patchItem(scene(), t.id, { name: name.value })))); gone.addEventListener('click', () => attempt(() => commit(removeItem(scene(), t.id))));
    li.append(el('label', { className: 'gs-num' }, el('span', { textContent: 'Picture' }), pick(Object.entries(ICONS).map(([v, label]) => [v, `${v} ${label}`]), t.icon, (icon) => commit(patchItem(scene(), t.id, { icon })))), el('label', { className: 'gs-num' }, el('span', { textContent: 'Name' }), name), gone);
    return li;
  }
  function refresh(force = false) {
    const s = scene(); if (!force && was.health === s.health && was.items === s.items && was.on) return; was = { health: s.health, items: s.items, on: true };
    const h = s.health, set = (fields) => commit(setHealth(scene(), fields)), box = $('gs-health-set'), fields = (n) => [...n.querySelectorAll('button, input, select, textarea, summary')];
    $('gs-health').checked = !!h;
    for (const [host, kids] of [[box, h ? [
      el('div', { className: 'gs-line' }, number('Hearts', h.hearts, (v) => set({ hearts: v }), { min: 1, max: MAX_HEARTS }), number('Fall per heart (m)', h.fall, (v) => set({ fall: v }), { min: 0, max: 100, step: 0.5 }), number('Safe after a hit (s)', h.safe, (v) => set({ safe: v }), { min: 0.5, max: 10, step: 0.5 })),
      word('No hearts', pick(Object.entries(LOSE), h.lose, (lose) => set({ lose }))),
      el('p', { className: 'gs-help', textContent: h.fall ? `A fall of ${h.fall} m costs one heart, ${h.fall * 2} m costs two. Put 0 for harmless falls.` : 'Falls are harmless. Falling out of the level still costs a heart.' })] : []], [$('gs-items'), (s.items || []).map(item)]]) {
      const at = fields(host).indexOf(document.activeElement); host.replaceChildren(...kids); if (at >= 0) refocus(host, at);
    }
    if (focusNext) { const input = $('gs-items').querySelector(`[data-item="${focusNext}"] input`); focusNext = null; input?.focus(); input?.select(); }
  }

  /* When a goal is finished, what comes before it, and whether it can be skipped. */
  function goal(s, z, set) {
    const ways = [['', 'The player gets there'], ['@count', 'A variable gets high enough'], ['@rule', 'A rule says so'], ...s.objects.filter((o) => o.physics).map((o) => [o.id, `${nameOf(s, o.id)} gets there`])];
    const out = [word('Done when', pick(ways, z.by || '', (v) => set({ by: v || undefined, count: v === '@count' ? { var: s.vars?.[0]?.id || '', value: 5 } : undefined })))];
    if (z.by === '@count') {
      out.push(s.vars?.length ? el('div', { className: 'gs-line-plain' }, el('label', { className: 'gs-num' }, el('span', { textContent: 'Variable' }), pick([['', 'choose…'], ...s.vars.map((v) => [v.id, v.name])], z.count.var, (v) => set({ count: { ...z.count, var: v } }))), number('Reaches', z.count.value, (v) => set({ count: { ...z.count, value: v } }), { min: -1e6, max: 1e6 }))
        : el('p', { className: 'gs-help', textContent: 'There are no variables yet. Add a coin, or make one under Rules.' }));
    }
    const others = goalsOf(s).filter((o) => o.id !== z.id && !loops(s.zones, z.id, o.id));
    if (others.length || z.after) out.push(word('Comes after', pick([['', 'nothing: open from the start'], ...others.map((o) => [o.id, o.label])], z.after || '', (v) => set({ after: v || undefined }))));
    const bonus = el('input', { type: 'checkbox', checked: !!z.bonus }); bonus.addEventListener('change', () => attempt(() => set({ bonus: bonus.checked || undefined })));
    out.push(el('label', { className: 'gs-check' }, bonus, el('span', {}, 'Bonus', el('small', { textContent: 'Not needed to finish the level' }))));
    return out;
  }
  return { refresh, goal };
}

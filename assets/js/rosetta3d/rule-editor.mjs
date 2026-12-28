/* rosetta3d/rule-editor.mjs: the Rules and Variables parts of the Build panel, made from the lists of blocks in rules.mjs.
 *
 *   const rules = createRuleEditor({ scene, commit, attempt, chosen, show });  rules.refresh();
 *
 * A rule is a card. Closed, it reads as a sentence; open, each When / If / Do / Otherwise block has a menu for what it is and
 * one field for each thing it needs. Every change is a commit(), so undo and autosave cover rules like everything else.
 */
import { refocus } from './panel-edits.mjs';
import { DO, IF, MAX_STEPS, OPS, WHEN, canBeIt, emptySlots, goalsOf, makeStep, phrases } from './rules.mjs';
import { addItem, addRule, addVar, copyRule, nameOf, patchRule, patchVar, removeRule, removeVar, ruleThings } from './scene-edit.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const BLOCKS = { when: WHEN, if: IF, do: DO, else: DO };
const TITLES = { when: 'When', if: 'If', do: 'Do', else: 'Otherwise' };

export function createRuleEditor({ later, scene, commit, attempt, chosen, show, redraw = () => {} }) {
  let open = null, was = {}, focusNext = null;

  const button = (text, label, fn, more = {}) => { const b = el('button', { type: 'button', textContent: text, ariaLabel: label, title: label, ...more }); b.addEventListener('click', () => attempt(fn)); return b; };

  /* ── Menus of things, areas and variables ────────────────────────── */
  function choose(value, label, fill, apply) {
    const pick = el('select', { ariaLabel: label });
    pick.append(new Option('choose…', '')); fill(pick);
    pick.value = value; if (pick.selectedIndex < 0) pick.value = '';
    pick.classList.toggle('gs-empty', !value); pick.addEventListener('change', () => later(() => apply(pick.value)));
    return pick;
  }
  const shelf = (pick, label, options) => { if (options.length) { const g = el('optgroup', { label }); g.append(...options.map(([v, t]) => new Option(t, v))); pick.append(g); } };
  const uniq = (list) => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const folk = (s) => (s.people || []).map((p) => [p.id, p.name]);
  function fillThings(s, rule, part, body) {
    return (pick) => {
      if (part !== 'when' && rule.when && canBeIt(rule)) pick.append(new Option(`it: what was ${rule.when.type === 'touch' ? 'touched' : 'used'}`, '@it'));
      const mine = chosen().filter((id) => s.objects.some((o) => o.id === id)), group = s.objects.find((o) => o.id === mine[0])?.group, one = mine.length === 1 ? mine[0] : mine.length && s.objects.filter((o) => o.group === group).length === mine.length ? `&${group}` : null;
      if (one) shelf(pick, 'Selected now', [[one, one[0] === '&' ? group : nameOf(s, one)]]);
      shelf(pick, 'Everything with a tag', uniq([...s.objects, ...(body ? s.people || [] : [])].map((o) => o.tag)).map((t) => [`#${t}`, `any “${t}”`]));
      if (body) shelf(pick, 'People', folk(s));
      shelf(pick, 'Groups', uniq(s.objects.map((o) => o.group)).map((g) => [`&${g}`, g]));
      shelf(pick, 'Single things', s.objects.map((o) => [o.id, o.group ? `${o.group}: ${nameOf(s, o.id)}` : nameOf(s, o.id)]));
    };
  }
  const areas = (s) => s.zones.filter((z) => z.area).map((z) => [z.id, z.label]), goals = (s) => goalsOf(s).map((z) => [z.id, z.label]);

  /* One field of one block. */
  function field([kind, label, , more = {}], value, set, s, rule, part) {
    const wrap = (input, wide) => el('label', { className: `gs-num${wide ? ' gs-wide' : ''}` }, el('span', { textContent: label }), input);
    if (kind === 'thing' || kind === 'body') return wrap(choose(value, label, fillThings(s, rule, part, kind === 'body'), set), true);
    if (kind === 'person') return wrap(choose(value, label, (p) => p.append(...folk(s).map(([v, t]) => new Option(t, v))), set), true);
    if (kind === 'mind') return wrap(choose(value, label, (p) => { for (const o of s.people || []) shelf(p, o.name, o.states.map((x) => [`${o.id}/${x.id}`, `${o.name}: ${x.name}`])); }, set), true);
    if (kind === 'who') return wrap(choose(value, label, (p) => { p.append(new Option('the player', '@player'), new Option('anyone or anything', '@any')); shelf(p, 'People', folk(s)); shelf(p, 'Loose things', s.objects.filter((o) => o.physics).map((o) => [o.id, nameOf(s, o.id)])); }, set), true);
    if (kind === 'zone' || kind === 'place') return wrap(choose(value, label, (p) => { if (kind === 'place') p.append(new Option('the start', '@start'), new Option('the last checkpoint', '@checkpoint')); shelf(p, 'Areas', areas(s)); shelf(p, 'Goals', goals(s)); }, set), true);
    if (kind === 'goal') return wrap(choose(value, label, (p) => p.append(...goals(s).map(([v, t]) => new Option(t, v))), set), true);
    if (kind === 'var') return wrap(choose(value, label, (p) => { p.append(...(s.vars || []).map((v) => new Option(v.name, v.id)), new Option('＋ new variable…', '+')); }, (v) => {
      if (v !== '+') { set(v); return; }
      const made = addVar(scene()); focusNext = () => $('gs-vars').querySelector(`[data-var="${made.id}"] input`); set(made.id, made.scene); refresh();
    }), true);
    if (kind === 'item') return wrap(choose(value, label, (p) => { p.append(...(s.items || []).map((t) => new Option(`${t.icon} ${t.name}`, t.id)), new Option('＋ new item…', '+')); }, (v) => {
      if (v !== '+') { set(v); return; }
      const made = addItem(scene()); focusNext = () => $('gs-items').querySelector(`[data-item="${made.id}"] input`); set(made.id, made.scene); refresh();
    }), true);
    if (kind === 'pick') { const pick = el('select'); pick.append(...Object.entries(more.options).map(([v, t]) => new Option(t, v))); pick.value = value; pick.addEventListener('change', () => later(() => set(pick.value))); return wrap(pick, true); }
    if (kind === 'op' || kind === 'on') {
      const pick = el('select'); pick.append(...(kind === 'op' ? Object.entries(OPS).map(([v, o]) => new Option(o.label, v)) : [new Option(more.yes, 'yes'), new Option(more.no, 'no')]));
      pick.value = kind === 'op' ? value : value ? 'yes' : 'no'; pick.addEventListener('change', () => later(() => set(kind === 'op' ? pick.value : pick.value === 'yes'))); return wrap(pick);
    }
    if (kind === 'text') { const input = el(more.long ? 'textarea' : 'input', { value, maxLength: more.max, ...(more.long ? { rows: 2 } : { type: 'text', autocomplete: 'off' }) }); input.addEventListener('change', () => later(() => set(input.value.trim() || value))); return wrap(input, true); }
    const number = (v, name, apply, { min = -200, max = 200, step = 0.1 } = {}) => {
      const input = el('input', { type: 'number', value: Math.round(v * 100) / 100, min, max, step, inputMode: 'decimal' });
      input.addEventListener('change', () => { const n = Number(input.value); if (input.value.trim() === '' || !Number.isFinite(n)) { refresh(true); redraw(); return; } later(() => apply(Math.min(max, Math.max(min, n)))); });
      return el('label', { className: 'gs-num' }, el('span', { textContent: name }), input);
    };
    if (kind === 'by') { const f = el('fieldset', { className: 'gs-line gs-wide' }, el('legend', { textContent: 'Slides by (m)' })); f.append(...['X', 'Y up', 'Z'].map((n, i) => number(value[i], n, (v) => set(value.map((o, k) => (k === i ? v : o)))))); return f; }
    return number(value, label, set, more);
  }

  /* ── One rule ────────────────────────────────────────────────────── */
  /* `put(part's new value, scene to start from)` saves it: into a rule, or into an answer of a conversation. */
  const intoRule = (rule, part) => (next, from) => commit(patchRule(from || scene(), rule.id, { [part]: next }));
  function block(s, rule, part, step, i, put) {
    const list = part === 'when' ? null : rule[part], change = (next, from) => put(list ? list.map((x, k) => (k === i ? next : x)) : next, from);
    const kind = el('select', { ariaLabel: `${TITLES[part]}${list ? ` ${i + 1}` : ''}` }); kind.append(...Object.entries(BLOCKS[part]).map(([id, b]) => new Option(b.label, id))); kind.value = step.type;
    // What fits in the new block is kept: switching "touches" to "uses" keeps the door.
    kind.addEventListener('change', () => later(() => { const next = makeStep(part, kind.value), specs = BLOCKS[part][kind.value].fields, old = BLOCKS[part][step.type].fields, sort = (k) => (k === 'body' ? 'thing' : k); for (const k of Object.keys(specs)) if (old[k] && sort(old[k][0]) === sort(specs[k][0])) next[k] = step[k]; change(next); }));
    const top = el('div', { className: 'gs-block-top' }, kind);
    if (list) {
      if (list.length > 1) top.append(button('↑', `Move step ${i + 1} up`, () => { const next = [...list]; next.splice(i - 1, 0, ...next.splice(i, 1)); put(next); }, { disabled: i === 0 }));
      top.append(button('✕', `Remove step ${i + 1}`, () => put(list.filter((x, k) => k !== i))));
    }
    const fields = Object.entries(BLOCKS[part][step.type].fields).map(([k, spec]) => field(spec, step[k], (v, from) => change({ ...step, [k]: v }, from), s, rule, part)), body = el('div', { className: 'gs-line' }, ...fields);
    return el('div', { className: 'gs-block' }, top, ...(fields.length ? [body] : []));
  }
  function section(s, rule, part, put = intoRule(rule, part), title = TITLES[part]) {
    const list = rule[part] || [], box = el('div', { className: `gs-part gs-part-${part}`, role: 'group', ariaLabel: title }, el('b', { textContent: title }));
    if (part === 'when') box.append(block(s, rule, part, rule.when, 0, put));
    else {
      box.append(...list.map((step, i) => block(s, rule, part, step, i, put)));
      const first = { if: 'var', do: 'say', else: 'say' }[part], text = { if: list.length ? '＋ and…' : '＋ add a test', do: '＋ add a step', else: '＋ add a step' }[part];
      box.append(button(text, `Add to “${title}”`, () => put([...list, makeStep(part, first)]), { className: 'gs-plus', disabled: list.length >= MAX_STEPS }));
    }
    return box;
  }
  // Stage 5 — use ordinary rules so undo, project saves and export all work unchanged.
  function starter(kind) {
    let s = scene(), fields;
    const say = text => ({ type: 'say', text });
    if (kind === 'count') {
      const counter = addVar(s, 'Ticks');
      s = counter.scene;
      fields = { name: 'Count to three', when: { type: 'every', seconds: 1 },
        if: [{ type: 'var', var: counter.id, op: 'atMost', value: 2 }],
        do: [{ type: 'add', var: counter.id, by: 1 }] };
      // A second, one-shot rule announces the result without repeating the message.
      const finish = addRule(s);
      s = patchRule(finish.scene, finish.id, { name: 'Celebrate at three', when: { type: 'every', seconds: 1 },
        if: [{ type: 'var', var: counter.id, op: 'atLeast', value: 3 }], once: true, do: [say('Three ticks!')] });
    } else if (kind === 'gate') {
      const goal = goalsOf(s).find(z => chosen().includes(z.id)) || goalsOf(s)[0];
      if (!goal) throw new Error('Add a goal first, then try the goal check.');
      fields = { name: 'Check the goal', when: { type: 'every', seconds: 5 },
        if: [{ type: 'goal', zone: goal.id, on: true }], do: [say('Goal reached!')],
        else: [say('Goal still open · ' + goal.label)], once: true };
    } else if (kind === 'lift') {
      const part = s.objects.find(o => chosen().includes(o.id) && !o.physics && !o.motion && o.id !== 'ground');
      if (!part) throw new Error('Select a stationary block first.');
      fields = { name: 'Touch to lift', when: { type: 'touch', thing: part.id, again: 0 },
        do: [{ type: 'slide', thing: part.id, by: [0, 3, 0], seconds: 1 }, { type: 'wait', seconds: 3 },
          { type: 'back', thing: part.id, seconds: 1 }] };
    } else fields = { name: 'Ready, set, go', when: { type: 'start' },
      do: [say('Ready?'), { type: 'wait', seconds: 2 }, say('Go!')] };
    const made = addRule(s);
    open = made.id;
    focusNext = () => $('gs-rules').querySelector('.gs-flow button');
    commit(patchRule(made.scene, made.id, fields));
  }
  const starters = el('div', { className: 'gs-starters' });
  for (const [key, label] of [['intro','Ready, set, go'], ['count','Count to three'], ['gate','Check a goal'], ['lift','Touch to lift']])
    starters.append(button(label, label, () => starter(key)));
  $('gs-rules-help').after(el('details', { className: 'gs-recipes' },
    el('summary', { textContent: 'Starter scripts' }),
    el('p', { className: 'gs-help', textContent: 'Pick a script. Tap a step to edit it. Press Play and open Event log to see what happened.' }), starters));

  function flow(s, rule, li) {
    const map = el('div', { className: 'gs-flow', role: 'group', ariaLabel: 'Script flow' });
    for (const part of ['when', 'if', 'do', 'else']) {
      const steps = part === 'when' ? [rule.when] : rule[part] || [];
      const lane = el('div', { className: 'gs-lane gs-lane-' + part });
      const jump = index => {
        const group = li.querySelector('.gs-part-' + part);
        const target = group?.querySelectorAll('.gs-block')[index]?.querySelector('select') || group?.querySelector('.gs-plus');
        target?.focus();
        target?.scrollIntoView({block:'nearest'});
      };
      if (!steps.length && part === 'else' && !rule.if?.length) continue;
      if (!steps.length) lane.append(button('+ ' + TITLES[part], 'Edit ' + TITLES[part], () => jump(0)));
      steps.forEach((step, i) => {
        const label = part === 'when' ? 'When' : part === 'if' ? (i ? 'And' : 'If') :
          part === 'do' ? (rule.if?.length ? 'Yes' : 'Do') : 'No';
        const words = phrases(s, part === 'when' ? rule : { ...rule, [part]: [step] })[part];
        const text = label + (steps.length > 1 ? ' ' + (i + 1) : '') + ' · ' + words;
        lane.append(button(text, text, () => jump(i)));
      });
      map.append(lane);
    }
    return map;
  }
  function card(s, rule) {
    const p = phrases(s, rule), mine = open === rule.id, li = el('li', { className: `gs-rule${rule.off ? ' gs-off' : ''}` }); li.dataset.rule = rule.id;
    const line = (word, text) => el('span', {}, el('b', { textContent: `${word} ` }), text);
    const head = el('button', { type: 'button', className: 'gs-rule-head', ariaExpanded: String(mine) });
    if (rule.name) head.append(el('strong', { textContent: rule.name }));
    if (!mine || !rule.name) head.append(...(mine ? [line('When', `${p.when}…`)] : [line('When', p.when), ...(p.if ? [line('if', p.if)] : []), line('do', p.do), ...(p.else ? [line('otherwise', p.else)] : [])]));
    if (emptySlots(rule).length) head.append(el('span', { className: 'gs-slot', textContent: 'Has an empty slot' }));
    head.addEventListener('click', () => { open = mine ? null : rule.id; refresh(true); focusNext = null; $('gs-rules').querySelector(`[data-rule="${rule.id}"] .gs-rule-head`)?.focus(); });
    li.append(head); if (!mine) return li; li.append(flow(s, rule, li));
    const name = el('input', { type: 'text', value: rule.name || '', maxLength: 60, autocomplete: 'off', placeholder: 'Give it a name' }); name.addEventListener('change', () => later(() => commit(patchRule(scene(), rule.id, { name: name.value.trim() }))));
    const tick = (label, on, key) => { const input = el('input', { type: 'checkbox', checked: on }); input.addEventListener('change', () => attempt(() => commit(patchRule(scene(), rule.id, { [key]: input.checked === (key !== 'off') })))); return el('label', { className: 'gs-check' }, input, el('span', { textContent: label })); };
    li.append(el('div', { className: 'gs-rule-body' }, el('label', { className: 'gs-word' }, el('span', { textContent: 'Name' }), name),
      ...['when', 'if', 'do', ...(rule.if || rule.else ? ['else'] : [])].map((part) => section(s, rule, part)),
      tick('Only once each game', !!rule.once, 'once'), tick('Switched on', !rule.off, 'off'),
      el('div', { className: 'gs-row gs-small' }, button('Show', 'Select the things this rule is about', () => show(ruleThings(scene(), rule))), button('Copy', 'Copy this rule', () => { const made = copyRule(scene(), rule.id); open = made.id; commit(made.scene); }), button('Delete', 'Delete this rule', () => { open = null; commit(removeRule(scene(), rule.id)); }))));
    return li;
  }

  function variable(v) {
    const li = el('li', {}); li.dataset.var = v.id;
    const name = el('input', { type: 'text', value: v.name, maxLength: 24, autocomplete: 'off' }), start = el('input', { type: 'number', value: v.start, step: 1 }), seen = el('input', { type: 'checkbox', checked: v.show });
    name.addEventListener('change', () => later(() => commit(patchVar(scene(), v.id, { name: name.value })))); start.addEventListener('change', () => later(() => commit(patchVar(scene(), v.id, { start: Math.min(1e6, Math.max(-1e6, Number(start.value) || 0)) }))));
    seen.addEventListener('change', () => attempt(() => commit(patchVar(scene(), v.id, { show: seen.checked }))));
    li.append(el('label', { className: 'gs-num' }, el('span', { textContent: 'Name' }), name), el('label', { className: 'gs-num' }, el('span', { textContent: 'Starts at' }), start), button('✕', `Delete the variable ${v.name}`, () => commit(removeVar(scene(), v.id))),
      el('label', { className: 'gs-check' }, seen, el('span', { textContent: 'Show on the screen' })));
    return li;
  }

  $('gs-add-rule').addEventListener('click', () => attempt(() => {
    const s = scene(), ids = chosen(), objects = ids.filter((id) => s.objects.some((o) => o.id === id)), group = objects.length > 1 && s.objects.find((o) => o.id === objects[0]).group;
    const made = addRule(s, ids.length === 1 ? (objects.length || [...s.zones, ...(s.people || [])].some((z) => z.id === ids[0]) ? ids[0] : '') : group && objects.every((id) => s.objects.find((o) => o.id === id).group === group) ? `&${group}` : '');
    open = made.id; focusNext = () => $('gs-rules').querySelector(`[data-rule="${made.id}"] .gs-part-when select`); commit(made.scene);
  }));
  $('gs-add-var').addEventListener('click', () => attempt(() => { const made = addVar(scene()); focusNext = () => $('gs-vars').querySelector(`[data-var="${made.id}"] input`); commit(made.scene); }));

  /* Drawn again only when something it shows has changed; the cursor goes back to the field it was in. */
  function refresh(force = false) {
    const s = scene(), pick = chosen().join();
    if (!force && was.rules === s.rules && was.vars === s.vars && was.objects === s.objects && was.zones === s.zones && was.people === s.people && was.items === s.items && was.pick === pick) return;
    was = { rules: s.rules, vars: s.vars, objects: s.objects, zones: s.zones, people: s.people, items: s.items, pick };
    const fields = (box) => [...box.querySelectorAll('button, input, select, textarea, summary')];
    for (const [box, items] of [[$('gs-rules'), (s.rules || []).map((r) => card(s, r))], [$('gs-vars'), (s.vars || []).map(variable)]]) {
      const at = fields(box).indexOf(document.activeElement); box.replaceChildren(...items);
      if (at >= 0) refocus(box, at);
    }
    const next = focusNext?.(); if (focusNext) { focusNext = null; next?.focus(); next?.select?.(); }
  }
  return { refresh, section };
}

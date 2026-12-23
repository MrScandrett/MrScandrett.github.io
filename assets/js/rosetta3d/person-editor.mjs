/* rosetta3d/person-editor.mjs: the part of the Selected panel for a person: who they are, their stops, their mind and what they say.
 * Every change is an edit of the person from scene-edit.mjs, committed through the editor. The IF and DO blocks in a conversation are
 * the rule editor's own (`blocks`). */
import { ACTS, EXITS, MAX_CHOICES, MAX_EXITS, MAX_LINES, MAX_STATES, MAX_STOPS, MINDS, TOURS, makeExit, mindOf } from './minds.mjs';
import { cleanTag } from './rules.mjs';
import { freshId, patchPerson, stopId } from './scene-edit.mjs';

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const NEW = '＋';

export function createPersonEditor({ later, scene, commit, attempt, select, spot, blocks, ui: { number, line, words, tick, axes } }) {
  let open = null;   // 's:<state>' or 'l:<line>': one card at a time
  const button = (text, label, fn, more = {}) => { const b = el('button', { type: 'button', textContent: text, ariaLabel: label, title: label, ...more }); b.addEventListener('click', () => attempt(fn)); return b; };
  const menu = (label, options, value, apply) => {
    const pick = el('select', { ariaLabel: label }); pick.append(...options.map(([v, t]) => new Option(t, v))); pick.value = value; if (pick.selectedIndex < 0) pick.selectedIndex = 0;
    pick.classList.toggle('gs-empty', options[0]?.[0] === '' && options[0][1] === 'choose…' && !value); pick.addEventListener('change', () => later(() => apply(pick.value))); return pick;
  };
  const small = (label, control, wide) => el('label', { className: `gs-num${wide ? ' gs-wide' : ''}` }, el('span', { textContent: label }), control);
  const area = (label, value, max, apply) => { const t = el('textarea', { value, maxLength: max, rows: 2 }); t.addEventListener('change', () => later(() => apply(t.value.trim()))); return small(label, t, true); };
  const head = (key, title, text, warn) => {
    const b = el('button', { type: 'button', className: 'gs-rule-head', ariaExpanded: String(open === key) }, el('strong', { textContent: title }), el('span', { textContent: text }));
    if (warn) b.append(el('span', { className: 'gs-slot', textContent: warn }));
    b.addEventListener('click', () => { open = open === key ? null : key; select(null); }); return b;
  };
  const up = (list, i) => { const next = [...list]; next.splice(i - 1, 0, ...next.splice(i, 1)); return next; };

  return function fields(s, p) {
    const set = (more, from) => commit(patchPerson(from || scene(), p.id, more)), now = () => scene().people.find((o) => o.id === p.id);
    const setState = (id, more) => set({ states: now().states.map((x) => (x.id === id ? { ...x, ...more } : x)) });
    const setLine = (id, more, from) => set({ talk: now().talk.map((x) => { if (x.id !== id) return x; const next = { ...x, ...more }; if (!next.if?.length) delete next.if; return next; }) }, from);
    const color = el('input', { type: 'color', value: p.color }); color.addEventListener('change', () => set({ color: color.value }));
    const out = [
      words('Name', p.name, (v) => set({ name: v || 'Someone' }), 40), el('label', { className: 'gs-word' }, el('span', { textContent: 'Clothes' }), color), words('Tag', p.tag || '', (v) => set({ tag: cleanTag(v) || undefined }), 24),
      line('Position (m)', ...axes(p.pos, (v) => set({ pos: v }), ['X', 'Y up', 'Z'])),
      line('Body', number('Facing (°)', p.yaw, (v) => set({ yaw: v }), { min: -360, max: 360, step: 15 }), number('Height (m)', p.height, (v) => set({ height: v }), { min: 0.6, max: 3 })),
      line('Speed (m/s)', number('Walk', p.walk, (v) => set({ walk: v }), { min: 0.3, max: 4 }), number('Run', p.run, (v) => set({ run: v }), { min: 0.5, max: 10 })),
      line('Eyesight', number('How far (m)', p.sight, (v) => set({ sight: v }), { min: 0, max: 40, step: 1 }), number('How wide (°)', p.view, (v) => set({ view: v }), { min: 10, max: 360, step: 10 })),
      el('p', { className: 'gs-help', textContent: 'The orange fan shows what they can see. Walls block it, and crouching makes you harder to spot.' }),
    ];

    /* ── Stops ── */
    out.push(el('h3', { className: 'gs-sub', textContent: 'Stops' }), el('div', { className: 'gs-stops', role: 'group', ariaLabel: 'Stops' }, ...p.stops.map((x, i) => button(`${i + 1}`, `Select stop ${i + 1} to move or delete it`, () => select([stopId(p.id, i)]))),
      button('＋ Add a stop', 'Add a stop near the middle of the view', () => { set({ stops: [...now().stops, spot()] }); select([stopId(p.id, now().stops.length - 1)]); }, { disabled: p.stops.length >= MAX_STOPS })));
    if (p.stops.length) out.push(line('The walk', small('Walks them', menu('How the stops are walked', Object.entries(TOURS), p.tour, (v) => set({ tour: v })), false), number('Rest at each (s)', p.rest, (v) => set({ rest: v }), { min: 0, max: 60, step: 0.5 })));

    /* ── Mind ── */
    const names = p.states.map((x) => [x.id, x.name]), nameOf = (id) => p.states.find((x) => x.id === id)?.name;
    const addState = () => { const id = freshId(now().states, 's'); return { id, name: `State ${id.slice(1)}`, do: 'stand', exits: [] }; };
    const describe = (x) => x.exits.length ? x.exits.map((e) => `${EXITS[e.when].label}${e.value !== undefined ? ` ${e.value} ${EXITS[e.when].value[0]}` : ''} → ${nameOf(e.to) || '?'}`).join('; ') : 'stays like this';
    const exitRow = (x, e, i) => {
      const put = (more) => setState(x.id, { exits: x.exits.map((o, k) => (k === i ? { ...o, ...more } : o)) }), v = EXITS[e.when].value;
      const row = el('div', { className: 'gs-exit' }, el('div', { className: 'gs-block-top' }, menu(`Way out ${i + 1}: when`, Object.entries(EXITS).map(([id, o]) => [id, o.label]), e.when, (when) => setState(x.id, { exits: x.exits.map((o, k) => (k === i ? makeExit(when, o.to) : o)) })),
        button('↑', `Check way out ${i + 1} sooner`, () => setState(x.id, { exits: up(x.exits, i) }), { disabled: !i }), button('✕', `Remove way out ${i + 1}`, () => setState(x.id, { exits: x.exits.filter((o, k) => k !== i) }))));
      row.append(el('div', { className: 'gs-line' }, ...(v ? [number(v[0] === 'm' ? 'Metres' : 'Seconds', e.value, (n) => put({ value: n }), { min: v[2], max: v[3], step: v[4] })] : []),
        small('Then', menu(`Way out ${i + 1}: then`, [['', 'choose…'], ...names.filter(([id]) => id !== x.id), ...(p.states.length < MAX_STATES ? [[NEW, '＋ new state…']] : [])], e.to, (to) => {
          if (to !== NEW) { put({ to }); return; }
          const made = addState(); open = `s:${made.id}`; set({ states: [...now().states.map((o) => (o.id === x.id ? { ...o, exits: o.exits.map((q, k) => (k === i ? { ...q, to: made.id } : q)) } : o)), made] });
        }), !v)));
      return row;
    };
    const stateCard = (x, i) => {
      const key = `s:${x.id}`, li = el('li', { className: 'gs-rule' }, head(key, `${x.name}${i ? '' : ' (first)'}`, `${ACTS[x.do].label}; ${describe(x)}`, x.exits.some((e) => !e.to) || (ACTS[x.do].place && !x.place) ? 'Has an empty slot' : '')); if (open !== key) return li;
      const places = [['', 'choose…'], ...s.zones.map((z) => [z.id, z.label])];
      li.append(el('div', { className: 'gs-rule-body' }, words('Name', x.name, (v) => setState(x.id, { name: v || ACTS[x.do].now }), 24),
        small('They', menu('What they do', Object.entries(ACTS).map(([id, a]) => [id, a.label]), x.do, (act) => setState(x.id, { do: act, place: ACTS[act].place ? x.place || '' : undefined })), true),
        ...(ACTS[x.do].place ? [small('Where', menu('Where they go', places, x.place, (v) => setState(x.id, { place: v })), true), ...(s.zones.length ? [] : [el('p', { className: 'gs-help', textContent: 'Add an area or a goal first, so there is somewhere to go.' })])] : []),
        tick('Running', !!x.fast, (on) => setState(x.id, { fast: on || undefined })), words('Says', x.says || '', (v) => setState(x.id, { says: v || undefined }), 80),
        el('b', { textContent: 'Until…' }), ...x.exits.map((e, k) => exitRow(x, e, k)),
        button('＋ Add a way out', 'Add a way out of this state', () => setState(x.id, { exits: [...x.exits, makeExit('sees', '')] }), { className: 'gs-plus', disabled: x.exits.length >= MAX_EXITS }),
        el('div', { className: 'gs-row gs-small' }, button('Start with this', 'Make this the first state', () => set({ states: [x, ...now().states.filter((o) => o.id !== x.id)] }), { disabled: !i }), button('Delete', 'Delete this state', () => { open = null; set({ states: now().states.filter((o) => o.id !== x.id) }); }, { disabled: p.states.length < 2 }))));
      return li;
    };
    out.push(el('h3', { className: 'gs-sub', textContent: 'Mind' }), el('p', { className: 'gs-help', textContent: 'They do one thing at a time. The first “until” that comes true moves them on to the next.' }),
      el('ul', { className: 'gs-rules' }, ...p.states.map(stateCard)),
      el('div', { className: 'gs-row gs-small' }, button('＋ New state', 'Add a state', () => { const made = addState(); open = `s:${made.id}`; set({ states: [...now().states, made] }); }, { disabled: p.states.length >= MAX_STATES })),
      el('label', { className: 'gs-word' }, el('span', { textContent: 'Swap for' }), menu('Swap for a ready-made mind', [['', 'a ready-made mind…'], ...Object.entries(MINDS)], '', (v) => { if (v) { open = null; set({ states: mindOf(v) }); } })));

    /* ── Conversation ── */
    const talk = p.talk || [], addLine = () => ({ id: freshId(now().talk || [], 'l'), text: 'What do you say?', choices: [] }), short = (t) => (t.length > 60 ? `${t.slice(0, 58)}…` : t);
    const answer = (l, c, i) => {
      const put = (more, from) => setLine(l.id, { choices: l.choices.map((o, k) => { if (k !== i) return o; const next = { ...o, ...more }; for (const part of ['if', 'do']) if (!next[part]?.length) delete next[part]; return next; }) }, from);
      return el('div', { className: 'gs-exit' }, el('div', { className: 'gs-block-top' }, el('b', { textContent: `Answer ${i + 1}`, style: 'flex:1' }), button('↑', `Move answer ${i + 1} up`, () => setLine(l.id, { choices: up(l.choices, i) }), { disabled: !i }), button('✕', `Remove answer ${i + 1}`, () => setLine(l.id, { choices: l.choices.filter((o, k) => k !== i) }))),
        words('The player', c.text, (v) => put({ text: v || 'Go on' }), 80),
        small('Then', menu(`Answer ${i + 1}: then`, [['', 'the conversation ends'], ...talk.map((o, k) => [o.id, `line ${k + 1}: ${short(o.text)}`]), ...(talk.length < MAX_LINES ? [[NEW, '＋ new line…']] : [])], c.to, (to) => {
          if (to !== NEW) { put({ to }); return; }
          const made = addLine(); open = `l:${made.id}`; set({ talk: [...now().talk.map((o) => (o.id === l.id ? { ...o, choices: o.choices.map((q, k) => (k === i ? { ...q, to: made.id } : q)) } : o)), made] });
        }), true),
        blocks.section(s, c, 'do', (list, from) => put({ do: list }, from)), blocks.section(s, c, 'if', (list, from) => put({ if: list }, from), 'Only offered if'));
    };
    const lineCard = (l, i) => {
      const key = `l:${l.id}`, li = el('li', { className: 'gs-rule' }, head(key, `Line ${i + 1}`, `“${short(l.text)}”`, l.text.trim() ? '' : 'Needs words')); if (open !== key) return li;
      li.append(el('div', { className: 'gs-rule-body' }, area(`${p.name} says`, l.text, 300, (v) => setLine(l.id, { text: v })), ...l.choices.map((c, k) => answer(l, c, k)),
        button('＋ Add an answer', 'Add an answer for the player', () => setLine(l.id, { choices: [...l.choices, { text: 'Tell me more.', to: '' }] }), { className: 'gs-plus', disabled: l.choices.length >= MAX_CHOICES }),
        blocks.section(s, l, 'if', (list, from) => setLine(l.id, { if: list }, from), 'Opens the talk only if'),
        el('div', { className: 'gs-row gs-small' }, button('Move up', 'Move this line up', () => set({ talk: up(now().talk, i) }), { disabled: !i }), button('Delete', 'Delete this line', () => { open = null; set({ talk: now().talk.filter((o) => o.id !== l.id) }); }))));
      return li;
    };
    out.push(el('h3', { className: 'gs-sub', textContent: 'Conversation' }), el('p', { className: 'gs-help', textContent: talk.length ? 'It opens with the first line whose tests pass. A line with no answers ends it.' : 'Give them a line, and players can press F to talk.' }),
      ...(talk.length ? [el('ul', { className: 'gs-rules' }, ...talk.map(lineCard))] : []),
      el('div', { className: 'gs-row gs-small' }, button('＋ New line', 'Add a line', () => { const made = addLine(); open = `l:${made.id}`; set({ talk: [...(now().talk || []), made] }); }, { disabled: talk.length >= MAX_LINES })));
    return out;
  };
}

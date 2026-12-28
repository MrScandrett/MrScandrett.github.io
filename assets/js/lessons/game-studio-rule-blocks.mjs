/* Rule blocks for the Game Studio 3D pathway, lesson 2.
 *
 * The blocks are made from the engine's own WHEN / IF / DO lists (rosetta3d/rules.mjs), so a block added to the engine appears
 * here too. Each workspace is one rule. Its sentence is written by the engine, and its data is checked by the engine.
 */
import { DO, IF, OPS, WHEN, checkRules, emptySlots, goalsOf, sentence } from '../rosetta3d/rules.mjs';

/* A small Signal Run level for the menus to point at. */
export const SCENE = {
  objects: [
    { id: 'cell', name: 'Energy cell', tag: 'cell' }, { id: 'door', name: 'Launch gate' }, { id: 'lamp', name: 'Beacon' }, { id: 'panel', name: 'Control panel' },
  ],
  people: [{ id: 'guard', name: 'Guard', states: [{ id: 's1', name: 'Patrolling' }, { id: 's2', name: 'Chasing' }] }],
  zones: [{ id: 'camp', label: 'Camp', area: true }, { id: 'exit', label: 'Launch pad' }],
  vars: [{ id: 'cells', name: 'Cells', start: 0, show: true }],
  items: [{ id: 'key', name: 'Gate key', icon: '🔑' }],
};

export const EXAMPLES = [
  { key: 'collect', title: 'Event: collect a cell', caption: 'One event, two steps. “It” means whichever cell the player touched, so one rule works for every cell with the tag “cell”.',
    rule: { when: { type: 'touch', thing: '#cell', again: 0 }, do: [{ type: 'add', var: 'cells', by: 1 }, { type: 'hide', thing: '@it' }] } },
  { key: 'gate', title: 'Decision: open the launch gate', caption: 'The test is read once, when the player presses F. If it passes, the “do” steps run in order. If it fails, the “otherwise” steps run.',
    rule: { when: { type: 'use', thing: 'panel', label: 'Open gate' }, if: [{ type: 'var', var: 'cells', op: 'atLeast', value: 3 }], do: [{ type: 'slide', thing: 'door', by: [0, 2.2, 0], seconds: 1.5 }, { type: 'sound', sound: 'chime' }], else: [{ type: 'say', text: 'Not enough power. You have {Cells} of 3 cells.' }] } },
  { key: 'timer', title: 'Repeat: a blinking beacon', caption: '“Every” is the engine’s loop. The rule runs again each time the clock comes round. “Wait” holds up this rule and no other.',
    rule: { when: { type: 'every', seconds: 4 }, do: [{ type: 'light', thing: 'lamp', on: true }, { type: 'wait', seconds: 1 }, { type: 'light', thing: 'lamp', on: false }] } },
];

const PARTS = { when: WHEN, if: IF, do: DO };
const LOOK = { when: '#2f6f9f', if: '#9a5b12', do: '#2f7a4d' };
const typeOf = (part, type) => `gs3d_${part}_${type}`;

/* The choices a menu offers for each kind of slot. */
export function optionsFor(kind, part, scene = SCENE) {
  const things = [...scene.objects.map((o) => [o.name, o.id]), ...new Set(scene.objects.filter((o) => o.tag).map((o) => o.tag))].map((x) => (Array.isArray(x) ? x : [`any “${x}”`, `#${x}`]));
  const people = scene.people.map((p) => [p.name, p.id]), places = scene.zones.map((z) => [z.label, z.id]), it = part === 'when' ? [] : [['it', '@it']];
  return {
    thing: [...things, ...it], body: [...things, ...people, ...it], person: people,
    mind: scene.people.flatMap((p) => p.states.map((s) => [`${p.name}: ${s.name}`, `${p.id}/${s.id}`])),
    who: [['the player', '@player'], ['anything', '@any'], ...people], zone: places, goal: goalsOf(scene).map((z) => [z.label, z.id]),
    place: [['the start', '@start'], ['the last checkpoint', '@checkpoint'], ...places],
    var: scene.vars.map((v) => [v.name, v.id]), item: scene.items.map((t) => [t.name, t.id]), op: Object.entries(OPS).map(([id, o]) => [o.label, id]),
  }[kind];
}

function fieldArgs(part, key, [kind, , first, more]) {
  if (kind === 'number') return [{ type: 'field_number', name: key, value: first, min: more.min, max: more.max, precision: 0.1 }];
  if (kind === 'by') return first.map((v, i) => ({ type: 'field_number', name: `${key}${i}`, value: v, min: -200, max: 200, precision: 0.1 }));
  if (kind === 'text') return [{ type: 'field_input', name: key, text: first }];
  if (kind === 'on') return [{ type: 'field_dropdown', name: key, options: [[more.yes, 'yes'], [more.no, 'no']] }];
  if (kind === 'pick') return [{ type: 'field_dropdown', name: key, options: Object.entries(more.options).map(([id, label]) => [label, id]) }];
  return [{ type: 'field_dropdown', name: key, options: optionsFor(kind, part) }];
}

export function blockDefinitions() {
  const out = [{
    type: 'gs3d_rule', message0: 'WHEN %1', args0: [{ type: 'input_value', name: 'when', check: 'when' }], message1: 'IF %1', args1: [{ type: 'input_statement', name: 'if', check: 'if' }],
    message2: 'DO %1', args2: [{ type: 'input_statement', name: 'do', check: 'do' }], message3: 'OTHERWISE %1', args3: [{ type: 'input_statement', name: 'else', check: 'do' }],
    colour: '#4b5563', tooltip: 'One rule: an event, tests that must all pass, steps to run in order, and steps to run when a test fails.',
  }];
  for (const [part, list] of Object.entries(PARTS)) for (const [type, spec] of Object.entries(list)) {
    let n = 0; const args0 = [], words = [spec.label];
    for (const [key, field] of Object.entries(spec.fields)) {
      const made = fieldArgs(part, key, field); args0.push(...made);
      words.push(`${field[1].replace(/%/g, '')}: ${made.map(() => `%${++n}`).join(' ')}`);
    }
    out.push({ type: typeOf(part, type), message0: words.join('  '), args0, colour: LOOK[part], tooltip: `${part === 'when' ? 'Event' : part === 'if' ? 'Test' : 'Step'}: ${spec.label}`, ...(part === 'when' ? { output: 'when' } : { previousStatement: part, nextStatement: part }) });
  }
  return out;
}

/* ── Between blocks and rule data ──────────────────────────────────── */
function fill(ws, part, step) {
  const block = ws.newBlock(typeOf(part, step.type));
  for (const [key, [kind]] of Object.entries(PARTS[part][step.type].fields)) {
    if (kind === 'by') step[key].forEach((v, i) => block.setFieldValue(String(v), `${key}${i}`));
    else block.setFieldValue(kind === 'on' ? (step[key] ? 'yes' : 'no') : String(step[key]), key);
  }
  block.initSvg?.(); block.render?.(); return block;
}
function build(ws, rule) {
  const root = ws.newBlock('gs3d_rule'); root.initSvg?.(); root.render?.(); root.setDeletable(false);
  root.getInput('when').connection.connect(fill(ws, 'when', rule.when).outputConnection);
  for (const lane of ['if', 'do', 'else']) {
    let at = root.getInput(lane).connection;
    for (const step of rule[lane] || []) { const b = fill(ws, lane === 'else' ? 'do' : lane, step); at.connect(b.previousConnection); at = b.nextConnection; }
  }
  root.moveBy(14, 14); return root;
}
function read(part, block) {
  const type = block.type.slice(typeOf(part, '').length), step = { type };
  for (const [key, [kind]] of Object.entries(PARTS[part][type].fields)) {
    if (kind === 'by') step[key] = [0, 1, 2].map((i) => Number(block.getFieldValue(`${key}${i}`)));
    else { const v = block.getFieldValue(key); step[key] = kind === 'number' ? Number(v) : kind === 'on' ? v === 'yes' : v; }
  }
  return step;
}
/* The rule in a workspace, or null while it has no event. */
export function ruleFrom(ws) {
  const root = ws.getAllBlocks(false).find((b) => b.type === 'gs3d_rule'), when = root?.getInputTargetBlock('when');
  if (!when) return null;
  const lane = (name) => { const out = []; for (let b = root.getInputTargetBlock(name); b; b = b.getNextBlock()) out.push(read(name === 'else' ? 'do' : name, b)); return out; };
  return checkRules([{ id: 'rule', when: read('when', when), if: lane('if'), do: lane('do'), else: lane('else') }])[0];
}

/* ── The page ──────────────────────────────────────────────────────── */
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

function panel(Blockly, example) {
  const area = make('div', { className: 'gd-blocks-mini' }), said = make('p', { className: 'gd-callout gd-blocks-sentence' }), code = make('code'), data = make('div', { className: 'gd-code', hidden: true }, make('div', { className: 'gd-code-head' }, make('span', { textContent: 'The same rule as level data' })), make('pre', {}, code));
  const toggle = make('button', { type: 'button', className: 'gd-button alt', textContent: 'Show the level data' }), reset = make('button', { type: 'button', className: 'gd-button alt', textContent: 'Reset this rule' });
  area.setAttribute('aria-label', `${example.title}: block workspace`); said.setAttribute('aria-live', 'polite'); toggle.setAttribute('aria-expanded', 'false');
  const box = make('div', { className: 'gd-blocks-script' }, make('h3', { textContent: example.title }), make('p', { textContent: example.caption }), area, said, make('div', { className: 'gd-blocks-actions' }, toggle, reset), data);
  toggle.addEventListener('click', () => { data.hidden = !data.hidden; toggle.textContent = data.hidden ? 'Show the level data' : 'Hide the level data'; toggle.setAttribute('aria-expanded', String(!data.hidden)); });

  const start = () => {
    const kinds = (part) => Object.keys(PARTS[part]).map((type) => ({ kind: 'block', type: typeOf(part, type) }));
    const ws = Blockly.inject(area, { toolbox: { kind: 'categoryToolbox', contents: [['When', 'when'], ['If', 'if'], ['Do', 'do']].map(([name, part]) => ({ kind: 'category', name, colour: LOOK[part], contents: kinds(part) })) }, trashcan: true, scrollbars: true, zoom: { controls: true, wheel: false, startScale: 0.8 }, move: { drag: true, wheel: false } });
    const show = () => {
      const rule = ruleFrom(ws);
      if (!rule) { said.textContent = 'This rule needs a WHEN block. Without an event, nothing ever starts it.'; code.textContent = ''; return; }
      const { id, ...rest } = rule;
      said.textContent = sentence(SCENE, rule) + (emptySlots(rule).length ? ' (One slot is still empty.)' : '');
      code.textContent = JSON.stringify(rest, null, 2);
    };
    ws.addChangeListener((e) => { if (!e.isUiEvent) show(); });
    reset.addEventListener('click', () => { ws.clear(); build(ws, example.rule); show(); });
    build(ws, example.rule); show();
    new ResizeObserver(() => Blockly.svgResize(ws)).observe(area);
  };
  return { box, start };
}

function init() {
  const host = document.querySelector('[data-rule-blocks]'); if (!host) return;
  const { Blockly } = globalThis;
  if (!Blockly) { host.textContent = 'The block workspace could not load. You can build the same rules in Game Studio 3D.'; return; }
  Blockly.defineBlocksWithJsonArray(blockDefinitions());
  const panels = EXAMPLES.map((e) => panel(Blockly, e));
  host.replaceChildren(...panels.map((p) => p.box)); panels.forEach((p) => p.start());
}
if (globalThis.document) init();

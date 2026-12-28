/* rosetta3d/rules.mjs: game logic as data (pure: no DOM or Three.js). game.mjs runs it, rule-editor.mjs edits it.
 *
 * In a scene file:
 *   vars:  [{ id, name, start, show }]                       numbers the game remembers; `show` puts one on the screen
 *   rules: [{ id, name?, when, if?, do, else?, once?, off? }]
 *     when: one event           { type: 'touch', thing: '#coin' }
 *     if:   tests, all true     [{ type: 'var', var: 'coins', op: 'atLeast', value: 5 }]
 *     do:   steps, in order     [{ type: 'add', var: 'coins', by: 1 }, { type: 'hide', thing: '@it' }]
 *     else: steps when a test fails
 *
 * WHEN, IF and DO below are the whole language: the checker, the editor and the sentences are all made from them, so a new
 * block is one entry here plus its line in game.mjs. A thing is named four ways: an object's id; '&Name', every object in that
 * group; '#tag', each object with that tag, one at a time (an "enemy" or a "coin"); '@it', whichever one set the rule off.
 * A person (minds.mjs) is named by id or tag too, in the blocks that take one, and a person's state by 'person/state'. The answers in a
 * conversation carry the same IF and DO blocks as a rule.
 * A name that no longer points at anything becomes '' (an empty slot): the rule stays, does nothing there, and the level check says so.
 */
import { MOST, mendGoals } from './quest.mjs';
import { SOUNDS } from './sounds.mjs';

export const MAX_RULES = 100, MAX_VARS = 40, MAX_STEPS = 20, BIG = 1e6;

const n1 = (v) => String(Math.round(v * 100) / 100);
export const OPS = {
  atLeast: { label: 'is at least', test: (a, b) => a >= b }, atMost: { label: 'is at most', test: (a, b) => a <= b },
  is: { label: 'is exactly', test: (a, b) => a === b }, not: { label: 'is not', test: (a, b) => a !== b },
};

/* Fields: [kind, label, first value, extra]. Numbers carry { min, max, step }. */
const thing = ['thing', 'Thing', ''], body = ['body', 'Thing or person', ''], person = ['person', 'Person', ''], mind = ['mind', 'Person and state', ''], zone = ['zone', 'Area', ''], who = ['who', 'Who', '@player'], variable = ['var', 'Variable', ''], item = ['item', 'Item', ''];
const count = (label) => ['number', label, 1, { min: 1, max: MOST, step: 1 }], hearts = (label) => ['number', label, 1, { min: 1, max: 10, step: 1 }], few = (n, name) => (n === 1 ? name : `${n1(n)} × ${name}`);
const seconds = (first, min = 0.1, max = 600) => ['number', 'Seconds', first, { min, max, step: 0.5 }];
const compare = { var: variable, op: ['op', 'Test', 'atLeast'], value: ['number', 'Number', 1, { min: -BIG, max: BIG, step: 1 }] };
const vs = (r, w) => `${w.var(r.var)} ${OPS[r.op].label} ${n1(r.value)}`;

export const WHEN = {
  start: { label: 'the level starts', fields: {}, say: () => 'the level starts' },
  touch: { label: 'the player touches', fields: { thing: body, again: ['number', 'Again every (s), 0: once', 0, { min: 0, max: 60, step: 0.5 }] }, say: (r, w) => `the player touches ${w.thing(r.thing)}${r.again > 0 ? `, and every ${n1(r.again)} s while touching` : ''}` },
  use: { label: 'the player uses (F key)', fields: { thing, label: ['text', 'Button says', 'Use', { max: 24 }] }, say: (r, w) => `the player uses ${w.thing(r.thing)}` },
  enter: { label: 'something enters an area', fields: { who, zone }, say: (r, w) => `${w.who(r.who)} enters ${w.zone(r.zone)}` },
  leave: { label: 'something leaves an area', fields: { who, zone }, say: (r, w) => `${w.who(r.who)} leaves ${w.zone(r.zone)}` },
  becomes: { label: 'a variable reaches', fields: compare, say: (r, w) => `${w.var(r.var)} becomes: ${OPS[r.op].label.replace('is ', '')} ${n1(r.value)}` },
  mind: { label: 'a person starts to…', fields: { mind }, say: (r, w) => `${w.mind(r.mind)} begins` },
  goal: { label: 'a goal is finished', fields: { zone: ['goal', 'Goal', ''] }, say: (r, w) => `the goal ${w.zone(r.zone)} is finished` },
  item: { label: 'the player uses an item', fields: { item }, say: (r, w) => `the player uses ${w.item(r.item)} from the bag` },
  hurt: { label: 'the player is hurt', fields: {}, say: () => 'the player is hurt' },
  faint: { label: 'the player runs out of hearts', fields: {}, say: () => 'the player runs out of hearts' },
  every: { label: 'time passes, every…', fields: { seconds: seconds(1, 0.2) }, say: (r) => `${n1(r.seconds)} seconds pass, again and again` },
};
export const IF = {
  var: { label: 'a variable', fields: compare, say: vs },
  in: { label: 'something is in an area', fields: { who, zone }, say: (r, w) => `${w.who(r.who)} is in ${w.zone(r.zone)}` },
  holding: { label: 'the player is carrying', fields: { thing }, say: (r, w) => `the player is carrying ${w.thing(r.thing)}` },
  has: { label: 'the bag holds', fields: { item, count: count('At least') }, say: (r, w) => `the bag holds ${few(r.count, w.item(r.item))}` },
  health: { label: 'the number of hearts', fields: { op: ['op', 'Test', 'atMost'], value: ['number', 'Hearts', 1, { min: 0, max: 10, step: 1 }] }, say: (r) => `the number of hearts ${OPS[r.op].label} ${n1(r.value)}` },
  hurt: { label: 'the player has lost a heart', fields: {}, say: () => 'the player has lost a heart' },
  shown: { label: 'a thing is there or gone', fields: { thing: body, on: ['on', 'Is it there?', true, { yes: 'is there', no: 'is gone' }] }, say: (r, w) => `${w.thing(r.thing)} is ${r.on ? 'there' : 'gone'}` },
  mind: { label: 'a person is busy with', fields: { mind }, say: (r, w) => `${w.mind(r.mind)} is going on` },
  goal: { label: 'a goal is finished', fields: { zone: ['goal', 'Goal', ''], on: ['on', 'Finished?', true, { yes: 'is finished', no: 'is not finished' }] }, say: (r, w) => `the goal ${w.zone(r.zone)} is ${r.on ? '' : 'not '}finished` },
};
export const DO = {
  say: { label: 'say', fields: { text: ['text', 'Words', 'Hello!', { max: 200, long: true }] }, say: (r) => `say “${r.text.replace(/\.$/, '')}”` },
  add: { label: 'add to a variable', fields: { var: variable, by: ['number', 'Add', 1, { min: -BIG, max: BIG, step: 1 }] }, say: (r, w) => (r.by < 0 ? `take ${n1(-r.by)} from ${w.var(r.var)}` : `add ${n1(r.by)} to ${w.var(r.var)}`) },
  set: { label: 'set a variable', fields: { var: variable, value: ['number', 'To', 0, { min: -BIG, max: BIG, step: 1 }] }, say: (r, w) => `set ${w.var(r.var)} to ${n1(r.value)}` },
  hide: { label: 'make it vanish', fields: { thing: body }, say: (r, w) => `make ${w.thing(r.thing)} vanish` },
  show: { label: 'bring it back', fields: { thing: body }, say: (r, w) => `bring back ${w.thing(r.thing)}` },
  slide: { label: 'slide it', fields: { thing, by: ['by', 'By (m)', [0, 2.2, 0]], seconds: seconds(1.5) }, say: (r, w) => `slide ${w.thing(r.thing)} ${way(r.by)} in ${n1(r.seconds)} s` },
  back: { label: 'slide it back', fields: { thing, seconds: seconds(1.5) }, say: (r, w) => `slide ${w.thing(r.thing)} back in ${n1(r.seconds)} s` },
  run: { label: 'start or stop a moving thing', fields: { thing, on: ['on', 'Do what?', true, { yes: 'start', no: 'stop' }] }, say: (r, w) => `${r.on ? 'start' : 'stop'} ${w.thing(r.thing)}` },
  light: { label: 'switch a lamp', fields: { thing, on: ['on', 'Switch it', true, { yes: 'on', no: 'off' }] }, say: (r, w) => `switch ${w.thing(r.thing)} ${r.on ? 'on' : 'off'}` },
  send: { label: 'send the player to', fields: { zone: ['place', 'Place', '@start'] }, say: (r, w) => `send the player to ${w.zone(r.zone)}` },
  mind: { label: 'change what a person does', fields: { mind }, say: (r, w) => `start ${w.mind(r.mind)}` },
  talk: { label: 'start a conversation', fields: { person }, say: (r, w) => `talk with ${w.thing(r.person)}` },
  hurt: { label: 'hurt the player', fields: { by: hearts('Hearts') }, say: (r) => `take ${n1(r.by)} heart${r.by === 1 ? '' : 's'}` },
  heal: { label: 'heal the player', fields: { by: hearts('Hearts') }, say: (r) => `give back ${n1(r.by)} heart${r.by === 1 ? '' : 's'}` },
  give: { label: 'put in the bag', fields: { item, count: count('How many') }, say: (r, w) => `put ${few(r.count, w.item(r.item))} in the bag` },
  take: { label: 'take from the bag', fields: { item, count: count('How many') }, say: (r, w) => `take ${few(r.count, w.item(r.item))} from the bag` },
  checkpoint: { label: 'save the player’s place', fields: { zone }, say: (r, w) => `save the player’s place at ${w.zone(r.zone)}` },
  boost: { label: 'throw the player up', fields: { up: ['number', 'Metres', 3, { min: 0.2, max: 20, step: 0.5 }] }, say: (r) => `throw the player ${n1(r.up)} m up` },
  goal: { label: 'finish a goal', fields: { zone: ['goal', 'Goal', ''] }, say: (r, w) => `finish the goal ${w.zone(r.zone)}` },
  sound: { label: 'play a sound', fields: { sound: ['pick', 'Sound', 'chime', { options: SOUNDS }] }, say: (r) => `play “${SOUNDS[r.sound]}”` },
  wait: { label: 'wait', fields: { seconds: seconds(2) }, say: (r) => `wait ${n1(r.seconds)} s` },
  restart: { label: 'start the level again', fields: {}, say: () => 'start the level again' },
};
const PARTS = { when: WHEN, if: IF, do: DO, else: DO };

function way([x, y, z]) {
  const parts = [[y, 'up', 'down'], [x, 'along X', 'back along X'], [z, 'along Z', 'back along Z']].filter(([v]) => Math.abs(v) > 0.001).map(([v, a, b]) => `${n1(Math.abs(v))} m ${v > 0 ? a : b}`);
  return parts.join(' and ') || 'nowhere';
}

/* ── Names and what they point at ──────────────────────────────────── */
export const canBeIt = (rule) => rule.when?.type === 'touch' || rule.when?.type === 'use';
export const goalsOf = (scene) => scene.zones.filter((z) => !z.area);

/* The things a name stands for, as units: [{ key, ids }]. A tag gives one unit for each thing that has it. */
export function unitsOf(scene, ref) {
  if (!ref) return [];
  if (ref[0] === '&') { const ids = scene.objects.filter((o) => o.group === ref.slice(1)).map((o) => o.id); return ids.length ? [{ key: ref, ids }] : []; }
  if (ref[0] === '#') {
    const units = new Map();
    for (const o of scene.objects) if (o.tag === ref.slice(1)) { const key = o.group ? `&${o.group}` : o.id; if (units.has(key)) units.get(key).ids.push(o.id); else units.set(key, { key, ids: [o.id] }); }
    for (const p of scene.people || []) if (p.tag === ref.slice(1)) units.set(p.id, { key: p.id, ids: [p.id] });
    return [...units.values()];
  }
  return scene.objects.some((o) => o.id === ref) || scene.people?.some((p) => p.id === ref) ? [{ key: ref, ids: [ref] }] : [];
}
/* Every list of blocks in a level: the rules, and the answers and openings of conversations (which have no `when`). `of` is the rule or person. */
export const scripts = (scene) => [...(scene.rules || []).map((r) => ({ of: r, script: r })), ...(scene.people || []).flatMap((p) => (p.talk || []).flatMap((l) => [...(l.if ? [{ of: p, line: l, script: { if: l.if, do: [] } }] : []), ...l.choices.map((c) => ({ of: p, line: l, script: { ...(c.if && { if: c.if }), do: c.do || [] } }))]))];
/* Every fixed object some rule can slide. The world has to know before the level starts. */
export function slidersOf(scene) {
  const out = new Set();
  for (const { script: r } of scripts(scene)) for (const s of [...r.do, ...(r.else || [])]) if (s.type === 'slide' || s.type === 'back') for (const u of unitsOf(scene, s.thing === '@it' ? r.when?.thing : s.thing)) for (const id of u.ids) out.add(id);
  return out;
}

/* ── Checking ──────────────────────────────────────────────────────── */
export const cleanTag = (v) => String(v ?? '').toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 24);
const known = ({ objects, zones, vars = [], people = [], items = [] }) => ({
  items: new Set(items.map((t) => t.id)),
  people: new Set(people.map((p) => p.id)), folk: new Set(people.flatMap((p) => (p.tag ? [p.id, `#${p.tag}`] : [p.id]))), minds: new Set(people.flatMap((p) => p.states.map((s) => `${p.id}/${s.id}`))),
  things: new Set([...objects.map((o) => o.id), ...objects.filter((o) => o.group).map((o) => `&${o.group}`), ...objects.filter((o) => o.tag).map((o) => `#${o.tag}`)]),
  loose: new Set(objects.filter((o) => o.physics).map((o) => o.id)), zones: new Set(zones.map((z) => z.id)), goals: new Set(zones.filter((z) => !z.area).map((z) => z.id)), vars: new Set(vars.map((v) => v.id)),
});
const REFS = {
  thing: (v, k, rule, part) => k.things.has(v) || (v === '@it' && part !== 'when' && canBeIt(rule)),
  who: (v, k) => v === '@player' || v === '@any' || k.loose.has(v) || k.people.has(v),
  person: (v, k) => k.people.has(v), mind: (v, k) => k.minds.has(v),
  zone: (v, k) => k.zones.has(v), goal: (v, k) => k.goals.has(v), place: (v, k) => v === '@start' || v === '@checkpoint' || k.zones.has(v), item: (v, k) => k.items.has(v), var: (v, k) => k.vars.has(v),
};
REFS.body = (v, k, rule, part) => k.folk.has(v) || REFS.thing(v, k, rule, part);
const eachStep = (rule, fn) => {   // rebuilds only what fn changes
  let same = true; const go = (s, part) => { const t = fn(s, part); if (t !== s) same = false; return t; };
  const out = { ...rule }; if (rule.when) out.when = go(rule.when, 'when'); for (const part of ['if', 'do', 'else']) if (rule[part]) out[part] = rule[part].map((s) => go(s, part));
  return same ? rule : out;
};
/* Swaps the names in a rule: fn(kind, value) → the new value. */
export const mapRefs = (rule, fn) => eachStep(rule, (s, part) => {
  let out = s;
  for (const [key, [kind]] of Object.entries(PARTS[part][s.type].fields)) if (REFS[kind] && s[key]) { const v = fn(kind, s[key], part); if (v !== s[key]) out = { ...out, [key]: v }; }
  return out;
});
const each = (list, fn) => { let same = true; const out = list.map((x) => { const y = fn(x); if (y !== x) same = false; return y; }); return same ? list : out; };
const put = (x, key, v) => (x[key] === v ? x : { ...x, [key]: v });
/* The same for a person: their conversation, and the places and states their mind names. `next(part, id)` maps those of their own. */
export const mapPerson = (person, fn, next = (part, id) => id) => {
  let out = put(person, 'states', each(person.states, (s) => put(s.place ? put(s, 'place', fn('zone', s.place, 'state')) : s, 'exits', each(s.exits, (e) => (e.to ? put(e, 'to', next('state', e.to)) : e)))));
  if (person.talk) out = put(out, 'talk', each(person.talk, (l) => put(l.if ? mapRefs(l, fn) : l, 'choices', each(l.choices, (c) => put(mapRefs(c, fn), 'to', c.to && next('line', c.to))))));
  return out;
};
/* Empties every slot whose thing, area, person or variable is gone. Returns the same scene when all is well. */
export function mendRules(scene) {
  const zones = mendGoals(scene.zones, scene.vars); if (zones !== scene.zones) scene = { ...scene, zones };
  if (!scene.rules && !scene.people) return scene;
  const k = known(scene), rules = scene.rules && each(scene.rules, (r) => mapRefs(r, (kind, v, part) => (REFS[kind](v, k, r, part) ? v : '')));
  const people = scene.people && each(scene.people, (p) => mapPerson(p, (kind, v, part) => (REFS[kind](v, k, {}, part) ? v : ''), (part, id) => ((part === 'line' ? p.talk : p.states).some((x) => x.id === id) ? id : '')));
  return rules === scene.rules && people === scene.people ? scene : { ...scene, ...(rules && { rules }), ...(people && { people }) };
}
/* A new block with its first values. */
export const makeStep = (part, type) => ({ type, ...Object.fromEntries(Object.entries(PARTS[part][type].fields).map(([k, f]) => [k, Array.isArray(f[2]) ? [...f[2]] : f[2]])) });

export function checkVars(list) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_VARS) throw new Error(`A level holds ${MAX_VARS} variables.`);
  const ids = new Set();
  return list.map((v) => {
    const id = String(v?.id ?? ''); if (!id || ids.has(id)) throw new Error(`Every variable needs its own id (problem: "${id}").`);
    ids.add(id); const start = Number(v.start);
    return { id, name: String(v.name || id).slice(0, 24), start: Number.isFinite(start) ? Math.min(BIG, Math.max(-BIG, start)) : 0, show: v.show !== false };
  });
}
/* Clean copies of a list of blocks. */
export function checkSteps(part, list, where) {
  const all = list ?? []; if (!Array.isArray(all) || all.length > MAX_STEPS) throw new Error(`${where} can have ${MAX_STEPS} steps in each part.`); return all.map((s) => checkStep(part, s, where));
}
function checkStep(part, s, where) {
  const type = s?.type; if (typeof type !== 'string' || !Object.hasOwn(PARTS[part], type)) throw new Error(`${where} has a step this page does not know: "${type}".`);
  const out = { type };
  for (const [key, [kind, , first, more]] of Object.entries(PARTS[part][type].fields)) {
    const v = s[key];
    if (kind === 'number') out[key] = Number.isFinite(v) ? Math.min(more.max, Math.max(more.min, v)) : first;
    else if (kind === 'by') out[key] = Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v.map((n) => Math.min(200, Math.max(-200, n))) : [...first];
    else if (kind === 'on') out[key] = v !== false;
    else if (kind === 'op') out[key] = typeof v === 'string' && Object.hasOwn(OPS, v) ? v : first;
    else if (kind === 'pick') out[key] = typeof v === 'string' && Object.hasOwn(more.options, v) ? v : first;
    else if (kind === 'text') out[key] = String(v ?? first).slice(0, more.max);
    else out[key] = typeof v === 'string' ? v.slice(0, 130) : '';
  }
  return out;
}
/* Ids are not looked up here: mendRules() does that. */
export function checkRules(list) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_RULES) throw new Error(`A level holds ${MAX_RULES} rules.`);
  const ids = new Set();
  return list.map((r) => {
    const id = String(r?.id ?? ''); if (!id || ids.has(id)) throw new Error(`Every rule needs its own id (problem: "${id}").`);
    ids.add(id);
    const where = `The rule "${id}"`, steps = (part) => checkSteps(part, r[part], where);
    const tests = steps('if'), other = steps('else');
    return { id, ...(r.name && { name: String(r.name).slice(0, 60) }), when: checkStep('when', r.when, where), ...(tests.length && { if: tests }), do: steps('do'), ...(other.length && { else: other }), ...(r.once && { once: true }), ...(r.off && { off: true }) };
  });
}

/* ── Saying a rule in words ────────────────────────────────────────── */
export function wordsFor(scene) {
  const blank = '(empty)', object = (id) => [...scene.objects, ...(scene.people || [])].find((o) => o.id === id), at = (id) => { const z = scene.zones.find((o) => o.id === id); return z ? `“${z.label}”` : blank; };
  const named = (ref) => (!ref ? blank : ref === '@it' ? 'it' : ref[0] === '#' ? `a “${ref.slice(1)}”` : ref[0] === '&' ? `“${ref.slice(1)}”` : `“${object(ref)?.name || ref}”`);
  const mindful = (ref) => { const cut = ref.lastIndexOf('/'), p = cut > 0 && scene.people?.find((o) => o.id === ref.slice(0, cut)), s = p && p.states.find((o) => o.id === ref.slice(cut + 1)); return s ? `“${p.name}: ${s.name}”` : blank; };
  return { mind: mindful, thing: named, who: (v) => (v === '@player' ? 'the player' : v === '@any' ? 'anything' : named(v)), item: (v) => scene.items?.find((o) => o.id === v)?.name || blank, zone: (v) => (v === '@start' ? 'the start' : v === '@checkpoint' ? 'the last checkpoint' : at(v)), var: (v) => { const x = scene.vars?.find((o) => o.id === v); return x ? x.name : blank; } };
}
/* { when, if, do, else }: each part as a phrase; `if` and `else` may be missing. */
export function phrases(scene, rule) {
  const w = wordsFor(scene), all = (part, glue) => rule[part]?.map((s) => PARTS[part][s.type].say(s, w)).join(glue);
  return { when: WHEN[rule.when.type].say(rule.when, w), ...(rule.if?.length && { if: all('if', ' and ') }), do: all('do', ', then ') || 'nothing yet', ...(rule.else?.length && { else: all('else', ', then ') }) };
}
export const sentence = (scene, rule) => { const p = phrases(scene, rule); return `When ${p.when}${p.if ? `, if ${p.if}` : ''}: ${p.do}.${p.else ? ` Otherwise: ${p.else}.` : ''}`; };
/* Slots still waiting to be filled in: [{ part, type }]. */
export function emptySlots(rule) {
  const out = []; eachStep(rule, (s, part) => { if (Object.entries(PARTS[part][s.type].fields).some(([k, [kind]]) => REFS[kind] && !s[k])) out.push({ part, type: s.type }); return s; }); return out;
}
/* "You have {Coins} coins" with the numbers put in. */
export const fillIn = (text, vars, values) => text.replace(/\{([^{}]{1,24})\}/g, (all, name) => { const v = vars.find((o) => o.name.toLowerCase() === name.trim().toLowerCase()); return v ? n1(values.get(v.id)) : all; });
export const showNumber = n1;

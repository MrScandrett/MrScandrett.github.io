/* rosetta3d/minds.mjs: the people in a level, as data (pure: no DOM or Three.js). people.mjs brings them to life.
 *
 *   people: [{ id, name, pos (feet), yaw, height, color, tag?, walk, run (m/s), sight (m), view (°),
 *              stops: [[x,y,z]], tour: 'round'|'back'|'once', rest (s at each stop),
 *              states: [{ id, name, do, fast?, place?, says?, exits: [{ when, value?, to }] }],
 *              talk?:  [{ id, text, if?, choices: [{ text, to, if?, do? }] }] }]
 *
 * A mind is a state machine: a person is in one state at a time, `do` says what they do in it, and the first exit whose `when`
 * comes true leads to the next. The first state is where they begin. ACTS and EXITS below are all there is; the checker, the
 * editor and the words are made from them, so a new one is an entry here plus its case in people.mjs.
 * A conversation starts at the first line whose `if` tests pass; a line without tests always does. Tests and steps are the
 * same blocks as in rules.mjs. `to` names the next line; '' ends the conversation.
 */
import { cleanTag } from './rules.mjs';

export const MAX_PEOPLE = 20, MAX_STATES = 12, MAX_EXITS = 8, MAX_STOPS = 24, MAX_LINES = 40, MAX_CHOICES = 6;

export const ACTS = {
  stand: { label: 'stand still', now: 'Standing' },
  patrol: { label: 'walk from stop to stop', now: 'Patrolling' },
  wander: { label: 'wander about', now: 'Wandering' },
  watch: { label: 'watch the player', now: 'Watching' },
  follow: { label: 'follow the player', now: 'Following' },
  chase: { label: 'chase the player', now: 'Chasing' },
  flee: { label: 'run away from the player', now: 'Running away' },
  search: { label: 'look where the player was last seen', now: 'Searching' },
  go: { label: 'go to a place', now: 'Going', place: true },
  home: { label: 'go back to where they began', now: 'Going back' },
};
const metres = (first) => ['m', first, 0.5, 60, 0.5], secs = (first) => ['s', first, 0.1, 600, 0.5];
export const EXITS = {
  sees: { label: 'they see the player' },
  lost: { label: 'they have not seen the player for', value: secs(4) },
  hears: { label: 'they hear running within', value: metres(6) },
  near: { label: 'the player is closer than', value: metres(3) },
  far: { label: 'the player is farther than', value: metres(8) },
  touches: { label: 'they touch the player' },
  arrives: { label: 'they get there' },
  after: { label: 'time is up after', value: secs(3) },
};
export const TOURS = { round: 'round and round', back: 'there and back', once: 'one time' };
export const PERSON = { height: 1.7, color: '#8fa9c4', walk: 1.4, run: 4, sight: 9, view: 120, tour: 'round', rest: 1 };
export const makeExit = (when, to = '') => ({ when, ...(EXITS[when].value && { value: EXITS[when].value[1] }), to });

const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) <= 10000);
const within = (v, lo, hi, usual) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : usual);
const name = (v, usual, n) => String(v || usual).slice(0, n);
const idOf = (item, seen, what) => { const id = String(item?.id ?? '').slice(0, 60); if (!id || id.includes('/') || seen.has(id)) throw new Error(`Every ${what} needs its own id (problem: "${id}").`); seen.add(id); return id; };
const listOf = (v, max, what) => { if (v === undefined) return []; if (!Array.isArray(v) || v.length > max) throw new Error(`${what} can have at most ${max}.`); return v; };

/* Clean copies. `taken` is every id the level's objects and zones use; `steps(part, list, where)` checks rule blocks. Names that
   point at nothing are emptied afterwards by mendRules(). */
export function checkPeople(list, taken, steps) {
  return listOf(list, MAX_PEOPLE, 'A level’s people').map((p) => {
    const id = idOf(p, taken, 'person'); if (!isVec(p.pos)) throw new Error(`"${id}" needs a pos of three numbers.`);
    if (p.color !== undefined && !/^#[0-9a-f]{6}$/i.test(p.color)) throw new Error(`"${id}" needs a color like #88aacc.`);
    const seen = new Set(), states = listOf(p.states, MAX_STATES, 'A person’s states').map((s) => {
      const sid = idOf(s, seen, 'state'); if (!Object.hasOwn(ACTS, String(s.do))) throw new Error(`"${id}" has a state this page does not know: "${s.do}".`);
      const exits = listOf(s.exits, MAX_EXITS, 'A state’s ways out').map((e) => {
        if (!Object.hasOwn(EXITS, String(e?.when))) throw new Error(`"${id}" has a way out this page does not know: "${e?.when}".`);
        const v = EXITS[e.when].value; return { when: e.when, ...(v && { value: within(e.value, v[2], v[3], v[1]) }), to: String(e.to || '').slice(0, 60) };
      });
      return { id: sid, name: name(s.name, ACTS[s.do].now, 24), do: s.do, ...(s.fast && { fast: true }), ...(ACTS[s.do].place && { place: String(s.place || '').slice(0, 80) }), ...(s.says && { says: String(s.says).slice(0, 80) }), exits };
    });
    if (!states.length) states.push({ id: 's1', name: 'Standing', do: 'stand', exits: [] });
    const lines = new Set(), talk = listOf(p.talk, MAX_LINES, 'A conversation').map((l) => {
      const lid = idOf(l, lines, 'line'), tests = steps('if', l.if, id);
      return { id: lid, text: String(l.text ?? '').slice(0, 300), ...(tests.length && { if: tests }), choices: listOf(l.choices, MAX_CHOICES, 'A line’s answers').map((c) => {
        const only = steps('if', c?.if, id), then = steps('do', c?.do, id);
        return { text: name(c?.text, 'Go on', 80), to: String(c?.to || '').slice(0, 60), ...(only.length && { if: only }), ...(then.length && { do: then }) };
      }) };
    });
    const tag = cleanTag(p.tag);
    return {
      id, name: name(p.name, id, 40), pos: [...p.pos], yaw: within(p.yaw, -3600, 3600, 0), height: within(p.height, 0.6, 3, PERSON.height), color: p.color || PERSON.color, ...(tag && { tag }),
      walk: within(p.walk, 0.3, 4, PERSON.walk), run: within(p.run, 0.5, 10, PERSON.run), sight: within(p.sight, 0, 40, PERSON.sight), view: within(p.view, 10, 360, PERSON.view),
      stops: listOf(p.stops, MAX_STOPS, 'A person’s stops').map((s) => { if (!isVec(s)) throw new Error(`"${id}" needs stops of three numbers.`); return [...s]; }),
      tour: Object.hasOwn(TOURS, String(p.tour)) ? p.tour : PERSON.tour, rest: within(p.rest, 0, 60, PERSON.rest), states, ...(talk.length && { talk }),
    };
  });
}

/* ── Ready-made people ─────────────────────────────────────────────── */
const state = (id, title, act, exits = [], more = {}) => ({ id, name: title, do: act, ...more, exits });
const exit = (when, to, value) => ({ ...makeExit(when, to), ...(value !== undefined && { value }) });
const person = (fields) => ({ ...PERSON, pos: [0, 0, 0], yaw: 0, stops: [], ...fields });
const line = (id, text, choices = [], more = {}) => ({ id, text, ...more, choices });
export const PEOPLE_PIECES = {
  villager: { label: 'Villager', icon: '🧑‍🌾', make: () => ({ people: [person({ name: 'Villager', color: '#c98f5a',
    states: [state('s1', 'Wandering', 'wander', [exit('near', 's2', 2.5)]), state('s2', 'Saying hello', 'watch', [exit('far', 's1', 4)], { says: 'Hello!' })],
    talk: [line('l1', 'Hello there! What brings you here?', [{ text: 'Just looking around.', to: 'l2' }, { text: 'Bye.', to: '' }]), line('l2', 'Take your time. It is a nice day for it.')] })] }) },
  guard: { label: 'Guard', icon: '💂', make: () => ({ people: [person({ name: 'Guard', color: '#b5483a', stops: [[0, 0, 0], [4, 0, 0], [4, 0, -4], [0, 0, -4]],
    states: [state('s1', 'Patrolling', 'patrol', [exit('sees', 's2'), exit('hears', 's3', 5)]), state('s2', 'Chasing', 'chase', [exit('touches', 's4'), exit('lost', 's3', 2)], { fast: true, says: 'Stop right there!' }),
      state('s3', 'Searching', 'search', [exit('sees', 's2'), exit('after', 's1', 8)], { says: 'Who is there?' }), state('s4', 'Got you', 'stand', [exit('after', 's1', 2)], { says: 'Got you!' })] })],
  rules: [{ name: 'Caught by the guard', when: { type: 'mind', mind: 'guard/s4' }, do: [{ type: 'say', text: 'You were caught. Back to the start!' }, { type: 'send', zone: '@start' }] }] }) },
  monster: { label: 'Monster', icon: '👾', make: () => ({ health: true, people: [person({ name: 'Monster', color: '#7a3fa0', height: 1.3, tag: 'monster', sight: 8, view: 150, run: 3.4,
    states: [state('s1', 'Prowling', 'wander', [exit('sees', 's2')]), state('s2', 'Chasing', 'chase', [exit('touches', 's3'), exit('lost', 's1', 2)], { fast: true, says: 'Grrr!' }), state('s3', 'Catching its breath', 'stand', [exit('after', 's1', 2.5)])] })],
  rules: [{ name: 'Monsters hurt', when: { type: 'touch', thing: '#monster', again: 1.5 }, do: [{ type: 'hurt', by: 1 }] }] }) },
  friend: { label: 'Friend', icon: '🧑‍🤝‍🧑', make: () => ({ people: [person({ name: 'Friend', color: '#4f9d78', view: 360, sight: 14,
    states: [state('s1', 'Waiting', 'stand'), state('s2', 'Following', 'follow', [], { fast: true })],
    talk: [line('l1', 'Shall I come with you?', [{ text: 'Yes, follow me.', to: '', do: [{ type: 'mind', mind: 'friend/s2' }] }, { text: 'Wait here, please.', to: '', do: [{ type: 'mind', mind: 'friend/s1' }] }])] })] }) },
  shy: { label: 'Shy one', icon: '🙈', make: () => ({ people: [person({ name: 'Shy one', color: '#a58cc9', height: 1.2, view: 200, run: 5,
    states: [state('s1', 'Wandering', 'wander', [exit('sees', 's2'), exit('hears', 's2', 7)]), state('s2', 'Running away', 'flee', [exit('far', 's3', 10)], { fast: true, says: 'Eek!' }), state('s3', 'Calming down', 'stand', [exit('near', 's2', 5), exit('after', 's1', 4)])] })] }) },
  guide: { label: 'Guide', icon: '🧭', make: () => ({ people: [person({ name: 'Guide', color: '#d0a23a', stops: [[0, 0, -4], [4, 0, -8]], tour: 'once', rest: 0,
    states: [state('s1', 'Waiting', 'watch'), state('s2', 'Leading the way', 'patrol', [exit('arrives', 's4'), exit('far', 's3', 7)], { says: 'This way!' }), state('s3', 'Waiting for you', 'watch', [exit('near', 's2', 3)], { says: 'Over here!' }), state('s4', 'There', 'watch', [], { says: 'Here we are.' })],
    talk: [line('l1', 'I can show you the way.', [{ text: 'Lead on!', to: '', do: [{ type: 'mind', mind: 'guide/s2' }] }, { text: 'Not now.', to: '' }])] })] }) },
};
/* Ready-made minds, to swap into anyone: [label, states, needs stops?]. */
export const MINDS = Object.fromEntries(Object.entries(PEOPLE_PIECES).map(([id, p]) => [id, p.label]));
export const mindOf = (piece) => PEOPLE_PIECES[piece].make().people[0].states;

/* rosetta3d/river.mjs: River Crossing, Alcuin's wolf, goat and cabbage puzzle, as an ordinary Studio level.
 *
 * Everything is level data (land, models, people, variables and rules), so the remixed or downloaded project needs no custom code.
 * How it plays: use an animal to lead it aboard (or back ashore), then ring the bell and the ferry crosses on its rope.
 * Variables: `side`, `wolf`, `goat` and `cabbage` are 0 on the near bank and 1 on the far one; `load` is who is aboard (0 nobody,
 * 1 wolf, 2 goat, 3 cabbage); `busy` is 1 while something is moving. Each rule tests busy and then sets it first, so only one
 * rule can answer each press. */
import { setLand } from './scene-edit.mjs';
import { autoPaint, growPlants, makeShape, paintLand } from './terrain.mjs';
import * as props from './river-props.mjs';

export const FERRY = { z: 10, crossing: 20, seconds: 4.8, deck: 0.4 };   // metres and seconds; the level's test sails by these
const WATER = 0.1, TOP = FERRY.deck;
const CAST = [
  { id: 'wolf', name: 'Wolf', home: [-3.2, 14.9], turn: 28, call: 'wolf' },
  { id: 'goat', name: 'Goat', home: [3.2, 14.9], turn: -32, call: 'goat' },
  { id: 'cabbage', name: 'Cabbage', home: [3.2, 17.3], turn: 8, call: 'rustle' },
];
const SEAT = [-1.75, FERRY.z];   // where a passenger rides

const ease = (k) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
const bumps = (x, z) => Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.11 - z * 0.27 + 2) * 0.35 + Math.sin(x * 0.43 + z * 0.37 + 5) * 0.15;
const bend = (x) => 7 * Math.sin(x * 0.075) * ease((Math.abs(x) - 7) / 16);

/* A river between two landings, hills on both sides and mountains behind the far bank. */
function landscape() {
  const land = makeShape('flat', { cells: 128 }), { row, cells, cell, half, heights } = land;
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
    const x = i * cell - half, z = j * cell - half, off = z - bend(x), d = Math.abs(off), n = bumps(x, z), open = ease((Math.abs(x) - 8) / 10);
    let h = mix(-2.4, 0.36, ease((d - 8) / 6.4));
    h += ease((d - 15) / 14) * (0.8 + n * 1.3) * Math.max(open, ease((d - 26) / 6));
    // Beyond the far bank the mountains part, so the sun can go down between them.
    if (off < 0) { const gap = ease((Math.abs(x + 9) - 9) / 20); h += ease((d - 25) / 22) * (1.6 + n * 1.2 + gap * (15 + 4 * Math.sin(x * 0.31) + 3 * Math.sin(x * 0.17 + z * 0.3))); }
    else h += ease((d - 30) / 18) * (6 + n * 4);
    h += ease((Math.abs(x) - 34) / 14) * ease((d - 15) / 9) * (7 + n * 4);
    heights[j * row + i] = h;
  }
  let painted = land;
  for (const s of [-1, 1]) for (let k = 0; k <= 16; k++) painted = paintLand(painted, 'dirt', { x: Math.sin(k * 0.5) * 0.7 * (k / 16) + (s < 0 ? k * 0.32 : 0), z: s * (17.5 + k * (s < 0 ? 0.2 : 0.7)), radius: 1.2 });
  // Sand only at the water's edge; behind it the banks are green.
  const done = autoPaint(painted, WATER), paint = Uint8Array.from(done.paint);
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) { const k = j * row + i, x = i * cell - half, d = Math.abs(j * cell - half - bend(x)); if (paint[k] === 3 && d > 15.4 + bumps(x * 3, d) * 0.8) paint[k] = bumps(x * 1.7, d * 2) > 0.45 ? 1 : 0; }
  return { ...done, paint };
}

function wood(land) {
  let seed = 41, plants = [];
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Clear views: the landings, the path, the cottage and Alcuin's corner.
  const open = (x, z) => !(Math.abs(x) < 7.5 && Math.abs(z) < 30) && Math.hypot(x - 8.5, z + 24) > 6.5;
  const grow = (kind, x, z, radius, tries, ok = open) => { plants = growPlants(plants, kind, { x, z, radius, tries, land, water: WATER, limit: 45, random, ok }); };
  for (const [x, z] of [[-24, -30], [24, -33], [0, -37], [-34, -24], [36, -26]]) grow('pine', x, z, 14, 34);
  for (const [x, z] of [[-22, 26], [23, 27], [-13, -23], [18, -20], [-34, 24], [35, 26]]) grow('oak', x, z, 9, 9);
  for (const [x, z] of [[-16, 20], [16, 21], [-15, -19], [17, -18], [-28, 20], [28, 22]]) { grow('bush', x, z, 8, 9); grow('boulder', x, z, 9, 4); }
  const soft = (x, z) => Math.abs(x) > 1.9 && !(Math.abs(x) < 5 && Math.abs(z) < 19) && !(Math.hypot(x - 8.5, z + 24) < 4.2);
  for (const s of [-1, 1]) for (const [x, z] of [[-9, 18], [9, 18], [0, 25], [-20, 20], [20, 20]]) { grow('grass', x, z * s, 9, 130, soft); grow('flower', x, z * s, 8, 45, soft); }
  return plants;
}

export function riverLevel(level) {
  return level('River Crossing', 0, { pos: [0, TOP, 20.5], yaw: 180 }, (add, edit) => {
    const [goal] = add('goal', [0, 0.46, -20.5], { by: '@rule', label: 'Ferry all three across', hint: 'Lead one passenger aboard, then ring the bell. Never leave the wolf with the goat, or the goat with the cabbage.' });
    edit((scene) => {
      const land = landscape(), models = {}, objects = [], n = { count: 0 };
      const model = (made) => { const key = `prop-${++n.count}`; models[key] = made.asset; return { ...made, key }; };
      /* Puts a model down: `pos` is where its own origin goes. */
      const put = (id, m, [x, y, z], { turn = 0, group, name = m.asset.name } = {}) => {
        const a = turn * Math.PI / 180, [cx, cy, cz] = m.at;
        objects.push({ id, type: 'box', name, pos: [x + cx * Math.cos(a) + cz * Math.sin(a), y + cy, z - cx * Math.sin(a) + cz * Math.cos(a)], size: m.size, rot: [0, turn, 0], color: '#ffffff', solid: true, prop: m.key, ...(group && { group }) });
      };
      const lamp = (id, pos, group, light) => objects.push({ id, type: 'box', name: 'Lantern', pos, size: [0.2, 0.26, 0.2], rot: [0, 0, 0], color: '#ffdf9a', solid: true, light: { kind: 'glow', color: '#ffb65c', power: 14, reach: 11, flicker: true, ...light }, ...(group && { group }) });

      // The ferry: a flat boat on a rope, with a rail down each side and a bell to ring.
      const Z = FERRY.z, ferry = { group: 'Ferry' }, side = model(props.rail(4.4)), post = model(props.lampPost(1.7)), cap = model(props.lampCap());
      put('ferry-deck', model(props.hull(7, 0.65, 5)), [0, TOP - 0.65, Z], ferry);
      for (const x of [-1, 1]) put(`ferry-rail${x}`, side, [x * 3.38, TOP, Z], ferry);
      for (const [i, x, z] of [[1, -1, -2.2], [2, 1, 2.2]]) { put(`ferry-post${i}`, post, [x * 3.36, TOP, Z + z], ferry); lamp(`ferry-lamp${i}`, [x * 3.36, TOP + 1.86, Z + z], 'Ferry'); put(`ferry-cap${i}`, cap, [x * 3.36, TOP + 1.99, Z + z], ferry); }
      put('bell', model(props.bellPost()), [0.9, TOP, Z], { ...ferry, name: 'Ferry bell' });
      put('rope', model(props.rope(33)), [3.62, TOP + 1.25, 0]);

      // Two landings, the same on each bank.
      const deck = model(props.boards('Landing', 9, 0.5, 6)), tall = model(props.lampPost(2.4)), stake = model(props.lampPost(1.35));
      for (const s of [-1, 1]) {
        const bank = s > 0 ? 'near' : 'far';
        put(`${bank}-landing`, deck, [0, TOP - 0.5, s * 15.55]); put(`${bank}-stake`, stake, [3.62, TOP - 0.1, s * 16.4]);
        for (const x of [-1, 1]) { const id = `${bank}-${x > 0 ? 'right' : 'left'}`, lot = { group: 'Landing lamps' }; put(`${id}-post`, tall, [x * 4.25, TOP, s * 12.85], lot); lamp(`${id}-lamp`, [x * 4.25, TOP + 2.56, s * 12.85], 'Landing lamps'); put(`${id}-cap`, cap, [x * 4.25, TOP + 2.69, s * 12.85], lot); }
      }
      const ground = (x, z) => { const { heights, row, cell, half } = land; return heights[Math.round((z + half) / cell) * row + Math.round((x + half) / cell)]; };
      put('cottage', model(props.cottage()), [8.5, ground(8.5, -24) - 0.1, -24], { turn: -14 });
      // Lanterns by the cottage, lit when everyone is safe.
      for (const [i, x] of [[1, -3.4], [2, 3.4]]) { put(`feast-post${i}`, tall, [x, ground(x, -21), -21]); lamp(`feast-lamp${i}`, [x, ground(x, -21) + 2.56, -21], 'Feast lamps', { power: 22, reach: 13 }); }
      // Life at the water's edge.
      const reed = model(props.reeds()), duck = model(props.duck());
      [[-9, 12.2], [-10.2, 12.9], [-12, 12], [8.6, 12.6], [10, 12], [-8.2, -12.4], [-9.6, -12.1], [9.4, -12.6], [11, -12.3]].forEach(([x, z], i) => put(`reeds${i}`, reed, [x, ground(x, z) - 0.05, z], { turn: i * 40 }));
      [[-7.2, 6.4, 120, 3.4], [-8.4, 7.3, 80, 4.1], [8.2, -6.5, -60, 3.7]].forEach(([x, z, turn, period], i) => { put(`duck${i}`, duck, [x, WATER - 0.06, z], { turn }); objects.at(-1).motion = { by: [0, 0.05, 0], period }; });

      const makers = { wolf: props.wolf, goat: props.goat, cabbage: props.cabbages };
      for (const c of CAST) put(c.id, model(makers[c.id]()), [c.home[0], TOP, c.home[1]], { turn: c.turn, name: c.name });

      const alcuin = {
        id: 'alcuin', name: 'Alcuin', pos: [-4.9, ground(-4.9, 19.8), 19.8], yaw: 110, height: 1.72, color: '#6a4a38', stops: [], view: 360, sight: 12,
        states: [{ id: 's1', name: 'Waiting', do: 'watch', exits: [] }],
        talk: [
          { id: 'l1', text: 'I am Alcuin of York. I wrote this puzzle down over 1,200 years ago, to sharpen young minds. How can I help?', choices: [{ text: 'What are the rules?', to: 'l2' }, { text: 'I am stuck. A hint, please.', to: 'l3' }, { text: 'I will try it myself.', to: '' }] },
          { id: 'l2', text: 'The ferry holds you and one passenger. Leave the wolf and goat alone and the goat is eaten. Leave the goat and cabbage alone and the cabbage is eaten.', choices: [{ text: 'And a hint?', to: 'l3' }, { text: 'Thank you.', to: '' }] },
          { id: 'l3', text: 'Two of the three quarrel with the same passenger. Who is it? Take that one first.', choices: [{ text: 'And after that?', to: 'l4' }, { text: 'I see!', to: '' }] },
          { id: 'l4', text: 'Nobody said a passenger may cross only once. Going backwards can be the way forwards.', choices: [{ text: 'Thank you.', to: '' }] },
        ],
      };

      /* ── The rules ─────────────────────────────────────────────── */
      const rules = [], is = (v, value, op = 'is') => ({ type: 'var', var: v, op, value }), set = (v, value) => ({ type: 'set', var: v, value });
      const say = (text) => ({ type: 'say', text }), wait = (seconds) => ({ type: 'wait', seconds }), sound = (name) => ({ type: 'sound', sound: name }), slide = (thing, by, seconds) => ({ type: 'slide', thing, by, seconds });
      const rule = (id, name, when, tests, steps, more) => rules.push({ id, name, when, ...(tests.length && { if: tests }), do: steps, ...more });
      /* Slides count from where a thing began, so a passenger's places are all written that way: [across, along]. */
      const from = (c, x, z, up = 0) => [x - c.home[0], up, z - c.home[1]];
      const place = { ashore: (c, s) => from(c, c.home[0], s ? -c.home[1] : c.home[1]), aboard: (c, s) => from(c, SEAT[0], s ? SEAT[1] - FERRY.crossing : SEAT[1]) };
      const hop = (c, s, out) => {   // up over the edge of the landing and down again
        const gate = from(c, c.home[0] * 0.75, s ? -12.9 : 12.9, 0.3);
        return [slide(c.id, gate, 0.45), wait(0.45), slide(c.id, out ? place.ashore(c, s) : place.aboard(c, s), 0.55), wait(0.6)];
      };
      const others = (id) => CAST.filter((c) => c.id !== id).map((c) => c.id);

      rule('start', 'Setting the scene', { type: 'start' }, [], [sound('river'), { type: 'light', thing: '&Feast lamps', on: false }, say('Lead one passenger aboard, then ring the bell to cross.')]);
      CAST.forEach((c, i) => {
        const when = (where) => ({ type: 'use', thing: c.id, label: `${c.id === 'cabbage' ? 'Carry cabbages' : `Lead the ${c.id}`} ${where}` });
        for (const s of [0, 1]) {
          const bank = s ? 'far' : 'near';
          rule(`board-${c.id}-${s}`, `${c.name} aboard, ${bank} bank`, when('aboard'), [is('busy', 0), is('load', 0), is('side', s), is(c.id, s)], [set('busy', 1), sound(c.call), ...hop(c, s, false), sound('knock'), set('load', i + 1), set('busy', 0)]);
          rule(`ashore-${c.id}-${s}`, `${c.name} ashore, ${bank} bank`, when('ashore'), [is('busy', 0), is('load', i + 1), is('side', s)], [set('busy', 1), ...hop(c, s, true), set('load', 0), set('busy', 0)]);
        }
        rule(`full-${c.id}`, `No room for the ${c.id}`, when('aboard'), [is('busy', 0), is('load', 0, 'not'), is('load', i + 1, 'not')], [say('The ferry holds only one passenger. Lead the other one ashore first.')]);
      });
      const ring = { type: 'use', thing: 'bell', label: 'Ring the bell to cross' };
      for (const s of [0, 1]) {
        const refuse = (id, a, b, free, words, call) => rule(`${id}-${s}`, `Too risky: ${a} and ${b}`, ring, [is('busy', 0), is('side', s), is(a, s), is(b, s), ...free.map((l) => is('load', l, 'not'))], [set('busy', 1), sound(call), say(words), wait(0.6), set('busy', 0)]);
        refuse('danger-goat', 'wolf', 'goat', [1, 2], 'Wait! The wolf is licking its lips. It would eat the goat as soon as you left.', 'wolf');
        refuse('danger-cabbage', 'goat', 'cabbage', [2, 3], 'Wait! The goat is eyeing the cabbages. It would eat them as soon as you left.', 'goat');
        [null, ...CAST].forEach((c, load) => rule(`sail-${s}-${load}`, `Cross ${s ? 'back' : 'over'}${c ? ` with the ${c.id}` : ' alone'}`, ring, [is('busy', 0), is('side', s), is('load', load)], [
          set('busy', 1), { type: 'add', var: 'trips', by: 1 }, sound('bell'), wait(0.5), sound('splash'),
          slide('&Ferry', [0, 0, s ? 0 : -FERRY.crossing], FERRY.seconds), ...(c ? [slide(c.id, place.aboard(c, 1 - s), FERRY.seconds)] : []), wait(FERRY.seconds + 0.1),
          sound('knock'), set('side', 1 - s), ...(c ? [...hop(c, 1 - s, true), set(c.id, 1 - s)] : []), set('load', 0), set('busy', 0),
        ]));
      }
      for (const c of CAST) rule(`home-${c.id}`, `Everyone over, ${c.id} last`, { type: 'becomes', var: c.id, op: 'is', value: 1 }, others(c.id).map((o) => is(o, 1)), [{ type: 'goal', zone: goal }]);
      rule('feast', 'Celebrate', { type: 'goal', zone: goal }, [is('trips', 7)], [sound('chime'), { type: 'light', thing: '&Feast lamps', on: true }, say('Everyone is safe in 7 crossings, the fewest possible!')],
        { else: [sound('chime'), { type: 'light', thing: '&Feast lamps', on: true }, say('Everyone is safe in {Crossings} crossings! It can be done in 7.')] });

      const landed = setLand(scene, land);
      return {
        ...landed, props: models, objects: [...landed.objects, ...objects], people: [alcuin], rules,
        spawn: { pos: [0, TOP, 20.5], yaw: 180 }, water: { level: WATER }, plants: wood(land),
        vars: [{ id: 'trips', name: 'Crossings', start: 0, show: true }, ...[['side', 'Ferry bank'], ['wolf', 'Wolf bank'], ['goat', 'Goat bank'], ['cabbage', 'Cabbage bank'], ['load', 'Who is aboard'], ['busy', 'Busy']].map(([id, name]) => ({ id, name, start: 0, show: false }))],
      };
    });
  }, undefined, { time: 16.4, turn: 302, fog: 135, fill: 1.4, day: 2400 });   // late afternoon, sliding into dusk as you play
}

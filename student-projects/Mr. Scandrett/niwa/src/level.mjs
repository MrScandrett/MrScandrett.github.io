/* level.mjs: the garden as a Game Studio 3D level (pure data): land, water, what is solid, lamps, the gardener and the rules.
 * The engine checks it, walks you round it and decides what F does. scenery.mjs draws something prettier over the same places.
 * x is east, z is south, y is up, in metres. You come in through the torii at the south end. */
import { FORMAT, validateScene } from '../../../../assets/js/rosetta3d/scene.mjs';
import { CELL, packLand } from '../../../../assets/js/rosetta3d/terrain.mjs';

export const COURT = { x: -15, z: -3, width: 12, depth: 7 };                       // the raked sand: its north-west corner and size
export const POND = { x: 9.5, z: 2.4, rx: 6.4, rz: 4.3, level: -0.2 };
export const BRIDGE = { x: 9.5, z0: 7.9, z1: -3.1, rise: 1.15, width: 1.7, parts: 14 };
export const HOUSE = { x: 0, z: -12, w: 13.4, d: 5.6, floor: 0.34, roof: 3.1 };
export const STAGE = { x: 11, z: -9.2, w: 6.4, d: 4.6, floor: 0.34 };
export const KURA = { x: 14.2, z: 13.4, w: 6, d: 4, h: 3.4, floor: 0.16 };          // the shed: open to the north, walls 0.12 thick
export const STAND = { sun: [-9.4, 0.82, -7.4], eaves: [-13, 0.82, -9.8] };          // where the bonsai's pot sits
export const TABLES = { origami: [-4.3, 0.68, -11.7], kintsugi: [0, 0.68, -11.7], kirie: [4.3, 0.68, -11.7] };
export const KOTO = { x: 11, y: 0.66, z: -8.5, length: 2.5 };
export const PRINTER = [12.7, 0.92, 14.62], DESK = [15.75, 0.9, 14.7];
export const PATCH = { x: 8, z: 15.3, top: 0.36 }, PATCH_BEDS = [[9.35, 15.3], [8, 15.3], [6.65, 15.3]];   // three raised beds for fruit
export const LANTERNS = [[-2.1, 8.4], [3.9, -6.3], [3.3, 6.2], [-16.6, -5.2], [17.3, -2.4]];
export const TREES = [   // [kind, x, z, height, style, turn]
  ['cherry', 15.6, -12.6, 6.4, 'moyogi', 2.6], ['cherry', 4.1, 11, 4.1, 'moyogi', 0.6], ['pine', -17.3, 1.6, 4.6, 'shakan', 0.2], ['pine', 3.4, 1.3, 2.9, 'shakan', 0.1], ['pine', -6.1, 11.4, 4.2, 'moyogi', 1.9],
  ['maple', -8.4, -14.6, 5, 'moyogi', 1], ['maple', 17, 6, 4.6, 'moyogi', 3.4], ['maple', -13.6, 9.6, 5.2, 'moyogi', 5], ['pine', 7.4, -15.6, 5, 'moyogi', 0.9],
];
export const ROCKS = [[-7.9, 6.6, 0.7], [4.1, -1.6, 0.8], [15.9, 0.2, 0.9], [14.3, 6.5, 0.7], [5.2, 6.3, 0.55], [-17.6, -2.6, 0.9], [2.3, 10.5, 0.5], [-11, 14.4, 0.8]];
export const STONES = [{ x: 3.1, z: 2.5, r: 0.62 }, { x: 4.1, z: 3.25, r: 0.36 }, { x: 8.9, z: 4.7, r: 0.5 }];   // in the court's own axes
export const STATIONS = ['bonsai', 'sand', 'koto', 'origami', 'kintsugi', 'kirie', 'print', 'computer', 'patch'];
const LABELS = { bonsai: 'Care for the bonsai', sand: 'Rake the sand', koto: 'Sit at the koto', origami: 'Fold paper', kintsugi: 'Mend the bowl', kirie: 'Cut paper', print: 'Use the 3D printer', computer: 'Use the computer', patch: 'Look after the fruit' };

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* 1 at the pond's middle, 0 at its edge, below 0 outside. The shore wobbles so it is not an oval. */
export function pondAt(x, z) { const a = Math.atan2(z - POND.z, x - POND.x), wobble = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return 1 - Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) / wobble; }
export function ground(x, z) {
  const mound = (cx, cz, r, h) => h * smooth(r, 0, Math.hypot(x - cx, z - cz));
  const edge = mound(-18.5, -17, 9, 1.5) + mound(19, -17, 7, 1.3) + mound(-19, 12, 6.5, 1) + mound(-7, 13.5, 4, 0.55) + mound(3.6, 1, 2.3, 0.35) + mound(18.5, 5, 4, 0.8) + mound(8, -17.5, 5, 0.9);
  const flat = Math.min(1, smooth(0, 1.6, Math.max(Math.abs(x + 9) - 6.4, Math.abs(z - 0.5) - 3.9)), smooth(0, 1.4, Math.max(Math.abs(x) - 7, Math.abs(z + 12) - 3.6)), smooth(0, 1.4, Math.max(Math.abs(x - 11) - 3.6, Math.abs(z + 9.2) - 2.8)), smooth(0, 1, Math.max(Math.abs(x - 9.5) - 1.4, Math.abs(z - 2.4) - 6.6)), smooth(0, 1, Math.max(Math.abs(x - 14) - 3.4, Math.abs(z - 12.4) - 3.6)), smooth(0, 1, Math.max(Math.abs(x - PATCH.x) - 2.2, Math.abs(z - PATCH.z) - 1.6)));
  return edge * flat - 1.25 * smooth(-0.02, 0.42, pondAt(x, z));
}
/* The bridge deck at 0 (south end) to 1 (north end): how high, and how steep. */
export const deck = (t) => ({ z: BRIDGE.z0 + (BRIDGE.z1 - BRIDGE.z0) * t, y: 0.05 + BRIDGE.rise * Math.sin(t * Math.PI) ** 1.1 });

/* `stands`: [x, z] of each favorite standing in the garden, so you walk round it. */
export function makeLevel({ stones = STONES, stands = [] } = {}) {
  const cells = 64, row = cells + 1, half = cells * CELL / 2, heights = new Float32Array(row * row), paint = new Uint8Array(row * row);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) heights[j * row + i] = ground(i * CELL - half, j * CELL - half);
  const objects = [], solid = (id, pos, size, more = {}) => objects.push({ id, type: 'box', pos, size, ...more });
  solid('wall-n', [0, 1.1, -19.4], [42, 2.6, 0.5]); solid('wall-s', [0, 1.1, 18.4], [42, 2.6, 0.5]); solid('wall-w', [-20.4, 1.1, -0.5], [0.5, 2.6, 38]); solid('wall-e', [20.4, 1.1, -0.5], [0.5, 2.6, 38]);
  for (const s of [-1, 1]) solid(`torii${s}`, [s * 1.9, 1.7, 13.4], [0.36, 3.4, 0.36]);
  solid('house-floor', [HOUSE.x, HOUSE.floor / 2, HOUSE.z], [HOUSE.w, HOUSE.floor, HOUSE.d]); solid('house-roof', [HOUSE.x, HOUSE.roof, HOUSE.z], [HOUSE.w + 1.4, 0.2, HOUSE.d + 1.6]); solid('house-back', [HOUSE.x, 1.7, HOUSE.z - HOUSE.d / 2 + 0.15], [HOUSE.w, 2.8, 0.2]);
  for (const s of [-1, 1]) solid(`house-side${s}`, [s * (HOUSE.w / 2 - 0.12), 1.7, HOUSE.z - 1], [0.16, 2.8, HOUSE.d - 2.2]);
  for (const x of [-6.4, -2.15, 2.15, 6.4]) solid(`post${x}`, [x, 1.7, HOUSE.z + HOUSE.d / 2 - 0.35], [0.16, 2.8, 0.16]);
  for (const [id, [x, y, z]] of Object.entries(TABLES)) solid(`st-${id}`, [x, (y + HOUSE.floor) / 2, z], [1.7, y - HOUSE.floor, 1.05]);
  solid('st-bonsai', [STAND.sun[0], STAND.sun[1] / 2, STAND.sun[2]], [1.15, STAND.sun[1], 0.75], { group: 'bonsai' }); solid('eaves-shelf', [STAND.eaves[0], STAND.eaves[1] / 2, STAND.eaves[2]], [2.5, STAND.eaves[1], 0.75], { group: 'bonsai' });
  for (const s of [-1, 1]) for (const b of [-1, 1]) solid(`eaves${s}${b}`, [STAND.eaves[0] + s * 1.5, 1.2, STAND.eaves[2] + b * 0.75], [0.12, 2.4, 0.12]);
  solid('st-sand', [-2.35, 0.55, 1.4], [0.35, 1.1, 1.5]);
  stones.forEach((s, i) => solid(`stone${i}`, [COURT.x + s.x, s.r * 0.6, COURT.z + s.z], [s.r * 1.45, s.r * 1.5, s.r * 1.45]));
  solid('stage', [STAGE.x, STAGE.floor / 2, STAGE.z], [STAGE.w, STAGE.floor, STAGE.d]); solid('st-koto', [KOTO.x, 0.55, KOTO.z], [KOTO.length + 0.1, 0.45, 0.5]); solid('player-seat', [KOTO.x - 0.6, 0.8, KOTO.z - 0.6], [0.7, 0.95, 0.55]);
  { const { x, z, w, d, h, floor } = KURA; solid('kura-floor', [x, floor / 2, z], [w, floor, d]); solid('kura-roof', [x, h - 0.05, z], [w, 0.2, d]); solid('kura-back', [x, h / 2, z + d / 2 - 0.08], [w, h, 0.16]); solid('kura-beam', [x, 2.95, z - d / 2 + 0.06], [w - 1.6, 0.8, 0.12]);
    for (const s of [-1, 1]) { solid(`kura-side${s}`, [x + s * (w / 2 - 0.08), h / 2, z], [0.16, h, d]); solid(`kura-front${s}`, [x + s * (w / 2 - 0.4), h / 2, z - d / 2 + 0.06], [0.8, h, 0.12]); } solid('kura-shelf', [x + w / 2 - 0.36, 1, z - 0.3], [0.4, 1.7, 1.45]); solid('telescope', [x - w / 2 + 0.55, 0.7, z - d / 2 + 0.62], [0.4, 1.1, 0.4]);
    for (const [id, [px, py, pz]] of [['print', PRINTER], ['computer', DESK]]) solid(`st-${id}`, [px, (py + floor) / 2, pz], [1.5, py - floor, 0.85]);
    objects.push({ id: 'shed-lamp', type: 'box', solid: false, pos: [x, h - 0.27, z], size: [0.5, 0.05, 0.5], color: '#e9fbff', light: { kind: 'glow', color: '#c9f1ff', power: 6, reach: 7 } }); }
  solid('st-patch', [PATCH.x, PATCH.top / 2 + 0.1, PATCH.z], [3.9, PATCH.top + 0.2, 1.3]);
  for (let i = 0; i < BRIDGE.parts; i++) {
    const a = deck(i / BRIDGE.parts), b = deck((i + 1) / BRIDGE.parts), long = Math.hypot(a.z - b.z, a.y - b.y), tilt = Math.atan2(b.y - a.y, a.z - b.z) * 180 / Math.PI, y = (a.y + b.y) / 2, z = (a.z + b.z) / 2;
    solid(`deck${i}`, [BRIDGE.x, y - 0.08, z], [BRIDGE.width, 0.16, long + 0.03], { rot: [tilt, 0, 0] });
    for (const s of [-1, 1]) solid(`rail${i}${s}`, [BRIDGE.x + s * (BRIDGE.width / 2 - 0.05), y + 0.4, z], [0.1, 0.8, long + 0.03], { rot: [tilt, 0, 0] });
  }
  stands.forEach(([x, z], i) => solid(`stand${i}`, [x, ground(x, z) + 0.55, z], [0.5, 1.1, 0.5]));
  TREES.forEach(([, x, z, h], i) => solid(`trunk${i}`, [x, ground(x, z) + 1, z], [h * 0.1, 2.4, h * 0.1]));
  ROCKS.forEach(([x, z, r], i) => solid(`rock${i}`, [x, ground(x, z) + r * 0.35, z], [r * 1.4, r * 1.1, r * 1.3]));
  LANTERNS.forEach(([x, z], i) => { const y = ground(x, z); solid(`lantern${i}`, [x, y + 0.7, z], [0.5, 1.4, 0.5]); objects.push({ id: `flame${i}`, type: 'box', solid: false, pos: [x, y + 1.13, z], size: [0.24, 0.2, 0.24], color: '#ffe2b0', light: { kind: 'glow', color: '#ffb765', power: 5, reach: 8, flicker: true } }); });
  for (const [id, x, z] of [['andon', 2.2, -13.9], ['lamp-w', -4.3, -12.6], ['lamp-e', 4.3, -12.6]]) objects.push({ id, type: 'box', solid: false, pos: [x, id === 'andon' ? 0.84 : 2.5, z], size: [0.34, 0.5, 0.34], color: '#fff0d6', light: { kind: 'glow', color: '#ffcf92', power: id === 'andon' ? 3 : 6, reach: 8 } });

  const vars = [...STATIONS, 'bridge', 'hana'].map((id) => ({ id, name: id, start: 0 })), add = (v) => [{ type: 'add', var: v, by: 1 }];
  const rules = STATIONS.map((id) => ({ id: `open-${id}`, when: { type: 'use', thing: id === 'bonsai' ? '&bonsai' : `st-${id}`, label: LABELS[id] }, do: add(id) }));
  rules.push({ id: 'on-bridge', when: { type: 'enter', who: '@player', zone: 'mid-bridge' }, do: add('bridge') });
  const line = (id, text, choices = []) => ({ id, text, choices }), bye = { text: 'Thank you.', to: '' };
  const people = [{
    id: 'hana', name: 'Hana', pos: [-4.4, 0, 7.4], yaw: 90, height: 1.58, color: '#5d7f5c', walk: 0.8, sight: 9, view: 360, stops: [[-4.4, 0, 7.4], [1.4, 0, 5], [0.9, 0, -4.5], [-5.6, 0, -6]], tour: 'back', rest: 7,
    states: [{ id: 'sweep', name: 'Looking after the garden', do: 'patrol', exits: [{ when: 'near', value: 2.6, to: 'greet' }] }, { id: 'greet', name: 'Saying hello', do: 'watch', says: 'Konnichiwa!', exits: [{ when: 'far', value: 4.5, to: 'sweep' }] }],
    talk: [
      line('hi', 'Welcome to the garden. I sweep the paths. The little tree on the stand is yours now. What would you like to know?', [{ text: 'How do I keep it alive?', to: 'tree' }, { text: 'May I speed up time?', to: 'time' }, { text: 'How does the nursery work?', to: 'nursery' }, { text: 'Why is the family angry?', to: 'family' }, { text: 'What else is here?', to: 'tour' }, bye]),
      line('nursery', 'Order seeds and pots on the computer in the shed. Plant one and give it three days. Then sell it, or keep it. Open Nursery at the top to do both. I water what is on the racks, but only you can trim. A tidy tree earns more.', [{ text: 'What if I run out of room?', to: 'room' }, { text: 'Something else', to: 'hi' }, bye]),
      line('room', 'Build another rack. Or make a tree your favorite and stand it in the garden. Those take up no room, and they are why people come.', [{ text: 'Something else', to: 'hi' }, bye]),
      line('family', 'Old Sōbei wanted an heir with patience, a calm mind and a habit of making people happy. He had met his family, so he told us to look further. We found you. They have read the family tree three times, and they still ask me who you are. So they shout at the gate, and set you dares. Do what they ask before the next visit and they have to pay you.', [{ text: 'Could they take the garden?', to: 'seal' }, { text: 'Something else', to: 'hi' }, bye]),
      line('seal', 'Not once you hold the family seal. What Sōbei asked for is in the deed: open Nursery and read it. Work hard. They are hoping you will not.', [{ text: 'Something else', to: 'hi' }, bye]),
      line('tree', 'Look before you water. Dry on top: give it a long drink. Still wet: walk away. More bonsai drown than dry out.', [{ text: 'And the rest of the year?', to: 'year' }, { text: 'Something else', to: 'hi' }, bye]),
      line('year', 'Feed it while it grows. Trim the long shoots. Shelter a maple from the great heat. Repot as winter ends. And listen for the wind bell: I ring it when something is wrong.', [{ text: 'Something else', to: 'hi' }, bye]),
      line('time', 'You may. Days pass faster, but the tree gets thirsty just as fast. Folding paper for a minute could be a whole summer to it.', [{ text: 'What if it dies?', to: 'death' }, { text: 'Something else', to: 'hi' }, bye]),
      line('death', 'Then we are sorry, and we learn why. I always keep a seedling. When you go home, I water for you, so come back when you can.', [{ text: 'Something else', to: 'hi' }, bye]),
      line('tour', 'The tea house has paper to fold, a broken bowl and a knife for cutting pictures. Otone plays koto across the bridge. By the gate is a fruit garden, where the fruit is not always round. And there is always sand to rake.', [{ text: 'What is in the old shed?', to: 'shed' }, { text: 'Who is Otone?', to: 'otone' }, { text: 'Something else', to: 'hi' }, bye]),
      line('shed', 'The future, mostly. A 3D printer, a bed in the ceiling, and the computer we buy everything on. It is from 2003. It asks to update every morning, and every morning I say no.', [{ text: 'What does the printer make?', to: 'molds' }, { text: 'Something else', to: 'hi' }, bye]),
      line('molds', 'Molds for fruit. Put one on while the fruit is small, and a watermelon comes out square. I asked the watermelon if it minded. It was quite calm about it.', [{ text: 'Something else', to: 'hi' }, bye]),
      line('otone', 'A karakuri: a clockwork doll. People built them here 300 years ago, to serve tea and shoot arrows. Ours chooses how to play each phrase by herself. Ask her to invent something.', [{ text: 'Something else', to: 'hi' }, bye]),
    ],
  }];
  return validateScene({ format: FORMAT, version: 1, name: 'Niwa', units: 'm', up: 'Y', bounds: 60, spawn: { pos: [0, 0, 13.4], yaw: 180 }, objects, people, vars, rules, zones: [{ id: 'mid-bridge', label: 'The bridge', pos: [BRIDGE.x, 1.6, (BRIDGE.z0 + BRIDGE.z1) / 2], size: [2, 2.4, 2], area: true }],
    sky: { time: 15.6, turn: -25, fog: 95, fill: 1, day: 0 }, terrain: packLand({ cells, heights, paint }), water: { level: POND.level } });
}

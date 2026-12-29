// The fairground, as a Game Studio 3D level: plain data that Game Studio can open. No drawing here.
// Metres, Y up. The game booths stand in a row at the front; the two rides are behind them.
export const RING_X = -13, CAN_X = -6.5, WHEEL_X = 0, STRONG_X = 6.5;
export const FERRIS = { x: -9, y: 10.1, z: -28, r: 7.6, cars: 12 }, ELEPHANTS = { x: 11, z: -26, r: 5.4, count: 6 };
export const COUNTER = { y: 0.95, z: 1.15 }, TABLE = { y: 0.9, z: -1.85, deep: 2.3 }, SHELF = { y: 0.85, z: -1.7 };
export const RING = { r: 0.15, thick: 0.03 }, BALL = 0.11, CAN = { w: 0.2, h: 0.28, gap: 0.24 };
export const SKIES = {
  dusk: { time: 17.15, turn: 62, fog: 175, fill: 2, day: 0 },
  night: { time: 21, turn: 200, fog: 150, fill: 2, day: 0 },
  day: { time: 13.5, turn: 30, fog: 180, fill: 1.1, day: 0 },
};

// Names, points and colours are the Purple Group's. `top` is how high a ring has to come down over; `rest` is where it ends up.
const bottle = (id, name, x, z, points, color) => ({ id, kind: 'bottle', name, points, color, pos: [RING_X + x, TABLE.y, z], top: TABLE.y + 0.4, rest: TABLE.y + 0.235 });
const animal = (id, name, x, z, points, color) => ({ id, kind: 'animal', name, points, color, pos: [RING_X + x, TABLE.y, z], top: TABLE.y + 0.36, rest: TABLE.y + 0.17 });
export const TARGETS = [
  bottle('blue', 'Blue Bottle', -1.22, -2.3, 10, '#4ca3ff'), bottle('red', 'Red Bottle', -0.35, -2.6, 15, '#ff5a4d'),
  bottle('green', 'Green Bottle', 0.35, -2.3, 10, '#42b96f'), bottle('gold', 'Gold Bottle', 1.25, -2.7, 20, '#ffc33d'),
  animal('bear', 'Bear Buddy', -0.8, -1.35, 25, '#b47745'), animal('kitty', 'Kitty Prize', 0, -1.5, 30, '#9b8fe8'), animal('dino', 'Dino Pal', 0.8, -1.35, 25, '#59b861'),
];
export const CAN_COLORS = ['#4ca3ff', '#ff5a4d', '#42b96f', '#ffc33d', '#9b8fe8'];

export function buildFair(sky = 'dusk') {
  const objects = [{ id: 'ground', type: 'box', name: 'Fairground', pos: [0, -0.5, -8], size: [110, 1, 110], rot: [0, 0, 0], color: '#6f9a55', solid: true }];
  const box = (id, group, tag, pos, size, color, extra = {}) => objects.push({ id, group, tag, type: 'box', pos, size, rot: [0, 0, 0], color, solid: true, ...extra });
  const lamp = (id, pos, power = 9, reach = 8, color = '#ffd08a') => objects.push({ id, group: 'Lamps', type: 'ball', pos, size: [0.2, 0.2, 0.2], rot: [0, 0, 0], color, solid: false, light: { kind: 'glow', color, power, reach } });

  for (const [x, name] of [[RING_X, 'Ring Toss'], [CAN_X, 'Ball Slingshot']]) {
    const key = x === RING_X ? 'ring' : 'can';
    box(`${key}-counter`, name, 'counter', [x, COUNTER.y / 2, COUNTER.z], [3.6, COUNTER.y, 0.5], '#c73529');
    box(`${key}-back`, name, 'wall', [x, 1.6, -3.5], [3.9, 3.2, 0.12], '#2f5f9e');
    for (const side of [-1, 1]) box(`${key}-side${side}`, name, 'wall', [x + side * 1.95, 1.6, -1.3], [0.1, 3.2, 4.4], '#2f5f9e');
    lamp(`${key}-lamp`, [x, 3, -0.4], 15, 7);
  }
  box('ring-table', 'Ring Toss', 'table', [RING_X, TABLE.y / 2, TABLE.z], [3.1, TABLE.y, TABLE.deep], '#8a5a34');
  for (const t of TARGETS) { const [w, h] = t.kind === 'bottle' ? [0.13, 0.38] : [0.2, 0.33]; box(`target-${t.id}`, 'Ring Toss', t.kind, [t.pos[0], TABLE.y + h / 2, t.pos[2]], [w, h, w], t.color); }
  for (let i = 0; i < 6; i++) box(`ring${i}`, 'Rings', 'ring', [RING_X + 1.05, COUNTER.y + RING.thick * (i + 0.5), COUNTER.z], [RING.r * 2, RING.thick, RING.r * 2], '#ffe066', { physics: { weight: 0.2, bounce: 0.35, grip: 0.4 } });

  box('can-shelf', 'Ball Slingshot', 'shelf', [CAN_X, SHELF.y / 2, SHELF.z], [1.9, SHELF.y, 0.6], '#8a5a34');
  let n = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col <= row; col++)
    box(`can${n++}`, 'Cans', 'can', [CAN_X + (col - row / 2) * CAN.gap, SHELF.y + CAN.h * (4 - row + 0.5), SHELF.z], [CAN.w, CAN.h, CAN.w], CAN_COLORS[row], { physics: { weight: 0.35, bounce: 0.1, grip: 0.7 } });
  for (let i = 0; i < 5; i++) objects.push({ id: `ball${i}`, group: 'Balls', tag: 'ball', type: 'ball', pos: [CAN_X + 0.62 + i * 0.25, COUNTER.y + BALL, COUNTER.z], size: [BALL * 2, BALL * 2, BALL * 2], rot: [0, 0, 0], color: '#f5efe2', solid: true, physics: { weight: 1.6, bounce: 0.35, grip: 0.6 } });

  box('wheel-stand', 'Prize Wheel', 'stand', [WHEEL_X, 0.2, -1.75], [2.4, 0.4, 1], '#7a351f');
  box('strong-tower', 'Strongman', 'tower', [STRONG_X, 2.7, -1.75], [0.9, 5.4, 0.3], '#c73529');
  box('strong-pad', 'Strongman', 'pad', [STRONG_X, 0.17, -0.2], [0.62, 0.34, 0.62], '#3b4258');
  box('ferris-deck', 'Ferris Wheel', 'deck', [FERRIS.x, 0.25, FERRIS.z + 0.4], [8, 0.5, 4.6], '#814622');
  for (const [x, y, id] of [[WHEEL_X - 1.3, 4.95, 'wheel-a'], [WHEEL_X + 1.3, 4.95, 'wheel-b'], [STRONG_X - 1, 6.5, 'strong-a'], [STRONG_X + 1, 6.5, 'strong-b']]) lamp(`${id}-lamp`, [x, y, -0.3], 15, 9);
  lamp('ferris-lamp', [FERRIS.x, 3, FERRIS.z + 3.4], 30, 16, '#ffe0a8'); lamp('elephant-lamp', [ELEPHANTS.x, 4.2, ELEPHANTS.z + 4], 34, 17, '#ffcf9a');
  return { format: 'classroomos-scene3d', version: 1, name: 'Carnival Mini Games', bounds: 50, spawn: { pos: [0, 0.05, 9], yaw: 180 }, objects, zones: [], sky: { ...SKIES[sky] } };
}

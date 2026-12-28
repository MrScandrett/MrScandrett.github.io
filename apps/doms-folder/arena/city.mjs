// The city, as a Game Studio 3D level: plain data that Game Studio can open. No drawing here.
// Towers are stacks of loose blocks, so the studio's physics decides how they fall.
export const HALF = 28, PITCH = 10.5, STOREY = 1.5, CAR = 30, TANK = 24;
export const SKIES = {
  day: { time: 14.2, turn: 25, fog: 175, fill: 1.15, day: 0 },
  sunset: { time: 16.4, turn: 150, fog: 170, fill: 1.45, day: 1500 },     // the sun goes down while you fight
  night: { time: 21.5, turn: 0, fog: 140, fill: 1.9, day: 0 },
};
const PARKS = new Set(['0,3', '3,0', '4,3']);

/** The same run of random numbers every time, so everyone gets the same city. */
export function randomFor(seed) {
  let s = (seed * 1597334677) >>> 0;
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const round = (v) => Math.round(v * 100) / 100;

/** `packLand` is the studio's own (rosetta3d/terrain.mjs). */
export function buildCity(packLand, sky = 'sunset') {
  const random = randomFor(7), objects = [{ id: 'ground', type: 'box', name: 'City', pos: [0, -0.5, 0], size: [HALF * 2, 1, HALF * 2], rot: [0, 0, 0], color: '#ffffff', solid: true }];
  const loose = (id, group, tag, pos, size, weight, color, turn = 0) => objects.push({ id, group, tag, type: 'box', pos: pos.map(round), size, rot: [0, turn, 0], color, solid: true, physics: { weight, bounce: 0, grip: 0.9 } });
  const looks = ['#d9cbb2', '#7fa9b8', '#b5705a', '#6e7f93', '#c9a86a'], parks = [];
  let n = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const x = (i - 2) * PITCH, z = (j - 2) * PITCH;
    if (i === 2 && j === 2) continue;                         // the plaza where you start
    if (PARKS.has(`${i},${j}`)) { parks.push([x, z]); continue; }
    const far = Math.max(Math.abs(i - 2), Math.abs(j - 2)), pair = random() < 0.3, spots = pair ? [[-1.55, -1.2], [1.55, 1.2]] : [[0, 0]];
    for (const [dx, dz] of spots) {
      const wide = pair ? 2.4 : round(3.3 + random() * 0.9), floors = pair ? 3 + Math.floor(random() * 2) : 4 + Math.floor(random() * (far === 1 ? 3 : 2)), look = Math.floor(random() * looks.length), group = `Tower ${++n}`;
      for (let f = 0; f < floors; f++) loose(`t${n}-${f}`, group, 'block', [x + dx, STOREY * (f + 0.5), z + dz], [wide, STOREY, wide], Math.round(wide * wide * 45), looks[look]);
      if (!pair && random() < 0.55) loose(`t${n}-tank`, group, 'tank', [x + dx + 0.5, STOREY * floors + 0.35, z + dz - 0.4], [0.8, 0.7, 0.8], TANK, '#c8553d');
    }
  }
  const paints = ['#d8453a', '#f2b632', '#3f8fd2', '#f4f1ea', '#4fa36b'];
  for (let c = 0; c < 14; c++) {
    const along = c % 2 === 0, lane = ((Math.floor(c / 2) % 4) - 1.5) * PITCH + (c % 4 < 2 ? 1 : -1), at = -21 + (c * 13.7) % 42, pos = along ? [at, 0.36, lane] : [lane, 0.36, at];
    loose(`car${c}`, 'Cars', 'car', pos, [0.95, 0.7, 1.9], CAR, paints[c % paints.length], along ? 90 : 0);
  }
  for (const [i, [x, z]] of [[-1.5, -1.5], [0.5, -1.5], [1.5, -0.5], [1.5, 1.5], [-0.5, 1.5], [-1.5, 0.5]].entries()) objects.push({ id: `lamp${i}`, group: 'Street lamps', type: 'box', pos: [x * PITCH + 2.6, 2.3, z * PITCH + 2.6], size: [0.34, 0.2, 0.34], rot: [0, 0, 0], color: '#ffe2ad', solid: false, light: { kind: 'glow', color: '#ffc37a', power: 16, reach: 11 } });

  // The island under the city: a beach, then the sea.
  const cells = 128, row = cells + 1, heights = new Float32Array(row * row), paint = new Uint8Array(row * row);
  for (let j = 0; j < row; j++) for (let i = 0; i < row; i++) {
    const x = i * 0.75 - 48, z = j * 0.75 - 48, r = (x ** 6 + z ** 6) ** (1 / 6) - 1.6 * Math.sin(x * 0.17) * Math.cos(z * 0.21), k = Math.min(1, Math.max(0, (r - 32.5) / 9)), h = -0.06 - 5 * k * k * (3 - 2 * k);
    heights[j * row + i] = h; paint[j * row + i] = r > 32 ? 3 : 0;
  }
  const at = [], pines = [];
  for (const [x, z] of parks) for (let k = 0; k < 13; k++) { const a = random() * 6.28, d = Math.sqrt(random()) * 2.8; at.push(round(x + Math.cos(a) * d), round(z + Math.sin(a) * d), round(0.8 + random() * 1.1)); }
  for (let k = 0; k < 150; k++) { const a = k / 150 * 4, side = Math.floor(a), t = (a - side) * 60 - 30, o = 29.2 + random() * 2; const [x, z] = [[t, -o], [o, t], [-t, o], [-o, -t]][side]; pines.push(round(x), round(z), round(0.35 + random() * 0.4)); }
  return { format: 'classroomos-scene3d', version: 1, name: 'Creature Battleground', bounds: HALF - 0.8, spawn: { pos: [0, 0.05, 0], yaw: 180 }, objects, zones: [], sky: { ...SKIES[sky] }, water: { level: -0.9 }, terrain: packLand({ cells, heights, paint }), plants: [{ kind: 'bush', at }, { kind: 'pine', at: pines }] };
}

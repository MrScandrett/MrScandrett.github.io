/* rosetta3d/testing-grounds.mjs: the first playtest level, as plain scene data (see scene.mjs).
 * Everything is measured in metres on purpose: students compare their character with real sizes.
 * tests/rosetta3d.test.mjs walks a 1.7 m character through every station, so moving one means running it. */
import { FORMAT, validateScene } from './scene.mjs';

const objects = [];
const zones = [];
const box = (id, pos, size, color, extra = {}) => objects.push({ id, type: 'box', pos, size, color, ...extra });
/* A block given by its footprint centre and the height of its top. */
const block = (id, x, z, w, d, top, color, bottom = 0) => box(id, [x, (top + bottom) / 2, z], [w, top - bottom, d], color);
/* A ramp rising towards -Z from (x, z) at floor level; its top edge meets `rise`. */
function ramp(id, x, z, width, rise, degrees, color) {
  const a = degrees * Math.PI / 180, length = rise / Math.sin(a), thick = 0.4;
  const run = rise / Math.tan(a);
  box(id, [x, rise / 2 - Math.cos(a) * thick / 2, z - run / 2 - Math.sin(a) * thick / 2], [width, thick, length], color, { rot: [degrees, 0, 0] });
  return z - run;
}
const zone = (id, label, pos, size, hint) => zones.push({ id, label, pos, size, hint });

box('ground', [0, -0.5, 0], [60, 1, 60], '#7f9b78');

// Stairs: ten 18 cm risers with 30 cm treads, about what a building uses.
for (let i = 0; i < 10; i++) block(`stair-${i + 1}`, -12, -4.15 - i * 0.3, 3, 0.3, 0.18 * (i + 1), i % 2 ? '#c9a46a' : '#d8b67e');
block('stairs-top', -12, -8.5, 3, 3, 1.8, '#c9a46a');
zone('stairs', 'Climb the stairs', [-12, 2.6, -8.6], [3, 1.6, 2.4], 'Each step is 18 cm tall. Just walk at them.');

// A ramp you can walk up (25°) beside one you can't (55°).
const rampTop = ramp('ramp-25', -5.5, -4, 3, 1.8, 25, '#6fa3b8');
block('ramp-top', -5.5, rampTop - 1.5, 3, 3, 1.8, '#6fa3b8');
zone('ramp', 'Walk up the 25° ramp', [-5.5, 2.6, rampTop - 1.5], [3, 1.6, 2.4], 'A slope under 45° counts as floor.');
const steepTop = ramp('ramp-55', -1, -6, 3, 2.6, 55, '#b86f6f');
block('steep-top', -1, steepTop - 1.5, 3, 3, 2.6, '#b86f6f');
zone('steep', 'Test the 55° slope', [-1, 0.9, -5.9], [3, 1.8, 0.9], 'Walk into it. Can your character stand on it?');

// Crates to hop up: 0.5, 1.0 and 1.5 m, each one jump above the last.
block('crate-1', 5, -5, 1.6, 1.6, 0.5, '#a8794a');
block('crate-2', 5, -6.8, 1.6, 1.6, 1.0, '#96683c');
block('crate-3', 5, -8.6, 1.6, 1.6, 1.5, '#845830');
zone('crates', 'Jump to the top crate', [5, 2.2, -8.6], [1.6, 1.4, 1.6], 'Jump, then keep holding forward.');

// Three gaps between raised platforms: 1, 2 and 3 m. The last needs a running jump.
// At 1.6 m they are too tall to jump onto from the ground, so there is no way round the gaps.
const steps = (id, x, colour) => { for (let i = 0; i < 6; i++) block(`${id}-${i + 1}`, x, 4.8 - i * 0.6, 2.6, 0.6, 1.6 * (i + 1) / 7, colour); };
steps('gap-step', 12, '#8d86b5');
block('gap-1', 12, 0, 2.6, 3, 1.6, '#8d86b5');
block('gap-2', 12, -4, 2.6, 3, 1.6, '#7b74a6');
block('gap-3', 12, -9, 2.6, 3, 1.6, '#6a6397');
block('gap-4', 12, -15, 2.6, 3, 1.6, '#595289');
zone('gaps', 'Clear the 3 m gap', [12, 2.4, -15], [2.6, 1.6, 3], 'Hold run before you leave the edge.');

// A ferry across 14 m. Movers reach down to the ground and stop 1 m short of the ledges, so nobody gets squashed.
steps('ferry-step', 18.5, '#b58a86');
block('ferry-start', 18.5, 0, 2.6, 3, 1.6, '#b58a86');
box('ferry-deck', [18.5, 0.8, -3.7], [2.6, 1.6, 2.4], '#e0b13c', { motion: { by: [0, 0, -10.6], period: 16 } });
block('ferry-end', 18.5, -18, 2.6, 3, 1.6, '#97635e');
zone('ferry', 'Ride the ferry across', [18.5, 2.4, -18], [2.6, 1.6, 3], 'Jump aboard, stand still, jump off. Why do you move with it?');

// A lift: a tall block that rises out of the floor.
box('lift-block', [-18, -1.5, -4], [2.4, 3.1, 2.4], '#e0b13c', { motion: { by: [0, 2.95, 0], period: 10 } });
block('lift-ledge', -18, -6.75, 2.4, 3, 3, '#7fa37a');
zone('lift', 'Take the lift to the ledge', [-18, 3.8, -6.9], [2.4, 1.6, 2.4], 'Stand on the yellow square and wait. The ledge is 3 m up.');

// A tunnel with a 1.2 m ceiling: too low to stand in.
block('tunnel-left', -14.85, 9, 0.3, 4, 1.6, '#8fa0ad');
block('tunnel-right', -13.15, 9, 0.3, 4, 1.6, '#8fa0ad');
block('tunnel-roof', -14, 9, 1.4, 4, 1.6, '#778896', 1.2);
zone('tunnel', 'Crouch through the tunnel', [-14, 0.6, 8], [1.4, 1, 1.4], 'The ceiling is 1.2 m high. Let go of crouch inside and see what happens.');

// A doorway the size of a real one: 0.9 m wide, 2.05 m tall.
block('wall-left', -8.2, 9, 5.5, 0.3, 3, '#c7cdd4');
block('wall-right', -1.8, 9, 5.5, 0.3, 3, '#c7cdd4');
block('lintel', -5, 9, 0.9, 0.3, 3, '#aab2bc', 2.05);
zone('doorway', 'Fit through the doorway', [-5, 1, 10.2], [1.6, 2, 1.2], 'The opening is 0.9 m wide and 2.05 m tall.');

// Pillars to weave the camera and the character through.
for (let i = 0; i < 5; i++) block(`pillar-${i + 1}`, 5 + (i % 2) * 2, 6 + i * 2.2, 0.7, 0.7, 3, '#b5a78f');
zone('slalom', 'Weave to the end of the pillars', [6, 1, 17], [5, 2, 1.4], 'Drag the view as you go. Does the camera behave?');

// Low walls round the edge.
for (const [id, x, z, w, d] of [['n', 0, -29.75, 60, 0.5], ['s', 0, 29.75, 60, 0.5], ['w', -29.75, 0, 0.5, 59], ['e', 29.75, 0, 0.5, 59]]) block(`edge-${id}`, x, z, w, d, 1.2, '#66795f');

export const TESTING_GROUNDS = validateScene({
  format: FORMAT, version: 1, name: 'Testing Grounds', units: 'm', up: 'Y', bounds: 29.2,
  spawn: { pos: [0, 0, 3], yaw: 180 }, objects, zones,
});

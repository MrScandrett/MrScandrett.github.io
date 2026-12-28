/* rosetta3d/scene-edit.mjs: every change the scene editor can make (pure: no DOM or Three.js).
 *
 *   let { scene, ids } = addPiece(level, 'stairs', [4, 0, -6]);
 *   scene = turn(scene, ids, 90);
 *
 * Each function returns a new scene and never alters the one it was given. Untouched objects stay the very same
 * JavaScript objects, so undo is a list of scenes, and the view can tell what changed with ===.
 * A "thing" is an object, a goal zone, a person, one of a person's stops ('guard-1@2'), or the start (START). The floor is the object called FLOOR; it is part of the
 * level's settings, so it cannot be selected, moved or deleted like the rest.
 */
import { createWorld } from './controller.mjs';
import { FORMAT, MAX_JOINTS, MAX_LOOSE, motionAt, rotationAxes, validateScene } from './scene.mjs';
import { MAX_LAMPS, checkSky, skyAt } from './lighting.mjs';
import { volumeOf } from './physics.mjs';
import { MAX_PEOPLE, PEOPLE_PIECES } from './minds.mjs';
import { createNav } from './nav.mjs';
import { HEALTH, MAX_ITEMS, checkHealth } from './quest.mjs';
import { MAX_RULES, MAX_VARS, canBeIt, emptySlots, goalsOf, makeStep, mapPerson, mapRefs, mendRules, scripts, unitsOf } from './rules.mjs';
import { heightAt, packLand, readLand } from './terrain.mjs';

export const START = '@start';
export const FLOOR = 'ground';
export const MAX_THINGS = 500;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const tidy = (n) => Math.round(n * 1e4) / 1e4 + 0;
const vec = (v) => v.map(tidy);
const plus = (a, b) => a.map((v, i) => v + b[i]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'thing';

/* ── Pieces: what the Add buttons make. Origin at floor level, facing +Z. ── */
const box = (pos, size, color, extra = {}) => ({ type: 'box', pos, size, rot: [0, 0, 0], color, solid: true, ...extra });
const wallWithDoor = (w, h, d, z, door, color) => {
  const side = (w - door) / 2;
  return [box([-(door + side) / 2, h / 2, z], [side, h, d], color), box([(door + side) / 2, h / 2, z], [side, h, d], color), box([0, (h + 2.1) / 2, z], [door, h - 2.1, d], color)];
};
const ramp = (rise, degrees, width, color) => {
  const a = degrees * Math.PI / 180, run = rise / Math.tan(a), thick = 0.4;
  return box([0, rise / 2 - Math.cos(a) * thick / 2, -Math.sin(a) * thick / 2], [width, thick, run / Math.cos(a)], color, { rot: [degrees, 0, 0] });
};
const goal = (pos = [0, 1, 0], size = [2, 2, 2]) => ({ pos, size, label: 'Reach this spot', hint: '' });

const loose = (type, pos, size, color, weight, more = {}) => ({ type, pos, size, rot: [0, 0, 0], color, solid: true, physics: { weight, bounce: 0.1, grip: 0.6, ...more } });
/* Pieces with joints name their parts; insert() swaps in the real ids. */
const PLANKS = 7, bridge = () => {
  const y = 1.44, planks = Array.from({ length: PLANKS }, (_, i) => ({ id: `p${i}`, ...loose('box', [0, y, 2.4 - i * 0.8], [1.8, 0.12, 0.76], i % 2 ? '#a77d4e' : '#bb8f5c', 14, { bounce: 0 }) }));
  const pins = Array.from({ length: PLANKS + 1 }, (_, i) => ({ type: 'hinge', a: `p${Math.min(i, PLANKS - 1)}`, b: i === 0 ? 'near' : i === PLANKS ? 'far' : `p${i - 1}`, at: [0, y, 2.8 - i * 0.8], axis: [1, 0, 0] }));
  return { objects: [{ id: 'near', ...box([0, 0.75, 3.8], [2.4, 1.5, 2], '#8d8a83') }, { id: 'far', ...box([0, 0.75, -3.8], [2.4, 1.5, 2], '#8d8a83') }, ...planks], joints: pins };
};
export const PHYSICS_PIECES = {
  rover: { label: 'Rover', icon: '🛞', make: () => ({ objects: [
    loose('box', [0,.15,0], [1.6,.3,2.4], '#e58b35', 260,
      { bounce: 0, grip: 1.2, drive: { speed: 8, acceleration: 4, steering: 100 } })
  ] }) },
  loose: { label: 'Loose crate', icon: '📦', make: () => ({ objects: [loose('box', [0, 0.4, 0], [0.8, 0.8, 0.8], '#c08a4e', 20)] }) },
  ball: { label: 'Ball', icon: '🔴', make: () => ({ objects: [loose('ball', [0, 0.35, 0], [0.7, 0.7, 0.7], '#d0503f', 5, { bounce: 0.6 })] }) },
  dominoes: { label: 'Dominoes', icon: '🁫', make: () => ({ objects: Array.from({ length: 8 }, (_, i) => loose('box', [0, 0.7, 2.45 - i * 0.7], [0.8, 1.4, 0.2], i % 2 ? '#3f7fb0' : '#e5e0d2', 12, { bounce: 0 })) }) },
  seesaw: { label: 'Seesaw', icon: '⚖️', make: () => ({
    objects: [{ id: 'post', ...box([0, 0.3, 0], [1.4, 0.6, 0.3], '#7a828a') }, { id: 'plank', ...loose('box', [0, 0.68, 0], [1.2, 0.14, 5], '#d8a62a', 30, { bounce: 0, grip: 0.9 }) }],
    joints: [{ type: 'hinge', a: 'plank', b: 'post', at: [0, 0.68, 0], axis: [1, 0, 0] }] }) },
  swingdoor: { label: 'Swing door', icon: '🚪', make: () => ({
    objects: [{ id: 'left', ...box([-0.8, 1.2, 0], [0.3, 2.4, 0.3], '#8d8a83') }, box([0.8, 1.2, 0], [0.3, 2.4, 0.3], '#8d8a83'), box([0, 2.55, 0], [1.9, 0.3, 0.3], '#8d8a83'), { id: 'door', ...loose('box', [0, 1.18, 0], [1.2, 2.2, 0.1], '#5f8fae', 15, { bounce: 0 }) }],
    joints: [{ type: 'hinge', a: 'door', b: 'left', at: [-0.63, 1.18, 0], axis: [0, 1, 0], limit: 110 }] }) },
  pendulum: { label: 'Wrecking ball', icon: '🪀', make: () => ({
    objects: [box([-2, 2.25, 0], [0.3, 4.5, 0.3], '#7a828a'), box([2, 2.25, 0], [0.3, 4.5, 0.3], '#7a828a'), { id: 'beam', ...box([0, 4.65, 0], [4.3, 0.3, 0.3], '#7a828a') }, { id: 'ball', ...loose('ball', [0, 1.3, 0], [1, 1, 1], '#4a5058', 60, { bounce: 0.3 }) }],
    joints: [{ type: 'rope', a: 'ball', b: 'beam', from: [0, 1.8, 0], to: [0, 4.5, 0], length: 2.7 }] }) },
  bridge: { label: 'Rope bridge', icon: '🌉', make: bridge },
  spinner: { label: 'Spinner', icon: '🌀', make: () => ({
    objects: [{ id: 'hub', ...box([0, 0.3, 0], [0.6, 0.6, 0.6], '#7a828a') }, { id: 'arm', ...loose('box', [0, 0.72, 0], [5, 0.2, 0.3], '#d2742a', 60, { bounce: 0, grip: 0.3 }) }],
    joints: [{ type: 'hinge', a: 'arm', b: 'hub', at: [0, 0.72, 0], axis: [0, 1, 0], motor: 60 }] }) },
  spring: { label: 'Spring pad', icon: '🔩', make: () => ({
    objects: [{ id: 'base', ...box([0, 0.05, 0], [2.6, 0.1, 2.6], '#7a828a') }, { id: 'pad', ...loose('box', [0, 0.7, 0], [1.8, 0.14, 1.8], '#8a5cc2', 25, { bounce: 0, grip: 0.9 }) }],
    joints: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ type: 'spring', a: 'pad', b: 'base', from: [x * 0.8, 0.63, z * 0.8], to: [x * 1.2, 0.1, z * 1.2], length: 0.81, strength: 2600 })) }) },
};

/* A lamp is any object that gives light. The lantern is loose and light, so players can carry it. */
const lamp = (pos, size, color, power, reach, more = {}) => box(pos, size, color, { light: { kind: 'glow', color, power, reach, ...more } });
export const LIGHT_PIECES = {
  lantern: { label: 'Lantern', icon: '🏮', make: () => ({ objects: [{ ...loose('box', [0, 0.2, 0], [0.28, 0.4, 0.28], '#ffcf8a', 2, { bounce: 0 }), light: { kind: 'glow', color: '#ffc37a', power: 12, reach: 10 } }] }) },
  torch: { label: 'Torch', icon: '🔥', make: () => ({ objects: [box([0, 0.85, 0], [0.12, 1.7, 0.12], '#6b4a2e'), lamp([0, 1.84, 0], [0.2, 0.28, 0.2], '#ff9a45', 10, 9, { flicker: true })] }) },
  campfire: { label: 'Campfire', icon: '🪵', make: () => ({ objects: [box([0, 0.1, 0], [1.1, 0.2, 0.24], '#5f4129', { rot: [0, 35, 0] }), box([0, 0.12, 0], [1.1, 0.2, 0.24], '#6b4a2e', { rot: [0, -35, 0] }), lamp([0, 0.45, 0], [0.42, 0.5, 0.42], '#ff8838', 16, 12, { flicker: true })] }) },
  streetlamp: { label: 'Street lamp', icon: '🏙️', make: () => ({ objects: [box([0, 1.7, 0], [0.16, 3.4, 0.16], '#3d444c'), box([0, 3.35, 0.35], [0.12, 0.12, 0.8], '#3d444c'), lamp([0, 3.18, 0.7], [0.36, 0.2, 0.36], '#ffe2ae', 40, 13, { kind: 'spot', cone: 120 })] }) },
  spotlight: { label: 'Spotlight', icon: '🔦', make: () => ({ objects: [lamp([0, 4, 0], [0.4, 0.4, 0.4], '#fff4dc', 70, 14, { kind: 'spot', cone: 45 })] }) },
  crystal: { label: 'Crystal', icon: '💎', make: () => ({ objects: [lamp([0, 0.45, 0], [0.34, 0.9, 0.34], '#58d6e8', 6, 7), box([0.3, 0.25, 0.1], [0.2, 0.5, 0.2], '#4fa9c4')] }) },
};

/* Pieces that come with their rules already written, to play with and then take apart. Ids in a rule are swapped by insert().
   A variable is shared by name (two coins add to one count) unless it is `own`. A part with `group: null` stays separate. */
const gate = (z) => [box([-1.1, 1.3, z], [0.4, 2.6, 0.4], '#7a828a', { group: 'Gateway' }), box([1.1, 1.3, z], [0.4, 2.6, 0.4], '#7a828a', { group: 'Gateway' }), box([0, 2.75, z], [2.6, 0.3, 0.4], '#7a828a', { group: 'Gateway' }), { id: 'gate', name: 'Gate', group: null, ...box([0, 1.25, z], [1.8, 2.5, 0.14], '#4a5a6a') }];
const UP = [0, 2.3, 0];
export const GAME_PIECES = {
  coin: { label: 'Coin', icon: '🪙', make: () => ({
    objects: [{ id: 'coin', tag: 'coin', ...box([0, 0.8, 0], [0.42, 0.42, 0.1], '#f2c230', { rot: [0, 0, 45] }) }], vars: [{ id: 'coins', name: 'Coins', start: 0, show: true }],
    rules: [{ name: 'Collect coins', when: { type: 'touch', thing: '#coin' }, do: [{ type: 'add', var: 'coins', by: 1 }, { type: 'hide', thing: '@it' }] }] }) },
  lockdoor: { label: 'Key and door', icon: '🔑', make: () => ({
    objects: [...wallWithDoor(4, 3, 0.3, 0, 1.2, '#8d7f6a').map((o) => ({ ...o, group: 'Door wall' })), { id: 'door', name: 'Locked door', group: null, ...box([0, 1.05, 0], [1.2, 2.1, 0.12], '#7a4a2a') }, { id: 'key', name: 'Key', group: null, tag: 'key', ...box([1.2, 0.8, 2.6], [0.16, 0.5, 0.1], '#f2c230', { rot: [0, 0, 30] }) }],
    items: [{ id: 'key', name: 'Key', icon: '🔑' }],
    rules: [{ name: 'Pick up a key', when: { type: 'touch', thing: '#key' }, do: [{ type: 'hide', thing: '@it' }, { type: 'give', item: 'key', count: 1 }, { type: 'say', text: 'You found a key. It is in your bag.' }] },
      { name: 'Unlock the door', when: { type: 'use', thing: 'door', label: 'Unlock' }, if: [{ type: 'has', item: 'key', count: 1 }], do: [{ type: 'take', item: 'key', count: 1 }, { type: 'slide', thing: 'door', by: [1.25, 0, 0], seconds: 1 }], else: [{ type: 'say', text: 'It is locked. Find a key.' }], once: true }] }) },
  lever: { label: 'Lever and gate', icon: '🕹️', make: () => ({
    objects: [...gate(0), { id: 'post', name: 'Lever', group: 'Lever', ...box([2.4, 0.45, 1], [0.3, 0.9, 0.3], '#5d666f') }, { id: 'handle', name: 'Lever handle', group: 'Lever', ...box([2.4, 1.05, 1], [0.1, 0.5, 0.1], '#c2452d', { rot: [25, 0, 0] }) }],
    vars: [{ id: 'lever', name: 'Gate open', start: 0, show: false, own: true }],
    rules: [{ name: 'Pull the lever', when: { type: 'use', thing: '&Lever', label: 'Pull' }, if: [{ type: 'var', var: 'lever', op: 'is', value: 0 }], do: [{ type: 'set', var: 'lever', value: 1 }, { type: 'slide', thing: 'gate', by: UP, seconds: 1.5 }], else: [{ type: 'set', var: 'lever', value: 0 }, { type: 'back', thing: 'gate', seconds: 1.5 }] }] }) },
  plate: { label: 'Pressure plate', icon: '🔲', make: () => ({
    objects: [...gate(0), { id: 'plate', name: 'Plate', group: null, ...box([0, 0.05, 2.6], [1.5, 0.1, 1.5], '#d2742a') }], zones: [{ id: 'on', area: true, group: null, pos: [0, 0.75, 2.6], size: [1.6, 1.5, 1.6], label: 'On the plate', hint: '' }],
    rules: [{ name: 'Press the plate', when: { type: 'enter', who: '@any', zone: 'on' }, do: [{ type: 'slide', thing: 'plate', by: [0, -0.05, 0], seconds: 0.3 }, { type: 'slide', thing: 'gate', by: UP, seconds: 1.5 }] },
      { name: 'Leave the plate', when: { type: 'leave', who: '@any', zone: 'on' }, do: [{ type: 'back', thing: 'plate', seconds: 0.3 }, { type: 'back', thing: 'gate', seconds: 1.5 }] }] }) },
  jumppad: { label: 'Jump pad', icon: '🦘', make: () => ({
    objects: [{ id: 'pad', tag: 'jump pad', ...box([0, 0.08, 0], [1.6, 0.16, 1.6], '#8a5cc2') }], rules: [{ name: 'Jump pads', when: { type: 'touch', thing: '#jump pad' }, do: [{ type: 'boost', up: 4 }] }] }) },
  portal: { label: 'Portal', icon: '🌀', make: () => ({
    objects: [{ name: 'Portal', group: null, ...box([0, 0.04, 0], [1.6, 0.08, 1.6], '#4b6fd6') }, { name: 'Portal exit', group: null, ...box([0, 0.04, -5], [1.6, 0.08, 1.6], '#d67b2e') }],
    zones: [{ id: 'in', area: true, group: null, pos: [0, 1.08, 0], size: [1.2, 2, 1.2], label: 'Portal', hint: '' }, { id: 'out', area: true, group: null, pos: [0, 1.08, -5], size: [1.2, 2, 1.2], label: 'Portal exit', hint: '' }],
    rules: [{ name: 'Go through the portal', when: { type: 'enter', who: '@player', zone: 'in' }, do: [{ type: 'send', zone: 'out' }] }] }) },
  sign: { label: 'Sign', icon: '🪧', make: () => ({
    objects: [box([0, 0.55, 0], [0.12, 1.1, 0.12], '#6b4a2e'), { id: 'board', name: 'Sign', ...box([0, 1.25, 0.04], [1.1, 0.6, 0.08], '#c9a46a') }],
    rules: [{ name: 'Read the sign', when: { type: 'use', thing: '&Sign', label: 'Read' }, do: [{ type: 'say', text: 'Welcome to my level!' }] }] }) },
  heart: { label: 'Heart', icon: '❤️', make: () => ({ health: true,
    objects: [{ id: 'heart', tag: 'heart', ...box([0, 0.8, 0], [0.38, 0.38, 0.16], '#e0364a', { rot: [0, 0, 45] }) }],
    rules: [{ name: 'Hearts heal', when: { type: 'touch', thing: '#heart' }, if: [{ type: 'hurt' }], do: [{ type: 'heal', by: 1 }, { type: 'hide', thing: '@it' }] }] }) },
  snack: { label: 'Apple', icon: '🍎', make: () => ({ health: true, items: [{ id: 'apple', name: 'Apple', icon: '🍎' }],
    objects: [{ id: 'apple', tag: 'apple', ...box([0, 0.7, 0], [0.34, 0.34, 0.34], '#c9302c'), type: 'ball' }],
    rules: [{ name: 'Pick up apples', when: { type: 'touch', thing: '#apple' }, do: [{ type: 'give', item: 'apple', count: 1 }, { type: 'hide', thing: '@it' }] },
      { name: 'Eat an apple', when: { type: 'item', item: 'apple' }, if: [{ type: 'hurt' }], do: [{ type: 'take', item: 'apple', count: 1 }, { type: 'heal', by: 1 }, { type: 'say', text: 'Crunch! That is one heart back.' }], else: [{ type: 'say', text: 'You are not hurt. Save it for later.' }] }] }) },
  spikes: { label: 'Spikes', icon: '🔺', make: () => ({ health: true,
    objects: [box([0, 0.04, 0], [1.8, 0.08, 1.8], '#59616b', { tag: 'spikes' }), ...[-0.6, 0, 0.6].flatMap((x) => [-0.6, 0, 0.6].map((z) => box([x, 0.2, z], [0.16, 0.34, 0.16], '#b9c2cb', { tag: 'spikes', solid: false, rot: [0, 45, 0] })))],
    rules: [{ name: 'Spikes hurt', when: { type: 'touch', thing: '#spikes', again: 1 }, do: [{ type: 'hurt', by: 1 }] }] }) },
  lava: { label: 'Lava', icon: '🌋', make: () => ({ health: true,
    objects: [{ id: 'lava', tag: 'lava', ...box([0, 0.03, 0], [3, 0.06, 3], '#ff5a1f', { light: { kind: 'glow', color: '#ff7a33', power: 6, reach: 7 } }) }],
    rules: [{ name: 'Lava burns', when: { type: 'touch', thing: '#lava', again: 1 }, do: [{ type: 'hurt', by: 1 }] }] }) },
  checkpoint: { label: 'Checkpoint', icon: '🚩', make: () => ({
    objects: [box([-1.2, 1.3, 0], [0.12, 2.6, 0.12], '#dfe4e8'), box([-1.2, 0.06, 0], [0.5, 0.12, 0.5], '#7a828a'), { id: 'flag', name: 'Flag', group: null, ...box([-0.76, 0.6, 0], [0.76, 0.5, 0.05], '#1f8f6f', { solid: false }) }],
    zones: [{ id: 'here', area: true, group: null, pos: [0, 1, 0], size: [2, 2, 2], label: 'Checkpoint', hint: '' }],
    rules: [{ name: 'Checkpoint', when: { type: 'enter', who: '@player', zone: 'here' }, do: [{ type: 'checkpoint', zone: 'here' }, { type: 'slide', thing: 'flag', by: [0, 1.7, 0], seconds: 0.8 }, { type: 'say', text: 'Checkpoint! You will come back here.' }], once: true }] }) },
  chest: { label: 'Treasure chest', icon: '🧰', make: () => ({ items: [{ id: 'gem', name: 'Gem', icon: '💎' }],
    objects: [box([0, 0.3, 0], [1.1, 0.6, 0.7], '#8a5a2e', { group: 'Chest' }), { id: 'lid', name: 'Lid', group: 'Chest', ...box([0, 0.7, 0], [1.14, 0.2, 0.74], '#d8a62a') }],
    rules: [{ name: 'Open the chest', when: { type: 'use', thing: '&Chest', label: 'Open' }, do: [{ type: 'slide', thing: 'lid', by: [0, 0, -0.5], seconds: 0.6 }, { type: 'give', item: 'gem', count: 1 }, { type: 'say', text: 'A gem! It goes in your bag.' }], once: true }] }) },
  area: { label: 'Area', icon: '⬚', make: () => ({ zones: [{ area: true, pos: [0, 1, 0], size: [2, 2, 2], label: 'Area', hint: '' }] }) },
};
const kindOf = (piece) => typeof piece === 'object' ? piece : PIECES[piece] || PHYSICS_PIECES[piece] || LIGHT_PIECES[piece] || GAME_PIECES[piece] || PEOPLE_PIECES[piece];

export const PIECES = {
  block: { label: 'Block', icon: '⬛', make: () => ({ objects: [box([0, 0.5, 0], [2, 1, 2], '#8d86b5')] }) },
  crate: { label: 'Crate', icon: '📦', make: () => ({ objects: [box([0, 0.5, 0], [1, 1, 1], '#a8794a')] }) },
  wall: { label: 'Wall', icon: '🧱', make: () => ({ objects: [box([0, 1.5, 0], [4, 3, 0.3], '#c7cdd4')] }) },
  pillar: { label: 'Pillar', icon: '🏛️', make: () => ({ objects: [box([0, 1.5, 0], [0.7, 3, 0.7], '#b5a78f')] }) },
  platform: { label: 'Platform', icon: '🟪', make: () => ({ objects: [box([0, 0.8, 0], [3, 0.4, 3], '#6fa3b8')] }) },
  ramp: { label: 'Ramp', icon: '📐', make: () => ({ objects: [ramp(1.5, 25, 3, '#6fa3b8')] }) },
  stairs: { label: 'Stairs', icon: '🪜', make: () => ({ objects: Array.from({ length: 8 }, (_, i) => box([0, 0.1 * (i + 1), 1.05 - i * 0.3], [2.4, 0.2 * (i + 1), 0.3], i % 2 ? '#c9a46a' : '#d8b67e')) }) },
  doorway: { label: 'Doorway', icon: '🚪', make: () => ({ objects: wallWithDoor(4, 3, 0.3, 0, 1.2, '#c7cdd4') }) },
  room: { label: 'Room', icon: '🏠', make: () => ({ objects: [...wallWithDoor(6, 3, 0.3, 2.85, 1.4, '#b9aa92'), box([0, 1.5, -2.85], [6, 3, 0.3], '#b9aa92'), box([-2.85, 1.5, 0], [0.3, 3, 5.4], '#a8997f'), box([2.85, 1.5, 0], [0.3, 3, 5.4], '#a8997f')] }) },
  house: { label: 'House', icon: '🏡', make: () => ({ objects: [...PIECES.room.make().objects,
    box([0, 3.85, 1.6], [6.8, 0.2, 3.9], '#a4543f', { rot: [30, 0, 0] }), box([0, 3.85, -1.6], [6.8, 0.2, 3.9], '#8f4735', { rot: [-30, 0, 0] })] }) },
  tree: { label: 'Tree', icon: '🌳', make: () => ({ objects: [box([0, 1, 0], [0.4, 2, 0.4], '#7a5a3a'), box([0, 2.8, 0], [2.2, 1.8, 2.2], '#4f7f4a', { rot: [0, 20, 0] }), box([0, 4.1, 0], [1.4, 1, 1.4], '#5d9156', { rot: [0, 50, 0] })] }) },
  tunnel: { label: 'Low tunnel', icon: '🕳️', make: () => ({ objects: [box([-0.85, 0.8, 0], [0.3, 1.6, 4], '#8fa0ad'), box([0.85, 0.8, 0], [0.3, 1.6, 4], '#8fa0ad'), box([0, 1.4, 0], [1.4, 0.4, 4], '#778896')] }) },
  ferry: { label: 'Moving block', icon: '↔️', make: () => ({ objects: [box([0, 0.5, 0], [2.4, 1, 2.4], '#e0b13c', { motion: { by: [0, 0, -8], period: 12 } })] }) },
  lift: { label: 'Lift', icon: '↕️', make: () => ({ objects: [box([0, -1.5, 0], [2.4, 3.1, 2.4], '#e0b13c', { motion: { by: [0, 2.95, 0], period: 10 } })] }) },
  goal: { label: 'Goal', icon: '⭐', make: () => ({ zones: [goal()] }) },
};

/* ── Looking things up ─────────────────────────────────────────────── */
export const isZone = (scene, id) => scene.zones.some((z) => z.id === id);
export const isPerson = (scene, id) => !!scene.people?.some((p) => p.id === id);
export const stopId = (id, i) => `${id}@${i}`;
const stopOf = (scene, id) => { const cut = id.lastIndexOf('@'), p = cut > 0 && scene.people?.find((o) => o.id === id.slice(0, cut)), i = Number(id.slice(cut + 1)); return p && p.stops[i] ? { person: p, i } : null; };
export const find = (scene, id) => (id === START ? { id: START, pos: scene.spawn.pos, yaw: scene.spawn.yaw, name: 'Start' }
  : scene.objects.find((o) => o.id === id) || scene.zones.find((z) => z.id === id) || scene.people?.find((p) => p.id === id) || findStop(scene, id));
const findStop = (scene, id) => { const s = stopOf(scene, id); return s && { id, pos: s.person.stops[s.i], name: `${s.person.name}, stop ${s.i + 1}`, stop: s.i, person: s.person.id }; };
export const nameOf = (scene, id) => { const t = find(scene, id); return t ? t.name || t.label || t.id : id; };
/* Selecting one part of a group selects all of it. */
export function expand(scene, ids) {
  const out = new Set(ids.filter((id) => id !== FLOOR && find(scene, id)));
  const groups = new Set([...out].map((id) => find(scene, id).group).filter(Boolean));
  for (const t of [...scene.objects, ...scene.zones]) if (groups.has(t.group)) out.add(t.id);
  return [...out];
}
const reachOf = (t) => {
  if (!t.size) return [0.3, 0, 0.3];
  const half = t.size.map((n) => n / 2);
  if (!t.rot) return half;
  const axes = rotationAxes(t.rot);
  return [0, 1, 2].map((i) => axes.reduce((sum, axis, k) => sum + Math.abs(axis[i]) * half[k], 0));
};
export function boundsOf(scene, ids) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const id of ids) {
    const t = find(scene, id);
    if (!t) continue;
    const r = reachOf(t), top = id === START ? 1.7 : t.states ? t.height : r[1];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], t.pos[i] - r[i]); max[i] = Math.max(max[i], t.pos[i] + (i === 1 ? top : r[i])); }
  }
  return { min, max, centre: min.map((v, i) => (v + max[i]) / 2) };
}
/* Joints follow what they hold: `at` and `from` go with a, `to` with b, or with a when it is a fixed point in space. */
function carryJoints(scene, ids, spot, way = (v) => v) {
  if (!scene.joints) return scene;
  const set = new Set(ids);
  return { ...scene, joints: scene.joints.map((j) => {
    const a = set.has(j.a), b = j.b ? set.has(j.b) : a; if (!a && !b) return j;
    const out = { ...j };
    if (a) { if (j.at) out.at = vec(spot(j.at)); if (j.from) out.from = vec(spot(j.from)); if (j.axis) out.axis = vec(way(j.axis)); }
    if (b && j.to) out.to = vec(spot(j.to));
    return out;
  }) };
}
/* Drops joints, and goals waiting for an object, whose object is gone or no longer loose. */
function mend(scene) {
  const free = new Set(scene.objects.filter((o) => o.physics).map((o) => o.id)), solid = new Set(scene.objects.filter((o) => o.solid).map((o) => o.id));
  const { joints, ...rest } = scene, kept = joints?.filter((j) => free.has(j.a) && (!j.b || solid.has(j.b)));
  if (scene.objects.filter((o) => o.light).length > MAX_LAMPS) throw new Error(`A level holds ${MAX_LAMPS} lamps.`);
  if (free.size > MAX_LOOSE) throw new Error(`A level holds ${MAX_LOOSE} loose things.`);
  const lost = (z) => z.by && ((z.by[0] !== '@' && !free.has(z.by)) || z.area);
  const zones = scene.zones.some(lost) ? scene.zones.map((z) => { if (!lost(z)) return z; const { by, ...open } = z; return open; }) : scene.zones;
  if (scene.people && !scene.people.length) { const { people, ...empty } = scene; return mend(empty); }
  if (scene.people?.length > MAX_PEOPLE) throw new Error(`A level holds ${MAX_PEOPLE} people.`);
  return mendRules(zones === scene.zones && kept?.length === joints?.length ? scene : { ...rest, zones, ...(kept?.length && { joints: kept }) });
}
const change = (scene, ids, fn) => {
  const set = new Set(ids), each = (t) => (set.has(t.id) && t.id !== FLOOR ? fn(t) : t);
  const spawn = set.has(START) ? fn({ id: START, ...scene.spawn }) : scene.spawn;
  return { ...scene, spawn: { pos: spawn.pos, yaw: spawn.yaw }, objects: scene.objects.map(each), zones: scene.zones.map(each), ...(scene.people && { people: scene.people.map((p) => {
    const out = each(p); if (!p.stops.some((s, i) => set.has(stopId(p.id, i)))) return out;
    return { ...out, stops: p.stops.map((pos, i) => (set.has(stopId(p.id, i)) ? fn({ id: stopId(p.id, i), pos }).pos : pos)) };
  }) }) };
};

/* ── Changing things ───────────────────────────────────────────────── */
export const move = (scene, ids, by) => carryJoints(change(scene, ids, (t) => ({ ...t, pos: vec(plus(t.pos, by)) })), ids, (p) => plus(p, by));

/* Turns things about an upright line through `about` (default: the middle of them all). */
export function turn(scene, ids, degrees, about = boundsOf(scene, ids).centre) {
  const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const spin = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c];
  const quarter = Math.abs(((degrees % 180) + 180) % 180 - 90) < 0.01;
  const set = new Set(ids), inside = (ref) => { const all = unitsOf(scene, ref).flatMap((u) => u.ids); return all.length > 0 && all.every((id) => set.has(id)); };
  const aim = (s) => (s.type === 'slide' && inside(s.thing) ? { ...s, by: vec(spin(s.by)) } : s);   // a turned door still slides into its own wall
  if (scene.rules?.some((r) => [...r.do, ...(r.else || [])].some((s) => aim(s) !== s))) scene = { ...scene, rules: scene.rules.map((r) => ({ ...r, do: r.do.map(aim), ...(r.else && { else: r.else.map(aim) }) })) };
  return carryJoints(change(scene, ids, (t) => {
    const out = { ...t, pos: vec(plus(spin(t.pos.map((v, i) => v - about[i])), about)) };
    if (t.id === START || t.states) out.yaw = tidy(((t.yaw + degrees) % 360 + 360) % 360);
    if (t.rot) out.rot = anglesOf(rotationAxes(t.rot).map(spin));
    else if (t.size && quarter) out.size = [t.size[2], t.size[1], t.size[0]];   // zones stay upright and square to the grid
    if (t.motion) out.motion = { ...t.motion, by: vec(spin(t.motion.by)) };
    return out;
  }), ids, (p) => plus(spin(p.map((v, i) => v - about[i])), about), spin);
}
/* The three angles that rebuild a set of axes: the reverse of rotationAxes(). */
export function anglesOf([x, y, z]) {
  const deg = 180 / Math.PI, lean = clamp(z[0], -1, 1), flat = Math.abs(lean) > 0.99999;
  return vec([flat ? Math.atan2(y[2], y[1]) : Math.atan2(-z[1], z[2]), Math.asin(lean), flat ? 0 : Math.atan2(-y[0], x[0])].map((v) => v * deg));
}
/* A new size. The bottom stays put, so a taller wall does not sink into the floor. */
export const resize = (scene, id, size) => change(scene, [id], (t) => {
  if (t.type === 'ball') { const n = size.find((v, i) => Math.abs(v - t.size[i]) > 1e-6) ?? size[0]; size = [n, n, n]; }
  const next = vec(size.map((n) => clamp(n, 0.05, 200))), level = !t.rot || (Math.abs(t.rot[0]) < 0.01 && Math.abs(t.rot[2]) < 0.01);
  return { ...t, size: next, pos: level ? vec([t.pos[0], t.pos[1] + (next[1] - t.size[1]) / 2, t.pos[2]]) : t.pos };
});
export const patch = (scene, ids, fields) => mend(change(fields.pos && ids.length === 1 ? carryJoints(scene, ids, (p) => plus(p, fields.pos.map((v, i) => v - find(scene, ids[0]).pos[i]))) : scene, ids, (t) => {
  const out = { ...t, ...fields };
  for (const k of Object.keys(fields)) if (fields[k] === undefined) delete out[k];
  return out;
}));
export function remove(scene, ids) {
  const set = new Set(ids.filter((id) => id !== FLOOR));
  if (scene.props) {
    const used = new Set(scene.objects.filter(o => !set.has(o.id)).map(o => o.prop));
    scene = { ...scene, props: Object.fromEntries(Object.entries(scene.props).filter(([id]) => used.has(id))) };
  }
  return mend({ ...scene, objects: scene.objects.filter((o) => !set.has(o.id)), zones: scene.zones.filter((z) => !set.has(z.id)), ...(scene.people && { people: scene.people.filter((p) => !set.has(p.id)).map((p) => { const stops = p.stops.filter((s, i) => !set.has(stopId(p.id, i))); return stops.length === p.stops.length ? p : { ...p, stops }; }) }) });
}

/* Adds copies of `things`, giving every one a fresh id and each group a fresh name. */
function insert(scene, { objects = [], zones = [], joints = [], vars = [], items = [], rules = [], people = [] }, label) {
  if (scene.objects.length + scene.zones.length + objects.length + zones.length > MAX_THINGS) throw new Error(`A level holds ${MAX_THINGS} things. Delete some first.`);
  const used = new Set([START, ...scene.objects.map((o) => o.id), ...scene.zones.map((z) => z.id), ...(scene.people || []).map((p) => p.id)]);
  const groupsUsed = new Set([...scene.objects, ...scene.zones].map((t) => t.group).filter(Boolean)), groups = new Map(), renamed = new Map(), ids = [];
  const base = (name) => name.replace(/ \d+$/, '');
  const fresh = (stem, taken, make) => { let n = 1; while (taken.has(make(stem, n))) n++; const v = make(stem, n); taken.add(v); return v; };
  const add = (t, zone) => {
    const stem = base(t.name || label || (zone ? 'Goal' : 'Block')), id = fresh(slug(stem), used, (s, n) => `${s}-${n}`), out = { ...t, id };
    if (t.group) { if (!groups.has(t.group)) groups.set(t.group, fresh(base(t.group), groupsUsed, (s, n) => (n === 1 ? s : `${s} ${n}`))); out.group = groups.get(t.group); }
    if (!zone) out.name = `${stem} ${id.match(/\d+$/)[0]}`; else if (t.area) out.label = numbered(t.label, scene.zones);
    ids.push(id); if (t.id) renamed.set(t.id, id); return out;
  };
  const added = { ...scene, objects: [...scene.objects, ...objects.map((o) => add(o, false))], zones: [...scene.zones, ...zones.map((z) => add(z, true)).map((z) => (z.by || z.after ? { ...z, ...(z.by && { by: renamed.get(z.by) || z.by }), ...(z.after && { after: renamed.get(z.after) || z.after }) } : z))] };
  if (joints.length) added.joints = [...(scene.joints || []), ...joints.map((j, i) => ({ ...j, id: jointId(scene, i), a: renamed.get(j.a), ...(j.b && { b: renamed.get(j.b) }) }))];
  const swap = (kind, v) => { if (kind === 'mind') { const cut = v.lastIndexOf('/'); return `${renamed.get(v.slice(0, cut)) || v.slice(0, cut)}${v.slice(cut)}`; } return v[0] === '&' ? (groups.has(v.slice(1)) ? `&${groups.get(v.slice(1))}` : v) : renamed.get(v) || v; };
  if (people.length) {
    const names = [...(scene.people || [])].map((p) => ({ label: p.name }));
    const made = people.map((p) => { const id = fresh(slug(base(p.name)), used, (s, n) => `${s}-${n}`), name = numbered(p.name, names); names.push({ label: name }); renamed.set(p.id || p.name.toLowerCase(), id); ids.push(id); return { ...p, id, name }; });
    added.people = [...(scene.people || []), ...made.map((p) => mapPerson(p, swap))];
  }
  if (added.joints?.length > MAX_JOINTS) throw new Error(`A level holds ${MAX_JOINTS} joints.`);
  return { scene: mend(withRules(added, vars, items, rules, swap)), ids };
}
const numbered = (label, others) => { const stem = label.replace(/ \d+$/, ''), used = new Set(others.map((z) => z.label)); let out = stem, n = 2; while (used.has(out)) out = `${stem} ${n++}`; return out; };
const nextId = (list, stem) => `${stem}-${Math.max(0, ...(list || []).map((x) => Number(x.id.match(/-(\d+)$/)?.[1]) || 0)) + 1}`;
/* Adds rules, variables and items that came with a piece or a copy. A rule about a whole tag is only needed once. */
function withRules(scene, vars, items, rules, swap) {
  if (!rules.length) return scene;
  const own = new Map(), out = { ...scene, vars: [...(scene.vars || [])], items: [...(scene.items || [])], rules: [...(scene.rules || [])] };
  const wanted = rules.filter((r) => !(r.when.thing?.[0] === '#' && out.rules.some((o) => o.when.type === r.when.type && o.when.thing === r.when.thing)));
  for (const v of vars) {
    const { own: fresh, ...plain } = v, same = !fresh && out.vars.find((o) => o.name === v.name);
    if (same) { own.set(v.id, same.id); continue; }
    if (!wanted.some((r) => JSON.stringify(r).includes(`"var":"${v.id}"`))) continue;
    const id = nextId(out.vars, 'var'); own.set(v.id, id); out.vars.push({ ...plain, id, name: varName(out.vars, v.name) });
  }
  for (const t of items) {   // an item is always shared by name: a key is a key
    const same = out.items.find((o) => o.name === t.name), id = same?.id || nextId(out.items, 'item'); own.set(`item ${t.id}`, id);
    if (!same && wanted.some((r) => JSON.stringify(r).includes(`"item":"${t.id}"`))) out.items.push({ ...t, id });
  }
  for (const r of wanted) out.rules.push(mapRefs({ ...r, id: nextId(out.rules, 'rule') }, (kind, v) => (kind === 'var' ? own.get(v) || v : kind === 'item' ? own.get(`item ${v}`) || v : v[0] === '#' || v[0] === '@' ? v : swap(kind, v))));
  if (out.rules.length > MAX_RULES) throw new Error(`A level holds ${MAX_RULES} rules.`);
  if (out.vars.length > MAX_VARS) throw new Error(`A level holds ${MAX_VARS} variables.`);
  if (out.items.length > MAX_ITEMS) throw new Error(`A level holds ${MAX_ITEMS} kinds of item.`);
  if (!out.vars.length) delete out.vars; if (!out.items.length) delete out.items; if (!out.rules.length) delete out.rules;
  return out;
}
const varName = (vars, name, not) => { const used = new Set(vars.filter((v) => v.id !== not).map((v) => v.name.toLowerCase())); let out = name, n = 2; while (used.has(out.toLowerCase())) out = `${name.slice(0, 20)} ${n++}`; return out; };

/* ── Rules and variables ───────────────────────────────────────────── */
/* A new rule, about `thing` when something is selected. Returns { scene, id }. */
export function addRule(scene, thing = '') {
  if ((scene.rules?.length || 0) >= MAX_RULES) throw new Error(`A level holds ${MAX_RULES} rules.`);
  const zone = scene.zones.find((z) => z.id === thing), id = nextId(scene.rules, 'rule');
  const who = scene.people?.find((p) => p.id === thing);
  const when = who ? { ...makeStep('when', 'mind'), mind: `${thing}/${who.states[1]?.id || who.states[0].id}` } : zone ? { ...makeStep('when', zone.area ? 'enter' : 'goal'), zone: thing } : { ...makeStep('when', 'touch'), thing };
  return { scene: { ...scene, rules: [...(scene.rules || []), { id, when, do: [makeStep('do', 'say')] }] }, id };
}
/* Changes part of a rule; undefined takes a field out. Empty `if` and `else` lists go too, and "it" is emptied where it means nothing. */
export function patchRule(scene, id, fields) {
  return mendRules({ ...scene, rules: scene.rules.map((r) => { if (r.id !== id) return r; const out = { ...r, ...fields }; for (const k of ['name', 'once', 'off']) if (!out[k]) delete out[k]; for (const k of ['if', 'else']) if (!out[k]?.length) delete out[k]; return out; }) });
}
const without = (scene, key, id) => { const left = scene[key].filter((x) => x.id !== id), { [key]: gone, ...rest } = scene; return left.length ? { ...rest, [key]: left } : rest; };
export const removeRule = (scene, id) => without(scene, 'rules', id);
export function copyRule(scene, id) {
  if (scene.rules.length >= MAX_RULES) throw new Error(`A level holds ${MAX_RULES} rules.`);
  const at = scene.rules.findIndex((r) => r.id === id), made = nextId(scene.rules, 'rule'), rules = [...scene.rules];
  rules.splice(at + 1, 0, { ...rules[at], id: made }); return { scene: { ...scene, rules }, id: made };
}
export function addVar(scene, name = 'Score') {
  if ((scene.vars?.length || 0) >= MAX_VARS) throw new Error(`A level holds ${MAX_VARS} variables.`);
  const id = nextId(scene.vars, 'var'); return { scene: { ...scene, vars: [...(scene.vars || []), { id, name: varName(scene.vars || [], name), start: 0, show: true }] }, id };
}
/* A new name is also changed inside {curly brackets} in the things rules say. */
export function patchVar(scene, id, fields) {
  const old = scene.vars.find((v) => v.id === id), next = { ...old, ...fields };
  next.name = next.name.replace(/[{}]/g, '').trim() ? varName(scene.vars, next.name.replace(/[{}]/g, '').trim().slice(0, 24), id) : old.name;
  const out = { ...scene, vars: scene.vars.map((v) => (v.id === id ? next : v)) };
  if (next.name === old.name) return out;
  const fix = (s) => (s.type === 'say' ? { ...s, text: s.text.replace(/\{([^{}]{1,24})\}/g, (all, n) => (n.trim().toLowerCase() === old.name.toLowerCase() ? `{${next.name}}` : all)) } : s);
  const words = (text) => fix({ type: 'say', text }).text;
  if (scene.people) out.people = scene.people.map((p) => (!p.talk || !JSON.stringify(p.talk).includes('{') ? p : { ...p, talk: p.talk.map((l) => ({ ...l, text: words(l.text), choices: l.choices.map((c) => ({ ...c, text: words(c.text), ...(c.do && { do: c.do.map(fix) }) })) })) }));
  if (!scene.rules) return out;
  return { ...out, rules: scene.rules.map((r) => (JSON.stringify(r).includes('{') && [...r.do, ...(r.else || [])].some((s) => s.type === 'say') ? { ...r, do: r.do.map(fix), ...(r.else && { else: r.else.map(fix) }) } : r)) };
}
export const removeVar = (scene, id) => mendRules(without(scene, 'vars', id));
/* ── Health and the bag ────────────────────────────────────────────── */
/* setHealth(scene, { hearts: 5 }) changes part of it; setHealth(scene, null) means nothing can hurt the player. */
export function setHealth(scene, fields) { if (fields) return { ...scene, health: checkHealth({ ...HEALTH, ...scene.health, ...fields }) }; const { health, ...rest } = scene; return rest; }
const itemName = (items, name, not) => { const list = items.filter((t) => t.id !== not).map((t) => ({ label: t.name })); return numbered(name, list); };
export function addItem(scene, name = 'Item') {
  if ((scene.items?.length || 0) >= MAX_ITEMS) throw new Error(`A level holds ${MAX_ITEMS} kinds of item.`);
  const id = nextId(scene.items, 'item'); return { scene: { ...scene, items: [...(scene.items || []), { id, name: itemName(scene.items || [], name), icon: '🎒' }] }, id };
}
export const patchItem = (scene, id, fields) => ({ ...scene, items: scene.items.map((t) => { if (t.id !== id) return t; const next = { ...t, ...fields }, name = next.name.trim().slice(0, 24); return { ...next, name: !name ? t.name : name === t.name ? name : itemName(scene.items, name, id) }; }) });
export const removeItem = (scene, id) => mendRules(without(scene, 'items', id));

/* The things a rule is about, to show them in the scene. */
export function ruleThings(scene, rule) {
  const ids = new Set(); mapRefs(rule, (kind, v) => { if (kind === 'mind') ids.add(v.slice(0, v.lastIndexOf('/'))); else if (kind === 'thing' || kind === 'body' || kind === 'who') for (const u of unitsOf(scene, v)) u.ids.forEach((id) => ids.add(id)); else if (kind !== 'var' && kind !== 'item' && v[0] !== '@') ids.add(v); return v; }); return [...ids];
}

const jointId = (scene, skip = 0) => `joint-${Math.max(0, ...(scene.joints || []).map((j) => Number(j.id.match(/^joint-(\d+)$/)?.[1]) || 0)) + 1 + skip}`;

/* ── Joints ────────────────────────────────────────────────────────── */
const nearestOn = (t, p) => { const axes = rotationAxes(t.rot), d = p.map((v, i) => v - t.pos[i]); let out = [...t.pos];
  if (t.type === 'ball') { const l = Math.hypot(...d) || 1; return t.pos.map((v, i) => v + d[i] / l * Math.min(l, t.size[0] / 2)); }
  axes.forEach((a, k) => { const s = clamp(d[0] * a[0] + d[1] * a[1] + d[2] * a[2], -t.size[k] / 2, t.size[k] / 2); out = plus(out, a.map((v) => v * s)); }); return out; };
const apart = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
/* Joins two objects, or one object to the spot where it is. At least one must be loose. Returns { scene, id }. */
export function join(scene, type, ids) {
  const units = []; for (const id of ids) { const t = find(scene, id); if (!t?.rot) continue; const u = units.find((x) => t.group && x[0].group === t.group); if (u) u.push(t); else units.push([t]); }
  let pairs = units.length === 2 ? units[0].flatMap((a) => units[1].map((b) => [a, b])) : units.length === 1 && units[0].length === 2 ? [units[0]] : units.length === 1 && units[0].length === 1 ? [[units[0][0], null]] : [];
  if (!pairs.length) throw new Error('Select one or two things to join. Shift-click adds the second.');
  pairs = pairs.map(([a, b]) => (a.physics || !b ? [a, b] : [b, a])).filter(([a, b]) => a.physics && (!b || b.solid));
  if (!pairs.length) throw new Error('One of them has to be loose. Tick “Falls and rolls” on it first.');
  const meet = ([a, b]) => { let p = b.pos, q = p; for (let i = 0; i < 12; i++) { q = nearestOn(a, p); p = nearestOn(b, q); } return [q, p]; };
  const [a, b] = pairs[0][1] ? pairs.reduce((x, y) => (apart(...meet(y)) < apart(...meet(x)) - 1e-6 ? y : x)) : pairs[0], id = jointId(scene), base = { id, type, a: a.id, ...(b && { b: b.id }) };
  if (!b && type === 'weld') throw new Error('Glue needs two things. To fix one in place, untick “Falls and rolls”.');
  if (b && scene.joints?.some((j) => j.type === type && [j.a, j.b].includes(a.id) && [j.a, j.b].includes(b.id) && type !== 'rope' && type !== 'spring')) throw new Error('Those two are already joined that way.');
  const [from, to] = b ? meet([a, b]) : [plus(a.pos, [0, a.size[1] / 2, 0]), plus(a.pos, [0, a.size[1] / 2 + 3, 0])];
  let joint;
  if (type === 'rope' || type === 'spring') joint = { ...base, from: vec(from), to: vec(to), length: tidy(Math.max(0.05, apart(from, to))), ...(type === 'spring' && { strength: Math.round(a.physics.weight * 40) }) };
  else { const at = b ? from.map((v, i) => (v + to[i]) / 2) : a.pos, d = b ? b.pos.map((v, i) => v - a.pos[i]) : [0, 1, 0], beside = Math.hypot(d[0], d[2]) > Math.abs(d[1]); joint = { ...base, at: vec(at), ...(type === 'hinge' && { axis: beside ? [0, 1, 0] : [1, 0, 0] }) }; }
  if ((scene.joints?.length || 0) >= MAX_JOINTS) throw new Error(`A level holds ${MAX_JOINTS} joints.`);
  return { scene: { ...scene, joints: [...(scene.joints || []), joint] }, id };
}
export const patchJoint = (scene, id, fields) => ({ ...scene, joints: scene.joints.map((j) => { if (j.id !== id) return j; const out = { ...j, ...fields }; for (const k of Object.keys(fields)) if (fields[k] === undefined) delete out[k]; return out; }) });
export function unjoin(scene, id) { const { joints, ...rest } = scene, left = joints.filter((j) => j.id !== id); return left.length ? { ...rest, joints: left } : rest; }
/* The sky: setSky(scene, { time: 18 }) changes part of it, setSky(scene, null) goes back to matching the site. */
export function setSky(scene, fields) {
  if (fields) return { ...scene, sky: checkSky({ ...scene.sky, ...fields }) };
  const { sky, ...rest } = scene; return rest;
}

/* A sensible first weight: light enough to push when small, heavy when big. */
export const guessWeight = (t) => Math.max(1, Math.round(volumeOf(t) * 40));
export const floats = (t) => t.physics.weight / volumeOf(t) < 1000;
export function addProp(scene, asset, at, length, solid, grid = .5) {
  const props = { ...scene.props };
  let key = Object.keys(props).find(k => props[k].data === asset.data && props[k].ratio.every((n,i) => n === asset.ratio[i]));
  if (!key) {
    let index = 1;
    while (props['prop-' + index]) index++;
    key = 'prop-' + index;
    props[key] = asset;
  }
  const size = asset.ratio.map(n => Math.max(.05, n * length));
  const piece = { label: asset.name, make: () => ({ objects: [
    box([0,size[1]/2,0], size, '#ffffff', { prop: key, solid })
  ] }) };
  const spot = clearSpot(scene, piece, at, grid);
  if (scene.terrain) spot[1] = groundAt(scene, spot[0], spot[2]) ?? spot[1];
  const result = addPiece({ ...scene, props }, piece, spot);
  validateScene(result.scene);
  if (JSON.stringify(result.scene).length > 1900000) throw new Error('This level is too large. Try a simpler model.');
  return result;
}

export function addPiece(scene, piece, at, degrees = 0) {
  const kind = kindOf(piece), { objects = [], zones = [], joints = [], vars, items, rules, people = [], health } = kind.make(), group = objects.length > 1 ? kind.label : undefined;
  const put = (t) => { const { group: mine = group, ...rest } = t; return { ...rest, ...(mine && { group: mine }), pos: vec(plus(t.pos, at)) }; };
  if (health && !scene.health) scene = setHealth(scene, {});   // something that hurts or heals needs hearts to work on
  const out = insert(scene, { objects: objects.map(put), zones: zones.map(put), joints: joints.map((j) => ({ ...j, ...Object.fromEntries(['at', 'from', 'to'].filter((k) => j[k]).map((k) => [k, vec(plus(j[k], at))])) })), vars, items, rules, people: people.map((p) => ({ ...p, pos: vec(plus(p.pos, at)), stops: p.stops.map((s) => vec(plus(s, at))) })) }, kind.label);
  return degrees ? { scene: turn(out.scene, [...out.ids, ...stopsOf(out.scene, out.ids)], degrees, at), ids: out.ids } : out;
}
/* The ids of the stops of these people. */
export const stopsOf = (scene, ids) => (scene.people || []).filter((p) => ids.includes(p.id)).flatMap((p) => p.stops.map((s, i) => stopId(p.id, i)));
export function duplicate(scene, ids, by = [0, 0, 0]) {
  const set = new Set(ids), copy = (list) => list.filter((t) => set.has(t.id) && t.id !== FLOOR).map((t) => ({ ...t, pos: vec(plus(t.pos, by)) }));
  const joints = (scene.joints || []).filter((j) => set.has(j.a) && (!j.b || set.has(j.b))).map((j) => ({ ...j, ...Object.fromEntries(['at', 'from', 'to'].filter((k) => j[k]).map((k) => [k, vec(plus(j[k], by))])) }));
  // A rule is copied when everything it points at was, so a copied lever works its own copied gate.
  const groups = new Set(scene.objects.map((o) => o.group).filter(Boolean)), whole = new Set([...groups].filter((g) => scene.objects.every((o) => o.group !== g || set.has(o.id))));
  const rules = (scene.rules || []).filter((r) => { let some = false, all = true; mapRefs(r, (kind, v) => { if (kind !== 'var' && kind !== 'item' && v[0] !== '@') { some = true; if (kind === 'mind') { if (!set.has(v.slice(0, v.lastIndexOf('/')))) all = false; } else if (v[0] === '&' ? !whole.has(v.slice(1)) : !set.has(v)) all = false; } return v; }); return some && all; });
  const people = (scene.people || []).filter((p) => set.has(p.id)).map((p) => ({ ...p, pos: vec(plus(p.pos, by)), stops: p.stops.map((s) => vec(plus(s, by))) }));
  const out = insert(scene, { people, objects: copy(scene.objects), zones: copy(scene.zones), joints, rules: rules.map((r) => ({ ...r })) });
  if (scene.objects.some(o => o.prop && set.has(o.id))) validateScene(out.scene);
  return privateVars(out, scene, rules);
}
/* A hidden variable used by nothing but the copied rules is copied too, so two levers never share one memory. */
function privateVars(out, before, copied) {
  if (!copied.length) return out;
  const uses = (r, id) => { let yes = false; mapRefs(r, (kind, v) => { if (kind === 'var' && v === id) yes = true; return v; }); return yes; }, fresh = new Set(out.scene.rules.slice(before.rules.length).map((r) => r.id));
  let scene = out.scene;
  for (const v of before.vars || []) if (!v.show && copied.some((r) => uses(r, v.id)) && before.rules.every((r) => copied.includes(r) || !uses(r, v.id))) {
    const made = addVar(scene, v.name.replace(/ \d+$/, '')); scene = { ...patchVar(made.scene, made.id, { start: v.start, show: false }) };
    scene = { ...scene, rules: scene.rules.map((r) => (fresh.has(r.id) ? mapRefs(r, (kind, x) => (kind === 'var' && x === v.id ? made.id : x)) : r)) };
  }
  return { ...out, scene };
}
export function group(scene, ids, name = 'Group') {
  const others = new Set([...scene.objects, ...scene.zones].filter((t) => !ids.includes(t.id)).map((t) => t.group));
  let label = name, n = 2; while (others.has(label)) label = `${name} ${n++}`;
  // Renaming a whole group takes the rules about it along.
  const old = find(scene, ids[0])?.group, set = new Set(ids), whole = old && [...scene.objects, ...scene.zones].every((t) => (t.group === old) === set.has(t.id));
  const grouped = change(scene, ids.filter((id) => id !== START), (t) => ({ ...t, group: label }));
  return mend(whole && scene.rules ? { ...grouped, rules: scene.rules.map((r) => mapRefs(r, (kind, v) => (v === `&${old}` ? `&${label}` : v))) } : grouped);
}
export const ungroup = (scene, ids) => patch(scene, ids.filter((id) => id !== START), { group: undefined });

/* How high the ground is, not counting anything built on it. null: there is none. */
export const groundAt = (scene, x, z) => (scene.terrain ? heightAt(readLand(scene.terrain), x, z) : scene.objects.some((o) => o.id === FLOOR) ? 0 : null);

/* Swaps in new land. Whatever stood on the old ground rides up or down with it, so a hill never buries a house. */
export function setLand(scene, land) {
  const next = { ...scene, terrain: packLand(land), bounds: tidy(land.half - 0.6), objects: scene.objects.filter((o) => o.id !== FLOOR) };
  const units = new Map([[START, [START]]]);
  for (const t of [...next.objects, ...next.zones]) { const key = t.group || t.id; if (units.has(key)) units.get(key).push(t.id); else units.set(key, [t.id]); }
  for (const p of next.people || []) { units.set(p.id, [p.id]); for (const id of stopsOf(next, [p.id])) units.set(id, [id]); }
  let out = next;
  for (const ids of units.values()) {
    const { min, centre: [x, , z] } = boundsOf(next, ids), was = groundAt(scene, x, z), now = groundAt(next, x, z);
    if (was !== null && Math.abs(now - was) > 0.004 && min[1] <= was + 0.6) out = move(out, ids, [0, now - was, 0]);
  }
  return out;
}

/* Moves things sideways. On sculpted land, anything standing on the ground stays on it. */
export function slide(scene, ids, [x, , z]) {
  const { min, centre } = boundsOf(scene, ids), was = scene.terrain ? groundAt(scene, centre[0], centre[2]) : null;
  const up = was !== null && Math.abs(min[1] - was) < 0.6 ? groundAt(scene, centre[0] + x, centre[2] + z) - was : 0;
  return move(scene, ids, [x, up, z]);
}

/* Lowers things until they rest on whatever is under them. On sculpted land it also lifts things that are buried.
   A lift or other mover sunk in the floor stays put. */
export function drop(scene, ids) {
  const set = new Set(ids), { min, max, centre } = boundsOf(scene, ids);
  const land = scene.terrain ? groundAt(scene, centre[0], centre[2]) : -Infinity;
  if (min[1] < land - 0.01 && !ids.some((id) => find(scene, id)?.motion)) return move(scene, ids, [0, land - min[1], 0]);
  let floor = land <= min[1] ? land : -Infinity;
  for (const o of scene.objects) {
    if (set.has(o.id) || !o.solid) continue;
    const r = reachOf(o), top = o.pos[1] + r[1];
    const under = [0, 2].every((i) => o.pos[i] - r[i] < max[i] - 0.01 && o.pos[i] + r[i] > min[i] + 0.01);
    if (under && top <= min[1] + 0.01) floor = Math.max(floor, top);
  }
  return Number.isFinite(floor) && min[1] - floor > 1e-4 ? move(scene, ids, [0, floor - min[1], 0]) : scene;
}

/* The nearest clear place to put something new, looking outwards from `at`. */
export function clearSpot(scene, piece, at, grid = 0.5) {
  const { objects = [], zones = [], people = [] } = kindOf(piece).make(), ghost = { ...emptyScene('', 0), objects: objects.map((o, i) => ({ ...o, id: `${i}` })), zones: zones.map((z, i) => ({ ...z, id: `z${i}` })) };
  for (const p of people) ghost.objects.push({ id: 'p', type: 'box', pos: [p.pos[0], p.height / 2, p.pos[2]], size: [0.8, p.height, 0.8], rot: [0, 0, 0] });
  const b = boundsOf(ghost, [...ghost.objects, ...ghost.zones].map((t) => t.id)), others = [...scene.objects.filter((o) => o.id !== FLOOR), ...scene.zones, ...(scene.people || []), find(scene, START)].map((t) => ({ pos: t.pos, r: reachOf(t), tall: t.size ? 0 : 1.7 }));
  const free = ([x, y, z]) => others.every((o) => [x, y, z].some((c, i) => b.max[i] + c <= o.pos[i] - o.r[i] + 0.01 || b.min[i] + c >= o.pos[i] + (i === 1 && o.tall ? o.tall : o.r[i]) - 0.01));
  const snap = (v) => tidy(Math.round(v / grid) * grid), limit = Math.max(0, scene.bounds - 0.5), pace = Math.max(grid, 1);
  for (let ring = 0; ring < 24; ring++) for (let i = 0; i < Math.max(1, ring * 8); i++) {
    const a = i / Math.max(1, ring * 8) * Math.PI * 2, spot = [snap(clamp(at[0] + Math.sin(a) * ring * pace, -limit, limit)), tidy(at[1]), snap(clamp(at[2] + Math.cos(a) * ring * pace, -limit, limit))];
    if (free(spot)) return spot;
  }
  return [snap(at[0]), tidy(at[1]), snap(at[2])];
}

/* ── Whole levels ──────────────────────────────────────────────────── */
/* A square floor `size` metres wide, or none (0), so that missing a jump means falling. */
export function setFloor(scene, size, color = '#7f9b78') {
  const { terrain, ...bare } = scene, rest = scene.objects.filter((o) => o.id !== FLOOR);
  scene = bare;
  if (!size) { const { plants, ...bald } = scene; return { ...bald, bounds: 100, objects: rest }; }   // plants need ground
  return { ...scene, bounds: tidy(size / 2 - 0.4), objects: [{ id: FLOOR, name: 'Floor', ...box([0, -0.5, 0], [size, 1, size], color) }, ...rest] };
}
export const emptyScene = (name = 'My level', floor = 40) => setFloor({ format: FORMAT, version: 1, name, units: 'm', up: 'Y', bounds: 100, spawn: { pos: [0, 0, 5], yaw: 180 }, objects: [], zones: [] }, floor);

/* Can everyone stand where they are and walk where they are meant to? */
function checkFolk(scene, world, say) {
  const navs = new Map();
  for (const p of scene.people || []) {
    const radius = clamp(p.height * 0.17, 0.1, 0.45); if (!navs.has(p.height)) navs.set(p.height, createNav(world, { height: p.height, radius }));
    const nav = navs.get(p.height), who = `“${p.name}”`;
    if (!world.raycast([p.pos[0], p.pos[1] + 0.5, p.pos[2]], [0, -1, 0], 60)) { say('problem', `${who} stands over nothing, and falls.`, [p.id]); continue; }
    if (!nav.nearest(p.pos, 0.4)) { say('problem', `${who} does not fit there. Move them away from walls and things.`, [p.id]); continue; }
    for (const s of p.states) if (s.exits.some((e) => !e.to)) say('problem', `${who} has a way out of “${s.name}” that leads nowhere.`, [p.id]);
    const doing = (act) => p.states.some((s) => s.do === act);
    if (doing('patrol') && !p.stops.length) say('tip', `${who} walks from stop to stop but has no stops yet.`, [p.id]);
    if (p.states.some((s) => s.do === 'go' && !s.place)) say('problem', `${who} should go to a place, but none is chosen.`, [p.id]);
    if (doing('patrol')) { const lost = p.stops.findIndex((s) => !nav.find(p.pos, s, { limit: 4000 }).reached); if (lost >= 0) say('tip', `${who} cannot walk to stop ${lost + 1} now. A closed door or a jump may be in the way.`, [stopId(p.id, lost)]); }
    for (const l of p.talk || []) if (!l.text.trim()) { say('tip', `${who} has a line with no words in it.`, [p.id]); break; }
  }
}
/* What a level designer would want to know before a playtest: [{ kind: 'problem'|'tip', text, ids }]. */
export function review(scene) {
  const out = [], world = createWorld(scene), [x, y, z] = scene.spawn.pos, say = (kind, text, ids = []) => out.push({ kind, text, ids });
  if (world.overlaps(x, z, y + 0.65, y + 1.4, 0.27).length) say('problem', 'The start is inside something, so the player begins stuck.', [START]);
  const ground = world.raycast([x, y + 0.5, z], [0, -1, 0], 60);
  if (!ground) say('problem', 'There is nothing under the start, so the player falls forever.', [START]);
  else if (scene.water && ground.t < 60 && scene.water.level - y > 1.2) say('tip', 'The player starts under water.', [START]);
  else if (ground.t > 2) say('tip', `The player starts ${(ground.t - 0.5).toFixed(1)} m in the air.`, [START]);
  const names = (list) => list.map((id) => `“${nameOf(scene, id)}”`).join(' and ');
  for (const pair of (world.physics?.tangled() || []).slice(0, 4)) say('tip', `${names(pair.filter(Boolean))} overlap, so they will jump apart.`, pair.filter((id) => id && id !== FLOOR && find(scene, id)));
  const lamps = scene.objects.filter((o) => o.light?.power > 0), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  if (scene.sky && skyAt(scene.sky).fill.power < 0.45 && !lamps.some((o) => far(o.pos, scene.spawn.pos) < o.light.reach)) say('tip', 'It is very dark at the start. Put a lamp there, or make the sky brighter.', [START]);
  const crowd = lamps.map((a) => lamps.filter((b) => far(a.pos, b.pos) < 10)).find((near) => near.length > 6);
  if (crowd) say('tip', `${crowd.length} lamps are close together. Only about 6 can light things at once; the rest just glow.`, crowd.map((o) => o.id));
  if (goalsOf(scene).length && goalsOf(scene).every((z) => z.bonus)) say('tip', 'Every goal is a bonus, so the level never ends.');
  if (!goalsOf(scene).length) say('tip', 'There is no goal yet. Add one so players know what to do.');
  const live = scripts(scene).filter(({ of }) => !of.off), rules = (scene.rules || []).filter((r) => !r.off), steps = live.flatMap(({ of, script: r }) => [...r.do, ...(r.else || [])].map((s) => ({ r, s, of })));
  const about = (r) => (r.states ? `The conversation with “${r.name}”` : `The rule “${r.name || r.id.replace('-', ' ')}”`);
  for (const r of rules) {
    if (emptySlots(r).length) say('problem', `${about(r)} has an empty slot.`, ruleThings(scene, r));
    if (!r.do.length) say('tip', `${about(r)} does not do anything yet.`, ruleThings(scene, r));
  }
  for (const { r, s, of } of steps) if (s.type === 'slide') { const ids = unitsOf(scene, s.thing === '@it' && canBeIt(r) ? r.when.thing : s.thing).flatMap((u) => u.ids); if (ids.length && ids.every((id) => find(scene, id).physics)) say('problem', `${about(of)} slides something loose. Only fixed things can slide.`, ids); }
  const doing = (type) => steps.filter(({ s }) => s.type === type), tests = live.flatMap(({ of, script: r }) => [...(r.if || []), ...(r.when ? [r.when] : [])].map((s) => ({ s, of }))), title = (id) => scene.items?.find((t) => t.id === id)?.name, place = (of) => (of.states ? [of.id] : ruleThings(scene, of));
  if (!scene.health) { const some = [...doing('hurt'), ...doing('heal')][0]; if (some) say('problem', `${about(some.of)} changes the hearts, but this level has none. Turn on health.`, place(some.of)); }
  for (const t of scene.items || []) {
    const gives = doing('give').some(({ s }) => s.item === t.id), need = [...doing('take'), ...tests.filter(({ s }) => s.type === 'has' || s.type === 'item')].find(({ s }) => s.item === t.id);
    if (need && !gives) say('problem', `${about(need.of)} needs the item “${title(t.id)}”, and nothing gives it.`, place(need.of)); else if (!gives) say('tip', `Nothing gives the item “${t.name}” yet.`);
  }
  if (scene.health && scene.health.lose === 'checkpoint' && steps.some(({ s }) => s.type === 'send' && s.zone === '@checkpoint') && !doing('checkpoint').length) say('tip', 'A rule sends the player to the last checkpoint, but there is none. They go to the start.');
  for (const { s, of } of doing('checkpoint')) { const z = scene.zones.find((o) => o.id === s.zone), low = z && z.pos[1] - z.size[1] / 2; if (z && world.overlaps(z.pos[0], z.pos[2], low + 0.65, low + 1.4, 0.27).length) say('problem', `The middle of “${z.label}” is inside something, so players come back stuck.`, [z.id]); else if (z && !world.raycast([z.pos[0], low + 0.5, z.pos[2]], [0, -1, 0], 6)) say('problem', `There is nothing under the middle of “${z.label}”, so players come back falling.`, [z.id]); }
  const nobody = new Set();
  for (const { of, line, script } of live) if (line && emptySlots(script).length && !nobody.has(of)) { nobody.add(of); say('problem', `${about(of)} has an empty slot.`, [of.id]); }
  checkFolk(scene, world, say);
  for (const z of scene.zones) {
    if (z.area && !scripts(scene).some(({ script }) => ruleThings(scene, script).includes(z.id)) && !scene.people?.some((p) => p.states.some((s) => s.place === z.id))) say('tip', `No rule uses the area “${z.label}” yet.`, [z.id]);
    if (z.by === '@count' && !z.count.var) say('problem', `The goal “${z.label}” counts a variable, but none is chosen.`, [z.id]);
    if (z.by === '@rule' && !steps.some(({ s }) => s.type === 'goal' && s.zone === z.id)) say('problem', `Only a rule can finish the goal “${z.label}”, and no rule does.`, [z.id]);
  }
  for (const zone of goalsOf(scene)) {
    if (zone.by === '@rule' || zone.by === '@count') continue;
    const [w, h, d] = zone.size, room = [-0.35, 0, 0.35].some((a) => [-0.35, 0, 0.35].some((b) => {
      const px = zone.pos[0] + w * a, pz = zone.pos[2] + d * b, foot = zone.pos[1] - h / 2;
      return Math.abs(px) <= scene.bounds && Math.abs(pz) <= scene.bounds && !world.overlaps(px, pz, foot + 0.4, Math.max(foot + 0.41, zone.pos[1] + h / 2 - 0.3), 0.15).length;
    }));
    if (!room) say('problem', `Nobody can reach the goal “${zone.label}”: it is inside something or outside the level.`, [zone.id]);
  }
  const still = world.boxes.filter((b) => !b.motion);
  for (const m of world.movers) {
    if (!m.motion || !m.isSolid) continue;
    const hits = (b, s) => [0, 1, 2].every((i) => m.base[i] + m.motion.by[i] * s - m.reach[i] < b.max[i] - 0.03 && m.base[i] + m.motion.by[i] * s + m.reach[i] > b.min[i] + 0.03);
    const wall = still.find((b) => !hits(b, 0) && Array.from({ length: 24 }, (_, k) => motionAt(m.motion, m.motion.period * k / 46)).some((s) => hits(b, s)));
    if (wall) say('problem', `“${nameOf(scene, m.id)}” moves into “${nameOf(scene, wall.id)}” and could trap the player.`, [m.id, wall.id]);
  }
  const lost = [...scene.objects, ...scene.zones].filter((t) => t.id !== FLOOR && [0, 2].some((i) => Math.abs(t.pos[i]) > scene.bounds + reachOf(t)[i] + 1)).map((t) => t.id);
  if (lost.length) say('tip', `${lost.length === 1 ? 'One thing is' : `${lost.length} things are`} outside the level, where players cannot go.`, lost);
  return out;
}

/* ── People ────────────────────────────────────────────────────────── */
/* Changes a person; undefined takes a field out. Ways out and answers that lead to something deleted are emptied. */
export const patchPerson = (scene, id, fields) => mendRules({ ...scene, people: scene.people.map((p) => { if (p.id !== id) return p; const out = { ...p, ...fields }; for (const k of Object.keys(fields)) if (fields[k] === undefined) delete out[k]; if (!out.talk?.length) delete out.talk; return out; }) });
export const freshId = (list, letter) => { let n = 1; while (list.some((x) => x.id === `${letter}${n}`)) n++; return `${letter}${n}`; };
/* Undo and redo. Changes with the same `key` made quickly, such as typing a number, count as one. */
export function createHistory(scene, limit = 200) {
  let past = [], future = [], now = scene, key = null, at = 0;
  return {
    get now() { return now; }, get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
    commit(next, tag = null, time = Date.now()) {
      if (next === now) return;
      if (!(tag && tag === key && time - at < 900)) { past.push(now); if (past.length > limit) past.shift(); }
      key = tag; at = time; now = next; future = [];
    },
    /* Renames the level at every step, so undo never brings an old name back. */
    rename(name) { const f = (s) => ({ ...s, name }); past = past.map(f); now = f(now); future = future.map(f); },
    undo() { if (past.length) { future.push(now); now = past.pop(); key = null; } return now; },
    redo() { if (future.length) { past.push(now); now = future.pop(); key = null; } return now; },
  };
}

/* The file students save and share. Opening one checks everything: it may come from anywhere. */
export const toFile = (scene) => JSON.stringify(validateScene(scene), null, 1);
export function fromFile(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is damaged or is not a level.'); }
  const scene = validateScene(data);
  if (scene.objects.length + scene.zones.length > MAX_THINGS) throw new Error(`That level has more than ${MAX_THINGS} things in it.`);
  return scene;
}

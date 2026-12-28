import { riverLevel } from './river.mjs';
/* rosetta3d/starter-levels.mjs: levels to play or take apart, built from the same pieces students use.
 * tests/rosetta3d.test.mjs walks a character to every goal, so changing one means running it. */
import { addPiece, emptyScene, groundAt, patch, patchRule, patchVar, remove, removeItem, removeRule, resize, setFloor, setHealth, setLand, setSky } from './scene-edit.mjs';
import { autoPaint, growPlants, makeShape, paintLand, readLand } from './terrain.mjs';
import { validateScene } from './scene.mjs';
import { TESTING_GROUNDS } from './testing-grounds.mjs';

function level(name, floor, start, build, floorColor, sky) {
  let scene = setFloor(emptyScene(name), floor, floorColor);
  scene.spawn = start;
  const add = (piece, at, { turn = 0, size, ...fields } = {}) => {
    const made = addPiece(scene, piece, at, turn); scene = made.scene;
    if (size) scene = resize(scene, made.ids[0], size);
    if (Object.keys(fields).length) scene = patch(scene, made.ids, fields);
    return made.ids;
  };
  build(add, (fn) => { scene = fn(scene); });
  return validateScene(sky ? setSky(scene, sky) : scene);
}

const VILLAGE = level('Village', 50, { pos: [0, 0, 14], yaw: 180 }, (add) => {
  add('house', [-9, 0, 4], { turn: 90 }); add('house', [9, 0, 4], { turn: -90 }); add('house', [-9, 0, -7], { turn: 90 });
  // The bell tower: climb the steps against its side, then look out over the roofs.
  add('block', [8, 0, -9], { size: [4, 3.2, 4], color: '#a9a39a' });
  add('stairs', [8, 1.6, -5.8]); add('block', [8, 0, -5.8], { size: [2.4, 1.6, 2.4], color: '#b9aa92' }); add('stairs', [8, 0, -3.4]);
  for (const x of [6.3, 9.7]) add('pillar', [x, 3.2, -10.7], { size: [0.3, 2.4, 0.3] });
  // A well in the square, market crates, a wall with a gate, and trees.
  add('block', [0, 0, 0], { size: [2, 0.8, 2], color: '#8a939c' });
  add('crate', [3, 0, 7]); add('crate', [3, 1, 7], { size: [0.7, 0.7, 0.7] }); add('crate', [4.2, 0, 7.3], { size: [0.8, 0.8, 0.8] });
  add('doorway', [0, 0, 19]); add('wall', [-4, 0, 19]); add('wall', [4, 0, 19]);
  for (const [x, z] of [[-16, 12], [-17, -3], [-15, -14], [0, -17], [15, 13], [18, -2], [16, -16], [-5, 12]]) add('tree', [x, 0, z]);
  add('goal', [-9, 0, 4], { label: 'Go inside the baker’s house', hint: 'It is on the left. Its door faces the square.' });
  add('goal', [8, 3.2, -9.3], { label: 'Climb the bell tower', hint: 'The steps start on the side facing the square.' });
  // Late afternoon, with the lamps already lit.
  add('streetlamp', [-4, 0, 9.5], { turn: 90 }); add('streetlamp', [4.6, 0, -2.5], { turn: -90 }); add('crystal', [-10.6, 0, 5.4], { color: '#ffd9a0', light: { kind: 'glow', color: '#ffc37a', power: 6, reach: 7 } });
}, undefined, { time: 16.8, turn: 150, fog: 110 });

const DUNGEON = level('Dungeon', 40, { pos: [0, 0, 15], yaw: 180 }, (add) => {
  const stone = '#6f7680', wall = (x, z, w, d) => add('wall', [x, 0, z], { size: [w, 3.2, d], color: stone });
  // First hall, with a door north into the pillar room.
  wall(-5, 13, 0.4, 10); wall(5, 13, 0.4, 10); wall(0, 18, 10.4, 0.4); wall(-3, 8, 4.4, 0.4); wall(3, 8, 4.4, 0.4);
  for (const [x, z] of [[-2.5, 15], [2.5, 15], [-2.5, 11], [2.5, 11]]) add('pillar', [x, 0, z], { color: '#8a8272' });
  // The middle room: a crawl to the west, a climb to the east.
  wall(0, -4, 14.4, 0.4); wall(-4.1, 8, 6, 0.4); wall(4.1, 8, 6, 0.4);
  wall(-7, 5.4, 0.4, 5); wall(-7, -1.4, 0.4, 5); wall(7, 5.4, 0.4, 5); wall(7, -1.4, 0.4, 5);
  add('tunnel', [-9, 0, 2], { turn: 90, color: '#59616b' });
  // The west vault.
  wall(-13, 6, 4.4, 0.4); wall(-13, -2, 4.4, 0.4); wall(-15, 2, 0.4, 8.4); wall(-11, 4.4, 0.4, 3); wall(-11, -0.4, 0.4, 3);
  add('goal', [-13, 0, 2], { label: 'Crawl into the hidden vault', hint: 'The way in is low. Hold crouch.' });
  // The east tower: crates, then a lift to the ledge.
  wall(12, 6, 10.4, 0.4); wall(12, -4, 10.4, 0.4); wall(17, 1, 0.4, 10.4);
  add('lift', [10, 0, 1]); add('block', [14, 0, 1], { size: [5.4, 3, 9], color: '#7d6b52' });
  add('goal', [14.5, 3, 1], { label: 'Ride the lift to the treasure', hint: 'Go east. Stand on the yellow square and wait.' });
  add('crate', [14.5, 3, -1.8], { color: '#d8a62a' });
  for (const [x, y, z] of [[-4.5, 0, 16.5], [4.5, 0, 9.5], [-6.4, 0, -3.3], [6.4, 0, 7.2], [16.2, 3, 4.6]]) add('torch', [x, y, z]);
  add('crystal', [-14.3, 0, 4.9]);
}, '#7b7568', { time: 0, fog: 45, fill: 0.7 });

const SKY = level('Sky islands', 0, { pos: [0, 0, 6], yaw: 180 }, (add) => {
  const island = (x, y, z, w, d, color) => add('block', [x, y - 1, z], { size: [w, 1, d], color });
  island(0, 0, 6, 5, 5, '#6d9a63');
  island(0, 0, 0.5, 3, 3, '#6d9a63'); island(1.5, 0.6, -4, 3, 3, '#7aa86f');
  island(0, 1.2, -8.8, 3, 3, '#7aa86f');
  add('ferry', [0, 0.2, -11.6], { motion: { by: [0, 0, -8], period: 14 } });
  island(0, 1.2, -23.2, 4, 4, '#88b57c'); add('tree', [1, 1.2, -24.4]);
  island(5, 1.8, -23.6, 3, 3, '#88b57c'); add('stairs', [7.7, 1.8, -23.6], { turn: -90 }); island(10.7, 3.4, -23.6, 3.6, 4, '#94c188');
  add('goal', [0, 1.2, -23], { label: 'Cross on the moving block', hint: 'Jump on when it is close. Miss, and you start again.' });
  add('goal', [11, 3.4, -23.6], { label: 'Reach the highest island', hint: 'One more jump, then the stairs.' });
}, undefined, { time: 7.2, turn: 200, fog: 120 });

const PHYSICS = level('Physics Lab', 56, { pos: [0, 0, 18], yaw: 180 }, (add) => {
  // The way in: a door that swings when you walk into it.
  add('swingdoor', [0, 0, 13]); add('wall', [-2.95, 0, 13]); add('wall', [2.95, 0, 13]);
  add('goal', [0, 0, 10], { label: 'Push through the swing door', hint: 'Just walk into it.' });
  const row = add('dominoes', [-8, 0, 9]);
  add('goal', [-8, 0, 5.65], { size: [2, 0.6, 1], by: row.at(-1), label: 'Knock down the last domino', hint: 'Push only the first one.' });
  // A ledge too high to jump, and something to stand on.
  add('block', [8, 0, 3.5], { size: [4, 1.7, 3], color: '#8d8a83' }); add('loose', [8, 0, 8.5]);
  add('goal', [8, 1.7, 3.2], { label: 'Get on top of the ledge', hint: 'It is too high to jump. Push the crate up to it first.' });
  const pen = (x, z, w, d) => add('wall', [x, 0, z], { size: [w, 0.9, d], color: '#8fa0ad' });
  pen(-9.6, -7, 0.2, 3.4); pen(-6.4, -7, 0.2, 3.4); pen(-8, -8.6, 3, 0.2);
  const [ball] = add('ball', [-8, 0, 0]);
  add('goal', [-8, 0, -7], { size: [3, 1.6, 3], by: ball, label: 'Get the ball into the pen', hint: 'Kick it by running into it, or pick it up and throw it.' });
  // The wrecking ball and its tower.
  add('pendulum', [9, 0, -5]);
  let top; for (let i = 0; i < 4; i++) [top] = add('loose', [9, i * 0.8, -6.4], { color: i % 2 ? '#d8b67e' : '#c08a4e' });
  add('goal', [9, 0, -7], { size: [9, 0.9, 9], by: top, label: 'Bring down the tower', hint: 'Take a run at the wrecking ball, step back, and hit it again as it swings.' });
  add('stairs', [0, 0, -4]); add('bridge', [0, 0, -10]);
  add('goal', [0, 1.5, -13.8], { label: 'Cross the rope bridge', hint: 'It gives under your weight.' });
  // Things to play with, no goal attached.
  add('seesaw', [-17, 0, 6]); add('spinner', [-18, 0, -6]); add('spring', [17, 0, 7]); add('pendulum', [18, 0, -5]); add('ball', [17, 0, 11]); add('loose', [-17, 0, 11]);
});

/* A moonlit wood, a cave, and a lantern to carry. Two goals are about light: bring it, and follow it. */
const LANTERN = level('Lantern Night', 44, { pos: [0, 0, 16], yaw: 180 }, (add) => {
  const rock = '#5b626c', stone = (x, z, w, d, h = 3.4) => add('wall', [x, 0, z], { size: [w, h, d], color: rock });
  add('campfire', [3, 0, 12.5]); add('crate', [5, 0, 13.6]); add('crate', [4.6, 0, 11], { size: [0.7, 0.7, 0.7] });
  const [lantern] = add('lantern', [0, 0, 12]);
  // The cave: a mouth, a bend and a room with the shrine.
  stone(-3.2, 4, 4.4, 0.5); stone(3.2, 4, 4.4, 0.5); stone(-5.2, -1, 0.5, 10.4); stone(5.2, -1, 0.5, 10.4); stone(1.6, -0.6, 7, 0.5); stone(0, -6, 10.8, 0.5);
  add('block', [0, 3.4, -1], { size: [11, 0.4, 10.6], color: '#4a515a' });
  add('block', [3.4, 0, -4.2], { size: [1.2, 0.5, 1.2], color: '#8a8272' });
  add('goal', [2.9, 0, -3.4], { size: [4.4, 2.2, 4.6], by: lantern, label: 'Bring the lantern to the shrine', hint: 'Pick it up, carry it through the cave, and put it down by the stone.' });
  // Outside: crystals mark a trail round the back to the lookout.
  for (const [x, z] of [[-8.6, 8], [-10.4, 1.5], [-10, -5.5], [-6.5, -10.5]]) add('crystal', [x, 0, z]);
  add('stairs', [0, 0, -11.2], { turn: 0 }); add('block', [0, 0, -14.2], { size: [3.4, 1.6, 3.6], color: rock }); add('spotlight', [0, 1.6, -14.2]);
  add('goal', [0, 1.6, -14.4], { label: 'Follow the crystals to the lookout', hint: 'They start left of the cave.' });
  for (const [x, z] of [[-15, 13], [-7, 15], [-16, 5], [-15, -3], [-14, -12], [-6, -17], [8, -13], [14, -7], [11, 3], [15, 10], [9, 16]]) add('tree', [x, 0, z]);
}, '#4d6b52', { time: 22, fog: 40, fill: 1 });

/* Every gate here is worked by rules. Open it in Build and read them. */
const GATEHOUSE = level('The Gatehouse', 50, { pos: [0, 0, 18], yaw: 180 }, (add, edit) => {
  const stone = '#8b8578', wall = (x, z, w, d) => add('wall', [x, 0, z], { size: [w, 3.2, d], color: stone });
  wall(-10, -1, 0.4, 42.4); wall(10, -1, 0.4, 42.4); wall(0, 20, 20.4, 0.4); wall(0, -22, 20.4, 0.4);
  const across = (z, half) => { const w = 9.8 - half; wall(-(half + w / 2), z, w, 0.4); wall(half + w / 2, z, w, 0.4); };
  // First court: five coins lift the first gate.
  const [, sign] = add('sign', [2.2, 0, 15], { turn: -20 });
  for (const [x, z] of [[-5, 16], [6, 14], [-7, 11], [7, 10.5], [-2, 12.5]]) add('coin', [x, 0, z]);
  add('tree', [-7.6, 0, 14]); add('tree', [8, 0, 17.5]); across(8, 1.3);
  for (const x of [-1.1, 1.1]) add('pillar', [x, 0, 8], { size: [0.4, 2.6, 0.4], color: '#7a828a' });
  add('block', [0, 2.6, 8], { size: [2.6, 0.3, 0.4], color: '#7a828a' });
  const [bars] = add('wall', [0, 0, 8], { size: [1.8, 2.5, 0.14], color: '#4a5a6a', name: 'Coin gate' });
  const [coins] = add('goal', [0, 0, 8], { size: [2, 2, 2], by: '@rule', label: 'Collect all five coins', hint: 'The gate counts them.' });
  // Second court: something has to stay on the plate.
  across(-4, 1.3); const plate = add('plate', [0, 0, -4]).at(-1), [crate] = add('loose', [-5, 0, 4]);
  add('goal', [0, 0, -1.4], { size: [1.6, 1.5, 1.6], by: crate, label: 'Hold the second gate open', hint: 'It shuts when you step off the plate. Leave something heavy there.' });
  // Third court: a key on a ledge, a pad to reach it, and a locked door.
  add('jumppad', [7.5, 0, -8.6]); add('block', [7.5, 0, -12], { size: [4, 2.6, 4], color: '#7d6b52' });
  across(-16, 2); const door = add('lockdoor', [0, 0, -16]), key = door.at(-1);
  // The vault: dark until someone walks in.
  for (const x of [-4, 4]) add('torch', [x, 0, -20], { tag: 'vault torch' });
  const [vault] = add('area', [0, 0, -19], { size: [19, 3, 5.4], label: 'The vault' });
  add('crate', [0, 0, -21], { color: '#d8a62a', name: 'Treasure' });
  add('goal', [0, 0, -19.4], { label: 'Reach the vault', hint: 'The key is up high. Purple pads throw you into the air.' });
  edit((scene) => {
    const coinsVar = scene.vars.find((v) => v.name === 'Coins').id, rules = [
      { name: 'Open the coin gate', when: { type: 'becomes', var: coinsVar, op: 'atLeast', value: 5 }, do: [{ type: 'slide', thing: bars, by: [0, 2.3, 0], seconds: 2 }, { type: 'goal', zone: coins }] },
      { name: 'Dark vault', when: { type: 'start' }, do: [{ type: 'light', thing: '#vault torch', on: false }] },
      { name: 'Light the vault', when: { type: 'enter', who: '@player', zone: vault }, do: [{ type: 'light', thing: '#vault torch', on: true }, { type: 'say', text: 'The torches light themselves. You brought {Coins} coins.' }], once: true }];
    const words = 'Five coins open the first gate. Look at the counter as you go.';
    return patch({ ...scene, rules: [...scene.rules.map((r) => (r.name === 'Read the sign' ? { ...r, do: [{ type: 'say', text: words }] } : r)), ...rules.map((r, i) => ({ id: `rule-${20 + i}`, ...r }))] }, [key], { pos: [7.5, 3.4, -12.6] });
  });
}, '#75856c', { time: 17.2, turn: 150, fog: 120, fill: 1.3 });

/* People with minds of their own: a baker who lost her apprentice, a walled garden, and a guard on his rounds. */
const MARKET = level('Market Town', 48, { pos: [0, 0, 18], yaw: 180 }, (add, edit) => {
  const stone = '#9a8f7c', wall = (x, z, w, d) => add('wall', [x, 0, z], { size: [w, 3, d], color: stone }), hedge = (x, z, w, d, h = 2) => add('block', [x, 0, z], { size: [w, h, d], color: '#4d7a45', name: 'Hedge' });
  // The square.
  add('house', [-13, 0, 10], { turn: 90 }); add('house', [13, 0, 13], { turn: -90 });
  add('block', [0, 0, 9], { size: [2.2, 0.7, 2.2], color: '#8a939c', name: 'Well' });
  add('block', [-8.4, 0, 6.4], { size: [2.4, 0.95, 0.9], color: '#a9743f', name: 'Bread stall' }); add('crate', [-9.8, 0, 4.6]); add('crate', [5, 0, 14.6]); add('crate', [5.9, 0, 15.3], { size: [0.7, 0.7, 0.7] });
  for (const [x, z] of [[-17, 17], [18, 6], [6, 19.5], [-6, 20]]) add('tree', [x, 0, z]);
  // The garden: one gate, tall hedges to hide behind and low ones to creep along.
  wall(-6.2, 0, 32.6, 0.4); wall(17.4, 0, 9.2, 0.4); wall(-22.3, -11, 0.4, 22.4); wall(21.8, -11, 0.4, 22.4); wall(-0.25, -22, 44.5, 0.4);
  hedge(9, -5, 0.8, 6); hedge(2.5, -4.4, 9, 0.8); hedge(-9, -4.4, 8, 0.8, 1.2); hedge(-14.6, -10, 0.8, 8); hedge(-5, -17.4, 14, 0.8, 1.2); hedge(8, -17.4, 6, 0.8); hedge(14.6, -12, 0.8, 9);
  add('block', [-1, 0, -11], { size: [3, 0.8, 3], color: '#8a939c', name: 'Fountain' });
  for (const [x, z] of [[-18, -3], [18, -19], [-10, -20]]) add('tree', [x, 0, z]);
  add('streetlamp', [-5, 0, 13], { turn: 90 }); add('streetlamp', [9.6, 0, 2], { turn: -90 });
  const [bakery] = add('area', [-6.5, 0, 8], { size: [9, 3, 7.5], label: 'By the bread stall' });
  const goal = (at, label, hint) => add('goal', at, { size: [0.5, 0.5, 0.5], by: '@rule', label, hint })[0];
  const asked = goal([-6.6, 1, 7.9], 'Ask the baker what is wrong', 'She stands by the bread stall. Press F to talk.'), found = goal([-19, 1, -13], 'Find Pip in the garden', 'The gate is on the right. Stay out of the guard’s sight.'), home = goal([-10.6, 1.4, 11], 'Bring Pip home', 'He follows you, but the guard sends you back if he catches you.');
  const [baker] = add('villager', [-6.6, 0, 7.6]), [pip] = add('friend', [-19, 0, -13]), [guard] = add('guard', [4, 0, -8]), [guide] = add('guide', [4.4, 0, 9.4]), [walker] = add('villager', [6, 0, 17]);
  edit((scene) => {
    const person = (id, fields) => { scene = { ...scene, people: scene.people.map((p) => (p.id === id ? { ...p, ...fields } : p)) }; }, pipIs = { id: 'pip', name: 'Pip', start: 0, show: false }, is = (op, value) => [{ type: 'var', var: 'pip', op, value }];
    const line = (id, text, choices = [], tests) => ({ id, text, ...(tests && { if: tests }), choices });
    // Pip: 0 nobody asked, 1 the baker asked you, 2 he is with you, 3 home.
    person(baker, { name: 'Mira the baker', color: '#d98a3a', yaw: 90, states: [{ id: 's1', name: 'Worrying', do: 'watch', exits: [{ when: 'far', value: 6, to: 's2' }] }, { id: 's2', name: 'Waiting', do: 'home', exits: [{ when: 'near', value: 5, to: 's1' }] }], talk: [
      line('l1', 'You found him! Thank you. Bread for everyone!', [], is('atLeast', 3)), line('l2', 'Is he with you? Bring him right up to the stall.', [], is('is', 2)), line('l3', 'He must still be in the garden. The gate is past the well, on the right.', [], is('is', 1)),
      line('l4', 'Oh dear, oh dear. My apprentice Pip went to pick flowers and never came back.', [{ text: 'Where did he go?', to: 'l5' }, { text: 'I will find him.', to: 'l6', do: [{ type: 'set', var: 'pip', value: 1 }, { type: 'goal', zone: asked }] }]),
      line('l5', 'Into the walled garden. But the guard lets nobody in! He walks round and round the fountain.', [{ text: 'I will find him.', to: 'l6', do: [{ type: 'set', var: 'pip', value: 1 }, { type: 'goal', zone: asked }] }]), line('l6', 'Keep behind the hedges, and crouch by the low ones. Good luck!')] });
    person(pip, { name: 'Pip', color: '#4f9d78', height: 1.35, walk: 1.8, run: 5, yaw: 90, talk: [
      line('l1', 'I love it at home. Want a bun?', [], is('atLeast', 3)), line('l2', 'Right behind you!', [{ text: 'Come on, then.', to: '', do: [{ type: 'mind', mind: `${pip}/s2` }] }, { text: 'Wait here a moment.', to: '', do: [{ type: 'mind', mind: `${pip}/s1` }] }], is('is', 2)),
      line('l3', 'I only wanted some flowers, and now I am scared of the guard.', [{ text: 'Mira sent me. Follow me!', to: '', do: [{ type: 'set', var: 'pip', value: 2 }, { type: 'mind', mind: `${pip}/s2` }, { type: 'goal', zone: found }] }, { text: 'Stay hidden for now.', to: '' }])] });
    person(guard, { name: 'Guard', height: 1.8, stops: [[4, 0, -8], [4, 0, -14], [-6, 0, -14], [-6, 0, -8]], sight: 9, view: 110, walk: 1.3, run: 4.2 });
    person(guide, { name: 'Old Tom', color: '#7a6cae', height: 1.65, stops: [[11, 0, 7], [12.8, 0, 2.2]], talk: [line('l1', 'Looking for the garden gate? I know every stone here.', [{ text: 'Please show me.', to: '', do: [{ type: 'mind', mind: `${guide}/s2` }] }, { text: 'I can find it.', to: '' }])] });
    person(walker, { name: 'Passer-by', color: '#4b82b8' });
    const caught = scene.rules.map((r) => (r.name === 'Caught by the guard' ? { ...r, do: [{ type: 'say', text: 'Out you go! This garden is closed.' }, { type: 'send', zone: '@start' }] } : r));
    return { ...scene, vars: [...(scene.vars || []), pipIs], rules: [...caught, { id: 'rule-20', name: 'Pip is home', when: { type: 'enter', who: pip, zone: bakery }, if: is('is', 2), do: [{ type: 'set', var: 'pip', value: 3 }, { type: 'mind', mind: `${pip}/s1` }, { type: 'goal', zone: home }, { type: 'say', text: '“Pip! There you are!” says Mira.' }] }] };
  });
}, '#8b9a74', { time: 15, turn: 150, fog: 130, fill: 1.3 });

/* Hearts, a bag, a checkpoint and goals that come in order. */
const EMBER = level('Ember Keep', 48, { pos: [0, 0, 20], yaw: 180 }, (add, edit) => {
  const stone = '#94899a', wall = (x, z, w, d) => add('wall', [x, 0, z], { size: [w, 5, d], color: stone });
  wall(-10, 0, 0.4, 44.4); wall(10, 0, 0.4, 44.4); wall(0, 22, 20.4, 0.4); wall(0, -22, 20.4, 0.4);
  const later = (after, at, fields) => add('goal', at, { ...fields, ...(after && { after }) })[0];
  // The yard, with a tower to climb and a long way down.
  const sign = add('sign', [2.4, 0, 17], { turn: -20 }); add('snack', [-5, 0, 14]); add('torch', [-9, 0, 12]);
  add('block', [7.8, 0, 11.5], { size: [3.2, 3.2, 3.2], color: '#8d8490' }); add('block', [7.8, 0, 14.3], { size: [2.4, 1.6, 2.4], color: '#8d8490' }); add('stairs', [7.8, 1.6, 14.3]); add('stairs', [7.8, 0, 16.7]);
  add('goal', [7.8, 3.2, 11.5], { bonus: true, label: 'Look out from the tower', hint: 'Take the steps down again: a fall that long costs a heart.' });
  // The lava, and three stones across it.
  add('lava', [0, 0, 5.5], { size: [19.6, 0.06, 7] });
  for (const [x, z] of [[0, 7.7], [-1.8, 5.5], [0.4, 3.3]]) add('block', [x, 0, z], { size: [1.5, 0.5, 1.5], color: '#8d8490', name: 'Stone' });
  const across = later('', [0, 0, 0.8], { size: [19.4, 2, 1.8], label: 'Cross the lava', hint: 'Jump from stone to stone. Three hearts, so three mistakes.' });
  add('checkpoint', [0, 0, -1.6]);
  // The hall: four rubies among the spikes, and something that lives there.
  for (const [x, z] of [[-8, -4], [8, -5.4], [-6.6, -12.6], [6.4, -12]]) add('coin', [x, 0, z], { color: '#d8315b', name: 'Ruby' });
  for (const [x, z] of [[-5.4, -9.4], [0.4, -5.6], [4, -8.8]]) add('spikes', [x, 0, z]);
  const [cinder] = add('monster', [1, 0, -10.4]); add('heart', [8.6, 0, -1.6]); add('snack', [-8.6, 0, -1.4]);
  for (const x of [-9, 9]) add('torch', [x, 0, -8]);
  const chest = add('chest', [-8.8, 0, -8], { turn: 90 });
  const rubies = later(across, [0, 0, -8], { size: [1, 2, 1], label: 'Collect four rubies', hint: 'Walk around the spikes. Crouch and Cinder may not see you.' });
  const open = later(rubies, [-8.8, 0, -8], { size: [1.5, 2, 1.5], by: '@rule', label: 'Open the chest', hint: 'It is against the left wall.' });
  // The vault.
  for (const x of [-5.9, 5.9]) wall(x, -16, 7.8, 0.4); add('wall', [0, 3, -16], { size: [4, 2, 0.3], color: stone }); const door = add('lockdoor', [0, 0, -16]);
  add('pillar', [0, 0, -20], { size: [0.5, 0.85, 0.5] }); const [crown] = add('block', [0, 0.85, -20], { size: [0.46, 0.26, 0.46], color: '#ffcf3a', name: 'Crown', light: { kind: 'glow', color: '#ffd45e', power: 8, reach: 8 } });
  const last = later(open, [0, 0, -20], { size: [2.4, 2, 2.4], by: '@rule', label: 'Take the crown', hint: 'The key in your bag opens the door at the far end.' });
  edit((scene) => {
    const rule = (name, fields) => { scene = patchRule(scene, scene.rules.find((r) => r.name === name).id, fields); }, item = (name) => scene.items.find((t) => t.name === name).id, count = scene.vars.find((v) => v.name === 'Coins').id, key = item('Key');
    scene = patchVar(scene, count, { name: 'Rubies' }); rule('Collect coins', { name: 'Collect rubies' });
    scene = patch(scene, [rubies], { by: '@count', count: { var: count, value: 4 } });
    rule('Read the sign', { do: [{ type: 'say', text: 'Lava, spikes and Cinder each cost a heart. Eat an apple from your bag to get one back.' }] });
    rule('Open the chest', { if: [{ type: 'var', var: count, op: 'atLeast', value: 4 }], do: [{ type: 'slide', thing: chest[1], by: [-0.5, 0, 0], seconds: 0.6 }, { type: 'give', item: key, count: 1 }, { type: 'goal', zone: open }, { type: 'say', text: 'A key! It is in your bag.' }], else: [{ type: 'say', text: 'Four red sockets, and the lid will not move. You have {Rubies} rubies.' }] });
    scene = removeItem(removeRule(remove(scene, [door.at(-1)]), scene.rules.find((r) => r.name === 'Pick up a key').id), item('Gem'));
    scene = { ...setHealth(scene, { hearts: 3, fall: 3 }), items: [...scene.items, { id: 'crown', name: 'Crown', icon: '👑' }], people: scene.people.map((p) => (p.id === cinder ? { ...p, name: 'Cinder', color: '#a8432a' } : p)) };
    return { ...scene, rules: [...scene.rules, { id: 'rule-40', name: 'Take the crown', when: { type: 'touch', thing: crown }, do: [{ type: 'give', item: 'crown', count: 1 }, { type: 'hide', thing: crown }, { type: 'goal', zone: last }] }] };
  });
}, '#8c8288', { time: 17.4, turn: 160, fog: 100, fill: 1.9 });

/* A valley with a lake, a wood and a mountain. It is grown from noise when first opened (SimKit must be loaded), always the same. */
function growWilderness() {
  const noise = globalThis.SimKit.noise.fbm, land = makeShape('flat', { cells: 128, noise }), { row, cells, cell, half, heights } = land;
  const ease = (k) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
    const x = i * cell - half, z = j * cell - half, n = noise(x * 0.06 + 40, z * 0.06 + 12, 4) - 0.5;
    let h = 1.5 + n * 3;
    // The mountain: a broad south face to walk up, broken cliffs behind.
    const north = ease((-26 - z) / 10), far = Math.hypot(x - 14, z + 26);
    h += 15 * ease(1 - (far - 2.5) / mix(29, 14, north)) + north * ease(1 - far / 20) * (noise(x * 0.2, z * 0.2, 4) - 0.5) * 9 * ease((far - 4) / 4);
    // The lake, with an island in it.
    h = mix(h, -2.6, ease(1.5 - Math.hypot(x + 18, (z - 4) * 0.9) / 11)); h = mix(h, 1.1, ease(1.4 - Math.hypot(x + 18, z - 4) / 7));   // a beach you can wade out on
    // Level ground for the start and the hut, and hills around the edge that hide the end of the world.
    h = mix(h, 1.4, ease(2 - Math.hypot(x, z - 36) / 4)); h = mix(h, 1.6, ease(2.2 - Math.hypot(x - 26, z - 14) / 4));
    heights[j * row + i] = h + ease((Math.max(Math.abs(x), Math.abs(z)) / half - 0.84) / 0.16) * (6 + n * 8);
  }
  const trails = [[0, 36], [2, 18], [10, 15], [24, 14], null, [2, 18], [6, 2], [14, -26], null, [2, 18], [-6, 10]], spots = [];
  trails.forEach((to, i) => { const from = trails[i - 1]; if (from && to) { const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.6); for (let k = 0; k <= n; k++) { const t = k / n; spots.push([mix(from[0], to[0], t) + (noise(k * 0.13 + i * 7, i, 2) - 0.4) * 1.6 * Math.sin(t * Math.PI), mix(from[1], to[1], t)]); } } });
  let ground = land; for (const [x, z] of spots) ground = paintLand(ground, 'dirt', { x, z, radius: 1 });
  let scene = { ...setLand(emptyScene('Wilderness'), autoPaint(ground, 0, noise)), water: { level: 0 } };
  scene.spawn = { pos: [0, groundAt(scene, 0, 36), 36], yaw: 180 };
  const add = (piece, x, z, turn, fields) => { const made = addPiece(scene, piece, [x, groundAt(scene, x, z), z], turn); scene = fields ? patch(made.scene, made.ids, fields) : made.scene; };
  add('house', 26, 14, -90);
  add('goal', 26, 14, 0, { label: 'Find the hut in the woods', hint: 'Follow the path, then turn right.' });
  add('goal', 14, -26, 0, { label: 'Climb to the summit', hint: 'The path goes straight up the south side.' });
  add('goal', -18, 4, 0, { label: 'Swim to the island', hint: 'It is in the lake, left of the path.' });
  // Seeded, so everyone gets the same wood. Nothing grows on a path, at the start or in the hut.
  let seed = 7; const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647, shape = scene.terrain, l = readLand(shape);
  const open = (gap) => (x, z) => spots.every(([a, b]) => Math.hypot(a - x, b - z) > gap) && Math.hypot(x - 26, z - 14) > 5.5 && Math.hypot(x, z - 36) > 4 && Math.hypot(x - 14, z + 26) > 4 && Math.hypot(x + 18, z - 4) > 1.5;
  let plants = [];
  for (const [kind, x, z, radius, tries, gap] of [['pine', 27, 14, 17, 150, 1.9], ['pine', 20, -10, 26, 110, 1.9], ['oak', -4, 24, 24, 60, 2.3], ['oak', -30, -20, 18, 40, 2.3], ['bush', 0, 6, 44, 160, 1.5], ['boulder', 14, -26, 24, 70, 1.8], ['flower', 0, 26, 18, 420, 0.8], ['grass', -8, 14, 34, 1500, 0.9]]) plants = growPlants(plants, kind, { x, z, radius, tries, land: l, water: 0, limit: 46, random, ok: open(gap) });
  return validateScene(setSky({ ...scene, plants }, { time: 9, fog: 120, day: 600 }));   // a whole day in ten minutes
}
let wilderness = null;

const ROVER = level('Rover course', 54, { pos: [0,.31,-14], yaw: 0 }, add => {
  const [by] = add('rover', [0,0,-14]);
  const [gate] = add('goal', [0,0,-3], { label:'Drive through gold', size:[5,2,3], by,
    hint:'Press X or tap Drive, then go forward. Brake at the gold posts.' });
  const [turn] = add('goal', [-12,0,-3], { label:'Turn right to blue', size:[4,2,6], by, after:gate,
    hint:'Release forward and turn right in place. Drive between the blue posts.' });
  add('goal', [0,0,-3], { label:'Reverse to gold', size:[5,2,4], by, after:turn,
    hint:'Back up to the gold posts. Try braking earlier on a low-grip deck.' });
  for (const side of [-1,1]) {
    for (let z=-16; z<=-7; z+=3) add('block',[side*3,0,z],{size:[.25,.12,2],color:'#f5eee0'});
    for (let x=-5; x>=-17; x-=3) add('block',[x,0,-3+side*4],{size:[2,.12,.25],color:'#f5eee0'});
    add('pillar',[side*2.8,0,-5.6],{size:[.5,2,.5],color:'#ffba26'});
    add('pillar',[-12,0,-3+side*3.4],{size:[.5,2,.5],color:'#37c8ff'});
  }
  for (const x of [-20,8]) for (const z of [-14,5,12]) add('tree',[x,0,z]);
}, '#526172', {time:10, fog:100, fill:1});

/* Built-in levels. They never change: editing one makes a copy. */
let riverScene;
export const LEVELS = {
  'testing-grounds': { label: 'Testing Grounds', scene: TESTING_GROUNDS },
  river: { label: 'River Crossing', get scene() { return riverScene ||= riverLevel(level); } },
  rover: { label: 'Rover course', scene: ROVER },
  village: { label: 'Village', scene: VILLAGE },
  dungeon: { label: 'Dungeon', scene: DUNGEON },
  sky: { label: 'Sky islands', scene: SKY },
  physics: { label: 'Physics Lab', scene: PHYSICS },
  lantern: { label: 'Lantern Night', scene: LANTERN },
  gatehouse: { label: 'The Gatehouse', scene: GATEHOUSE },
  market: { label: 'Market Town', scene: MARKET },
  ember: { label: 'Ember Keep', scene: EMBER },
  wilderness: { label: 'Wilderness', get scene() { return wilderness ||= growWilderness(); } },
};

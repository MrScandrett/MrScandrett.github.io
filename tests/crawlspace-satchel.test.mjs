// Crawlspace, Expedition: plinths, the satchel, and what each thing does in a fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, isValidSave } from '../student-projects/Mr. Scandrett/crawlspace/engine.js';
import { GEAR, GOODS, ROOM, SLOTS, offerOn } from '../student-projects/Mr. Scandrett/crawlspace/satchel.js';
import { tellings } from '../student-projects/Mr. Scandrett/crawlspace/tactics.js';
import { fight, outfit, reachIn, step } from './helpers/crawlspace-explorer.mjs';
import RogueDungeon from '../assets/js/rogue-dungeon.js';

const TYPES = Object.fromEntries(RogueDungeon.CRAWLSPACE.monsters.types.map((t) => [t.ch, t]));
const expedition = (seed = 'satchel') => createGame({ mode: 'expedition-fated', seed });

// An empty 9 x 7 room with the player at its centre, loaded like any saved run so
// that what can be seen is worked out afresh.
function arena({ worn = {}, pack = [], monsters = [], hp = 40 } = {}) {
  const game = expedition();
  game.tiles.forEach((row, y) => row.forEach((_, x) => { row[x] = x >= 10 && x <= 18 && y >= 5 && y <= 11 ? '.' : ' '; }));
  game.tiles[11][10] = '>';
  game.items.length = game.monsters.length = game.fixtures.length = 0;
  Object.assign(game.player, { x: 14, y: 8, hp, maxHp: 40, atk: 4, entry: { x: 11, y: 6 }, pack: pack.map(([id, n = 1]) => ({ id, n })) });
  Object.assign(game.player.worn, worn);
  for (const [ch, x, y, extra] of monsters) game.monsters.push({ ...TYPES[ch], maxHp: TYPES[ch].hp, x, y, ...extra });
  assert.ok(game.restore(JSON.parse(JSON.stringify(game.snapshot()))), 'the test room is a sound save');
  return game;
}
const huge = { hp: 500, maxHp: 500 };
const struck = (game) => game.events.find((e) => e.type === 'hit')?.damage;
const averageBlow = (worn, extra, turns = 300) => {
  let total = 0;
  for (let i = 0; i < turns; i++) {
    const game = arena({ worn, monsters: [['T', 15, 8, { ...huge, ...extra }]], hp: 40 });
    for (let skip = 0; skip < i % 17; skip++) game.act('drop:knife'); // refused, costs nothing
    game.act('e');
    total += struck(game);
  }
  return total / turns;
};

test('every floor offers one weapon, one coat and one relic, on plinths you can walk to', () => {
  for (let s = 0; s < 40; s++) {
    const game = expedition(`plinths-${s}`);
    for (let depth = 1; depth <= 3; depth++) {
      const plinths = game.fixtures.filter((f) => f.kind === 'plinth');
      assert.deepEqual(plinths.map((f) => GEAR[f.gear].slot), SLOTS, `${s} floor ${depth}`);
      assert.deepEqual(plinths.map((f) => f.gear), offerOn(game.seed, depth));
      for (const f of plinths) assert.ok(!game.isWalkable(f.x, f.y), 'a plinth is solid');
      const stairs = game.tiles.flatMap((row, y) => [...row].map((ch, x) => (ch === '>' ? { x, y } : null))).find(Boolean);
      Object.assign(game.player, stairs);
      game.act('descend');
    }
  }
});

test('a deck shows everything once before it repeats', () => {
  for (const slot of SLOTS) {
    const all = Object.keys(GEAR).filter((id) => GEAR[id].slot === slot);
    const seen = all.map((_, i) => offerOn('any', i + 1)[SLOTS.indexOf(slot)]);
    assert.deepEqual([...seen].sort(), all.sort());
  }
});

test('one push reads a plinth for nothing, a second takes it, and the others crumble', () => {
  const game = arena();
  for (const [i, gear] of ['spear', 'plate', 'ruby'].entries()) game.fixtures.push({ kind: 'plinth', x: 13 + i, y: 7, gear, felt: false, asked: false });
  game.act('n');
  assert.match(game.message, /^Iron plate\. .* Push again to take it\.$/);
  assert.equal(game.turnCount, 0);
  game.act('ne'); // asking about another starts again
  assert.match(game.message, /^Blood ruby/);
  game.act('n');
  assert.match(game.message, /^Iron plate/);
  assert.equal(game.player.worn.armour, null);
  game.act('n');
  assert.equal(game.player.worn.armour, 'plate');
  assert.equal(game.turnCount, 1);
  assert.ok(game.fixtures.every((f) => f.gear === null));
  game.act('ne');
  assert.match(game.message, /empty plinth/i);
});

test('walking away from a plinth forgets the question', () => {
  const game = arena();
  game.fixtures.push({ kind: 'plinth', x: 14, y: 7, gear: 'axe', felt: false, asked: false });
  game.act('n');
  game.act('e');
  game.act('w');
  game.act('n');
  assert.equal(game.player.worn.weapon, null, 'it reads it again instead of taking it');
});

test('changing gear swaps it, takes a turn, and refusals cost nothing', () => {
  const game = arena({ worn: { weapon: 'axe' }, pack: [['spear']] });
  game.act('use:spear');
  assert.equal(game.player.worn.weapon, 'spear');
  assert.deepEqual(game.player.pack, [{ id: 'axe', n: 1 }]);
  assert.equal(game.turnCount, 1);
  game.act('use:spear');
  assert.equal(game.player.worn.weapon, null, 'using what you wear takes it off');
  for (const command of ['use:maul', 'drop:maul', 'use:knife']) game.act(command);
  assert.equal(game.turnCount, 2);
  assert.throws(() => game.act('use:crown'));
  assert.throws(() => game.act('use:constructor'));
});

test('a full satchel leaves things where they are, and dropping makes room', () => {
  const ids = Object.keys(GEAR).slice(0, ROOM);
  const game = arena({ pack: ids.map((id) => [id]) });
  game.items.push({ ch: '?', kind: 'thing', id: 'chalk', n: 1, x: 15, y: 8 });
  game.act('e');
  assert.ok(game.events.some((e) => /full/.test(e.text)));
  assert.equal(game.items.length, 1);
  assert.equal(game.canCarry(game.items[0]), false);
  game.act('w');
  game.act(`drop:${ids[0]}`);
  assert.equal(game.items.length, 2);
  game.act('e');
  assert.equal(game.items.length, 1);
  assert.ok(game.player.pack.some((e) => e.id === 'chalk'));
});

test('a second of the same gear turns to gold', () => {
  const game = arena({ worn: { weapon: 'axe' } });
  game.items.push({ ch: ')', kind: 'thing', id: 'axe', n: 1, x: 15, y: 8 });
  const { gold } = game.player;
  game.act('e');
  assert.ok(game.player.gold > gold);
  assert.equal(game.player.pack.length, 0);
});

test('each weapon does what its label says', () => {
  const plain = averageBlow({}, {});
  assert.ok(Math.abs(averageBlow({ weapon: 'maul' }, {}) - plain - 2) < 0.5, 'maul: 2 more');
  const dazed = averageBlow({}, { stagger: 1 });
  assert.ok(Math.abs(averageBlow({ weapon: 'dagger' }, { stagger: 1 }) / dazed - 2) < 0.3, 'dagger: four times, not two');

  const spear = arena({ worn: { weapon: 'spear' }, monsters: [['T', 16, 8, { ...huge, stagger: 1 }]] });
  spear.act('e');
  assert.ok(struck(spear) > 0);
  assert.equal(spear.player.x, 14, 'it strikes without stepping');

  const axe = arena({ worn: { weapon: 'axe' }, monsters: [['r', 15, 8, huge], ['r', 13, 8, huge], ['r', 14, 7, huge], ['r', 17, 8, huge]] });
  axe.act('e');
  assert.equal(axe.events.filter((e) => e.type === 'hit').length, 3, 'everything beside you, and nothing further off');

  assert.match(tellings(axe.events)[1], /The axe catches 2 more\./, 'and it can be said briefly');

  const maul = arena({ worn: { weapon: 'maul' } });
  maul.act('guard');
  assert.match(maul.message, /both hands/);
  assert.equal(maul.turnCount, 0);
});

test('each coat does what its label says', () => {
  const venom = (worn) => {
    let sick = 0;
    for (let i = 0; i < 12; i++) {
      const game = arena({ worn, monsters: [['s', 15, 8, huge]], hp: 40 });
      for (let t = 0; t < 8 && !game.player.poison; t++) game.act('guard');
      for (let t = 0; t < 8 && !game.player.poison; t++) game.act('e');
      if (game.player.poison) sick++;
    }
    return sick;
  };
  assert.ok(venom({}) > 0);
  assert.equal(venom({ armour: 'snakeskin' }), 0);

  const lost = (worn, guard) => {
    const game = arena({ worn, monsters: [['T', 15, 8, huge]], hp: 40 });
    for (let t = 0; t < 30 && game.player.hp === 40; t++) game.act(guard ? 'guard' : 'e');
    return 40 - game.player.hp;
  };
  assert.equal(lost({ armour: 'tower' }, true), 0, 'a raised tower shield stops everything');
  assert.ok(lost({}, false) - lost({ armour: 'plate' }, false) <= 4 && lost({ armour: 'plate' }, false) > 0);

  const comes = (worn, x) => {
    const game = arena({ worn, monsters: [['r', x, 5]] });
    game.act('w');
    game.act('e');
    return game.monsters[0].x !== x || game.monsters[0].y !== 5;
  };
  assert.ok(comes({}, 18));
  assert.ok(!comes({ armour: 'cloak' }, 18), 'the cloak hides you past four steps');
});

test('each relic does what its label says', () => {
  const ruby = arena({ worn: { relic: 'ruby' }, monsters: [['r', 15, 8, { hp: 1 }]], hp: 20 });
  ruby.act('e');
  assert.equal(ruby.player.hp, 21);

  assert.ok(Math.abs(averageBlow({ relic: 'tooth' }, {}) - averageBlow({}, {}) - 2) < 0.5, 'tooth: 2 more on a fresh monster');

  const glass = arena({ worn: { relic: 'hourglass' }, monsters: [['T', 15, 8, huge]], hp: 1 });
  for (let i = 0; i < 40 && !glass.events.some((e) => e.type === 'mercy'); i++) glass.act('e');
  assert.ok(!glass.gameOver && glass.player.hp > 1);
  for (let i = 0; i < 200 && !glass.gameOver; i++) glass.act('e');
  assert.ok(glass.gameOver, 'once a floor, and only once');

  const ember = arena({ worn: { relic: 'ember', armour: 'tower' }, monsters: [['T', 15, 8, huge]] });
  for (let i = 0; i < 12; i++) ember.act('guard');
  assert.ok(ember.monsters[0].hp < huge.hp, 'it burns whoever strikes a raised guard');

  assert.ok(arena({ worn: { relic: 'dowser' } }).dowsing);
  assert.ok(!arena().dowsing);
});

test('knives, powder and chalk', () => {
  const game = arena({ pack: [['knife', 2], ['powder', 2], ['chalk']] });
  for (const id of ['knife', 'powder']) game.act(`use:${id}`);
  assert.equal(game.turnCount, 0, 'with nobody there, neither is wasted');
  game.monsters.push({ ...TYPES.T, ...huge, x: 18, y: 8 }, { ...TYPES.T, ...huge, x: 16, y: 8 });
  game.player.hp = game.player.maxHp = 200;
  game.act('use:knife');
  assert.ok(game.monsters[1].hp < 500 && game.monsters[0].hp === 500, 'the nearest one');
  game.act('use:powder');
  assert.ok(game.monsters.every((m) => m.stagger === 1), 'still reeling when it is your turn');
  game.act('use:chalk');
  assert.deepEqual([game.player.x, game.player.y], [11, 6]);
  assert.deepEqual(game.player.pack, [{ id: 'knife', n: 1 }, { id: 'powder', n: 1 }]);
});

test('runs with gear survive being saved, and tampered ones are refused', () => {
  const game = expedition();
  game.player.worn.weapon = 'spear';
  game.player.pack = [{ id: 'knife', n: 3 }, { id: 'axe', n: 1 }];
  const save = game.snapshot();
  assert.ok(isValidSave(save));
  const again = createGame();
  assert.ok(again.restore(JSON.parse(JSON.stringify(save))));
  assert.deepEqual(again.snapshot(), save);

  const spoil = (change) => {
    const bad = JSON.parse(JSON.stringify(save));
    change(bad);
    return isValidSave(bad);
  };
  assert.ok(!spoil((s) => { s.player.worn.weapon = 'plate'; }), 'a coat in your hand');
  assert.ok(!spoil((s) => { s.player.worn.relic = '__proto__'; }));
  assert.ok(!spoil((s) => { s.player.pack[0].id = 'crown'; }));
  assert.ok(!spoil((s) => { s.player.pack[0].n = -1; }));
  assert.ok(!spoil((s) => { s.player.pack[1].n = 2; }), 'two of the same axe');
  assert.ok(!spoil((s) => { s.player.pack.push({ id: 'spear', n: 1 }); }), 'worn and carried at once');
  assert.ok(!spoil((s) => { s.player.pack = 'knife'; }));
  assert.ok(!spoil((s) => { s.player.entry = { x: 0, y: 0 }; }));
});

test('an Expedition saved before there was a satchel still opens', () => {
  const save = expedition().snapshot();
  for (const key of ['worn', 'pack', 'entry', 'mercy']) delete save.player[key];
  save.items = save.items.filter((i) => i.kind !== 'thing');
  save.fixtures = save.fixtures.filter((f) => f.kind !== 'plinth');
  const game = createGame();
  assert.ok(game.restore(save));
  game.act('use:knife');
  assert.match(game.message, /no throwing knife/);
});

test('Classic never hears about any of it', () => {
  const game = createGame({ mode: 'fated', seed: 'lantern' });
  assert.ok(!('worn' in game.player) && !('pack' in game.player) && !('entry' in game.player));
  game.act('use:spear');
  assert.equal(game.turnCount, 0);
  assert.ok(!game.dowsing);
});

test('every description fits a phone', () => {
  for (const [id, { name, deal }] of Object.entries({ ...GEAR, ...GOODS })) {
    assert.ok(`${name}. ${deal} Push again to take it.`.length <= 110, id);
  }
});

test('whole expeditions can be played with gear, saving soundly at every step', () => {
  const used = new Set();
  for (let s = 0; s < 6; s++) {
    const game = expedition(`outfit-${s}`);
    const wanted = Object.keys(GEAR).sort((a, b) => ((a.length * 7 + s * 3) % 5) - ((b.length * 7 + s * 3) % 5));
    for (let i = 0; i < 2500 && !game.gameOver && game.depth < 6; i++) {
      const command = reachIn(game) ?? fight(game) ?? outfit(game, wanted) ?? step(game, { secrets: true });
      if (!command) break;
      game.act(command);
      if (command.includes(':')) used.add(command.split(':')[1]);
      if (i % 10 === 0) assert.ok(isValidSave(game.snapshot()), `${s} at ${i} after ${command}`);
    }
    assert.ok(game.gameOver || game.depth >= 6, `run ${s} got stuck on floor ${game.depth}: ${game.message}`);
  }
  assert.ok(used.size >= 3, [...used].join());
});

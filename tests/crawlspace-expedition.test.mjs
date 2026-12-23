// Crawlspace's Expedition floors: always different, always finishable, never a way round a lock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, MOVES, createGame, modeWith } from '../student-projects/Mr. Scandrett/crawlspace/engine.js';
import { generateExpedition } from '../student-projects/Mr. Scandrett/crawlspace/expedition.js';
import { door, reach, stairsOf, step } from './helpers/crawlspace-explorer.mjs';

const NAMES = Object.keys(MOVES);

// Expedition runs opened at a depth, with nobody home unless asked.
function floor(seed, depth = 1, { monsters = false } = {}) {
  const game = createGame({ mode: 'expedition-fated', seed });
  while (game.depth < depth) {
    Object.assign(game.player, stairsOf(game));
    game.act('descend');
  }
  if (!monsters) game.monsters.length = 0;
  return game;
}
function finish(game, options, limit = 1500) {
  const depth = game.depth;
  for (let i = 0; i < limit; i++) {
    const command = step(game, options);
    if (!command) return `stuck after ${i} commands`;
    if (command === 'descend') return 'done';
    game.act(command);
    if (game.depth !== depth) return 'fell through the floor';
  }
  return 'still wandering';
}

test('every floor can be finished, and only by opening every gate', () => {
  const locks = new Set();
  for (let s = 0; s < 40; s++) {
    for (const depth of [1, 3, 6]) {
      const where = `floor-${s} depth ${depth}`;
      const game = floor('floor-' + s, depth);
      const gates = game.fixtures.filter((f) => f.kind === 'door' && f.lock !== 'bar');
      assert.equal(gates.length, depth === 1 ? 1 : depth < 4 ? 2 : 3, where);
      gates.forEach((g) => locks.add(g.lock));
      assert.equal(finish(game), 'done', where);
      assert.ok(gates.every((g) => g.open), `${where}: a gate was never needed`);
    }
  }
  assert.deepEqual([...locks].sort(), ['braziers', 'key', 'plate']);
});

test('with everything shut you can walk the first region and nothing else', () => {
  for (let s = 0; s < 60; s++) {
    for (const depth of [1, 5]) {
      const game = floor('shut-' + s, depth);
      const cells = reach(game);
      for (const room of game.rooms) {
        const reached = cells.has(room.x, room.y) || cells.has(room.x + 1, room.y);
        assert.equal(reached, room.region === 0 && !room.secret, `shut-${s} depth ${depth}: ${JSON.stringify(room)}`);
      }
    }
  }
});

test('no amount of fumbling can spoil a floor', () => {
  // A small dice of its own, so a failure can be run again.
  let n = 1;
  const roll = (k) => (n = (n * 48271) % 2147483647) % k;
  let shoved = 0, reset = 0;
  for (let s = 0; s < 60; s++) {
    const game = floor('fumble-' + s, 1 + (s % 6));
    for (let i = 0; i < 400; i++) {
      // Wander, but lean on any block, brazier or door within reach.
      const near = NAMES.filter((d) => game.fixtureAt(game.player.x + MOVES[d][0], game.player.y + MOVES[d][1]));
      const block = game.fixtures.find((f) => f.kind === 'block' && !f.set);
      const cells = block && roll(3) ? reach(game) : null;
      const toward = cells && NAMES.map((d) => cells.get(block.x + MOVES[d][0], block.y + MOVES[d][1])).filter((c) => c?.first)[roll(8)];
      game.act(near.length && roll(2) ? near[roll(near.length)] : toward ? toward.first : NAMES[roll(8)]);
      shoved += game.events.filter((e) => e.type === 'push').length;
      reset += game.events.filter((e) => e.type === 'reset').length;
    }
    assert.equal(finish(game), 'done', 'fumble-' + s);
  }
  assert.ok(shoved > 100 && reset > 10, `too gentle a test: ${shoved} pushes, ${reset} blocks sent home`);
});

test('secrets are hidden, hinted at, worth finding, and never needed', () => {
  for (let s = 0; s < 60; s++) {
    const game = floor('secret-' + s, 2);
    const vaults = game.rooms.filter((r) => r.secret);
    const cracks = game.fixtures.filter((f) => f.kind === 'crack');
    assert.ok(vaults.length >= 1 && cracks.length === vaults.length);
    for (const c of cracks) assert.equal(game.tiles[c.y][c.x], ' ', 'a crack should look like wall on the map');
    const hints = new Set();
    let opened = 0;
    for (let i = 0; i < 1500; i++) {
      const command = step(game, { secrets: true });
      if (command === 'descend') break;
      assert.ok(command, `secret-${s}: stuck`);
      const stone = game.tiles;
      game.act(command);
      for (const e of game.events) {
        if (e.type === 'draught') hints.add(e.text);
        if (e.type === 'reveal') { opened++; assert.notEqual(game.tiles, stone, 'the renderer has to see a new grid'); }
      }
    }
    assert.equal(opened, cracks.length, `secret-${s}`);
    assert.ok(hints.size >= 1, `secret-${s}: no hint`);
    for (const v of vaults) assert.ok(!game.items.some((i) => i.x >= v.x && i.x < v.x + v.w && i.y >= v.y && i.y < v.y + v.h), 'treasure left behind');
  }
});

test('a barred door opens from the far side only', () => {
  let tried = 0;
  for (let s = 0; s < 40; s++) {
    const game = floor('bar-' + s, 3);
    const bar = door(game, 'bar');
    if (!bar) continue;
    tried++;
    const [dx, dy] = MOVES[bar.facing];
    const back = { n: 's', s: 'n', e: 'w', w: 'e' }[bar.facing];
    Object.assign(game.player, { x: bar.x - dx, y: bar.y - dy });
    const turn = game.turnCount;
    game.act(bar.facing);
    assert.deepEqual([bar.open, game.turnCount, game.events[0].type], [false, turn, 'refused']);
    Object.assign(game.player, { x: bar.x + dx, y: bar.y + dy });
    game.act(back);
    assert.deepEqual([bar.open, game.turnCount], [true, turn + 1]);
    game.act(back);
    assert.deepEqual([game.player.x, game.player.y], [bar.x, bar.y]);
  }
  assert.ok(tried > 20);
});

test('braziers out of order all go out, and the gate says the order', () => {
  let tried = 0;
  for (let s = 0; s < 60 && tried < 12; s++) {
    const game = floor('ember-' + s, 1);
    const gate = door(game, 'braziers');
    if (!gate) continue;
    tried++;
    const lit = () => game.fixtures.filter((f) => f.kind === 'brazier' && f.lit).length;
    const light = (notches) => {
      const b = game.fixtures.find((f) => f.notches === notches);
      const from = NAMES.find((d) => game.isWalkable(b.x - MOVES[d][0], b.y - MOVES[d][1]));
      Object.assign(game.player, { x: b.x - MOVES[from][0], y: b.y - MOVES[from][1] });
      game.act(from);
    };
    light(gate.order[0]);
    assert.equal(lit(), 1);
    light(gate.order[2]);
    assert.equal(lit(), 0);
    assert.match(game.message, /order/);
    gate.order.forEach(light);
    assert.equal(gate.open, true);
    const words = gate.order.map((n) => ['one', 'two', 'three'][n - 1]);
    gate.open = false;
    Object.assign(game.player, { x: gate.x - MOVES[gate.facing][0], y: gate.y - MOVES[gate.facing][1] });
    game.act(gate.facing);
    assert.ok(game.message.includes(`${words[0]}, then ${words[1]}, then ${words[2]}`), game.message);
    assert.ok(game.notes().some((n) => n.includes(gate.order.join(', then '))));
  }
  assert.equal(tried, 12);
});

test('monsters cannot open doors', () => {
  for (let s = 0; s < 40; s++) {
    const game = floor('siege-' + s, 3, { monsters: true });
    const pens = new Map(game.monsters.map((m) => [m, reach(game, m)]));
    for (let i = 0; i < 120 && !game.gameOver; i++) {
      game.player.hp = game.player.maxHp;
      const command = step(game);
      game.act(!command || command === 'descend' ? 'drink' : command);
      if (game.fixtures.some((f) => f.kind === 'door' && f.open)) break;
      for (const m of game.monsters) assert.ok(pens.get(m).has(m.x, m.y), `siege-${s}`);
    }
  }
});

test('the same seed builds the same expedition, and not the classic floor', () => {
  assert.deepEqual(generateExpedition('lantern', 2), generateExpedition('lantern', 2));
  const maps = new Set(Array.from({ length: 50 }, (_, i) => generateExpedition('same-' + i, 1).tiles.map((r) => r.join('')).join()));
  assert.equal(maps.size, 50);
  assert.notDeepEqual(createGame({ seed: 'lantern', mode: 'expedition' }).tiles, createGame({ seed: 'lantern' }).tiles);
  for (const [id, m] of Object.entries(MODES)) assert.equal(modeWith(m.dungeon, m.dice), id);
  for (const mode of ['classic', 'fated']) {
    const game = createGame({ mode, seed: 'plain' });
    assert.deepEqual([game.fixtures, game.regions, game.notes()], [[], [], []]);
  }
});

test('an expedition saved at any point carries on to the same end', () => {
  const play = (game, n) => { for (let i = 0; i < n && !game.gameOver; i++) game.act(step(game, { secrets: true }) ?? 'n'); };
  for (const seed of ['camp', 'ember', 'stone', 'iron']) {
    for (const stop of [0, 15, 60, 150]) {
      const game = createGame({ mode: 'expedition-fated', seed });
      play(game, stop);
      const again = createGame();
      assert.equal(again.restore(JSON.parse(JSON.stringify(game.snapshot()))), true, `${seed} ${stop}`);
      assert.deepEqual(again.notes(), game.notes());
      play(game, 200);
      play(again, 200);
      assert.deepEqual(again.snapshot(), game.snapshot(), `${seed} ${stop}`);
    }
  }
});

test('a save with a broken puzzle is refused', () => {
  const kinds = {};
  for (let s = 0; s < 60; s++) {
    const g = floor('broken-' + s, 5);
    kinds.good ??= g.snapshot();
  }
  const good = kinds.good, copy = (edit) => { const c = structuredClone(good); edit(c); return c; };
  const game = createGame();
  assert.equal(game.restore(good), true);
  const before = game.snapshot();
  const drop = (test) => copy((c) => { c.fixtures = c.fixtures.filter((f) => !test(f)); });
  const change = (test, to) => copy((c) => Object.assign(c.fixtures.find(test), to));
  for (const [what, save] of Object.entries({
    'braziers with no gate': drop((f) => f.lock === 'braziers'),
    'a key with no door': copy((c) => { c.fixtures = c.fixtures.filter((f) => f.lock !== 'key'); c.items.push({ ch: 'k', kind: 'key', x: 3, y: 3 }); }),
    'a missing plate': drop((f) => f.kind === 'plate'),
    'an impossible order': change((f) => f.lock === 'braziers', { order: [1, 1, 2] }),
    'an unknown lock': change((f) => f.lock === 'key', { lock: 'toString' }),
    'a door off the map': change((f) => f.kind === 'door', { x: 900 }),
    'an unknown fixture': change((f) => f.kind === 'plate', { kind: 'trapdoor' }),
    'fixtures that are not a list': { ...good, fixtures: 'none' },
    'a nameless region': { ...good, regions: [{ found: true }] },
  })) {
    assert.equal(game.restore(save), false, what);
    assert.deepEqual(game.snapshot(), before, what);
  }
});

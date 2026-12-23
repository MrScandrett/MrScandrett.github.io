// Crawlspace (student-projects/Mr. Scandrett/crawlspace): turns, dice and saving, with no page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { MOVES, createGame } from '../student-projects/Mr. Scandrett/crawlspace/engine.js';
import { createRepeater, headingOf, inSight, shouldHalt, stepToward } from '../student-projects/Mr. Scandrett/crawlspace/input.js';
import { createSaveSlot } from '../student-projects/Mr. Scandrett/crawlspace/save.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const D = require(path.join(ROOT, 'assets/js/rogue-dungeon.js'));
globalThis.RogueDungeon = D;
const RogueEngine = require(path.join(ROOT, 'assets/js/rogue-lab.js'));

// A plain player: drink when hurt, take the shortest way down, hit what is in
// the way. Every ninth turn it wanders, so it also bumps walls and finds items.
function botMove({ tiles, player, turn }) {
  if (tiles[player.y][player.x] === '>') return 'descend';
  if (player.hp < 8 && player.potions > 0) return 'drink';
  const names = Object.keys(MOVES);
  if (turn % 9 === 0) return names[(turn / 9) % 8];
  const y = tiles.findIndex((row) => row.includes('>'));
  const dist = D.distanceMap(tiles, { x: tiles[y].indexOf('>'), y });
  const at = ([dx, dy]) => dist[player.y + dy]?.[player.x + dx] ?? -1;
  return names.filter((n) => at(MOVES[n]) >= 0).sort((a, b) => at(MOVES[a]) - at(MOVES[b]))[0];
}
const next = (game, i) => botMove({ tiles: game.tiles, player: game.player, turn: i });
function play(game, commands, from = 0) {
  for (let i = from; i < from + commands && !game.gameOver; i++) game.act(next(game, i));
  return game;
}

test('fated mode plays exactly the game the lesson\'s Lab plays', () => {
  let deepest = 0, deaths = 0;
  for (let s = 0; s < 60; s++) {
    const seed = 'fate-' + s;
    const game = createGame({ mode: 'fated', seed });
    const lab = RogueEngine(null, D.CRAWLSPACE, { seed });
    for (let i = 0; i < 600 && !game.gameOver; i++) {
      const command = next(game, i);
      game.act(command);
      lab.act(command);
      const L = lab.state();
      const where = `${seed}, command ${i} (${command})`;
      assert.deepEqual([game.depth, game.turnCount, game.gameOver], [L.depth, L.turn, L.over], where);
      // The Lab stops the clock at the killing blow; Crawlspace, like the
      // original, lets the rest of the monsters finish their turn.
      if (game.gameOver) break;
      assert.deepEqual(game.player, L.player, where);
      assert.deepEqual(game.monsters, L.monsters, where);
      assert.deepEqual(game.items, L.items, where);
      assert.deepEqual(game.visible, L.visible, where);
    }
    deepest = Math.max(deepest, game.depth);
    if (game.gameOver) deaths++;
  }
  assert.ok(deepest >= 4 && deaths > 10, `too gentle a test: depth ${deepest}, ${deaths} deaths`);
});

test('classic mode keeps the stone and rolls fresh dice', () => {
  const runs = Array.from({ length: 12 }, () => createGame({ seed: 'lantern' }));
  for (const run of runs) {
    assert.equal(run.mode, 'classic');
    assert.deepEqual(run.tiles, D.generate(D.CRAWLSPACE, 'lantern', 1).tiles);
  }
  const endings = new Set(runs.map((run) => JSON.stringify(play(run, 400).player)));
  assert.ok(endings.size > 1, 'twelve classic runs all ended the same way');
});

test('a run saved at any point carries on to the same end', () => {
  for (const mode of ['classic', 'fated']) {
    for (const stop of [0, 1, 7, 40, 120]) {
      const game = play(createGame({ mode, seed: 'halfway' }), stop);
      const reopened = createGame();
      assert.equal(reopened.restore(JSON.parse(JSON.stringify(game.snapshot()))), true);
      assert.deepEqual(reopened.visible, game.visible);
      play(game, 400, stop);
      play(reopened, 400, stop);
      assert.deepEqual(reopened.snapshot(), game.snapshot(), `${mode}, saved after ${stop}`);
    }
  }
});

test('a snapshot is a copy: playing on does not change it', () => {
  const game = createGame({ seed: 'copy' });
  const saved = game.snapshot(), before = JSON.stringify(saved);
  play(game, 60);
  assert.equal(JSON.stringify(saved), before);
});

test('a damaged save is refused and the game in progress is left alone', () => {
  const game = play(createGame({ seed: 'damage' }), 10);
  const good = game.snapshot();
  const damaged = {
    nothing: null, 'a string': 'save', 'another version': { ...good, version: 99 },
    'an unknown mode': { ...good, mode: 'toString' },
    'a short map': { ...good, tiles: good.tiles.slice(1) },
    'strange tiles': { ...good, tiles: good.tiles.map((r) => r.replaceAll('.', '?')) },
    'a player off the map': { ...good, player: { ...good.player, x: 500 } },
    'a player in rock': { ...good, player: { ...good.player, x: 0, y: 0 } },
    'no health': { ...good, player: { ...good.player, hp: null } },
    'endless dice': { ...good, dice: { seed: 1, rolls: 1e300 } },
    'an unknown monster': { ...good, monsters: [{ ch: 'Z', name: 'zebra', hp: 1, atk: 1, xp: 1, x: 1, y: 1 }] },
    'an unknown item': { ...good, items: [{ ch: '?', kind: 'scroll', x: 1, y: 1 }] },
  };
  for (const [what, save] of Object.entries(damaged)) {
    assert.equal(game.restore(save), false, what);
    assert.deepEqual(game.snapshot(), good, what);
  }
});

test('the save slot keeps a run, forgets a finished one, and survives blocked storage', () => {
  const data = new Map();
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
  const slot = createSaveSlot(() => storage);
  const game = play(createGame({ seed: 'fate-1', mode: 'fated' }), 5);
  assert.equal(slot.load(), null);
  assert.equal(slot.keep(game), true);
  assert.deepEqual(slot.load(), game.snapshot());
  for (let i = 5; !game.gameOver && i < 5000; i++) game.act(next(game, i));
  assert.equal(game.gameOver, true, 'the bot never died');
  slot.keep(game);
  assert.equal(slot.load(), null);
  data.set('crawlspace.run', '{not json');
  assert.equal(slot.load(), null);

  const blocked = createSaveSlot(() => { throw new Error('SecurityError'); });
  assert.equal(blocked.load(), null);
  assert.equal(blocked.keep(createGame()), false);
});

test('events account for every wound, coin and flask', () => {
  const seen = new Set();
  for (let s = 0; s < 40; s++) {
    const game = createGame({ mode: 'fated', seed: 'events-' + s });
    for (let i = 0; i < 500 && !game.gameOver; i++) {
      const before = structuredClone({ ...game.player, depth: game.depth, turn: game.turnCount });
      const command = next(game, i);
      game.act(command);
      const sum = (type, key) => game.events.filter((e) => e.type === type).reduce((n, e) => n + (e[key] ?? 0), 0);
      const where = `events-${s}, command ${i} (${command})`;
      game.events.forEach((e) => { seen.add(e.type); assert.ok(e.text, `${where}: ${e.type} says nothing`); });
      assert.equal(game.player.gold - before.gold, sum('gold', 'amount') + sum('hit', 'gold'), where);
      assert.equal(game.depth - before.depth, game.events.filter((e) => e.type === 'descend').length, where);
      const drank = command === 'drink' && game.turnCount > before.turn ? 1 : 0;
      assert.equal(game.player.potions - before.potions, game.events.filter((e) => e.type === 'elixir').length - drank, where);
      if (command !== 'descend') {
        assert.equal(game.player.hp, Math.max(0, before.hp + sum('heal', 'amount') - sum('strike', 'damage')), where);
        assert.equal(game.turnCount === before.turn, game.events.some((e) => e.type === 'refused'), where);
      }
      assert.equal(game.events.some((e) => e.type === 'fall'), game.gameOver, where);
    }
  }
  assert.deepEqual([...seen].sort(), ['descend', 'elixir', 'fall', 'gold', 'heal', 'hit', 'refused', 'stairs', 'strike']);
});

test('eight pushes point eight ways, and a push into rock slides along the wall', () => {
  for (const [name, [dx, dy]] of Object.entries(MOVES)) assert.equal(headingOf(dx * 3, dy * 3), name);
  assert.equal(headingOf(10, 1), 'e');
  const at = (open) => ({ player: { x: 0, y: 0 }, isWalkable: (x, y) => open.includes(x + ',' + y) });
  assert.equal(stepToward(at(['1,-1', '1,0']), 5, -5), 'ne');
  assert.equal(stepToward(at(['1,0', '0,-1']), 5, -4), 'e');
  assert.equal(stepToward(at(['1,0', '0,-1']), 4, -5), 'n');
  assert.equal(stepToward(at(['0,-1']), 5, -4), 'n');
  assert.equal(stepToward(at([]), 5, 0), 'e', 'a blocked push still bumps the wall it points at');
});

test('holding a direction steps once, pauses, then walks, and stops when told', () => {
  const steps = (repeater, from, to, held = true) => {
    const out = [];
    for (let t = from; t < to; t += 10) if (repeater.update(held, t)) out.push(t);
    return out;
  };
  const r = createRepeater({ settle: 50, delay: 280, every: 140 });
  assert.deepEqual(steps(r, 0, 700), [50, 330, 470, 610]);
  r.halt();
  assert.deepEqual(steps(r, 700, 1500), []);
  steps(r, 1500, 1520, false);
  assert.deepEqual(steps(r, 2000, 2100), [2050]);
});

test('a held walk never carries on into danger', () => {
  let halts = 0;
  for (let s = 0; s < 30; s++) {
    const game = createGame({ mode: 'fated', seed: 'walk-' + s });
    for (let i = 0; i < 200 && !game.gameOver; i++) {
      const known = inSight(game);
      game.act(next(game, i));
      const beside = game.monsters.some((m) => game.visible[m.y][m.x] && Math.max(Math.abs(m.x - game.player.x), Math.abs(m.y - game.player.y)) === 1);
      const fresh = [...inSight(game)].some((m) => !known.has(m));
      if (beside || fresh || game.events.length) { halts++; assert.equal(shouldHalt(game, known), true); }
      else assert.equal(shouldHalt(game, known), false);
    }
  }
  assert.ok(halts > 50);
});

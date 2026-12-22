// A careful player for Crawlspace's Expedition floors. It knows the rules but gets
// no favours: everything it does goes through game.act(), so if it can finish a
// floor, a person can. `step(game)` returns the next command, or null when stuck.
import { GEAR, ROOM } from '../../student-projects/Mr. Scandrett/crawlspace/satchel.js';
import { MAP_COLS, MAP_ROWS, MOVES } from '../../student-projects/Mr. Scandrett/crawlspace/engine.js';

const DIRS = Object.entries(MOVES);
const SIDES = { n: MOVES.n, e: MOVES.e, s: MOVES.s, w: MOVES.w };

// Every cell you could walk to from here, with the first command on the way to it.
export function reach(game, from = game.player, walkable = game.isWalkable) {
  const cells = new Array(MAP_COLS * MAP_ROWS);
  const queue = [{ steps: 0, first: null, x: from.x, y: from.y }];
  cells[from.y * MAP_COLS + from.x] = queue[0];
  for (const at of queue) {
    for (const [name, [dx, dy]] of DIRS) {
      const x = at.x + dx, y = at.y + dy, i = y * MAP_COLS + x;
      if (cells[i] !== undefined) continue;
      if (!walkable(x, y)) { cells[i] = null; continue; } // asked once, not eight times
      queue.push(cells[i] = { steps: at.steps + 1, first: at.first ?? name, x, y });
    }
  }
  return { get: (x, y) => cells[y * MAP_COLS + x] ?? undefined, has: (x, y) => Boolean(cells[y * MAP_COLS + x]) };
}

export const stairsOf = (game) => {
  const y = game.tiles.findIndex((row) => row.includes('>'));
  return { x: game.tiles[y].indexOf('>'), y };
};
export const door = (game, lock) => game.fixtures.find((f) => f.kind === 'door' && f.lock === lock);

// Walk next to `f`, then into it. `from` limits which side to do it from.
function bump(game, cells, f, from = DIRS.map(([, d]) => d)) {
  let best = null;
  for (const [dx, dy] of from) {
    const at = cells.get(f.x - dx, f.y - dy);
    if (at && (!best || at.steps < best.at.steps)) best = { at, dx, dy };
  }
  if (!best) return null;
  return best.at.first ?? DIRS.find(([, [x, y]]) => x === best.dx && y === best.dy)[0];
}

// The first push of a way to get the block onto the plate, searched over
// (block, where you can stand), as a person would plan it.
function pushPlan(game, block, plate) {
  const room = game.roomAt(block.x, block.y);
  const floor = (x, y) => game.roomAt(x, y) === room && game.tiles[y][x] === '.' && !game.itemAt(x, y);
  // Plan from the player's own side of the room, or from any clear cell of it.
  const inside = game.roomAt(game.player.x, game.player.y) === room;
  const [px, py] = inside ? [game.player.x, game.player.y] : [block.x === room.x ? room.x + 1 : room.x, room.y];
  const start = { bx: block.x, by: block.y, px, py, push: null };
  const seen = new Set();
  const queue = [start];
  for (const s of queue) {
    if (s.bx === plate.x && s.by === plate.y) return s.push;
    const around = reach(game, { x: s.px, y: s.py }, (x, y) =>
      !(x === s.bx && y === s.by) && game.roomAt(x, y) === room && ((x === block.x && y === block.y) || game.isWalkable(x, y)));
    for (const [dx, dy] of Object.values(SIDES)) {
      if (!around.has(s.bx - dx, s.by - dy) || !floor(s.bx + dx, s.by + dy)) continue;
      const id = [s.bx + dx, s.by + dy, dx, dy].join();
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push({ bx: s.bx + dx, by: s.by + dy, px: s.bx, py: s.by, push: s.push ?? [dx, dy] });
    }
  }
  return null;
}

export function step(game, { secrets = false } = {}) {
  const cells = reach(game);
  const to = (t) => cells.get(t.x, t.y)?.first;
  if (secrets) {
    for (const crack of game.fixtures.filter((f) => f.kind === 'crack')) {
      const move = bump(game, cells, crack, [SIDES[crack.facing]]);
      if (move) return move;
    }
    const loot = game.items.filter((i) => game.canCarry(i) && (i.x !== game.player.x || i.y !== game.player.y)).map((i) => cells.get(i.x, i.y)).filter(Boolean).sort((a, b) => a.steps - b.steps)[0];
    if (loot) return loot.first;
  }
  const stairs = stairsOf(game);
  if (game.player.x === stairs.x && game.player.y === stairs.y) return 'descend';
  if (cells.has(stairs.x, stairs.y)) return to(stairs);

  const gate = door(game, 'key');
  if (gate && !gate.open) {
    const item = game.items.find((i) => i.kind === 'key');
    const move = gate.keyHeld ? bump(game, cells, gate, [SIDES[gate.facing]]) : item && to(item);
    if (move) return move;
  }
  const ember = door(game, 'braziers');
  if (ember && !ember.open) {
    if (!ember.read) {
      const look = bump(game, cells, ember, [SIDES[ember.facing]]);
      if (look) return look;
    } else {
      const braziers = game.fixtures.filter((f) => f.kind === 'brazier');
      const next = ember.order[braziers.filter((f) => f.lit).length];
      const move = bump(game, cells, braziers.find((f) => f.notches === next));
      if (move) return move;
    }
  }
  const stone = door(game, 'plate');
  if (stone && !stone.open) {
    const block = game.fixtures.find((f) => f.kind === 'block'), plate = game.fixtures.find((f) => f.kind === 'plate');
    const push = pushPlan(game, block, plate);
    const move = push && bump(game, cells, block, [push]);
    if (move) return move;
    // Shoved somewhere hopeless. It slides home once you are out of the room.
    if (!push) return leave(game, cells, game.roomAt(block.x, block.y));
  }
  return null;
}

function leave(game, cells, room) {
  let best = null;
  for (let y = room.y - 1; y <= room.y + room.h; y++) {
    for (let x = room.x - 1; x <= room.x + room.w; x++) {
      const at = cells.get(x, y);
      if (at?.first && game.roomAt(x, y) !== room && (!best || at.steps < best.steps)) best = at;
    }
  }
  return best && best.first;
}

// How a person who reads the floor would fight. Returns a command, or null when
// there is nothing to deal with. Like `step`, it only uses what the page shows.
export function fight(game) {
  const { player } = game;
  if (player.hp <= Math.max(6, player.maxHp * 0.3) && player.potions) return 'drink';
  const danger = new Set(game.threats().map((c) => `${c.x},${c.y}`));
  const at = (dx, dy) => [player.x + dx, player.y + dy];
  const foes = game.monsters.filter((m) => game.visible[m.y][m.x]);
  const beside = (x, y) => foes.filter((m) => Math.abs(m.x - x) <= 1 && Math.abs(m.y - y) <= 1);
  const blow = (m) => DIRS.find(([, [dx, dy]]) => m.x === player.x + dx && m.y === player.y + dy)[0];
  const near = beside(player.x, player.y).sort((a, b) => (b.stagger ?? 0) - (a.stagger ?? 0) || a.hp - b.hp);
  // Dodge toward a goblin, not away: backing off only gives it another throw.
  const thrower = foes.find((m) => m.intent?.kind === 'throw');
  const toThrower = (x, y) => (thrower ? Math.max(Math.abs(thrower.x - x), Math.abs(thrower.y - y)) : 0);
  if (danger.has(`${player.x},${player.y}`)) {
    // Sometimes the best way out of a blow is to land yours first.
    const last = near.find((m) => m.intent && m.hp <= 1);
    if (last && game.threats().every((c) => c.monster === last)) return blow(last);
    const safe = DIRS.filter(([, d]) => {
      const [x, y] = at(...d);
      return game.isWalkable(x, y) && !game.monsterAt(x, y) && !danger.has(`${x},${y}`);
    }).sort(([, a], [, b]) => beside(...at(...a)).length - beside(...at(...b)).length || toThrower(...at(...a)) - toThrower(...at(...b)))[0];
    if (safe) return safe[0];
    return player.worn?.weapon === 'maul' && near.length ? blow(near[0]) : 'guard';
  }
  // Get off the line before it is drawn, and in close.
  const goblin = !near.length && foes.find((m) => m.ch === 'g');
  if (goblin) {
    const closer = reach(game).get(...(DIRS.map(([, [dx, dy]]) => [goblin.x + dx, goblin.y + dy]).find(([x, y]) => game.isWalkable(x, y) && reach(game).has(x, y)) ?? [player.x, player.y]));
    if (closer?.first) return closer.first;
  }
  if (player.worn?.weapon === 'spear' && !near.length) {
    const thrust = DIRS.find(([, [dx, dy]]) => game.isWalkable(...at(dx, dy)) && foes.some((m) => m.x === player.x + dx * 2 && m.y === player.y + dy * 2));
    if (thrust) return thrust[0];
  }
  return near.length ? blow(near[0]) : null;
}

// What to wear. `wanted` is a list of gear, best first: go to the plinths for the
// one that is wanted most, and put on anything better than what is worn. Things
// not on the list are left alone. Null when there is nothing to do about it.
export function outfit(game, wanted) {
  const { player } = game;
  const rank = (id) => (wanted.includes(id) ? wanted.indexOf(id) : Infinity);
  const better = player.pack.find((e) => GEAR[e.id] && rank(e.id) < rank(player.worn[GEAR[e.id].slot]));
  if (better) return `use:${better.id}`;
  const [plinth] = game.fixtures
    .filter((f) => f.kind === 'plinth' && f.gear && rank(f.gear) < rank(player.worn[GEAR[f.gear].slot]))
    .sort((a, b) => rank(a.gear) - rank(b.gear));
  if (!plinth) return null;
  if (plinth.asked && player.pack.length === ROOM && player.worn[GEAR[plinth.gear].slot] && !player.pack.some((e) => e.id === plinth.gear)) {
    // Make room by leaving behind whatever is wanted least, if there is floor for it.
    const spare = player.pack.filter((e) => GEAR[e.id]).sort((a, b) => rank(b.id) - rank(a.id))[0];
    const clear = !game.itemAt(player.x, player.y) && game.tiles[player.y][player.x] !== '>';
    if (!spare || !clear) return null;
    return `drop:${spare.id}`;
  }
  return bump(game, reach(game), plinth);
}

// When to reach into the satchel in the middle of a fight.
export function reachIn(game) {
  const { player } = game;
  const has = (id) => player.pack?.some((e) => e.id === id);
  const far = (m) => Math.max(Math.abs(m.x - player.x), Math.abs(m.y - player.y));
  const foes = game.monsters.filter((m) => game.visible[m.y][m.x]);
  if (!foes.length) return null;
  const beside = foes.filter((m) => far(m) === 1);
  const weak = player.hp < player.maxHp * 0.35;
  if (has('powder') && !foes.some((m) => m.stagger) && (beside.length > 1 || (weak && beside.length))) return 'use:powder';
  if (has('chalk') && weak && !player.potions && beside.length) return 'use:chalk';
  if (has('knife') && !beside.length) return 'use:knife';
  return null;
}

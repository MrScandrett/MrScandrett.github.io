// How monsters fight on an Expedition. The promise being kept is that anything
// that can really hurt you shows which squares it will hit, a turn ahead.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, MOVES } from "../student-projects/Mr. Scandrett/crawlspace/engine.js";
import { seasoned, tellings } from "../student-projects/Mr. Scandrett/crawlspace/tactics.js";
import RogueDungeon from "../assets/js/rogue-dungeon.js";
import { fight, stairsOf, step } from "./helpers/crawlspace-explorer.mjs";

const TYPES = Object.fromEntries(RogueDungeon.CRAWLSPACE.monsters.types.map((t) => [t.ch, t]));

// The first room of a floor, emptied, with the player where we want them.
// Squares are counted from the room's top left corner.
function arena(foes, at = [1, 1], seed = "ring") {
  const game = createGame({ mode: "expedition-fated", seed });
  const room = game.roomAt(game.player.x, game.player.y);
  assert.ok(room.w >= 5 && room.h >= 3);
  Object.assign(game.player, { x: room.x + at[0], y: room.y + at[1], hp: 60, maxHp: 60 });
  game.monsters.length = 0;
  game.items.length = 0;
  for (const [ch, x, y, more] of foes) {
    game.monsters.push({ ...TYPES[ch], hp: 40, maxHp: 40, x: room.x + x, y: room.y + y, ...more });
  }
  return { game, room, foe: game.monsters[0], types: () => game.events.map((e) => e.type) };
}
// Straight down to a floor with the nastier monsters on it.
function deep(seed, depth) {
  const game = createGame({ mode: "expedition-fated", seed });
  while (game.depth < depth) {
    Object.assign(game.player, stairsOf(game));
    game.act("descend");
  }
  return game;
}
const marked = (game, x, y) => game.threats().some((c) => c.x === x && c.y === y);

test("an orc marks your square, and stepping off it leaves the orc open", () => {
  const { game, foe, types } = arena([["o", 2, 1]]);
  game.act("guard"); // give it a turn to raise the axe
  assert.ok(types().includes("windup"));
  assert.deepEqual(game.threats().map(({ x, y }) => [x, y]), [[game.player.x, game.player.y]]);
  assert.match(game.notes()[0], /Axe raised/);
  const hp = game.player.hp;
  game.act("w");
  assert.equal(game.player.hp, hp, "it hits bare stone");
  assert.equal(foe.stagger, 1);
  game.act("e"); // back beside it: that was the orc's lost turn
  assert.equal(foe.stagger, 0);
});

test("a staggered monster takes double", () => {
  const { game, foe } = arena([["o", 2, 1, { stagger: 1 }]]);
  game.act("e");
  const hit = game.events.find((e) => e.type === "hit");
  assert.equal(hit.double, true);
  assert.equal(foe.hp, 40 - hit.damage);
  assert.equal(hit.damage % 2, 0);
});

test("standing still under an axe hurts, and guarding halves it and staggers the orc", () => {
  let open = 0, guarded = 0;
  for (let i = 0; i < 40; i++) {
    for (const held of [false, true]) {
      const { game, foe } = arena([["o", 2, 1]], [1, 1], "ring");
      foe.intent = { kind: "chop", x: game.player.x, y: game.player.y };
      for (let n = 0; n < i; n++) { game.act("drink"); game.player.potions = 1; foe.stagger = 0; foe.intent = { kind: "chop", x: game.player.x, y: game.player.y }; game.player.hp = 60; }
      if (held) game.act("guard");
      else { foe.hp = 40; game.act("e"); }
      const lost = 60 - game.player.hp;
      if (held) { guarded += lost; assert.equal(foe.stagger, 1); } else open += lost;
    }
  }
  assert.ok(guarded > 0 && guarded < open * 0.65, `${guarded} against ${open}`);
});

test("rats bite harder together than alone", () => {
  const worst = (foes) => {
    const { game } = arena(foes);
    let most = 0;
    for (let i = 0; i < 12; i++) {
      game.act("drink"); // spends a turn without guarding
      game.player.potions = 1;
      for (const e of game.events) if (e.type === "strike") most = Math.max(most, e.damage);
    }
    return most;
  };
  assert.equal(worst([["r", 2, 1]]), 1);
  assert.equal(worst([["r", 2, 1], ["r", 0, 1]]), 2);
});

test("a snake waits for you, and its venom hurts, fades and never kills", () => {
  const far = arena([["s", 4, 0]], [0, 2]);
  const [x, y] = [far.foe.x, far.foe.y];
  far.game.act("guard");
  assert.deepEqual([far.foe.x, far.foe.y], [x, y], "four squares off, it does not stir");

  const { game, foe, types } = arena([["s", 2, 1]]);
  while (!game.player.poison) { game.player.potions = 1; game.act("drink"); }
  assert.ok(types().includes("venom"));
  assert.match(game.notes().join(), /Poisoned/);
  game.monsters.splice(game.monsters.indexOf(foe), 1);
  Object.assign(game.player, { hp: 2, poison: 3 });
  for (let i = 0; i < 4; i++) game.act("guard");
  assert.equal(game.player.hp, 1);
  assert.equal(game.player.poison, 0);
  assert.equal(game.gameOver, false);

  Object.assign(game.player, { hp: 30, poison: 3, potions: 1 });
  game.act("drink");
  assert.equal(game.player.poison, 0, "elixir cures it");
});

test("a goblin throws down a clear line, and hits whatever is on it", () => {
  const { game, foe, types } = arena([["g", 4, 1]], [0, 1]);
  game.act("guard");
  assert.equal(foe.intent?.kind, "throw");
  assert.ok(marked(game, game.player.x, game.player.y));
  const hp = game.player.hp;
  game.act("n"); // off the line
  assert.ok(types().includes("throw"));
  assert.equal(game.player.hp, hp);

  const two = arena([["g", 4, 1, { intent: { kind: "throw", dx: -1, dy: 0 } }], ["o", 2, 1, { stagger: 1 }]], [0, 1]);
  two.game.act("guard");
  const clash = two.game.events.find((e) => e.type === "clash");
  assert.equal(clash.other.name, "orc");
  assert.equal(two.game.player.hp, 60);
});

test("a goblin will not aim through a wall, or from where you cannot see it", () => {
  let aims = 0;
  for (let s = 0; s < 6; s++) {
    const game = deep(`aim-${s}`, 2 + (s % 4));
    for (let i = 0; i < 250 && !game.gameOver; i++) {
      game.player.hp = game.player.maxHp;
      const command = fight(game) ?? step(game);
      if (!command) break;
      const { x, y } = game.player;
      game.act(command);
      for (const e of game.events) {
        if (e.type !== "windup" || e.monster.intent?.kind !== "throw") continue;
        aims++;
        assert.ok(game.visible[e.monster.y][e.monster.x], `seen from ${x},${y}`);
        assert.ok(marked(game, game.player.x, game.player.y));
      }
    }
  }
  assert.ok(aims > 0);
});

test("a troll is slow, closes its wounds, and sweeps every square around it", () => {
  const { game, foe } = arena([["T", 4, 1, { hp: 20 }]], [0, 1]);
  const from = foe.x;
  game.act("guard");
  game.act("guard");
  assert.equal(from - foe.x, 1, "one step in two turns");
  assert.equal(foe.hp, 22);

  const ring = arena([["T", 2, 1], ["r", 3, 1]], [1, 1]);
  ring.foe.intent = { kind: "sweep" };
  assert.ok(ring.game.threats().length >= 5);
  ring.game.act("drink");
  assert.ok(ring.game.events.some((e) => e.type === "strike"));
  assert.ok(ring.game.events.some((e) => e.type === "clash" && e.other.name === "rat"));
});

test("no heavy blow ever lands where it was not marked, and every wound is accounted for", () => {
  let heavy = 0, turns = 0;
  for (let s = 0; s < 12; s++) {
    const game = deep(`fair-${s}`, 3 + (s % 5));
    let dice = 7 + s;
    for (let i = 0; i < 500 && game.depth < 12; i++) {
      Object.assign(game.player, { hp: game.player.maxHp, potions: 1 });
      dice = (dice * 48271) % 2147483647;
      // Badly on purpose half the time: a player who walks into everything.
      const near = Object.keys(MOVES).find((k) => game.monsterAt(game.player.x + MOVES[k][0], game.player.y + MOVES[k][1]));
      const command = dice % 3 === 0 ? Object.keys(MOVES)[dice % 8] : dice % 5 === 0 ? "guard" : near ?? step(game) ?? "guard";
      const warned = new Map(game.monsters.filter((m) => m.intent).map((m) => [m, game.threats().filter((c) => c.monster === m).map((c) => `${c.x},${c.y}`)]));
      const { hp, gold } = game.player, floor = game.depth;
      game.act(command);
      turns++;
      if (game.depth !== floor) continue;
      let expected = hp, purse = gold;
      for (const e of game.events) {
        if (e.type === "strike") {
          expected -= e.damage;
          if (warned.has(e.monster)) {
            heavy++;
            assert.ok(warned.get(e.monster).includes(`${game.player.x},${game.player.y}`), `${e.monster.name} hit an unmarked square`);
          } else assert.ok(e.damage <= e.monster.atk + 1, "an unannounced blow is a light one");
        }
        if (e.type === "poison") expected -= e.damage;
        if (e.type === "heal") expected += e.amount;
        purse += e.type === "gold" ? e.amount : e.gold ?? 0;
      }
      assert.equal(game.player.hp, Math.max(0, expected));
      assert.equal(game.player.gold, purse);
      if (game.gameOver) break;
    }
  }
  assert.ok(heavy > 20 && turns > 1500, `${heavy} heavy blows in ${turns} turns`);
});

test("reading the floor takes you much deeper than swinging at everything", () => {
  const reaches = (choose) => {
    let total = 0;
    for (let s = 0; s < 8; s++) {
      const game = createGame({ mode: "expedition-fated", seed: `skill-${s}` });
      for (let i = 0; i < 1500 && !game.gameOver && game.depth < 7; i++) {
        const command = choose(game) ?? step(game, { secrets: true });
        if (!command) break;
        game.act(game.events[0]?.type === "refused" ? Object.keys(MOVES)[i % 8] : command);
      }
      total += game.gameOver ? 0 : 1;
    }
    return total;
  };
  const swing = ({ player, monsterAt }) => Object.entries(MOVES).find(([, [x, y]]) => monsterAt(player.x + x, player.y + y))?.[0];
  assert.ok(reaches(fight) >= reaches(swing) + 3);
});

test("deeper monsters are tougher, and new kinds arrive as themselves", () => {
  for (const type of Object.values(TYPES)) {
    assert.deepEqual(seasoned(type, type.minDepth), type);
    const old = seasoned(type, type.minDepth + 6);
    assert.ok(old.hp > type.hp && old.atk > type.atk);
  }
});

test("classic keeps Rogue's rules: no guard, no warnings, no poison", () => {
  const game = createGame({ mode: "fated", seed: "lantern" });
  game.act("guard");
  assert.equal(game.turnCount, 0);
  assert.equal(game.events[0].type, "refused");
  for (let i = 0; i < 400 && !game.gameOver; i++) {
    game.act(Object.keys(MOVES)[(i * 7) % 8]);
    assert.equal(game.threats().length, 0);
    assert.equal(game.player.poison, undefined);
  }
});

test("a fight saved half way carries on to the same end, and a forged one is refused", () => {
  const { game, foe } = arena([["o", 2, 1], ["g", 4, 1], ["s", 1, 0], ["T", 3, 2]]);
  game.act("guard");
  assert.ok(foe.intent);
  const saved = JSON.parse(JSON.stringify(game.snapshot()));
  const again = createGame({ mode: "classic" });
  assert.equal(again.restore(saved), true);
  for (const command of ["w", "guard", "e", "e", "drink", "s", "guard", "ne"]) {
    game.act(command);
    again.act(command);
    assert.deepEqual(again.snapshot(), game.snapshot());
  }
  const forge = (change) => { const s = JSON.parse(JSON.stringify(saved)); change(s); return s; };
  for (const [what, save] of Object.entries({
    "an unknown blow": forge((s) => { s.monsters[0].intent = { kind: "smite" }; }),
    "a chop off the map": forge((s) => { s.monsters[0].intent = { kind: "chop", x: 999, y: 0 }; }),
    "a spear going nowhere": forge((s) => { s.monsters[0].intent = { kind: "throw", dx: 0, dy: 0 }; }),
    "endless stagger": forge((s) => { s.monsters[0].stagger = 99; }),
    "endless venom": forge((s) => { s.player.poison = 1e6; }),
  })) assert.equal(again.restore(save), false, what);
});

test("a crowded turn can be told shortly without losing your blow, your wounds or the news", () => {
  const events = [
    { type: "hit", text: "You hit the orc for 3." },
    { type: "strike", damage: 1, text: "The rat bites you for 1." },
    { type: "strike", damage: 2, text: "The snake bites you for 2." },
    { type: "venom", text: "Its venom is in you." },
    { type: "windup", text: "The orc raises its axe over you." },
    { type: "key", text: "You pick up a heavy iron key." },
  ];
  const ways = tellings(events);
  assert.equal(ways[0], events.map((e) => e.text).join(" "));
  for (let i = 1; i < ways.length; i++) assert.ok(ways[i].length < ways[i - 1].length);
  assert.equal(ways.at(-1), "You hit the orc for 3. You are hurt 2 times, for 3. You pick up a heavy iron key.");
  assert.deepEqual(new Set(tellings([events[0]])), new Set(["You hit the orc for 3."]));
});

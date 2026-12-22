/* ------------------------------------------------------------------------
 * Crawlspace: the game itself, with no picture.
 *
 * Everything Rogue would recognise is in this file: the grid, the turn loop,
 * the dice. It never touches the page, so the same game can be drawn in stone
 * (renderer.js), in ink (the parchment map in hud.js), or not at all (the
 * tests play thousands of turns without opening a window).
 *
 *   const game = createGame({ mode: "classic", seed: "lantern" });
 *   game.act("e");                    // n s e w ne nw se sw drink descend guard
 *   game.act("use:spear");            // and drop:spear, for things you carry
 *   game.player.hp                    // read anything, write nothing
 *   game.events                       // what that command did, blow by blow
 *   const saved = game.snapshot();    // plain JSON, safe to store
 *   game.restore(saved);              // the same run, down to the next roll
 *
 * The dungeon comes from assets/js/rogue-dungeon.js, shared with the Roguelike
 * Builder lesson, so a seed names the same dungeon in both. Expedition floors
 * come from expedition.js instead, along with the doors and puzzles in them, and
 * the monsters there fight by the rules in tactics.js. What you find to fight
 * them with is in satchel.js.
 * ---------------------------------------------------------------------- */
import RogueDungeon from "../../../assets/js/rogue-dungeon.js";
import { areFixtures, fieldNotes, generateExpedition, isSolid, lookAround, useFixture } from "./expedition.js";
import {
  GEAR, blowOf, giveSatchel, hasRoomFor, isGear, isSatchel, isThing, nameOf, noticedFrom, owns, stow, takeOut, throughArmour, wear, wornBy,
} from "./satchel.js";
import { fightNotes, isPoison, isTemper, monstersAct, squaresOf } from "./tactics.js";

// RULES are Rogue's 3 x 3 rooms and five monsters; the lesson checks its own
// copy against them.
const RULES = RogueDungeon.CRAWLSPACE;
export const MAP_COLS = RULES.dungeon.cols;
export const MAP_ROWS = RULES.dungeon.rows;

// A mode is two choices.
//   dungeon: "rogue" is the original nine rooms and the original fights.
//            "expedition" has regions, locked ways between them, puzzles and
//            secrets, and monsters with habits of their own.
//   dice:    "fresh" means the seed fixes the stone and the fights are new.
//            "seeded" fixes the dice too, so the same seed and the same keys
//            replay the same game. This is how the lesson's Lab rolls.
export const MODES = {
  classic: { dungeon: "rogue", dice: "fresh" },
  fated: { dungeon: "rogue", dice: "seeded" },
  expedition: { dungeon: "expedition", dice: "fresh" },
  "expedition-fated": { dungeon: "expedition", dice: "seeded" },
};
export const modeWith = (dungeon, dice) =>
  Object.keys(MODES).find((id) => MODES[id].dungeon === dungeon && MODES[id].dice === dice);

export const SAVE_VERSION = 1;

export const MOVES = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1],
  w: [-1, 0], e: [1, 0],
  sw: [-1, 1], s: [0, 1], se: [1, 1],
};

const MAX_ROLLS = 1e7; // far beyond any real run; stops a damaged save from hanging the page

// Dice that remember how many times they have been thrown. That one number is
// all a save needs to put them back exactly where they were.
function createDice(diceSeed, rolls = 0) {
  const next = RogueDungeon.mulberry32(diceSeed);
  for (let i = 0; i < rolls; i++) next();
  return {
    seed: diceSeed,
    rolls,
    roll() {
      this.rolls++;
      return next();
    },
  };
}

function makeGrid(value) {
  const grid = [];
  for (let y = 0; y < MAP_ROWS; y++) grid.push(new Array(MAP_COLS).fill(value));
  return grid;
}

export function createGame(options = {}) {
  let mode, dice;
  let events = []; // what the last command did, for whoever draws it
  let guarding = false; // only ever true while the monsters take their turn
  let fixtures, regions; // doors, puzzles and places: always empty in a classic dungeon
  let tiles, rooms, monsters, items, player, depth, turnCount, message, gameOver, seen, visible, seed;

  function rnd(min, max) {
    return Math.floor(dice.roll() * (max - min + 1)) + min;
  }

  // The message line only has room for the last thing that happened. Events keep
  // all of it, in order. They describe the game and never change it.
  function note(type, details) {
    events.push({ type, text: message, ...details });
  }

  function generateLevel() {
    const level = RogueDungeon.generate(RULES, seed, depth);
    tiles = level.tiles;
    rooms = level.rooms;
    monsters = level.monsters;
    items = level.items;

    fixtures = [];
    regions = [];

    seen = makeGrid(false);
    visible = makeGrid(false);

    return level.start;
  }

  function generateExpeditionLevel() {
    const level = generateExpedition(seed, depth);
    ({ tiles, rooms, monsters, items, fixtures, regions } = level);
    seen = makeGrid(false);
    visible = makeGrid(false);
    return level.start;
  }

  function enterLevel() {
    const start = MODES[mode].dungeon === "expedition" ? generateExpeditionLevel() : generateLevel();
    player.x = start.x;
    player.y = start.y;
    if (isExpedition()) player.entry = { x: start.x, y: start.y };
  }

  // With no seed, the run gets a random one: a fresh dungeon every descent.
  function newGame({ seed: seedText, mode: modeId = mode || "classic" } = {}) {
    if (!Object.hasOwn(MODES, modeId)) throw new Error(`Unknown mode "${modeId}".`);
    mode = modeId;
    seed = String(seedText ?? "").trim() || String(Math.floor(Math.random() * 999999) + 1);
    dice = createDice(
      MODES[mode].dice === "seeded"
        ? (RogueDungeon.toSeed(seed) ^ 0x5eed) >>> 0
        : Math.floor(Math.random() * 0x100000000)
    );
    events = [];
    depth = 1;
    turnCount = 0;
    gameOver = false;
    player = { hp: 20, maxHp: 20, atk: 3, gold: 0, potions: 1, x: 0, y: 0 };
    if (isExpedition()) giveSatchel(player);
    enterLevel();
    message = "You climb down into the crawlspace. The lantern is all you brought.";
    updateVisibility();
  }

  function roomAt(x, y) {
    return rooms.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  }

  function updateVisibility() {
    visible = makeGrid(false);
    const room = roomAt(player.x, player.y);
    if (room) {
      for (let y = room.y - 1; y <= room.y + room.h; y++) {
        for (let x = room.x - 1; x <= room.x + room.w; x++) {
          if (y >= 0 && y < MAP_ROWS && x >= 0 && x < MAP_COLS) {
            visible[y][x] = true;
            seen[y][x] = true;
          }
        }
      }
    } else {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = player.x + dx;
          const y = player.y + dy;
          if (y >= 0 && y < MAP_ROWS && x >= 0 && x < MAP_COLS) {
            visible[y][x] = true;
            seen[y][x] = true;
          }
        }
      }
    }
  }

  function isWalkable(x, y) {
    if (x < 0 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return false;
    if (fixtureAt(x, y)) return false;
    const t = tiles[y][x];
    return t === "." || t === "#" || t === ">";
  }

  function monsterAt(x, y) {
    return monsters.find((m) => m.x === x && m.y === y && m.hp > 0);
  }

  function itemAt(x, y) {
    return items.find((i) => i.x === x && i.y === y);
  }

  // Something built into the floor that you cannot walk through.
  function fixtureAt(x, y) {
    return fixtures.find((f) => f.x === x && f.y === y && isSolid(f));
  }

  // Walking into a door, a brazier or a block tries it, so
  // there is no separate key to learn for any of them.
  function tryFixture(fixture, dx, dy) {
    const outcome = useFixture(world, fixture, dx, dy);
    message = outcome.text;
    if (!outcome.type) return; // it answered, but nothing happened: no turn spent
    if (outcome.type === "reveal") {
      fixtures = fixtures.filter((f) => f !== fixture);
      tiles = tiles.map((row) => [...row]); // a new grid, so the renderer rebuilds the stone
      tiles[fixture.y][fixture.x] = "#";
    }
    note(outcome.type, { fixture });
    endTurn();
  }

  function playerTurn(dx, dy) {
    if (gameOver) return;
    const nx = player.x + dx;
    const ny = player.y + dy;

    const target = monsterAt(nx, ny);
    if (target) {
      const dmg = rnd(1, player.atk);
      target.hp -= dmg;
      if (isExpedition()) {
        target.hp += dmg; // it is not that simple down there
        return finishBlow(target, dmg);
      }
      if (target.hp <= 0) {
        message = `You slay the ${target.name}! (+${target.xp * 3} gold)`;
        player.gold += target.xp * 3;
        monsters = monsters.filter((m) => m !== target);
        note("hit", { monster: target, damage: dmg, killed: true, gold: target.xp * 3 });
      } else {
        message = `You hit the ${target.name} for ${dmg}.`;
        note("hit", { monster: target, damage: dmg, killed: false });
      }
      endTurn();
      return;
    }

    const fixture = fixtureAt(nx, ny);
    if (fixture) {
      tryFixture(fixture, dx, dy);
      return;
    }

    const beyond = spearTarget(nx, ny, dx, dy);
    if (beyond) {
      finishBlow(beyond, rnd(1, player.atk));
      return;
    }

    if (!isWalkable(nx, ny)) {
      message = "You bump into cold stone.";
      return; // doesn't cost a turn
    }

    player.x = nx;
    player.y = ny;

    const item = itemAt(nx, ny);
    if (item) {
      let left = false; // no room for it
      if (item.kind === "gold") {
        player.gold += item.amount;
        message = `You gather ${item.amount} gold.`;
        note("gold", { amount: item.amount });
      } else if (item.kind === "key") {
        fixtures.find((f) => f.lock === "key").keyHeld = true;
        message = "You pick up a heavy iron key.";
        note("key");
      } else if (item.kind === "thing") {
        const answer = pickUp(item.id, item.n);
        message = answer.text;
        left = !answer.taken;
        note(left ? "full" : "pickup");
      } else {
        player.potions++;
        message = "You pocket a flask of green elixir.";
        note("elixir");
      }
      if (!left) items = items.filter((i) => i !== item);
    } else if (tiles[ny][nx] === ">") {
      message = "Steps lead down into the dark. Press '>' to descend.";
      note("stairs");
    } else {
      message = "";
    }

    for (const { type, text } of lookAround(world)) {
      message = text;
      note(type);
    }
    endTurn();
  }

  /* --- Fighting on an Expedition ------------------------------------------ */

  const isExpedition = () => MODES[mode].dungeon === "expedition";

  // The rest of a blow, once the dice have been thrown: what you are holding,
  // and whether the monster has lost its footing, decide what it comes to.
  function finishBlow(target, roll) {
    const { damage, times, first } = blowOf(player, target, roll);
    const why = target.stagger ? " as it staggers" : first ? " before it is ready" : "";
    hurt(target, damage, `for ${damage}${why}`, { double: times > 1 });
    if (wornBy(player).weapon === "axe") {
      for (const m of monsters.filter((o) => o !== target && besideYou(o))) {
        const also = blowOf(player, m, roll).damage;
        hurt(m, also, `for ${also} as the axe comes round`, { swept: true });
      }
    }
    endTurn();
  }

  function hurt(target, damage, how, details) {
    target.hp -= damage;
    target.sore = true;
    const killed = target.hp <= 0;
    message = killed ? `You slay the ${target.name}! (+${target.xp * 3} gold)` : `You hit the ${target.name} ${how}.`;
    note("hit", { monster: target, damage, killed, ...details, ...(killed && { gold: bury(target) }) });
    if (killed && wornBy(player).relic === "ruby" && player.hp < player.maxHp) {
      player.hp++;
      message = "The ruby drinks, and mends 1.";
      note("mend", { amount: 1 });
    }
  }

  const besideYou = (m) => Math.abs(m.x - player.x) <= 1 && Math.abs(m.y - player.y) <= 1;

  // With a spear, stepping toward something two squares off strikes it instead.
  function spearTarget(nx, ny, dx, dy) {
    if (!isExpedition() || wornBy(player).weapon !== "spear" || !isWalkable(nx, ny)) return null;
    const target = monsterAt(nx + dx, ny + dy);
    return target && visible[target.y][target.x] ? target : null;
  }

  function bury(monster) {
    monsters = monsters.filter((m) => m !== monster);
    player.gold += monster.xp * 3;
    return monster.xp * 3;
  }

  function guard() {
    if (gameOver) return;
    if (!isExpedition()) {
      message = "There was no guarding in 1980. Only an Expedition has it.";
      return;
    }
    if (wornBy(player).weapon === "maul") {
      message = "The maul takes both hands. You cannot guard with it.";
      return;
    }
    message = "You raise your guard.";
    note("guard");
    guarding = true;
    endTurn();
    guarding = false;
  }

  // Hurt the player. Returns the damage that got through.
  function wound(monster, damage, text, heavy = false) {
    const through = throughArmour(player, damage, guarding);
    if (!through) {
      message = `${text}, but your guard turns it aside.`;
      note("block", { monster });
      if (heavy) singe(monster);
      return 0;
    }
    if (through >= player.hp && wornBy(player).relic === "hourglass" && player.mercy !== depth) {
      player.mercy = depth;
      const amount = Math.min(6, player.maxHp - player.hp);
      player.hp += amount;
      message = "The hourglass turns over, and that blow never lands.";
      note("mercy", { monster, amount });
      return 0;
    }
    player.hp = Math.max(0, player.hp - through);
    message = `${text} for ${through}${guarding ? " through your guard" : ""}.`;
    note("strike", { monster, damage: through, guarded: guarding });
    if (!player.hp) {
      gameOver = true;
      message = `You fall on depth ${depth}. Press 'r' to try the dark again.`;
      note("fall", { monster, depth });
    } else if (heavy && guarding) singe(monster);
    return through;
  }

  // The ember heart answers a heavy blow that meets your guard.
  function singe(monster) {
    if (wornBy(player).relic !== "ember" || !besideYou(monster)) return;
    const damage = 4 + depth;
    monster.hp -= damage;
    monster.sore = true;
    const killed = monster.hp <= 0;
    message = killed ? `The ember heart burns the ${monster.name} to ash! (+${monster.xp * 3} gold)` : `The ember heart burns the ${monster.name} for ${damage}.`;
    note("burn", { monster, damage, killed, ...(killed && { gold: bury(monster) }) });
  }

  // One monster hurts another, which was not the idea. What it was carrying is
  // yours all the same.
  function bruise(monster, other, damage) {
    other.hp -= damage;
    other.sore = true;
    const killed = other.hp <= 0;
    message = killed
      ? `The ${monster.name} kills the ${other.name} by mistake! (+${other.xp * 3} gold)`
      : `The ${monster.name} hits the ${other.name} by mistake, for ${damage}.`;
    note("clash", { monster, other, damage, killed, ...(killed && { gold: bury(other) }) });
  }

  // Venom wears you down but never finishes you. Something has to do that.
  function sufferPoison() {
    if (!player.poison) return;
    player.poison--;
    if (player.hp <= 1) return;
    player.hp--;
    message = player.poison ? "The venom burns." : "The last of the venom burns out.";
    note("poison", { damage: 1 });
  }

  // Everything tactics.js gets to see and do.
  const fight = {
    isWalkable, monsterAt, rnd, wound, bruise,
    tell(type, text, details) {
      message = text;
      note(type, details);
    },
    sees(x, y) {
      const room = roomAt(player.x, player.y);
      if (!room) return Math.abs(x - player.x) <= 1 && Math.abs(y - player.y) <= 1;
      return x >= room.x - 1 && x <= room.x + room.w && y >= room.y - 1 && y <= room.y + room.h;
    },
    get player() { return player; },
    get monsters() { return monsters; },
    get visible() { return visible; },
    get gameOver() { return gameOver; },
    get guarding() { return guarding; },
    get notice() { return noticedFrom(player); },
    get venomproof() { return wornBy(player).armour === "snakeskin"; },
  };

  /* --- Things to carry ------------------------------------------------------ */

  const PRY = 10; // gold a floor, for something you already have

  // Into your hands if they are empty, or else into the satchel.
  function pickUp(id, n = 1) {
    if (isGear(id)) {
      const { name, slot } = GEAR[id];
      if (owns(player, id)) {
        const amount = PRY * depth;
        player.gold += amount;
        return { taken: true, text: `You have a ${name} already. This one is worth ${amount} gold.` };
      }
      if (!player.worn[slot]) {
        wear(player, id);
        return { taken: true, text: `You take up the ${name}.` };
      }
    }
    if (!hasRoomFor(player, id)) return { taken: false, text: `Your satchel is full. Drop something first, or leave the ${nameOf(id)}.` };
    stow(player, id, n);
    return { taken: true, text: `The ${nameOf(id, n).replace(/^\d+ /, "")} go${n > 1 ? "" : "es"} into your satchel.` };
  }

  // "use:spear" puts it on, or takes it off if you had it on. "use:knife"
  // throws one. Everything but a refusal takes a turn.
  function handle(command) {
    if (gameOver) return;
    const [verb, id] = command.split(":");
    if (!isThing(id)) throw new Error(`Unknown command "${command}".`);
    if (!isExpedition()) {
      message = "All you carried in 1980 was a sword and some elixir.";
      return;
    }
    if (!owns(player, id)) {
      message = `You have no ${nameOf(id)}.`;
      return;
    }
    if (verb === "drop") return drop(id);
    if (!isGear(id)) return GOODS_DO[id]();
    const { name, slot } = GEAR[id];
    if (player.worn[slot] !== id) {
      wear(player, id);
      message = `You change to the ${name}.`;
    } else {
      if (!hasRoomFor(player, id)) {
        message = "Your satchel is too full to put that away.";
        return;
      }
      player.worn[slot] = null;
      stow(player, id);
      message = `You put the ${name} away.`;
    }
    note("wear", { id });
    endTurn();
  }

  function drop(id) {
    if (player.worn[GEAR[id]?.slot] === id) {
      message = "Take it off first.";
      return;
    }
    if (tiles[player.y][player.x] === ">" || itemAt(player.x, player.y)) {
      message = "There is no room to put it down here.";
      return;
    }
    const { n } = player.pack.find((e) => e.id === id);
    takeOut(player, id, n);
    items.push({ ch: isGear(id) ? ")" : "?", kind: "thing", id, n, x: player.x, y: player.y });
    message = `You put down the ${nameOf(id, n).replace(/^\d+ /, "")}.`;
    note("drop", { id });
    endTurn();
  }

  const GOODS_DO = {
    knife() {
      const far = (m) => Math.max(Math.abs(m.x - player.x), Math.abs(m.y - player.y));
      const [target] = monsters.filter((m) => visible[m.y][m.x]).sort((a, b) => far(a) - far(b));
      if (!target) {
        message = "There is nothing in sight to throw it at.";
        return;
      }
      takeOut(player, "knife");
      const damage = rnd(1, player.atk) + 2;
      hurt(target, damage, `with the knife, for ${damage}`, { thrown: true });
      endTurn();
    },
    powder() {
      const dazed = monsters.filter((m) => visible[m.y][m.x]);
      if (!dazed.length) {
        message = "There is nobody here to dazzle.";
        return;
      }
      takeOut(player, "powder");
      // Two, because the first goes on the turn it takes you to throw it.
      for (const m of dazed) Object.assign(m, { stagger: 2, intent: null });
      message = "White light! Everything you can see reels.";
      note("flash");
      endTurn();
    },
    chalk() {
      const { x, y } = player.entry;
      if ((x === player.x && y === player.y) || monsterAt(x, y)) {
        message = monsterAt(x, y) ? "Something is standing where the chalk leads." : "You are already where you came in.";
        return;
      }
      takeOut(player, "chalk");
      Object.assign(player, { x, y });
      message = "You draw a door on the stone, and step out where you came in.";
      note("home");
      lookAround(world); // so that a block you left behind can slide home
      endTurn();
    },
  };

  function quaffPotion() {
    if (gameOver) return;
    if (player.potions <= 0) {
      message = "Your satchel holds no elixir.";
      return;
    }
    player.potions--;
    const heal = rnd(6, 12);
    const before = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + heal);
    message = `You drink the elixir and mend ${heal} wounds.`;
    if (player.poison) {
      player.poison = 0;
      message += " The venom is gone.";
    }
    note("heal", { amount: player.hp - before });
    endTurn();
  }

  function descend() {
    if (gameOver) return;
    if (tiles[player.y][player.x] !== ">") {
      message = "There are no steps here.";
      return;
    }
    depth++;
    player.maxHp += 3;
    player.hp = Math.min(player.maxHp, player.hp + 5);
    player.atk += 1;
    enterLevel();
    message = `You descend to depth ${depth}. The air turns colder.`;
    note("descend", { depth });
    updateVisibility();
  }

  function monsterTurns() {
    for (const m of monsters) {
      if (m.hp <= 0) continue;
      const dist = Math.abs(m.x - player.x) + Math.abs(m.y - player.y);
      if (dist > 9) continue; // asleep / out of range, like Rogue's wandering monsters
      const adjacent = Math.abs(m.x - player.x) <= 1 && Math.abs(m.y - player.y) <= 1;
      if (adjacent) {
        const dmg = rnd(1, m.atk);
        player.hp -= dmg;
        message = `The ${m.name} strikes you for ${dmg}.`;
        if (!gameOver) note("strike", { monster: m, damage: dmg });
        if (player.hp <= 0) {
          const already = gameOver;
          player.hp = 0;
          gameOver = true;
          message = `You fall on depth ${depth}. Press 'r' to try the dark again.`;
          if (!already) note("fall", { monster: m, depth });
        }
        continue;
      }
      // simple step-toward-target chase, no pathfinding -- pure Manhattan bias
      const dx = Math.sign(player.x - m.x);
      const dy = Math.sign(player.y - m.y);
      const options = [
        { x: m.x + dx, y: m.y + dy },
        { x: m.x + dx, y: m.y },
        { x: m.x, y: m.y + dy },
      ];
      for (const opt of options) {
        if (isWalkable(opt.x, opt.y) && !monsterAt(opt.x, opt.y) && !(opt.x === player.x && opt.y === player.y)) {
          m.x = opt.x;
          m.y = opt.y;
          break;
        }
      }
    }
  }

  function endTurn() {
    turnCount++;
    if (isExpedition()) {
      monstersAct(fight);
      if (!gameOver) sufferPoison();
    } else if (!gameOver) monsterTurns();
    updateVisibility();
  }

  // All that expedition.js gets to see. The getters matter: a new floor replaces
  // every one of these.
  const world = {
    roomAt, monsterAt, itemAt, take: pickUp,
    get tiles() { return tiles; },
    get player() { return player; },
    get fixtures() { return fixtures; },
    get regions() { return regions; },
    get seen() { return seen; },
  };

  // One command in, one turn (or a bump, or a refusal) out.
  function act(command) {
    events = [];
    const turn = turnCount;
    if (Object.hasOwn(MOVES, command)) playerTurn(...MOVES[command]);
    else if (command === "drink") quaffPotion();
    else if (command === "descend") descend();
    else if (command === "guard") guard();
    else if (/^(use|drop):/.test(command)) handle(command);
    else throw new Error(`Unknown command "${command}".`);
    // A wall, an empty satchel, no steps here: nothing happened, but say why.
    if (turnCount === turn && !events.length && !gameOver) note("refused");
  }

  /* --- Saving ----------------------------------------------------------- */

  // The level is stored, not just its seed, so a saved run still opens on the
  // same stone if the generator changes later. What is visible is worked out
  // again from where the player stands.
  function snapshot() {
    return JSON.parse(JSON.stringify({
      version: SAVE_VERSION,
      mode, seed, depth, turnCount, gameOver, message, player, rooms, monsters, items, fixtures, regions,
      dice: { seed: dice.seed, rolls: dice.rolls },
      tiles: tiles.map((row) => row.join("")),
      seen: seen.map((row) => row.map((known) => (known ? "1" : "0")).join("")),
    }));
  }

  // Returns false, and changes nothing, if the save is damaged or from a
  // version this game does not know.
  function restore(saved) {
    if (!isValidSave(saved)) return false;
    const s = JSON.parse(JSON.stringify(saved));
    ({ mode, seed, depth, turnCount, gameOver, message, player, rooms, monsters, items, fixtures = [], regions = [] } = s);
    dice = createDice(s.dice.seed, s.dice.rolls);
    events = [];
    tiles = s.tiles.map((row) => row.split(""));
    seen = s.seen.map((row) => Array.from(row, (c) => c === "1"));
    if (isExpedition()) {
      giveSatchel(player);
      player.entry ??= { x: player.x, y: player.y };
    }
    updateVisibility();
    return true;
  }

  newGame(options);

  return {
    newGame, act, snapshot, restore, isWalkable, monsterAt, itemAt, fixtureAt, roomAt,
    notes: () => [...fightNotes(fight), ...fieldNotes(world)],
    // Every square something is about to hit, and what is about to hit it.
    threats: () => monsters.flatMap((m) => squaresOf(fight, m).map((c) => ({ ...c, monster: m }))),
    get tactical() { return isExpedition(); },
    // With the dowsing stone, the map shows more than you have seen.
    get dowsing() { return wornBy(player).relic === "dowser"; },
    canCarry: (item) => item.kind !== "thing" || (isGear(item.id) && (owns(player, item.id) || !player.worn[GEAR[item.id].slot])) || hasRoomFor(player, item.id),
    get mode() { return mode; },
    get seed() { return seed; },
    get depth() { return depth; },
    get turnCount() { return turnCount; },
    get gameOver() { return gameOver; },
    get message() { return message; },
    get events() { return events; },
    get player() { return player; },
    get tiles() { return tiles; },
    get rooms() { return rooms; },
    get monsters() { return monsters; },
    get items() { return items; },
    get fixtures() { return fixtures; },
    get regions() { return regions; },
    get seen() { return seen; },
    get visible() { return visible; },
  };
}

/* --- Is this really a save? ---------------------------------------------- */

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v, max = 1e9) => Number.isInteger(v) && v >= 0 && v <= max;
const onMap = (t) => isObject(t) && isCount(t.x, MAP_COLS - 1) && isCount(t.y, MAP_ROWS - 1);

function isGrid(rows, cells) {
  return Array.isArray(rows) && rows.length === MAP_ROWS &&
    rows.every((row) => typeof row === "string" && row.length === MAP_COLS && cells.test(row));
}

function isMonster(m) {
  return onMap(m) && RULES.monsters.types.some((t) => t.ch === m.ch) && typeof m.name === "string" &&
    isCount(m.hp) && m.hp > 0 && isCount(m.atk) && isCount(m.xp) && isTemper(m, onMap);
}

function isItem(i) {
  return onMap(i) && ((i.kind === "gold" && i.ch === "$" && isCount(i.amount)) || (i.kind === "potion" && i.ch === "!") || (i.kind === "key" && i.ch === "k") ||
    (i.kind === "thing" && isThing(i.id) && i.ch === (isGear(i.id) ? ")" : "?") && isCount(i.n, 999) && i.n > 0));
}

const isRegion = (r) => isObject(r) && typeof r.name === "string" && typeof r.found === "boolean";

export function isValidSave(s) {
  if (!isObject(s) || s.version !== SAVE_VERSION) return false;
  const p = s.player;
  return Object.hasOwn(MODES, s.mode) &&
    typeof s.seed === "string" && typeof s.message === "string" && typeof s.gameOver === "boolean" &&
    isCount(s.depth) && s.depth >= 1 && isCount(s.turnCount) &&
    isObject(s.dice) && isCount(s.dice.seed, 0xffffffff) && isCount(s.dice.rolls, MAX_ROLLS) &&
    isGrid(s.tiles, /^[ .#>]+$/) && isGrid(s.seen, /^[01]+$/) &&
    onMap(p) && s.tiles[p.y][p.x] !== " " &&
    [p.hp, p.maxHp, p.atk, p.gold, p.potions].every((v) => isCount(v)) && isPoison(p.poison) &&
    isSatchel(p) && (p.entry === undefined || (onMap(p.entry) && s.tiles[p.entry.y][p.entry.x] !== " ")) &&
    (MODES[s.mode].dungeon === "expedition" || (p.worn === undefined && !s.items?.some?.((i) => i?.kind === "thing") && !s.fixtures?.length)) &&
    Array.isArray(s.rooms) && s.rooms.every((r) => onMap(r) && isCount(r.w, MAP_COLS) && isCount(r.h, MAP_ROWS)) &&
    Array.isArray(s.monsters) && s.monsters.every(isMonster) &&
    Array.isArray(s.items) && s.items.every(isItem) &&
    (s.regions === undefined || (Array.isArray(s.regions) && s.regions.every(isRegion))) &&
    areFixtures(s.fixtures ?? [], s.items, onMap);
}

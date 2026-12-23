/* ------------------------------------------------------------------------
 * Crawlspace: how an Expedition fights.
 *
 * In a classic dungeon every monster does the same thing: walk up and hit. Here
 * each kind has a habit of its own, and one idea ties them together:
 *
 *   Anything that can really hurt you says so a turn before it does.
 *
 * It picks its squares, you see which, and you get one turn to answer. Step out
 * of the way, get something solid in between, or guard. So a fight is about
 * where you stand, and losing one is something you could have seen coming.
 *
 *   rat     bites harder when another rat is beside you: fight in a passage
 *   snake   waits until you are close, bites with venom, then coils for a turn
 *   goblin  throws a spear along a straight line: get off the line
 *   orc     brings an axe down on the square you were standing on
 *   troll   slow, heals itself, and sweeps every square around it
 *
 * An axe or a sweep that misses, or lands on a raised guard, leaves its owner
 * staggered: it loses a turn, and your next hit counts double. Heavy blows do
 * not care who they land on, so monsters can be led into hitting each other.
 *
 * `fight` is what engine.js lets this file see and do:
 *   player, monsters, gameOver, guarding, isWalkable, monsterAt, rnd
 *   sees(x, y)                      can the player see this square?
 *   notice, venomproof              what the player is wearing changes these
 *   tell(type, text, details)       say that something happened
 *   wound(monster, damage, text, heavy)   hurt the player
 *   bruise(monster, other, damage)  hurt another monster by mistake
 * ---------------------------------------------------------------------- */

const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const SPEAR_RANGE = 5;
const SNAKE_WAKES = 3;
const VENOM = 3; // turns

// Deeper down you meet older and meaner ones of the same five kinds. Without
// this you, and what you find to wear, outgrow the dungeon by the seventh floor.
export function seasoned(type, depth) {
  const years = Math.max(0, depth - type.minDepth);
  return { ...type, hp: Math.round(type.hp * (1 + years * 0.3)), atk: type.atk + Math.floor(years / 1.75) };
}

const beside = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

/* --- One turn for everything that is not you ------------------------------- */

export function monstersAct(fight) {
  for (const m of [...fight.monsters]) {
    if (fight.gameOver) return;
    if (m.hp <= 0) continue; // something else got it first
    if (m.stagger) {
      m.stagger--;
      continue;
    }
    if (m.intent) {
      const { intent } = m;
      m.intent = null;
      BLOWS[intent.kind](fight, m, intent);
      continue;
    }
    if (Math.abs(m.x - fight.player.x) + Math.abs(m.y - fight.player.y) > fight.notice) continue;
    HABITS[m.ch](fight, m);
  }
}

const HABITS = {
  r(fight, m) {
    if (!beside(m, fight.player)) return approach(fight, m);
    const pack = fight.monsters.some((o) => o !== m && o.ch === "r" && o.hp > 0 && beside(o, fight.player));
    const damage = fight.rnd(1, m.atk) + (pack ? 1 : 0);
    fight.wound(m, damage, pack ? "The rats close in, and one bites you" : "The rat bites you");
  },

  s(fight, m) {
    const { player } = fight;
    if (beside(m, player)) {
      m.tired = !m.tired;
      if (!m.tired) return;
      if (fight.wound(m, fight.rnd(1, m.atk), "The snake bites you") && !fight.gameOver && !fight.venomproof) {
        player.poison = VENOM;
        fight.tell("venom", "Its venom is in you.", { monster: m });
      }
    } else if (Math.max(Math.abs(m.x - player.x), Math.abs(m.y - player.y)) <= SNAKE_WAKES) approach(fight, m);
  },

  g(fight, m) {
    if (beside(m, fight.player)) return fight.wound(m, fight.rnd(1, m.atk), "The goblin stabs you");
    // It only has the one spear, and has to go after it.
    const line = !m.tired && lineTo(fight, m);
    m.tired = false;
    if (!line) return approach(fight, m);
    m.intent = { kind: "throw", ...line };
    fight.tell("windup", "The goblin draws back its spear.", { monster: m });
  },

  o(fight, m) {
    if (!beside(m, fight.player)) return approach(fight, m);
    m.intent = { kind: "chop", x: fight.player.x, y: fight.player.y };
    fight.tell("windup", "The orc raises its axe over you.", { monster: m });
  },

  T(fight, m) {
    // Its wounds close whenever you give it a turn's peace.
    if (!m.sore && m.hp < m.maxHp) m.hp++;
    m.sore = false;
    if (beside(m, fight.player)) {
      m.intent = { kind: "sweep" };
      fight.tell("windup", "The troll plants its feet and draws back both arms.", { monster: m });
      return;
    }
    m.tired = !m.tired; // one step for every two of yours
    if (!m.tired) approach(fight, m);
  },
};

/* --- The blows you were warned about --------------------------------------- */

const BLOWS = {
  throw(fight, m, intent) {
    m.tired = true;
    const path = squaresOf(fight, m, intent);
    const at = path.findIndex((c) => isPlayer(fight, c) || fight.monsterAt(c.x, c.y));
    const end = path[at < 0 ? path.length - 1 : at];
    if (end) fight.tell("throw", at < 0 ? "The spear clatters away down the stone." : "The spear flies.", { monster: m, to: end });
    if (at >= 0) land(fight, m, end, fight.rnd(1, m.atk) + 1, "The spear hits you");
  },

  chop(fight, m, intent) {
    const hit = land(fight, m, intent, fight.rnd(m.atk - 1, m.atk * 2), "The axe comes down on you");
    if (!hit) stumble(fight, m, "The axe bites into bare stone, and sticks.");
    else if (hit === "guarded") stumble(fight, m, "The axe glances off, and the orc reels.");
  },

  sweep(fight, m, intent) {
    const hits = squaresOf(fight, m, intent).map((c) => land(fight, m, c, m.atk - 1 + fight.rnd(1, m.atk - 1), "The troll's fists hit you"));
    if (hits.includes("guarded")) stumble(fight, m, "You hold your ground, and the troll staggers.");
    else if (!hits.some(Boolean)) stumble(fight, m, "The troll swings at nothing and staggers.");
  },
};

const isPlayer = ({ player }, c) => c.x === player.x && c.y === player.y;

// Whoever is standing there gets it.
function land(fight, m, spot, damage, text) {
  if (isPlayer(fight, spot)) {
    fight.wound(m, damage, text, true);
    return fight.guarding ? "guarded" : "hit";
  }
  const other = fight.monsterAt(spot.x, spot.y);
  if (!other || other === m) return null;
  fight.bruise(m, other, damage);
  return "hit";
}

function stumble(fight, m, text) {
  if (fight.gameOver || m.hp <= 0) return;
  m.stagger = 1;
  fight.tell("stagger", text, { monster: m });
}

/* --- Where things are, and where they are going ------------------------------ */

// The same plain chase the classic monsters use: straight at you, or failing
// that along one axis. It is easy to lose them round a corner, on purpose.
function approach({ player, isWalkable, monsterAt }, m) {
  const dx = Math.sign(player.x - m.x), dy = Math.sign(player.y - m.y);
  for (const [x, y] of [[m.x + dx, m.y + dy], [m.x + dx, m.y], [m.x, m.y + dy]]) {
    if (!isWalkable(x, y) || monsterAt(x, y) || (x === player.x && y === player.y)) continue;
    m.x = x;
    m.y = y;
    return;
  }
}

// Which way to throw, if there is a clear straight line, and only from where
// the player can see it being done.
function lineTo(fight, m) {
  const { player, sees, monsterAt } = fight;
  const dx = player.x - m.x, dy = player.y - m.y;
  if ((dx && dy && Math.abs(dx) !== Math.abs(dy)) || !sees(m.x, m.y)) return null;
  const line = { dx: Math.sign(dx), dy: Math.sign(dy) };
  for (const c of squaresOf(fight, m, { kind: "throw", ...line })) {
    if (isPlayer(fight, c)) return line;
    if (monsterAt(c.x, c.y)) return null; // not on purpose, anyway
  }
  return null;
}

// Every square a blow is aimed at.
export function squaresOf({ isWalkable }, m, intent = m.intent) {
  if (!intent) return [];
  if (intent.kind === "chop") return [{ x: intent.x, y: intent.y }];
  if (intent.kind === "sweep") return AROUND.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter((c) => isWalkable(c.x, c.y));
  const path = [];
  for (let i = 1; i <= SPEAR_RANGE; i++) {
    const c = { x: m.x + intent.dx * i, y: m.y + intent.dy * i };
    if (!isWalkable(c.x, c.y)) break; // a door, a brazier or a block will stop a spear
    path.push(c);
  }
  return path;
}

// What to do about it, for the margin of the map.
const ADVICE = {
  throw: "Goblin aiming: get off its line, or guard",
  chop: "Axe raised: step off that square, or guard",
  sweep: "Troll about to sweep: back away, or guard",
};
export function fightNotes({ player, monsters, visible }) {
  const near = monsters.filter((m) => visible[m.y][m.x]);
  const notes = [...new Set(near.filter((m) => m.intent).map((m) => ADVICE[m.intent.kind]))];
  const reeling = near.find((m) => m.stagger && beside(m, player));
  if (reeling) notes.push(`The ${reeling.name} is staggered: hit it now for double`);
  if (player.poison) notes.push(`Poisoned: ${player.poison} more turn${player.poison > 1 ? "s" : ""}. Elixir cures it`);
  return notes;
}

// Five monsters can do more in a turn than a phone has room to say. This tells
// the same turn several ways, longest first, for the page to take the first one
// that fits. Your own blow, and anything that is not a fight, is never dropped;
// the marks, the notes and your health still show whatever is.
const MATTERS = { stagger: 1, venom: 2, burn: 3, clash: 3, windup: 4, mend: 5, block: 5, throw: 6, guard: 7 };
export function tellings(events) {
  const full = events.map((e) => e.text).join(" ");
  const hurts = events.filter((e) => e.type === "strike" || e.type === "poison");
  const lost = hurts.reduce((sum, e) => sum + e.damage, 0);
  const swept = events.filter((e) => e.swept);
  const slain = swept.filter((e) => e.killed).length;
  const told = [];
  for (const e of events) {
    if (hurts.includes(e)) {
      if (e === hurts[0]) told.push({ rank: 0, text: hurts.length > 1 ? `You are hurt ${hurts.length} times, for ${lost}.` : e.text });
    } else if (e.swept) {
      if (e === swept[0]) told.push({ rank: 0, text: `The axe catches ${swept.length} more${slain ? `, and slays ${slain}` : ""}.` });
    } else if (!told.some((t) => t.text === e.text)) told.push({ rank: MATTERS[e.type] ?? 0, text: e.text });
  }
  const shorter = [];
  for (let most = 7; most >= 0; most--) {
    const text = told.filter((t) => t.rank <= most).map((t) => t.text).join(" ");
    if (text && text !== shorter.at(-1)) shorter.push(text);
  }
  return [full, ...shorter];
}

/* --- Is this really part of a save? ------------------------------------------ */

const isStep = (v) => v === -1 || v === 0 || v === 1;
const isMaybeFlag = (v) => v === undefined || typeof v === "boolean";
export function isTemper(m, onMap) {
  const i = m.intent;
  return isMaybeFlag(m.sore) && isMaybeFlag(m.tired) && [undefined, 0, 1, 2].includes(m.stagger) &&
    (i === undefined || i === null || i.kind === "sweep" || (i.kind === "chop" && onMap(i)) ||
      (i.kind === "throw" && isStep(i.dx) && isStep(i.dy) && Boolean(i.dx || i.dy)));
}
export const isPoison = (v) => v === undefined || (Number.isInteger(v) && v >= 0 && v <= VENOM);

/* ------------------------------------------------------------------------
 * Crawlspace: what an Expedition lets you carry.
 *
 * Nothing in here is simply better than what you had. Every weapon, coat and
 * relic changes how you ought to fight, and most of them take something away,
 * so the question is never "which number is bigger" but "how do I want to do
 * this?". You wear one of each, and carry six other things at the most.
 *
 * Each floor sets out three plinths, with a weapon, a coat and a relic on them,
 * and lets you leave with one. The top half says what everything is; the bottom
 * half is the satchel itself. engine.js applies the effects, turn by turn.
 * ---------------------------------------------------------------------- */
import RogueDungeon from "../../../assets/js/rogue-dungeon.js";

export const SLOTS = ["weapon", "armour", "relic"];
export const ROOM = 6; // different things in the satchel, not counting what you wear

// `deal` is what a plinth tells you and what the satchel shows, so it has to
// say everything there is to know, in a line that fits a phone.
export const GEAR = {
  spear: { slot: "weapon", name: "long spear", deal: "Strikes from two squares away, before most things can reach you." },
  maul: { slot: "weapon", name: "stone maul", deal: "Hits for 2 more, but takes both hands: no guarding." },
  dagger: { slot: "weapon", name: "thief's dagger", deal: "Four times the damage, not double, on anything staggered." },
  axe: { slot: "weapon", name: "reaping axe", deal: "Hits for 1 more, and hits everything beside you at once." },

  snakeskin: { slot: "armour", name: "snakeskin coat", deal: "Venom cannot get into you." },
  cloak: { slot: "armour", name: "shadow cloak", deal: "Monsters only notice you from four steps away." },
  plate: { slot: "armour", name: "iron plate", deal: "Blows do 1 less, but its noise wakes monsters from far off." },
  tower: { slot: "armour", name: "tower shield", deal: "A raised guard stops everything, not just half." },

  ruby: { slot: "relic", name: "blood ruby", deal: "Each monster you slay mends 1 wound." },
  ember: { slot: "relic", name: "ember heart", deal: "Heavy blows that meet your guard burn whoever struck them." },
  tooth: { slot: "relic", name: "wolf's tooth", deal: "Your first hit on an unhurt monster does 2 more." },
  hourglass: { slot: "relic", name: "cracked hourglass", deal: "Once a floor, it undoes the blow that would kill you, and mends 6." },
  dowser: { slot: "relic", name: "dowsing stone", deal: "Your map shows every monster and treasure on the floor." },
};
export const GOODS = {
  knife: { name: "throwing knife", many: "throwing knives", deal: "Hits the nearest monster you can see, for 2 more than a blow." },
  powder: { name: "flash powder", many: "flash powders", deal: "Staggers every monster you can see." },
  chalk: { name: "homeward chalk", many: "homeward chalks", deal: "Takes you back to where you came in." },
};
// What you have when you have nothing. They weigh nothing and are never lost.
export const PLAIN = {
  weapon: { name: "old sword", deal: "It has no tricks, and no faults." },
  armour: { name: "travelling coat", deal: "Keeps the draught out." },
  relic: { name: "no relic", deal: "Some floors keep one on a plinth." },
};

const known = (list, id) => typeof id === "string" && Object.hasOwn(list, id);
export const isGear = (id) => known(GEAR, id);
export const isThing = (id) => isGear(id) || known(GOODS, id);
export const thing = (id) => GEAR[id] ?? GOODS[id];
export const nameOf = (id, n = 1) => (n > 1 ? `${n} ${thing(id).many}` : thing(id).name);

// The three things on a floor's plinths. Dealt from a deck shuffled by the
// dungeon's name, so nothing comes round again until you have been offered
// everything, and a shared dungeon offers everybody the same.
export function offerOn(seed, depth) {
  return SLOTS.map((slot) => {
    const random = RogueDungeon.mulberry32(RogueDungeon.toSeed(`plinths ${slot} ${seed}`));
    const deck = Object.keys(GEAR).filter((id) => GEAR[id].slot === slot);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck[(depth - 1) % deck.length];
  });
}

/* --- The satchel ------------------------------------------------------------ */

const NOTHING = { weapon: null, armour: null, relic: null };
// Runs saved before there was a satchel get an empty one.
export function giveSatchel(player) {
  player.worn ??= { ...NOTHING };
  player.pack ??= [];
}
export const wornBy = (player) => player.worn ?? NOTHING;
export const owns = ({ worn, pack }, id) => worn[thing(id).slot] === id || pack.some((e) => e.id === id);
export const hasRoomFor = ({ pack }, id) => pack.length < ROOM || (!isGear(id) && pack.some((e) => e.id === id));

export function stow({ pack }, id, n = 1) {
  const entry = pack.find((e) => e.id === id);
  if (entry) entry.n += n;
  else pack.push({ id, n });
}
export function takeOut(player, id, n = 1) {
  const entry = player.pack.find((e) => e.id === id);
  entry.n -= n;
  if (!entry.n) player.pack = player.pack.filter((e) => e !== entry);
}
// Swap it with whatever you had on, which goes where this came from.
export function wear(player, id) {
  const { slot } = GEAR[id];
  const at = player.pack.findIndex((e) => e.id === id);
  const old = player.worn[slot];
  if (at >= 0) player.pack.splice(at, 1, ...(old ? [{ id: old, n: 1 }] : []));
  player.worn[slot] = id;
}

/* --- What it does in a fight -------------------------------------------------- */

// How hard one blow lands, from what the dice said.
export function blowOf(player, target, roll) {
  const { weapon, relic } = wornBy(player);
  let damage = roll;
  if (weapon === "maul") damage += 2;
  if (weapon === "axe") damage++;
  const times = target.stagger ? (weapon === "dagger" ? 4 : 2) : 1;
  const first = relic === "tooth" && target.hp >= target.maxHp;
  if (first) damage += 2;
  return { damage: damage * times, times, first };
}

// How much of a blow gets to you.
export function throughArmour(player, damage, guarding) {
  const { armour } = wornBy(player);
  if (guarding && armour === "tower") return 0;
  const through = guarding ? Math.floor(damage / 2) : damage;
  return armour === "plate" && through > 1 ? through - 1 : through;
}

const NOTICE = 9; // steps away, as in the classic dungeon
export const noticedFrom = (player) => ({ cloak: 4, plate: 16 })[wornBy(player).armour] ?? NOTICE;

/* --- Is this really part of a save? --------------------------------------------- */

export function isSatchel({ worn, pack, mercy }) {
  if (mercy !== undefined && !Number.isInteger(mercy)) return false;
  if (worn === undefined && pack === undefined) return true;
  return typeof worn === "object" && worn !== null && Array.isArray(pack) && pack.length <= ROOM &&
    SLOTS.every((slot) => worn[slot] === null || (isGear(worn[slot]) && GEAR[worn[slot]].slot === slot)) &&
    pack.every((e) => isThing(e?.id) && Number.isInteger(e.n) && e.n >= 1 && e.n <= (isGear(e.id) ? 1 : 999)) &&
    new Set([...pack.map((e) => e.id), ...SLOTS.map((s) => worn[s]).filter(Boolean)]).size === pack.length + SLOTS.filter((s) => worn[s]).length;
}

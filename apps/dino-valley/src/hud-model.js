/*
 * hud-model — what the interface should say, worked out without a page.
 * Everything here is a plain function so tests/dino-valley-ui.test.mjs can check it.
 */

/** What each animal's name means, shown on its tablet. */
export const FIELD_GUIDE = {
  triceratops: { name: 'Triceratops', note: '“three-horned face”' },
  parasaurolophus: { name: 'Parasaurolophus', note: '“near crested lizard”' },
  stegosaurus: { name: 'Stegosaurus', note: '“roofed lizard”' },
  apatosaurus: { name: 'Apatosaurus', note: '“deceptive lizard”' },
  velociraptor: { name: 'Velociraptor', note: '“swift thief”' },
  trex: { name: 'Tyrannosaurus rex', note: '“tyrant lizard king”' },
};

const PROPS = {
  log: { name: 'Fallen log', action: 'Break up for wood' },
  amber: { name: 'Amber', note: 'fossil tree resin', action: 'Pry it loose' },
  fern: { name: 'Ferns', action: 'Gather' },
  egg: { name: 'Fossil clutch', action: 'Examine' },
  firepit: { name: 'Firepit', action: 'Rest until morning' },
  hide: { name: 'Feeding hide', action: 'Settle your triceratops' },
};

export function describeProp(type) {
  return PROPS[type] ?? null;
}

export function describeCreature(creature, trikeName = null) {
  const guide = FIELD_GUIDE[creature.kind];
  if (!guide) return null;
  const card = { ...guide, portrait: creature.kind, action: '', trust: null, danger: false };

  switch (creature.kind) {
    case 'triceratops':
      if (creature.tamed) {
        card.name = trikeName ?? guide.name;
        card.action = 'Say hello';
      } else {
        card.note = `${creature.frill} frill · ${guide.note}`;
        card.action = 'Offer ferns';
        card.trust = Math.round(creature.trust);
      }
      break;
    case 'apatosaurus':
      card.action = 'Gather what it knocks loose';
      break;
    case 'parasaurolophus':
      card.danger = creature.calling > 0;
      card.action = card.danger ? 'Listen to its warning call' : 'Watch it';
      break;
    case 'stegosaurus':
      card.action = 'Watch it, but keep back';
      break;
    case 'velociraptor':
      card.danger = true;
      card.action = 'Shout and drive it off';
      break;
    default:
      card.danger = true;
      card.passive = true; // nothing to press: the advice is the whole message
      card.action = 'Do not stand there. Run!';
  }
  return card;
}

export const COUNTED = ['wood', 'amber', 'ferns', 'eggs'];
export const GEAR = ['yoke', 'reins'];

export function holdings(game) {
  return {
    wood: game.wood,
    amber: game.amber,
    ferns: game.ferns,
    eggs: game.eggs,
    yoke: Boolean(game.yoke),
    reins: Boolean(game.reins),
  };
}

/** What changed in the pack: [{ key, by }], where gear counts as 1. */
export function packChanges(before, after) {
  return [...COUNTED, ...GEAR]
    .map((key) => ({ key, by: Number(after[key]) - Number(before[key]) }))
    .filter((change) => change.by !== 0);
}

/** "wood:20" → can the pack cover it? */
export function covers(cost, pack) {
  const [resource, amount] = cost.split(':');
  return pack[resource] >= Number(amount);
}

/** `turn` runs 0 → 1 over a day, with sunrise at 0 and sunset at 0.5. */
export function timeOfDay(turn) {
  if (turn >= 0.5) return 'night';
  if (turn < 0.17) return 'morning';
  return turn < 0.36 ? 'midday' : 'evening';
}

const TREMOR_REACH = 230;

/** How hard the ground shakes, 0 to 1. A rex standing still shakes nothing. */
export function tremor(distance, moving) {
  if (!moving || !(distance < TREMOR_REACH)) return 0;
  return Math.min(1, (TREMOR_REACH - distance) / (TREMOR_REACH - 40));
}

export function tremorLabel(strength) {
  if (strength <= 0) return 'Still water';
  if (strength < 0.4) return 'Faint tremors';
  return strength < 0.75 ? 'Heavy footsteps' : 'It is close!';
}

/** Stick offset (−1…1 each way) → the movement keys it stands for. */
export function stickKeys(x, y) {
  const codes = [];
  if (Math.hypot(x, y) < 0.28) return codes;
  const angle = Math.atan2(y, x);
  const toward = (target) => Math.cos(angle - target) > 0.383; // within 67.5°, so diagonals press two
  if (toward(-Math.PI / 2)) codes.push('KeyW');
  if (toward(Math.PI / 2)) codes.push('KeyS');
  if (toward(Math.PI)) codes.push('KeyA');
  if (toward(0)) codes.push('KeyD');
  return codes;
}

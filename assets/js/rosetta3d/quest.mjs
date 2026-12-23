/* rosetta3d/quest.mjs: health, the bag and goals in order, as data (pure: no DOM or Three.js). game.mjs plays it, quest-editor.mjs edits it.
 *
 * In a scene file:
 *   health: { hearts, fall, safe, lose }     missing: the player cannot be hurt
 *     fall: a heart for every this many metres fallen (0: falls are harmless). Falling out of the level always costs one.
 *     safe: seconds after a hit when nothing hurts, so one mistake is one heart
 *     lose: with no hearts left, 'checkpoint' (go back there, keep everything) or 'restart' (the level begins again)
 *   items: [{ id, name, icon }]              what the bag can hold; rules give, take and test them
 *   zones: a goal may also have
 *     after: another goal's id               hidden, and cannot be reached, until that one is finished
 *     bonus: true                            not needed to finish the level
 *     by: '@count', count: { var, value }    finished when a variable gets that high ("Coins 3 of 5")
 * A checkpoint is not a kind of thing: any rule can save the player's place with the step { type: 'checkpoint', zone }.
 */
export const MAX_HEARTS = 10, MAX_ITEMS = 12, MOST = 99;
export const HEALTH = { hearts: 3, fall: 6, safe: 1.5, lose: 'checkpoint' };
export const LOSE = { checkpoint: 'Back to the checkpoint', restart: 'Start the level again' };
/* The pictures an item can have, each with its name for screen readers. */
export const ICONS = { '🎒': 'bag', '🔑': 'key', '🗝️': 'old key', '💎': 'gem', '👑': 'crown', '🏆': 'cup', '🍎': 'apple', '🍞': 'bread', '🧀': 'cheese', '🍄': 'mushroom', '🌸': 'flower', '🌾': 'grain', '🪵': 'wood', '🪨': 'stone', '🧪': 'potion', '📜': 'scroll', '🗺️': 'map', '📖': 'book', '🔦': 'torch', '🪢': 'rope', '⚙️': 'gear', '🔋': 'battery', '🧲': 'magnet', '🪶': 'feather' };

const within = (v, lo, hi, usual) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : usual);
export function checkHealth(h) {
  return { hearts: Math.round(within(h.hearts, 1, MAX_HEARTS, HEALTH.hearts)), fall: within(h.fall, 0, 100, HEALTH.fall), safe: within(h.safe, 0.5, 10, HEALTH.safe), lose: h.lose === 'restart' ? 'restart' : 'checkpoint' };
}
export function checkItems(list) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > MAX_ITEMS) throw new Error(`A level holds ${MAX_ITEMS} kinds of item.`);
  const ids = new Set();
  return list.map((t) => {
    const id = String(t?.id ?? ''); if (!id || ids.has(id)) throw new Error(`Every item needs its own id (problem: "${id}").`);
    ids.add(id); return { id, name: String(t.name || id).slice(0, 24), icon: typeof t.icon === 'string' && Object.hasOwn(ICONS, t.icon) ? t.icon : '🎒' };
  });
}
/* The extra fields of one goal, clean. */
export const checkGoal = (z) => ({
  ...(z.by === '@count' && { by: '@count', count: { var: String(z.count?.var ?? '').slice(0, 60), value: within(z.count?.value, -1e6, 1e6, 1) } }),
  ...(typeof z.after === 'string' && z.after && { after: z.after.slice(0, 120) }), ...(z.bonus === true && { bonus: true }),
});
/* Would making `id` wait for `after` have it wait for itself? */
export function loops(zones, id, after) {
  const seen = new Set([id]); let at = after;
  while (at) { if (seen.has(at)) return true; seen.add(at); at = zones.find((z) => z.id === at)?.after; }
  return false;
}
/* Takes out what points at a goal or variable that is gone. Untouched goals stay the same objects. */
export function mendGoals(zones, vars = []) {
  let same = true;
  const out = zones.map((z) => {
    const next = zones.find((o) => o.id === z.after), bad = z.after && (z.area || !next || next.area || loops(zones, z.id, z.after)), lost = z.count && (z.by !== '@count' || z.area), blank = z.count?.var && !vars.some((v) => v.id === z.count.var), extra = z.area && z.bonus;
    if (!bad && !lost && !blank && !extra) return z;
    same = false; const { after, count, bonus, ...rest } = z;
    return { ...rest, ...(after && !bad && { after }), ...(count && !lost && { count: blank ? { ...count, var: '' } : count }), ...(bonus && !extra && { bonus }) };
  });
  return same ? zones : out;
}
export const isOpen = (zone, finished) => !zone.after || finished.has(zone.after);
/* "1:05", or "12 s" for less than a minute. */
export const clock = (seconds) => { const s = Math.max(0, Math.round(seconds)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

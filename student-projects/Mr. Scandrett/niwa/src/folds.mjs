/* folds.mjs: seven traditional origami models as simple folds (pure). The folding itself is the site's paper engine
 * (assets/js/lessons/origami/paper.mjs); this adds folding only some of the layers, which the helmet and cup need.
 * The sheet is drawn as a diamond, corners at R from the middle. Places are in units of R: (0, 1) is the top corner. */
import { commit, cross, flipPanels, foldPanels, sheet } from '../../../../assets/js/lessons/origami/paper.mjs';

export const R = 7.5 * Math.SQRT2;
const H = Math.SQRT1_2, turn = ([u, v]) => [(u * H + v * H) * R, (-u * H + v * H) * R];       // diamond → the engine's upright square
export const upright = ([x, y, z = 0]) => [(x * H - y * H), (x * H + y * H), z];                // and back, for drawing
/* Every model starts with the plain side up, so the colour ends up outside. */
/* A fold along a–b. `move` is any place on the part that lifts. `layers`: which sheets, counted from the top (0) or the bottom (-1). */
const fold = (text, a, b, move, more = {}) => { const A = turn(a), B = turn(b); return { text, a: A, b: B, side: cross(turn(move), A, B) > 0 ? 1 : -1, direction: 'valley', ...more }; };
const q = Math.SQRT2 - 1;   // 0.4142: where the cup's corners land

export const MODELS = {
  kabuto: { name: 'Kabuto', jp: '兜', en: 'Samurai helmet', color: '#9e2b25', about: 'Children fold newspaper kabuto for Children’s Day on May 5, as a wish for strength. Use a 50 cm square for one you can wear.', steps: [
    fold('Fold the top corner down to the bottom corner.', [-1, 0], [1, 0], [0, 1]),
    fold('Fold the left corner down to the bottom point.', [0, 0], [-0.5, -0.5], [-1, 0]),
    fold('Fold the right corner down to match.', [0, 0], [0.5, -0.5], [1, 0]),
    fold('Lift both loose points up to the top.', [-0.6, -0.5], [0.6, -0.5], [0, -1], { layers: [0, 1, 2, 3] }),
    fold('Swing the left point out to make a horn.', [0, -0.5], [-0.17, -0.2], [0, 0], { layers: [0, 1] }),
    fold('Swing the right point out the same way.', [0, -0.5], [0.17, -0.2], [0, 0], { layers: [4, 5] }),
    fold('Fold the front layer’s bottom corner up over the horns.', [-1, -0.58], [1, -0.58], [0, -1], { layers: [-2] }),
    fold('Fold the front edge up once more for the brim.', [-1, -0.5], [1, -0.5], [0, -0.55], { layers: [-2, 0] }),
    fold('Turn the back corner up behind. Open the bottom: a helmet.', [-1, -0.5], [1, -0.5], [0, -1], { layers: [-1], direction: 'mountain' }),
  ] },
  inu: { name: 'Inu', jp: '犬', en: 'Dog', color: '#b98a4e', face: 'dog', about: 'One of the first models Japanese kindergartners learn. Draw your own eyes and nose.', steps: [
    fold('Fold the top corner down to the bottom corner.', [-1, 0], [1, 0], [0, 1]),
    fold('Fold the left corner down for an ear.', [-0.36, 0], [-0.62, -0.38], [-1, 0]),
    fold('Fold the right corner down for the other ear.', [0.36, 0], [0.62, -0.38], [1, 0]),
    fold('Fold the tip of the chin behind.', [-1, -0.8], [1, -0.8], [0, -1], { direction: 'mountain' }),
  ] },
  koppu: { name: 'Koppu', jp: 'コップ', en: 'Paper cup', color: '#2e6e8e', about: 'It really holds water for a few minutes. Use clean, uncoated paper.', steps: [
    fold('Fold the bottom corner up to the top corner.', [-1, 0], [1, 0], [0, -1]),
    fold('Bring the left corner across to the right edge, so the top of the flap is level.', ...bisect([-1, 0], [q, 1 - q]), [-1, 0]),
    fold('Bring the right corner across to the left edge.', ...bisect([1, 0], [-q, 1 - q]), [1, 0]),
    fold('Fold the front layer of the top point down over the flaps.', [-1, 1 - q], [1, 1 - q], [0, 1], { layers: ['front'] }),
    fold('Fold the back layer down behind. Open the middle: a cup.', [-1, 1 - q], [1, 1 - q], [0, 1], { layers: [-1], direction: 'mountain' }),
  ] },
  fuji: { name: 'Fujisan', jp: '富士山', en: 'Mount Fuji', color: '#2f6f8f', about: 'The snow is the plain side of the paper. Seeing Fuji in your first dream of the year is said to be the best luck there is.', steps: [
    fold('Fold the bottom corner up to the top corner.', [-1, 0], [1, 0], [0, -1]),
    fold('Fold the front layer’s tip down, so the plain side shows as snow.', [-1, 0.56], [1, 0.56], [0, 1], { layers: [0] }),
    fold('Fold the back layer’s tip behind, for a flat summit.', [-1, 0.74], [1, 0.74], [0, 1], { layers: [-1], direction: 'mountain' }),
  ] },
  chu: { name: 'Chūrippu', jp: 'チューリップ', en: 'Tulip', color: '#d8432e', about: 'Tulips came to Japan in the 1800s, and every kindergarten still sings about them. Tape yours to a green straw.', steps: [
    fold('Fold the bottom corner up to the top corner.', [-1, 0], [1, 0], [0, -1]),
    fold('Fold the left corner up for a petal.', [-0.15, 0], [-0.673, 0.327], [-1, 0]),
    fold('Fold the right corner up for the last petal.', [0.15, 0], [0.673, 0.327], [1, 0]),
  ] },
  neko: { name: 'Neko', jp: '猫', en: 'Cat', color: '#e9a23b', face: 'cat', about: 'Shops keep a beckoning cat, maneki-neko, by the door to call customers in. This one only judges them.', steps: [
    fold('Fold the bottom corner up to the top corner.', [-1, 0], [1, 0], [0, -1]),
    fold('Fold the top corner behind.', [-1, 0.5], [1, 0.5], [0, 1], { direction: 'mountain' }),
    fold('Fold the left corner up behind, for an ear.', [-0.25, 0], [-0.671, 0.329], [-1, 0], { direction: 'mountain' }),
    fold('Fold the right corner up behind, for the other ear.', [0.25, 0], [0.671, 0.329], [1, 0], { direction: 'mountain' }),
  ] },
  semi: { name: 'Semi', jp: '蝉', en: 'Cicada', color: '#8fae5d', about: 'Cicadas are the sound of a Japanese summer. Children look for the shells they leave on the trees.', steps: [
    fold('Fold the bottom corner up to the top corner.', [-1, 0], [1, 0], [0, -1]),
    fold('Fold the left corner up to the top point.', [0, 0], [-0.5, 0.5], [-1, 0]),
    fold('Fold the right corner up to match.', [0, 0], [0.5, 0.5], [1, 0]),
    fold('Fold the left point down and out, for a wing.', [-0.5, 0.5], [0, 0.25], [0, 1], { layers: [2, 3] }),
    fold('Fold the right point down and out the same way.', [0.5, 0.5], [0, 0.25], [0, 1], { layers: [2, 3] }),
    fold('Fold the front layer of the top point down.', [-1, 0.56], [1, 0.56], [0, 1], { layers: [-2] }),
    fold('Fold the back layer down too, a little higher. That is the head.', [-1, 0.68], [1, 0.68], [0, 1], { layers: [-1] }),
  ] },
};
function bisect([ax, ay], [bx, by]) { const m = [(ax + bx) / 2, (ay + by) / 2], d = [-(by - ay), bx - ax]; return [[m[0] - d[0], m[1] - d[1]], [m[0] + d[0], m[1] + d[1]]]; }

/* Folds `panels` (bottom sheet first) by `angle` degrees. At 180 it can be made `flat`: corners in the plane again, ready for the next step. */
export function bend(panels, f, angle = 180, flat = false) {
  const n = panels.length;
  const picked = f.layers ? new Set(f.layers.map((l) => (l === 'front' ? 1 : l < 0 ? -l - 1 : n - 1 - l))) : new Set(panels.keys());
  const still = [], moved = [];
  panels.forEach((panel, i) => {
    if (!picked.has(i)) { still.push(panel); return; }
    const posed = foldPanels([panel], f, angle), made = flat ? commit([panel], f) : posed;
    posed.forEach((p, k) => (p.moving ? moved : still).push(made[k]));
  });
  moved.reverse();
  return f.direction === 'mountain' ? [...moved, ...still] : [...still, ...moved];
}
export function after(model, count) { let p = sheet(); for (const f of MODELS[model].steps.slice(0, count)) p = bend(p, f, 180, true); return p; }
/* The dashed line to fold on: only the part that crosses the paper that moves. */
export function crease(panels, f) {
  const d = [f.b[0] - f.a[0], f.b[1] - f.a[1]], l2 = d[0] ** 2 + d[1] ** 2; let lo = Infinity, hi = -Infinity;
  for (const p of bend(panels, f, 0)) for (const v of p.moving ? p.points : []) if (Math.abs(cross(v, f.a, f.b)) < 1e-3 * Math.sqrt(l2)) { const t = ((v[0] - f.a[0]) * d[0] + (v[1] - f.a[1]) * d[1]) / l2; lo = Math.min(lo, t); hi = Math.max(hi, t); }
  return hi > lo ? [lo, hi].map((t) => [f.a[0] + d[0] * t, f.a[1] + d[1] * t]) : null;
}
export { flipPanels, sheet };

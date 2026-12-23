/* transformations-core.mjs — pure coordinate-plane transformation math.
 * Zero DOM dependencies so Node tests and the browser studio share one source of truth. */

export const PRESET_SHAPES = {
  flag: {
    label: 'Signal Flag',
    points: [
      { label: 'A', x: 1, y: 1 },
      { label: 'B', x: 1, y: 5 },
      { label: 'C', x: 4, y: 4 },
      { label: 'D', x: 2, y: 3 },
      { label: 'E', x: 2, y: 1 },
    ],
  },
  triangle: {
    label: 'Scalene Triangle',
    points: [
      { label: 'A', x: 1, y: 1 },
      { label: 'B', x: 5, y: 1 },
      { label: 'C', x: 2, y: 4 },
    ],
  },
  arrow: {
    label: 'Pointer',
    points: [
      { label: 'A', x: 1, y: 2 },
      { label: 'B', x: 3, y: 2 },
      { label: 'C', x: 3, y: 4 },
      { label: 'D', x: 5, y: 1 },
      { label: 'E', x: 2, y: 0 },
    ],
  },
};

export const CHALLENGES = [
  {
    id: 'slide-quad3',
    shape: 'triangle',
    label: '1. Slide into Quadrant III',
    hint: 'Translate so A(1, 1) lands at A′(−5, −4).',
    steps: [{ type: 'translate', dx: -6, dy: -5 }],
  },
  {
    id: 'mirror-y',
    shape: 'flag',
    label: '2. Mirror across the y-axis',
    hint: 'Reflect the flag across x = 0 so (x, y) → (−x, y).',
    steps: [{ type: 'reflect', axis: 'y' }],
  },
  {
    id: 'turn-90',
    shape: 'flag',
    label: '3. Quarter turn counter-clockwise',
    hint: 'Rotate 90° CCW around the origin: (x, y) → (−y, x).',
    steps: [{ type: 'rotate', deg: 90 }],
  },
  {
    id: 'dilate-double',
    shape: 'triangle',
    label: '4. Double every side length',
    hint: 'Dilate from the origin with scale factor k = 2 (quadruples area).',
    steps: [{ type: 'dilate', k: 2 }],
  },
  {
    id: 'glide-flip',
    shape: 'arrow',
    label: '5. Chain: Reflect x-axis, then slide +1 right',
    hint: 'Use Chain mode: Step 1 reflect over x-axis, Step 2 translate dx = 1, dy = 0.',
    steps: [{ type: 'reflect', axis: 'x' }, { type: 'translate', dx: 1, dy: 0 }],
  },
];

const roundCoord = (v) => {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
};

export function transformPoint(pt, step) {
  const x = pt.x, y = pt.y;
  let nx = x, ny = y;
  if (step.type === 'translate') {
    nx = x + Number(step.dx || 0);
    ny = y + Number(step.dy || 0);
  } else if (step.type === 'reflect') {
    if (step.axis === 'x') { nx = x; ny = -y; }
    else if (step.axis === 'y') { nx = -x; ny = y; }
    else if (step.axis === 'y=x') { nx = y; ny = x; }
    else if (step.axis === 'y=-x') { nx = -y; ny = -x; }
  } else if (step.type === 'rotate') {
    const rad = (Number(step.deg || 0) * Math.PI) / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    nx = x * c - y * s;
    ny = x * s + y * c;
  } else if (step.type === 'dilate') {
    const k = Number(step.k ?? 1);
    nx = x * k;
    ny = y * k;
  }
  return { label: pt.label, x: roundCoord(nx), y: roundCoord(ny) };
}

export function applyTransform(points, step) {
  return points.map((p) => transformPoint(p, step));
}

export function applyPipeline(points, steps) {
  let current = points.map((p) => ({ ...p }));
  const stages = [];
  for (const step of steps) {
    current = applyTransform(current, step);
    stages.push(current);
  }
  return { result: current, stages };
}

export function describeStepRule(step) {
  if (!step) return '(x, y)';
  if (step.type === 'translate') {
    const dx = Number(step.dx || 0), dy = Number(step.dy || 0);
    const sx = dx === 0 ? 'x' : dx > 0 ? `x + ${dx}` : `x − ${Math.abs(dx)}`;
    const sy = dy === 0 ? 'y' : dy > 0 ? `y + ${dy}` : `y − ${Math.abs(dy)}`;
    return `(x, y) → (${sx}, ${sy})`;
  }
  if (step.type === 'reflect') {
    if (step.axis === 'x') return '(x, y) → (x, −y)';
    if (step.axis === 'y') return '(x, y) → (−x, y)';
    if (step.axis === 'y=x') return '(x, y) → (y, x)';
    return '(x, y) → (−y, −x)';
  }
  if (step.type === 'rotate') {
    const deg = ((Number(step.deg || 0) % 360) + 360) % 360;
    if (deg === 90) return '(x, y) → (−y, x)';
    if (deg === 180) return '(x, y) → (−x, −y)';
    if (deg === 270) return '(x, y) → (y, −x)';
    if (deg === 0) return '(x, y) → (x, y)';
    return `Rotate ${deg}° CCW around (0, 0)`;
  }
  if (step.type === 'dilate') {
    const k = Number(step.k ?? 1);
    return `(x, y) → (${k}x, ${k}y)`;
  }
  return '(x, y)';
}

export function measureShape(points) {
  const n = points.length;
  let signed2 = 0;
  let perimeter = 0;
  const sideLengths = [];
  for (let i = 0; i < n; i++) {
    const a = points[i], b = points[(i + 1) % n];
    signed2 += a.x * b.y - b.x * a.y;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    sideLengths.push(roundCoord(len));
    perimeter += len;
  }
  return {
    sideLengths,
    perimeter: roundCoord(perimeter),
    area: roundCoord(Math.abs(signed2) / 2),
    signedArea: roundCoord(signed2 / 2),
    orientation: signed2 >= 0 ? 'CCW' : 'CW',
  };
}

export function classifyRelation(orig, transformed) {
  const m0 = measureShape(orig);
  const m1 = measureShape(transformed);
  const scaleFactor = m0.perimeter > 1e-6 ? roundCoord(m1.perimeter / m0.perimeter) : 1;
  const areaRatio = m0.area > 1e-6 ? roundCoord(m1.area / m0.area) : 1;
  const congruent = Math.abs(scaleFactor - 1) < 1e-3;
  return {
    kind: congruent ? 'congruent' : 'similar',
    label: congruent ? 'Congruent (Rigid Motion)' : `Similar (Scale k = ${scaleFactor})`,
    scaleFactor,
    areaRatio,
    orientationFlipped: m0.orientation !== m1.orientation,
    before: m0,
    after: m1,
  };
}

export function shapesMatch(a, b, eps = 0.08) {
  if (!a || !b || a.length !== b.length) return false;
  return a.every((pt, i) => Math.hypot(pt.x - b[i].x, pt.y - b[i].y) <= eps);
}

// Convex paper panels are clipped at a straight hinge, never stretched.
export const sheet = () => [{
  points: [[-7.5, -7.5], [7.5, -7.5], [7.5, 7.5], [-7.5, 7.5]],
  uv: [[-7.5, -7.5], [7.5, -7.5], [7.5, 7.5], [-7.5, 7.5]],
  face: 0,
  creases: []
}];

export const cross = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

function clipWithUv(points, uv, a, b, side) {
  const uvSrc = uv && uv.length === points.length ? uv : points;
  const outPts = [];
  const outUv = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const up = uvSrc[i];
    const uq = uvSrc[(i + 1) % points.length];
    const d = cross(p, a, b) * side;
    const e = cross(q, a, b) * side;
    if (d >= -1e-8) {
      outPts.push(p);
      outUv.push(up);
    }
    if (d * e < -1e-12) {
      const t = d / (d - e);
      outPts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      outUv.push([up[0] + t * (uq[0] - up[0]), up[1] + t * (uq[1] - up[1])]);
    }
  });
  return { points: outPts, uv: outUv };
}

export function clip(points, a, b, side) {
  return clipWithUv(points, points, a, b, side).points;
}

export const area = p => Math.abs(p.reduce((s, a, i) => {
  const b = p[(i + 1) % p.length];
  return s + a[0] * b[1] - b[0] * a[1];
}, 0) / 2);

export function rotate(p, fold, angle) {
  const [a, b] = [fold.a, fold.b];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len, t = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy;
  const x = a[0] + ux * t, y = a[1] + uy * t;
  const r = angle * Math.PI / 180 * (fold.direction === 'mountain' ? -1 : 1) * fold.side;
  const distance = (p[0] - x) * -uy + (p[1] - y) * ux;
  return [x + (p[0] - x) * Math.cos(r), y + (p[1] - y) * Math.cos(r), distance * Math.sin(r)];
}

function clipSegment(seg, a, b, side) {
  const d0 = cross(seg.a, a, b) * side;
  const d1 = cross(seg.b, a, b) * side;
  if (d0 < -1e-8 && d1 < -1e-8) return null;
  let pA = [seg.a[0], seg.a[1]];
  let pB = [seg.b[0], seg.b[1]];
  if (d0 * d1 < -1e-12) {
    const t = d0 / (d0 - d1);
    const hit = [seg.a[0] + t * (seg.b[0] - seg.a[0]), seg.a[1] + t * (seg.b[1] - seg.a[1])];
    if (d0 < 0) pA = hit;
    else pB = hit;
  }
  if (Math.hypot(pB[0] - pA[0], pB[1] - pA[1]) < 1e-4) return null;
  return { a: pA, b: pB, direction: seg.direction };
}

function intersectLinePolygon(points, uv, a, b) {
  const uvSrc = uv && uv.length === points.length ? uv : points;
  const hits = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length];
    const up = uvSrc[i], uq = uvSrc[(i + 1) % points.length];
    const d = cross(p, a, b), e = cross(q, a, b);
    if (Math.abs(d) <= 1e-7) {
      hits.push({ p: [p[0], p[1]], uv: [up[0], up[1]] });
    } else if (d * e < -1e-12) {
      const t = d / (d - e);
      hits.push({
        p: [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])],
        uv: [up[0] + t * (uq[0] - up[0]), up[1] + t * (uq[1] - up[1])]
      });
    }
  }
  if (hits.length < 2) return null;
  let best = null, bestDist = 0;
  for (let i = 0; i < hits.length; i++) {
    for (let j = i + 1; j < hits.length; j++) {
      const dist = Math.hypot(hits[j].p[0] - hits[i].p[0], hits[j].p[1] - hits[i].p[1]);
      if (dist > bestDist) {
        bestDist = dist;
        best = { a: hits[i].p, b: hits[j].p, uvA: hits[i].uv, uvB: hits[j].uv };
      }
    }
  }
  return bestDist > 1e-4 ? best : null;
}

const flipDir = d => (d === 'mountain' ? 'valley' : 'mountain');

export function foldPanels(panels, fold, angle = 180) {
  const fixed = [], moving = [];
  panels.forEach(panel => {
    const a = clipWithUv(panel.points, panel.uv, fold.a, fold.b, -fold.side);
    const b = clipWithUv(panel.points, panel.uv, fold.a, fold.b, fold.side);
    const creases = panel.creases || [];
    if (a.points.length >= 3 && area(a.points) > 1e-7) {
      const fixedCreases = creases
        .map(s => clipSegment(s, fold.a, fold.b, -fold.side))
        .filter(Boolean)
        .map(s => ({ a: [s.a[0], s.a[1], 0], b: [s.b[0], s.b[1], 0], direction: s.direction }));
      fixed.push({
        ...panel,
        points: a.points.map(p => [p[0], p[1], 0]),
        uv: a.uv.map(u => [u[0], u[1]]),
        creases: fixedCreases
      });
    }
    if (b.points.length >= 3 && area(b.points) > 1e-7) {
      const movingCreases = creases
        .map(s => clipSegment(s, fold.a, fold.b, fold.side))
        .filter(Boolean)
        .map(s => ({ a: rotate(s.a, fold, angle), b: rotate(s.b, fold, angle), direction: s.direction }));
      moving.push({
        face: panel.face,
        moving: true,
        points: b.points.map(p => rotate(p, fold, angle)),
        uv: b.uv.map(u => [u[0], u[1]]),
        creases: movingCreases
      });
    }
  });
  return fold.direction === 'mountain' ? [...moving.reverse(), ...fixed] : [...fixed, ...moving.reverse()];
}

// A flap turned over is mirrored, so its corners come back clockwise. Re-order them counter-clockwise:
// `face` already records that the paper's other side is up, and the renderer reads winding as the paper's front.
export function commit(panels, fold) {
  return foldPanels(panels, fold).map(p => {
    const points = p.points.map(v => v.slice(0, 2));
    const uv = (p.uv || points).map(u => u.slice(0, 2));
    const creases = (p.creases || []).map(s => ({
      a: s.a.slice(0, 2),
      b: s.b.slice(0, 2),
      direction: p.moving ? flipDir(s.direction) : s.direction
    }));
    const hit = intersectLinePolygon(points, uv, fold.a, fold.b);
    if (hit) creases.push({ a: hit.a, b: hit.b, direction: fold.direction || 'valley' });
    return {
      points: p.moving ? points.reverse() : points,
      uv: p.moving ? uv.reverse() : uv,
      face: p.moving ? 1 - p.face : p.face,
      creases
    };
  });
}

export function creasePanels(panels, fold) {
  return panels.map(panel => {
    const hit = intersectLinePolygon(panel.points, panel.uv, fold.a, fold.b);
    const nextCreases = (panel.creases || []).map(s => ({ a: [...s.a], b: [...s.b], direction: s.direction }));
    if (hit) nextCreases.push({ a: hit.a, b: hit.b, direction: fold.direction || 'valley' });
    return {
      ...panel,
      points: panel.points.map(p => [...p]),
      uv: (panel.uv || panel.points).map(u => [...u]),
      creases: nextCreases
    };
  });
}

export function flipPanels(panels) {
  return [...panels].reverse().map(panel => ({
    points: panel.points.map(p => [-p[0], p[1]]).reverse(),
    uv: (panel.uv || panel.points).map(u => [...u]).reverse(),
    face: 1 - panel.face,
    creases: (panel.creases || []).map(s => ({
      a: [-s.a[0], s.a[1]],
      b: [-s.b[0], s.b[1]],
      direction: flipDir(s.direction)
    }))
  }));
}

function sameSeg(s1, s2) {
  const eq = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3;
  return (eq(s1.a, s2.a) && eq(s1.b, s2.b)) || (eq(s1.a, s2.b) && eq(s1.b, s2.a));
}

export function extractCreasePattern(steps) {
  let panels = sheet();
  const segments = [];
  for (const f of steps) {
    if (f.type === 'flip') {
      panels = flipPanels(panels);
      continue;
    }
    const source = f.layers === 'top' ? panels.slice(-1) : panels;
    for (const panel of source) {
      const hit = intersectLinePolygon(panel.points, panel.uv, f.a, f.b);
      if (hit) {
        const dir = panel.face === 1 ? flipDir(f.direction || 'valley') : (f.direction || 'valley');
        const seg = { a: hit.uvA, b: hit.uvB, direction: dir };
        if (!segments.some(existing => sameSeg(existing, seg) && existing.direction === seg.direction)) {
          segments.push(seg);
        }
      }
    }
    if (f.layers === 'top') {
      const rest = panels.slice(0, -1);
      const last = panels.slice(-1);
      panels = [...rest, ...(f.type === 'crease' ? creasePanels(last, f) : commit(last, f))];
    } else {
      panels = f.type === 'crease' ? creasePanels(panels, f) : commit(panels, f);
    }
  }
  return {
    segments,
    mountains: segments.filter(s => s.direction === 'mountain'),
    valleys: segments.filter(s => s.direction === 'valley')
  };
}

export function validFold(panels, f) {
  if (Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) < .1) return false;
  let positive = 0, negative = 0;
  panels.forEach(p => {
    positive += area(clip(p.points, f.a, f.b, 1));
    negative += area(clip(p.points, f.a, f.b, -1));
  });
  return positive > 1e-5 && negative > 1e-5;
}

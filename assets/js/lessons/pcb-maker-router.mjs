import { DEFAULT_DESIGN_RULES, buildRoutedSegment, expandTraceSegments, getAllPads, pointToSegmentDist, roundMm, segmentToSegmentDist } from './pcb-maker-engine.js';

const onLayer = (p, layer) => !p.smd || layer === (p.side === 'B' ? 'B.Cu' : 'F.Cu');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Clip a segment against an expanded pad in the pad's own coordinate frame.
function hitsPad(a, b, pad, gap) {
  if (pad.shape === 'circle' || pad.shape === 'npth') {
    return pointToSegmentDist(pad.x, pad.y, a.x, a.y, b.x, b.y) < Math.max(pad.w, pad.h, pad.drill || 0) / 2 + gap;
  }
  let lo = 0, hi = 1;
  for (const [x, y, radius] of [[pad.cos, pad.sin, pad.w / 2], [-pad.sin, pad.cos, pad.h / 2]]) {
    const start = (a.x - pad.x) * x + (a.y - pad.y) * y;
    const delta = (b.x - a.x) * x + (b.y - a.y) * y;
    const limit = radius + gap;
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start) >= limit) return false;
      continue;
    }
    const t1 = (-limit - start) / delta, t2 = (limit - start) / delta;
    lo = Math.max(lo, Math.min(t1, t2));
    hi = Math.min(hi, Math.max(t1, t2));
    if (lo > hi) return false;
  }
  return true;
}

export function routeChecker(project, { layer, width, net }) {
  const rules = { ...DEFAULT_DESIGN_RULES, ...project.rules };
  const gap = width / 2 + Number(rules.minClearance) - 1e-7;
  const edge = width / 2 + Number(rules.minEdgeClearance);
  const { width: w, height: h, cornerRadius } = project.board;
  const r = Math.min(w / 2, h / 2, cornerRadius || 0);
  function inside(p) {
    if (!(p.x >= edge && p.x <= w - edge && p.y >= edge && p.y <= h - edge)) return false;
    return Math.hypot(Math.max(0, r - p.x, p.x + r - w), Math.max(0, r - p.y, p.y + r - h)) <= Math.max(0, r - edge);
  }
  const foreign = p => !net || p.net !== net;
  const pads = getAllPads(project).filter(p => onLayer(p, layer) && (foreign(p) || p.shape === 'npth'));
  for (const p of pads) {
    p.cos = Math.cos(p.rot * Math.PI / 180);
    p.sin = Math.sin(p.rot * Math.PI / 180);
  }
  const vias = project.vias.filter(foreign);
  const copper = expandTraceSegments(project).filter(t => t.layer === layer && foreign(t));
  return (a, b) => {
    if (!(width >= rules.minTraceWidth)) return 'Trace is narrower than the board minimum';
    if (!inside(a) || !inside(b)) return 'Board edge clearance';
    for (const p of pads) {
      const d = Math.max(p.w, p.h, p.drill || 0) + gap;
      if (p.x < Math.min(a.x,b.x)-d || p.x > Math.max(a.x,b.x)+d || p.y < Math.min(a.y,b.y)-d || p.y > Math.max(a.y,b.y)+d) continue;
      if (hitsPad(a, b, p, gap)) return 'Keep clear of ' + p.ref + '.' + p.padNum;
    }
    for (const v of vias) {
      if (pointToSegmentDist(v.x, v.y, a.x, a.y, b.x, b.y) < gap + v.outer / 2) return 'Via clearance';
    }
    for (const t of copper) {
      const d = gap + t.width / 2;
      if (Math.max(a.x,b.x)+d < Math.min(t.a.x,t.b.x) || Math.min(a.x,b.x)-d > Math.max(t.a.x,t.b.x) ||
          Math.max(a.y,b.y)+d < Math.min(t.a.y,t.b.y) || Math.min(a.y,b.y)-d > Math.max(t.a.y,t.b.y)) continue;
      if (segmentToSegmentDist(a, b, t.a, t.b) < d) return 'Trace clearance · ' + (t.net || 'unnamed');
    }
    return '';
  };
}

export function checkPath(check, points) {
  for (let i = 1; i < points.length; i++) {
    const issue = check(points[i - 1], points[i]);
    if (issue) return issue;
  }
  return '';
}

// Bounded eight-direction search. Test exact 45° finishes from each grid node
// so both pad centers can be off grid. No board mutation until acceptance.
export function suggestRoute(project, wire, layer, width) {
  const { net } = wire;
  const pads = getAllPads(project).filter(p => p.net === net && onLayer(p, layer) && p.shape !== 'npth');
  const endpoint = (x,y) => pads.some(p => p.x === x && p.y === y);
  if (!endpoint(wire.x1,wire.y1) || !endpoint(wire.x2,wire.y2)) return { error: 'Both pads must be on ' + layer + '. Try the other layer or a via.' };
  const start = { x: wire.x1, y: wire.y1 }, end = { x: wire.x2, y: wire.y2 };
  const check = routeChecker(project, { net, layer, width });
  const error = check(start,start) || check(end,end);
  if (error) return { error };
  const queue = [{ p: start, cost: 0, score: 0 }];
  const seen = new Set();
  const step = .5;
  while (queue.length && seen.size < 2000) {
    const node = queue.pop();
    const key = node.p.x + ':' + node.p.y;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const flip of [false,true]) {
      const finish = buildRoutedSegment(node.p, end, '45', flip);
      if (checkPath(check, finish)) continue;
      const points = finish.slice(1);
      for (let n = node; n; n = n.parent) points.unshift(n.p);
      for (let i = points.length - 2; i > 0; i--) {
        const a = points[i-1], b = points[i], c = points[i+1];
        if (Math.abs(distance(a,b) + distance(b,c) - distance(a,c)) < 1e-8) points.splice(i,1);
      }
      if (points.length > 1 && !checkPath(check, points)) return { points, net, layer, width };
    }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const p = { x: roundMm(node.p.x + dx * step), y: roundMm(node.p.y + dy * step) };
      if (seen.has(p.x + ':' + p.y) || check(node.p,p)) continue;
      const cost = node.cost + distance(node.p,p) + (node.parent && (node.dx !== dx || node.dy !== dy) ? .35 : 0);
      const score = cost + 1.2 * distance(p,end);
      let lo = 0, hi = queue.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (queue[mid].score > score) lo = mid + 1;
        else hi = mid;
      }
      queue.splice(lo,0,{ p, cost, score, parent: node, dx, dy });
    }
  }
  return { error: 'No clear path found. Try another width, move a part or route manually.' };
}

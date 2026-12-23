// The outline of the ink on one staff of one line of music. Marks are placed against it, and staves are set
// apart by it, so nothing has to guess how far another thing reaches. y grows downward from the bottom line.
export function createSkyline(S) {
  const boxes = [], bins = new Map(), size = 2 * S;
  const range = (a, z, fn) => { for (let k = Math.floor(a / size); k <= Math.floor(z / size); k++) fn(k); };
  return {
    boxes,
    add(x0, x1, top, bottom) {
      if (!(x1 >= x0)) [x0, x1] = [x1, x0];
      const box = [x0, x1, Math.min(top, bottom), Math.max(top, bottom)];
      boxes.push(box);
      range(x0, x1, k => (bins.get(k) || bins.set(k, []).get(k)).push(box));
    },
    // The highest (or lowest) ink between two x positions, but never inside the staff itself.
    reach(x0, x1, above) {
      let y = above ? -4 * S : 0;
      range(x0, x1, k => (bins.get(k) || []).forEach(b => { if (b[0] < x1 && b[1] > x0) y = above ? Math.min(y, b[2]) : Math.max(y, b[3]); }));
      return y;
    },
    get top() { return boxes.reduce((y, b) => Math.min(y, b[2]), -4 * S); },
    get bottom() { return boxes.reduce((y, b) => Math.max(y, b[3]), 0); }
  };
}

// How far apart two staves must be for the ink between them to stay clear by `air`.
export function separation(upper, lower, S, air) {
  const size = 1.5 * S, low = new Map(), high = new Map();
  const fill = (map, sky, pick, side) => sky.boxes.forEach(b => {
    for (let k = Math.floor((b[0] - 0.4 * S) / size); k <= Math.floor((b[1] + 0.4 * S) / size); k++) map.set(k, map.has(k) ? pick(map.get(k), b[side]) : b[side]);
  });
  fill(low, upper, Math.max, 3); fill(high, lower, Math.min, 2);
  let need = 4 * S;
  low.forEach((y, k) => { need = Math.max(need, Math.max(0, y) - Math.min(-4 * S, high.has(k) ? high.get(k) : 0)); });
  high.forEach((y, k) => { need = Math.max(need, Math.max(0, low.has(k) ? low.get(k) : 0) - Math.min(-4 * S, y)); });
  return need + air;
}

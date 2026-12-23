/* Stage Mapper: take the white (or any flat) background off a logo so it sits on the title card.
 *
 * The background colour is read from the picture's corners, then flood-filled inward from the
 * edges: only background that touches the border goes clear, so white inside the design (the open
 * book in a school seal, a white star) stays. One soft ring at the cut keeps the edge smooth and
 * takes the white fringe out of it. Pure: works on any { data, width, height } RGBA image. */

/* Returns a new { data, width, height } cropped to what is left, or null if nothing is left. */
export function knockOutBackground(img, { tolerance = 42, soft = 60 } = {}) {
  const { width: w, height: h } = img;
  const src = img.data, data = new Uint8ClampedArray(src);
  const at = (x, y) => (y * w + x) * 4;
  // Background colour: the most common of the four corners (by nearness).
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].map((i) => [src[i], src[i + 1], src[i + 2], src[i + 3]]);
  const diff = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  const bg = corners.map((c) => [c, corners.filter((d) => diff(c, d) <= tolerance).length]).sort((a, b) => b[1] - a[1])[0][0];
  const dist = (i) => (data[i + 3] < 16 ? 0 : Math.max(Math.abs(data[i] - bg[0]), Math.abs(data[i + 1] - bg[1]), Math.abs(data[i + 2] - bg[2])));

  // Flood fill from every border pixel that matches the background.
  const gone = new Uint8Array(w * h), stack = [];
  const push = (x, y) => { const k = y * w + x; if (!gone[k] && dist(k * 4) <= tolerance) { gone[k] = 1; stack.push(k); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop(), x = k % w, y = (k - x) / w;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  for (let k = 0; k < w * h; k++) if (gone[k]) data[k * 4 + 3] = 0;

  // Soften two rings at the cut: partial alpha by distance from the background, colour un-mixed from it.
  for (let ring = 0; ring < 2; ring++) {
    const edge = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (gone[k]) continue;
      if ((x > 0 && gone[k - 1]) || (x < w - 1 && gone[k + 1]) || (y > 0 && gone[k - w]) || (y < h - 1 && gone[k + w])) edge.push(k);
    }
    for (const k of edge) {
      const i = k * 4, d = dist(i);
      gone[k] = 2;
      if (d >= tolerance + soft) continue;
      const a = Math.max(0, Math.min(1, (d - tolerance * 0.5) / (soft + tolerance * 0.5)));
      if (a < 0.02) { data[i + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, (data[i + c] - bg[c] * (1 - a)) / a));
      data[i + 3] = Math.round(data[i + 3] * a);
    }
  }

  // Crop to what is left.
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[at(x, y) + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, out = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++) out.set(data.subarray(at(x0, y0 + y), at(x0, y0 + y) + cw * 4), y * cw * 4);
  return { data: out, width: cw, height: ch };
}

// Horizontal room: which voice steps aside, where accidentals stand, and where lines break. All in staff spaces.
import { EPS } from "./model.mjs";

const HEAD = 295 / 250, WHOLE = 426 / 250;
const ACC_WIDTH = { '-2': 1.65, '-1': 0.9, 0: 0.68, 1: 1, 2: 1 };
const widthOf = ev => (ev.base >= 4 ? WHOLE : HEAD);

// Seconds inside one chord sit on the far side of the stem: { pitch index: 1 (right) | -1 (left) }.
export function chordShifts(ev) {
  const ps = ev.pitches, shift = {};
  if (ev.up) { for (let i = 1; i < ps.length; i++) if (ps[i].diatonic - ps[i - 1].diatonic === 1 && !shift[i - 1]) shift[i] = 1; }
  else for (let j = ps.length - 2; j >= 0; j--) if (ps[j + 1].diatonic - ps[j].diatonic === 1 && !shift[j + 1]) shift[j] = -1;
  return shift;
}

function outline(ev) {
  const w = widthOf(ev), shift = chordShifts(ev);
  const heads = ev.pitches.map((p, i) => ({ step: p.diatonic, x: (shift[i] || 0) * (w - 0.12) }));
  const steps = heads.map(p => p.step), lo = Math.min(...steps), hi = Math.max(...steps);
  return { ev, w, heads, lo, hi, left: Math.min(...heads.map(p => p.x)), right: Math.max(...heads.map(p => p.x)) + w,
    flag: ev.beam || ev.base > 0.5 ? null : { x0: ev.up ? w : 0, x1: (ev.up ? w : 0) + 1.1, lo: ev.up ? hi + 0.5 : lo - 6, hi: ev.up ? hi + 6 : lo - 0.5 },
    stem: ev.base < 4 ? { x: ev.up ? w - 0.06 : 0.06, lo: ev.up ? lo : lo - 6, hi: ev.up ? hi + 6 : hi } : null };
}

// Can these two be drawn at these offsets without touching? One black head may serve two voices on one pitch.
function clash(a, ax, b, bx) {
  const together = Math.abs(ax - bx) < EPS, share = together && a.ev.base < 4 && b.ev.base < 4 && (a.ev.base >= 2) === (b.ev.base >= 2);
  const has = (o, step) => share && o.heads.some(p => p.step === step);
  if (share && (a.heads.every(p => has(b, p.step)) || b.heads.every(p => has(a, p.step)))) return false;
  for (const p of a.heads) for (const q of b.heads) {
    if (Math.abs(p.step - q.step) > 1 || (p.step === q.step && share && p.x === q.x)) continue;
    if (ax + p.x < bx + q.x + b.w - 0.14 && bx + q.x < ax + p.x + a.w - 0.14) return true;
  }
  const crosses = (s, sx, o, ox) => s.stem && o.heads.some(q => !has(s, q.step) && q.step + 1 > s.stem.lo && q.step - 1 < s.stem.hi &&
    sx + s.stem.x > ox + q.x - 0.02 && sx + s.stem.x < ox + q.x + o.w + 0.02);
  const waves = (s, sx, o, ox) => s.flag && (o.heads.some(q => q.step + 1 > s.flag.lo && q.step - 1 < s.flag.hi && sx + s.flag.x1 > ox + q.x && sx + s.flag.x0 < ox + q.x + o.w) ||
    (o.stem && o.stem.hi > s.flag.lo && o.stem.lo < s.flag.hi && sx + s.flag.x1 > ox + o.stem.x && sx + s.flag.x0 < ox + o.stem.x - 0.05));
  // Two stems the same way, in one place, for different lengths would read as one chord.
  const doubled = a.stem && b.stem && a.ev.up === b.ev.up && a.ev.base !== b.ev.base && Math.abs(ax + a.stem.x - bx - b.stem.x) < 0.3;
  return !!(doubled || crosses(a, ax, b, bx) || crosses(b, bx, a, ax) || waves(a, ax, b, bx) || waves(b, bx, a, ax));
}

// Voices that share a staff and a moment: ev.voiceOffset moves one aside when they would touch.
export function spaceVoices(column) {
  const staves = {};
  let left = 0, right = HEAD;
  const visible = column.events.filter(ev => !ev.hidden && !ev.doubled);
  column.events.forEach(ev => {
    ev.voiceOffset = 0; ev.dotRight = null; ev.crowded = false;
    if (ev.kind === 'note' && !ev.hidden) (staves[ev.staff] = staves[ev.staff] || []).push(outline(ev));
  });
  Object.values(staves).forEach(notes => {
    const placed = [];
    notes.sort((a, b) => (b.ev.up ? 1 : 0) - (a.ev.up ? 1 : 0));
    const [a, b] = notes;
    if (notes.length > 1 && a.ev.up && !b.ev.up) {
      // Voices that cross: the upward one goes right, so both stems stay on the outside. Otherwise the
      // lower voice goes right, which leaves the two stems almost in one line.
      const crossed = a.lo < b.hi, tries = [[0, 0]];
      for (const more of [0.06, 0.25, 0.5, 1.2]) {
        const up = [b.right - a.left + more, 0], down = [0, a.right - b.left + more];
        tries.push(...(crossed ? [up, down] : [down, up]));
      }
      const fit = tries.find(([x, y]) => !clash(a, x, b, y)) || tries[tries.length - 1];
      placed.push([a, fit[0]], [b, fit[1]]);
    }
    notes.slice(placed.length).forEach(n => {
      // A third voice: in line if it fits, else beside one of the others.
      const spots = [0, ...placed.flatMap(([o, ox]) => [0.06, 0.3, 0.9].map(more => ox + o.right - n.left + more))].sort((p, q) => p - q);
      const x = spots.find(at => !placed.some(([o, ox]) => clash(n, at, o, ox)));
      placed.push([n, x === undefined ? spots[spots.length - 1] : x]);
    });
    const edge = Math.max(...placed.map(([n, x]) => x + n.right));
    placed.forEach(([n, x]) => {
      n.ev.voiceOffset = x; n.ev.dotRight = edge; n.ev.crowded = visible.some(o => o !== n.ev && o.staff === n.ev.staff && o.voice !== n.ev.voice);
      left = Math.min(left, x + n.left);
      const flag = !n.ev.beam && n.ev.base <= 0.5 ? x + (n.ev.up ? n.w + 1 : 1.1) : 0;
      right = Math.max(right, x + n.right, flag, n.ev.dots ? edge + 0.7 + n.ev.dots * 0.55 : 0);
    });
  });
  column.left = -left; column.right = right;
}

// Accidentals of every voice on a staff share one set of columns, left of all the heads.
// p.accX is the distance from the leftmost head to the accidental's own left edge.
export function placeAccidentals(column, scale) {
  const staves = {};
  column.accW = 0;
  column.events.forEach(ev => {
    if (ev.kind !== 'note' || ev.hidden) return;
    ev.pitches.forEach(p => { p.accX = null; if (p.showAcc !== null) (staves[ev.staff] = staves[ev.staff] || []).push(p); });
  });
  Object.values(staves).forEach(list => {
    const cols = [];
    list.sort((a, b) => b.diatonic - a.diatonic);
    list.forEach((p, i) => {
      if (i && list[i - 1].diatonic === p.diatonic && list[i - 1].midi === p.midi) return;   // two voices, one accidental
      let c = 0;
      while (cols[c] && cols[c].some(q => Math.abs(q.diatonic - p.diatonic) < 6 * scale)) c++;
      (cols[c] = cols[c] || []).push(p); p.namedAccColumn = c;
    });
    let x = 0.3;
    cols.forEach(col => {
      const w = Math.max(...col.map(p => ACC_WIDTH[p.showAcc])) * scale;
      x += w;
      col.forEach(p => { p.accX = x - (w - ACC_WIDTH[p.showAcc] * scale); });
      x += 0.16;
    });
    column.accW = Math.max(column.accW, x);
  });
}

// Choose every line break at once, so no line is stretched thin and no bar is left alone at the end.
// room(i) is the width available to a line that starts at bar i. A new section likes a fresh line.
export function breakLines(widths, room, isSection) {
  const n = widths.length, best = new Array(n + 1).fill(Infinity), from = new Array(n + 1).fill(0);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    const avail = Math.max(room(i), widths[i]);
    let used = 0;
    for (let j = i; j < n; j++) {
      used += widths[j];
      if (j > i && used > avail + 0.5) break;
      const loose = avail / used - 1, end = j === n - 1;
      let cost = 0.1 + (end ? (j === i && n > 4 ? 0.3 : 0) + Math.min(loose, 0.45) ** 2 * 0.3 : Math.min(loose, 3) ** 2);
      if (!end && isSection(j + 1)) cost -= 0.12;
      if (best[i] + cost < best[j + 1] - 1e-9) { best[j + 1] = best[i] + cost; from[j + 1] = i; }
    }
  }
  const starts = [];
  for (let e = n; e > 0; e = from[e]) starts.unshift(from[e]);
  return starts;
}

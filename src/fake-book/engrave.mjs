import { EPS, near } from './pitches.mjs';

/* Engraving decisions for the lead sheet, as numbers only: which notes share a beam, how a beam leans, how wide each
   moment of a bar is, and where the lines break. Nothing here draws. Lengths are pixels unless a comment says otherwise. */

/* ---------------------------------------------------------------- the beat */
// Quarter notes in one felt beat: 6/8, 9/8 and 12/8 (and 3/8) count dotted quarters.
export function pulseOf(meter) { return meter && meter[1] === 8 && meter[0] % 3 === 0 ? 1.5 : 1; }

/* Marks each piece of a bar with the beam it belongs to (pc.beam), by where it falls in the full bar (pc.beat).
   Compound meters beam by the dotted quarter. In simple meters a beam covers one beat, and plain eighths run together
   as far as the eye wants to count: half a bar of 4/4, or a whole bar of 2/4 or 3/4. */
export function markBeams(pieces, M, pulse = 1) {
  const beatOf = pc => Math.floor((pc.beat + EPS) / pulse), id = new Map();
  if (pulse === 1 && (M === 2 || M === 3 || M === 4)) {
    const plain = b => { const own = pieces.filter(pc => beatOf(pc) === b); return own.length === 2 && own.every(pc => !pc.rest && !pc.trip && near(pc.d, .5)); };
    for (let b = 1; b < M; b++) if ((M !== 4 || b % 2) && plain(b) && plain(b - 1)) id.set(b, id.has(b - 1) ? id.get(b - 1) : b - 1);
  }
  pieces.forEach(pc => { if (pc.beat !== undefined) { const b = beatOf(pc); pc.beam = id.has(b) ? id.get(b) : b; } });
}

/* The outer edge of a beam at its first and last stem. ys: where each stem leaves its outermost head; mid: the middle
   line, which every stem reaches. The beam leans the way the notes go, but gently, and stays level round a hump. */
export function beamLine({ xs, ys, up, S, mid, sixteenths = false }) {
  const n = xs.length - 1, dir = up ? 1 : -1, dx = xs[n] - xs[0], ends = up ? Math.min(ys[0], ys[n]) : Math.max(ys[0], ys[n]);
  const hump = ys.some((y, i) => i && i < n && dir * (ends - y) >= -.01 * S);
  const most = Math.min(S, dx * .16), rise = hump || dx <= 0 ? 0 : Math.max(-most, Math.min(most, (ys[n] - ys[0]) * .5));
  const m = dx > 0 ? rise / dx : 0, L = (sixteenths ? 3.4 : 3.1) * S;
  const starts = xs.map((x, i) => { const reach = ys[i] - dir * L; return (up ? Math.min(reach, mid) : Math.max(reach, mid)) - m * (x - xs[0]); });
  const y = up ? Math.min(...starts) : Math.max(...starts);
  return { y1: y, y2: y + rise, at: x => y + m * (x - xs[0]) };
}
// A lone stem is an octave long, or longer when it has to reach the middle line.
export function stemTip(y, up, S, mid) { return up ? Math.min(y - 3.5 * S, mid) : Math.max(y + 3.5 * S, mid); }

/* ---------------------------------------------------------------- words */
// Letter widths of the sheet's two fonts, in ems (measured from the font files).
const EMS = {
  book: { .24: ' ', .25: '!/', .26: '"),I', .28: '#(í', .53: '$*=Rmó', .51: '%QTz', .65: '&', .16: "'.", .34: '+9p', .36: '-ao“”', .4: '078', .33: '15', .44: '24AP', .37: '3[v{}á', .41: '6bhqr', .23: ':;i', .54: '<>',
    .52: '?ñúü', .64: '@Z', .5: 'BC', .56: 'DU', .47: 'EHOx', .39: 'Fjt', .57: 'GL', .48: 'JV', .49: 'Kn', .68: 'M', .62: 'N', .59: 'Sw', .73: 'W', .6: 'X~', .58: 'Y', .55: 'è', .43: 'cuç', .45: 'dsy', .38: 'eké', .31: 'f', .46: 'gl', .19: '’‘', .88: '—', .9: 'œæ' },
  sans: { .23: ' ', .32: '!', .37: '"1f', .61: '$Sceoyéèóç', .79: '&', .2: "'", .41: '()r', .58: '+-=EZx', .25: ',', .26: '.:’‘', .43: '/', .71: '0ADV', .6: '3Tg', .65: '4BY', .62: '5Phnuñúü', .63: '689R', .54: '7?', .28: ';Iijlí', .74: 'C', .56: 'FL',
    .78: 'GOQ', .72: 'HN', .55: 'J', .66: 'Kbdpq', .89: 'Mw', .69: 'UX', 1.02: 'W', .59: 'aká', .95: 'm', .53: 's', .44: 't', .57: 'v', .49: 'z', .46: '“”', .92: '—' },
};
const WIDTH = Object.fromEntries(Object.entries(EMS).map(([font, by]) => [font, Object.fromEntries(Object.entries(by).flatMap(([w, chars]) => Array.from(chars, ch => [ch, Number(w)])))]));
export function textEm(text, font = 'book') { return Array.from(String(text)).reduce((sum, ch) => sum + (WIDTH[font][ch] ?? .6), 0); }

/* ---------------------------------------------------------------- spacing
   A bar is { lead, tail, floor, room, cols, spans }: the space before its first note and after its last, the least it may
   be (floor grows a little with the line, room doesn't), and a column for each moment something starts.
   A column is { acc, spring, least }: accidentals to the left of the head, the room its length asks for, the room its ink needs.
   A span { from, to, need } keeps two things apart: that much between the heads of two columns, or from a head to the bar line
   (to: -1). Words and chord names are spans, so a long one opens its bar without moving off its own note. */
// The room a note of this length (in quarters) asks for: more for longer notes, but not in proportion.
export const springOf = (len, S) => S * (1.5 + 2.1 * Math.sqrt(len));
export const TIGHT = .74;               // the closest a line may be set, against 1 = comfortable

export function setBar(bar, stretch) {
  const w = bar.cols.map(c => Math.max(c.least, stretch * c.spring + c.acc)), n = w.length;
  for (const { from, to, need } of bar.spans || []) {
    const end = to < 0 ? n : to;
    let have = (to < 0 ? bar.tail : bar.cols[to].acc) - bar.cols[from].acc;
    for (let k = from; k < end; k++) have += w[k];
    if (have < need) for (let k = from; k < end; k++) w[k] += (need - have) / (end - from);
  }
  let total = bar.lead + bar.tail + w.reduce((a, b) => a + b, 0);
  const least = Math.max(bar.room || 0, (bar.floor || 0) * Math.max(.9, Math.min(1.6, stretch)));
  if (total < least) { if (n) w.forEach((x, k) => { w[k] += (least - total) / n; }); total = least; }
  return { w, total };
}
/* One stretch for the whole line, so the same rhythm looks the same in every bar. most: stop there and leave the line short. */
export function setLine(bars, width, most = Infinity) {
  const at = k => bars.reduce((sum, b) => sum + setBar(b, k).total, 0);
  let lo = 0, hi = 1;
  if (at(0) >= width) return { stretch: 0, squeeze: width / at(0), bars: bars.map(b => setBar(b, 0)) };
  while (at(hi) < width && hi < most) hi *= 2;
  if (hi >= most && at(most) <= width) return { stretch: most, squeeze: 1, bars: bars.map(b => setBar(b, most)) };
  for (let i = 0; i < 22; i++) { const k = (lo + hi) / 2; if (at(k) < width) lo = k; else hi = k; }
  return { stretch: lo, squeeze: 1, bars: bars.map(b => setBar(b, lo)) };
}

/* ---------------------------------------------------------------- where lines break
   Weighs every way to break the tune: lines that begin where a phrase or a section does, notes neither crammed nor thin,
   and no single bar left over. bars also carry { i, section } (i 0 is the pickup, which rides along with bar 1). */
export function breakLines(bars, { first, rest, max = 4 }) {
  const n = bars.length, best = Array(n + 1).fill(null), phase = [];
  let from = 1;
  bars.forEach((b, k) => { if (b.section && b.i > 0) from = b.i; phase[k] = b.i > 0 ? (b.i - from) % 4 : 0; });
  best[n] = { cost: 0, next: n };
  for (let a = n - 1; a >= 0; a--) {
    let full = 0;
    for (let z = a + 1; z <= n; z++) {
      const last = bars[z - 1];
      if (last.i > 0) full++;
      if (full > max) break;
      const line = setLine(bars.slice(a, z), a ? rest : first), ends = z === n;
      if (line.stretch < TIGHT && full > 1) break;
      let cost = .5 + (line.stretch < 1 ? 6 * (1 - line.stretch) : ends ? 0 : .35 * Math.max(0, Math.log(line.stretch / 1.5)) ** 2);
      if (!ends) cost += bars[z].section ? 0 : [0, 1.6, .35, 1.6][phase[z]];
      if (!full && !ends) cost += 3;                                 // a pickup stands alone only if bar 1 can't fit beside it
      if (ends && full === 1 && a > 0) cost += 1.2;
      for (let k = a + 1; k < z; k++) if (bars[k].section && bars[k].i > 1) cost += .9;
      if (best[z] && (!best[a] || cost + best[z].cost < best[a].cost)) best[a] = { cost: cost + best[z].cost, next: z };
    }
  }
  const lines = [];
  for (let a = 0; a < n; a = best[a].next) lines.push([a, best[a].next]);
  return lines;
}

/* Fingerings for the note as written: valves, slide positions, woodwind holes and keys, and hand positions on cello and
   bass guitar. Pure; returns data and SVG strings. Saxophone comes from fake-book-sax.js (the Saxophone lesson's own table).
   A chart is { title, emoji, key (how to read it), list(midi) → [{ name, tip?, … }], draw(fingering), plan?(notes) }.
   list() gives the usual fingering first; [] means the chart doesn't cover that note, and the page says so. */
const words = list => list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list.at(-1) : String(list[0]);
const dot = (x, y, r, on, half) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width=".9"${on ? '' : ' opacity=".6"'}/>` +
  (half ? `<path d="M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}Z" fill="currentColor"/>` : '');
const text = (x, y, s, size, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="currentColor" font-family="DM Sans, sans-serif" font-weight="700"${extra}>${s}</text>`;

/* ---- Valves ---- each valve lowers the note: 2 by one half step, 1 by two, 3 by three. */
const VALVES = [[], ['2'], ['1'], ['1', '2'], ['2', '3'], ['1', '3'], ['1', '2', '3']];
function valves(open, low, high) {
  return midi => {
    if (midi < low || midi > high) return [];
    const drops = open.map(p => p - midi).filter(d => d >= 0 && d < 7);
    return drops.flatMap(d => [VALVES[d], ...(d === 3 ? [['3']] : [])]).map((v, i) => ({
      valves: v, name: v.length ? (v.length > 1 ? 'Valves ' : 'Valve ') + words(v) : 'Open, no valves',
      tip: i ? 'Another way to play it, handy in fast passages.' : v.length === 3 || v.join() === '1,3' ? 'This one plays a little sharp. Push the third-valve slide out if yours moves.' : '',
    }));
  };
}
const drawValves = f => [30, 26, [1, 2, 3].map(n => dot(5.5 + (n - 1) * 9.5, 8, 4, f.valves.includes(String(n)))).join('') + text(15, 23, f.valves.join(' ') || 'open', 8.5)];

/* ---- Slide ---- */
const PARTIALS = [46, 53, 58, 62, 65, 68, 70];                  // B♭ F B♭ D F (A♭, a little flat) B♭
function slide(midi) {
  if (midi < 40 || midi > 70) return [];
  const all = PARTIALS.flatMap((p, i) => { const pos = p - midi + 1; return pos >= 1 && pos <= 7 && !(i === 5 && pos < 2) ? [{ pos, near: i === 5 }] : []; });
  return all.sort((a, b) => a.pos - b.pos).slice(0, 3).map((x, i) => ({
    pos: x.pos, near: x.near, name: (x.pos === 1 ? '1st' : x.pos === 2 ? '2nd' : x.pos === 3 ? '3rd' : x.pos + 'th') + ' position' + (x.near ? ', a little in' : ''),
    tip: x.near ? 'Pull the slide in slightly from the usual spot, and tune it by ear.' : x.pos === 1 ? 'The slide is all the way in.' : i ? 'A second place for the same note. It saves a long slide.' : '',
  }));
}
const drawSlide = f => [30, 32, text(15, 15, (f.near ? '♯' : '') + f.pos, 15) + '<path d="M3 22H27" stroke="currentColor" stroke-width="1" opacity=".6"/>' +
  [1, 2, 3, 4, 5, 6, 7].map(p => p === f.pos ? dot(p * 4 - 1 - (f.near ? 1 : 0), 22, 2.6, true) : `<path d="M${p * 4 - 1} 20V24" stroke="currentColor" stroke-width=".8" opacity=".6"/>`).join('') + text(15, 31, 'position', 5.6)];
// The slide path that travels least, using second places for a note where the music is quick.
function planSlide(notes) {
  return route(notes, n => slide(n.midi).map((f, i) => ({ i, pos: f.pos, own: (i ? .3 : 0) + (f.near && i ? .2 : 0) })),
    (a, b, gap) => Math.abs(a.pos - b.pos) * .22 * (gap >= 1 ? .4 : gap >= .5 ? 1 : 1.6));
}

/* ---- Holes and keys ---- tables are strings of fingers; two-letter names are keys. */
const parse = s => s ? s.split(' ') : [];
const table = (rows, names, describe) => midi => (rows[midi] || []).map((s, i) => { const [keys, tip = ''] = s.split('|'); return { keys: parse(keys), name: describe(parse(keys)), tip, alt: i > 0 }; });
const holes = keys => keys.filter(k => /^h?\d$/.test(k)).map(k => k.replace('h', 'half '));
const say = (keys, thumb, names) => {
  const parts = [...(keys.includes('T') ? [thumb] : []), ...(holes(keys).length ? [(holes(keys).length > 1 ? 'fingers ' : 'finger ') + words(holes(keys))] : []), ...keys.filter(k => names[k]).map(k => names[k])];
  return parts.length ? parts.join(' + ').replace(/^./, c => c.toUpperCase()) : 'All open';
};
const RECORDER = { 60: ['0 1 2 3 4 5 6 7'], 61: ['0 1 2 3 4 5 6 h7'], 62: ['0 1 2 3 4 5 6'], 63: ['0 1 2 3 4 5 h6'], 64: ['0 1 2 3 4 5'],
  65: ['0 1 2 3 4 6 7|For baroque (English) recorders.', '0 1 2 3 4|For German recorders, where hole 5 is the smaller one.'], 66: ['0 1 2 3 5 6'], 67: ['0 1 2 3'], 68: ['0 1 2 4 5 h6'], 69: ['0 1 2'],
  70: ['0 1 3 4'], 71: ['0 1'], 72: ['0 2'], 73: ['1 2'], 74: ['2'], 75: ['2 3 4 5 6'], 76: ['h0 1 2 3 4 5'], 77: ['h0 1 2 3 4 6'], 78: ['h0 1 2 3 5'], 79: ['h0 1 2 3'], 80: ['h0 1 2 4'], 81: ['h0 1 2'] };
const sayRecorder = keys => keys.length ? 'Cover ' + words(keys.map(k => k.replace('h0', 'half the thumb hole').replace('0', 'the thumb hole').replace(/^h/, 'half of '))) : 'All open';
function drawRecorder(f) {
  const at = { 0: [5, 9], 1: [16, 9], 2: [16, 18.5], 3: [16, 28], 4: [16, 40], 5: [16, 49.5], 6: [16, 59], 7: [16, 68.5] };
  return [30, 74, Object.entries(at).map(([n, [x, y]]) => dot(x, y, n === '0' ? 3.2 : 3.9, f.keys.includes(n), f.keys.includes('h' + n))).join('') + '<path d="M8 34H24" stroke="currentColor" stroke-width=".6" opacity=".45"/>'];
}
const low = { 64: 'T 1 2 3 4 5 ef', 65: 'T 1 2 3 4 ef', 66: 'T 1 2 3 6 ef', 67: 'T 1 2 3 ef', 68: 'T 1 2 3 gs ef', 69: 'T 1 2 ef', 70: 'T 1 4 ef', 71: 'T 1 ef' };
const FLUTE = { 60: ['T 1 2 3 4 5 6 lc'], 61: ['T 1 2 3 4 5 6 cs'], 62: ['T 1 2 3 4 5 6'], 63: ['T 1 2 3 4 5 6 ef'], 72: ['1 ef'], 73: ['ef'], 74: ['T 2 3 4 5 6'], 75: ['T 2 3 4 5 6 ef'],
  84: ['1 ef'], 85: ['ef'], 86: ['T 2 3 ef'], 87: ['T 1 2 3 gs 4 5 6 ef'], 88: ['T 1 2 4 5 ef'], 89: ['T 1 3 4 ef'], 90: ['T 1 3 6 ef'], 91: ['1 2 3 ef'] };
for (const [m, s] of Object.entries(low)) { FLUTE[m] = [s]; FLUTE[+m + 12] = [s + '|Same fingers as the octave below. Blow a faster, smaller stream of air.']; }
const FLUTE_KEYS = { gs: 'G♯ key', ef: 'E♭ key', cs: 'low C♯ key', lc: 'low C key' };
const CHALUMEAU = { 52: 'T 1 2 3 4 5 6 pe', 53: 'T 1 2 3 4 5 6 pf', 54: 'T 1 2 3 4 5 6 ps', 55: 'T 1 2 3 4 5 6', 56: 'T 1 2 3 4 5 6 pa', 57: 'T 1 2 3 4 5', 58: 'T 1 2 3 4', 59: 'T 1 2 3 5', 60: 'T 1 2 3', 61: 'T 1 2 3 cs', 62: 'T 1 2', 63: 'T 1 2 sb', 64: 'T 1', 65: 'T' };
const CLARINET = { 66: ['1'], 67: [''], 68: ['gs'], 69: ['ta'], 70: ['rg ta'] };
for (const [m, s] of Object.entries(CHALUMEAU)) { CLARINET[m] = [s]; CLARINET[+m + 19] = ['rg ' + s + '|The low fingering plus the register key: it jumps a 12th, not an octave.']; }
// Above high C the left first finger lifts too, and the low fingering sounds two octaves and a third higher.
for (const m of [57, 58, 59, 60, 61, 62]) CLARINET[m + 28] = ['rg ' + CHALUMEAU[m].replace(' 1', '') + (m > 57 ? ' pa' : '') + '|High register: keep the air fast and the first finger up.'];
CLARINET[91] = ['rg T 2 4 5 pa|High register: keep the air fast and the first finger up.'];
const CLARINET_KEYS = { rg: 'register key', gs: 'throat G♯ key', ta: 'throat A key', sb: 'side E♭/B♭ key', cs: 'C♯/G♯ key', pe: 'E/B pinky key', pf: 'F/C pinky key', ps: 'F♯/C♯ pinky key', pa: 'A♭/E♭ pinky key' };
// Six finger holes down the middle, the thumb at the left, and a labelled key only when it is pressed.
const drawHoles = (labels, thumbs) => f => {
  const has = k => f.keys.includes(k), ys = [9, 18.5, 28, 45, 54.5, 64], pressed = Object.keys(labels).filter(has);
  const top = pressed.filter(k => labels[k][1] === 'top'), bottom = pressed.filter(k => labels[k][1] === 'bottom'), mid = pressed.filter(k => labels[k][1] === 'mid');
  const tag = (k, x, y) => `<rect x="${x - 7.2}" y="${y - 5.6}" width="14.4" height="7.8" rx="2.4" fill="currentColor" opacity=".16"/>` + text(x, y, labels[k][0], 6.2);
  return [34, 80, ys.map((y, i) => dot(20, y, 4, has(String(i + 1)))).join('') + (thumbs ? dot(5, 9, 3.2, has('T')) + text(5, 17.5, 'T', 4.6) : '') +
    '<path d="M12 36.6H28" stroke="currentColor" stroke-width=".6" opacity=".45"/>' +
    top.map((k, i) => tag(k, 7.4, 27 + i * 9)).join('') + mid.map(k => tag(k, 7.4, 39)).join('') + bottom.map((k, i) => tag(k, 20 - (bottom.length - 1) * 7.6 + i * 15.2, 77)).join('')];
};

/* ---- Strings ---- cello: a finger for each half step, or stretched back; bass guitar: a finger a fret. */
const CELLO = { open: [36, 43, 50, 57], names: ['C', 'G', 'D', 'A'], top: 19, base: 2, stretch: true };
const BASS = { open: [40, 45, 50, 55], names: ['E', 'A', 'D', 'G'], top: 12, base: 1, stretch: false };
const CELLO_POSITION = { 1: 'half', 2: '1st', 3: 'low 2nd', 4: '2nd', 5: '3rd', 6: 'high 3rd', 7: '4th', 8: 'low 5th', 9: '5th', 10: '6th', 11: 'high 6th', 12: '7th' };
const position = b => CELLO_POSITION[b] || 'thumb';
function places(k, midi) {
  const out = [];
  k.open.forEach((open, s) => {
    const n = midi - open;
    if (n === 0) out.push({ s, n, finger: 0, base: null, own: .1 });
    if (n < 1 || n > k.top) return;
    for (let finger = 1; finger <= 4; finger++) for (const stretch of k.stretch && finger > 1 ? [0, 1] : [0]) {
      const base = n - finger + 1 - stretch;
      if (base < 1 || base > (k.stretch ? 17 : 9) || (stretch && base > 7) || (k.stretch && base > 8 && finger === 4)) continue;
      out.push({ s, n, finger, base, stretch, own: (base === k.base ? 0 : base < k.base ? .5 : .12 * (base - k.base)) + (stretch ? .55 : 0) + (finger === 4 ? .06 : 0) + .02 * n });
    }
  });
  return out;
}
const stringStep = (a, b, gap) => {
  const cross = Math.abs(a.s - b.s), quick = gap >= 1 ? .5 : gap >= .5 ? 1 : 1.5, was = a.hand, now = b.base;
  let cost = cross * .22 + Math.max(0, cross - 1) * .5;
  if (now && was && now !== was) cost += (.8 + .12 * Math.abs(now - was)) * quick * (a.finger ? 1 : .5);      // an open string covers a shift
  if (cross && a.finger && a.finger === b.finger && a.n === b.n) cost += .25;
  if (!cross && a.finger && a.finger === b.finger && a.n !== b.n) cost += .3;
  return cost;
};
function strings(k, midi) {
  const seen = new Set(), all = places(k, midi).sort((a, b) => a.own - b.own).filter(p => { const id = p.s + ':' + p.n; if (seen.has(id)) return false; seen.add(id); return true; });
  return all.map(p => describe(k, p));
}
function describe(k, p) {
  const where = k.stretch ? (p.base ? (p.stretch && p.base === 1 ? '1st position, stretched back' : position(p.base) + ' position' + (p.stretch ? ', stretched' : '')) : '') : p.n ? 'fret ' + p.n : '';
  return { ...p, label: k.names[p.s], name: `${k.names[p.s]} string, ` + (p.finger ? `finger ${p.finger}, ${where}` : 'open'),
    tip: p.stretch ? 'Open the hand between fingers 1 and 2 to reach.' : p.finger ? '' : 'No finger. Let it ring.' };
}
const drawString = k => f => [30, 40, k.names.map((n, s) => `<path d="M${6 + s * 6} ${Math.abs(s - f.s) < 2 ? '4V9.6M' + (6 + s * 6) + ' 20.4V26' : '4V26'}" stroke="currentColor" stroke-width="${s === f.s ? 1.5 : .7}" opacity="${s === f.s ? 1 : .45}"/>`).join('') +
  `<circle cx="${6 + f.s * 6}" cy="15" r="5.4" fill="none" stroke="currentColor" stroke-width="1.1"/>` + text(6 + f.s * 6, 18, f.finger, 8.4) +
  text(15, 37, f.finger ? f.label + ' · ' + (k.stretch ? position(f.base + (f.stretch && f.base === 1 ? 1 : 0)).replace(/^(low|high) /, '') : 'fr ' + f.n) : f.label + ' open', 6.4)];
const planStrings = k => notes => route(notes, n => places(k, n.midi).map(p => ({ ...p, hand: p.base })), stringStep, (a, b) => { if (!b.base) b.hand = a.hand; }).map(p => p && describe(k, p));

/* The cheapest way through all the notes. options(note) → [{ own, … }]; step(a, b, seconds-ish gap in beats). */
function route(notes, options, step, carry) {
  let layer = null;
  const ends = [];
  notes.forEach((n, i) => {
    const gap = i ? n.start - notes[i - 1].start : 4, list = options(n);
    if (!list.length) { ends.push(layer); layer = null; ends.push(i); return; }
    const next = list.map(o => {
      let low = 0, back = null;
      if (layer) { low = Infinity; for (const a of layer) { const c = a.cost + step(a.o, o, gap); if (c < low) { low = c; back = a; } } }
      const mine = { ...o };
      if (back && carry) carry(back.o, mine);
      return { i, o: mine, cost: low + o.own, back };
    });
    layer = next;
  });
  ends.push(layer);
  const out = notes.map(() => null);
  for (const l of ends) if (Array.isArray(l)) for (let p = l.reduce((a, b) => b.cost < a.cost ? b : a); p; p = p.back) out[p.i] = p.o;
  return out;
}

export const CHARTS = {
  recorder: { title: 'Recorder fingering', emoji: '🪈', list: table(RECORDER, {}, sayRecorder), draw: drawRecorder, key: 'Filled = cover the hole; half filled = cover half. The thumb hole is at the left. For a soprano or tenor recorder.' },
  flute: { title: 'Flute fingering', emoji: '🪈', list: table(FLUTE, {}, k => say(k, 'thumb', FLUTE_KEYS)), draw: drawHoles({ gs: ['G♯', 'mid'], ef: ['E♭', 'bottom'], cs: ['C♯', 'bottom'], lc: ['C', 'bottom'] }, true), key: 'Filled = pressed. T is the left thumb, the top three circles are left-hand fingers, the bottom three are right-hand fingers, and a labeled box is a key for a little finger.' },
  clarinet: { title: 'Clarinet fingering', emoji: '🎶', list: table(CLARINET, {}, k => say(k, 'thumb', CLARINET_KEYS)), draw: drawHoles({ rg: ['reg', 'top'], gs: ['G♯', 'mid'], ta: ['A', 'mid'], sb: ['side', 'mid'], cs: ['C♯', 'mid'], pe: ['E/B', 'bottom'], pf: ['F/C', 'bottom'], ps: ['F♯', 'bottom'], pa: ['A♭', 'bottom'] }, true), key: 'Filled = covered. T is the left thumb and reg the register key above it. The top three circles are the left hand, the bottom three the right hand, and a labeled box is an extra key.' },
  trumpet: { title: 'Trumpet valves', emoji: '🎺', list: valves([60, 67, 72, 76, 79, 84], 54, 84), draw: drawValves, key: 'Filled = press that valve. Valve 1 is nearest you. Notes with the same valves are chosen with your lips and air.' },
  horn: { title: 'Horn valves', emoji: '📯', list: valves([48, 55, 60, 64, 67, 72, 76, 79, 84], 48, 84), draw: drawValves, key: 'Filled = press that valve. These are for the F horn. On a double horn, the B♭ (thumb) side has its own fingerings.' },
  trombone: { title: 'Slide positions', emoji: '🎺', list: slide, draw: drawSlide, plan: planSlide, key: '1 is all the way in and 7 all the way out. Positions are planned across the tune so the slide moves as little as it can.' },
  cello: { title: 'Cello fingering', emoji: '🎻', list: m => strings(CELLO, m), draw: drawString(CELLO), plan: planStrings(CELLO), key: 'The thick line is the string to play (C, G, D, A from the left), the number is the finger, and 0 is an open string. Planned across the tune so the hand shifts as little as it can.' },
  bass: { title: 'Bass fingering', emoji: '🎸', list: m => strings(BASS, m), draw: drawString(BASS), plan: planStrings(BASS), key: 'For bass guitar, one finger to a fret. The thick line is the string to play (E, A, D, G from the left), the number is the finger, and 0 is an open string.' },
};
/* The fingering for each note of a tune: { …fingering, index in list(midi), count }, or null where the chart has none. */
export function planFingers(chart, notes) {
  const c = CHARTS[chart], plan = c.plan ? c.plan(notes) : null;
  return notes.map((n, i) => {
    const list = c.list(n.midi);
    if (!list.length) return null;
    const p = plan && plan[i];
    const at = !p ? 0 : p.i !== undefined ? p.i : list.findIndex(f => f.s === p.s && f.n === p.n);
    return { ...list[Math.max(0, at)], ...(p && p.name ? p : {}), index: Math.max(0, at), count: list.length };
  });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function drawFingering(chart, f, note = '') {
  const c = CHARTS[chart];
  if (!f) return `<svg class="fb-sx-svg" viewBox="0 0 30 26" role="img" aria-label="${esc(note)} is above or below this chart">${text(15, 16, '?', 14)}</svg>`;
  const [w, h, body] = c.draw(f);
  return `<svg class="fb-sx-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(c.title + (note ? ' for ' + note : '') + ': ' + f.name)}">${body}</svg>`;
}

// Measures the score engine's engraving: what overlaps what, in every score, at phone, desktop and page widths.
// No browser needed. Every glyph, stem, beam, curve and label becomes a stack of thin horizontal slices, so a
// flat's narrow top doesn't count as touching the note above it.
//   node scripts/audit/audit-engraving.mjs [--match=chopin] [--show=head/head] [--names] [--check] [--save-baseline]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const require = createRequire(import.meta.url);
require('../../assets/js/music-notation.js');
require('../../assets/js/score-engine.js');
const E = globalThis.ScoreEngine, M = globalThis.MusicNotation;
const BASELINE = new URL('../../docs/engraving-baseline.json', import.meta.url);
export const VIEWS = { phone: [360, true, false, true], desktop: [1085, true, false, true], page: [1400, false, false, 'page'] };

const ROW = 0.2;                       // slice height, in staff spaces
const KIND = { quarter: 'head', half: 'head', whole: 'head', sharp: 'acc', flat: 'acc', natural: 'acc', doubleSharp: 'acc', doubleFlat: 'acc',
  restWhole: 'rest', restHalf: 'rest', restQuarter: 'rest', rest8: 'rest', rest16: 'rest', rest32: 'rest', rest64: 'rest', rest128: 'rest',
  flag8Up: 'flag', flag8Down: 'flag', flag16Up: 'flag', flag16Down: 'flag', flag32Up: 'flag', flag32Down: 'flag', flag64Up: 'flag', flag64Down: 'flag',
  dynamicPiano: 'dyn', dynamicMezzo: 'dyn', dynamicForte: 'dyn', treble: 'clef', bass: 'clef', alto: 'clef', fermataAbove: 'orn' };
const nameOf = new Map(Object.keys(KIND).map(n => [/ d="([^"]+)"/.exec(M.glyph(n, 0, 0, 250))[1], n]));

// A path as line segments, each curve cut into short pieces.
const flat = new Map();
function flatten(d) { if (!flat.has(d) && d.length > 400) flat.set(d, cut(d)); return flat.get(d) || cut(d); }
function cut(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g), segs = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0;
  const num = () => parseFloat(tokens[i++]), line = (a, b) => { segs.push([x, y, a, b]); x = a; y = b; };
  const curve = (x1, y1, x2, y2, x3, y3) => {
    const ax = x, ay = y;
    for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; line(u * u * u * ax + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * ay + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); }
    px = x2; py = y2;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const r = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0;
    if (C === 'Z') { line(sx, sy); continue; }
    if (C === 'M') { x = sx = ox + num(); y = sy = oy + num(); cmd = r ? 'l' : 'L'; }
    else if (C === 'L') line(ox + num(), oy + num());
    else if (C === 'H') line(ox + num(), y);
    else if (C === 'V') line(x, oy + num());
    else if (C === 'C') curve(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (C === 'S') curve(2 * x - px, 2 * y - py, ox + num(), oy + num(), ox + num(), oy + num());
    else if (C === 'Q') { const a = ox + num(), b = oy + num(), e = ox + num(), f = oy + num(); curve(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); }
    else throw new Error('path command ' + cmd);
  }
  return segs;
}
// Segments to slices [row, left, right]. A closed shape is filled; an open curve is only its own line.
function slices(segs, row, open) {
  const rows = new Map();
  segs.forEach(([x1, y1, x2, y2]) => {
    const n = Math.max(1, Math.ceil(Math.abs(y2 - y1) / row * 2), open ? Math.ceil(Math.abs(x2 - x1) / row) : 1);
    for (let k = 0; k <= n; k++) {
      const x = x1 + (x2 - x1) * k / n, r = Math.floor((y1 + (y2 - y1) * k / n) / row), key = open ? r + ':' + Math.floor(x / row) : r, s = rows.get(key);
      if (!s) rows.set(key, [r, x, x]); else { s[1] = Math.min(s[1], x); s[2] = Math.max(s[2], x); }
    }
  });
  return [...rows.values()];
}

// Every drawn thing as { kind, ev, sys, rows, text }.
export function shapes(layout) {
  const S = layout.S, row = ROW * S, defs = new Map(), list = [];
  const svg = layout.svg.replace(/<path id="([^"]+)" d="([^"]+)"[^>]*\/>/g, (all, id, d) => { defs.set(id, d); return ''; });
  const attr = (tag, name) => { const m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag); return m ? m[1] : null; };
  const stack = []; let move = null;
  const add = (kind, rows, text) => list.push({ kind, ev: stack.findLast(s => s.ev != null)?.ev ?? null, sys: stack.findLast(s => s.sys != null)?.sys ?? 0, grace: stack.some(s => s.grace), rows, text });
  const box = (x, y, w, h) => { const out = []; for (let r = Math.floor(y / row); r <= Math.floor((y + h) / row); r++) out.push([r, x, x + w]); return out; };
  const re = /<(\/?)(\w+)([^>]*?)(\/?)>([^<]*)/g; let m;
  while ((m = re.exec(svg))) {
    const [, end, tag, attrs, self, text] = m, cls = attr(attrs, 'class') || '';
    if (end) { if (tag === 'g') stack.pop(); continue; }
    if (tag === 'g') {
      const t = /translate\(([-\d.e]+) ([-\d.e]+)\) scale\(([-\d.e]+) ([-\d.e]+)\)/.exec(attrs);
      if (!self) stack.push({ ev: /se-ev/.test(cls) ? +attr(attrs, 'data-i') : null, sys: attr(attrs, 'data-se-system') ?? attr(attrs, 'data-se-from'), grace: /se-grace/.test(cls) });
      if (t) move = t.slice(1).map(Number);
    } else if (tag === 'use' || (tag === 'path' && move && /stroke="none"/.test(attrs))) {
      const d = tag === 'use' ? defs.get(attr(attrs, 'href').slice(1)) : attr(attrs, 'd'), name = nameOf.get(d);
      if (name && move) add(KIND[name], slices(flatten(d).map(([a, b, c, e]) => [move[0] + a * move[2], move[1] + b * move[3], move[0] + c * move[2], move[1] + e * move[3]]), row), name);
      move = null;
    } else if (tag === 'path') {
      const kind = /se-(beam|slur|tie|hairpin|orn)/.exec(cls)?.[1];
      if (kind) add(kind, slices(flatten(attr(attrs, 'd')), row, kind !== 'beam' && kind !== 'orn'));
      move = null;
    } else if (tag === 'line' && cls === 'se-stem') {
      const y1 = +attr(attrs, 'y1'), y2 = +attr(attrs, 'y2'), x = +attr(attrs, 'x1');
      add('stem', box(x - 0.05 * S, Math.min(y1, y2), 0.1 * S, Math.abs(y2 - y1)));
    } else if (tag === 'circle') { const r = +attr(attrs, 'r'); if (stack.some(s => s.ev != null)) add('dot', box(+attr(attrs, 'cx') - r, +attr(attrs, 'cy') - r, 2 * r, 2 * r)); }
    else if (tag === 'text') {
      const size = +attr(attrs, 'font-size'), w = text.length * size * (/tempo/.test(cls) ? 0.5 : 0.52), x = +attr(attrs, 'x'), a = attr(attrs, 'text-anchor');
      const kind = /finger/.test(cls) ? 'finger' : /tuplet/.test(cls) ? 'tuplet' : /orn/.test(cls) ? 'orn' : /pedal/.test(cls) ? 'pedal' : /barno/.test(cls) ? 'barno' : /tempo/.test(cls) ? 'tempo' : 'text';
      const star = text === '*';
      add(kind, box(a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x, +attr(attrs, 'y') - size * 0.66, w, size * (star ? 0.3 : 0.62)), text);
    }
  }
  return list;
}

const PAIRS = new Set(('head/head acc/acc acc/head acc/stem acc/dot acc/beam acc/flag acc/rest dot/head dot/stem head/stem beam/head flag/head flag/stem head/rest rest/stem beam/rest rest/rest dot/rest ' +
  'finger/* tuplet/* orn/* pedal/* tempo/* barno/* text/* dyn/* clef/* hairpin/head hairpin/stem hairpin/beam hairpin/acc acc/slur head/slur slur/rest').split(' '));
const ALLOWED = new Set(['orn/orn', 'orn/slur', 'clef/clef', 'dyn/dyn', 'clef/slur', 'clef/tie', 'dyn/tie', 'dyn/slur']);
const pairOf = (a, b) => [a, b].sort().join('/');

export function collisions(layout) {
  const S = layout.S, ev = new Map(layout.events.map(e => [e.i, e])), rows = new Map(), found = new Map(), all = shapes(layout);
  all.forEach((s, id) => s.rows.forEach(([r, a, b]) => { (rows.get(r) || rows.set(r, []).get(r)).push([a, b, id]); }));
  const slack = 0.12 * S;
  rows.forEach(list => {
    list.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j][0] < list[i][1] - 0.02 * S; j++) {
      const A = all[list[i][2]], B = all[list[j][2]];
      if (A === B) continue;
      const pair = pairOf(A.kind, B.kind);
      if (ALLOWED.has(pair) || !(PAIRS.has(pair) || PAIRS.has(A.kind + '/*') || PAIRS.has(B.kind + '/*'))) continue;
      const deep = Math.min(list[i][1], list[j][1]) - list[j][0], thin = Math.min(list[i][1] - list[i][0], list[j][1] - list[j][0]);
      if (deep < Math.min(slack, thin * 0.9)) continue;
      const same = A.ev != null && A.ev === B.ev && !(A.grace !== B.grace);
      // One event's own head, stem, flag and dots are drawn to touch.
      if (same && !/acc\/acc|acc\/head/.test(pair)) continue;
      const key = list[i][2] < list[j][2] ? list[i][2] + '-' + list[j][2] : list[j][2] + '-' + list[i][2], f = found.get(key);
      if (f) f.rows++; else found.set(key, { pair, A, B, rows: 1 });
    }
  });
  return [...found.values()].filter(({ pair, A, B, rows: n }) => {
    if (n < 2 && !/dot|slur|hairpin/.test(pair)) return false;
    const a = ev.get(A.ev), b = ev.get(B.ev);
    // Two voices on one pitch share a head on purpose, and with it the stem and the accidental.
    if (a && b && a !== b && a.staff === b.staff && Math.abs(a.x - b.x) < 0.01 * S && a.pitches && b.pitches && /head|stem/.test(pair) && !/finger|tuplet|orn|text|dyn/.test(pair)) {
      const shared = a.pitches.some(p => b.pitches.some(q => q.diatonic === p.diatonic));
      if (shared && (pair === 'head/head' ? Math.abs(A.rows[0][0] - B.rows[0][0]) <= 1 && A.rows.length === B.rows.length : pair === 'head/stem')) return false;
    }
    return true;
  }).map(f => ({ pair: f.pair, bar: (ev.get(f.A.ev) || ev.get(f.B.ev))?.bar, a: f.A.text, b: f.B.text }));
}

export function audit(scores, { match = '', views = Object.keys(VIEWS), names = false } = {}) {
  const totals = {}, byScore = {}, detail = [], fit = {};
  M.setPreferences({ pitchNames: names, noteColors: names });
  for (const id of Object.keys(scores)) {
    if (!id.includes(match)) continue;
    for (const view of views) {
      const [width, readable, windowed, reading] = VIEWS[view], model = E.prepare({ ...scores[id], id }); E.analyse(model);
      const layout = E.engrave(model, width, readable, windowed, reading);
      const f = fit[view] = fit[view] || { lines: 0, wide: 0, loose: 0 };
      f.lines += layout.systems.length; f.wide += layout.systems.filter(s => s.right > width + 1).length; f.loose += layout.systems.filter(s => s.stretch > 1.5).length;
      for (const c of collisions(layout)) {
        (totals[view] = totals[view] || {})[c.pair] = (totals[view][c.pair] || 0) + 1;
        byScore[id] = (byScore[id] || 0) + 1;
        detail.push({ id, view, ...c });
      }
    }
  }
  M.setPreferences({ pitchNames: false, noteColors: false });
  return { totals, byScore, detail, fit };
}

const readScores = () => JSON.parse(readFileSync(new URL('../../data/score-library.json', import.meta.url))).scores;
// One worker per view and half of the scores.
if (!isMainThread && workerData?.engravingAudit) {
  const { view, half, match, names } = workerData, all = readScores();
  parentPort.postMessage(audit(Object.fromEntries(Object.entries(all).filter((_, i) => i % 2 === half)), { match, names, views: [view] }));
}
if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = name => { const a = process.argv.find(x => x === '--' + name || x.startsWith('--' + name + '=')); return a ? a.split('=').slice(1).join('=') || true : null; };
  const parts = await Promise.all(Object.keys(VIEWS).flatMap(view => [0, 1].map(half => new Promise((done, fail) => {
    new Worker(new URL(import.meta.url), { workerData: { engravingAudit: true, view, half, match: arg('match') || '', names: !!arg('names') } }).on('message', done).on('error', fail);
  }))));
  const result = { totals: {}, byScore: {}, detail: [], fit: {} };
  const add = (to, from) => { for (const k in from) to[k] = (to[k] || 0) + from[k]; };
  parts.forEach(p => {
    for (const v in p.totals) add(result.totals[v] = result.totals[v] || {}, p.totals[v]);
    for (const v in p.fit) add(result.fit[v] = result.fit[v] || {}, p.fit[v]);
    add(result.byScore, p.byScore); result.detail.push(...p.detail);
  });
  const pairs = [...new Set(Object.values(result.totals).flatMap(Object.keys))].sort((a, b) => (result.totals.desktop?.[b] || 0) - (result.totals.desktop?.[a] || 0));
  console.log('overlap'.padEnd(18), Object.keys(VIEWS).map(v => v.padStart(8)).join(''));
  pairs.forEach(p => console.log(p.padEnd(18), Object.keys(VIEWS).map(v => String(result.totals[v]?.[p] || 0).padStart(8)).join('')));
  const sum = v => Object.values(result.totals[v] || {}).reduce((a, b) => a + b, 0);
  console.log('all'.padEnd(18), Object.keys(VIEWS).map(v => String(sum(v)).padStart(8)).join(''));
  console.log('lines wider than the screen / all:', Object.entries(result.fit).map(([v, f]) => `${v} ${f.wide}/${f.lines}`).join(', '));
  console.log('most:', Object.entries(result.byScore).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => k + ' ' + n).join(', '));
  if (arg('show')) result.detail.filter(d => d.pair === arg('show')).slice(0, 40).forEach(d => console.log(d.id, d.view, 'bar', d.bar + 1, d.a || '', d.b || ''));
  const current = Object.fromEntries(Object.keys(VIEWS).map(v => [v, result.totals[v] || {}]));
  if (arg('out')) writeFileSync(arg('out'), JSON.stringify(result.detail));
  if (arg('save-baseline')) writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n');
  if (arg('check')) {
    const old = JSON.parse(readFileSync(BASELINE)), worse = [];
    for (const v in current) for (const p in current[v]) if (current[v][p] > (old[v]?.[p] || 0)) worse.push(`${v} ${p}: ${old[v]?.[p] || 0} → ${current[v][p]}`);
    if (worse.length) { console.error('More overlaps than the baseline:\n  ' + worse.join('\n  ')); process.exit(1); }
    console.log('No more overlaps than the baseline.');
  }
}

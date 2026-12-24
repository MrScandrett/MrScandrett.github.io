#!/usr/bin/env node
// Measures how the Fake Book draws its lead sheets: what touches what, how far a chord name or a word has slid
// from its note, how evenly the lines are filled, and how each tune prints. Real browser, real fonts, every tune.
//
//   node scripts/audit/audit-lead-sheets.mjs                       every tune on a phone, a tablet, a laptop, a projector and paper
//   node scripts/audit/audit-lead-sheets.mjs --match=greensleeves --views=phone,print --show=chord/chord
//   node scripts/audit/audit-lead-sheets.mjs --set='{"measureShapes":true}'     with some settings changed
//   --check / --save-baseline   docs/lead-sheet-baseline.json, a ratchet: a number may fall, never rise
//   --out=FILE  every finding   --shots=DIR  a picture of each tune in --match
//
// It starts its own server. Glyphs, beams and curves are cut into thin slices, so a flat's narrow top doesn't
// count as touching the note above it.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { serveStatic } from '../../lib/static-server.mjs';

const REPO = path.resolve(import.meta.dirname, '../..'), BASELINE = path.join(REPO, 'docs/lead-sheet-baseline.json');
const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const VIEWS = { phone: [390, 844], tablet: [820, 1180], laptop: [1366, 768], projector: [1920, 1080], print: [694, 915] };
const views = args.views ? String(args.views).split(',') : Object.keys(VIEWS);
const all = JSON.parse(fs.readFileSync(path.join(REPO, 'data/fake-book.json'), 'utf8')).tunes.map(t => t.id);
const ids = args.match ? all.filter(id => String(args.match).split(',').some(m => id.includes(m))) : all;

/* Runs in the page. svg → { S, W, pairs: [{ pair, bar, a, b }], slid, words, lines } */
function measure() {
  const canvas = window.__inkCanvas || (window.__inkCanvas = document.createElement('canvas').getContext('2d'));
  const cuts = window.__cuts || (window.__cuts = new Map());
  const KINDS = [['chord', 'fb-chord'], ['lyric', 'fb-lyric'], ['hyphen', 'fb-lyric-hyph'], ['extender', 'fb-lyric-ext'], ['section', 'fb-section-tag'], ['barno', 'fb-barnum'], ['tuplet', 'fb-tuplet'],
    ['bracket', 'fb-tuplet-br'], ['finger', 'fb-digit'], ['dyn', 'fb-dyn'], ['breath', 'fb-breath'], ['name', 'fb-name'], ['label', 'fb-vlabel'], ['key', 'fb-row-key'], ['count', 'fb-lead-count'], ['time', 'fb-timesig'],
    ['clef', 'fb-clef'], ['keysig', 'fb-keysig'], ['stroke', 'fb-stroke'], ['stac', 'fb-stac'], ['slur', 'fb-slur'], ['tie', 'fb-tie'], ['beam', 'fb-beam'], ['stem', 'fb-stem'], ['head', 'fb-head'], ['head', 'fb-nhead'],
    ['rest', 'fb-rest'], ['rest', 'fb-restg'], ['fret', 'fb-tab-fret'], ['hand', 'fb-tab-hand']];
  const SKIP = '.fb-bar,.fb-note-hit,.fb-tn-hit,.fb-staffline,foreignObject,title,.fb-tab-bg,.fb-pos,clipPath,defs';
  const roots = [...document.querySelectorAll('.fb-print-root .fb-print-score > svg')];
  const svgs = roots.length ? roots : [document.querySelector('#fakebook svg.fb-svg')];
  const out = { pairs: [], slid: [], words: [], lines: [], S: 0, pages: roots.length, stems: [] };
  for (const svg of svgs) {
    if (!svg) continue;
    const base = svg.getCTM().inverse(), W = svg.viewBox.baseVal.width, list = [];
    const staff = svg.querySelectorAll('.fb-staffline'), S = Math.abs(staff[1].getAttribute('y1') - staff[0].getAttribute('y1')), row = S / 6;
    out.S = S; out.W = W; out.px = svg.getBoundingClientRect().width / W || 1;
    const kindOf = el => {
      for (const [k, c] of KINDS) if (el.closest('.' + c)) return k;
      const glyph = el.closest('.mn-glyph');
      if (glyph) return glyph.closest('.fb-n,.fb-bn,.fb-v2n') ? (glyph.dataset.kind || 'sign') : 'sign';
      if (el.tagName === 'circle' && el.closest('.fb-n,.fb-bn,.fb-v2n')) return 'dot';
      return null;
    };
    const slice = path => {
      const d = path.getAttribute('d');
      if (cuts.has(d)) return cuts.get(d);
      const n = path.getTotalLength(), k = Math.min(600, Math.max(40, Math.ceil(n / 12))), pts = [];
      for (let i = 0; i <= k; i++) { const p = path.getPointAtLength(n * i / k); pts.push([p.x, p.y]); }
      cuts.set(d, pts); return pts;
    };
    const boxRows = (x, y, w, h) => { const r = []; for (let i = Math.floor(y / row); i <= Math.floor((y + h) / row); i++) r.push([i, x, x + w]); return r; };
    // A printed page holds the whole sheet and shows one slice of it, so only count what this page shows.
    const vb = svg.viewBox.baseVal, shown = y => !roots.length || (y >= vb.y && y <= vb.y + vb.height);
    const systems = [...svg.querySelectorAll('.fb-system')].filter(g => { const b = g.querySelector('.fb-staffline'); return !b || shown(+b.getAttribute('y1')); });
    svg.querySelectorAll('text,path,rect,line,circle,ellipse').forEach(el => {
      if (!systems.includes(el.closest('.fb-system')) && el.closest('.fb-system')) return;
      if (el.closest(SKIP) || el.parentNode.closest('.fb-nhead') && el.tagName !== 'ellipse') return;
      const kind = kindOf(el);
      if (!kind || el.getAttribute('fill') === 'transparent') return;
      const m = base.multiply(el.getCTM()), T = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
      let rows, text = '';
      if (el.tagName === 'text') {
        const b = el.getBBox(), cs = getComputedStyle(el); text = el.textContent;
        if (!b.width) return;
        canvas.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        const ink = canvas.measureText(text), [x, y] = T(b.x, 0), base2 = T(0, Number(el.getAttribute('y')))[1];
        rows = boxRows(x, base2 - ink.actualBoundingBoxAscent, b.width * m.a, ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent);
      } else if (el.tagName === 'path') {
        const by = new Map(), pts = slice(el), open = el.getAttribute('fill') === 'none' || kind === 'slur';
        let prev = null;
        for (const [px, py] of pts) {
          const [x, y] = T(px, py), r = Math.floor(y / row), key = open ? r + ':' + Math.floor(x / row) : r, s = by.get(key);
          if (s) { s[1] = Math.min(s[1], x); s[2] = Math.max(s[2], x); } else by.set(key, [r, x, x]);
          prev = [x, y];
        }
        rows = [...by.values()];
      } else { const b = el.getBBox(), [x1, y1] = T(b.x, b.y), [x2, y2] = T(b.x + b.width, b.y + b.height), sw = kind === 'stem' ? .06 * S : 0; rows = boxRows(Math.min(x1, x2) - sw, Math.min(y1, y2), Math.abs(x2 - x1) + 2 * sw, Math.abs(y2 - y1)); }
      const group = el.closest('.fb-n,.fb-bn,.fb-v2n');
      list.push({ kind, rows, text, el, group, sys: systems.indexOf(el.closest('.fb-system')), x1: Math.min(...rows.map(r => r[1])), x2: Math.max(...rows.map(r => r[2])) });
    });
    const bars = systems.map(s => [...s.querySelectorAll('.fb-bar')].map(b => ({ i: +b.dataset.bar, x: +b.getAttribute('x'), w: +b.getAttribute('width') })));
    const barOf = s => { const near = (bars[s.sys] || []).find(b => s.x1 >= b.x - 1 && s.x1 < b.x + b.w); return near ? near.i : s.sys >= 0 && bars[s.sys][0] ? bars[s.sys][0].i : -1; };
    const byRow = new Map(), found = new Map();
    list.forEach((s, id) => s.rows.forEach(([r, a, b]) => { if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push([a, b, id]); }));
    // Drawn to touch: a note with its own parts, beams with the stems they join, a tie or slur with its notes.
    const OK = new Set(['beam/stem', 'beam/beam', 'head/tie', 'slur/stem', 'head/slur', 'stem/tie', 'slur/tie', 'sign/sign', 'section/section', 'stem/stem', 'time/time', 'tie/tie', 'clef/tie', 'stroke/stroke', 'slur/slur', 'bracket/tuplet', 'bracket/bracket', 'keysig/keysig', 'dot/tie', 'finger/finger', 'beam/slur', 'beam/tie', 'slur/stac', 'fret/fret', 'dyn/dyn']);
    byRow.forEach(items => {
      items.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length && items[j][0] < items[i][1] - .02 * S; j++) {
        const A = list[items[i][2]], B = list[items[j][2]];
        if (A === B || (A.group && A.group === B.group && !(A.kind === 'sign' && B.kind === 'sign'))) continue;
        const pair = [A.kind, B.kind].sort().join('/');
        if (OK.has(pair)) continue;
        const thin = Math.min(items[i][1] - items[i][0], items[j][1] - items[j][0]), deep = Math.min(items[i][1], items[j][1]) - items[j][0];
        if (deep < Math.min(.12 * S, thin * .9)) continue;
        const key = items[i][2] < items[j][2] ? items[i][2] + '-' + items[j][2] : items[j][2] + '-' + items[i][2];
        if (!found.has(key)) found.set(key, { pair, A, B, n: 0 });
        found.get(key).n++;
      }
    });
    found.forEach(f => { if (f.n > 1) out.pairs.push({ pair: f.pair, bar: barOf(f.A), a: f.A.text, b: f.B.text, at: [f.A.x1 / S, f.B.x1 / S, f.A.x2 / S, f.B.x2 / S, f.A.rows[0][0] / 6].map(v => +v.toFixed(1)) }); });
    // Off the paper.
    list.forEach(s => { if (s.x1 < -1 || s.x2 > W + 1) out.pairs.push({ pair: s.kind + '/edge', bar: barOf(s), a: s.text, b: '' }); });
    // A chord name should start over its beat, and a word sit under its note.
    const heads = list.filter(s => s.kind === 'head' && s.group.classList.contains('fb-n')), view = window.FakeBook.state().view;
    list.filter(s => s.kind === 'chord').forEach(s => {
      const c = view.writtenChords[+(s.el.closest('[data-ci]') || s.el).dataset.ci], note = c && view.written.findIndex(e => e.p && Math.abs(e.start - c.start) < .001);
      if (note === undefined || note < 0) return;
      const h = heads.find(x => +x.group.dataset.idx === note && x.sys === s.sys);
      if (h) out.slid.push([(s.x1 - h.x1) / S, c.bar, s.text]);
    });
    list.filter(s => s.kind === 'lyric').forEach(s => {
      const g = s.el.closest('.fb-lyr'), h = g && heads.find(x => x.group.dataset.idx === g.dataset.idx && x.sys === s.sys);
      if (h) out.words.push([((s.x1 + s.x2) - (h.x1 + h.x2)) / 2 / S, barOf(s), s.text]);
    });
    // Long stems, and how much of each line the music really needs.
    list.filter(s => s.kind === 'stem').forEach(s => { const n = s.rows.length / 6; if (n > 9) out.stems.push([n, barOf(s)]); });
    systems.forEach((s, i) => { const b = bars[i].length ? bars[i] : [], hs = list.filter(x => x.sys === i && x.kind === 'head'); out.lines.push({ bars: b.filter(x => x.i > 0).length, notes: hs.length, w: b.reduce((n, x) => n + x.w, 0) / S }); });
  }
  if (roots.length) { const label = document.querySelector('.fb-print-root text.fb-chord'); out.staffMm = out.S * out.px * 4 * 25.4 / 96; out.chordPt = label ? parseFloat(getComputedStyle(label).fontSize) * out.px * .75 : 0; }
  return out;
}

const server = await serveStatic(REPO);
const browser = await chromium.launch({ executablePath: findChromium(['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH']), args: ['--mute-audio'] });
const detail = [], saved = { ...(args.set ? JSON.parse(args.set) : {}) };
async function run(view, part) {
  const [width, height] = VIEWS[view], page = await browser.newPage({ viewport: { width, height }, isMobile: view === 'phone', hasTouch: view === 'phone' });
  page.on('pageerror', e => detail.push({ view, id: page.__id, error: e.message }));
  await page.addInitScript(o => { if (!localStorage.getItem('fakebook:v1')) localStorage.setItem('fakebook:v1', JSON.stringify(o)); }, { tune: part[0], ...saved });
  await page.route(/fonts\.googleapis|youtube|jsdelivr/, r => r.abort());
  await page.goto(server.origin + '/lessons/music/theory/fake-book.html#tune=' + part[0]);
  await page.waitForSelector('#fakebook.is-ready svg.fb-svg');
  await page.evaluate(() => document.fonts.ready);
  if (view === 'print') await page.emulateMedia({ media: 'print' });
  for (const id of part) {
    page.__id = id;
    await page.evaluate(next => new Promise(done => {
      if (window.FakeBook.state().tune.id === next) return done();
      window.addEventListener('hashchange', () => setTimeout(done, 0), { once: true }); location.hash = 'tune=' + next;
    }), id);
    if (view === 'print') await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const got = await page.evaluate(measure);
    if (args.shots) { fs.mkdirSync(String(args.shots), { recursive: true }); const file = path.join(String(args.shots), id + '-' + view + '.png');
      if (view === 'print') { const p = await page.$('.fb-print-page'); if (p) await p.screenshot({ path: file }); } else await page.locator('#fakebook svg.fb-svg').first().screenshot({ path: file }); }
    if (view === 'print') await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    detail.push({ view, id, ...got });
  }
  await page.close();
}
const LANES = ids.length > 40 ? 2 : 1;
await Promise.all(views.flatMap(v => Array.from({ length: LANES }, (_, i) => run(v, ids.filter((_, k) => k % LANES === i)))));
await browser.close(); await server.close();

const table = {}, more = {}, bump = (t, view, key, n = 1) => { (t[key] = t[key] || {})[view] = (t[key][view] || 0) + n; };
for (const d of detail) {
  if (d.error) { bump(table, d.view, 'page error'); console.error(d.view, d.id, d.error); continue; }
  d.pairs.forEach(p => bump(table, d.view, p.pair));
  bump(more, d.view, 'chord names over notes', d.slid.length); d.slid.forEach(([x]) => { if (Math.abs(x) > 1.5) bump(table, d.view, 'chord slid > 1.5 spaces'); });
  bump(more, d.view, 'words', d.words.length); d.words.forEach(([x]) => { if (Math.abs(x) > 1) bump(table, d.view, 'word slid > 1 space'); });
  bump(more, d.view, 'lines', d.lines.length);
  const most = Math.max(...d.lines.map(l => l.bars)), last = d.lines.at(-1);
  if (d.lines.length > 1 && last.bars === 1 && most > 1) bump(table, d.view, 'one bar alone on the last line');
  if (d.lines.length > 2 && d.lines.some((l, i) => i && i < d.lines.length - 1 && l.bars === 1 && most > 2)) bump(table, d.view, 'one bar alone in the middle');
  if (d.stems.length) bump(table, d.view, 'stem over 9 spaces', d.stems.length);
  if (d.pages) { bump(more, d.view, 'pages', d.pages); d.small = d.staffMm < 5.2; if (d.small) bump(table, d.view, 'printed staff under 5.2 mm'); }
}
const show = (title, t) => { const keys = Object.keys(t).sort((a, b) => Object.values(t[b]).reduce((x, y) => x + y) - Object.values(t[a]).reduce((x, y) => x + y)); console.log(title.padEnd(32) + views.map(v => v.padStart(10)).join('')); keys.forEach(k => console.log(k.padEnd(32) + views.map(v => String(t[k][v] || 0).padStart(10)).join(''))); };
show(ids.length + ' tunes', table); console.log(''); show('of', more);
if (args.show) detail.forEach(d => (d.pairs || []).filter(p => p.pair === args.show).slice(0, 3).forEach(p => console.log(d.view, d.id, 'bar', p.bar, p.a, '|', p.b, p.at ? 'at ' + p.at.join(' ') : '')));
if (args.out) fs.writeFileSync(String(args.out), JSON.stringify(detail));
if (args['save-baseline']) { if (args.match || args.views || args.set) { console.error('The baseline covers every tune and view.'); process.exit(2); } fs.writeFileSync(BASELINE, JSON.stringify(table, null, 2) + '\n'); }
if (args.check) {
  const old = JSON.parse(fs.readFileSync(BASELINE, 'utf8')), worse = [];
  for (const k in table) for (const v in table[k]) if (table[k][v] > (old[k]?.[v] || 0)) worse.push(v + ' ' + k + ': ' + (old[k]?.[v] || 0) + ' → ' + table[k][v]);
  if (worse.length) { console.error('Worse than the baseline:\n  ' + worse.join('\n  ')); process.exit(1); }
  console.log('No worse than the baseline.');
}

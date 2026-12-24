// Every composer selection, checked in the real composer page: every instrument version, screen size, theme and skin, and playback.
//   node scripts/audit/audit-composers.mjs                       every sweep in Chromium (long; run one at a time while working)
//   node scripts/audit/audit-composers.mjs --sweep=parts         every selection in all nine instrument versions
//   node scripts/audit/audit-composers.mjs --sweep=sizes         every selection, notation and tablature, from a 320px phone to 4K, panels open
//   node scripts/audit/audit-composers.mjs --sweep=looks         every composer in every theme and every skin: contrast and layout
//   node scripts/audit/audit-composers.mjs --sweep=play          every selection plays, moves and stops
// Options: --browser=webkit  --match=bach (composer or piece)  --jobs=3  --root=dist  --out=report.json
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit, firefox } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { serveStatic } from '../../lib/static-server.mjs';
import { SIZES, measureLayout } from '../../lib/layout-rules.mjs';

const REPO = path.resolve(import.meta.dirname, '../..');
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=') || true]; }));
const engine = args.browser || 'chromium', jobs = Number(args.jobs) || 3, sweeps = args.sweep ? String(args.sweep).split(',') : ['parts', 'sizes', 'looks', 'play'];
const MODES = ['original', 'piano', 'melody', 'violin', 'alto', 'tenor', 'guitar', 'guitar-solo', 'bass'];
const catalog = JSON.parse(fs.readFileSync(path.join(REPO, 'data/composer-workspaces.json')));
const work = Object.entries(catalog).map(([composer, entry]) => ({ composer, scores: entry.scores.filter(id => !args.match || composer.includes(args.match) || String(args.match).split(',').some(m => id.includes(m))) })).filter(w => w.scores.length);
if (!work.length) { console.error('Nothing matches.'); process.exit(2); }

const server = await serveStatic(path.resolve(REPO, args.root || '.'));
const browser = engine === 'chromium' ? await chromium.launch({ executablePath: findChromium(['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH']), args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }) : await (engine === 'webkit' ? webkit : firefox).launch();
const faults = [], add = (sweep, where, rule, note) => { const f = { sweep, where, rule, note: String(note).slice(0, 240) }; faults.push(f); console.log(`✗ ${sweep} ${where} · ${rule}: ${f.note}`); };
let checked = 0;
const PHONE = { chromium: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', webkit: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' };

async function open(composer, { size = SIZES[1], first } = {}) {
  // Without a phone's name, a touch screen reads as a headset and switches VR mode on.
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: !!size.touch, ...(size.touch && { userAgent: PHONE[engine] || PHONE.chromium }), reducedMotion: 'reduce', serviceWorkers: 'block' });
  await context.addInitScript(() => {
    // The panels under a score wait for a quiet moment; here they come at once.
    window.requestIdleCallback = fn => setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 50 }), 0);
    if (!Object.isFrozen(window)) window.cancelIdleCallback = clearTimeout;
  });
  // Outside hosts and the animated backgrounds are left out: neither changes what is measured, and the backgrounds are heavy.
  await context.route(url => url.origin !== server.origin || /\/canvas-bg[^/]*\.js$/.test(url.pathname), r => r.abort());
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|access control|Not allowed to load/i.test(m.text())) errors.push(m.text()); });
  await page.goto(`${server.origin}/lessons/music/pioneers/${composer}.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => { const w = document.querySelector('#bv-work'); return w && !w.disabled && document.querySelector('#bv-score .se-workspace'); });
  if (first) await choose(page, first);
  return { page, errors, close: () => context.close().catch(() => {}) };
}
async function choose(page, id) {
  await page.evaluate(id => { const w = document.querySelector('#bv-work'); if (w.value === id) return; w.value = id; w.dispatchEvent(new Event('change', { bubbles: true })); }, id);
  await page.waitForFunction(id => document.querySelector('#bv-work').value === id && document.querySelector('#bv-score').scorePlayer && document.querySelector('#bv-score .se-workspace') && !document.querySelector('#composer-studio .se-loading'), id);
}
const setMode = (page, mode) => page.evaluate(mode => { const m = document.querySelector('#bv-mode'); if (m.value !== mode) { m.value = mode; m.dispatchEvent(new Event('change', { bubbles: true })); } }, mode);
const panels = page => page.waitForFunction(() => { const f = document.querySelector('#bv-score'); return !f.scoreData?.guide?.length || f.scoreMap || f.scorePlayer.model.count < 4; }, null, { timeout: 15000 }).then(() => true, () => false);

// Runs in the page: what one version of a score looks and sounds like.
function inspect(mode) {
  const out = [], bad = (rule, note) => out.push([rule, note]), fig = document.querySelector('#bv-score'), player = fig.scorePlayer, m = player?.model;
  if (!m) return [['no score', document.querySelector('#bv-note').textContent]];
  const markup = fig.innerHTML, broken = /[^<>"]{0,30}(?:NaN|undefined|\[object )[^<>"]{0,30}/.exec(markup); if (broken) bad('broken text', broken[0]);
  if (/undefined|could not be displayed/.test(document.querySelector('#bv-note').textContent)) bad('message', document.querySelector('#bv-note').textContent);
  if (!fig.querySelector('.se-ev')) bad('blank score', mode);
  if (fig.querySelectorAll('.se-measure').length !== m.count) bad('bars missing', fig.querySelectorAll('.se-measure').length + ' of ' + m.count);
  const total = player.clock?.total; if (!(total > 1 && total < 3600)) bad('length', total);
  const shift = Number(m.score.playbackTranspose) || 0, range = { violin: [55, 100], alto: [49, 80], tenor: [44, 75], guitar: [40, 88], 'guitar-solo': [40, 88], bass: [28, 67], piano: [21, 108] }[mode];
  if (range && m.score.tablature?.tuning) range[0] = Math.min(...m.score.tablature.tuning);   // drop D reaches lower
  if (range) { let off = 0, n = 0; m.staves.forEach(st => st.bars.forEach(b => b.events.forEach(e => (e.pitches || []).forEach(p => { n++; const s = p.midi + shift + (st.sounding || 0); if (s < range[0] || s > range[1]) off++; })))); if (off) bad('off the instrument', off + ' of ' + n + ' notes'); if (!n) bad('no notes', mode); }
  if (/^(guitar|guitar-solo|bass)$/.test(mode)) { if (!fig.querySelector('.se-tablature')) bad('no tablature', mode); const lost = (m.guitarTabBars || []).flat().flatMap(g => g.notes || []).filter(n => n.fret == null || n.fret < 0 || n.fret > 24).length; if (lost) bad('no fret', lost + ' notes'); }
  return out;
}
// Runs in the page: words too faint to read in the score and its panels, and notes too faint against the paper.
function faint() {
  const parse = c => { const n = (c.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number), k = c.startsWith('color(') ? 255 : 1; return [n[0] * k, n[1] * k, n[2] * k, n[3] == null ? 1 : n[3]]; };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3]));
  const ground = el => { const stack = []; for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n), c = parse(s.backgroundColor); if (s.backgroundImage !== 'none' && c[3] < 1) return null; if (c[3] > 0) stack.push(c); if (c[3] >= 1) break; } if (!stack.length || stack.at(-1)[3] < 1) return null; return stack.reverse().reduce((b, c) => over(c, b), [255, 255, 255]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, out = new Map();
  const root = document.querySelector('#composer-studio');
  for (const el of root.querySelectorAll('*')) {
    if (el.closest('svg, option, [disabled], [aria-disabled=true]') || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const s = getComputedStyle(el), bg = ground(el); if (!bg) continue;
    const c = parse(s.color), size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5, r = ratio(over(c, bg), bg);
    if (r < need - 0.05) { const key = el.localName + '.' + String(el.className).split(' ')[0]; if (!out.has(key)) out.set(key, r.toFixed(2) + ' "' + el.textContent.trim().slice(0, 30) + '"'); }
  }
  const ink = root.querySelector('.se-ev path, .se-ev use, .se-ev text'), bg = ink && ground(ink.closest('svg').parentElement);
  if (bg) { const s = getComputedStyle(ink), f = ink.localName === 'use' ? s.color : s.fill; if (f !== 'none') { const r = ratio(over(parse(f), bg), bg); if (r < 4.5) out.set('notes', r.toFixed(2)); } }
  return [...out];
}
// The contrast guard repaints a moment after a change: read until nothing is faint twice running, or give it 4 seconds and believe what is left.
async function settledFaint(page) {
  let clean = 0, last = [];
  for (const end = Date.now() + 4000; clean < 2 && Date.now() < end;) { await page.waitForTimeout(300); last = await page.evaluate(faint); clean = last.length ? 0 : clean + 1; }
  return last;
}
const openPanels = page => page.evaluate(() => document.querySelectorAll('#bv-score details, .bv-settings').forEach(d => { d.open = true; }));
// The map's blocks are to scale, and a press anywhere on their row counts, so a narrow one isn't a small target.
const measured = async (page, size) => (await page.evaluate(measureLayout, { touch: !!size.touch, laptop: false, width: size.width })).filter(i => !/small-target/.test(i.rule) || !/se-map-block/.test(i.el)).filter(i => i.rule === 'page-scroll' || (i.rule !== 'pinned' && /\b(se|bv|sn)-|#(composer|bv)/.test(i.el + ' ' + i.note)));   // the rest of the page belongs to audit:layout

// Labels, the header and the notation refit a moment after a resize: a fault counts only if it is still there 3 seconds later.
async function layout(page, size) {
  let found = await measured(page, size);
  for (const end = Date.now() + 3000; found.length && Date.now() < end;) { await page.waitForTimeout(400); found = await measured(page, size); }
  return found;
}

const SWEEPS = {
  async parts({ composer, scores }) {
    const { page, errors, close } = await open(composer);
    try {
      for (const id of scores) {
        await setMode(page, 'original'); await choose(page, id);
        for (const mode of MODES) {
          errors.length = 0; await setMode(page, mode); const ready = await panels(page);
          if (!ready) add('parts', `${id}/${mode}`, 'panels', 'the guide never finished');
          for (const [rule, note] of await page.evaluate(inspect, mode)) add('parts', `${id}/${mode}`, rule, note);
          for (const e of new Set(errors)) add('parts', `${id}/${mode}`, 'error', e);
          checked++;
        }
      }
    } finally { await close(); }
  },
  async sizes({ composer, scores }) {
    for (const touch of [true, false]) {
      const set = SIZES.filter(s => !!s.touch === touch), { page, errors, close } = await open(composer, { size: set[0] });
      try {
        for (const id of scores) {
          errors.length = 0; await setMode(page, 'original'); await choose(page, id); await panels(page); await openPanels(page);
          for (const mode of ['original', 'guitar-solo']) {
            if (mode !== 'original') { await setMode(page, mode); await panels(page); await openPanels(page); }
            for (const size of mode === 'original' ? set : set.filter((_, i) => i % 3 === 0)) {
              await page.setViewportSize({ width: size.width, height: size.height }); await page.waitForTimeout(220);
              for (const i of await layout(page, size)) add('sizes', `${id}/${mode}@${size.name}`, i.rule, `${i.el} ${i.note}`);
              checked++;
            }
          }
          for (const e of new Set(errors)) add('sizes', id, 'error', e);
        }
      } finally { await close(); }
    }
  },
  async looks({ composer, scores }) {
    const { page, errors, close } = await open(composer, { size: SIZES.find(s => s.name === 'tablet-768'), first: scores[0] });
    try {
      await panels(page); await openPanels(page);
      const themes = await page.evaluate(() => window.ClassroomOSThemeRegistry.IDS);
      for (const theme of themes) {
        await page.evaluate(t => window.ClassroomOSThemeLighting.setTheme(t), theme);
        if (!await page.waitForFunction(t => document.documentElement.dataset.theme === t, theme, { timeout: 10000 }).then(() => true, () => false)) add('looks', `${composer} ${theme}`, 'theme', 'page shows ' + await page.evaluate(() => document.documentElement.dataset.theme));
        for (const [el, note] of await settledFaint(page)) add('looks', `${composer} ${theme}`, 'faint', el + ' ' + note);
        checked++;
      }
      for (const theme of ['day', 'night']) {
        await page.evaluate(t => window.ClassroomOSThemeLighting.setTheme(t), theme);
        await page.evaluate(async () => { if (!window.ClassroomOSSkins) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/assets/js/skin-registry.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); });
        for (const skin of await page.evaluate(() => window.ClassroomOSSkins.IDS)) {
          await page.evaluate(id => { const k = window.ClassroomOSSkins; k.set(id); }, skin);
          const worn = await page.waitForFunction(id => document.documentElement.dataset.skin === id && (id === 'glass' || document.querySelector('link[data-classroomos-skin]')?.sheet), skin, { timeout: 20000 }).then(() => true, () => false); if (!worn) add('looks', `${composer} ${skin}`, 'skin', 'never put on');
          for (const [el, note] of await settledFaint(page)) add('looks', `${composer} ${theme}+${skin}`, 'faint', el + ' ' + note);
          for (const name of theme === 'day' ? ['phone-390', 'tablet-768'] : []) { const size = SIZES.find(s => s.name === name); await page.setViewportSize({ width: size.width, height: size.height }); await page.waitForTimeout(250); for (const i of await layout(page, size)) add('looks', `${composer} ${skin}@${name}`, i.rule, `${i.el} ${i.note}`); }
          checked++;
        }
      }
      for (const e of new Set(errors)) add('looks', composer, 'error', e);
    } finally { await close(); }
  },
  async play({ composer, scores }) {
    const { page, errors, close } = await open(composer);
    try {
      for (const id of scores) {
        errors.length = 0; await setMode(page, 'original'); await choose(page, id);
        await page.locator('#bv-score .se-play').first().click();
        const went = await page.waitForFunction(() => { const p = document.querySelector('#bv-score').scorePlayer; return p.playing && p.voices.size && p.heardBeat() > 0.25; }, null, { timeout: 30000 }).then(() => true, () => false);
        if (!went) add('play', id, 'silent', await page.evaluate(() => { const p = document.querySelector('#bv-score').scorePlayer; return `playing ${p.playing}, loading ${p.loading}, voices ${p.voices.size}`; }));
        else if (!await page.evaluate(() => document.querySelector('#bv-score .score-current, #bv-score .se-ev.is-playing, #bv-score .se-ev.on, #bv-score .se-lit'))) add('play', id, 'nothing lit', 'no bar or note marked while playing');
        await page.locator('#bv-score .se-stop').first().click();
        if (await page.evaluate(() => { const p = document.querySelector('#bv-score').scorePlayer; return p.playing || p.voices.size; })) add('play', id, 'did not stop', '');
        for (const e of new Set(errors)) add('play', id, 'error', e);
        checked++;
      }
    } finally { await close(); }
  },
};

const started = Date.now();
for (const sweep of sweeps) {
  // Long catalogues are split so the last worker isn't left with all of Bach.
  const queue = sweep === 'looks' ? [...work] : work.flatMap(w => { const out = []; for (let i = 0; i < w.scores.length; i += 6) out.push({ composer: w.composer, scores: w.scores.slice(i, i + 6) }); return out; });
  await Promise.all(Array.from({ length: jobs }, async () => { while (queue.length) { const job = queue.shift(); try { await SWEEPS[sweep](job); } catch (e) { add(sweep, job.composer + ' ' + job.scores.join(','), 'stopped', e.message.split('\n')[0]); } } }));
  console.log(`${sweep} in ${engine}: ${checked} checks so far, ${faults.length} faults, ${Math.round((Date.now() - started) / 1000)}s`);
}
await browser.close(); await server.close();
if (args.out) fs.writeFileSync(args.out, JSON.stringify(faults, null, 1));
const tally = {}; faults.forEach(f => { const k = `${f.sweep} · ${f.rule}`; tally[k] = (tally[k] || 0) + 1; });
console.log(faults.length ? Object.entries(tally).map(([k, n]) => `${n}  ${k}`).join('\n') : 'No faults.');
process.exit(faults.length ? 1 : 0);

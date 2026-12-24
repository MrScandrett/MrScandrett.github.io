#!/usr/bin/env node
// Formula readiness audit: is every formula the explainer upgrades right, and does it look right?
//
//   node scripts/audit/audit-formulas.mjs [--match=<path fragment>] [--width=1280] [--phone]
//                                   [--out=report.json] [--base=http://localhost:8080]
//                                   [--check] [--save-baseline] [--verbose]
//
// Needs `node serve-local.js`. Every page whose HTML has formula markup is loaded, the engine
// is run (it normally waits until a formula scrolls into view), and each upgraded formula is
// opened and stepped through symbol by symbol. `--phone` also repeats the layout checks at
// 390×844.
//
// Accuracy (errors unless noted):
//   lab-init        the lab's starting values give no answer
//   lab-dead        a slider gives no answer anywhere on its range
//   lab-flat        moving a slider never changes the answer (warning: the symbol isn't in the maths)
//   line-mismatch   a hand-written result line disagrees with the formula's own function
//   work-mismatch   the worked arithmetic shown ("6 ÷ 2 × 3 = 1") doesn't evaluate to the answer
//                   shown, read the way a student reads it (× and ÷ left to right)
//   catalog-gap     a catalog formula left some of the page's symbols unexplained (warning:
//                   usually the wrong catalog entry matched)
// Visual:
//   panel-offscreen / panel-overflow / formula-overflow / text-clipped / token-hidden
//   blank-canvas    a picture drew nothing but its background
//   bad-text        NaN, undefined, Infinity, null or [object …] in the panel
//   empty-copy      a symbol with no title or explanation
//   page-error      a script error while the formula was opened
//
// `--check` exits 1 when a page has more errors of a kind than docs/formula-audit-baseline.json
// allows (the baseline is a ratchet: fix the formula, then `--save-baseline`).

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findChromium } from '../../lib/find-chromium.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v = 'true'] = a.replace(/^--/, '').split('=');
  return [k, v];
}));
const base = (args.base || 'http://localhost:8080').replace(/\/$/, '');
const width = Number(args.width || 1280);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BASELINE = path.join(root, 'docs/formula-audit-baseline.json');

// ── which pages ────────────────────────────────────────────────────────────
const MARKUP = /data-formula|class="[^"]*(?:formula|equation|(?:^|[\s-])eqn?(?=[\s"]))/;
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(path.relative(root, p));
  }
  return out;
}
export function formulaPages() {
  const top = fs.readdirSync(root).filter((f) => f.endsWith('.html'));
  return [...top, ...walk(path.join(root, 'lessons'))]
    .filter((p) => MARKUP.test(fs.readFileSync(path.join(root, p), 'utf8')))
    .sort();
}

// ── an independent reader for the lab's worked arithmetic ─────────────────
// The engine writes "π × 3² + (−2) ÷ 4 = 27.8". This evaluates the left side the way it reads
// on screen (no hidden brackets), so a display that drops a bracket the maths needs shows up.
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', '·': '.' };
export function readShownNumber(text) {
  const m = String(text).replace(/,/g, '').match(/([−-]?\d+(?:\.\d+)?)(?:\s*×\s*10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/);
  if (!m) return NaN;
  const mant = parseFloat(m[1].replace('−', '-'));
  return m[2] ? mant * Math.pow(10, parseInt(m[2].split('').map((c) => SUP[c]).join(''), 10)) : mant;
}
export function evalShown(text) {
  const src = String(text).replace(/\s+/g, '');
  let i = 0;
  const FUN = { sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp };
  const fail = () => { throw new Error('cannot read "' + text + '" at ' + i); };
  function sup() {
    let s = '';
    while (i < src.length && SUP[src[i]] !== undefined && src[i] !== '·') s += SUP[src[i++]];
    return s ? parseFloat(s) : null;
  }
  function withPower(v) {
    const p = sup();
    return p === null ? v : Math.pow(v, p);
  }
  function primary() {
    const c = src[i];
    if (c === '(') { i++; const v = expr(); if (src[i++] !== ')') fail(); return withPower(v); }
    if (c === '|') { i++; const v = expr(); if (src[i++] !== '|') fail(); return withPower(Math.abs(v)); }
    if (c === '√') { i++; return Math.sqrt(primary()); }
    if (c === 'π') { i++; return withPower(Math.PI); }
    if (c === '½' || c === '¼' || c === '¾' || c === '⅓' || c === '⅔') {
      i++; return withPower({ '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }[c]);
    }
    const fm = src.slice(i).match(/^(sqrt|ln|log|exp)(?=\()/);
    if (fm) { i += fm[1].length; return FUN[fm[1]](primary()); }
    const nm = src.slice(i).match(/^\d+(?:\.\d+)?/);
    if (nm) {
      i += nm[0].length;
      let v = parseFloat(nm[0]);
      v = withPower(v);
      // fmtNum's scientific form: 1.5×10⁻³
      const sci = src.slice(i).match(/^×10(?=[⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/);
      if (sci) { i += sci[0].length; v *= Math.pow(10, sup()); }
      return v;
    }
    return fail();
  }
  function unary() {
    if (src[i] === '−' || src[i] === '-') { i++; return -unary(); }
    return primary();
  }
  function term() {
    let v = unary();
    for (;;) {
      if (src[i] === '×') { i++; v *= unary(); } else if (src[i] === '÷') { i++; v /= unary(); } else return v;
    }
  }
  function expr() {
    let v = term();
    for (;;) {
      if (src[i] === '+') { i++; v += term(); } else if (src[i] === '−' || src[i] === '-') { i++; v -= term(); } else return v;
    }
  }
  const v = expr();
  if (i !== src.length) fail();
  return v;
}
// Do two numbers agree to the precision fmtNum shows them (3 significant figures, about)?
export function agrees(a, b, rel = 0.012) {
  if (!isFinite(a) || !isFinite(b)) return !isFinite(a) && !isFinite(b);
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return Math.abs(a - b) <= Math.max(rel * scale, 0.0015);
}

// ── runs inside the page ───────────────────────────────────────────────────
async function auditInPage(opts) {
  const FX = window.ClassroomOSFormulaExplainer;
  const raf = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const results = [];
  const boxes = Array.from(document.querySelectorAll('[data-fx-upgraded]'));
  const BAD = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object |(?:^|[\s=(])null\b/;
  function describe(el) {
    if (!el) return '';
    const cls = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + cls;
  }
  function painted(canvas) {
    if (!canvas.width || !canvas.height) return 0;
    const ctx = canvas.getContext('2d');
    const { width: w, height: h } = canvas;
    const data = ctx.getImageData(0, 0, w, h).data;
    let ink = 0, n = 0;
    const stepX = Math.max(1, Math.floor(w / 90)), stepY = Math.max(1, Math.floor(h / 60));
    for (let y = 0; y < h; y += stepY) {
      for (let x = 0; x < w; x += stepX) {
        const k = (y * w + x) * 4;
        n++;
        // background is #0b1220
        if (Math.abs(data[k] - 11) + Math.abs(data[k + 1] - 18) + Math.abs(data[k + 2] - 32) > 30) ink++;
      }
    }
    return n ? ink / n : 0;
  }
  function seeded(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  for (let bi = 0; bi < boxes.length; bi++) {
    const box = boxes[bi];
    const rec = FX.inspect(box);
    if (!rec) continue;
    const issues = [];
    const add = (kind, level, detail) => issues.push({ kind, level, detail });
    const item = { index: bi, text: rec.text.slice(0, 120), catalog: rec.catalogId, auto: rec.auto, lab: !!rec.lab, issues, work: [] };
    results.push(item);

    // ── accuracy ──
    if (!opts.layoutOnly) {
      if (rec.catalogId) {
        const gaps = rec.tokens.filter((t) => t.generic && !t.isOp && !t.isNum && !/^[=≈∝]$/.test(t.key));
        if (gaps.length) add('catalog-gap', 'warn', rec.catalogId + ' does not explain ' + gaps.map((t) => t.text).join(', '));
      }
      if (rec.lab) {
        const L = rec.lab;
        const init = Object.assign({}, L.state);
        const y0 = L.f(init);
        if (!isFinite(y0)) add('lab-init', 'error', 'starting values give ' + y0);
        const rand = seeded(bi * 7919 + 17);
        const states = [init];
        for (let k = 0; k < 4; k++) {
          const s = Object.assign({}, init);
          L.vars.forEach((v) => {
            const steps = Math.round((v.max - v.min) / v.step);
            s[v.param] = +(v.min + Math.round(rand() * steps) * v.step).toFixed(6);
          });
          states.push(s);
        }
        L.vars.forEach((v) => {
          // Swept from the starting values and from each random state: a slider can be flat at
          // one state (n doesn't matter while log Q = 0) and still matter elsewhere.
          let any = false, moves = false;
          states.forEach((from) => {
            const ys = [];
            for (let k = 0; k <= 10; k++) {
              const s = Object.assign({}, from);
              s[v.param] = v.min + (k / 10) * (v.max - v.min);
              ys.push(L.f(s));
            }
            const good = ys.filter((y) => isFinite(y));
            if (good.length) any = true;
            const hi = Math.max(...good), lo = Math.min(...good);
            if (good.length > 1 && hi - lo > 1e-9 * Math.max(Math.abs(hi), Math.abs(lo))) moves = true;
          });
          if (!any) add('lab-dead', 'error', v.sym + ' slider (' + v.min + '…' + v.max + ') never gives an answer');
          else if (!moves) add('lab-flat', 'warn', 'moving ' + v.sym + ' never changes ' + L.out[0]);
        });
        states.forEach((s) => {
          const y = L.f(s);
          if (L.work) {
            item.work.push({ shown: L.work(s), y });
          } else if (L.line && isFinite(y)) {
            const line = L.line(s);
            item.work.push({ line, y });
          }
        });
      }
    }

    // ── layout ── (only for formulas a student can see: open any <details> around it first)
    for (let d = box.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    // A formula in a closed tab: press the tab that shows it (aria-controls, data-tab, or a #link).
    if (!box.getBoundingClientRect().width) {
      for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) {
        if (!el.id) continue;
        const id = CSS.escape(el.id), short = CSS.escape(el.id.replace(/^(?:panel|tab|pane)-|-(?:panel|tab|pane)$/g, ''));
        const tab = document.querySelector(`[aria-controls="${id}"], [data-tab="${id}"], [data-tab="${short}"], [data-target="#${id}"], [data-panel="${id}"], [data-panel="${short}"], a[href="#${id}"]`);
        if (tab && !box.contains(tab)) { tab.click(); await raf(); if (box.getBoundingClientRect().width) break; }
      }
    }
    const shownBox = box.getBoundingClientRect();
    if (!shownBox.width || !shownBox.height || getComputedStyle(box).visibility === 'hidden') {
      item.hidden = true;
      continue;
    }
    const errorsBefore = window.__fxErrors.length;
    rec.open();
    await raf();
    const vw = document.documentElement.clientWidth;
    const panel = rec.panel;
    const pr = panel.getBoundingClientRect();
    if (pr.width && (pr.left < -1 || pr.right > vw + 1)) add('panel-offscreen', 'error', 'panel spans ' + Math.round(pr.left) + '…' + Math.round(pr.right) + ' in a ' + vw + 'px window');
    if (panel.scrollWidth > panel.clientWidth + 2) add('panel-overflow', 'error', 'panel content is ' + panel.scrollWidth + 'px in a ' + panel.clientWidth + 'px panel');
    const ex = rec.expr;
    const exr = ex.getBoundingClientRect();
    const host = box.getBoundingClientRect();
    const exOver = ex.scrollWidth - ex.clientWidth;
    if ((getComputedStyle(ex).overflowX !== 'visible' && exOver > 2) || exr.right > Math.max(host.right, vw) + 2) {
      add('formula-overflow', 'error', 'formula is ' + Math.round(ex.scrollWidth) + 'px in ' + Math.round(ex.clientWidth || exr.width) + 'px');
    }
    Array.from(ex.querySelectorAll('.cos-fx-token')).forEach((btn) => {
      const r = btn.getBoundingClientRect();
      if (r.width < 3 || r.height < 3) add('token-hidden', 'error', '"' + btn.textContent + '" is ' + Math.round(r.width) + '×' + Math.round(r.height));
    });

    const seenClip = new Set();
    function clipCheck() {
      const pr2 = panel.getBoundingClientRect();
      panel.querySelectorAll('*').forEach((el) => {
        if (el.closest('[hidden]') || el.tagName === 'CANVAS' || el.tagName === 'INPUT') return;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const tag = describe(el);
        if (r.right > pr2.right + 2 && !seenClip.has('out' + tag)) {
          seenClip.add('out' + tag);
          add('panel-overflow', 'error', tag + ' sticks out ' + Math.round(r.right - pr2.right) + 'px');
        }
        const cs = getComputedStyle(el);
        if ((cs.overflowX === 'hidden' || cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') &&
            el.scrollWidth > el.clientWidth + 2 && el.textContent.trim() && !seenClip.has('clip' + tag)) {
          seenClip.add('clip' + tag);
          add('text-clipped', 'warn', tag + ' cuts "' + el.textContent.trim().slice(0, 40) + '"');
        }
      });
    }
    function textCheck(label) {
      const t = panel.innerText || '';
      const m = t.match(BAD);
      if (m) add('bad-text', 'error', label + ': "…' + t.slice(Math.max(0, m.index - 30), m.index + 20).replace(/\s+/g, ' ') + '…"');
    }
    function canvasCheck(label) {
      const canvas = panel.querySelector('.cos-fx-canvas');
      if (!canvas || panel.classList.contains('no-visual') || !canvas.offsetParent) return;
      rec.draw();
      const ink = painted(canvas);
      if (ink < 0.004) add('blank-canvas', 'error', label + ' drew nothing (' + (ink * 100).toFixed(2) + '% ink)');
    }

    const tokenCount = Math.min(rec.tokens.length, 24);
    for (let ti = 0; ti < tokenCount; ti++) {
      rec.select(ti);
      const title = panel.querySelector('.cos-fx-title').textContent.trim();
      const meaning = panel.querySelector('.cos-fx-meaning').textContent.trim();
      if (!title || !meaning) add('empty-copy', 'error', '"' + rec.tokens[ti].text + '" has no ' + (!title ? 'title' : 'explanation'));
      textCheck('"' + rec.tokens[ti].text + '"');
      if (ti === 0 || !rec.lab) canvasCheck('"' + rec.tokens[ti].text + '"');
    }
    if (rec.lab) {
      const tabs = Array.from(panel.querySelectorAll('.cos-fx-mode-group [data-view]'));
      for (const tab of tabs) {
        tab.click();
        await raf();
        canvasCheck(tab.textContent.trim() + ' picture');
        textCheck(tab.textContent.trim() + ' picture');
      }
      // the Lower / Raise cards change state; put it back
      const reset = panel.querySelector('.cos-fx-lab-reset');
      const cards = Array.from(panel.querySelectorAll('button.cos-fx-next-card'));
      for (const c of cards) { c.click(); await raf(); textCheck('after ' + c.textContent.trim().slice(0, 24)); }
      if (reset) reset.click();
      if (tabs[0]) tabs[0].click();
    }
    clipCheck();
    await raf();
    window.__fxErrors.slice(errorsBefore).forEach((m) => add('page-error', 'error', m));
    rec.close();
    if (issues.length) issues.forEach((x) => { x.formula = item.text; });
  }
  return results;
}

// ── driver ─────────────────────────────────────────────────────────────────
async function auditPage(browser, rel, viewport, layoutOnly) {
  const ctx = await browser.newContext({ viewport, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  await page.addInitScript(() => {
    window.__fxErrors = [];
    window.addEventListener('error', (e) => {
      const m = String(e.message || e);
      if (!/ResizeObserver loop/.test(m)) window.__fxErrors.push(m);
    });
    try { localStorage.setItem('classroomos-vr-mode', 'off'); } catch (_) {}
  });
  try {
    await page.goto(base + '/' + rel.split('/').map(encodeURIComponent).join('/'), { waitUntil: 'load' });
    await page.waitForTimeout(400);
    const has = await page.evaluate(() => !!window.ClassroomOSFormulaExplainer);
    if (!has) {
      await page.addScriptTag({ url: base + '/assets/js/formula-explainer.js' }).catch(() => {});
    }
    await page.evaluate(() => window.ClassroomOSFormulaExplainer && window.ClassroomOSFormulaExplainer.upgradeAll(document));
    await page.waitForTimeout(150);
    const ok = await page.evaluate(() => !!(window.ClassroomOSFormulaExplainer && window.ClassroomOSFormulaExplainer.inspect));
    if (!ok) return { page: rel, formulas: [], note: 'engine not loaded' };
    const formulas = await page.evaluate(auditInPage, { layoutOnly });
    return { page: rel, formulas };
  } catch (err) {
    return { page: rel, formulas: [], note: String(err.message).split('\n')[0] };
  } finally {
    await ctx.close();
  }
}

// Node-side accuracy checks on what the page returned.
function checkWork(formulas) {
  for (const f of formulas) {
    for (const w of f.work || []) {
      if (w.shown !== undefined) {
        const parts = w.shown.split(' = ');
        const answer = parts.length > 1 ? readShownNumber(parts[parts.length - 1]) : readShownNumber(parts[0]);
        if (!isFinite(w.y)) continue;
        if (!agrees(answer, w.y)) {
          f.issues.push({ kind: 'work-mismatch', level: 'error', formula: f.text, detail: 'answer shown ' + parts[parts.length - 1] + ' but the formula gives ' + w.y });
          break;
        }
        if (parts.length < 2) continue;
        let read;
        try { read = evalShown(parts.slice(0, -1).join(' = ')); } catch (err) {
          f.issues.push({ kind: 'work-mismatch', level: 'warn', formula: f.text, detail: err.message });
          break;
        }
        if (!agrees(read, w.y, 0.02)) {
          f.issues.push({ kind: 'work-mismatch', level: 'error', formula: f.text, detail: '"' + w.shown + '" reads as ' + +read.toPrecision(4) + ' but the answer is ' + +w.y.toPrecision(4) });
          break;
        }
      } else if (w.line) {
        // Hand-written line ("y = 7.71 m at t = 1 s", "v² = 4 + 30 = 34, so v = 5.83 m/s"):
        // some number in it must be the function's value, possibly in another unit (km for m).
        const nums = (w.line.replace(/,(?=\d{3})/g, '').match(/[−-]?\d+(?:\.\d+)?(?:\s*×\s*10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g) || []).map(readShownNumber);
        if (!nums.length) continue;
        const SHIFTS = [1, -1, 1e3, 1e-3, 1e6, 1e-6, 100, 0.01, 60, 1 / 60, 3600, 1 / 3600, 1e9, 1e-9];
        const found = nums.some((n) => SHIFTS.some((k) => agrees(n, w.y * k, 0.03)));
        if (!found) {
          f.issues.push({ kind: 'line-mismatch', level: 'error', formula: f.text, detail: '"' + w.line + '" but the formula gives ' + +w.y.toPrecision(4) });
          break;
        }
      }
    }
    delete f.work;
  }
}

function tally(reports) {
  const counts = {};
  for (const r of reports) {
    for (const f of r.formulas) {
      for (const x of f.issues) {
        if (x.level !== 'error') continue;
        counts[r.page] = counts[r.page] || {};
        counts[r.page][x.kind] = (counts[r.page][x.kind] || 0) + 1;
      }
    }
  }
  return counts;
}

async function main() {
  let pages = formulaPages();
  if (args.match) pages = pages.filter((p) => p.includes(args.match));
  const executablePath = findChromium();
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const views = [{ name: 'desktop', viewport: { width, height: 900 }, layoutOnly: false }];
  if (args.phone) views.push({ name: 'phone', viewport: { width: 390, height: 844 }, layoutOnly: true });
  const reports = [];
  const t0 = Date.now();
  const CONC = Number(args.jobs || 4);
  for (const view of views) {
    let next = 0;
    async function worker() {
      while (next < pages.length) {
        const rel = pages[next++];
        const r = await auditPage(browser, rel, view.viewport, view.layoutOnly);
        r.view = view.name;
        checkWork(r.formulas);
        if (view.name !== 'desktop') r.formulas.forEach((f) => f.issues.forEach((x) => { x.kind = x.kind + '@phone'; }));
        reports.push(r);
        const n = r.formulas.reduce((s, f) => s + f.issues.filter((x) => x.level === 'error').length, 0);
        if (args.verbose || n) process.stdout.write(`${view.name.padEnd(7)} ${rel}  ${r.formulas.length} formulas${n ? ', ' + n + ' errors' : ''}${r.note ? ' (' + r.note + ')' : ''}\n`);
      }
    }
    await Promise.all(Array.from({ length: CONC }, worker));
  }
  await browser.close();
  reports.sort((a, b) => (a.view + a.page).localeCompare(b.view + b.page));

  const total = reports.filter((r) => r.view === 'desktop').reduce((s, r) => s + r.formulas.length, 0);
  const byKind = {};
  for (const r of reports) for (const f of r.formulas) for (const x of f.issues) {
    const k = x.kind + (x.level === 'warn' ? ' (warn)' : '');
    byKind[k] = (byKind[k] || 0) + 1;
  }
  const hidden = reports.filter((r) => r.view === 'desktop').reduce((s, r) => s + r.formulas.filter((f) => f.hidden).length, 0);
  const labs = reports.filter((r) => r.view === 'desktop').reduce((s, r) => s + r.formulas.filter((f) => f.lab).length, 0);
  console.log(`\n${total} formulas (${labs} with a lab, ${hidden} not on screen so layout unchecked) on ${pages.length} pages in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  for (const [k, n] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
  const shown = new Set();
  for (const r of reports) for (const f of r.formulas) for (const x of f.issues) {
    if (x.level !== 'error' && !args.verbose) continue;
    const line = `  ${r.page} [${x.kind}] ${x.formula} — ${x.detail}`;
    if (shown.has(line) || shown.size > 200) continue;
    shown.add(line);
    console.log(line);
  }

  if (args.out) fs.writeFileSync(args.out, JSON.stringify(reports, null, 2));
  const counts = tally(reports);
  if (args['save-baseline']) {
    fs.writeFileSync(BASELINE, JSON.stringify({ note: 'Errors per page and kind that audit:formulas --check tolerates. Only ever shrink it.', pages: counts }, null, 2) + '\n');
    console.log('\nsaved ' + path.relative(root, BASELINE));
  }
  if (args.check) {
    const allowed = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')).pages || {} : {};
    const worse = [];
    for (const [page, kinds] of Object.entries(counts)) {
      for (const [kind, n] of Object.entries(kinds)) {
        const ok = (allowed[page] && allowed[page][kind]) || 0;
        if (n > ok) worse.push(`${page}: ${n} ${kind} (baseline ${ok})`);
      }
    }
    if (worse.length) {
      console.error('\nFormula audit got worse:\n  ' + worse.join('\n  '));
      process.exit(1);
    }
    console.log('\nNo page is worse than the baseline.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err); process.exit(1); });
}

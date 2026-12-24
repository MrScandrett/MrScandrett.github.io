// Finds words a skin has made unreadable: text sitting straight on a panel the skin repainted
// ([data-skin-surface="panel"]) that fails 3:1 against the repainted fill. That is what happened to
// the Lessons page's starfield shelves under Notebook in Day: white words on paper.
//
//   node serve-local.js &
//   npm run audit:skin-reading                         # every skin × theme, the Lessons shelves + a lesson per module
//   npm run audit:skin-reading -- --match=cosmology    # only pages whose path contains this
//   npm run audit:skin-reading -- --skins=notebook --themes=day,night
//   npm run audit:skin-reading -- --all                # every lesson page (slow)
//
// Exits 1 if anything is found. SKIN_QA_URL overrides http://127.0.0.1:8080.
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const base = process.env.SKIN_QA_URL || 'http://127.0.0.1:8080';
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const list = name => arg(name)?.split(',').filter(Boolean);

async function lessonPages(all) {
  const out = [];
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(p);
      else if (entry.name.endsWith('.html')) out.push(p.split(path.sep).join('/'));
    }
  }
  await walk('lessons');
  out.sort();
  if (all) return out;
  // One lesson per module folder keeps the default run short.
  const seen = new Set();
  return out.filter(p => {
    const mod = p.split('/')[1];
    if (seen.has(mod)) return false;
    seen.add(mod);
    return true;
  });
}

const html = await fs.readFile('steam-lessons.html', 'utf8');
const shelves = [...html.matchAll(/id="(module-[a-z0-9-]+)"/g)].map(m => `steam-lessons.html#${m[1]}`);
let pages = ['index.html', ...shelves, ...(await lessonPages(process.argv.includes('--all')))];
const match = arg('match');
if (match) pages = pages.filter(p => p.includes(match));

const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await context.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
const page = await context.newPage();
await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.ClassroomOSThemeRegistry);
const themes = list('themes') || await page.evaluate(() => ClassroomOSThemeRegistry.IDS);
const skins = list('skins') || ['notebook', 'terminal', 'blocky', 'underwater'];

const problems = [];
let checked = 0;
for (const skin of skins) for (const theme of themes) {
  // Set before any page script runs, so a redirecting page can't drop the write.
  await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(({ skin, theme }) => {
    localStorage.setItem('classroomos-skin', skin);
    localStorage.setItem('classroomos-lighting-mode', 'manual');
    localStorage.setItem('classroomos-lighting-phase', theme);
  }, { skin, theme });
  for (const target of pages) {
    try {
      await page.goto(`${base}/${target}`, { waitUntil: 'load', timeout: 30000 });
      await page.waitForFunction(() => window.ClassroomOSSkinSurfaces, null, { timeout: 8000 });
      // Surface tags land on idle; contrast-guard runs after them.
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.ClassroomOSContrastGuard?.runNow());
      const found = await page.evaluate(() => {
        const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const rgb = v => {
          if (!v || v === 'transparent') return null;
          probe.clearRect(0, 0, 1, 1); probe.fillStyle = 'rgba(0,0,0,0)'; probe.fillStyle = v; probe.fillRect(0, 0, 1, 1);
          const d = probe.getImageData(0, 0, 1, 1).data;
          return d[3] ? [d[0], d[1], d[2], d[3] / 255] : null;
        };
        const over = (t, b) => t ? [0, 1, 2].map(i => t[i] * t[3] + b[i] * (1 - t[3])) : b;
        const lum = c => c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
          .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const out = [];
        for (const el of document.querySelectorAll('main *, body > section *, .site-header *')) {
          if (![...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim().length > 1)) continue;
          if (/^(SCRIPT|STYLE|OPTION|SVG)$/i.test(el.tagName) || !el.getClientRects().length) continue;
          if (el.closest('[data-skin-surface="control"], [data-skin-surface="field"], button, .visually-hidden, .sr-only')) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          // Nearest ancestor with a fill: only count it when the skin painted it.
          let panel = null;
          for (let p = el; p && p !== document.body; p = p.parentElement) {
            const s = getComputedStyle(p);
            const bg = rgb(s.backgroundColor);
            if ((bg && bg[3] > 0.5) || (s.backgroundImage !== 'none' && p.getAttribute('data-skin-surface') !== 'panel')) { panel = p; break; }
          }
          if (!panel || panel.getAttribute('data-skin-surface') !== 'panel') continue;
          // The page canvas is the theme's --bg (dark themes are not drawn over white).
          let fill = over(rgb(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()), [255, 255, 255]);
          const chain = [];
          for (let p = panel; p; p = p.parentElement) chain.unshift(p);
          for (const p of chain) fill = over(rgb(getComputedStyle(p).backgroundColor), fill);
          const ink = rgb(cs.color);
          if (!ink) continue;
          const r = ratio(over(ink, fill), fill);
          if (r < 3) out.push({ text: el.textContent.trim().slice(0, 40), ratio: +r.toFixed(2), panel: panel.className.toString().slice(0, 60) || panel.tagName });
        }
        return out;
      });
      checked++;
      // Group by panel so one bad shelf is one line.
      const byPanel = new Map();
      for (const f of found) if (!byPanel.has(f.panel)) byPanel.set(f.panel, f);
      for (const f of byPanel.values()) problems.push({ skin, theme, page: target, ...f });
      if (byPanel.size) console.log(`✗ ${skin}/${theme} ${target}: ${[...byPanel.values()].map(f => `"${f.text}" on .${f.panel} (${f.ratio}:1)`).join('; ')}`);
    } catch (error) {
      console.log(`! ${skin}/${theme} ${target}: ${error.message.split('\n')[0]}`);
    }
  }
}
await browser.close();
console.log(`\n${checked} page loads, ${problems.length} unreadable panel${problems.length === 1 ? '' : 's'}.`);
if (arg('out')) await fs.writeFile(arg('out'), JSON.stringify(problems, null, 2));
process.exit(problems.length ? 1 : 0);

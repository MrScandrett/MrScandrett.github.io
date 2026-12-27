#!/usr/bin/env node
// Layout audit: opens pages at the screen sizes the class really uses and measures what breaks.
//
//   page-scroll    the whole page scrolls sideways
//   cut-control    a button, link or field is sliced by the screen edge or by a box that can't scroll
//   cut-label      a button's words don't fit inside the button
//   covered        a control sits under another control, so a click hits the wrong one
//   small-target   (touch sizes) under 24×24 px with no room around it: WCAG 2.5.8, same exceptions
//   pinned         bars stuck to the screen use more than 40% of its height
//   sim-tall       (laptop sizes) a canvas/SVG sim is taller than the window, so it can't be seen whole
//
// Browser zoom is tested as the smaller window it really is: 200% on a 1366×768 Chromebook is 683×384.
//
//   node scripts/audit/audit-layout.mjs                       every public page, every size
//   node scripts/audit/audit-layout.mjs --quick               the representative pages and sizes the deploy check uses
//   node scripts/audit/audit-layout.mjs --match=music/theory  only paths containing this (comma-separated for several)
//   node scripts/audit/audit-layout.mjs --list=pages.txt      only the pages in this file, one path per line
//   node scripts/audit/audit-layout.mjs --sizes=phone,chromebook     only sizes whose name starts with one of these
//   node scripts/audit/audit-layout.mjs --theme=night --skin=blocky  in another look
//   node scripts/audit/audit-layout.mjs --text=150            with text enlarged to 150% (root font size)
//   --save-baseline / --check   docs/layout-baseline.json, a ratchet: a page may improve, never get worse
//   --root=dist  --concurrency=6  --out=tmp/layout-audit.json  --shots=DIR (screenshot every size with a finding)
//
// It starts its own static server, so nothing has to be running. Rules are in lib/layout-rules.mjs.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { findChromium } from "../../lib/find-chromium.mjs";
import { SIZES, QUICK_PAGES, QUICK_SIZES, SITE_SKIP, measureLayout, compareToBaseline } from "../../lib/layout-rules.mjs";
import { serveStatic } from "../../lib/static-server.mjs";

const REPO = path.resolve(import.meta.dirname, "../..");
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => {
  const at = a.indexOf("=");
  return at < 0 ? [a.slice(2), true] : [a.slice(2, at), a.slice(at + 1)];
}));
const ROOT = path.resolve(REPO, args.root || ".");
const BASELINE = path.join(REPO, "docs/layout-baseline.json");
const quick = Boolean(args.quick);
if (args["save-baseline"] && (!quick || args.match || args.sizes || args.theme || args.skin || args.text)) {
  console.error("The baseline covers the quick set: run with --quick --save-baseline and no other filters.");
  process.exit(2);
}

function listPages(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join("/");
    if (entry.isDirectory()) { if (rel === "lessons" || rel === "vr" || rel.startsWith("lessons/")) listPages(full, out); }
    else if (entry.name.endsWith(".html") && !SITE_SKIP.has(rel)) out.push(rel);
  }
  return out.sort();
}

const wanted = args.match ? String(args.match).split(",") : null;
const listed = args.list ? fs.readFileSync(args.list, "utf8").split(/\s+/).filter(Boolean) : null;
const pages = (listed || (quick ? QUICK_PAGES : listPages())).filter((p) => !wanted || wanted.some((w) => p.includes(w)));
const sizeNames = args.sizes ? String(args.sizes).split(",") : quick ? QUICK_SIZES : null;
const sizes = SIZES.filter((s) => !sizeNames || sizeNames.some((n) => s.name === n || (args.sizes && s.name.startsWith(n))));
if (!pages.length || !sizes.length) { console.error("Nothing matches those filters."); process.exit(2); }

const server = await serveStatic(ROOT);
const browser = await chromium.launch({
  executablePath: findChromium(["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"]),
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"],
});

// Without a phone's user agent, a touch screen that says "Macintosh" reads as a Vision Pro and switches VR mode on.
const PHONE_UA = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const results = {};
const errors = [];
const look = { theme: args.theme || "", skin: args.skin || "", text: Number(args.text) || 0 };

async function auditPage(rel) {
  const found = [];
  for (const touch of [true, false]) {
    const set = sizes.filter((s) => Boolean(s.touch) === touch);
    if (!set.length) continue;
    const context = await browser.newContext({
      viewport: { width: set[0].width, height: set[0].height }, isMobile: touch, hasTouch: touch, ...(touch && { userAgent: PHONE_UA }), reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    try {
      await context.addInitScript((o) => {
        try {
          if (o.theme) { localStorage.setItem("classroomos-lighting-mode", "manual"); localStorage.setItem("classroomos-lighting-phase", o.theme); }
          if (o.skin) localStorage.setItem("classroomos-skin", o.skin);
        } catch { /* storage blocked */ }
        Element.prototype.requestFullscreen = () => Promise.reject(new TypeError("off in the audit")); // a full-screen window can't be resized
      }, look);
      // Only this site's files: an outside host being slow or down must not change a layout result.
      await context.route((url) => url.origin !== server.origin, (route) => route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      await page.goto(`${server.origin}/${rel}`, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForLoadState("load", { timeout: 12000 }).catch(() => {});
      if (look.text) await page.addStyleTag({ content: `html{font-size:${look.text}% !important}` });
      await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]));
      await page.waitForTimeout(1200);
      for (const size of set) {
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.waitForTimeout(350);
        const measure = async () => {
          // Two drawn frames: on a slow machine a 3D page can still owe the resize its first one.
          await page.evaluate(() => Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise((r) => setTimeout(r, 4000))]));
          return page.evaluate(measureLayout, { touch, laptop: !touch && size.height >= 700, width: size.width });
        };
        let issues = await measure();
        // Look twice, so only what a visitor is left with counts, not a page still settling.
        if (issues.length) { await page.waitForTimeout(700); issues = await measure(); }
        for (const issue of issues) found.push({ size: size.name, ...issue });
        if (args.shots && issues.length) {
          fs.mkdirSync(args.shots, { recursive: true });
          await page.screenshot({ path: path.join(args.shots, `${rel.replace(/[/.]/g, "_")}@${size.name}.png`) }).catch(() => {});
        }
      }
    } finally {
      await context.close().catch(() => {});
    }
  }
  return found;
}

let next = 0;
let done = 0;
async function worker() {
  while (next < pages.length) {
    const rel = pages[next++];
    let timer;
    const run = () => Promise.race([auditPage(rel), new Promise((_, no) => { timer = setTimeout(() => no(new Error("took over 120 s")), 120000); })]);
    try { results[rel] = await run(); }
    catch { clearTimeout(timer); try { results[rel] = await run(); } catch (error) { errors.push(`${rel}: ${String(error.message).split("\n")[0]}`); } }
    clearTimeout(timer);
    if (++done % 50 === 0) console.log(`  ${done}/${pages.length}`);
  }
}
await Promise.all(Array.from({ length: Number(args.concurrency) || 6 }, worker));
await browser.close();
await server.close();

// One line per distinct fault: rule + element, with the sizes it shows up at.
const bySelector = new Map();
for (const [page, issues] of Object.entries(results)) for (const i of issues) {
  const key = `${i.rule}  ${i.el}`;
  const row = bySelector.get(key) || { pages: new Set(), sizes: new Set(), note: i.note };
  row.pages.add(page); row.sizes.add(i.size); bySelector.set(key, row);
}
const ranked = [...bySelector].sort((a, b) => b[1].pages.size - a[1].pages.size || b[1].sizes.size - a[1].sizes.size);
const totals = {};
for (const issues of Object.values(results)) for (const i of issues) totals[i.rule] = (totals[i.rule] || 0) + 1;

const out = path.resolve(REPO, args.out || "tmp/layout-audit.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ sizes: sizes.map((s) => s.name), totals, errors, results }, null, 1));

console.log(`\n${Object.keys(results).length} pages × ${sizes.length} sizes. Findings: ${JSON.stringify(totals)}`);
for (const [key, row] of ranked.slice(0, Number(args.top) || 40)) {
  const list = [...row.pages];
  console.log(`${String(row.pages.size).padStart(4)}p ${key}  [${[...row.sizes].join(" ")}] ${row.note || ""}  e.g. ${list[0]}`);
}
for (const line of errors) console.log(`ERROR ${line}`);
console.log(`Full report: ${path.relative(REPO, out)}`);

if (args["save-baseline"]) {
  const counts = {};
  for (const page of Object.keys(results).sort()) {
    for (const i of results[page]) { counts[page] ||= {}; counts[page][i.rule] = (counts[page][i.rule] || 0) + 1; }
  }
  fs.writeFileSync(BASELINE, JSON.stringify(counts, null, 2) + "\n");
  console.log(`Saved ${path.relative(REPO, BASELINE)}`);
}
if (args.check) {
  const worse = compareToBaseline(results, JSON.parse(fs.readFileSync(BASELINE, "utf8")));
  for (const w of worse) {
    console.error(`WORSE ${w.page}: ${w.rule} ${w.was} → ${w.now}`);
    for (const i of w.issues.slice(0, 6)) console.error(`      ${i.size}: ${i.el} ${i.note || ""}`);
  }
  if (worse.length || errors.length) process.exit(1);
  console.log("Layout check passed: no page is worse than docs/layout-baseline.json.");
}

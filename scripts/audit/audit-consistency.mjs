#!/usr/bin/env node
// Consistency audit: do the pages look like one site, and can a student see what to press?
// It measures what check:layout can't: unstyled links, how many button styles and text sizes a page uses, small print,
// choices that look wrong, second site menus, and titles that start below the first screen.
//
//   node scripts/audit/audit-consistency.mjs                   every public page (about four minutes), plus the CSS counts
//   node scripts/audit/audit-consistency.mjs --quick           a representative set, about 40 seconds
//   node scripts/audit/audit-consistency.mjs --match=cosmology only paths containing this (comma-separated for several)
//   --check           fail if a page is worse than docs/consistency-baseline.json, a ratchet: pages may improve, never get worse
//   --save-baseline   full run only, measured twice (about ten minutes, on an idle computer). With --match, only those pages are updated.
//   --top=15  --concurrency=8  --out=tmp/consistency-audit.json
//
// Day theme, 1440×900, then the same page narrowed to 390×844 for the title and the page length. It starts its own
// static server. The measures and what a new page may have are in lib/consistency-rules.mjs.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { findChromium } from "../../lib/find-chromium.mjs";
import { QUICK_PAGES, SITE_SKIP } from "../../lib/layout-rules.mjs";
import { EXTRA_QUICK, MEASURES, RATCHET, compareConsistency, countCss, installConsistency, median } from "../../lib/consistency-rules.mjs";
import { serveStatic } from "../../lib/static-server.mjs";

const REPO = path.resolve(import.meta.dirname, "../..");
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => {
  const at = a.indexOf("=");
  return at < 0 ? [a.slice(2), true] : [a.slice(2, at), a.slice(at + 1)];
}));
const BASELINE = path.join(REPO, "docs/consistency-baseline.json");
if (args["save-baseline"] && args.quick) { console.error("The baseline covers every page: run --save-baseline without --quick."); process.exit(2); }

// An old address that only forwards would measure the page it leads to a second time.
const forwards = (file) => /http-equiv="refresh"/i.test(fs.readFileSync(file, "utf8").slice(0, 3000));

function listPages(dir = REPO, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(REPO, full).split(path.sep).join("/");
    if (entry.isDirectory()) { if (rel === "lessons" || rel.startsWith("lessons/")) listPages(full, out); }
    else if (entry.name.endsWith(".html") && !SITE_SKIP.has(rel) && !forwards(full)) out.push(rel);
  }
  return out.sort();
}
function cssFiles(dir = path.join(REPO, "assets/css"), out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) cssFiles(full, out); else if (entry.name.endsWith(".css")) out.push(fs.readFileSync(full, "utf8"));
  }
  return out;
}

const wanted = args.match ? String(args.match).split(",") : null;
const pages = (args.quick ? [...QUICK_PAGES, ...EXTRA_QUICK] : listPages()).filter((p) => !wanted || wanted.some((w) => p.includes(w)));
if (!pages.length) { console.error("Nothing matches those filters."); process.exit(2); }

const server = await serveStatic(REPO);
const browser = await chromium.launch({
  executablePath: findChromium(["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"]),
  args: ["--mute-audio"], // no software WebGL: nothing here looks at pixels, and it made the audit twenty times slower
});
const results = {}, detail = {}, seconds = {}, errors = [], restless = [];

async function auditPage(rel) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", serviceWorkers: "block", colorScheme: "light", timezoneId: "America/New_York", locale: "en-US" });
  try {
    await context.addInitScript(() => {
      try { localStorage.setItem("classroomos-lighting-mode", "manual"); localStorage.setItem("classroomos-lighting-phase", "day"); } catch { /* storage blocked */ }
    });
    await context.addInitScript({ content: installConsistency() });
    await context.route((url) => url.origin !== server.origin, (route) => route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(`${server.origin}/${rel}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForLoadState("load", { timeout: 12000 }).catch(() => {});
    await page.addStyleTag({ content: "*,*::before,*::after{transition:none !important}" }); // never read a half-changed colour
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]));
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__visitWholePage());
    await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {}); // what the visit asked for has arrived
    await page.waitForTimeout(600);
    // Helpers finish at different times, so measure until two readings agree.
    let found, last = "";
    for (let i = 0; i < 6; i++) {
      found = await page.evaluate(() => window.__measureConsistency());
      const key = JSON.stringify(found);
      if (key === last) break;
      last = key;
      if (i === 5) restless.push(rel);
      await page.waitForTimeout(400);
    }
    const opening = () => page.evaluate(() => { const { titleY, late, simFirst, screens, sim } = window.__measureOpening(); return { titleY, late, simFirst, screens, sim: sim && sim.localName + (sim.id ? "#" + sim.id : typeof sim.className === "string" && sim.className ? "." + sim.className.split(" ")[0] : "") }; });
    const desk = await opening();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    const phone = await opening();
    const { detail: more, ...counts } = found;
    results[rel] = { ...counts, lateTitle: +desk.late, lateTitlePhone: +phone.late, screens: desk.screens, screensPhone: phone.screens };
    detail[rel] = { ...more, titleY: desk.titleY, titleYPhone: phone.titleY, simFirst: desk.simFirst, sim: desk.sim, simFirstPhone: phone.simFirst };
  } finally { await context.close().catch(() => {}); }
}

let next = 0, done = 0;
async function worker(list) {
  while (next < list.length) {
    const rel = list[next++];
    for (let attempt = 1; attempt <= 2; attempt++) {
      let timer;
      const began = Date.now();
      try { await Promise.race([auditPage(rel), new Promise((_, no) => { timer = setTimeout(() => no(new Error("took over 90 s")), 90000); })]); break; }
      catch (error) { if (attempt === 2) errors.push(`${rel}: ${String(error.message).split("\n")[0]}`); }
      finally { clearTimeout(timer); seconds[rel] = Math.round((Date.now() - began) / 100) / 10; }
    }
    if (++done % 100 === 0) console.log(`  ${done}/${pages.length}`);
  }
}
const measure = (list) => { next = 0; return Promise.all(Array.from({ length: Number(args.concurrency) || 8 }, () => worker(list))); };
await measure(pages);
if (args["save-baseline"]) { // the other way round for a baseline: a page read before it finished loading would be held to too little
  const first = { ...results };
  done = 0;
  await measure(pages);
  for (const p of pages) for (const k of RATCHET) if (results[p] && first[p]?.[k] > results[p][k]) results[p][k] = first[p][k];
}

// A page that loads parts late can read high once, so a page is only worse if it is worse every time.
let worse = [];
if (args.check) {
  const baseline = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
  worse = compareConsistency(results, baseline);
  for (let again = 0; again < 2 && worse.length; again++) {
    const suspects = [...new Set(worse.map((w) => w.page))], before = Object.fromEntries(suspects.map((p) => [p, results[p]]));
    await measure(suspects);
    for (const p of suspects) for (const k of RATCHET) if (results[p] && before[p][k] < results[p][k]) results[p][k] = before[p][k];
    worse = compareConsistency(Object.fromEntries(suspects.filter((p) => results[p]).map((p) => [p, results[p]])), baseline);
  }
}
await browser.close();
await server.close();

const rows = Object.entries(results).sort(([a], [b]) => a.localeCompare(b));
const top = Number(args.top) || 5;
console.log(`\n${rows.length} pages measured.`);
for (const [key, { say }] of Object.entries(MEASURES)) {
  if (key === "menuX") continue;
  const values = rows.map(([, r]) => r[key]);
  console.log(`\n${key}: ${say}. ${values.filter(Boolean).length} pages, typical ${median(values)}, most ${Math.max(...values)}`);
  for (const [page, r] of [...rows].filter(([, r]) => r[key]).sort((a, b) => b[1][key] - a[1][key]).slice(0, top)) {
    const extra = key.startsWith("lateTitle") ? ` at ${detail[page][key === "lateTitle" ? "titleY" : "titleYPhone"]}px${detail[page][key === "lateTitle" ? "simFirst" : "simFirstPhone"] ? ", sim first" : ""}` : detail[page][key] ? `  ${detail[page][key].join(" ")}` : "";
    console.log(`  ${String(r[key]).padStart(4)}  ${page}${extra}`);
  }
}
const places = {};
for (const [page, r] of rows) if (r.menuX !== null) (places[r.menuX] ||= []).push(page);
console.log(`\nmenuX: ${MEASURES.menuX.say} at 1440px. ${Object.keys(places).length} different places`);
for (const [x, list] of Object.entries(places).sort((a, b) => b[1].length - a[1].length).slice(0, Math.max(top, 8))) console.log(`  x=${x.padStart(4)}  ${list.length} pages, e.g. ${list[0]}`);
const cssCounts = countCss(cssFiles());
console.log("\nIn assets/css:");
for (const [what, n] of Object.entries(cssCounts)) console.log(`  ${String(n).padStart(6)}  ${what}`);
if (restless.length) console.log(`\nStill changing when measured: ${restless.join(", ")}`);
for (const line of errors) console.log(`ERROR ${line}`);

const out = path.resolve(REPO, args.out || "tmp/consistency-audit.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ css: cssCounts, errors, restless, seconds, results, detail }, null, 1));
console.log(`Full report: ${path.relative(REPO, out)}`);

if (args["save-baseline"]) {
  if (errors.length) { console.error("Not saved: some pages could not be measured."); process.exit(1); }
  const saved = wanted && fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, "utf8")) : {};
  for (const [page, r] of rows) saved[page] = Object.fromEntries(RATCHET.filter((k) => r[k]).map((k) => [k, r[k]]));
  const lines = Object.keys(saved).sort().map((p) => `  ${JSON.stringify(p)}: ${JSON.stringify(saved[p])}`);
  fs.writeFileSync(BASELINE, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`Saved ${path.relative(REPO, BASELINE)}`);
}
if (args.check) {
  for (const w of worse) console.error(`WORSE ${w.page}: ${w.key} ${w.was} → ${w.now} (${MEASURES[w.key].say})${w.isNew ? " [new page]" : ""} ${(detail[w.page][w.key] || []).join(" ")}`);
  if (worse.length || errors.length) process.exit(1);
  console.log("Consistency check passed: no page is worse than docs/consistency-baseline.json.");
}

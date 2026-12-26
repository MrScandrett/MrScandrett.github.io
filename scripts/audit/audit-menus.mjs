#!/usr/bin/env node
// Menu audit: presses every button that opens a floating menu or panel, at a few sizes, and measures it.
//
//   off-screen   the open panel pokes past a screen edge by more than 4px and can't be scrolled to
//   stuck        Escape and a click elsewhere both leave it open
//
//   node scripts/audit/audit-menus.mjs [--quick] [--every=4] [--match=fake-book,forge] [--concurrency=6] [--out=tmp/menu-audit.json] [--check]
//
// A "floating" panel is one that is position:absolute/fixed (or a popover) and was hidden before the press.
// --every=4 takes one page in four: the whole site takes over an hour.
// --check fails on any finding. Starts its own server.

import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { findChromium } from "../../lib/find-chromium.mjs";
import { QUICK_PAGES, SITE_SKIP } from "../../lib/layout-rules.mjs";
import { serveStatic } from "../../lib/static-server.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const flag = (n) => process.argv.includes(`--${n}`);
const SIZES = [
  { name: "phone-390", width: 390, height: 844, touch: true },
  { name: "phone-sideways", width: 844, height: 390, touch: true },
  { name: "chromebook-1366", width: 1366, height: 768 },
];
function listPages(dir = ROOT, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join("/");
    if (e.isDirectory()) { if (/^(lessons|vr)(\/|$)/.test(rel)) listPages(path.join(dir, e.name), out); }
    else if (rel.endsWith(".html") && !SITE_SKIP.has(rel)) out.push(rel);
  }
  return out.sort();
}
const wanted = arg("match")?.split(",");
const pages = (flag("quick") ? QUICK_PAGES : listPages()).filter((p) => !wanted || wanted.some((w) => p.includes(w))).filter((_, i) => i % (Number(arg("every")) || 1) === 0);
if (!pages.length) throw new Error("No pages matched the menu audit");
const server = await serveStatic(ROOT);
const browser = await chromium.launch({ executablePath: findChromium(["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"]), args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] });

// Runs in the page: press each trigger, look at what appeared, try to dismiss it.
async function probe() {
  const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 90)));
  const name = (el) => el.id ? `#${el.id}` : el.localName + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const scrolls = (el) => { for (let n = el.parentElement; n; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflow)) return true; return false; };
  const floating = () => new Set([...document.body.querySelectorAll("*")].filter((el) => {
    if (el.closest("svg") || !visible(el)) return false;
    const s = getComputedStyle(el);
    if (s.position !== "absolute" && s.position !== "fixed") return false;
    const r = el.getBoundingClientRect();
    return r.width > 60 && r.height > 40;
  }));
  const triggers = [...document.querySelectorAll("button[aria-haspopup], button[aria-expanded=false], [role=button][aria-expanded=false], button[popovertarget], details > summary")]
    .filter((el) => el instanceof HTMLElement && visible(el) && !el.disabled && !el.closest("[inert], [aria-hidden=true]")).slice(0, 60);
  const out = [];
  for (const t of triggers) {
    if (!t.isConnected || !visible(t) || document.querySelector("dialog:modal")?.contains(t) === false) continue;
    t.scrollIntoView({ block: "nearest", behavior: "instant" });
    const before = floating();
    const wasShown = new Set([...document.body.querySelectorAll("*")].filter(visible));
    t.click();
    await frame();
    const fresh = [...floating()].filter((el) => !before.has(el) && !el.contains(t)
      && !scrolls(el) // items laid out on a scrolling track, not a menu
      && wasShown.has(el.parentElement) // inside a section that just unfolded: part of the page, not a menu
      && !el.matches("[role=status], [role=alert], [aria-live], [class*=toast], [role=tooltip], [role=region]"));
    const tops = fresh.filter((el) => !fresh.some((o) => o !== el && o.contains(el)));
    const sticksOut = (p) => { const r = p.getBoundingClientRect(); return r.left < -4 || r.right > document.documentElement.clientWidth + 4 || r.bottom > innerHeight + 4; };
    if (tops.some(sticksOut)) await new Promise((r) => setTimeout(r, 700)); // still opening, or layout-guard.js is about to move it
    for (const p of tops) {
      const r = p.getBoundingClientRect();
      const fixed = (() => { for (let n = p; n; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return true; return false; })();
      const d = document.documentElement;
      const off = { left: -r.left, right: r.right - d.clientWidth, top: -r.top, bottom: r.bottom - innerHeight };
      if (!fixed) { off.top = -(r.top + scrollY); off.bottom = r.bottom + scrollY - Math.max(d.scrollHeight, innerHeight); }
      const bad = Object.entries(off).filter(([, v]) => v > 4).map(([k, v]) => `${k} ${Math.round(v)}px`);
      if (bad.length && r.width < d.clientWidth * 3) out.push({ rule: "off-screen", trigger: name(t), panel: name(p), note: bad.join(", ") });
    }
    if (tops.length) {
      // A modal <dialog> and a popover="auto" close on a real Escape or outside press (the browser does it);
      // a scripted key press or click doesn't reach them.
      const native = (p) => p.matches("dialog:modal, [popover=auto]:popover-open, [popover='']:popover-open") || p.closest("dialog:modal");
      const open = () => tops.some((p) => p.isConnected && visible(p) && !native(p));
      (document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
      await frame();
      if (open()) {
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) document.body.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 1, clientY: 1 }));
        await frame();
        if (open()) { out.push({ rule: "stuck", trigger: name(t), panel: name(tops[0]), note: "" }); if (t.isConnected) t.click(); await frame(); }
      }
      for (const d of document.querySelectorAll("dialog:modal")) d.close();
      for (const d of document.querySelectorAll("[popover]:popover-open")) d.hidePopover();
    } else if (t.isConnected) { t.click(); await frame(); } // an in-flow section: put it back
  }
  return out;
}

const PHONE_UA = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36"; // see audit-layout.mjs
const results = {};
const errors = [];
let next = 0, done = 0;
await Promise.all(Array.from({ length: Number(arg("concurrency")) || 6 }, async () => {
  while (next < pages.length) {
    const rel = pages[next++];
    results[rel] = [];
    for (const size of SIZES) {
      for (let attempt = 0; attempt < 2; attempt++) {
        let context, timer;
        try {
          context = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: !!size.touch, hasTouch: !!size.touch, ...(size.touch && { userAgent: PHONE_UA }), reducedMotion: "reduce", serviceWorkers: "block" });
          await context.route((u) => u.origin !== server.origin, (r) => r.abort());
          const page = await context.newPage();
          page.on("dialog", (d) => d.dismiss().catch(() => {}));
          await page.goto(`${server.origin}/${rel}`, { waitUntil: "load", timeout: attempt ? 60000 : 30000 });
          await page.waitForTimeout(1500);
          const found = await Promise.race([page.evaluate(probe), new Promise((_, no) => { timer = setTimeout(() => no(new Error("timed out")), attempt ? 90000 : 45000); })]);
          for (const f of found) results[rel].push({ size: size.name, ...f });
          break;
        } catch (e) {
          if (attempt) errors.push(`${rel} @${size.name}: ${String(e.message).split("\n")[0]}`);
        } finally {
          clearTimeout(timer);
          // A hung renderer can refuse to close. Retry in a fresh context.
          if (context) await Promise.race([context.close().catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
        }
      }
    }
    if (++done % 25 === 0) console.log(`  ${done}/${pages.length}`);
  }
}));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 15000))]);
await server.close();
const rows = new Map();
for (const [page, list] of Object.entries(results)) for (const f of list) {
  const k = `${f.rule}  ${f.trigger} → ${f.panel}`;
  const row = rows.get(k) || { pages: new Set(), sizes: new Set(), note: f.note };
  row.pages.add(page); row.sizes.add(f.size); rows.set(k, row);
}
for (const [k, r] of [...rows].sort((a, b) => b[1].pages.size - a[1].pages.size)) console.log(`${String(r.pages.size).padStart(4)}p ${k} [${[...r.sizes].join(" ")}] ${r.note}  e.g. ${[...r.pages][0]}`);
for (const e of errors) console.log("SKIPPED", e);
console.log(`${pages.length} pages, ${rows.size} distinct findings.`);
const out = path.resolve(ROOT, arg("out") || "tmp/menu-audit.json");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(results, null, 1));
fs.writeFileSync(out + ".errors.json", JSON.stringify(errors, null, 1));
if (errors.length || (flag("check") && rows.size)) process.exit(1);
process.exit(0); // a stuck page would keep the browser, and this script, alive

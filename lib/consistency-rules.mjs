// What scripts/audit/audit-consistency.mjs measures: whether pages look like one site, and whether a student can tell
// what to press. The two measuring functions run inside the page, so they can't use anything outside their own body
// (installConsistency() puts both on window). Tests: tests/consistency-rules.test.mjs.

// Every measure, in report order. `ratchet`: may only shrink per page. `slack`: growth that isn't a change of design.
// `fresh`: what a page with no baseline entry may have. Counts for a typical lesson, zero for plain faults.
export const MEASURES = {
  blueLinks: { say: "links in the browser's default blue or purple", ratchet: true, fresh: 0 },
  buttonLooks: { say: "differently styled buttons", ratchet: true, slack: 1, fresh: 12 },
  textSizes: { say: "text sizes", ratchet: true, slack: 1, fresh: 14 },
  smallText: { say: "% of the words set under 12px", ratchet: true, slack: 1, fresh: 10 },
  smallControls: { say: "kinds of control under 24px with a mouse", ratchet: true, fresh: 0 },
  sameChoices: { say: "groups where every option is filled as if it were chosen", ratchet: true, fresh: 0 },
  extraMenus: { say: "extra site menus", ratchet: true, fresh: 0 },
  lateTitle: { say: "title below the first screen on a desktop (1 = yes)", ratchet: true, fresh: 0 },
  lateTitlePhone: { say: "title below the first screen on a phone (1 = yes)", ratchet: true, fresh: 0 },
  menuX: { say: "left edge of the header's Lessons link", ratchet: false },
  screens: { say: "page length in desktop screens", ratchet: false },
  screensPhone: { say: "page length in phone screens", ratchet: false },
};
export const RATCHET = Object.keys(MEASURES).filter((k) => MEASURES[k].ratchet);

// The pages the check-up plan names, added to the layout check's representative set.
export const EXTRA_QUICK = [
  "lessons/physics/modern-and-thermal/quantum-physics.html",
  "lessons/engineering/mechanical-and-civil-design/maglev-train.html",
  "lessons/cosmology/solar-system/jupiter.html",
  "lessons/2d-design/comics-and-manga.html",
];

export function compareConsistency(results, baseline) {
  const worse = [];
  for (const [page, now] of Object.entries(results)) for (const key of RATCHET) {
    const was = baseline[page] ? baseline[page][key] || 0 : MEASURES[key].fresh;
    if ((now[key] || 0) > was + (MEASURES[key].slack || 0)) worse.push({ page, key, was, now: now[key], isNew: !baseline[page] });
  }
  return worse;
}

export const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };

// Values written in the source CSS. Raw counts: 8px and .5rem are two values.
export function countCss(files) {
  const text = files.join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const distinct = (prop) => new Set([...text.matchAll(new RegExp(`(?<![\\w-])${prop}\\s*:\\s*([^;}]+)`, "g"))].map((m) => m[1].trim())).size;
  const uses = (re) => (text.match(re) || []).length;
  return {
    "different font-size values": distinct("font-size"),
    "different border-radius values": distinct("border-radius"),
    "different box-shadow values": distinct("box-shadow"),
    "button class names": new Set([...text.matchAll(/\.([\w-]*(?:btn|button)[\w-]*)/gi)].map((m) => m[1])).size,
    "literal hex colours": uses(/#[0-9a-f]{3,8}\b(?=[^{}]*[;}])/gi),
    "uses of --space-*": uses(/var\(\s*--space-/g),
    "uses of --radius*": uses(/var\(\s*--radius/g),
  };
}

// Where the page's title is, and whether a sim was put before it on purpose. Shared with scripts/audit/audit-density.mjs.
export function measureOpening() {
  const seen = (el) => el.checkVisibility({ opacityProperty: false, visibilityProperty: true });
  const h1 = [...document.querySelectorAll("main h1"), ...document.querySelectorAll("h1")].find((el) => seen(el) && el.getBoundingClientRect().width > 1 && el.getBoundingClientRect().height > 1);
  // Many lessons are one screen tall and scroll inside a panel, so the page is as long as its longest wide scroller.
  const inner = [...document.querySelectorAll("main, main *")].filter((el) => el.scrollHeight > el.clientHeight + 50 && el.clientWidth >= innerWidth * 0.4 && /auto|scroll/.test(getComputedStyle(el).overflowY));
  const screens = +(Math.max(document.documentElement.scrollHeight, ...inner.map((el) => el.scrollHeight)) / innerHeight).toFixed(1);
  if (!h1) return { h1: null, titleY: null, late: false, simFirst: false, sim: null, screens };
  const titleY = Math.round(h1.getBoundingClientRect().top + scrollY);
  const wide = Math.min(320, innerWidth * 0.6);
  // A picture, instrument or model big enough to work with that ends above the title. Header icons and page backgrounds don't count.
  const sim = [...document.querySelectorAll("canvas, svg, model-viewer, video, iframe, [data-creation-app], [data-jam], .ll-sim")].find((el) => {
    if (!seen(el) || el.closest("header.site-header, .site-header, nav, [aria-hidden=true]:not(canvas):not(svg)") || h1.contains(el)) return false;
    for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return false;
    const r = el.getBoundingClientRect();
    return r.width >= wide && r.height >= 160 && r.bottom + scrollY <= titleY + 8;
  });
  return { h1, titleY, late: titleY >= innerHeight, simFirst: Boolean(sim), sim, screens };
}

// Parts further down load their styles and pictures when they come near the screen, so go past all of it first.
export async function visitWholePage() {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const boxes = [document.scrollingElement, ...[...document.querySelectorAll("main, main *")].filter((el) => el.scrollHeight > el.clientHeight + 200 && el.clientWidth >= innerWidth * 0.4 && /auto|scroll/.test(getComputedStyle(el).overflowY)).slice(0, 2)];
  for (const box of boxes) {
    const step = Math.max(box.clientHeight * 0.8, box.scrollHeight / 20);
    for (let y = step; y < box.scrollHeight; y += step) { box.scrollTo({ top: y, behavior: "instant" }); await wait(); }
    box.scrollTo({ top: 0, behavior: "instant" });
  }
}

export function measureConsistency() {
  const styles = new Map();
  const css = (el) => { let s = styles.get(el); if (!s) styles.set(el, s = getComputedStyle(el)); return s; };
  const HIDDEN = "[aria-hidden=true], [inert], .skip-link, .sr-only, .visually-hidden";
  const CHROME = ".site-header, .site-footer, body > footer, .settings-panel, [role=dialog], .cos-memory, .cos-memory-pill";
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest(HIDDEN);
  const inPage = (el) => !el.closest(CHROME);
  const root = document.querySelector("main") || document.body;
  const box = (el) => el.getBoundingClientRect();

  // ── Text ── SVG text is measured in the drawing's own units and maths has its own scale, so neither counts.
  const sizes = {};
  let letters = 0, small = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const words = walker.currentNode.data.trim();
    const el = walker.currentNode.parentElement;
    if (!words || !el || el.closest("svg, script, style, noscript, option, math, mjx-container, .katex, sup, sub") || !inPage(el) || !shown(el)) continue;
    if (!box(el).width) continue;
    const px = Math.round(parseFloat(css(el).fontSize) * 2) / 2;
    letters += words.length;
    if (px < 12) small += words.length;
    sizes[px] = (sizes[px] || 0) + words.length;
  }

  // ── Links and buttons ──
  const links = [...root.querySelectorAll("a[href]")].filter((a) => inPage(a) && shown(a) && a.textContent.trim() && box(a).height);
  const blue = links.filter((a) => /^rgb\((0, 0, 238|85, 26, 139)\)$/.test(css(a).color));
  const buttons = [...root.querySelectorAll("button, [role=button], input[type=button], input[type=submit], a[class*=btn], a[class*=button]")]
    .filter((b) => !b.matches(".cos-glossary-term") && inPage(b) && shown(b) && box(b).width > 3 && box(b).height > 3);
  const looks = new Set(buttons.map((b) => {
    const s = css(b);
    const line = parseFloat(s.borderTopWidth) && s.borderTopStyle !== "none" ? `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}` : "none";
    return [s.backgroundColor, s.backgroundImage.slice(0, 200), s.color, line, s.borderTopLeftRadius, s.boxShadow, s.fontSize, s.fontWeight].join("|");
  }));

  // ── Controls too small to hit with a mouse ── A link inside a sentence is as tall as its line, which is allowed.
  const small24 = [...root.querySelectorAll("a[href], button, select, summary, input:not([type=hidden]):not([type=range]), [role=button], [role=tab], [role=switch]")].filter((el) => {
    if (!inPage(el) || !shown(el) || el.matches(".cos-glossary-term")) return false;
    if (css(el).display === "inline") return false;
    const target = el.matches("input[type=checkbox], input[type=radio]") && el.labels?.[0] ? el.labels[0] : el;
    const r = box(target);
    return r.width > 3 && r.height > 3 && (r.width < 23.5 || r.height < 23.5);
  });

  // ── Every option filled in like the chosen one, so only a thin ring says which is on ──
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (value) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = "transparent"; paint.fillStyle = value; paint.fillRect(0, 0, 1, 1); return [...paint.getImageData(0, 0, 1, 1).data]; };
  const light = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const fill = (el) => {
    const s = css(el);
    const first = s.backgroundImage.includes("gradient") && s.backgroundImage.match(/(?:rgba?|color|oklch|oklab|hsla?)\([^()]*\)|#[0-9a-f]{3,8}/i);
    const c = rgba(first ? first[0] : s.backgroundColor);
    return c[3] < 20 ? null : c;
  };
  const behind = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const c = fill(n); if (c && c[3] > 200) return c; } return [255, 255, 255, 255]; };
  const strength = (el, back) => { const c = fill(el); if (!c) return 1; const a = light(c), b = light(back); const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); return 1 + (k - 1) * (c[3] / 255); };
  const groups = new Map();
  for (const el of root.querySelectorAll("[aria-pressed], [aria-selected], [aria-checked], [aria-current]")) {
    if (!inPage(el) || !shown(el) || !el.matches("button, a, [role]")) continue;
    if (!groups.has(el.parentElement)) groups.set(el.parentElement, []);
    groups.get(el.parentElement).push(el);
  }
  const isOn = (el) => ["aria-pressed", "aria-selected", "aria-checked"].some((a) => el.getAttribute(a) === "true") || (el.hasAttribute("aria-current") && el.getAttribute("aria-current") !== "false");
  const same = [];
  for (const [parent, list] of groups) {
    const on = list.filter(isOn), off = list.filter((el) => !isOn(el)); // a plain button beside a switch is not another option
    if (!on.length || !off.length) continue;
    const back = behind(on[0]), chosen = fill(on[0]);
    const alike = (el) => { const c = fill(el); return c && chosen && c.every((v, i) => Math.abs(v - chosen[i]) <= 12); };
    // Swatches and pictures are the choice itself, so only buttons with words count.
    if (off.every((el) => el.textContent.trim().length > 1 && alike(el)) && strength(on[0], back) > 1.8) same.push(parent);
  }

  // ── Menus ──
  const named = (nav, word) => [...nav.querySelectorAll("a")].find((a) => a.innerText?.trim().toLowerCase() === word && box(a).width);
  const menus = [...document.querySelectorAll("header, nav")].filter((n) => shown(n) && !n.closest("footer, .site-footer, [class*=breadcrumb]") && named(n, "lessons") && (named(n, "showcase") || named(n, "home")));
  const outer = menus.filter((n) => !menus.some((o) => o !== n && o.contains(n)));
  const site = document.querySelector(".site-header, body > header");
  const lessons = site && named(site, "lessons");

  const name = (el) => el.id ? `#${el.id}` : el.localName + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "");
  // Kinds, not copies: a list that gets one more entry hasn't got worse.
  const kinds = new Set(small24.map((el) => `${el.localName}.${[...el.classList].filter((c) => !/^(is-|has-|active|selected|open)/.test(c)).sort().join(".") || el.closest("[class]")?.classList[0]}`));
  const some = (list) => [...new Set(list.map(name))].slice(0, 6);
  return {
    blueLinks: blue.length, buttonLooks: looks.size, textSizes: Object.keys(sizes).length,
    smallText: letters ? Math.round(100 * small / letters) : 0, smallControls: kinds.size, sameChoices: same.length,
    extraMenus: Math.max(0, outer.length - 1), menuX: lessons ? Math.round(box(lessons).left) : null,
    detail: { blueLinks: some(blue), smallControls: some(small24), sameChoices: some(same), extraMenus: some(outer.slice(1)), textSizes: Object.keys(sizes).map(Number).sort((a, b) => a - b) },
  };
}

// Code for context.addInitScript: the measuring functions, and the same "random" numbers and date on every run,
// so a page that shuffles its cards or shows today's puzzle measures the same twice.
export const installConsistency = () => `
  window.__measureConsistency = ${measureConsistency};
  window.__measureOpening = ${measureOpening};
  window.__visitWholePage = ${visitWholePage};
  { let seed = 20260106; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const Real = Date, shift = Real.UTC(2026, 0, 6, 17) - Real.now();
    window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } }; }
`;

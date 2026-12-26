// What scripts/audit/audit-layout.mjs measures, and at which sizes. measureLayout() runs inside the page,
// so it can't use anything outside its own body. Tests: tests/layout-guard.test.mjs.

export const SIZES = [
  { name: "phone-320", width: 320, height: 568, touch: true },
  { name: "phone-390", width: 390, height: 844, touch: true },
  { name: "phone-430", width: 430, height: 932, touch: true },
  { name: "phone-sideways", width: 844, height: 390, touch: true },
  { name: "tablet-600", width: 600, height: 960, touch: true },
  { name: "tablet-768", width: 768, height: 1024, touch: true },
  { name: "tablet-1024", width: 1024, height: 768, touch: true },
  { name: "zoom200-chromebook", width: 683, height: 384 },
  { name: "zoom150-chromebook", width: 911, height: 512 },
  { name: "laptop-1280", width: 1280, height: 720 },
  { name: "chromebook-1366", width: 1366, height: 768 },
  { name: "laptop-1536", width: 1536, height: 960 },
  { name: "desktop-1920", width: 1920, height: 1080 },
  { name: "desktop-4k", width: 3840, height: 2160 },
];

// A local scratch page, and the sign-in page, which redirects before it can be measured.
export const SITE_SKIP = new Set(["layout-check-local.html", "login.html"]);

export const QUICK_SIZES = ["phone-320", "phone-390", "phone-sideways", "tablet-768", "tablet-1024", "zoom200-chromebook", "laptop-1280", "chromebook-1366", "desktop-1920"];

export const QUICK_PAGES = [
  "index.html", "steam-lessons.html", "showcase.html", "applications.html", "library.html", "bible.html", "paths.html",
  "forge.html", "workbench.html", "music-lab.html", "print-prep.html", "game-studio.html", "watch.html", "practice-room.html", "updates.html",
  "lessons/music/theory/fake-book.html", "lessons/music/theory/chord-progressions.html", "lessons/music/instruments/piano.html",
  "lessons/music/instruments/guitar.html", "lessons/3d-design/3d-design.html", "lessons/2d-design/pivot-stick-animator.html",
  "lessons/web-design/web-studio.html", "lessons/chemistry/periodic-table.html", "lessons/physics/waves-and-sound/binaural-beats.html",
  "lessons/earth-science/volcano-simulator.html", "lessons/earth-science/pleistocene-epoch.html", "lessons/humanities/the-ages.html",
  "lessons/humanities/roads-to-rome.html", "lessons/bible-studies/genesis-10-table-of-nations.html",
  "lessons/computer-science/graphics-and-games/brick-rally.html", "lessons/computer-science/robotics/robot-car-pilot.html",
];

// The ratchet: per page and rule, more findings than the baseline is a failure. A page with no entry allows none.
export function compareToBaseline(results, baseline) {
  const worse = [];
  for (const [page, issues] of Object.entries(results)) {
    const counts = {};
    for (const i of issues) counts[i.rule] = (counts[i.rule] || 0) + 1;
    for (const [rule, now] of Object.entries(counts)) {
      const was = baseline[page]?.[rule] || 0;
      if (now > was) worse.push({ page, rule, was, now, issues: issues.filter((i) => i.rule === rule) });
    }
  }
  return worse;
}

export function measureLayout({ touch, laptop, width }) {
  const doc = document.documentElement;
  const vw = width || doc.clientWidth;
  const vh = doc.clientHeight && doc.clientHeight < innerHeight ? doc.clientHeight : innerHeight;
  const CONTROL = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=slider], [role=switch]";
  const issues = [];
  const seen = new Set();
  const label = (el) => {
    const one = (n) => n.id && !/\d{2,}/.test(n.id) ? `#${n.id}`
      : n.localName + (typeof n.className === "string" && n.className.trim() ? "." + n.className.trim().split(/\s+/).filter((c) => !/^(is-|has-|active|open|selected)/.test(c)).slice(0, 2).join(".") : "");
    const own = one(el);
    if (own.includes(".") || own.startsWith("#")) return own;
    let p = el.parentElement;
    while (p && p !== document.body && !p.id && !p.className) p = p.parentElement;
    return p && p !== document.body ? `${one(p)} ${own}` : own;
  };
  const add = (rule, el, note) => {
    const name = typeof el === "string" ? el : label(el);
    const key = rule + name;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ rule, el: name, note });
  };
  const styles = new Map();
  const css = (el) => { let s = styles.get(el); if (!s) styles.set(el, s = getComputedStyle(el)); return s; };
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: false })
    && !el.closest("[aria-hidden=true], [inert], .skip-link, .sr-only, .visually-hidden");
  const isFixed = (el) => { for (let n = el; n && n !== doc; n = n.parentElement) if (css(n).position === "fixed") return true; return false; };

  const scroller = (el) => { for (let n = el.parentElement; n && n !== doc; n = n.parentElement) if (/^(auto|scroll)$/.test(css(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n; return null; };

  // ── The page itself scrolls sideways ──
  const clipsX = /^(hidden|clip)$/;
  const scrollsX = /^(auto|scroll)$/;
  const boxed = (el) => { // does an ancestor contain this element's overflow?
    for (let n = el.parentElement; n && n !== document.body && n !== doc; n = n.parentElement) {
      const o = css(n).overflowX;
      if (clipsX.test(o) || scrollsX.test(o)) return true;
      if (css(n).position === "fixed") return false;
    }
    return false;
  };
  const pageStyle = css(doc).overflowX === "visible" ? css(document.body) : css(doc);
  if (doc.scrollWidth > vw + 1 && !clipsX.test(pageStyle.overflowX)) {
    const wide = [...document.body.querySelectorAll("*")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width && r.right + scrollX > vw + 1 && !boxed(el) && css(el).position !== "fixed" && !(el.ownerSVGElement);
    });
    // The innermost wide elements are the cause; their parents are only stretched along.
    const deepest = wide.filter((el) => !wide.some((o) => o !== el && el.contains(o)));
    add("page-scroll", deepest[0] || document.body, `${doc.scrollWidth}px wide on ${vw}px${deepest.length > 1 ? `, ${deepest.length} elements` : ""}`);
  }

  const controls = [...document.querySelectorAll(CONTROL)]
    .filter((el) => shown(el) && !el.closest(".injectionDiv, .blocklyWidgetDiv")) // Blockly pans and clips its own palette
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width >= 4 && r.height >= 4);

  for (const c of controls) {
    const { el, r } = c;
    const s = css(el);
    // ── Sliced by an edge ── A control wholly out of view is a closed drawer or a carousel slide, not a fault.
    let left = -Infinity, right = Infinity, cutter = null, scroller = false;
    for (let n = el.parentElement; n && n !== doc; n = n.parentElement) {
      const ns = css(n);
      if (scrollsX.test(ns.overflowX)) { scroller = true; break; }
      if (clipsX.test(ns.overflowX) && n !== document.body) {
        const b = n.getBoundingClientRect();
        if (b.left > left) left = b.left;
        if (b.right < right) { right = b.right; cutter = n; }
      }
      if (ns.position === "fixed") break;
    }
    c.scroller = scroller;
    if (!scroller) {
      if (left < 0) left = 0;
      const edge = isFixed(el) ? Math.max(vw, innerWidth) : vw; // a wide page makes the phone zoom out, and fixed things follow
      if (right > edge) { right = edge; cutter = null; }
      const visible = Math.min(r.right, right) - Math.max(r.left, left);
      const lost = r.width - visible;
      c.hidden = visible <= 2;
      const trimmed = el.matches("img") || (cutter && css(cutter).textOverflow === "ellipsis"); // cropped photo, shortened title
      if (visible > 2 && lost > 4 && r.left + scrollX >= -2 && !trimmed) add("cut-control", el, `${Math.round(lost)}px of ${Math.round(r.width)} cut off${cutter ? ` by ${label(cutter)}` : ""}`);
    }
    // ── Words wider than their button ──
    if (el.matches("button, a, summary, [role=button], [role=tab]") && s.display !== "inline" && s.textOverflow !== "ellipsis" && s.writingMode === "horizontal-tb" && !el.matches("a.bq-ref") && el.textContent.trim()) {
      const over = el.scrollWidth - el.clientWidth;
      if (over > 4 && !scrollsX.test(s.overflowX)) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const words = [...range.getClientRects()].filter((q) => q.width > 1);
        const spill = Math.max(0, ...words.map((q) => Math.max(q.right - r.right, r.left - q.left)));
        if (spill > 3) add("cut-label", el, `"${el.textContent.trim().slice(0, 24)}" spills ${Math.round(spill)}px`);
      }
    }
  }

  // ── Covered, and too small to tap ── Both compare neighbours, so sweep down the page in order.
  const live = controls.filter((c) => !c.hidden).sort((a, b) => a.r.top - b.r.top);
  const pairs = [];
  for (let i = 0; i < live.length; i++) {
    const a = live[i];
    for (let j = i + 1; j < live.length && live[j].r.top < a.r.bottom; j++) {
      const b = live[j];
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - b.r.top;
      if (w < 4 || h < 4 || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (a.el.closest("svg, label") && a.el.closest("svg, label") === b.el.closest("svg, label")) continue;
      const small = a.r.width * a.r.height < b.r.width * b.r.height ? a : b;
      const cx = small.r.left + small.r.width / 2, cy = small.r.top + small.r.height / 2;
      const big = small === a ? b : a;
      if (cx < big.r.left || cx > big.r.right || cy < big.r.top || cy > big.r.bottom) continue;
      if (isFixed(a.el) !== isFixed(b.el) || scroller(a.el) !== scroller(b.el)) continue; // a floating button over scrolled content moves away
      if (pairs.length < 40) pairs.push([small, big]);
    }
  }
  const home = [scrollX, scrollY];
  for (const [small, big] of pairs) {
    small.el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const r = small.el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (hit && (hit === big.el || big.el.contains(hit))) add("covered", small.el, `under ${label(big.el)}`);
  }
  scrollTo({ left: home[0], top: home[1], behavior: "instant" });

  if (touch) {
    const boxes = live.map((c) => ({ ...c, cx: c.r.left + c.r.width / 2, cy: c.r.top + c.r.height / 2 }));
    for (const c of boxes) {
      if (c.r.width >= 23.5 && c.r.height >= 23.5) continue;
      const { el } = c;
      const box = el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
      if (box) { const b = box.getBoundingClientRect(); if (b.width >= 24 && b.height >= 24) continue; }
      if (el.matches(".cos-glossary-term, .syntax-token")) continue; // words in running text
      if (css(el).display === "inline" && el.parentElement && el.parentElement.textContent.trim().length > el.textContent.trim().length + 3) continue; // link in a sentence
      if (Math.min(el.offsetWidth || 0, el.offsetHeight || 0) >= 24) continue; // full size, on a canvas that is zoomed out
      if (el.matches("input[type=range]") && c.r.height >= 14) continue; // the thumb overhangs the track
      const crowded = boxes.some((o) => {
        if (o === c || o.el.contains(el) || el.contains(o.el)) return false;
        const dx = Math.max(o.r.left - c.cx, 0, c.cx - o.r.right), dy = Math.max(o.r.top - c.cy, 0, c.cy - o.r.bottom);
        return dx * dx + dy * dy < 144;
      });
      // A button may look small and still answer a finger: padding, ::before and ::after count if they take the press.
      const reach = () => {
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
        const hits = (dx, dy) => { const h = document.elementFromPoint(x + dx, y + dy); return h && (h === el || el.contains(h)); };
        return hits(0, 11) && hits(0, -11) && hits(11, 0) && hits(-11, 0);
      };
      if (crowded && !reach()) add("small-target", el, `${Math.round(c.r.width)}×${Math.round(c.r.height)}`);
    }
  }

  scrollTo({ left: home[0], top: home[1], behavior: "instant" });

  // ── Bars that never leave the screen ──
  const bars = [];
  for (const el of document.body.querySelectorAll("*")) {
    const s = css(el);
    if ((s.position !== "fixed" && s.position !== "sticky") || s.pointerEvents === "none" || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < vw * 0.6 || r.bottom <= 0 || r.top >= vh || r.height >= vh * 0.95) continue;
    if (s.position === "sticky" && !(Math.abs(r.top - parseFloat(s.top)) < 1 || Math.abs(vh - r.bottom - parseFloat(s.bottom)) < 1)) continue;
    bars.push([Math.max(0, r.top), Math.min(vh, r.bottom), el]);
  }
  bars.sort((a, b) => a[0] - b[0]);
  let used = 0, edge = 0;
  for (const [t, b] of bars) if (b > edge) { used += b - Math.max(t, edge); edge = b; }
  if (used > vh * 0.4) add("pinned", bars.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0][2], `${Math.round(used)} of ${vh}px`);

  if (laptop) {
    for (const el of document.querySelectorAll("main canvas, main svg, main model-viewer")) {
      const r = el.getBoundingClientRect();
      if (r.width > vw * 0.3 && r.height > vh + 1 && shown(el) && !isFixed(el) && !el.closest("[data-score], .fb-shell") && css(el).pointerEvents !== "none") {
        add("sim-tall", el, `${Math.round(r.height)}px tall in ${vh}`);
      }
    }
  }
  return issues;
}

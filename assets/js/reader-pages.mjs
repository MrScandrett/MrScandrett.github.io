// Paper editions for the ClassroomOS Reader: a chapter set as real pages you turn.
//
// An edition is a look with its own type, paper and page size (assets/css/pages/reader-editions.css).
// While one is on, the chapter is laid out in CSS columns inside a fixed page, one or two pages at a
// time, and this file works out the page size, moves between pages and draws the turning leaf.
// The chapter's DOM is untouched, so search, highlights, notes and read-aloud keep working.
//
// To add an edition: an entry here, a button with its key in reader.html, and a block in the CSS.
// The Bible reader uses the same pages with its own editions (bible-editions.mjs), most in two columns.

export const EDITIONS = {
  paperback70: {
    name: "1970s sci-fi paperback",
    fonts: ['400 1em "Reader Old Standard"', 'italic 400 1em "Reader Old Standard"', '700 1em "Reader Old Standard"', '700 1em "Reader Jost"'],
    line: { tight: 1.2, normal: 1.34, loose: 1.58 },
    paper: { fibres: 420, flecks: 260, mottle: 19, seed: 1974 },
  },
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/* ── The maths, kept apart from the DOM so it can be tested ─────────── */

/** Page and type-area sizes in whole pixels, so columns never drift off the page. `cols` is text columns on each page, `narrowest` the least a column
    of two may be in ems, and `facing` whether two pages may lie side by side. */
export function pageGeometry({ width, height, font, line, cols = 1, narrowest = 13.5, facing = true }) {
  const lead = Math.round(font * line);
  const h = Math.max(300, Math.floor(height));
  if (cols === 2) {
    const two = twoColumns({ width, h, font, lead, narrowest, facing });
    if (two) return two; // otherwise too narrow: one column, as below
  }
  const widest = Math.max(h * 0.76, font * 24);
  const margins = (leaf) => ({ outer: Math.round(clamp(leaf * 0.085, 18, 54)), inner: Math.round(clamp(leaf * 0.1, 18, 62)) });
  let leaf = Math.floor(Math.min(width / 2, widest, font * 36));
  let m = margins(leaf);
  // Two facing pages only when each still holds a comfortable line.
  const spread = facing && leaf - m.outer - m.inner >= font * 18 ? 2 : 1;
  if (spread === 1) {
    leaf = Math.floor(Math.min(width, Math.max(widest, font * 30), font * 36));
    m = margins(leaf);
    m.inner = m.outer;
  }
  const top = 46;
  const foot = 50;
  const lines = Math.max(6, Math.floor((h - top - foot) / lead));
  const column = leaf - m.outer - m.inner;
  return { spread, cols: 1, leaf, height: h, top, lead, lines, text: lines * lead, column, outer: m.outer, inner: m.inner, gap: m.inner * 2 };
}

/** Two columns on each page. CSS columns have one gap, so the spine margin is half of it on either side. */
function twoColumns({ width, h, font, lead, narrowest, facing }) {
  const gap = Math.round(clamp(font * 1.9, 28, 44) / 2) * 2;
  const inner = gap / 2;
  const top = 46;
  const lines = Math.max(6, Math.floor((h - top - 50) / lead));
  for (const spread of facing ? [2, 1] : [1]) {
    const most = Math.floor(Math.min(width / spread, Math.max(h * 0.9, font * 34), font * 44));
    const outer = Math.round(clamp(most * 0.07, 18, 50));
    const column = Math.floor((most - outer - (spread === 2 ? inner : outer) - gap) / 2);
    if (column < font * narrowest) continue;
    const leaf = column * 2 + gap + outer + (spread === 2 ? inner : outer);
    return { spread, cols: 2, leaf, height: h, top, lead, lines, text: lines * lead, column, outer, inner: spread === 2 ? inner : outer, gap };
  }
  return null;
}

/**
 * The number printed on a chapter's first page. Chapters already laid out are counted exactly;
 * the rest are estimated from their size in the file.
 */
export function firstFolio(index, weights, counted, spread) {
  let pages = 0;
  let weight = 0;
  for (const [i, n] of counted) { pages += n; weight += weights[i]; }
  const rate = weight ? pages / weight : 0;
  const whole = (n) => (spread === 2 ? Math.ceil(n / 2) * 2 : n);
  let folio = spread === 2 ? 2 : 1; // the left-hand page of a book is always even
  for (let i = 0; i < index; i++) folio += whole(counted.get(i) ?? Math.max(1, Math.round(weights[i] * rate)));
  return folio;
}

/* ── Paper ──────────────────────────────────────────────────────────── */

const TILE = 640;
const papers = new Map();

/** A seamless tile of paper: uneven tone, fibres and dark flecks, all over transparency. `laid` adds the wire marks of a hand mould. */
function drawPaper({ fibres, flecks, mottle, seed, laid = 0 }) {
  let s = seed;
  const rand = () => { // mulberry32
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(TILE, TILE);

  const octaves = [[5, 0.45], [32, 0.5], [128, 0.7]].map(([cells, gain]) => ({
    cells, gain, grid: Float32Array.from({ length: cells * cells }, () => rand() * 2 - 1),
  }));
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      let v = (rand() * 2 - 1) * 1.1; // tooth
      for (const { cells, gain, grid } of octaves) {
        const fx = (x / TILE) * cells, fy = (y / TILE) * cells;
        const x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        const tx = smooth(fx - x0), ty = smooth(fy - y0);
        const a = grid[y0 * cells + x0] * (1 - tx) + grid[y0 * cells + x1] * tx;
        const b = grid[y1 * cells + x0] * (1 - tx) + grid[y1 * cells + x1] * tx;
        v += (a * (1 - ty) + b * ty) * gain;
      }
      if (laid) v += laid * (Math.sin((y / 5) * Math.PI * 2) * 0.5 - (x % 80 < 2 ? 1.1 : 0));
      const i = (y * TILE + x) * 4;
      const dark = v < 0;
      image.data[i] = dark ? 84 : 255;
      image.data[i + 1] = dark ? 58 : 246;
      image.data[i + 2] = dark ? 26 : 222;
      image.data[i + 3] = Math.min(60, Math.abs(v) * mottle);
    }
  }
  ctx.putImageData(image, 0, 0);

  // Drawn at every wrap so the tile has no seams.
  const wrapped = (draw) => { for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]) { ctx.save(); ctx.translate(dx, dy); draw(); ctx.restore(); } };
  ctx.lineCap = "round";
  for (let i = 0; i < fibres; i++) {
    const x = rand() * TILE, y = rand() * TILE, a = rand() * Math.PI * 2, len = 3 + rand() * 13, bend = (rand() - 0.5) * 5;
    const light = rand() < 0.45;
    ctx.strokeStyle = light ? `rgba(255,248,228,${0.06 + rand() * 0.14})` : `rgba(92,64,30,${0.04 + rand() * 0.11})`;
    ctx.lineWidth = 0.6 + rand() * 0.8;
    wrapped(() => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, y + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    });
  }
  for (let i = 0; i < flecks; i++) {
    const x = rand() * TILE, y = rand() * TILE, r = 0.4 + rand() * 0.6, a = rand() * Math.PI, stretch = 1 + rand() * 2.4;
    ctx.fillStyle = `rgba(70,46,20,${0.1 + rand() * 0.26})`;
    wrapped(() => { ctx.beginPath(); ctx.ellipse(x, y, r * stretch, r, a, 0, Math.PI * 2); ctx.fill(); });
  }
  return new Promise((done) => canvas.toBlob((blob) => done(blob ? `url(${URL.createObjectURL(blob)})` : "none")));
}

/* ── The pager ──────────────────────────────────────────────────────── */

const UNITS = "p,h1,h2,h3,h4,h5,h6,li,dt,dd,pre,tr,figcaption,img,hr,blockquote,div";
const TURN_MS = 620;

/**
 * @param {object} ui book, page, runLeft, runRight, folioLeft, folioRight
 * @param {object} hooks
 * @param {() => void} hooks.onStray called after the browser itself moved to another page (Tab, Find)
 * @param {object} [hooks.editions] the looks to choose from, by their data-reader-edition
 * @param {() => boolean} [hooks.open] whether there is text that can be paged
 * @param {() => string} [hooks.leading] tight, normal or loose
 */
export function createPager(ui, {
  onStray, editions = EDITIONS,
  open = () => document.documentElement.dataset.readerKind === "epub",
  leading = () => document.documentElement.dataset.readerLeading,
}) {
  const root = document.documentElement;
  const { book, page } = ui;
  let geo = null;
  let usual = null; // the size most chapters open at; a short one may have a single page (`single` in its edition)
  let columns = 1;
  let view = 0;
  let turning = null;
  let fontsFor = "";
  let fontsReady = null;

  const edition = () => editions[root.dataset.readerEdition];
  const isOn = () => open() && !!edition();
  const stride = () => geo.column + geo.gap;
  const PAD = 8; // room for italics that lean past the margin
  const across = () => geo.spread * geo.cols; // columns in one view
  const viewsIn = () => Math.max(1, Math.ceil(columns / across()));

  const columnAt = (rect) => clamp(Math.floor((rect.left - page.getBoundingClientRect().left - PAD + page.scrollLeft + geo.gap / 2) / stride()), 0, columns - 1);
  /** First and last column an element or range is set in. */
  function columnsOf(target) {
    const rects = [...target.getClientRects()].filter((r) => r.width || r.height);
    return rects.length ? [columnAt(rects[0]), columnAt(rects[rects.length - 1])] : [0, 0];
  }

  /** Type and paper for this edition; resolves when the page can be measured. */
  function ready() {
    const key = root.dataset.readerEdition;
    if (fontsFor === key) return fontsReady;
    fontsFor = key;
    const { fonts, paper } = edition();
    if (!papers.has(key)) papers.set(key, drawPaper(paper));
    papers.get(key).then((url) => root.style.setProperty("--bk-paper", url));
    fontsReady = Promise.race([
      Promise.all(fonts.map((f) => document.fonts.load(f))).catch(() => {}),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
    return fontsReady;
  }

  function layout() {
    finishTurn();
    if (!isOn()) {
      if (geo) { page.scrollLeft = 0; geo = null; page.classList.remove("has-blank", "is-short"); delete book.dataset.spread; delete book.dataset.cols; delete book.dataset.nightKeep; }
      return;
    }
    const stage = book.parentElement;
    book.dataset.spread ||= 1; // until it has one the book is no box, and has no place on the page to measure
    book.dataset.nightKeep = ""; // the edition has its own Night paper, so dark site themes leave it alone
    const pad = getComputedStyle(stage);
    const width = stage.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight) - (stage.clientWidth > 700 ? 36 : 0);
    const above = book.getBoundingClientRect().top + scrollY;
    // svh, not innerHeight: a phone's folding address bar mustn't re-set the page.
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;height:100vh;height:100svh";
    document.body.append(probe);
    const tall = probe.offsetHeight;
    probe.remove();
    const font = parseFloat(getComputedStyle(page).fontSize);
    const { line, cols, narrowest, evenFrom = 19, single } = edition();
    const room = { width, height: tall - above - 18, font, line: line[leading()] ?? line.normal, cols, narrowest };
    page.classList.remove("is-short");
    usual = pageGeometry(room);
    setPage(usual, font, evenFrom);
    if (single && columns <= geo.cols) {
      page.classList.add("is-short"); // the columns share it evenly
      setPage(pageGeometry({ ...room, facing: false }), font, evenFrom);
    }
    // A last page or column that stops short faces a blank, and the blank has to exist for the book to open there.
    const blank = (across() - (columns % across())) % across();
    if (!blank) return;
    book.style.setProperty("--bk-blank", blank);
    page.classList.add("has-blank");
  }

  function setPage(size, font, evenFrom) {
    geo = size;
    book.dataset.spread = geo.spread;
    book.dataset.cols = geo.cols;
    book.toggleAttribute("data-narrow", geo.column < font * evenFrom); // too few words on a line to even out its edge
    const set = (name, px) => book.style.setProperty(name, px + "px");
    set("--bk-leaf", geo.leaf);
    set("--bk-height", geo.height);
    set("--bk-top", geo.top);
    set("--bk-text", geo.text);
    set("--bk-lead", geo.lead);
    set("--bk-column", geo.column);
    set("--bk-gap", geo.gap);
    set("--bk-outer", geo.outer);
    set("--bk-inner", geo.inner);
    book.style.setProperty("--bk-across", across());
    page.classList.remove("has-blank");
    // Without the padding a chapter of n columns is n strides less the last gap.
    columns = Math.max(1, Math.round((page.scrollWidth - PAD * 2 + geo.gap) / stride()));
    // One that doesn't fill the open book is as wide as the book all the same, so ask its last block.
    const last = page.lastElementChild;
    if (columns <= across() && last?.getClientRects().length) columns = columnsOf(last)[1] + 1;
  }

  function goTo(next) {
    view = clamp(next, 0, viewsIn() - 1);
    page.scrollLeft = view * across() * stride();
  }

  // Tab to a link or the browser's own Find can scroll the page part-way: settle on a whole one.
  page.addEventListener("scroll", () => {
    if (!isOn() || !geo) return;
    const at = page.scrollLeft / (across() * stride());
    if (Math.abs(at - view) < 0.01) return;
    finishTurn();
    const from = view;
    const focused = document.activeElement;
    // Browsers put the target either in the middle or just inside the edge.
    let to = Math.floor((page.scrollLeft + page.clientWidth / 2) / (across() * stride()));
    if (focused !== page && page.contains(focused)) to = Math.floor(columnsOf(focused)[0] / across());
    else if (to === from) to += Math.sign(at - from);
    goTo(to);
    onStray();
  });

  /* The running heads and page numbers. */
  function label({ title, chapter, folio }) {
    const at = folio + view * geo.spread;
    const blankRight = geo.spread === 2 && (view * 2 + 1) * geo.cols >= columns;
    ui.folioLeft.textContent = at;
    ui.folioRight.textContent = blankRight ? "" : at + 1;
    ui.runLeft.textContent = geo.spread === 2 || at % 2 === 0 ? title : chapter;
    ui.runRight.textContent = blankRight ? "" : chapter;
  }

  /* ── The turning leaf ─────────────────────────────────────────────── */

  // A copy of one page's text: only the blocks on it, pushed to the height where they started.
  function copyText(column) {
    const copy = document.createElement("div");
    copy.className = page.className + " rd-copy";
    copy.classList.toggle("has-blank", geo.cols > 1); // so text that ends in the first column can still open there
    copy.style.setProperty("--bk-blank", 1);
    copy.lang = page.lang;
    const units = [...page.querySelectorAll(UNITS)].filter((el) => !el.querySelector(UNITS) && el.getClientRects()[0]?.height); // a picture still loading has no place yet
    let lo = 0, hi = units.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (columnsOf(units[mid])[1] < column) lo = mid + 1; else hi = mid; }
    let end = lo;
    while (end < units.length && columnsOf(units[end])[0] < column + geo.cols) end++;
    if (end === lo) return { copy, skip: 0 };
    const first = units[lo];
    const [from] = columnsOf(first);
    const start = [...first.getClientRects()].find((r) => r.width || r.height);
    const range = document.createRange();
    range.setStartBefore(first);
    range.setEndAfter(units[end - 1]);
    let part = range.cloneContents();
    // Put back the wrappers (a quote, a section) the blocks sit in, so they keep its look.
    for (let el = range.commonAncestorContainer; el !== page; el = el.parentElement) {
      const shell = el.cloneNode(false);
      shell.append(part);
      part = document.createDocumentFragment();
      part.append(shell);
    }
    part.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    // The space above the first block is measured below, so its own must not be added again.
    const chain = [];
    for (let real = first; real !== page; real = real.parentElement) chain.push(real);
    const { textIndent, paddingTop } = getComputedStyle(first);
    let el = part.firstElementChild;
    for (let i = chain.length; i-- && el; el = el.firstElementChild) {
      el.style.marginTop = el.style.paddingTop = "0";
      if (i === 0) Object.assign(el.style, { textIndent, paddingTop });
    }
    const spacer = document.createElement("div");
    spacer.style.height = Math.max(0, (start?.top ?? 0) - page.getBoundingClientRect().top) + "px";
    copy.append(spacer, part);
    return { copy, skip: column - from };
  }

  function copyLeaf(side, column) {
    const leaf = document.createElement("div");
    leaf.className = `rd-leaf is-${side}`;
    const head = (side === "left" ? ui.runLeft : ui.runRight).cloneNode(true);
    const folio = (side === "left" ? ui.folioLeft : ui.folioRight).cloneNode(true);
    head.removeAttribute("id");
    folio.removeAttribute("id");
    leaf.append(head, folio);
    const text = column < columns ? copyText(column) : null;
    if (text) leaf.append(text.copy);
    return { leaf, settle: () => { if (text) text.copy.scrollLeft = text.skip * stride(); } };
  }

  /** Copies of the open pages, taken before the text changes. Null when nothing should move. */
  function capture() {
    if (!isOn() || !geo || matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) return null;
    finishTurn();
    const first = view * across();
    return geo.spread === 2 ? [copyLeaf("left", first), copyLeaf("right", first + geo.cols)] : [copyLeaf("left", first)];
  }

  function play(old, dir) {
    if (!old || !isOn()) return;
    const now = capture();
    if (!now || now.length !== old.length) return;
    const layer = document.createElement("div");
    layer.className = "rd-turning";
    layer.setAttribute("aria-hidden", "true");
    layer.inert = true;
    const flap = document.createElement("div");
    const face = (copy, name) => {
      const el = document.createElement("div");
      el.className = "rd-face " + name;
      const shade = document.createElement("div");
      shade.className = "rd-shade";
      el.append(copy.leaf, shade);
      flap.append(el);
      return copy;
    };
    const used = [];
    const hold = (copy, side) => { copy.leaf.classList.add("is-held", "on-" + side); layer.append(copy.leaf); used.push(copy); };
    let frames;
    if (geo.spread === 2) {
      // The far page lifts over the spine with the next page printed on its back.
      const [side, other] = dir > 0 ? ["right", "left"] : ["left", "right"];
      hold(dir > 0 ? old[0] : old[1], other);
      used.push(face(dir > 0 ? old[1] : old[0], "is-front"), face(dir > 0 ? now[0] : now[1], "is-back"));
      flap.className = "rd-flap on-" + side;
      frames = ["rotateY(0deg)", `rotateY(${dir > 0 ? -180 : 180}deg)`];
    } else {
      flap.className = "rd-flap on-right";
      if (dir > 0) { used.push(face(old[0], "is-front")); frames = ["rotateY(0deg)", "rotateY(-96deg)"]; }
      else { hold(old[0], "left"); used.push(face(now[0], "is-front")); frames = ["rotateY(-96deg)", "rotateY(0deg)"]; }
    }
    layer.append(flap);
    book.append(layer);
    used.forEach((copy) => copy.settle());
    const timing = { duration: geo.spread === 2 ? TURN_MS : TURN_MS * 0.7, easing: "cubic-bezier(0.45, 0.05, 0.3, 1)", fill: "both" };
    flap.querySelectorAll(".rd-shade").forEach((el) => el.animate({ opacity: [0, 1, 0] }, timing));
    const motion = flap.animate({ transform: frames }, timing);
    turning = { layer, motion };
    const mine = turning;
    motion.finished.then(() => { if (turning === mine) finishTurn(); }, () => {});
  }

  function finishTurn() {
    if (!turning) return;
    const { layer, motion } = turning;
    turning = null;
    motion.cancel();
    layer.remove();
  }

  return {
    get on() { return isOn(); },
    get view() { return view; },
    get views() { return geo ? viewsIn() : 1; },
    get column() { return geo ? view * across() : 0; },
    get pages() { return geo ? Math.ceil(columns / geo.cols) : 1; },
    get spread() { return geo?.spread ?? 1; },
    get facing() { return usual?.spread ?? 1; },
    get key() { return geo ? [usual.column, usual.text, usual.lead, usual.cols].join() : ""; },
    viewOf: (target) => Math.floor(columnsOf(target)[0] / across()),
    viewsOf: (target) => columnsOf(target).map((c) => Math.floor(c / across())),
    lastColumnOf: (target) => columnsOf(target)[1],
    ready, layout, goTo, label, capture, play,
  };
}

/** Swipes, and a tap by touch or pen near the side of the book. A tap that turns the page does nothing else. */
export function wireTurns(book, { active, step }) {
  const selecting = () => !!getSelection()?.toString();
  let from = null;
  book.addEventListener("touchstart", (e) => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  book.addEventListener("touchend", (e) => {
    const to = e.changedTouches[0];
    if (!active() || !from || e.touches.length || selecting()) return;
    const dx = to.clientX - from.clientX;
    const dy = to.clientY - from.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  book.addEventListener("click", (e) => {
    if (!active() || e.pointerType === "mouse" || !e.pointerType || e.target.closest("a, button") || selecting()) return;
    const box = book.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    if (x >= 0.16 && x <= 0.84) return;
    e.stopPropagation();
    step(x < 0.5 ? -1 : 1);
  });
}

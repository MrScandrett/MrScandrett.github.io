// The Bible reader's Study panel: the lessons that go with a chapter, and a map of the places it names.
// bible-reader.mjs imports this only when someone presses Study.
//
// Data, all in assets/data/bible/:
//   lessons.json               edited by hand: which lessons go with which chapters, and why
//   map.json                   built by scripts/build/build-bible-map.mjs: coasts, lakes and rivers
//   glossary.json, names.json  the glossary's (bible-glossary.mjs): where each place is, and how sure we are
//
// The functions down to "The panel" are pure, and tests/bible-study.test.mjs runs them on every chapter.

import { alike, loadGlossary, matchVerse, openEntry, termsFor, titleOf } from "./bible-glossary.mjs";
import { openUnit, placeName, verseName } from "./bible-refs.mjs";

const DATA = "assets/data/bible/";

/* ── Lessons ─────────────────────────────────────────────────────── */
const span = (chapters) => { const [a, b = a] = chapters.split("-").map(Number); return [a, b]; };

/**
 * Lessons for a chapter. `here` teach this very chapter, the closest match first; `wider` give its background.
 * @returns {{ here: object[], wider: object[] }} each { id, href, t, why }
 */
export function lessonsFor(data, slug, ch) {
  const here = [], wider = [];
  for (const { id, href, t, on, book = [], more = 0 } of data.lessons) {
    const hits = on.filter(([b, c]) => b === slug && ch >= span(c)[0] && ch <= span(c)[1]).map(([, c, why]) => ({ why, size: span(c)[1] - span(c)[0] })).sort((a, b) => a.size - b.size);
    if (hits.length) { here.push({ id, href, t, why: hits[0].why, size: hits[0].size, more }); continue; }
    const background = book.find(([books]) => books.includes(slug));
    if (background) wider.push({ id, href, t, why: background[1] });
  }
  here.sort((a, b) => a.more - b.more || a.size - b.size); // lessons from outside Bible Studies come last
  const plain = ({ size, more, ...lesson }) => lesson;
  return { here: here.map(plain), wider };
}

/* ── Places ──────────────────────────────────────────────────────── */
const AREA = new Set(["region", "natural area", "people group", "mountain range", "forest", "island"]);
const WATER = new Set(["body of water", "river", "canal", "wadi"]);
const PEOPLE = /(?:ite|itan|itane|ean|æan|[^d]ian)s?$/; // Moabite, Samaritan, Ethiopian; not Midian
const INDOORS = new Set(["room", "hall"]);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The places a chapter names, in the order they come up. A place only counts where its own name is printed:
 * "Ruth the Moabitess" doesn't put Moab on the map, and "the land of Moab" does. Each is called what the chapter calls it.
 * `key` is its glossary entry: a hand-written one ("Oak of Moreh") before the plain name ("Moreh").
 * @returns {{ id: string, key: string, name: string, verses: number[], kind: "point"|"area"|"water", how?: number, lat?: number, lon?: number, weight: number }[]} `weight`: how much of the Bible names it
 */
export function placesIn(g, { bookIndex, slug, ch, tr, verses }) {
  const out = [], terms = termsFor(g, slug, ch, tr, verses.join("\n"));
  for (const { id, verses: at } of g.byChapter.get(`${bookIndex} ${ch}`) || []) {
    const e = g.names[id];
    if (e.s !== "p" || INDOORS.has(e.ty)) continue;
    const forms = (e.f || [e.n]).filter((f) => f && !PEOPLE.test(f)).sort((a, b) => b.length - a.length);
    if (!forms.length) continue; // only its people are named, as with "Elijah the Tishbite"
    const word = (list) => new RegExp(`(?<![\\wÀ-ɏ])(?:${list.map(esc).join("|")})(?![\\wÀ-ɏ])`);
    const printed = word(forms);
    const where = [...at].filter((v) => printed.test(verses[v - 1] || "")).sort((a, b) => a - b);
    if (!where.length) continue;
    const text = verses[where[0] - 1], said = forms.includes(e.n) && word([e.n]).exec(text) || printed.exec(text), title = titleOf(g, id);
    const phrase = matchVerse(g, text, terms, []).find((m) => m.start <= said.index && m.end >= said.index + said[0].length);
    const written = phrase && g.terms.get(phrase.key.slice(2));
    const own = written && new RegExp(`\\b${esc(said[0])}\\b`).test(written.t);
    const [lat, lon] = e.how && e.ll ? e.ll.split(",").map(Number) : [];
    out.push({
      id, key: own ? phrase.key : `n:${id}`, name: own ? written.t : alike(said[0], title) ? title : said[0], verses: where,
      kind: AREA.has(e.ty) ? "area" : WATER.has(e.ty) ? "water" : "point", how: e.how, lat, lon, weight: e.r.split(/[|,]/).length,
    });
  }
  const titles = new Map(out.map((p) => [g.names[p.id].n, p])); // "Babylon" is Babylon, even where the Chaldeans' land is called that too
  return out.filter((p) => { const other = titles.get(p.name); return !other || other === p || g.names[p.id].n === p.name; }).sort((a, b) => a.verses[0] - b.verses[0]);
}

/* ── The map's sums ──────────────────────────────────────────────── */
const COS = 0.84; // a degree of longitude against one of latitude, at Israel
const MAX = 1500; // closest zoom, in pixels for a degree
const NEAR = 12; // pins closer than this join up

/** A view { lat, lon, k } that holds every point, never closer than `most`. k is pixels for a degree of latitude. */
export function fit(points, { w, h }, most = 240) {
  const lats = points.map((p) => p.lat), lons = points.map((p) => p.lon);
  const [s, n, west, e] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const k = Math.min(most, (w - Math.min(150, w * 0.35)) / ((e - west) * COS || 1e-9), (h - 90) / (n - s || 1e-9));
  return { lat: (s + n) / 2, lon: (west + e) / 2, k };
}

/** Keeps a view on the map. */
export function clamp({ lat, lon, k }, { w, h }, box) {
  const zoom = Math.min(MAX, Math.max(k, w / ((box.e - box.w) * COS), h / (box.n - box.s)));
  const x = w / 2 / zoom / COS, y = h / 2 / zoom;
  return { k: zoom, lon: Math.min(box.e - x, Math.max(box.w + x, lon)), lat: Math.min(box.n - y, Math.max(box.s + y, lat)) };
}

/* Names to find your way by, each shown between two zooms, where there's room and the chapter doesn't name that place itself. */
const GUIDES = [
  ["Mediterranean Sea", 34.6, 21, 0, 60, "water", "Great_Sea"], ["Mediterranean Sea", 33.4, 30.5, 12, 200, "water", "Great_Sea"], ["Mediterranean Sea", 32.55, 34.15, 60, 400, "water", "Great_Sea"],
  ["Red Sea", 22, 37.6, 0, 120, "water", "Red_Sea"], ["Black Sea", 43.2, 34.5, 0, 90, "water"], ["Persian Gulf", 27, 51, 0, 90, "water"],
  ["Dead Sea", 31.5, 35.49, 60, 1500, "water", "Salt_Sea"], ["Sea of Galilee", 32.82, 35.59, 100, 1500, "water", "Sea_of_Galilee", "Chinnereth"],
  ["Jordan River", 32.15, 35.55, 130, 1500, "water", "Jordan"], ["Nile River", 27.2, 31, 14, 200, "water", "Nile"],
  ["Euphrates River", 35.2, 40.4, 20, 200, "water", "Euphrates"], ["Tigris River", 35.4, 43.3, 20, 200, "water", "Tigris"], ["Jerusalem", 31.777, 35.234, 18, 1500, "point", "Jerusalem"],
];

/**
 * Where every pin and name goes, so that no two names overlap. Names are placed in order of need: a place named
 * often comes first, and one with no room keeps its dot and loses its name.
 * @param {(text: string, kind: string) => number} measure a name's width in pixels
 * @param {number[][]} taken boxes [left, top, right, bottom] already in use, such as the zoom buttons
 * @returns {{ x, y, kind, how, label, side, keys, guide }[]} side: where the name is, "" for none
 */
export function layout(places, view, { w, h }, measure, taken = []) {
  const px = (p) => [(p.lon - view.lon) * COS * view.k + w / 2, (view.lat - p.lat) * view.k + h / 2];
  const order = places.filter((p) => p.lat !== undefined).sort((a, b) => b.verses.length - a.verses.length || b.weight - a.weight);
  const nodes = [];
  for (const p of order) {
    const [x, y] = px(p);
    const near = p.kind === "point" && nodes.find((n) => n.kind === "point" && Math.hypot(n.x - x, n.y - y) < NEAR);
    if (near) near.members.push(p); else nodes.push({ x, y, kind: p.kind, how: p.how, members: [p] });
  }
  const used = [...taken, ...nodes.filter((n) => n.kind === "point").map((n) => [n.x - 8, n.y - 8, n.x + 8, n.y + 8])];
  const clear = (r) => r[0] > 2 && r[1] > 2 && r[2] < w - 2 && r[3] < h - 2 && !used.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
  const put = (n, label) => {
    const wide = measure(label, n.kind) + 4, high = 18, { x, y } = n;
    const at = {
      right: [x + 9, y - high / 2], left: [x - 9 - wide, y - high / 2], top: [x - wide / 2, y - 9 - high], bottom: [x - wide / 2, y + 9],
      topleft: [x - 4 - wide, y - 8 - high], topright: [x + 4, y - 8 - high], bottomleft: [x - 4 - wide, y + 8], bottomright: [x + 4, y + 8], middle: [x - wide / 2, y - high / 2],
    };
    for (const side of n.kind === "point" ? ["right", "left", "top", "bottom", "topleft", "topright", "bottomleft", "bottomright"] : ["middle", "top", "bottom"]) {
      const [l, t] = at[side], r = [l, t, l + wide, t + high];
      if (clear(r)) { used.push(r); return { ...n, label, side }; }
    }
    return { ...n, label: "", side: "" };
  };
  const shown = nodes.filter((n) => n.x > -20 && n.x < w + 20 && n.y > -20 && n.y < h + 20).map(({ members, ...n }) =>
    ({ ...put(n, members[0].name + (members.length > 1 ? ` +${members.length - 1}` : "")), keys: members.map((p) => p.key) }));
  const named = new Set(order.map((p) => p.id.split("@")[0]));
  for (const [name, lat, lon, from, to, kind, ...same] of GUIDES) {
    if (view.k < from || view.k >= to || named.has(name) || same.some((id) => named.has(id))) continue;
    const [x, y] = px({ lat, lon });
    if (kind === "point" && !clear([x - 4, y - 4, x + 4, y + 4])) continue;
    const n = put({ x, y, kind, keys: [], guide: true }, name);
    if (n.label) { shown.push(n); named.add(name); }
  }
  return shown;
}

/** A round distance that draws about 45 to 130 pixels long. */
export function scaleBar(k) {
  const mile = k / 69;
  const miles = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((m) => m * mile >= 45) || 1000;
  return { miles, km: Math.round(miles * 1.609), px: miles * mile };
}

/* ── The panel ───────────────────────────────────────────────────── */
const SVG = "http://www.w3.org/2000/svg";
const el = (tag, attrs, ...children) => {
  const node = tag[0] === "@" ? document.createElementNS(SVG, tag.slice(1)) : document.createElement(tag);
  for (const [key, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), v); else node.setAttribute(key, v === true ? "" : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false && c !== ""));
  return node;
};
const SURE = { 3: "most scholars agree where it was", 2: "probably here", 1: "possibly here" };
const FEW = 18;

const loads = new Map();
/** One of our data files. A failed load is forgotten, so the next press tries again. */
function json(file) {
  if (!loads.has(file)) {
    const load = fetch(DATA + file).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
    load.catch(() => loads.delete(file));
    loads.set(file, load);
  }
  return loads.get(file);
}

let panel = null;
/**
 * Opens the panel for a chapter.
 * @param {{ book: object, bookIndex: number, ch: number, tr: string, verses: string[], reader: object }} chapter `reader` is what openEntry() needs
 */
export async function openStudy(chapter) {
  const [lessons, map, g] = await Promise.all([json("lessons.json"), json("map.json"), loadGlossary()]);
  panel ??= buildPanel();
  panel.open(chapter, lessons, map, g);
}

function buildPanel() {
  const title = el("h2", { id: "bbStTitle", tabindex: "-1" });
  const body = el("div", { class: "bb-st-body" });
  const box = el("dialog", { class: "bb-st", "aria-labelledby": "bbStTitle" },
    el("div", { class: "bb-st-bar" }, title, el("button", { type: "button", class: "bb-gl-btn", "aria-label": "Close", onclick: () => box.close() }, "✕")), body);
  document.body.append(box);
  let from = null, drawn = null;
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  // A place's card is open over the panel: one click outside both goes straight back to the chapter.
  document.addEventListener("click", (e) => {
    const out = (node) => { const r = node.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    if (box.open && e.target.matches?.("dialog.bb-gl") && out(box)) box.close();
  });
  box.addEventListener("close", () => { drawn?.stop(); drawn = null; if (from?.isConnected) from.focus({ preventScroll: true }); });
  addEventListener("hashchange", () => { if (box.open) { from = null; box.close(); } }); // a verse link in a card

  return {
    open({ book, bookIndex, ch, tr, verses, reader }, data, map, g) {
      from = document.activeElement;
      const where = placeName(book, ch);
      title.textContent = `Study ${where}`;
      const places = placesIn(g, { bookIndex, slug: book.slug, ch, tr, verses });
      const open = (p, at) => openEntry(p.key, at, g, { ...reader, ref: verseName(book, ch, p.verses[0]) });
      drawn = places.length ? drawPlaces(places, map, where, open) : null;
      body.replaceChildren(lessonList(lessonsFor(data, book.slug, ch), openUnit(book)),
        el("section", { class: "bb-st-places", "aria-labelledby": "bbStPlaces" }, el("h3", { id: "bbStPlaces" }, `Places in this ${openUnit(book)}`),
          drawn ? drawn.nodes : el("p", null, `This ${openUnit(book)} doesn’t name any places.`)));
      body.classList.toggle("is-placeless", !drawn?.map);
      if (!box.open) box.showModal();
      body.scrollTop = 0;
      title.focus({ preventScroll: true });
      drawn?.start();
    },
  };
}

function lessonList({ here, wider }, unit) {
  const card = ({ href, t, why }) => el("li", null, el("a", { class: "bb-st-lesson", href }, el("strong", null, t), el("span", null, why)));
  return el("section", { class: "bb-st-lessons", "aria-labelledby": "bbStLessons" }, el("h3", { id: "bbStLessons" }, "Lessons"),
    here.length ? el("ul", null, here.map(card)) : el("p", null, `No lesson teaches this ${unit} on its own yet.`),
    wider.length > 0 && [el("h4", null, "The bigger story"), el("ul", null, wider.map(card))]);
}

/* The map, and under it every place by name: some have no room on the map, and a few can't be on it at all. */
function drawPlaces(places, map, where, open) {
  const found = places.filter((p) => p.lat !== undefined), lost = places.filter((p) => p.lat === undefined);
  const chart = found.length ? drawMap(found, map, where, open) : null;
  const chip = (p) => el("button", {
    type: "button", class: "bb-gl-chip", onclick: (e) => open(p, e.currentTarget),
    onpointerenter: () => chart?.point(p.key, true), onpointerleave: () => chart?.point(p.key, false), onfocus: () => chart?.point(p.key, true), onblur: () => chart?.point(p.key, false),
  }, p.name, " ", el("small", null, `v. ${p.verses[0]}`));
  const chips = (list) => {
    const row = el("div", { class: "bb-gl-chips" }, list.slice(0, FEW).map(chip));
    if (list.length > FEW) row.append(el("button", { type: "button", class: "bb-gl-chip bb-gl-more", onclick: (e) => {
      const rest = list.slice(FEW).map(chip);
      e.currentTarget.replaceWith(...rest);
      rest[0].focus();
    } }, `${list.length - FEW} more`));
    return row;
  };
  return {
    map: !!chart, start: () => chart?.start(), stop: () => chart?.stop(), point: chart?.point,
    nodes: [chart?.node, found.length > 0 && chips(found), lost.length > 0 && el("p", { class: "bb-st-lost" }, "Not on the map:"), lost.length > 0 && chips(lost)].filter(Boolean),
  };
}

function drawMap(places, map, where, open) {
  const shapes = el("@g", null, el("@path", { class: "bb-map-land", d: map.land }), el("@path", { class: "bb-map-river", d: map.rivers }), el("@path", { class: "bb-map-lake", d: map.lakes }));
  const pins = el("div", { class: "bb-map-pins" });
  const bar = el("i"), far = el("span"), ruler = el("div", { class: "bb-map-scale" }, far, bar);
  const button = (label, text, press) => el("button", { type: "button", "aria-label": label, title: label, onclick: press }, text);
  const closer = button("Zoom in", "+", () => zoom(1.6)), wider = button("Zoom out", "−", () => zoom(1 / 1.6));
  const frame = el("div", { class: "bb-map", role: "group", "aria-label": `Map of the places in ${where}. The same places are listed below it.` },
    el("@svg", { "aria-hidden": "true" }, shapes), pins,
    el("div", { class: "bb-map-tools" }, closer, wider, button("Show every place", "All", () => look(fit(places, size)))), ruler);
  const used = new Set(places.filter((p) => p.kind === "point").map((p) => p.how));
  const key = el("p", { class: "bb-map-key" },
    [3, 2, 1].filter((how) => used.has(how)).map((how) => el("span", null, el("i", { class: "bb-pin-dot", "data-how": how, "aria-hidden": "true" }), ["", "Possibly here", "Probably here", "Most scholars agree"][how])),
    el("span", null, "Coasts and rivers are today’s. ", map.credit));

  const ink = document.createElement("canvas").getContext("2d");
  let size = { w: 0, h: 0 }, view = null, home = true, lit = "", frameId = 0;
  const measure = (text, kind) => { ink.font = `${kind === "point" ? "600 13px" : "italic 600 13px"} ${getComputedStyle(frame).fontFamily}`; return ink.measureText(text).width; };
  const by = new Map(places.map((p) => [p.key, p]));

  function paint() {
    frameId = 0;
    if (!size.w) return;
    shapes.setAttribute("transform", `translate(${size.w / 2} ${size.h / 2}) scale(${view.k * COS / 1000} ${view.k / 1000}) translate(${-view.lon * 1000} ${view.lat * 1000})`);
    pins.replaceChildren(...layout(places, view, size, measure, [[size.w - 64, 0, size.w, 164], [0, size.h - 42, 150, size.h]]).map((n) => {
      const at = `left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px`;
      const name = n.label && el("span", { class: "bb-pin-name" }, n.label);
      if (n.guide) return el("span", { class: "bb-pin is-guide", style: at, "data-kind": n.kind, "data-side": n.side, "aria-hidden": "true" }, n.kind === "point" && el("i", { class: "bb-pin-dot" }), name);
      if (n.kind !== "point" && !name) return "";
      const all = n.keys.map((k) => by.get(k));
      return el("button", {
        type: "button", class: `bb-pin${n.keys.includes(lit) ? " is-lit" : ""}`, "data-keys": n.keys.join("|"), style: at, tabindex: "-1", "data-kind": n.kind, "data-side": n.side, "data-how": n.how,
        "aria-label": all.length > 1 ? `${all.map((p) => p.name).join(", ")}` : `${all[0].name}, ${SURE[n.how]}`, title: all.map((p) => p.name).join(", "),
        onclick: (e) => press(all, e.currentTarget),
      }, n.kind === "point" && el("i", { class: "bb-pin-dot", "data-how": n.how }), name);
    }).filter(Boolean));
    const s = scaleBar(view.k);
    bar.style.width = `${s.px}px`;
    far.textContent = `${s.miles} mi (${s.km} km)`;
    closer.disabled = view.k >= MAX;
  }
  const redraw = () => { frameId ||= requestAnimationFrame(paint); };
  function look(next, mine = true) { home = mine; view = clamp(next, size, map.box); redraw(); }
  function zoom(by, x = size.w / 2, y = size.h / 2) {
    const k = Math.min(MAX, view.k * by), shift = 1 / view.k - 1 / k; // the spot under the fingers stays put
    look({ k, lon: view.lon + (x - size.w / 2) * shift / COS, lat: view.lat - (y - size.h / 2) * shift }, false);
  }
  /* One place opens its card. Several zoom in until they part; gates and pools in one city never do, so they open the city. */
  function press(all, pin) {
    const part = all.some((p) => Math.hypot((p.lon - all[0].lon) * COS, p.lat - all[0].lat) * MAX > NEAR);
    if (part && view.k < MAX) look(fit(all, size, MAX), false); else open(all[0], pin);
  }

  const fingers = new Map();
  let moved = 0;
  frame.addEventListener("pointerdown", (e) => { if (e.button || e.target.closest(".bb-map-tools")) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; });
  frame.addEventListener("pointermove", (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = [e.clientX, e.clientY], dx = now[0] - was[0], dy = now[1] - was[1];
    if (fingers.size === 1 && moved < 5 && Math.hypot(dx, dy) < 5) return; // a press, so far
    moved += Math.hypot(dx, dy) + 5;
    frame.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, now);
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const r = frame.getBoundingClientRect(), apart = (p) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]));
      zoom(apart(now) / apart(was), (now[0] + other[0]) / 2 - r.left, (now[1] + other[1]) / 2 - r.top);
    } else look({ ...view, lon: view.lon - dx / view.k / COS, lat: view.lat + dy / view.k }, false);
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) frame.addEventListener(type, (e) => { if (type !== "pointerleave" || !frame.hasPointerCapture?.(e.pointerId)) fingers.delete(e.pointerId); });
  frame.addEventListener("click", (e) => { if (moved && !e.target.closest(".bb-map-tools")) { e.stopPropagation(); e.preventDefault(); } moved = 0; }, true);

  const watch = new ResizeObserver(() => {
    size = { w: frame.clientWidth, h: frame.clientHeight };
    if (size.w) look(home || !view ? fit(places, size) : view, home);
  });
  return {
    node: [frame, key],
    start() { size = { w: frame.clientWidth, h: frame.clientHeight }; view = clamp(fit(places, size), size, map.box); paint(); watch.observe(frame); },
    stop() { watch.disconnect(); cancelAnimationFrame(frameId); },
    point(key, on) { lit = on ? key : ""; for (const pin of pins.children) pin.classList.toggle("is-lit", !!lit && !!pin.dataset.keys?.split("|").includes(lit)); },
  };
}

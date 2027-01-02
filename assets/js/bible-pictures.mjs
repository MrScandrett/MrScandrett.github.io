// Pictures for the Bible reader: public-domain art beside the verses it shows, and the wide gallery
// that opens when one is clicked. bible-reader.mjs imports this only when pictures are turned on or
// the gallery is opened.
//
// Data: assets/data/bible/pictures.json, in Bible order. Each picture has one home verse (b, c, v) and may
// list more in `also` ([slug, chapter, verse]), such as the bronze serpent at John 3:14.

const DATA_URL = "assets/data/bible/pictures.json";
const IMG_DIR = "assets/images/bible/pictures/";

let loading = null;
/** The picture list. A failed load is forgotten, so the next chapter tries again. */
export function loadPictures() {
  loading ??= fetch(DATA_URL).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }).then((data) => data.pictures);
  loading.catch(() => { loading = null; });
  return loading;
}

/** Pictures for one chapter as [{ pic, v }], in verse order; a home verse comes before a cross-reference. */
export function picturesIn(list, slug, ch) {
  const out = [];
  for (const pic of list) {
    if (pic.b === slug && pic.c === ch) out.push({ pic, v: pic.v, home: true });
    for (const [b, c, v] of pic.also || []) if (b === slug && c === ch) out.push({ pic, v, home: false });
  }
  return out.sort((a, b) => a.v - b.v || b.home - a.home);
}

/** How a picture sits on the page: panoramas run the full width, tall ones take a narrow column. */
export function shapeOf({ w, h }) {
  const ratio = w / h;
  return ratio > 1.75 ? "wide" : ratio < 0.68 ? "tall" : "side";
}

/** Index of the centre nearest to x, in a sorted list of centres. */
export function nearest(centres, x) {
  let lo = 0, hi = centres.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (centres[mid] < x) lo = mid + 1; else hi = mid;
  }
  return lo > 0 && x - centres[lo - 1] <= centres[lo] - x ? lo - 1 : lo;
}

const creditOf = (pic) => `${pic.by}, ${pic.year}`;
const altOf = (pic) => `${pic.t.replace(/^"|"$/g, "")}. ${pic.kind} by ${pic.by}`;

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

function image(pic) {
  return el("img", { src: IMG_DIR + pic.id + ".webp", alt: altOf(pic), width: pic.w, height: pic.h, loading: "lazy", decoding: "async" });
}

/** A picture on the page, on the right unless `left`. */
export function figure({ pic }, left, refOf, onOpen) {
  return el("figure", { class: `bb-pic bb-pic--${shapeOf(pic)}${left ? " bb-pic--left" : ""}`, "data-pic": pic.id, style: `--ratio: ${(pic.w / pic.h).toFixed(4)}` },
    el("button", { type: "button", class: "bb-pic-open", "aria-label": `${pic.t}. Open in the picture gallery`, onclick: () => onOpen(pic.id) }, image(pic)),
    el("figcaption", null, el("strong", null, pic.t), ` ${refOf(pic)} · ${creditOf(pic)}`));
}

/* ── Gallery ─────────────────────────────────────────────────────── */
const DRIFT = 45; // px per second
let gallery = null;

/**
 * Open the gallery at a picture.
 * @param {string|null} id picture to start on; null starts at the first picture of the book in `slug`, or Genesis
 * @param {{ books: object[], slug?: string, refOf: Function, hrefOf: Function, verseOf: Function }} reader
 */
export async function openGallery(id, reader) {
  const list = await loadPictures();
  gallery ??= buildGallery(list, reader);
  let start = id ? list.findIndex((p) => p.id === id) : list.findIndex((p) => p.b === reader.slug);
  gallery.open(Math.max(0, start));
}

function buildGallery(list, { books, refOf, hrefOf, verseOf }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let index = -1, centres = [], playing = false, frame = 0, position = 0, last = 0, queued = false;

  const withPictures = new Set(list.map((p) => p.b));
  const jump = el("select", { class: "bb-gal-jump", "aria-label": "Jump to a book", onchange: () => go(list.findIndex((p) => p.b === jump.value), false) },
    ...books.filter((b) => withPictures.has(b.slug)).map((b) => el("option", { value: b.slug }, b.name)));
  const play = el("button", { type: "button", class: "bb-gal-btn", "aria-pressed": "false", onclick: () => setPlaying(!playing) }, "▶ Play");
  const close = el("button", { type: "button", class: "bb-gal-btn", "aria-label": "Close the gallery", onclick: () => dialog.close() }, "✕");
  const prev = el("button", { type: "button", class: "bb-gal-btn bb-gal-step", "aria-label": "Previous picture", onclick: () => go(index - 1) }, "‹");
  const next = el("button", { type: "button", class: "bb-gal-btn bb-gal-step", "aria-label": "Next picture", onclick: () => go(index + 1) }, "›");

  const slides = list.map((pic, i) => {
    const img = image(pic);
    img.style.setProperty("--ratio", (pic.w / pic.h).toFixed(4));
    return el("li", { class: "bb-gal-slide" }, el("button", { type: "button", tabindex: "-1", "aria-label": pic.t, onclick: () => go(i) }, img));
  });
  const track = el("ul", { class: "bb-gal-track", tabindex: "0", "aria-label": "Pictures in Bible order. Use the left and right arrow keys." }, ...slides);

  const title = el("h2", { class: "bb-gal-title", id: "bbGalTitle" });
  const count = el("span", { class: "bb-gal-count" });
  const verse = el("p", { class: "bb-gal-verse" });
  const read = el("a", { class: "bb-gal-btn bb-gal-read", onclick: () => dialog.close() });
  const credit = el("p", { class: "bb-gal-credit" });
  const dialog = el("dialog", { class: "bb-gal", "aria-labelledby": "bbGalTitle" },
    el("div", { class: "bb-gal-bar" }, jump, count, el("span", { class: "bb-gal-gap" }), play, close),
    track,
    el("div", { class: "bb-gal-foot" }, prev,
      el("div", { class: "bb-gal-text", "aria-live": "polite" }, title, verse, el("div", { class: "bb-gal-meta" }, read, credit)),
      next));
  document.body.append(dialog);

  const measure = () => { centres = slides.map((s) => s.offsetLeft + s.offsetWidth / 2); };
  const leftFor = (i) => centres[i] - track.clientWidth / 2;

  function show(i) {
    if (i === index) return;
    slides[index]?.classList.remove("is-on");
    index = i;
    slides[i].classList.add("is-on");
    const pic = list[i];
    title.textContent = pic.t;
    count.textContent = `${i + 1} of ${list.length}`;
    jump.value = pic.b;
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
    read.textContent = `Read ${refOf(pic)}`;
    read.href = hrefOf(pic);
    credit.replaceChildren(`${creditOf(pic)} · Public domain · `, el("a", { href: pic.src, target: "_blank", rel: "noopener" }, "Source"));
    verse.textContent = "";
    verseOf(pic).then((text) => { if (index === i && text) verse.textContent = text; }).catch(() => { /* The picture still stands without its verse. */ });
  }

  function go(i, smooth = true) {
    if (i < 0 || i >= list.length) return;
    setPlaying(false);
    // A long smooth scroll would load every picture on the way past.
    track.scrollTo({ left: leftFor(i), behavior: smooth && !calm.matches && Math.abs(i - index) < 6 ? "smooth" : "instant" });
    if (calm.matches || !smooth) show(i);
  }

  function setPlaying(on) {
    if (on === playing) return;
    playing = on;
    play.textContent = on ? "❚❚ Pause" : "▶ Play";
    play.setAttribute("aria-pressed", String(on));
    track.classList.toggle("is-playing", on);
    cancelAnimationFrame(frame);
    if (!on) return;
    position = track.scrollLeft;
    last = 0;
    frame = requestAnimationFrame(drift);
  }

  function drift(now) {
    if (last) position += (Math.min(now - last, 100) / 1000) * DRIFT;
    last = now;
    if (position >= track.scrollWidth - track.clientWidth - 1) position = 0; // round again from Genesis
    track.scrollLeft = position;
    frame = requestAnimationFrame(drift);
  }

  track.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (dialog.open) show(nearest(centres, track.scrollLeft + track.clientWidth / 2)); });
  }, { passive: true });
  // Taking hold of the strip stops the drift, so it never pulls against the reader.
  for (const type of ["pointerdown", "wheel"]) track.addEventListener(type, () => setPlaying(false), { passive: true });
  dialog.addEventListener("keydown", (e) => {
    if (e.target === jump || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    go(index + (e.key === "ArrowRight" ? 1 : -1));
  });
  dialog.addEventListener("close", () => setPlaying(false));
  addEventListener("resize", () => { if (dialog.open) { const i = index; measure(); track.scrollTo({ left: leftFor(i), behavior: "instant" }); } });

  return {
    open(i) {
      if (!dialog.open) dialog.showModal();
      measure();
      track.scrollTo({ left: leftFor(i), behavior: "instant" });
      show(i);
      track.focus({ preventScroll: true });
    },
  };
}

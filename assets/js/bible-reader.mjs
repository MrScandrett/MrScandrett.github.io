// The Bible reader (bible.html): all 66 books in four public-domain translations,
// chapter-by-chapter progress, a daily reading streak, and the homepage's verse of the day.
//
// Text: assets/data/bible/ (npm run build:bible). Progress stays in this browser:
//   bible:progress:v1      chapters read, last place, translation, days read
//   bible:pictures         "on" shows pictures beside the verses (off until chosen)
//   bible:glossary         "on" underlines names, customs and old words, each with a card (off until chosen)
//   bible:edition          the printing in use (bible-editions.mjs); reader:comfort is shared with reader.html
//   reader:pos:bible.html  mirror in the reader's shape ({ title, p, at, label }) so the
//                          library's reading shelves and My Stuff list the Bible like any book
//
// Routes: #/  ·  #/book/<slug>  ·  #/read/<slug>/<chapter>[/<verse>[-<verse>]]  ·  #/go/<reference>

import { PRINTINGS, chapterHeading, opening } from "./bible-editions.mjs";
import { isPsalms, isSingle, openUnit, partName, placeName, readNumbers, unitOf, verseName } from "./bible-refs.mjs";
import { createComfort } from "./reader-comfort.mjs";
import { createPager, firstFolio, wireTurns } from "./reader-pages.mjs";

const DATA = "assets/data/bible/";
const KEY = "bible:progress:v1";
const POS_KEY = "reader:pos:bible.html";
const VOTD_URL = "assets/data/votd.json";
// Links carry the page name so they read as page links (not dangling #anchors); same-document, no reload.
const PAGE = "bible.html";

const main = document.getElementById("bbMain");
const statusEl = document.getElementById("bbStatus");
const root = document.documentElement;

/* ── Storage ─────────────────────────────────────────────────────── */
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } },
};

function load() {
  let data = null;
  try { data = JSON.parse(store.get(KEY)); } catch { data = null; }
  if (!data || typeof data !== "object") data = {};
  return {
    v: 1,
    tr: typeof data.tr === "string" ? data.tr : "bsb",
    read: data.read && typeof data.read === "object" ? data.read : {},
    last: data.last && typeof data.last === "object" ? data.last : null,
    days: Array.isArray(data.days) ? data.days : [],
  };
}

let state = load();
let meta = null;      // books.json
let bookWiki = {};    // book-wiki.json
let books = [];
const bySlug = new Map();
const aliases = new Map();
let TOTAL = 0;

function save() {
  if (!store.set(KEY, JSON.stringify(state))) announce("Your browser could not save reading progress. Allow site storage to keep your place.");
  if (state.last) {
    const b = bySlug.get(state.last.slug);
    store.set(POS_KEY, JSON.stringify({
      title: "The Bible",
      p: Math.round((chaptersRead() / TOTAL) * 10000) / 10000,
      at: state.last.at || Date.now(),
      label: b ? placeName(b, state.last.ch) : "",
    }));
  }
}

const readSet = (slug) => new Set(state.read[slug] || []);
const isRead = (slug, ch) => (state.read[slug] || []).includes(ch);
const chaptersRead = () => Object.values(state.read).reduce((n, list) => n + list.length, 0);
const booksFinished = () => books.filter((b) => readSet(b.slug).size >= b.verses.length).length;

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function setRead(slug, ch, on) {
  const set = readSet(slug);
  if (on === set.has(ch)) return false;
  on ? set.add(ch) : set.delete(ch);
  if (set.size) state.read[slug] = [...set].sort((a, b) => a - b);
  else delete state.read[slug];
  if (on) {
    const today = dayKey();
    if (!state.days.includes(today)) state.days = [...state.days, today].slice(-400);
  }
  save();
  return true;
}

function streak() {
  const days = new Set(state.days);
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // today not read yet: yesterday keeps it alive
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ── Small DOM helper ────────────────────────────────────────────── */
const SVG_TAGS = new Set(["svg", "path", "line", "polyline", "polygon", "circle", "rect"]);

function h(tag, attrs, ...children) {
  // SVG parts need the SVG namespace, or the browser never draws them.
  const el = SVG_TAGS.has(tag) ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.setAttribute("class", v);
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") el.setAttribute("style", v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}

function announce(text) {
  statusEl.textContent = "";
  requestAnimationFrame(() => { statusEl.textContent = text; });
}

const meter = (value, label) =>
  h("span", { class: "bb-meter", role: "progressbar", "aria-label": label, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(value * 100)) },
    h("span", { style: `width:${(value * 100).toFixed(1)}%` }));

const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/* ── Text loading ────────────────────────────────────────────────── */
const textCache = new Map();
function loadBook(code, slug) {
  const key = code + "/" + slug;
  if (!textCache.has(key)) {
    const p = fetch(`${DATA}${key}.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
    p.catch(() => textCache.delete(key));
    textCache.set(key, p);
  }
  return textCache.get(key);
}

const translation = () => meta.translations.find((t) => t.code === state.tr) || meta.translations[0];

/* ── References: "John 3:16", "1 jn 4", "Ps 23", "gen" ───────────── */
const norm = (s) => String(s).toLowerCase().replace(/([a-z])\./g, "$1").replace(/[^a-z0-9: \-–]/g, " ").replace(/\s+/g, " ").trim();

function buildAliases() {
  const roman = { 1: "i", 2: "ii", 3: "iii" };
  for (const b of books) {
    for (const raw of [b.name, b.slug.replace(/-/g, " "), b.short, ...b.aliases]) {
      const k = norm(raw);
      aliases.set(k, b);
      const m = k.match(/^([123]) (.+)$/);
      if (m) { aliases.set(m[1] + m[2], b); aliases.set(roman[m[1]] + " " + m[2], b); }
    }
  }
}

function findBook(text) {
  const k = norm(text);
  if (aliases.has(k)) return aliases.get(k);
  const flat = k.replace(/ /g, "");
  const hits = books.filter((b) => norm(b.name).replace(/ /g, "").startsWith(flat));
  return hits.length === 1 ? hits[0] : null;
}

function parseRef(text) {
  const m = norm(text).match(/^((?:[123] ?)?[a-z][a-z ]*?) ?(?:(\d+)(?: ?: ?(\d+)(?: ?[-–] ?(\d+))?| ?[-–] ?(\d+))?)?$/);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  if (m[5] && !isSingle(book)) return null; // "Genesis 1-3" is more than one page can show
  return { book, ...readNumbers(book, ...[m[2], m[3], m[4], m[5]].map((n) => Number(n) || 0)) };
}

const readHref = (slug, ch, v1, v2) => `${PAGE}#/read/${slug}/${ch}` + (v1 ? `/${v1}${v2 && v2 > v1 ? "-" + v2 : ""}` : "");

/* ── Speech ──────────────────────────────────────────────────────── */
let speaking = null;
function stopSpeaking() {
  if (!speaking) return;
  speaking = null;
  window.speechSynthesis?.cancel();
  document.querySelectorAll(".bb-v.is-speaking").forEach((v) => v.classList.remove("is-speaking"));
  const btn = document.getElementById("bbListen");
  if (btn) {
    btn.setAttribute("aria-pressed", "false");
    btn.classList.remove("is-active");
    if (btn.lastChild) btn.lastChild.textContent = "Listen";
  }
  const selListen = document.getElementById("bbSelListen");
  if (selListen) {
    selListen.setAttribute("aria-pressed", "false");
    selListen.classList.remove("is-active");
    const label = selListen.querySelector(".bb-sel-btn-label");
    if (label) label.textContent = "Listen";
    const svg = selListen.querySelector("svg");
    if (svg) svg.innerHTML = '<polygon points="5 3 19 12 5 21 5 3" />';
  }
}

function speakVerses(nodes, btn) {
  if (speaking) { stopSpeaking(); return; }
  const token = {};
  speaking = token;
  btn.setAttribute("aria-pressed", "true");
  btn.classList.add("is-active");
  const selLabel = btn.querySelector?.(".bb-sel-btn-label");
  if (selLabel) {
    selLabel.textContent = "Stop";
    const svg = btn.querySelector("svg");
    if (svg) svg.innerHTML = '<rect x="6" y="6" width="12" height="12" rx="1.5" />';
  } else if (btn.lastChild) {
    btn.lastChild.textContent = "Stop";
  }
  let i = 0;
  const next = () => {
    if (speaking !== token) return;
    document.querySelectorAll(".bb-v.is-speaking").forEach((v) => v.classList.remove("is-speaking"));
    if (i >= nodes.length) { stopSpeaking(); return; }
    const node = nodes[i++];
    const text = node.querySelector(".bb-vt")?.textContent.trim();
    if (!text) { next(); return; }
    node.classList.add("is-speaking");
    if (!reveal(node)) node.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92;
    u.onend = next;
    u.onerror = () => stopSpeaking();
    window.speechSynthesis.speak(u);
  };
  next();
}

/* ── Pictures (bible-pictures.mjs, fetched only when wanted) ─────── */
const picturesOn = () => store.get("bible:pictures") === "on";
const pictureRef = (pic) => verseName(bySlug.get(pic.b), pic.c, pic.v);

async function openPictures(id) {
  try {
    const { openGallery } = await import("./bible-pictures.mjs");
    await openGallery(id, {
      books,
      slug: currentRead?.book.slug,
      refOf: pictureRef,
      hrefOf: (pic) => readHref(pic.b, pic.c, pic.v),
      verseOf: async (pic) => (await loadBook(state.tr, pic.b))[pic.c - 1]?.[pic.v - 1],
    });
  } catch {
    announce("The picture gallery couldn't load. Check your connection and try again.");
  }
}

/* This chapter's pictures. None if they're off or can't load: the text never waits on, or fails with, a picture. */
async function chapterPictures(slug, ch) {
  if (!picturesOn()) return { items: [] };
  try {
    const { loadPictures, picturesIn, figure } = await import("./bible-pictures.mjs");
    const items = picturesIn(await loadPictures(), slug, ch);
    return { items, draw: (item, left) => figure(item, left, pictureRef, openPictures) };
  } catch { return { items: [] }; }
}

function setPictures(on) {
  store.set("bible:pictures", on ? "on" : "off");
  announce(on ? "Pictures on." : "Pictures off.");
  rerenderChapter();
}

/* ── Glossary (bible-glossary.mjs, fetched only when wanted) ─────── */
const glossaryOn = () => store.get("bible:glossary") === "on";
let glossary = null; // { data, openCard } once loaded

/* Loads the glossary. Null if it's off or can't load: like the pictures, it never holds up the text. */
async function chapterGlossary() {
  if (!glossaryOn()) return null;
  try {
    const { loadGlossary, underline, openCard } = await import("./bible-glossary.mjs");
    glossary = { data: await loadGlossary(), openCard };
    return (text, where) => underline(text, glossary.data, where);
  } catch {
    announce("The glossary couldn't load. Check your connection and try again.");
    return null;
  }
}

function setGlossary(on) {
  store.set("bible:glossary", on ? "on" : "off");
  announce(on ? "Glossary on. Press an underlined word to see what it means." : "Glossary off.");
  rerenderChapter();
}

function openTerm(term) {
  const verse = term.closest(".bb-v")?.dataset.v;
  glossary?.openCard(term, glossary.data, {
    books,
    ref: verseName(currentRead.book, currentRead.ch, verse),
    hrefOf: (slug, ch, v) => readHref(slug, ch, v),
    openPicture: openPictures,
  });
}
/* ── Study (bible-study.mjs, fetched only when wanted) ───────────── */
async function openStudyPanel(b, ch, button) {
  button.setAttribute("aria-busy", "true");
  try {
    const [{ openStudy }, chapters] = await Promise.all([import("./bible-study.mjs"), loadBook(state.tr, b.slug)]);
    if (currentRead?.book !== b || currentRead.ch !== ch) return;
    await openStudy({ book: b, bookIndex: books.indexOf(b), ch, tr: state.tr, verses: chapters[ch - 1] || [], reader: { books, hrefOf: (slug, c, v) => readHref(slug, c, v), openPicture: openPictures } });
  } catch {
    announce("The Study panel couldn't load. Check your connection and try again.");
  } finally { button.removeAttribute("aria-busy"); }
}

main.addEventListener("keydown", (e) => {
  const term = (e.key === "Enter" || e.key === " ") && e.target.closest?.(".bb-term");
  if (term) { e.preventDefault(); openTerm(term); }
});

/* ── Views ───────────────────────────────────────────────────────── */
function setView(title, ...nodes) {
  stopSpeaking();
  clearSelection();
  document.title = `${title} · Mr. Scandrett's ClassroomOS`;
  main.replaceChildren(...nodes);
}

function focusHeading() {
  const heading = main.querySelector("h1, h2");
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

const glossaryIcon = () =>
  h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M5 15 9 5l4 10M6.4 11.5h5.2M4 20h16" }), h("circle", { cx: "17.5", cy: "12.5", r: "2.5" }), h("path", { d: "M20 10v5" }));

const studyIcon = () =>
  h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" }), h("circle", { cx: "12", cy: "10", r: "2.3" }));

const pictureIcon = () =>
  h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" },
    h("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }), h("circle", { cx: "9", cy: "10", r: "1.8" }), h("polyline", { points: "21 16 15.5 11 6 20" }));

/* Home: greeting + verse of the day, continue reading, stats, go-to box, the shelf of 66 books. */
function renderHome() {
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const votd = h("article", { class: "bb-card bb-votd", "aria-label": "Verse of the Day" },
    h("p", { class: "bb-kicker", text: "Verse of the Day" }),
    h("p", { class: "bb-votd-text", text: "…" }));

  setView("The Bible",
    h("section", { class: "bb-hello" },
      h("p", { class: "bb-date", text: new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) }),
      h("h1", { text: hello }),
      h("p", { class: "bb-hello-sub", text: "Welcome to Scripture reading in ClassroomOS · 66 books, 4 translations, and personal reading progress." })),
    h("div", { class: "bb-home-grid" }, votd, continueCard()),
    statsRow(),
    gotoForm(),
    h("p", { class: "bb-pic-entry" },
      h("button", { type: "button", class: "bb-btn", onclick: () => openPictures(null) }, pictureIcon(), "Picture gallery")),
    shelf("OT", "Old Testament"),
    shelf("NT", "New Testament"),
    h("p", { class: "bb-credit" },
      `Text: ${meta.translations.map((t) => `${t.name} (${t.label}, ${t.year})`).join(" · ")}. All public domain. `,
      "Your progress is saved only in this browser."));
  fillVotd(votd);
  if (restoreHomeScroll != null) { window.scrollTo(0, restoreHomeScroll); restoreHomeScroll = null; }
}

async function fillVotd(card) {
  let data = null;
  try {
    const res = await fetch(VOTD_URL, { cache: "no-store" });
    if (res.ok) data = await res.json();
  } catch { data = null; }
  if (!card.isConnected) return;
  const text = data?.text || "For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.";
  const reference = data?.reference || "John 3:16 (NIV)";
  const ref = parseRef(reference.replace(/\s*\(.*\)\s*$/, ""));
  const listen = window.speechSynthesis
    ? h("button", { type: "button", class: "bb-btn bb-btn-listen", onclick: () => {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(`${text} ${reference.replace(/\s*\(.*\)$/, "")}`), { rate: 0.9 }));
      } },
        h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "bb-icon" }, h("polygon", { points: "5 3 19 12 5 21 5 3" })),
        h("span", { text: "Listen" }))
    : null;
  card.replaceChildren(
    h("div", { class: "bb-votd-header" },
      h("span", { class: "bb-votd-badge", text: "✨ Verse of the Day" }),
      h("span", { class: "bb-votd-ref-pill", text: reference })
    ),
    h("blockquote", { class: "bb-votd-text" }, h("p", { text: `“${text}”` })),
    h("div", { class: "bb-actions" },
      ref?.ch ? h("a", { class: "bb-btn bb-primary", href: readHref(ref.book.slug, ref.ch, ref.v1, ref.v2) }, `Read ${placeName(ref.book, ref.ch)} →`) : null,
      listen),
    h("p", { class: "bb-fine", text: data?.sourceLabel ? `${data.sourceLabel} · Verse shared with the ClassroomOS home page` : "" }));
}

function nextPlace() {
  const last = state.last && bySlug.get(state.last.slug);
  if (!last) return null;
  if (!isRead(last.slug, state.last.ch)) return { book: last, ch: state.last.ch };
  return neighbor(last, state.last.ch, 1) || { book: last, ch: state.last.ch };
}

function continueCard() {
  const place = nextPlace();
  if (!place) {
    return h("article", { class: "bb-card bb-continue" },
      h("p", { class: "bb-kicker", text: "Start reading" }),
      h("h2", { text: "Where would you like to begin?" }),
      h("ul", { class: "bb-starts" },
        [["genesis", 1, "Creation, fall & Abraham's call", "Law"],
         ["mark", 1, "The earliest, fast-moving Gospel", "Gospels"],
         ["psalms", 23, "The Lord is my shepherd", "Poetry & Wisdom"],
         ["proverbs", 1, "Foundations of divine wisdom", "Poetry & Wisdom"]]
          .map(([slug, ch, note, cat]) => h("li", null,
            h("a", { href: readHref(slug, ch), "data-cat": cat, class: "bb-start-tile" },
              h("div", { class: "bb-start-info" },
                h("strong", { text: placeName(bySlug.get(slug), ch) }),
                h("span", { class: "bb-start-note", text: note })
              ),
              h("span", { class: "bb-start-cat", text: cat })
            )))));
  }
  const done = readSet(place.book.slug).size;
  const total = place.book.verses.length;
  const pct = Math.round((done / total) * 100);
  return h("article", { class: "bb-card bb-continue" },
    h("p", { class: "bb-kicker", text: "Continue reading" }),
    h("h2", { text: placeName(place.book, place.ch) }),
    h("p", { class: "bb-fine", text: isSingle(place.book) ? (done ? "Read" : "Not read yet") : `${done} of ${plural(total, unitOf(place.book))} read in ${place.book.name} (${pct}%)` }),
    meter(done / total, `${place.book.name} progress`),
    h("div", { class: "bb-actions" },
      h("a", { class: "bb-btn bb-primary", href: readHref(place.book.slug, place.ch) }, "Continue Reading →"),
      h("a", { class: "bb-btn", href: `${PAGE}#/book/${place.book.slug}` }, isSingle(place.book) ? "Book info" : `All ${unitOf(place.book)}s`)));
}

function statsRow() {
  const n = chaptersRead();
  const s = streak();
  const pct = ((n / TOTAL) * 100).toFixed(1);
  const finishedCount = booksFinished();
  
  const tile = (val, label, extra, kicker) => h("div", { class: "bb-stat" },
    kicker ? h("span", { class: "bb-stat-kicker", text: kicker }) : null,
    h("strong", { text: val }),
    h("span", { class: "bb-stat-label", text: label }),
    extra);

  return h("section", { class: "bb-stats", "aria-label": "Your reading statistics" },
    tile(n.toLocaleString(), `of ${TOTAL.toLocaleString()} chapters read (${pct}%)`, meter(n / TOTAL, "Whole Bible progress"), "Progress"),
    tile(String(finishedCount), `of ${books.length} books completed`, meter(finishedCount / books.length, "Books completed progress"), "Canon"),
    tile(s > 0 ? `🔥 ${s}` : "0", s === 1 ? "day reading streak" : "days reading streak",
      h("p", { class: "bb-fine bb-streak-sub", text: s > 0 ? "Daily reading habit active!" : "Read a chapter today to build streak" }), "Habit"));
}

function gotoForm() {
  const input = h("input", { type: "search", id: "bbGoto", placeholder: "Jump to passage (e.g. John 3:16, Romans 8, Psalm 23)…", autocomplete: "off", enterkeyhint: "go", "aria-describedby": "bbGotoMsg" });
  const msg = h("p", { class: "bb-fine", id: "bbGotoMsg", "aria-live": "polite" });
  const list = h("datalist", { id: "bbBooksList" }, books.map((b) => h("option", { value: b.name })));
  input.setAttribute("list", "bbBooksList");
  return h("form", { class: "bb-goto", role: "search", onsubmit: (e) => {
      e.preventDefault();
      const ref = parseRef(input.value);
      if (!ref) { msg.textContent = `Couldn't find "${input.value}". Try a book name, like Romans 8 or Ps 23.`; return; }
      location.hash = ref.ch ? readHref(ref.book.slug, ref.ch, ref.v1, ref.v2).split("#")[1] : `/book/${ref.book.slug}`;
    } },
    h("label", { for: "bbGoto", text: "Go to a passage" }),
    h("div", { class: "bb-goto-row" },
      h("div", { class: "bb-goto-input-wrap" },
        h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "bb-goto-icon" },
          h("circle", { cx: "11", cy: "11", r: "8" }),
          h("line", { x1: "21", y1: "21", x2: "16.65", y2: "16.65" })),
        input),
      h("button", { type: "submit", class: "bb-btn bb-primary" }, "Go →")),
    list, msg);
}

function shelf(testament, title) {
  const list = books.filter((b) => b.t === testament);
  const cats = [...new Set(list.map((b) => b.cat))];
  const done = list.reduce((n, b) => n + readSet(b.slug).size, 0);
  const total = list.reduce((n, b) => n + b.verses.length, 0);
  const pct = Math.round((done / total) * 100);
  return h("section", { class: "bb-shelf", id: `bb-${testament.toLowerCase()}`, "aria-labelledby": `bb-${testament}-h` },
    h("div", { class: "bb-shelf-head" },
      h("div", { class: "bb-shelf-title-wrap" },
        h("h2", { id: `bb-${testament}-h`, text: title }),
        h("span", { class: "bb-shelf-badge", text: `${list.length} books` })
      ),
      h("div", { class: "bb-shelf-meta" },
        h("span", { class: "bb-fine", text: `${done} of ${total} chapters read (${pct}%)` }),
        meter(done / total, `${title} progress`)
      )
    ),
    cats.map((cat) => h("div", { class: "bb-cat", "data-cat": cat },
      h("div", { class: "bb-cat-head" },
        h("span", { class: "bb-cat-dot" }),
        h("h3", { text: cat }),
        h("span", { class: "bb-cat-count", text: `${list.filter((b) => b.cat === cat).length} books` })
      ),
      h("ul", { class: "bb-tiles" }, list.filter((b) => b.cat === cat).map(tile)))));
}

/** How far through a book, or how long it is: "3/50", "50 ch", "150 psalms", "25 verses". */
const badge = (b, done) => (isSingle(b) ? (done ? "✓" : `${b.verses[0]} verses`) : done ? `${done}/${b.verses.length}` : `${b.verses.length} ${isPsalms(b) ? "psalms" : "ch"}`);

function tile(b) {
  const done = readSet(b.slug).size;
  const total = b.verses.length;
  const finished = done >= total;
  return h("li", null,
    h("a", {
      class: "bb-tile" + (finished ? " is-done" : done ? " is-started" : ""),
      href: `${PAGE}#/book/${b.slug}`,
      "data-cat": b.cat,
      "aria-label": `${b.name}, ${plural(total, unitOf(b))}${finished ? ", finished" : done ? `, ${done} read` : ""}`
    },
      h("div", { class: "bb-tile-top" },
        h("span", { class: "bb-tile-name", text: b.name }),
        finished
          ? h("span", { class: "bb-tile-badge is-done", text: "✓ Done" })
          : h("span", { class: `bb-tile-badge${done ? " is-started" : ""}`, text: badge(b, done) })
      ),
      done && !finished ? meter(done / total, `${b.name} progress`) : null
    ));
}

/* Book: biographical wiki entry, visual artifacts, progress, and every chapter as a numbered square. */
function renderBook(b) {
  const read = readSet(b.slug);
  const total = b.verses.length;
  const firstUnread = b.verses.findIndex((_, i) => !read.has(i + 1)) + 1;
  const start = firstUnread || 1;
  const label = !read.size ? `Start ${placeName(b, 1)}` : isSingle(b) ? `Read ${b.name} again` : firstUnread ? `Continue at ${unitOf(b)} ${firstUnread}` : `Read again from ${unitOf(b)} 1`;
  const info = bookWiki[b.slug] || {};

  const context = [["Author", info.author], ["Date", info.date], ["Origin", info.place], ["Audience", info.audience]]
    .filter(([, value]) => value);
  const ref = info.keyVerse && parseRef(info.keyVerse.ref);
  let keyVerse = null;
  if (ref?.v1 && ref.book.slug === b.slug) {
    const quote = h("blockquote");
    const link = h("a", { href: readHref(b.slug, ref.ch, ref.v1, ref.v2) },
      verseName(b, ref.ch, ref.v1 + (ref.v2 > ref.v1 ? "–" + ref.v2 : "")) + " · " + translation().label + " →");
    keyVerse = h("div", { class: "bb-book-keyverse" },
      h("div", { class: "bb-keyverse-header" },
        h("span", { class: "bb-keyverse-title", text: "Read in context" }), link),
      quote, info.question ? h("p", { class: "bb-question", text: info.question }) : null);
    loadBook(state.tr, b.slug).then(data => {
      const passage = data[ref.ch - 1].slice(ref.v1 - 1, ref.v2 || ref.v1).filter(Boolean).join(" ");
      if (passage) quote.append(h("p", { text: passage }));
    }).catch(() => { /* Keep the passage link available for retry. */ });
  }

  const themes = Array.isArray(info.themes) && info.themes.length
    ? h("div", { class: "bb-book-themes" },
        h("span", { class: "bb-themes-label", text: "Themes: " }),
        ...info.themes.map((t) => h("span", { class: "bb-theme-tag", text: t })))
    : null;

  const visuals = Array.isArray(info.images) && info.images.length
    ? h("aside", { class: "bb-book-visuals", "aria-label": `${b.name} visual artifacts` },
        info.images.slice(0, 2).map((img, idx) =>
          h("figure", {
            class: "bb-book-fig",
            "data-zoomable": "",
            "data-lightbox-group": `book-${b.slug}`,
            "data-full": img.full || img.src
          },
            h("div", { class: "bb-fig-img-wrap" },
              h("img", {
                src: img.src,
                alt: img.alt || img.title || `${b.name} illustration`,
                loading: idx === 0 ? "eager" : "lazy"
              }),
              h("span", { class: "bb-fig-zoom-badge", "aria-hidden": "true", text: "🔍 Enlarge" })),
            h("figcaption", null,
              img.title ? h("strong", { class: "bb-fig-title", text: img.title }) : null,
              h("span", { class: "bb-fig-desc", text: (img.title ? " " : "") + (img.caption || "") }),
              img.credit ? h("span", { class: "bb-fig-credit", text: ` · ${img.credit}` }) : null
            )
          )
        )
      )
    : null;

  const mainCol = h("div", { class: "bb-book-main" },
    h("div", { class: "bb-book-header-group" },
      h("p", { class: "bb-kicker", text: `${b.t === "OT" ? "Old" : "New"} Testament · ${b.cat}` }),
      h("h1", { text: b.name }),

      h("p", { class: "bb-book-summary", text: info.summary || b.about }),
      themes
    ),
    h("div", { class: "bb-book-status" },
      h("div", { class: "bb-actions" },
        h("a", { class: "bb-btn bb-primary", href: readHref(b.slug, start) }, label),
        read.size ? h("button", { type: "button", class: "bb-btn", onclick: () => {
          if (!confirm(`Clear your progress in ${b.name}?`)) return;
          delete state.read[b.slug];
          save();
          renderBook(b);
          announce(`Progress in ${b.name} cleared.`);
        } }, "Clear progress") : null
      ),
      h("div", { class: "bb-progress-box" },
        h("p", { class: "bb-fine", text: isSingle(b) ? (read.size ? "Read" : "Not read yet") : `${read.size} of ${plural(total, unitOf(b))} read (${Math.round((read.size / total) * 100)}%)` }),
        meter(read.size / total, `${b.name} progress`)
      )
    )
  );

  const single = total === 1;
  const compact = total <= 8 && !single;
  const chapterTitles = compact ? (info.outline || []).map(([, title]) => title) : [];
  const chapters = h("section", { class: "bb-chapters-sec" },
      h("div", { class: "bb-chapters-head" },
        h("h2", { class: "bb-sub", text: single ? "Read the book" : isPsalms(b) ? "Psalms" : "Chapters" }),
        h("span", { class: "bb-fine", text: `${single ? "" : `${plural(total, unitOf(b))} · `}${b.verses.reduce((sum, n) => sum + n, 0).toLocaleString()} verses` })
      ),
      h("ol", { class: total <= 8 ? "bb-chapters bb-short" : "bb-chapters" }, b.verses.map((count, i) => {
        const ch = i + 1;
        const done = read.has(ch);
        return h("li", null, h("a", {
          class: "bb-ch" + (done ? " is-read" : "") + (state.last?.slug === b.slug && state.last.ch === ch ? " is-last" : ""),
          href: readHref(b.slug, ch),
          "aria-label": `${partName(b, ch)}, ${chapterTitles[i] || ""} ${count} verses${done ? ", read" : ""}`,
          title: `${count} verses`,
        }, done ? h("span", { class: "bb-ch-done-icon", "aria-hidden": "true", text: "✓" }) : null, total <= 8 ? [
          h("strong", { text: chapterTitles[i] ? ch + " · " + chapterTitles[i] : partName(b, ch) }),
          h("small", { text: count + " verses" })
        ] : String(ch)));
      }))
    );
  const outline = info.outline && h("nav", { class: "bb-outline", "aria-label": b.name + " reading guide" },
    h("h2", { text: single ? "Explore by verse" : `Explore by ${unitOf(b)}` }),
    h("ol", null, info.outline.map(([from, title], i) => {
      const next = info.outline[i + 1];
      const end = next ? next[0] - 1 : single ? b.verses[0] : total;
      return h("li", null, h("a", {
        href: single ? readHref(b.slug, 1, from, end) : readHref(b.slug, from),
      }, h("span", { text: from === end ? String(from) : from + "–" + end }), title));
    })));

  mainCol.append(...[compact ? chapters : outline, keyVerse, context.length ? h("details", { class: "bb-background" },
    h("summary", { text: "Authorship, date & audience" }),
    h("dl", null, context.map(([label, value]) => [h("dt", { text: label }), h("dd", { text: value })]))) : null].filter(Boolean));

  const index = books.indexOf(b);
  const adjacent = (book, direction) => book ? h("a", { href: PAGE + "#/book/" + book.slug },
    direction < 0 ? "‹ " + book.name : book.name + " ›") : null;
  const grid = h("div", { class: `bb-book-grid${visuals ? " has-visuals" : ""}` },
    mainCol,
    visuals
  );

  setView(b.name,
    h("nav", { class: "bb-crumbs", "aria-label": "Breadcrumb" },
      h("a", { href: `${PAGE}#/` }, "All books"),
      h("span", { class: "bb-neighbors" }, adjacent(books[index - 1], -1), adjacent(books[index + 1], 1))),
    h("header", { class: "bb-book-head", "data-cat": b.cat }, grid),
    ...(compact ? [] : [chapters])
  );
  focusHeading();
}

function neighbor(b, ch, dir) {
  if (dir > 0 && ch < b.verses.length) return { book: b, ch: ch + 1 };
  if (dir < 0 && ch > 1) return { book: b, ch: ch - 1 };
  const i = books.indexOf(b) + dir;
  if (i < 0 || i >= books.length) return null;
  const nb = books[i];
  return { book: nb, ch: dir > 0 ? 1 : nb.verses.length };
}

let currentRead = null; // { book, ch } while a chapter is open

/* ── Printings: the chapter as pages that turn (reader-pages.mjs, bible-editions.mjs) ── */
const printing = () => PRINTINGS[root.dataset.readerEdition];
const sheet = (() => {
  const leaf = (side) => {
    const run = h("p", { class: "rd-run" });
    const folio = h("p", { class: "rd-folio" });
    return { run, folio, el: h("div", { class: `rd-leaf is-${side}`, "aria-hidden": "true" }, run, folio) };
  };
  const left = leaf("left"), right = leaf("right");
  const turn = (name, label, d, dir) => h("button", { type: "button", class: `rd-turn is-${name}`, "aria-label": label, title: label, onclick: () => step(dir) },
    h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d })));
  const page = h("div", { lang: "en" });
  const back = turn("back", "Previous page", "M15 5l-7 7 7 7", -1);
  const forward = turn("forward", "Next page", "M9 5l7 7-7 7", 1);
  return { book: h("div", { class: "rd-book", id: "bbBook" }, left.el, right.el, page, back, forward), page, back, forward,
    runLeft: left.run, runRight: right.run, folioLeft: left.folio, folioRight: right.folio };
})();
const leaves = createPager(sheet, {
  editions: PRINTINGS,
  open: () => !!currentRead && sheet.book.isConnected,
  leading: () => ({ 1.55: "tight", 2: "loose" })[store.get("bible:lh")] || "normal",
  onStray: () => turned(),
});
wireTurns(sheet.book, { active: () => leaves.on, step: (dir) => step(dir) });

const counted = new Map(); // pages in each chapter laid out so far, for this book, translation and page size
let pendingTurn = 0;       // set while a turn runs on into the next or previous chapter
let place = 0;             // the verse to come back to when the page is set again

/**
 * After the open page changes: its number, the corners, the progress bar, and the reader's place. Pass the verse when the
 * pages were only set again, or each change of size would slip back to the top of whatever page it landed on.
 */
function turned(verse = 0) {
  if (!leaves.on) return;
  const { book: b, ch } = currentRead;
  const key = [b.slug, state.tr, root.dataset.readerEdition, leaves.key].join();
  if (counted.key !== key) counted.clear();
  counted.key = key;
  counted.set(ch - 1, leaves.pages);
  const edition = root.dataset.readerEdition, words = isSingle(b) ? b.name : chapterHeading(edition, ch, isPsalms(b));
  const heading = edition === "gutenberg" && !isSingle(b) && !isPsalms(b) ? `${b.name} ${words}` : words;
  const one = leaves.spread === 1 && (isSingle(b) || isPsalms(b) ? words : `${b.name} · ${words}`); // a lone page names both
  leaves.label({ title: one || b.name, chapter: one || heading, folio: firstFolio(ch - 1, b.verses, counted, leaves.facing) });
  sheet.book.style.setProperty("--bk-read", ((ch - 1 + leaves.view / leaves.views) / b.verses.length).toFixed(3));
  sheet.back.disabled = !leaves.view && !neighbor(b, ch, -1);
  sheet.forward.disabled = leaves.view >= leaves.views - 1 && !neighbor(b, ch, 1);
  place = verse || firstOnPage();
  paintProgress();
}

/** The first verse that starts on the open page, or the one that fills it. */
function firstOnPage() {
  let fills = 0;
  for (const v of sheet.page.querySelectorAll(".bb-v")) {
    const [first, last] = leaves.viewsOf(v);
    if (first === leaves.view) return Number(v.dataset.v);
    if (first > leaves.view) break;
    if (last >= leaves.view) fills = Number(v.dataset.v);
  }
  return fills;
}

function turnTo(view, dir) {
  const leaving = leaves.capture();
  leaves.goTo(view);
  turned();
  leaves.play(leaving, dir);
}

/** Turns to the page a verse is on. False when the chapter isn't in pages. */
function reveal(node) {
  if (!leaves.on) return false;
  const [first, last] = leaves.viewsOf(node);
  if (leaves.view < first || leaves.view > last) turnTo(first, Math.sign(first - leaves.view));
  return true;
}

/** One page on or back, running into the next chapter at either end. */
function step(dir) {
  const view = leaves.view + dir;
  if (view >= 0 && view < leaves.views) return turnTo(view, dir);
  const { book: b, ch } = currentRead;
  const to = neighbor(b, ch, dir);
  if (!to) return;
  if (dir > 0) setRead(b.slug, ch, true);
  pendingTurn = dir;
  location.hash = readHref(to.book.slug, to.ch).split("#")[1];
}

/** Sets the open chapter's pages again at the reader's place, after the window or a text setting changes. */
function resetPages() {
  if (!leaves.on) return;
  const verse = place;
  leaves.layout();
  leaves.goTo(verse > 1 ? leaves.viewOf(document.getElementById(`v${verse}`)) : 0);
  turned(verse);
}
let resizing = 0;
window.addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(resetPages, 120); });

/** The heading and the large capital that open a chapter in print. */
function dressChapter(b, ch, blocks) {
  const key = root.dataset.readerEdition;
  const first = blocks.find((el) => el.matches(".bb-verses"))?.querySelector(".bb-v:first-child .bb-vt");
  if (first) {
    let [capital, word, rest] = opening(first.textContent);
    if (sheet.page.hasAttribute("data-first")) [, word, rest] = /^( ?\S* ?the beginning)?([\s\S]*)$/i.exec(word + rest).map((part) => part || "");
    if (capital) {
      first.replaceChildren(h("span", { class: "bb-init", "data-letter": capital.at(-1).toUpperCase(), text: capital }), h("span", { class: "bb-init-word", text: word }), rest);
      first.parentElement.classList.add("has-init");
    }
  }
  return [h("div", { class: "bb-ed-head", "aria-hidden": "true" },
    ch === 1 && h("p", { class: "bb-ed-book", text: b.name }),
    !isSingle(b) && h("p", { class: "bb-ed-chap", text: chapterHeading(key, ch, isPsalms(b)) })), ...blocks];
}

let renders = 0;

/* Chapter: the text, verse numbers, mark-as-read, previous/next. */
async function renderChapter(b, ch, v1, v2, keepVerse) {
  const tr = translation();
  const mine = ++renders;
  const paged = !!printing();
  const turn = pendingTurn;
  pendingTurn = 0;
  const leaving = turn && paged ? leaves.capture() : null; // before the old chapter goes
  currentRead = { book: b, ch };
  state.last = { slug: b.slug, ch, at: Date.now() };
  save();

  const prev = neighbor(b, ch, -1);
  const next = neighbor(b, ch, 1);
  const text = paged ? sheet.page : h("div", { lang: "en" });
  text.className = "bb-text rd-page";
  text.replaceChildren(
    h("div", { class: "bb-skel", role: "status", "aria-label": `Loading ${placeName(b, ch)}` }, ...[0, 1, 2, 3, 4, 5, 6].map(() => h("span"))));
  const listen = window.speechSynthesis
    ? h("button", {
        type: "button",
        class: "bb-btn bb-btn-listen",
        id: "bbListen",
        "aria-pressed": "false",
        title: `Listen to ${placeName(b, ch)}`,
        onclick: (e) => speakVerses([...text.querySelectorAll(".bb-v")], e.currentTarget)
      },
        h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "bb-icon" },
          h("polygon", { points: "5 3 19 12 5 21 5 3" })),
        h("span", { class: "bb-listen-text", text: "Listen" }))
    : null;
  const mark = h("button", { type: "button", class: "bb-mark", "aria-pressed": String(isRead(b.slug, ch)), onclick: () => {
      const on = !isRead(b.slug, ch);
      setRead(b.slug, ch, on);
      syncMark(mark, on, b);
      const name = placeName(b, ch);
      if (on && !isSingle(b) && readSet(b.slug).size === b.verses.length) announce(`${name} marked as read. You've finished every ${unitOf(b)}${isPsalms(b) ? "" : ` of ${b.name}`}!`);
      else announce(`${name} marked as ${on ? "read" : "unread"}.`);
    } });
  syncMark(mark, isRead(b.slug, ch), b);

  const navLink = (place, dir) => place
    ? h("a", { class: `bb-btn bb-step ${dir > 0 ? "bb-step-next" : "bb-step-prev"}`, href: readHref(place.book.slug, place.ch), rel: dir > 0 ? "next" : "prev",
        onclick: dir > 0 ? () => setRead(b.slug, ch, true) : null },
        dir < 0
          ? [h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("polyline", { points: "15 18 9 12 15 6" })), h("span", { text: placeName(place.book, place.ch) })]
          : [h("span", { text: placeName(place.book, place.ch) }), h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("polyline", { points: "9 18 15 12 9 6" }))])
    : h("span");

  const actions = h("div", { class: "bb-actions" },
    !isSingle(b) && h("a", { class: "bb-btn", href: `${PAGE}#/book/${b.slug}`, title: isPsalms(b) ? "All the psalms" : `All chapters in ${b.name}` },
      h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M4 6h16M4 12h16M4 18h7" })),
      `${isPsalms(b) ? "Psalms" : "Chapters"} (${b.verses.length})`),
    h("a", { class: "bb-btn bb-btn-ghost", href: `${PAGE}#/book/${b.slug}`, title: `About the book of ${b.name}` },
      h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("circle", { cx: "12", cy: "12", r: "10" }), h("line", { x1: "12", y1: "16", x2: "12", y2: "12" }), h("line", { x1: "12", y1: "8", x2: "12.01", y2: "8" })),
      "Book Info"),
    h("button", { type: "button", class: "bb-btn", "aria-haspopup": "dialog", title: `Lessons and a map for ${placeName(b, ch)}`, onclick: (e) => openStudyPanel(b, ch, e.currentTarget) },
      studyIcon(), "Study"),
    h("button", { type: "button", class: "bb-btn", "aria-pressed": String(picturesOn()), title: "Show pictures beside the verses", onclick: () => setPictures(!picturesOn()) },
      pictureIcon(), "Pictures"),
    h("button", { type: "button", class: "bb-btn", "aria-pressed": String(glossaryOn()), title: "Underline names, places, customs and old words you can look up", onclick: () => setGlossary(!glossaryOn()) },
      glossaryIcon(), "Glossary"),
    listen);

  setView(placeName(b, ch),
    h("nav", { class: "bb-crumbs", "aria-label": "Breadcrumb" },
      h("a", { href: `${PAGE}#/` }, "All Books"),
      h("span", { class: "bb-crumb-sep", "aria-hidden": "true", text: " › " }),
      isSingle(b) ? h("span", { class: "bb-crumb-current", text: b.name }) : [
        h("a", { href: `${PAGE}#/book/${b.slug}` }, b.name),
        h("span", { class: "bb-crumb-sep", "aria-hidden": "true", text: " › " }),
        h("span", { class: "bb-crumb-current", text: partName(b, ch) })]),
    h("header", { class: "bb-chap-head", "data-cat": b.cat },
      h("div", { class: "bb-chap-intro" },
        h("span", { class: "bb-chap-badge", "data-cat": b.cat, text: `${b.t === "OT" ? "Old Testament" : "New Testament"} · ${b.cat}` }),
        h("h1", { class: "bb-chap-title" },
          ...(isSingle(b) ? [h("span", { class: "bb-chap-book", text: b.name })]
            : isPsalms(b) ? [h("span", { class: "bb-chap-book", text: "Psalm" }), " ", h("span", { class: "bb-chap-num", text: String(ch) })]
            : [h("span", { class: "bb-chap-book", text: b.name }), h("span", { class: "bb-chap-divider", "aria-hidden": "true", text: "·" }), h("span", { class: "bb-chap-num", text: `Chapter ${ch}` })])
        )
      ),
      paged ? null : actions),
    paged ? sheet.book : text,
    h("footer", { class: "bb-chap-foot" },
      paged ? actions : null, // the page comes first
      mark,
      h("nav", { class: "bb-steps", "aria-label": "Chapters" }, navLink(prev, -1), navLink(next, 1)),
      h("p", { class: "bb-fine", text: `${tr.name} (${tr.label}) · ${tr.note}` })));
  if (!keepVerse) window.scrollTo(0, 0);
  focusHeading();
  paintPager(b, ch, prev, next);

  let chapters, pictures, underline;
  try {
    [chapters, pictures, underline] = await Promise.all([loadBook(tr.code, b.slug), chapterPictures(b.slug, ch), chapterGlossary(), paged && leaves.ready()]);
  } catch {
    if (mine !== renders || currentRead?.book !== b || currentRead.ch !== ch) return;
    text.replaceChildren(h("p", { class: "bb-error" }, `${b.name} couldn't load. Check your connection and `,
      h("button", { type: "button", class: "bb-linkbtn", onclick: () => route() }, "try again"), "."));
    return;
  }
  if (mine !== renders || currentRead?.book !== b || currentRead.ch !== ch || !text.isConnected) return;

  const verses = chapters[ch - 1] || [];
  const lines = root.dataset.bibleLayout === "lines" || (root.dataset.bibleLayout !== "flow" && (paged ? printing().lines : b.cat === "Poetry & Wisdom"));
  text.classList.toggle("bb-text--lines", lines);
  const verseNodes = verses.map((v, i) => {
    const n = i + 1;
    if (!v) {
      return h("span", { class: "bb-v bb-v--missing", id: `v${n}`, "data-v": String(n) },
        h("sup", { class: "bb-vn", text: String(n) }),
        h("span", { class: "bb-missing" }, "This verse isn't in the earliest manuscripts, so this translation leaves it out. ",
          tr.code !== "kjv" ? h("button", { type: "button", class: "bb-linkbtn", onclick: () => switchTranslation("kjv") }, "Read it in the KJV") : null),
        " ");
    }
    return h("span", { class: "bb-v", id: `v${n}`, "data-v": String(n) },
      h("sup", { class: "bb-vn", text: String(n) }),
      h("span", { class: "bb-vt", text: v }), " ");
  });
  // A picture comes just before its verse, so the paragraph breaks there and the words run on beside it.
  const blocks = [];
  let from = 0, left = true, run = Infinity; // run: letters since the last picture
  const paragraph = (to) => { if (to > from) blocks.push(h("p", { class: "bb-verses" }, verseNodes.slice(from, to))); from = Math.max(from, to); };
  for (const item of pictures.items) {
    const to = Math.min(item.v, verseNodes.length) - 1;
    for (let i = from; i < to; i++) run += verses[i]?.length || 0;
    paragraph(to);
    // Change sides only once the last picture is well past, or the words get squeezed between the two.
    if (run > 800) left = !left;
    run = 0;
    blocks.push(pictures.draw(item, left));
  }
  paragraph(verseNodes.length);
  const words = { bookIndex: books.indexOf(b), slug: b.slug, ch, tr: tr.code, verses };
  if (paged) {
    text.toggleAttribute("data-first", b === books[0] && ch === 1);
    text.toggleAttribute("data-even", ch % 2 === 0);
    text.replaceChildren(...dressChapter(b, ch, blocks));
    underline?.(text, words); // before the pages are measured
    leaves.layout();
    leaves.goTo(turn < 0 ? leaves.views - 1 : 0);
  } else {
    text.replaceChildren(...blocks);
    underline?.(text, words);
  }

  if (v1) {
    const last = Math.max(v1, v2 || v1);
    const hits = [];
    for (let n = v1; n <= last; n++) { const el = text.querySelector(`#v${n}`); if (el) hits.push(el); }
    hits.forEach((el) => el.classList.add("is-target"));
    if (hits[0]) {
      if (paged) leaves.goTo(leaves.viewOf(hits[0]));
      else if (keepVerse) hits[0].scrollIntoView({ block: "start" });
      else hits[0].scrollIntoView({ block: "center" });
      if (!keepVerse) selectVerses(b, ch, hits.map((el) => Number(el.dataset.v)));
    }
  }
  if (paged) {
    turned(v1);
    leaves.play(leaving, turn);
  }
}

function syncMark(btn, on, b) {
  btn.setAttribute("aria-pressed", String(on));
  btn.classList.toggle("is-on", on);
  btn.textContent = on ? "✓ Read · tap to undo" : `Mark ${openUnit(b)} as read`;
}

/* ── Verse selection: tap verses, then copy, link, listen, or share. ─ */
const selbar = document.getElementById("bbSelbar");
const selRef = document.getElementById("bbSelRef");
const selCount = document.getElementById("bbSelCount");
const selColors = document.getElementById("bbSelColors");
const selCopy = document.getElementById("bbSelCopy");
const selLink = document.getElementById("bbSelLink");
const selListen = document.getElementById("bbSelListen");
const selShare = document.getElementById("bbSelShare");
const selClear = document.getElementById("bbSelClear");

let selection = null; // { book, ch, verses: Set }
let lastClickedVerse = null;
let highlightColor = store.get("bible:highlight") || "gold";
root.dataset.highlight = highlightColor;

function setHighlightColor(color) {
  highlightColor = color;
  root.dataset.highlight = color;
  store.set("bible:highlight", color);
  syncColorDots();
}

function syncColorDots() {
  document.querySelectorAll("#bbSelColors .bb-color-dot").forEach((dot) => {
    const active = dot.dataset.color === highlightColor;
    dot.setAttribute("aria-checked", String(active));
  });
  document.querySelectorAll("#bbDisplay [data-hl]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.hl === highlightColor));
  });
}

function selectVerses(b, ch, list) {
  selection = { book: b, ch, verses: new Set(list) };
  paintSelection();
}

function selectionRef(useEnDash = true) {
  if (!selection) return "";
  const nums = [...selection.verses].sort((a, b) => a - b);
  const dash = useEnDash ? "–" : "-";
  const parts = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    parts.push(i === j ? `${nums[i]}` : `${nums[i]}${dash}${nums[j]}`);
    i = j;
  }
  return `${verseName(selection.book, selection.ch, parts.join(","))} (${translation().label})`;
}

function selectionUrl() {
  if (!selection || !selection.verses.size) return "";
  const nums = [...selection.verses].sort((a, b) => a - b);
  const minV = nums[0];
  const maxV = nums[nums.length - 1];
  const hash = readHref(selection.book.slug, selection.ch, minV, maxV > minV ? maxV : 0);
  return new URL(hash, location.href).href;
}

function paintSelection() {
  document.querySelectorAll(".bb-v.is-selected").forEach((v) => v.classList.remove("is-selected"));
  if (!selection || !selection.verses.size) {
    if (selbar) selbar.hidden = true;
    selection = null;
    lastClickedVerse = null;
    return;
  }
  selection.verses.forEach((n) => document.getElementById(`v${n}`)?.classList.add("is-selected"));
  if (selRef) selRef.textContent = selectionRef(true);
  if (selCount) selCount.textContent = plural(selection.verses.size, "verse");
  syncColorDots();
  if (navigator.share && selShare) {
    selShare.hidden = false;
  }
  if (!window.speechSynthesis && selListen) {
    selListen.hidden = true;
  }
  if (selbar) selbar.hidden = false;
}

function clearSelection() {
  selection = null;
  lastClickedVerse = null;
  paintSelection();
}

main.addEventListener("click", (e) => {
  // If user has actively dragged native text selection, don't trigger verse selection
  if (window.getSelection && window.getSelection().toString().trim().length > 0) return;
  const term = e.target.closest(".bb-term");
  if (term) return openTerm(term);
  const v = e.target.closest(".bb-v");
  if (!v || !currentRead || e.target.closest("button, a")) return;
  if (!selection || selection.book !== currentRead.book || selection.ch !== currentRead.ch) {
    selection = { book: currentRead.book, ch: currentRead.ch, verses: new Set() };
  }
  const n = Number(v.dataset.v);
  if (e.shiftKey && lastClickedVerse != null) {
    const start = Math.min(lastClickedVerse, n);
    const end = Math.max(lastClickedVerse, n);
    for (let i = start; i <= end; i++) {
      selection.verses.add(i);
    }
  } else {
    selection.verses.has(n) ? selection.verses.delete(n) : selection.verses.add(n);
  }
  lastClickedVerse = n;
  paintSelection();
});

selClear?.addEventListener("click", clearSelection);

selColors?.addEventListener("click", (e) => {
  const dot = e.target.closest(".bb-color-dot");
  if (!dot) return;
  setHighlightColor(dot.dataset.color);
});

function flashButton(btn, text) {
  const label = btn?.querySelector(".bb-sel-btn-label");
  if (!label) return;
  const original = label.textContent;
  btn.classList.add("is-success");
  label.textContent = text;
  setTimeout(() => {
    btn.classList.remove("is-success");
    label.textContent = original;
  }, 2000);
}

selCopy?.addEventListener("click", async () => {
  if (!selection) return;
  const text = [...selection.verses].sort((a, b) => a - b)
    .map((n) => document.querySelector(`#v${n} .bb-vt`)?.textContent.trim()).filter(Boolean).join(" ");
  const quote = `"${text}" — ${selectionRef(true)}`;
  try {
    await navigator.clipboard.writeText(quote);
    flashButton(selCopy, "Copied!");
    announce("Copied the verses and their reference.");
  } catch {
    announce("Copy isn't available here. Select the text to copy it instead.");
  }
});

selLink?.addEventListener("click", async () => {
  if (!selection) return;
  const url = selectionUrl();
  try {
    await navigator.clipboard.writeText(url);
    flashButton(selLink, "Link copied!");
    announce("Copied passage link.");
  } catch {
    announce("Link copy not supported.");
  }
});

selListen?.addEventListener("click", () => {
  if (!selection) return;
  if (speaking) {
    stopSpeaking();
    return;
  }
  const nodes = [...selection.verses].sort((a, b) => a - b)
    .map((n) => document.getElementById(`v${n}`)).filter(Boolean);
  if (nodes.length) speakVerses(nodes, selListen);
});

selShare?.addEventListener("click", async () => {
  if (!selection || !navigator.share) return;
  const text = [...selection.verses].sort((a, b) => a - b)
    .map((n) => document.querySelector(`#v${n} .bb-vt`)?.textContent.trim()).filter(Boolean).join(" ");
  const ref = selectionRef(true);
  try {
    await navigator.share({
      title: ref,
      text: `"${text}" — ${ref}`,
      url: selectionUrl(),
    });
  } catch {}
});

/* ── Router ──────────────────────────────────────────────────────── */
let restoreHomeScroll = null;
let homeScroll = 0;

function route(keepVerse) {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const rb = bySlug.get(parts[1]);
  const view = parts[0] === "read" && rb ? "read" : parts[0] === "book" && rb ? "book" : "home";
  root.dataset.view = view;
  setRefLabel(view === "read" ? placeName(rb, Math.min(Math.max(1, parseInt(parts[2], 10) || 1), rb.verses.length)) : view === "book" ? rb.name : "Books");
  const wasHome = main.querySelector(".bb-hello");
  if (wasHome) homeScroll = window.scrollY;
  if (parts[0] === "go") { // #/go/Hebrews 12:14 — used by the homepage verse of the day
    const ref = parseRef(parts.slice(1).join(" "));
    history.replaceState(null, "", ref ? (ref.ch ? readHref(ref.book.slug, ref.ch, ref.v1, ref.v2) : `${PAGE}#/book/${ref.book.slug}`) : `${PAGE}#/`);
    return route();
  }
  if (parts[0] === "book" && bySlug.has(parts[1])) { currentRead = null; return renderBook(bySlug.get(parts[1])); }
  if (parts[0] === "read" && bySlug.has(parts[1])) {
    const b = bySlug.get(parts[1]);
    const ch = Math.min(Math.max(1, parseInt(parts[2], 10) || 1), b.verses.length);
    const [v1, v2] = String(parts[3] || "").split("-").map((n) => parseInt(n, 10) || 0);
    return renderChapter(b, ch, v1, v2, keepVerse === true);
  }
  currentRead = null;
  restoreHomeScroll = homeScroll;
  renderHome();
  if (!wasHome) focusHeading();
}

window.addEventListener("hashchange", () => route());

document.addEventListener("keydown", (e) => {
  if (!currentRead || e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input, textarea, select, dialog, [contenteditable]")) return;
  if (e.key === "Escape" && selection) { clearSelection(); return; }
  if (leaves.on) {
    const back = e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
    const on = e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
    if ((!back && !on) || (e.key === " " && e.target.closest("button, a, summary, [role]"))) return;
    e.preventDefault();
    step(back ? -1 : 1);
    return;
  }
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const dir = e.key === "ArrowRight" ? 1 : -1;
  const place = neighbor(currentRead.book, currentRead.ch, dir);
  if (!place) return;
  if (dir > 0) setRead(currentRead.book.slug, currentRead.ch, true);
  location.hash = readHref(place.book.slug, place.ch).split("#")[1];
});

/* ── Translation switcher and display settings ───────────────────── */
function topVisibleVerse() {
  if (leaves.on) return place;
  for (const v of document.querySelectorAll(".bb-v")) if (v.getBoundingClientRect().bottom > 80) return Number(v.dataset.v);
  return 0;
}

/* Draw the open chapter again after a setting changes, keeping the reader's place. */
function rerenderChapter() {
  if (!currentRead) return;
  const keep = topVisibleVerse();
  renderChapter(currentRead.book, currentRead.ch, keep > 1 ? keep : 0, 0, true);
}

function switchTranslation(code) {
  if (code === state.tr) return;
  state.tr = code;
  save();
  paintTranslations();
  announce(`${translation().name} selected.`);
  if (currentRead) {
    const keep = topVisibleVerse();
    const { book, ch } = currentRead;
    const target = keep > 1 ? readHref(book.slug, ch, keep) : readHref(book.slug, ch);
    history.replaceState(null, "", target);
    renderChapter(book, ch, keep > 1 ? keep : 0, 0, true);
  } else if (main.querySelector(".bb-book-head")) route();
}

function paintTranslations() {
  const bar = document.getElementById("bbTr");
  bar.replaceChildren(...meta.translations.map((t) =>
    h("button", { type: "button", "aria-pressed": String(t.code === state.tr), title: `${t.name} (${t.year})`, onclick: () => switchTranslation(t.code) }, t.label)));
}

function initDisplay() {
  const panel = document.getElementById("bbDisplay");
  const btn = document.getElementById("bbDisplayBtn");
  const sizeOut = document.getElementById("bbSizeOut");
  const slider = document.getElementById("bbSizeRange");
  const decBtn = document.getElementById("bbSizeDec");
  const incBtn = document.getElementById("bbSizeInc");
  const focusBtn = document.getElementById("bbFocusBtn");
  let size = Math.min(200, Math.max(80, Number(store.get("bible:size")) || 100));
  let lh = store.get("bible:lh") || "1.75";
  let width = store.get("bible:width") || "40";
  const pageMode = () => root.dataset.readerMode || (matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "paper");
  const setMode = (mode) => { root.dataset.readerMode = mode; store.set("reader:mode", mode); }; // shared with reader.html
  const comfort = createComfort({
    store: { raw: (key, value) => (value === undefined ? store.get(key) : store.set(key, value)) },
    settings: panel, mode: pageMode, setMode, reading: () => !!currentRead,
    reflow: (change) => { change(); paint(); resetPages(); },
  });
  const about = document.getElementById("bbAbout");
  const words = document.getElementById("bbWords");
  document.getElementById("bbPrintings").append(...Object.entries(PRINTINGS).map(([key, p]) =>
    h("button", { type: "button", "data-edition": key, "aria-pressed": "false" }, h("span", { text: p.name }), h("small", { text: p.date }))));
  const setPrinting = (key) => {
    const keep = currentRead ? topVisibleVerse() : 0;
    if (key) {
      root.dataset.readerMode = pageMode(); // a printing has its own paper for day and night
      root.dataset.readerEdition = key;
    } else {
      delete root.dataset.readerEdition;
      if (!store.get("reader:mode")) delete root.dataset.readerMode;
    }
    store.set("bible:edition", key);
    leaves.layout();
    if (currentRead) renderChapter(currentRead.book, currentRead.ch, keep > 1 ? keep : 0, 0, true);
    announce(key ? `${PRINTINGS[key].name} printing. Turn pages with a swipe, the arrow keys or the page corners.` : "Screen reading.");
  };
  const applySize = (v) => {
    size = Math.min(200, Math.max(80, v));
    root.style.setProperty("--bb-scale", size / 100);
    store.set("bible:size", String(size));
  };
  const applyLh = (v) => { lh = v; root.style.setProperty("--bb-lh", v); store.set("bible:lh", v); };
  const applyWidth = (v) => { width = v; root.style.setProperty("--bb-measure", v + "rem"); store.set("bible:width", v); };
  const setLayout = (v) => {
    root.dataset.bibleLayout = v;
    store.set("bible:layout", v);
    rerenderChapter();
  };
  const paint = () => {
    const mode = pageMode();
    const key = printing() ? root.dataset.readerEdition : "";
    panel.querySelectorAll("[data-edition]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.edition === key)));
    panel.querySelectorAll("[data-screen-only]").forEach((el) => { el.hidden = !!key; }); // a printing brings its own type and width
    panel.querySelectorAll("[data-paper-only]").forEach((el) => { el.hidden = !key; });
    about.hidden = !key;
    about.textContent = key ? PRINTINGS[key].about : "";
    const match = key && meta.translations.find((t) => t.code === PRINTINGS[key].words);
    words.hidden = !match || match.code === state.tr;
    if (match) words.textContent = `Use its words: ${match.name}`;
    document.getElementById("bbLetters").setAttribute("aria-pressed", String(root.dataset.bibleLetters === "plain"));
    comfort.render();
    panel.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    panel.querySelectorAll("[data-layout]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.layout === root.dataset.bibleLayout)));
    panel.querySelectorAll("[data-face]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.face === (root.dataset.bibleFace || "serif"))));
    panel.querySelectorAll("[data-hl]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hl === highlightColor)));
    panel.querySelectorAll("[data-pictures]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.pictures === "on") === picturesOn())));
    panel.querySelectorAll("[data-glossary]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.glossary === "on") === glossaryOn())));
    sizeOut.textContent = size + "%";
    slider.value = size;
    panel.querySelectorAll("[data-lh]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lh === lh)));
    panel.querySelectorAll("[data-width]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.width === width)));
    focusBtn.setAttribute("aria-pressed", String(root.dataset.focus === "on"));
  };
  const closePanel = () => { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    btn.setAttribute("aria-expanded", String(!panel.hidden));
    paint();
  });
  slider.addEventListener("input", () => { applySize(Number(slider.value)); paint(); resetPages(); });
  decBtn?.addEventListener("click", () => { applySize(size - 5); paint(); resetPages(); });
  incBtn?.addEventListener("click", () => { applySize(size + 5); paint(); resetPages(); });
  document.addEventListener("click", (e) => {
    if (!panel.hidden && !e.target.closest("#bbDisplay, #bbDisplayBtn")) closePanel();
  });
  document.getElementById("bbFocusExit").addEventListener("click", () => { delete root.dataset.focus; paint(); resetPages(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { closePanel(); btn.focus(); }
    else if (e.key === "Escape" && root.dataset.focus === "on") { delete root.dataset.focus; paint(); resetPages(); }
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || comfort.press(b)) return;
    if (b.dataset.edition !== undefined) {
      if (b.dataset.edition !== (root.dataset.readerEdition || "")) setPrinting(b.dataset.edition);
    } else if (b === words) {
      switchTranslation(PRINTINGS[root.dataset.readerEdition].words);
    } else if (b.id === "bbLetters") {
      const plain = root.dataset.bibleLetters !== "plain";
      if (plain) root.dataset.bibleLetters = "plain"; else delete root.dataset.bibleLetters;
      store.set("bible:letters", plain ? "plain" : "");
      resetPages();
    } else if (b.dataset.mode) {
      setMode(b.dataset.mode);
    } else if (b.dataset.lh) {
      applyLh(b.dataset.lh);
      resetPages();
    } else if (b.dataset.width) {
      applyWidth(b.dataset.width);
    } else if (b.id === "bbFocusBtn") {
      root.dataset.focus = root.dataset.focus === "on" ? "off" : "on";
      resetPages();
      if (root.dataset.focus === "on") { closePanel(); document.getElementById("bbFocusExit").focus(); }
    } else if (b.id === "bbReset") {
      applySize(100); applyLh("1.75"); applyWidth("40");
      delete root.dataset.bibleFace;
      store.set("bible:face", "");
      setLayout("auto");
      announce("Text settings reset.");
    } else if (b.dataset.face) {
      root.dataset.bibleFace = b.dataset.face;
      store.set("bible:face", b.dataset.face);
    } else if (b.dataset.layout) {
      setLayout(b.dataset.layout);
    } else if (b.dataset.pictures) {
      setPictures(b.dataset.pictures === "on");
    } else if (b.dataset.glossary) {
      setGlossary(b.dataset.glossary === "on");
    } else if (b.id === "bbGalleryBtn") {
      closePanel();
      openPictures(null);
    } else if (b.dataset.hl) {
      setHighlightColor(b.dataset.hl);
    }
    paint();
  });
  paint();
}

/* ── Chrome: current-reference label, book/chapter picker, pager, reading progress ── */
function setRefLabel(text) {
  const el = document.getElementById("bbRefLabel");
  if (el) el.textContent = text;
}

const pager = document.getElementById("bbPager");
function paintPager(b, ch, prev, next) {
  const link = (place, dir) => place
    ? h("a", { class: `bb-pg ${dir > 0 ? "bb-pg-next" : "bb-pg-prev"}`, href: readHref(place.book.slug, place.ch), rel: dir > 0 ? "next" : "prev",
        title: placeName(place.book, place.ch), "aria-label": `${dir > 0 ? "Next" : "Previous"}: ${placeName(place.book, place.ch)}`,
        onclick: dir > 0 ? () => setRead(b.slug, ch, true) : null },
        dir < 0
          ? [h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("polyline", { points: "15 18 9 12 15 6" })), h("span", { text: "Prev" })]
          : [h("span", { text: "Next" }), h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("polyline", { points: "9 18 15 12 9 6" }))])
    : h("span", { class: "bb-pg bb-pg-off", "aria-hidden": "true" });

  const centerBtn = h("button", {
    type: "button",
    class: "bb-pg-ref",
    title: "Change book or chapter",
    onclick: openPicker
  }, placeName(b, ch));

  pager.replaceChildren(link(prev, -1), centerBtn, link(next, 1));
  paintProgress();
}

const progressBar = document.querySelector("#bbProgress span");
let progressQueued = false;
function paintProgress() {
  progressQueued = false;
  const t = main.querySelector(".bb-text");
  if (root.dataset.view !== "read" || !t) { progressBar.style.width = "0"; return; }
  const r = t.getBoundingClientRect();
  const p = leaves.on ? (leaves.view + 1) / leaves.views : (window.innerHeight - r.top) / Math.max(r.height, 1);
  progressBar.style.width = `${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`;
}

let lastScrollY = 0;
let scrollTicking = false;
window.addEventListener("scroll", () => {
  if (!scrollTicking) {
    window.requestAnimationFrame(() => {
      paintProgress();
      if (root.dataset.view === "read") {
        const curY = window.scrollY;
        const docHeight = document.documentElement.scrollHeight;
        const winHeight = window.innerHeight;
        const nearBottom = curY + winHeight >= docHeight - 160;
        if (curY > lastScrollY + 45 && curY > 150 && !nearBottom) {
          pager.classList.add("is-tucked");
        } else if (curY < lastScrollY - 20 || curY < 100 || nearBottom) {
          pager.classList.remove("is-tucked");
        }
        lastScrollY = curY;
      }
      scrollTicking = false;
    });
    scrollTicking = true;
  }
}, { passive: true });

if (window.ResizeObserver) new ResizeObserver(paintProgress).observe(main);

const picker = document.getElementById("bbPicker");
const pickBody = document.getElementById("bbPickBody");
const pickTabs = document.getElementById("bbPickTabs");
const pickMsg = document.getElementById("bbPickMsg");
const pickInput = document.getElementById("bbPickInput");
let pickT = "OT";

function pickBooks(filterList) {
  pickTabs.hidden = false;
  const otCount = books.filter((b) => b.t === "OT").length;
  const ntCount = books.filter((b) => b.t === "NT").length;
  pickTabs.querySelectorAll("[data-t]").forEach((b) => {
    const isOT = b.dataset.t === "OT";
    b.setAttribute("aria-pressed", String(b.dataset.t === pickT));
    b.textContent = isOT ? `Old Testament (${otCount})` : `New Testament (${ntCount})`;
  });
  const list = filterList || books.filter((b) => b.t === pickT);
  pickBody.replaceChildren(h("ul", { class: "bb-pick-books" }, list.map((b) => {
    const done = readSet(b.slug).size;
    return h("li", null, h("button", { type: "button", class: "bb-pick-book", "data-cat": b.cat, onclick: () => pickBook(b) },
      h("span", { class: "bb-pick-name", text: b.name }),
      h("small", { class: "bb-pick-badge", text: badge(b, done) })));
  })));
}

function handlePickFilter() {
  const raw = pickInput.value.trim();
  const q = norm(raw);
  if (!q) {
    pickMsg.textContent = "";
    if (currentRead && pickTabs.hidden) pickChapters(currentRead.book);
    else pickBooks();
    return;
  }
  pickTabs.hidden = true;
  const ref = parseRef(raw);
  const hits = books.filter((b) => {
    return norm(b.name).includes(q) ||
           norm(b.short).includes(q) ||
           norm(b.slug).includes(q) ||
           b.aliases.some((a) => norm(a).includes(q));
  });

  const nodes = [];
  if (ref && ref.ch) {
    nodes.push(h("div", { class: "bb-pick-direct" },
      h("button", {
        type: "button",
        class: "bb-btn bb-primary bb-pick-jump",
        onclick: () => {
          picker.close();
          location.hash = readHref(ref.book.slug, ref.ch, ref.v1, ref.v2).split("#")[1];
        }
      },
        h("span", { text: `Go directly to ${ref.v1 ? verseName(ref.book, ref.ch, ref.v1 + (ref.v2 ? "–" + ref.v2 : "")) : placeName(ref.book, ref.ch)}` }),
        h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, h("polyline", { points: "9 18 15 12 9 6" }))
      )
    ));
  }

  if (hits.length === 0 && (!ref || !ref.ch)) {
    pickBody.replaceChildren(h("p", { class: "bb-fine bb-pick-empty", text: `No books found matching "${raw}". Try a book name like Genesis, John 3:16, or Ps 23.` }));
    return;
  }

  const bookList = h("ul", { class: "bb-pick-books bb-pick-books--search" }, hits.map((b) => {
    const done = readSet(b.slug).size;
    return h("li", null, h("button", {
      type: "button",
      class: "bb-pick-book",
      "data-cat": b.cat,
      onclick: () => pickBook(b)
    },
      h("span", { class: "bb-pick-info" },
        h("span", { class: "bb-pick-name", text: b.name }),
        h("span", { class: "bb-pick-testament", text: `${b.t === "OT" ? "Old Testament" : "New Testament"} · ${b.cat}` })
      ),
      h("small", { class: "bb-pick-badge", text: badge(b, done) })
    ));
  }));

  pickBody.replaceChildren(...nodes, bookList);
}

/** A book's chapters, or straight to the text when there is only one. */
function pickBook(b) {
  if (!isSingle(b)) { pickChapters(b); return; }
  picker.close();
  location.hash = readHref(b.slug, 1).split("#")[1];
}

function pickChapters(b) {
  pickTabs.hidden = true;
  const read = readSet(b.slug);
  const back = h("button", { type: "button", class: "bb-linkbtn bb-pick-back", onclick: () => { pickT = b.t; pickBooks(); } }, "‹ All books");
  pickBody.replaceChildren(back,
    h("h3", { class: "bb-pick-title", text: b.name }),
    h("ol", { class: "bb-chapters" }, b.verses.map((_, i) => h("li", null, h("a", {
      class: "bb-ch" + (read.has(i + 1) ? " is-read" : "") + (currentRead?.book === b && currentRead.ch === i + 1 ? " is-last" : ""),
      href: readHref(b.slug, i + 1), "aria-label": `${partName(b, i + 1)}${read.has(i + 1) ? ", read" : ""}`,
      onclick: () => picker.close(),
    }, String(i + 1))))));
  pickBody.querySelector(".bb-ch.is-last, .bb-ch")?.scrollIntoView({ block: "nearest" });
}

function openPicker() {
  pickMsg.textContent = "";
  pickInput.value = "";
  if (currentRead && !isSingle(currentRead.book)) pickChapters(currentRead.book); else pickBooks();
  if (picker.showModal) picker.showModal(); else picker.setAttribute("open", "");
}
document.getElementById("bbPickBtn").addEventListener("click", openPicker);
document.getElementById("bbPickClose").addEventListener("click", () => picker.close());
picker.addEventListener("click", (e) => { if (e.target === picker) picker.close(); });
pickTabs.addEventListener("click", (e) => {
  const b = e.target.closest("[data-t]");
  if (b) { pickT = b.dataset.t; pickBooks(); }
});
pickInput.addEventListener("input", handlePickFilter);
document.getElementById("bbPickSearch").addEventListener("submit", (e) => {
  e.preventDefault();
  const ref = parseRef(pickInput.value);
  if (!ref) { pickMsg.textContent = `Couldn't find "${pickInput.value}". Try a book name, like Romans 8 or Ps 23.`; return; }
  picker.close();
  location.hash = ref.ch ? readHref(ref.book.slug, ref.ch, ref.v1, ref.v2).split("#")[1] : `/book/${ref.book.slug}`;
});

/* ── Start ───────────────────────────────────────────────────────── */
async function start() {
  try {
    const res = await fetch(DATA + "books.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    meta = await res.json();
  } catch {
    main.replaceChildren(h("p", { class: "bb-error", text: "The Bible couldn't load. Check your connection and reload the page." }));
    return;
  }
  try {
    const wikiRes = await fetch(DATA + "book-wiki.json");
    if (wikiRes.ok) bookWiki = await wikiRes.json();
  } catch {
    bookWiki = {};
  }
  books = meta.books;
  books.forEach((b) => bySlug.set(b.slug, b));
  TOTAL = books.reduce((n, b) => n + b.verses.length, 0);
  if (!meta.translations.some((t) => t.code === state.tr)) state.tr = meta.translations[0].code;
  // Drop anything that no longer matches the canon (renamed slug, out-of-range chapter).
  for (const slug of Object.keys(state.read)) {
    const b = bySlug.get(slug);
    if (!b) { delete state.read[slug]; continue; }
    state.read[slug] = state.read[slug].filter((n) => Number.isInteger(n) && n >= 1 && n <= b.verses.length);
  }
  buildAliases();
  paintTranslations();
  initDisplay();
  route();
}

start();

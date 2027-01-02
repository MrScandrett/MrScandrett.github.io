// The Bible reader's glossary: underlines the people, places, customs and old words in a chapter, and opens a
// short card about each one. bible-reader.mjs imports this only when the glossary is on.
//
// Data, both in assets/data/bible/:
//   glossary.json  written by hand: `terms` (customs, objects, old words), `people` (hand-written lines for the
//                  names below), `pics` (pictures that aren't in the reader's gallery)
//   names.json     built by scripts/build/build-bible-names.mjs: 4,000 names with family, place and verses
//
// The functions down to "The page" are pure, and tests/bible-glossary.test.mjs runs them on every chapter.

import { verseName } from "./bible-refs.mjs";

const DATA = "assets/data/bible/";
const GAP = 10; // verses before a word is underlined again

/* ── Data ────────────────────────────────────────────────────────── */
let loading = null;
const json = async (file) => {
  const r = await fetch(DATA + file);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

/** The glossary, ready to search. A failed load is forgotten, so the next chapter tries again. */
export function loadGlossary() {
  loading ??= Promise.all([json("glossary.json"), json("names.json")]).then(([g, n]) => prepare(g, n));
  loading.catch(() => { loading = null; });
  return loading;
}

const WORD = "\\wÀ-ɏ"; // the letters these translations use; \p{L} is far slower to search with

/** A word pattern from glossary.json. All lower case matches any case; a capital asks for that exact spelling. */
export function termPattern(words) {
  const part = (w) => {
    const bare = w.replace(/\(\?[:=!]|\\[a-z]/g, "");
    return { w, exact: /\p{Lu}/u.test(bare) };
  };
  const join = (list) => [...list].sort((a, b) => b.w.length - a.w.length).map((p) => p.w).join("|");
  const parts = words.map(part);
  const build = (list, flags) => list.length ? new RegExp(`(?<![${WORD}])(?:${join(list)})(?![${WORD}])`, flags) : null;
  return [build(parts.filter((p) => p.exact), "g"), build(parts.filter((p) => !p.exact), "gi")].filter(Boolean);
}

/** "0 4:25,26 5:3|12 1:1" → [[0, 4, 25], [0, 4, 26], [0, 5, 3], [12, 1, 1]] */
export function unpackRefs(r) {
  const out = [];
  for (const part of r.split("|")) {
    const [b, ...chs] = part.split(" ");
    for (const item of chs) {
      const [c, vs] = item.split(":");
      for (const v of vs.split(",")) out.push([Number(b), Number(c), Number(v)]);
    }
  }
  return out;
}

export function prepare(glossary, names) {
  const byChapter = new Map(); // "book chapter" → [{ id, verses:Set }]
  for (const [id, e] of Object.entries(names.names)) {
    for (const part of e.r.split("|")) {
      const [b, ...chs] = part.split(" ");
      for (const item of chs) {
        const [c, vs] = item.split(":");
        const key = `${b} ${c}`;
        if (!byChapter.has(key)) byChapter.set(key, []);
        byChapter.get(key).push({ id, verses: new Set(vs.split(",").map(Number)) });
      }
    }
  }
  return {
    names: names.names, credit: names.credit, pics: glossary.pics, byChapter,
    terms: new Map(glossary.terms.map((t) => [t.id, t])),
    people: new Map(glossary.people.map((p) => [p.of, p])),
    patterns: new Map(),
  };
}

const inScope = (list, slug, ch) => list.some((s) => s === slug || s === `${slug} ${ch}`);

/** The hand-written entries that come up in this chapter of this translation. `all` is its whole text. */
export function termsFor(g, slug, ch, tr, all) {
  const out = [];
  for (const t of g.terms.values()) {
    if (t.tr && !t.tr.includes(tr)) continue;
    if (t.in && !inScope(t.in, slug, ch)) continue;
    if (t.not && inScope(t.not, slug, ch)) continue;
    if (!g.patterns.has(t.id)) g.patterns.set(t.id, termPattern(t.w));
    const res = g.patterns.get(t.id).filter((re) => { re.lastIndex = 0; return re.test(all); });
    if (res.length) out.push({ id: t.id, res });
  }
  return out;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const AT = /(?:^|\s)(?:to|in|at|from|into|toward|towards|by|near|through|throughout|around|outside|(?:land|city|cities|king|kings|way|people|men|region|wilderness|valley|gate|gates) of)\s+$/i;

/** Every spelling of the names a verse can hold, longest first. */
function formsOf(g, ids) {
  const forms = new Map();
  for (const id of ids) {
    const e = g.names[id];
    for (const f of e.f || [e.n]) if (f) (forms.get(f) || forms.set(f, []).get(f)).push({ id });
    for (const f of e.g || []) (forms.get(f) || forms.set(f, []).get(f)).push({ id, group: true });
  }
  return [...forms].sort((a, b) => b[0].length - a[0].length);
}

/**
 * The words to underline in one verse, in order and never overlapping.
 * @returns {{ start: number, end: number, key: string, group?: boolean, also?: string[] }[]}
 */
export function matchVerse(g, text, terms, ids) {
  const taken = [];
  const free = (s, e) => !taken.some((m) => s < m.end && e > m.start);
  // Hand-written phrases first, the longest winning, so "Oaks of Mamre" isn't read as the man Mamre.
  const found = [];
  for (const { id, res } of terms) {
    for (const re of res) {
      re.lastIndex = 0;
      for (let m; (m = re.exec(text));) { if (m[0]) found.push({ start: m.index, end: m.index + m[0].length, key: `t:${id}` }); else re.lastIndex++; }
    }
  }
  found.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  for (const m of found) if (free(m.start, m.end)) taken.push(m);

  const named = new Set(); // "Mary Magdalene and Mary": the second Mary is somebody else
  for (const [form, all] of formsOf(g, ids)) {
    const left = all.filter((o) => !named.has(o.id));
    const owners = left.length ? left : all;
    const plural = owners.some((o) => o.group) ? "s?" : "";
    const re = new RegExp(`(?<![${WORD}]|[${WORD}]-)(?:(?:Mount|Mt\\.) )?${esc(form)}${plural}(?![${WORD}]|-[${WORD}])`, "g");
    const hits = [...text.matchAll(re)].filter((m) => free(m.index, m.index + m[0].length));
    const mine = hits.map((m, i) => ({ start: m.index, end: m.index + m[0].length, ...pickOwner(g, owners, text.slice(0, m.index), i) }));
    for (const m of mine) { taken.push(m); named.add(m.key.slice(2)); }
  }
  // "Pontius" and "Pilate" side by side are one man.
  return taken.sort((a, b) => a.start - b.start).reduce((out, m) => {
    const before = out.at(-1);
    if (before?.key === m.key && text.slice(before.end, m.start) === " ") before.end = m.end; else out.push(m);
    return out;
  }, []);
}

/* Two or more with one name in one verse ("Haran died … they came to Haran"): a word like "to" or "in" before it
   asks for the place. Otherwise they go in the order given, and the card names the others. */
function pickOwner(g, owners, before, i) {
  const whole = (list, n) => {
    const o = list[Math.min(n, list.length - 1)];
    return { key: `n:${o.id}`, ...(o.group && { group: true }), ...(list.length > 1 && { also: list.filter((x) => x !== o).map((x) => x.id) }) };
  };
  if (owners.length === 1) return whole(owners, 0);
  const places = owners.filter((o) => g.names[o.id].s === "p"), others = owners.filter((o) => g.names[o.id].s !== "p");
  if (places.length && others.length) return whole(AT.test(before) ? places : others, i);
  return whole(owners, i);
}

/** Matches for a chapter: one list for each verse. A word is underlined once, then again after a gap. */
export function matchChapter(g, bookIndex, slug, ch, tr, verses) {
  const terms = termsFor(g, slug, ch, tr, verses.join("\n"));
  const here = g.byChapter.get(`${bookIndex} ${ch}`) || [];
  const last = new Map();
  return verses.map((text, i) => {
    if (!text) return [];
    const n = i + 1;
    const ids = here.filter((x) => x.verses.has(n)).map((x) => x.id);
    return matchVerse(g, text, terms, ids).filter((m) => {
      const again = m.key[0] === "n" ? `${m.key} ${text.slice(m.start, m.end)}` : m.key; // Abram, then Abraham: one man, two names
      if (n - (last.get(again) ?? -Infinity) < GAP) return false;
      last.set(again, n);
      return true;
    });
  });
}

/* ── What a card says ────────────────────────────────────────────── */
const KIND = { m: "Person", f: "Person", p: "Place", g: "People", o: "Name" };
const cap = (s) => s && s[0].toUpperCase() + s.slice(1);
const an = (s) => `${/^[aeiou]/i.test(s) ? "an" : "a"} ${s}`;

export function titleOf(g, id) {
  return g.people.get(id)?.t || g.names[id].n;
}

/** Where a place is today, as sure or unsure as scholars are. */
export function whereLine({ how, at }) {
  if (how === undefined) return "";
  if (!how) return "Nobody knows today exactly where it was.";
  if (!at) return how === 3 ? "" : "Scholars aren’t sure exactly where it was."; // no "at": the modern name is the same
  const spot = /^(?:in|within|along|about|near|on|at|between|east|west|north|south) /.test(at) ? at : /^another name for /.test(at) ? `at ${at.slice(17)}` : `at ${at}`;
  if (/^another name for /.test(at)) return how === 3 ? `It is another name for ${at.slice(17)}.` : `It may be another name for ${at.slice(17)}.`;
  if (how === 3) return `Most scholars place it ${spot}.`;
  if (how === 2) return `It was probably ${spot}.`;
  return `It was possibly ${spot}, but scholars disagree.`;
}

const ROLE = { Levite: "a Levite, from the tribe that served in the temple", "High Priest": "a high priest", Pharaoh: "a pharaoh, a king of Egypt", Emperor: "a Roman emperor", Giant: "a giant", Prophetess: "a prophet" };

/** A first line for a name nobody has written about by hand, from what the Bible records. */
export function autoLine(g, id) {
  const e = g.names[id];
  const count = unpackRefs(e.r).length;
  if (e.s === "p") return `${cap(an(e.ty || "place"))} named in the Bible${count > 1 ? ` in ${count} verses` : " only once"}.`;
  if (e.s === "g") return `A people or family group named in the Bible${count > 1 ? ` in ${count} verses` : " only once"}.`;
  if (e.s === "o") return `${e.d}.`;
  const who = e.d ? ROLE[e.d] || an(/^[A-Z][a-z]+(?:ite|an|ian)$/.test(e.d) ? e.d : e.d.toLowerCase()) : e.s === "f" ? "a woman" : "a man";
  const tribe = e.tr && e.d !== "Levite" ? ` of the tribe of ${e.tr}` : "";
  const family = ["fa", "mo", "sp", "ch", "si"].some((k) => e[k]?.length);
  const first = `${cap(who)}${tribe}, named in ${count === 1 ? "one verse" : `${count} verses`}.`;
  return count > 2 ? first : `${first} ${family ? "The Bible tells us the family, and little more." : "The Bible tells us nothing more."}`;
}

/** Google's AI Mode, asked about this entry where it is being read. */
export function askUrl(name, kind, ref, custom) {
  const q = custom || (kind === "Person" ? `Who was ${name} in the Bible (${ref})? What is known about this person from the Bible and history?`
    : kind === "Place" ? `Where was ${name} in the Bible (${ref})? What is its history, archaeology and location today?`
    : `${name} in ${ref}, Bible: meaning, history and archaeology`);
  return `https://www.google.com/search?udm=50&q=${encodeURIComponent(q)}`;
}

/* Whether a name as printed is plainly the card's own name, whatever its spelling ("Iaphet", "Arphaxad"). */
export function alike(said, title) {
  const flat = (s) => s.toLowerCase().replace(/^mount /, "").replace(/[^a-z]/g, "").replace(/^i(?=[aeiou])/, "j").replace(/^v/, "u");
  const a = flat(said);
  return title.split(/[ (),]+/).some((w) => w && (flat(w).slice(0, 2) === a.slice(0, 2))) || flat(title).includes(a);
}

/** Everything the card for a key shows. `said` is the word as this verse prints it. */
export function entryFor(g, key, { group, also, said } = {}) {
  const id = key.slice(2);
  if (key[0] === "t") {
    const t = g.terms.get(id);
    return { key, title: t.t, kind: t.k, text: t.d, pic: t.pic, ask: t.q, family: [], refs: [] };
  }
  const e = g.names[id], own = g.people.get(id);
  const family = own?.rel === 0 ? [] : [
    ["Father", e.fa], ["Mother", e.mo], [e.s === "f" ? "Husband" : "Wife", e.sp, "Wives"], ["Children", e.ch], ["Brothers and sisters", e.si],
  ].filter(([, ids]) => ids?.length).map(([label, ids, many]) => ({ label: ids.length > 1 && many ? many : label, ids }));
  return {
    key, title: titleOf(g, id), kind: KIND[e.s], text: own?.d || autoLine(g, id), pic: own?.pic, ask: own?.q,
    lead: group && e.s !== "g" ? `The people of ${e.n}.` : said && !alike(said, titleOf(g, id)) ? `“${said}” is another name for ${titleOf(g, id).replace(/ \(.*/, "")}.` : "",
    where: e.s === "p" ? whereLine(e) : "", map: e.s === "p" && e.how ? e.ll : "",
    family, refs: unpackRefs(e.r), also: (also || []).filter((x) => x !== id), named: true,
  };
}

/* ── The page ────────────────────────────────────────────────────── */
const el = (tag, attrs, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false && c !== ""));
  return node;
};

/* Wraps letters start–end of a verse. The letters stay exactly as they were: copying and listening read them. */
function wrap(host, { start, end, ...m }) {
  const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let at = 0, open = false;
  for (let node; (node = walk.nextNode()); at += node.length) {
    // At the edge of a printed capital, take its whole element rather than leave it behind empty.
    if (!open && start < at + node.length) {
      if (start === at && node.parentNode !== host) range.setStartBefore(node.parentNode); else range.setStart(node, start - at);
      open = true;
    }
    if (open && end <= at + node.length) {
      if (end === at + node.length && node.parentNode !== host) range.setEndAfter(node.parentNode); else range.setEnd(node, end - at);
      break;
    }
  }
  const span = el("span", { class: "bb-term", role: "button", tabindex: "0", "aria-haspopup": "dialog", "data-key": m.key, "data-group": !!m.group, "data-also": m.also?.join(" ") });
  span.append(range.extractContents());
  range.insertNode(span);
}

/** Underlines a chapter's words. `verses` are the texts, `text` the element that holds them. */
export function underline(text, g, { bookIndex, slug, ch, tr, verses }) {
  matchChapter(g, bookIndex, slug, ch, tr, verses).forEach((list, i) => {
    const host = list.length && text.querySelector(`#v${i + 1} .bb-vt`);
    if (host) for (const m of [...list].reverse()) wrap(host, m);
  });
}

/* ── The card ────────────────────────────────────────────────────── */
const PIC_DIR = "assets/images/bible/pictures/";
const FEW = 8, VERSES = 12;
let card = null;

/**
 * Opens the card for an underlined word.
 * @param {HTMLElement} term the word pressed
 * @param {object} g the glossary from loadGlossary()
 * @param {{ ref: string, books: object[], hrefOf: Function, openPicture: Function }} reader
 */
export function openCard(term, g, reader) {
  openEntry(term.dataset.key, term, g, reader, { group: term.hasAttribute("data-group"), also: term.dataset.also?.split(" "), said: term.textContent });
}

/** Opens the card for any entry, beside `from`: the Study panel's pins and chips use it. */
export function openEntry(key, from, g, reader, how) {
  card ??= buildCard();
  card.open(key, from, g, reader, how);
}

function buildCard() {
  const back = el("button", { type: "button", class: "bb-gl-btn", hidden: true, onclick: () => { trail.pop(); show(trail.at(-1)); } }, "‹ Back");
  const close = el("button", { type: "button", class: "bb-gl-btn bb-gl-close", "aria-label": "Close", onclick: () => box.close() }, "✕");
  const body = el("div", { class: "bb-gl-body" });
  const box = el("dialog", { class: "bb-gl", "aria-labelledby": "bbGlTitle" }, el("div", { class: "bb-gl-bar" }, back, close), body);
  document.body.append(box);
  let g, reader, from, trail = [];

  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { from?.classList.remove("is-open"); if (from?.isConnected) from.focus({ preventScroll: true }); });

  const chip = (id, label) => el("button", { type: "button", class: "bb-gl-chip", onclick: () => { trail.push(entryFor(g, `n:${id}`)); show(trail.at(-1)); } }, label || titleOf(g, id));

  function chips(ids) {
    const row = el("span", { class: "bb-gl-chips" }, ids.slice(0, FEW).map((id) => chip(id)));
    if (ids.length > FEW) row.append(el("button", { type: "button", class: "bb-gl-chip bb-gl-more", onclick: (e) => {
      const rest = ids.slice(FEW).map((id) => chip(id));
      e.currentTarget.replaceWith(...rest);
      rest[0].focus();
    } }, `${ids.length - FEW} more`));
    return row;
  }

  function verseLinks(refs) {
    const link = ([b, c, v]) => el("a", { href: reader.hrefOf(reader.books[b].slug, c, v), onclick: () => box.close() }, verseName(reader.books[b], c, v, reader.books[b].short));
    return el("p", { class: "bb-gl-verses" }, el("strong", null, refs.length > VERSES ? "In the Bible, for example: " : "In the Bible: "),
      refs.slice(0, VERSES).flatMap((r, i) => (i ? [", ", link(r)] : [link(r)])), refs.length > VERSES ? `, and ${refs.length - VERSES} more` : "");
  }

  async function picture(key) {
    const p = g.pics[key];
    if (p) {
      return el("figure", { class: "bb-gl-pic" },
        el("img", { src: p.src, alt: p.alt, width: p.w, height: p.h, decoding: "async" }),
        el("figcaption", null, p.cap, " ", el("a", { href: p.url, target: "_blank", rel: "noopener" }, `${p.by}, ${p.lic}`)));
    }
    const { loadPictures } = await import("./bible-pictures.mjs");
    const art = (await loadPictures()).find((x) => x.id === key);
    return art && el("figure", { class: "bb-gl-pic" },
      el("button", { type: "button", class: "bb-gl-open", "aria-label": `${art.t}. Open in the picture gallery`, onclick: () => { box.close(); reader.openPicture(art.id); } },
        el("img", { src: `${PIC_DIR}${art.id}.webp`, alt: `${art.t}. ${art.kind} by ${art.by}`, width: art.w, height: art.h, decoding: "async" })),
      el("figcaption", null, `${art.t}. ${art.by}, ${art.year}`));
  }

  function show(entry) {
    back.hidden = trail.length < 2;
    const pic = entry.pic && el("div", { class: "bb-gl-picslot" });
    body.replaceChildren(...[
      el("p", { class: "bb-gl-kind" }, entry.kind),
      el("h2", { id: "bbGlTitle", tabindex: "-1" }, entry.title),
      entry.lead && el("p", null, entry.lead),
      el("p", { class: "bb-gl-text" }, entry.text),
      entry.where && el("p", null, entry.where, entry.map && " ", entry.map && el("a", { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(entry.map)}`, target: "_blank", rel: "noopener" }, "See it on a map ↗")),
      pic,
      el("a", { class: "bb-gl-ask", href: askUrl(entry.title, entry.kind, reader.ref, entry.ask), target: "_blank", rel: "noopener" }, "Ask Google AI Mode ↗"),
      entry.family.length > 0 && el("dl", { class: "bb-gl-family" }, entry.family.flatMap(({ label, ids }) => [el("dt", null, label), el("dd", null, chips(ids))])),
      entry.also?.length > 0 && el("p", { class: "bb-gl-also" }, "This verse also has another with this name: ", chips(entry.also)),
      entry.refs.length > 0 && verseLinks(entry.refs),
      entry.named && el("p", { class: "bb-gl-credit" }, g.credit),
    ].filter(Boolean));
    body.scrollTop = 0;
    place();
    body.querySelector("h2").focus({ preventScroll: true });
    if (pic) picture(entry.pic).then((fig) => { if (fig && pic.isConnected) { pic.replaceWith(fig); place(); } else pic.remove(); }, () => pic.remove());
  }

  /* Beside the word on a wide screen, and never over it. Small screens use a sheet at the bottom (CSS). */
  function place() {
    if (!box.open || !from || matchMedia("(max-width: 640px)").matches) { box.style.cssText = ""; return; }
    const word = from.getClientRects()[0] || from.getBoundingClientRect();
    const gap = 10, high = innerHeight, below = high - word.bottom - gap * 2, above = word.top - gap * 2;
    const down = below >= Math.min(box.scrollHeight, 420) || below >= above;
    box.style.cssText = `left:${Math.max(gap, Math.min(word.left - 20, innerWidth - box.offsetWidth - gap))}px;max-height:${Math.max(220, down ? below : above)}px;` +
      (down ? `top:${Math.min(word.bottom + gap, high - 230)}px` : `bottom:${Math.min(high - word.top + gap, high - 230)}px`);
  }
  addEventListener("resize", place);

  return {
    open(key, term, glossary, r, how) {
      g = glossary; reader = r; from = term;
      term.classList.add("is-open");
      trail = [entryFor(g, key, how)];
      if (!box.open) box.showModal();
      show(trail[0]);
    },
  };
}

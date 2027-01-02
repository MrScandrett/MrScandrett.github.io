// The Bible reader's glossary: the hand-written entries hold together, and every name in the family lists has a card.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { askUrl, autoLine, entryFor, matchChapter, matchVerse, prepare, termPattern, termsFor, unpackRefs, whereLine } from "../assets/js/bible-glossary.mjs";

const root = new URL("../", import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const glossary = json("assets/data/bible/glossary.json");
const { translations, books } = json("assets/data/bible/books.json");
const names = json("assets/data/bible/names.json");
const g = prepare(glossary, names);
const art = new Set(json("assets/data/bible/pictures.json").pictures.map((p) => p.id));
const cache = new Map();
const text = (tr, slug) => cache.get(tr + slug) || cache.set(tr + slug, json(`assets/data/bible/${tr}/${slug}.json`)).get(tr + slug);
const chapter = (tr, slug, ch) => {
  const verses = text(tr, slug)[ch - 1];
  return matchChapter(g, books.findIndex((b) => b.slug === slug), slug, ch, tr, verses).map((list, i) => list.map((m) => ({ ...m, word: verses[i].slice(m.start, m.end), v: i + 1 }))).flat();
};
const entries = [...glossary.terms, ...glossary.people];

/** Width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(path) {
  const b = readFileSync(new URL(path, root));
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test("every entry names real people, books, translations and pictures, once", () => {
  assert.equal(new Set(entries.map((e) => e.id || e.of)).size, entries.length);
  const codes = translations.map((t) => t.code);
  for (const e of entries) {
    const at = e.id || e.of;
    assert.ok(e.d?.length > 20 && e.d.length < 480, `${at}: ${e.d?.length} letters`);
    if (e.of) assert.ok(names.names[e.of], at);
    else { assert.ok(e.t && e.k && e.w.length, at); termPattern(e.w); }
    if (e.pic) assert.ok(glossary.pics[e.pic] || art.has(e.pic), `${at}: no picture ${e.pic}`);
    for (const code of e.tr || []) assert.ok(codes.includes(code), at);
    for (const scope of [...(e.in || []), ...(e.not || [])]) {
      const [slug, ch] = scope.split(" ");
      const book = books.find((b) => b.slug === slug);
      assert.ok(book && (!ch || book.verses[ch - 1]), `${at}: ${scope}`);
    }
  }
});

test("every hand-written word turns up somewhere in the Bible", () => {
  const seen = new Set();
  for (const { code } of translations) for (const [i, b] of books.entries()) {
    text(code, b.slug).forEach((verses, c) => { for (const list of matchChapter(g, i, b.slug, c + 1, code, verses)) for (const m of list) seen.add(m.key); });
  }
  assert.deepEqual(glossary.terms.map((t) => `t:${t.id}`).filter((k) => !seen.has(k)), []);
  assert.deepEqual(glossary.people.map((p) => `n:${p.of}`).filter((k) => !seen.has(k)), []);
});

test("pictures have a file of the right size, a credit and a source page", () => {
  for (const [id, p] of Object.entries(glossary.pics)) {
    assert.ok(existsSync(new URL(p.src, root)), id);
    assert.deepEqual(webpSize(p.src), [p.w, p.h], id);
    assert.match(p.url, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, id);
    assert.ok(p.alt && p.cap && p.by && /^(Public domain|CC0|CC BY(-SA)? \d\.\d)$/.test(p.lic), id);
    assert.ok(entries.some((e) => e.pic === id), `${id} isn't used`);
  }
  const own = Object.values(glossary.pics).filter((p) => p.src.startsWith("assets/images/bible/glossary/")).map((p) => p.src.split("/").pop());
  assert.deepEqual(readdirSync(new URL("assets/images/bible/glossary/", root)).sort(), own.sort());
});

test("Genesis 12 reads the Oak of Moreh as one thing, and knows the man Haran from the city", () => {
  const word = (list, w) => list.find((m) => m.word === w)?.key;
  const twelve = chapter("bsb", "genesis", 12);
  assert.equal(word(twelve, "Oak of Moreh"), "t:oak-of-moreh");
  assert.equal(word(twelve, "Shechem"), "n:Shechem@Gen.12.6");
  const shechem = entryFor(g, "n:Shechem@Gen.12.6"); // a town with a founder is still a town
  assert.deepEqual([shechem.kind, shechem.family.length], ["Place", 0]);
  assert.match(shechem.where, /^Most scholars place it/);
  assert.equal(word(chapter("kjv", "genesis", 12), "plain of Moreh"), "t:oak-of-moreh");
  const haran = chapter("bsb", "genesis", 11).filter((m) => m.word === "Haran").map((m) => m.key);
  assert.deepEqual(haran, ["n:Haran@Gen.11.26", "n:Haran@Gen.11.31"]);
});

test("every name in the family lists opens a card, in every translation", () => {
  const lists = [["genesis", [4, 5, 10, 11, 25, 36, 46]], ["1-chronicles", [1, 2, 3, 4, 5, 6, 7, 8, 9]], ["ruth", [4]], ["matthew", [1]], ["luke", [3]]];
  const plain = /^(?:The|And|These|This|All|Two|When|God|Then|That|Now|In|So|After|But|He|His|Her|She|Chief|Chiefs|Also|For|Afterward|Thus|Their|They|Sons?|Duke|Dukes|King|Pharaoh)$/;
  for (const { code } of translations) for (const [slug, chs] of lists) for (const ch of chs) {
    const verses = text(code, slug)[ch - 1];
    const b = books.findIndex((x) => x.slug === slug), terms = termsFor(g, slug, ch, code, verses.join("\n"));
    const missing = new Set();
    // "the sons of X", "X begat Y": words that can only be names.
    verses.forEach((v, i) => {
      const ids = g.byChapter.get(`${b} ${ch}`).filter((x) => x.verses.has(i + 1)).map((x) => x.id);
      const found = new Set(matchVerse(g, v, terms, ids).flatMap((m) => v.slice(m.start, m.end).split(/[^\p{L}-]+/u)));
      for (const m of v.matchAll(/(?:(?:[Ss]on|[Ss]ons|[Ss]onne|[Ss]onnes|[Ff]ather|daughter) of|begate?|became the father of) (\p{Lu}[\p{L}-]+)/gu)) if (!plain.test(m[1]) && !found.has(m[1])) missing.add(`${m[1]} ${ch}:${i + 1}`);
    });
    assert.deepEqual([...missing], [], `${code} ${slug}`);
  }
});

test("words never overlap, and none is a stray scrap", () => {
  for (const [tr, slug, ch] of [["bsb", "genesis", 14], ["kjv", "exodus", 28], ["asv", "1-kings", 7], ["gen", "acts", 2], ["bsb", "revelation", 21], ["kjv", "psalms", 60]]) {
    let last = { v: 0, end: 0 };
    for (const m of chapter(tr, slug, ch)) {
      assert.ok(m.v > last.v || m.start >= last.end, `${tr} ${slug} ${ch}:${m.v} ${m.word}`);
      assert.ok(m.word.trim() === m.word && m.word.length > 1, m.word);
      last = m;
    }
  }
});

test("cards say how sure a place is, and never guess at contested family", () => {
  assert.equal(whereLine({ how: 3, at: "within 1 km of Shechem" }), "Most scholars place it within 1 km of Shechem.");
  assert.equal(whereLine({ how: 1, at: "Khirbet Seilun" }), "It was possibly at Khirbet Seilun, but scholars disagree.");
  assert.equal(whereLine({ how: 0 }), "Nobody knows today exactly where it was.");
  assert.equal(whereLine({}), ""); // no record is not the same as nobody knowing
  const where = (id) => entryFor(g, `n:${id}`).where;
  assert.match(where("Gibeon@Jos.9.3"), /^Most scholars place it at El Jib/);
  assert.match(where("Gaza@Gen.10.19"), /^Most scholars/);
  assert.match(where("Jericho@Num.22.1"), /Tell es Sultan/); // Joshua's Jericho, not Herod's
  assert.ok(chapter("bsb", "amos", 1).some((m) => m.key === "n:Carmel_Mount@1Ki.18.19"));
  assert.ok(chapter("bsb", "1-samuel", 25).some((m) => m.key === "n:Carmel@Jos.12.22"));
  for (const id of ["Jerusalem@Gen.14.18", "Hermon_Mount@Num.34.7", "Tabor_Mount@Jos.19.22", "Damascus@Gen.14.15", "Rome@Jhn.11.48"]) {
    assert.equal(names.names[id].how, 3, id);
    assert.doesNotMatch(where(id), /Nobody|aren’t sure|disagree/, id);
  }
  for (const [id, e] of Object.entries(names.names)) assert.ok(!e.at || e.at.replace(/^another name for (the )?/, "") !== e.n, `${id} is another name for itself`);
  assert.deepEqual(entryFor(g, "n:Mary@Mat.1.16").family, []);
  assert.deepEqual(entryFor(g, "n:Enoch@Gen.5.18").family.map((f) => [f.label, ...f.ids]), [["Father", "Jared@Gen.5.15"], ["Children", "Methuselah@Gen.5.21"]]);
  assert.match(entryFor(g, "n:Sinai@Exo.3.1", { said: "Horeb" }).lead + entryFor(g, "n:Moab@Gen.19.37", { group: true }).lead, /people of Moab/);
  for (const [id, e] of Object.entries(names.names)) {
    const line = autoLine(g, id);
    assert.ok(!/undefined|null|NaN|\.\.|  /.test(line + (e.s === "p" ? whereLine(e) : "")), `${id}: ${line}`);
    assert.ok(unpackRefs(e.r).every(([b, c, v]) => v >= 1 && v <= books[b].verses[c - 1]), id);
    for (const k of ["fa", "mo", "sp", "ch", "si"]) for (const other of e[k] || []) assert.ok(names.names[other], `${id} ${k} ${other}`);
  }
});

test("the Google link opens AI Mode with the entry and the verse", () => {
  const url = new URL(askUrl("Methuselah", "Person", "Genesis 5:21"));
  assert.deepEqual([url.origin + url.pathname, url.searchParams.get("udm")], ["https://www.google.com/search", "50"]);
  assert.match(url.searchParams.get("q"), /Methuselah.*Genesis 5:21/);
});

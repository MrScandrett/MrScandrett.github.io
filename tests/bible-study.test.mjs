// The Bible reader's Study panel: lessons match real chapters, places are where the chapter says, and the map keeps its names apart.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { prepare } from "../assets/js/bible-glossary.mjs";
import { clamp, fit, layout, lessonsFor, placesIn, scaleBar } from "../assets/js/bible-study.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const json = (path) => JSON.parse(read(path));
const data = json("assets/data/bible/lessons.json"), map = json("assets/data/bible/map.json");
const { books } = json("assets/data/bible/books.json");
const g = prepare(json("assets/data/bible/glossary.json"), json("assets/data/bible/names.json"));
const cache = new Map();
const text = (tr, slug) => cache.get(tr + slug) || cache.set(tr + slug, json(`assets/data/bible/${tr}/${slug}.json`)).get(tr + slug);
const places = (slug, ch, tr = "bsb") => placesIn(g, { bookIndex: books.findIndex((b) => b.slug === slug), slug, ch, tr, verses: text(tr, slug)[ch - 1] });
const named = (slug, ch, tr) => places(slug, ch, tr).map((p) => p.name);
const km = (p, lat, lon) => Math.hypot((p.lat - lat) * 111, (p.lon - lon) * 93);
const measure = (s) => s.length * 7;

test("every lesson is a real page, with the title it has on its shelf, and real chapters", () => {
  const window = {};
  vm.runInNewContext(read("assets/js/bible-pathway-data.js"), { window });
  const titles = new Map(window.BiblePathway.lessons.map((l) => [l.id, l.title]));
  assert.equal(new Set(data.lessons.map((l) => l.id)).size, data.lessons.length);
  for (const l of data.lessons) {
    assert.ok(existsSync(new URL(l.href, root)), l.href);
    if (titles.has(l.id)) assert.equal(l.t, titles.get(l.id).replace(/'/g, "’"));
    for (const [slug, chapters, why] of l.on) {
      const book = books.find((b) => b.slug === slug), [a, b = a] = chapters.split("-").map(Number);
      assert.ok(book, `${l.id}: ${slug}`);
      assert.ok(a >= 1 && a <= b && b <= text("bsb", slug).length, `${l.id}: ${slug} ${chapters}`);
      assert.ok(why.length > 15 && why.length < 130 && /[.?!]$/.test(why), `${l.id}: ${why}`);
    }
    for (const [slugs, why] of l.book || []) { assert.ok(why.endsWith("."), l.id); for (const s of slugs) assert.ok(books.some((b) => b.slug === s), `${l.id}: ${s}`); }
  }
});

test("a new Bible lesson can't be left out of the Study panel", () => {
  const listed = new Set(data.lessons.map((l) => l.href));
  const missing = readdirSync(new URL("lessons/bible-studies/", root)).filter((f) => f.endsWith(".html") && f !== "bible-foundations-pathway.html" && !listed.has(`lessons/bible-studies/${f}`));
  assert.deepEqual(missing, [], "add these to assets/data/bible/lessons.json");
});

test("every chapter of every book has a lesson or a bigger story, and no lesson twice", () => {
  for (const b of books) for (let ch = 1; ch <= text("bsb", b.slug).length; ch++) {
    const { here, wider } = lessonsFor(data, b.slug, ch), all = [...here, ...wider];
    assert.ok(all.length, `${b.slug} ${ch}`);
    assert.equal(new Set(all.map((l) => l.id)).size, all.length, `${b.slug} ${ch}`);
  }
});

test("the lesson about exactly this chapter comes before one about the whole stretch", () => {
  const sample = { lessons: [{ id: "far", href: "", t: "", on: [["genesis", "1-50", "a"]] }, { id: "outside", href: "", t: "", more: 1, on: [["genesis", "12", "b"]] },
    { id: "near", href: "", t: "", on: [["genesis", "1-50", "c"], ["genesis", "12", "d"]] }, { id: "book", href: "", t: "", on: [], book: [[["genesis"], "e"]] }] };
  const { here, wider } = lessonsFor(sample, "genesis", 12);
  assert.deepEqual(here.map((l) => [l.id, l.why]), [["near", "d"], ["far", "a"], ["outside", "b"]]);
  assert.deepEqual(wider.map((l) => l.id), ["book"]);
  assert.deepEqual(lessonsFor(data, "1-kings", 18).here[0].id, "elijah");
});

test("a chapter's places come in reading order under the chapter's own names", () => {
  assert.deepEqual(named("genesis", 12), ["Haran", "Canaan", "Oak of Moreh", "Shechem", "Ai", "Bethel", "Negev", "Egypt"]);
  assert.ok(named("acts", 27).includes("Crete"));
  assert.deepEqual(places("romans", 8), []);
});

test("a people or a person doesn't put their place on the map", () => {
  assert.ok(!named("1-kings", 17).includes("Tishbe")); // Elijah the Tishbite
  assert.ok(!named("matthew", 28).some((n) => /Mag[ad]/.test(n))); // Mary Magdalene
  for (const b of books) text("bsb", b.slug).forEach((verses, i) => { for (const p of places(b.slug, i + 1)) for (const v of p.verses) assert.ok(verses[v - 1], `${b.slug} ${i + 1}:${v}`); });
});

test("places that share a name are put where this chapter's one is", () => {
  const at = (slug, ch, name) => { const p = places(slug, ch).find((x) => x.name === name); assert.ok(p, `${name} in ${slug} ${ch}`); return p; };
  assert.ok(km(at("john", 2, "Cana"), 32.82, 35.3) < 10, "Cana is in Galilee, not Lebanon");
  assert.ok(km(at("matthew", 27, "Arimathea"), 32.03, 35.02) < 10, "Arimathea isn't Mizpah");
  assert.ok(km(at("judges", 12, "Bethlehem"), 32.74, 35.19) < 15, "Ibzan's Bethlehem is the northern one");
  assert.ok(km(at("micah", 5, "Bethlehem"), 31.7, 35.21) < 10);
  assert.ok(km(at("1-samuel", 29, "Jezreel"), 32.56, 35.33) < 10);
  assert.ok(km(at("luke", 23, "Arimathea"), 32.03, 35.02) < 10);
  assert.ok(at("romans", 16, "Asia").lon > 26, "Asia isn't in Greece");
  assert.ok(!named("joshua", 2).includes("Rahab") && named("psalms", 87).includes("Rahab"), "a woman in Joshua, Egypt in the Psalms");
  const sinai = places("exodus", 19).find((p) => /Sinai/.test(p.name));
  assert.equal(sinai.how, 1, "nobody is sure which mountain it was");
  assert.ok(km(sinai, 28.54, 33.98) < 5);
});

test("every mapped place is on the map, and the map covers them", () => {
  const { box } = map;
  for (const b of books) text("bsb", b.slug).forEach((_, i) => { for (const p of places(b.slug, i + 1)) if (p.lat !== undefined) assert.ok(p.lat > box.s && p.lat < box.n && p.lon > box.w && p.lon < box.e, `${p.id} ${p.lat},${p.lon}`); });
  for (const layer of ["land", "lakes", "rivers"]) assert.match(map[layer], /^M[-\d\sMlz]+$/, layer);
  assert.ok(JSON.stringify(map).length < 60_000, "the map is small enough for a slow connection");
});

test("the first view shows every place, and names never overlap each other, the pins or the buttons", () => {
  const crowd = (n) => (n.label ? 1 : 0);
  for (const size of [{ w: 708, h: 448 }, { w: 288, h: 240 }]) for (const [slug, ch] of [["genesis", 12], ["joshua", 15], ["nehemiah", 3], ["acts", 2], ["acts", 27], ["ruth", 1], ["romans", 16]]) {
    const all = places(slug, ch), found = all.filter((p) => p.lat !== undefined), view = clamp(fit(found, size), size, map.box);
    const taken = [[size.w - 64, 0, size.w, 164]], nodes = layout(all, view, size, measure, taken);
    const pins = nodes.filter((n) => !n.guide);
    assert.deepEqual(pins.flatMap((n) => n.keys).sort(), found.map((p) => p.key).sort(), `${slug} ${ch}`);
    for (const n of pins) assert.ok(n.x >= 0 && n.x <= size.w && n.y >= 0 && n.y <= size.h, `${slug} ${ch}: ${n.keys}`);
    assert.ok(nodes.some(crowd), `${slug} ${ch} has names`);
    const boxes = nodes.filter((n) => n.label && n.side === "right").map((n) => [n.x + 9, n.y - 9, n.x + 13 + measure(n.label), n.y + 9]);
    boxes.forEach((a, i) => [...boxes.slice(i + 1), ...taken].forEach((b) => assert.ok(a[0] >= b[2] || a[2] <= b[0] || a[1] >= b[3] || a[3] <= b[1], `${slug} ${ch}`)));
  }
});

test("close pins join under the best-known place, and a place the chapter names isn't labeled twice", () => {
  const size = { w: 708, h: 448 }, show = (slug, ch, tr) => { const all = places(slug, ch, tr); return layout(all, clamp(fit(all.filter((p) => p.lat !== undefined), size), size, map.box), size, measure); };
  assert.ok(show("nehemiah", 3).some((n) => /^Jerusalem \+\d+$/.test(n.label)));
  const salt = show("joshua", 15).map((n) => n.label);
  assert.ok(salt.includes("Salt Sea") && !salt.includes("Dead Sea"), salt.join());
});

test("the view stays on the map, and the scale is true", () => {
  const size = { w: 700, h: 400 };
  const v = clamp({ lat: 80, lon: -120, k: 0.01 }, size, map.box);
  assert.ok(v.lat <= map.box.n && v.lon >= map.box.w && v.k * (map.box.n - map.box.s) >= size.h - 0.01);
  const one = fit([{ lat: 31.7, lon: 35.2 }], size);
  assert.deepEqual([one.lat, one.lon, one.k], [31.7, 35.2, 240]);
  for (const k of [12, 60, 240, 1500]) { const s = scaleBar(k); assert.ok(Math.abs(s.px / s.miles * 69 - k) < 0.01 && s.px < 135 && s.px >= 20, `${k}: ${s.px}`); }
});

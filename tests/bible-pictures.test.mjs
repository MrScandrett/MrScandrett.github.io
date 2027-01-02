// The Bible reader's pictures: every entry has a real verse, a file that matches it and a public-domain source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { nearest, picturesIn, shapeOf } from "../assets/js/bible-pictures.mjs";

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const { license, pictures } = json("assets/data/bible/pictures.json");
const { books } = json("assets/data/bible/books.json");
const DIR = new URL("../assets/images/bible/pictures/", import.meta.url);

/** Width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(file) {
  const b = readFileSync(new URL(file, DIR));
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test("every verse a picture names exists", () => {
  for (const p of pictures) {
    for (const [slug, c, v] of [[p.b, p.c, p.v], ...(p.also || [])]) {
      const book = books.find((b) => b.slug === slug);
      assert.ok(book && v >= 1 && v <= book.verses[c - 1], `${p.id}: ${slug} ${c}:${v}`);
    }
  }
});

test("pictures are in Bible order, each listed once", () => {
  const place = (p) => books.findIndex((b) => b.slug === p.b) * 1e6 + p.c * 1e3 + p.v;
  pictures.forEach((p, i) => assert.ok(!i || place(pictures[i - 1]) <= place(p), `${p.id} is out of order`));
  assert.equal(new Set(pictures.map((p) => p.id)).size, pictures.length);
});

test("files and entries match, with the right sizes", () => {
  assert.deepEqual(readdirSync(DIR).sort(), pictures.map((p) => `${p.id}.webp`).sort());
  for (const p of pictures) assert.deepEqual(webpSize(`${p.id}.webp`), [p.w, p.h], p.id);
});

test("every picture has a title, a maker and a public-domain source page", () => {
  assert.equal(license, "Public domain");
  for (const p of pictures) {
    assert.ok(p.t && p.by && p.year && p.kind, p.id);
    assert.match(p.src, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, p.id);
  }
});

test("every book of the Bible has a picture", () => {
  const seen = new Set(pictures.flatMap((p) => [p.b, ...(p.also || []).map((a) => a[0])]));
  assert.deepEqual(books.filter((b) => !seen.has(b.slug)).map((b) => b.name), []);
});

test("a chapter's pictures come in verse order, home verses first", () => {
  const list = [
    { id: "a", b: "john", c: 3, v: 16 },
    { id: "b", b: "numbers", c: 21, v: 9, also: [["john", 3, 14], ["john", 3, 16]] },
  ];
  assert.deepEqual(picturesIn(list, "john", 3).map((i) => [i.pic.id, i.v]), [["b", 14], ["a", 16], ["b", 16]]);
  assert.deepEqual(picturesIn(list, "john", 4), []);
});

test("shape and nearest-slide maths", () => {
  assert.equal(shapeOf({ w: 1200, h: 400 }), "wide");
  assert.equal(shapeOf({ w: 1200, h: 1000 }), "side");
  assert.equal(shapeOf({ w: 500, h: 1000 }), "tall");
  const centres = [100, 300, 700];
  assert.deepEqual([0, 199, 201, 499, 501, 9999].map((x) => nearest(centres, x)), [0, 0, 1, 1, 2, 2]);
});

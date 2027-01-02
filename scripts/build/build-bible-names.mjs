#!/usr/bin/env node
// Builds assets/data/bible/names.json: every person, place and people group named in the Bible, for the
// reader's glossary (assets/js/bible-glossary.mjs). Hand-written entries live in glossary.json, not here.
//
//   npm run build:bible-names                 (downloads the pinned sources, ~23 MB)
//   npm run build:bible-names -- --from=DIR   (use TIPNR.txt, ancient.jsonl already in DIR)
//   add --report to list names in the text that no entry covers
//
// Sources, both CC BY 4.0 (the reader credits them on every card that uses them):
//   TIPNR, STEPBible.org, based on work at Tyndale House Cambridge: who is who, relatives, tribe, verses
//   Bible Geocoding Data, OpenBible.info: where each place is, and how sure scholars are
//
// Only TIPNR's structured columns are used. Its @Brief, @Short and @Article texts mix up people who share a
// name (both Morehs, for one), and its "living at the time of" comes from the book, not the person.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(root, "assets/data/bible");
const TIPNR = "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/5de0a47f35f0fc13dfe1430d104e5db8a4285f9c/Proper%20Nouns/TIPNR%20-%20Translators%20Individualised%20Proper%20Names%20with%20all%20References%20-%20STEPBible.org%20CC%20BY.txt";
const PLACES = "https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f/data/ancient.jsonl";
const FROM = (process.argv.find((a) => a.startsWith("--from=")) || "").slice(7);
const REPORT = process.argv.includes("--report");

const CODES = "Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev".split(" ");
const TRANSLATIONS = ["bsb", "kjv", "asv", "gen"];

async function source(name, url) {
  if (FROM) return fs.readFile(path.join(FROM, name), "utf8");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return res.text();
}

/* ── Read TIPNR ──────────────────────────────────────────────────── */
const KEEP = new Set(["PERSON(s)", "PLACE", "PLACE+PERSON", "OTHER"]);
const SKIP = new Set(["LORD@Gen.1.1", "Chronicles@1Ki.14.19"]); // the divine name has its own entry; "Chronicles" is a book title
const idOf = (unified) => unified.split("=")[0].replace(/\(.*?\)/g, "").trim().replace(/^(.+@[0-9A-Za-z]+\.\d+\.\d+).*$/, "$1");

function readNames(text) {
  const records = [];
  let record = null, category = null, started = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("$=")) { started = true; category = line.split("=").at(-1).trim(); record = null; continue; }
    if (!started || line.startsWith("@")) continue;
    const cells = line.split("\t").map((c) => c.trim());
    if (cells[0].startsWith("–")) { record?.rows.push(cells); continue; }
    if (!record && /^[^@\s]+@\w+\.\d+\.\d+.*=/.test(cells[0])) records.push(record = { category, cells, rows: [] });
  }
  return records.filter((r) => KEEP.has(r.category) && !SKIP.has(idOf(r.cells[0])));
}

/** "Seth =ESV,NIV; Sheth =KJV" → [Seth, Sheth]; drops words a version uses instead of the name ("merchant", "[ ]"). */
const spellings = (cell) => cell.replace(/\(.*?\)|\//g, "").split(/[;,]/).map((s) => s.replace(/=.*/, "").trim()).filter((s) => /^\p{Lu}[\p{L}’' -]+$/u.test(s) && !/^(ESV|NIV|KJV|LXX?|LQ|LK|TR|NA|God|Lord|The)$/.test(s));
const refs = (cell) => [...cell.matchAll(/(\w{3})\.(\d+)\.(\d+)/g)].map(([, b, c, v]) => [CODES.indexOf(b), Number(c), Number(v) || 1]).filter(([b]) => b >= 0); // verse 0 is a psalm's title, which our texts keep in verse 1
/** "Cain@Gen.4.1-Jud, Abel@Gen.4.2" → ids. Left out: nameless stand-ins ("father_of_Lazarus") and guesses marked (?). */
const people = (cell) => (cell || "").split(",").map((s) => s.trim()).filter((s) => /^\p{Lu}[^_]*@/u.test(s) && !/\((\?|a|d|f)\)/.test(s)).map(idOf);

/** "Moriah_Mount" → "Mount Moriah", "Siddim_Valley" → "Valley of Siddim". */
const titleOf = (id) => id.split("@")[0].replace(/_/g, " ")
  .replace(/^Olives Mount$/, "Mount of Olives").replace(/^Preparation Festival$/, "Day of Preparation")
  .replace(/^(.+) Mount(?:ain)?$/, "Mount $1").replace(/^(.+) Valley$/, "Valley of $1").replace(/^(.+) Festival$/, "Feast of $1")
  .replace(/^Egypt Sea$/, "Sea of Egypt").replace(/^(.+) (Upper|Lower)$/, "$2 $1");

const ROLES = { Levite: 1, Warrior: 1, King: 1, Priest: 1, Prophet: 1, Singer: 1, "High Priest": 1, Judge: 1, Apostle: 1, Pharaoh: 1, Emperor: 1, Giant: 1, Tetrarch: 1, Queen: 1, Prophetess: 1, Governor: 1, Edomite: 1, Arabian: 1, Ammonite: 1, Moabite: 1, Ishmaelite: 1, Persian: 1, Syrian: 1, Midianite: 1, Egyptian: 1 };

/* ── Where places are ────────────────────────────────────────────── */
/** Without the markup, or the number that tells two places of one name apart ("Ephraim 3"). */
const plain = (s) => (s || "").replace(/ \d(?=<\/ancient>)/g, "").replace(/<[^>]+>/g, "").trim();
const bare = (p) => p.friendly_id.replace(/ \d+$/, "").toLowerCase();
/** ty: what it is. how: 3 most scholars agree, 2 probably, 1 possibly, 0 nobody knows; left out when OpenBible doesn't say. */
function whereIs(place) {
  const best = place.identifications?.[0];
  if (!best) return {};
  const out = { ty: place.types.find((t) => t !== "special") };
  const spot = best.resolutions?.find((r) => r.lonlat);
  const score = best.score?.time_total ?? 0;
  let at = plain(best.description);
  if (!spot || best.id_source === "special") return /unknown/i.test(at) ? { ...out, how: 0 } : out;
  if (score < 150) return { ...out, how: 0 };
  out.how = score >= 700 ? 3 : score >= 400 ? 2 : 1;
  out.ll = spot.lonlat.split(",").map((n) => Number(Number(n).toFixed(3))).reverse().join(",");
  // "Another name for Bethel", on Bethel: the record it points to has the modern place.
  if (at.replace(/^another name for (the )?/, "").toLowerCase() === bare(place)) at = plain(spot.description);
  const same = out.how === 3 && !/^(another|within|near|about|between|in|along) /.test(at) && at.toLowerCase().includes(bare(place)); // "Nile River", on the Nile
  if (at && !same && at.toLowerCase() !== bare(place)) out.at = at;
  return out;
}

/* ── Build ───────────────────────────────────────────────────────── */
const { books } = JSON.parse(await fs.readFile(path.join(DATA, "books.json"), "utf8"));
const text = {};
for (const t of TRANSLATIONS) text[t] = await Promise.all(books.map(async (b) => JSON.parse(await fs.readFile(path.join(DATA, t, `${b.slug}.json`), "utf8"))));

const places = new Map();
for (const line of (await source("ancient.jsonl", PLACES)).split("\n")) {
  if (!line.trim()) continue;
  const place = JSON.parse(line);
  for (const key of [place.linked_data?.s3b25cf?.id, place.friendly_id.replace(/ /g, "_")]) if (key) places.set(key, [...(places.get(key) || []), place]);
}

/** The record for a place. Several can share an id or a name (Gibeon and the altar there, Old and New Testament Jericho): take one
    with the place's own name, the one that shares most verses. Some have no id in common ("Mount Hermon"): name and verse must match. */
const all = [...new Set([...places.values()].flat())];
const OSIS = "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(" ");
const versesOf = (p) => new Set((JSON.parse(p.extra || "{}").osises || []).map((o) => { const [b, c, v] = o.split("."); return `${OSIS.indexOf(b)}.${c}.${v}`; }));
function placeFor(id, other, forms, verses) {
  const title = titleOf(id).toLowerCase();
  const byId = places.get(id) || places.get(other) || [];
  const [first] = refs(id.split("@")[1]); // the verse in the id counts for more: it is the one the name is about
  const shared = (p) => { const v = versesOf(p); return [...v].filter((x) => verses.has(x)).length + (first && v.has(first.join(".")) ? 3 : 0); };
  const most = (list) => list.map((p) => [p, shared(p)]).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const own = most([...new Set([...byId, ...all])].filter((p) => bare(p) === title));
  const mount = own[0] ? [null, 0] : most(all.filter((p) => bare(p) === `mount ${title}`)); // "Seir" is Mount Seir
  if (own[1] || own[0] && byId.includes(own[0])) return own[0];
  if (byId.length) return most(byId)[0];
  if (mount[1]) return mount[0];
  for (const form of forms) {
    const name = form.toLowerCase();
    if (name.slice(0, 2) !== title.slice(0, 2) && !name.includes(" ")) continue;
    const [place, n] = most(all.filter((p) => bare(p) === name));
    if (n) return place;
  }
  return {};
}

const names = new Map();
for (const { category, cells, rows } of readNames(await source("TIPNR.txt", TIPNR))) {
  const id = idOf(cells[0]);
  const type = cells[8]?.trim();
  const isPlace = type === "Place"; // not the section: towns someone founded, such as Shechem, are under PLACE+PERSON
  const e = { n: titleOf(id), s: isPlace ? "p" : category === "OTHER" ? "o" : type === "Female" ? "f" : type === "Group" ? "g" : type === "Supernatural" ? "o" : "m" };
  if (category !== "OTHER" && !isPlace) {
    const role = cells[1].replace(/ living .*/, "").trim();
    if (ROLES[role]) e.d = role;
    const tribe = /^>?Tribe of (\w+)$/.exec(cells[6]);
    if (tribe) e.tr = tribe[1];
    const [father, mother] = cells[2].split("+");
    const family = { fa: people(father), mo: people(mother), si: people(cells[3]), sp: people(cells[4]), ch: people(cells[5]) };
    for (const [k, list] of Object.entries(family)) if (list.length) e[k] = list;
  } else if (!isPlace) e.d = cells[1].replace("feastival", "festival").replace(/\s+/g, " ").replace(/^A (fe)?male deity(\/angel)?/, (_, f) => `A ${f ? "goddess" : "god"} named`);
  const forms = new Set([e.n]), group = new Set(), seen = new Map();
  for (const row of rows) {
    if (row[0] === "– Total") continue;
    const into = row[0] === "– Group" ? group : forms;
    for (const s of spellings(row[3])) {
      if (!/^(Brook|Wadi|Valley|Mount|Gate|Pit|Syria[n]?-)$/.test(s)) into.add(s);
      if (/ of \p{Lu}[\p{L}-]+$/u.test(s) && isPlace) into.add(s.split(" of ").at(-1)); // "Valley of Siddim": the KJV has "vale of Siddim"
    }
    for (const ref of refs(row.slice(4).join(" "))) seen.set(ref.join("."), ref);
  }
  for (const g of group) if (forms.has(g)) group.delete(g);
  if (isPlace) Object.assign(e, whereIs(placeFor(id, cells[1].split("=")[0].trim(), forms, new Set(seen.keys()))));
  e.f = forms; e.g = group; e.refs = [...seen.values()];
  if (id === "Adam@Gen.2.19" || id === "Eve@Gen.3.20") delete e.si; // listed as brother and sister
  if (e.refs.length) names.set(id, e);
}

/* ── Match the four translations, and learn each one's own spellings ("Iaphet", "Salathiel") ── */
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").replace(/^i(?=[aeou])/, "j").replace(/v/g, "u").replace(/y/g, "i").replace(/ph/g, "f").replace(/ch|k/g, "c").replace(/z/g, "s").replace(/h/g, "").replace(/(.)\1/g, "$1");
function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
const alike = (a, b) => { const [x, y] = [fold(a), fold(b)]; return x && y ? 1 - distance(x, y) / Math.max(x.length, y.length) : 0; };
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (verse, form) => new RegExp(`(?<![\\p{L}-])${escape(form)}(?:e?s)?(?![\\p{L}-])`, "u").test(verse);

const common = new Set(); // words that also appear in small letters are never names
for (const t of TRANSLATIONS) for (const b of text[t]) for (const c of b) for (const v of c) for (const [w] of v.matchAll(/(?<!\p{L})\p{Ll}\p{L}+/gu)) common.add(w);

const byVerse = new Map();
for (const [id, e] of names) for (const ref of e.refs) { const k = ref.join("."); byVerse.set(k, [...(byVerse.get(k) || []), id]); }

/** Who a name means in a verse the source doesn't list it for (a translation wrote "David" for "he"): the nearest one of that name. */
const byForm = new Map();
for (const [id, e] of names) for (const f of [...e.f, ...e.g]) byForm.set(f, [...(byForm.get(f) || []), id]);
function nearestOf(word, b, c, v) {
  const base = [word, word.replace(/s$/, ""), word.replace(/es$/, "")].find((w) => byForm.has(w));
  let best = null;
  for (const id of byForm.get(base) || []) for (const [b2, c2, v2] of names.get(id).refs) {
    const gap = b2 === b ? Math.abs(c2 - c) * 60 + Math.abs(v2 - v) + (names.get(id).n === base ? 0 : 60) : Infinity; // in Joshua 2 Rahab is Rahab, not the poets' name for Egypt
    if (gap < (best?.gap ?? 200)) best = { id, gap }; // within about three chapters
  }
  return best?.id || (byForm.get(base)?.length === 1 ? byForm.get(base)[0] : null);
}

const NOT = new Set(["Nazarites Nazareth", "Amzi Maasai", "Aloth Baalath-beer"]); // alike in spelling only
const tally = { found: 0, learned: 0, missed: 0, placed: 0 }, uncovered = new Map(), extra = [];
for (const t of TRANSLATIONS) books.forEach((_, b) => text[t][b].forEach((chapter, c) => chapter.forEach((verse, v) => {
  const here = (byVerse.get([b, c + 1, v + 1].join(".")) || []).map((id) => names.get(id));
  const known = here.flatMap((e) => [...e.f, ...e.g]).filter((f) => has(verse, f));
  const covered = new Set(known.flatMap((f) => f.split(/[ -]/)));
  const loose = [...verse.matchAll(/(?<![\p{L}-])\p{Lu}[\p{Ll}’]+(?:-\p{L}+)*/gu)].map((m) => m[0].replace(/’s?$/, ""))
    .filter((w) => !common.has(w.toLowerCase()) && !known.some((f) => f === w || f + "s" === w || f + "es" === w) && !covered.has(w));
  for (const e of here) {
    if ([...e.f, ...e.g].some((f) => has(verse, f))) { tally.found++; continue; }
    const best = loose.map((w) => [Math.max(...[...e.f].map((f) => alike(w, f))), w, "f"]).concat(loose.map((w) => [Math.max(0, ...[...e.g].map((f) => alike(w, f))), w, "g"])).sort((x, y) => y[0] - x[0])[0];
    if (best && best[0] > 0.6 && !NOT.has(`${best[1]} ${e.n}`)) { e[best[2]].add(best[1]); for (let i; (i = loose.indexOf(best[1])) >= 0;) loose.splice(i, 1); if (REPORT && best[0] < 0.75) console.log(`learned ${t} ${best[1]} = ${e.n}`); tally.learned++; } else tally.missed++;
  }
  for (const w of loose) {
    const id = nearestOf(w, b, c + 1, v + 1);
    if (id) { extra.push([id, [b, c + 1, v + 1]]); tally.placed++; continue; }
    const k = `${t} ${w}`; uncovered.set(k, [...(uncovered.get(k) || []), `${books[b].short} ${c + 1}:${v + 1}`]);
  }
})));
for (const [id, ref] of extra) { const { refs: list } = names.get(id); if (!list.some((r) => r.join() === ref.join())) list.push(ref); }
console.log(`Names in verses: ${tally.found} found, ${tally.learned} by a translation's own spelling, ${tally.placed} placed by the nearest of that name, ${tally.missed} not in that translation.`);
if (REPORT) for (const [w, at] of [...uncovered].sort((a, b) => b[1].length - a[1].length).slice(0, 250)) console.log(`${w} ×${at.length} ${at.slice(0, 3).join(", ")}`);

/* ── Write: one name per line, so a change reads as a change ─────── */
/** [[0,4,25],[0,4,26],[0,5,3]] → "0 4:25,26 5:3"; books are joined with "|". */
function pack(list) {
  const out = [];
  let book = -1, chapter = -1;
  for (const [b, c, v] of list.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])) {
    if (b !== book) { out.push(`${out.length ? "|" : ""}${b} ${c}:${v}`); } else out.push(c !== chapter ? ` ${c}:${v}` : `,${v}`);
    [book, chapter] = [b, c];
  }
  return out.join("");
}
const says = ([b, c, v], forms) => TRANSLATIONS.some((t) => forms.some((f) => has(text[t][b][c - 1]?.[v - 1] || "", f)));
const used = (e, set) => [...set].filter((f) => e.refs.some(([b, c, v]) => TRANSLATIONS.some((t) => has(text[t][b][c - 1]?.[v - 1] || "", f))));
// TIPNR gives these verses to the town of Carmel in Judah, but they mean the mountain by the sea.
const town = names.get("Carmel@Jos.12.22"), mountain = names.get("Carmel_Mount@1Ki.18.19");
const ridge = (ref) => [5, 21, 22, 23, 29, 33].includes(ref[0]) && ref.join() !== "5,15,55";
mountain.refs = [...mountain.refs, ...town.refs.filter(ridge)].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
town.refs = town.refs.filter((ref) => !ridge(ref));
// Names the steps above miss: [who, as printed, book number, chapter, verse].
const MORE = [["Gilead@Num.26.29", "Gilead", 12, 7, 18], ["Joshua@Luk.3.29", "Jesus", 41, 3, 29], ["Judah@Luk.3.30", "Judas", 41, 3, 30], ["Jesse@Rut.4.17", "Ishai", 12, 2, 12],
  ["Uzza@1Ch.8.7", "Vzza", 12, 8, 7], ["Judah@Gen.29.35", "Iudas", 39, 1, 2], ["Jehoiakim@2Ki.23.34", "Iakim", 39, 1, 11]];
for (const [id, form, ...ref] of MORE) {
  const e = names.get(id);
  if (!e || !TRANSLATIONS.some((t) => has(text[t][ref[0]][ref[1] - 1][ref[2] - 1], form))) throw new Error(`MORE is out of date: ${id} ${form}`);
  e.f.add(form);
  if (!e.refs.some((r) => r.join() === ref.join())) e.refs.push(ref);
}
// Spellings that are half of a longer name ("God" from "House of God") or a mistake in the source.
const COMMON = new Set("God Blood Skull Palms South Red Salt Justice Slaughter Water Corner Dung Fish Fountain Horse Sheep Pavement".split(" "));
const WRONG = new Set(["Jesus Barabbas@Mat.27.16", "David Judah@Gen.29.35", "Shallum Jehoiachin@2Ki.24.6", "Nodab Kedemah@Gen.25.15", "Gentile Javan@Gen.10.2", "Ephraim Ebal_Mount@Deu.11.29",
  "Philistines Great_Sea@Exo.23.31", "Lebanon House_of_the_Forest@1Ki.7.2", "Galilee Judea@Ezr.9.9", "Judea Galilee@Jos.12.23", "East East_Gate@Neh.3.29", "Destruction Abaddon@Job.26.6", "Magdalene Magadan@Mat.15.39", "Israel Jezreel@Jos.15.56", "Asia Achaia@Act.18.12",
  "Syria Edom@Gen.32.3", "Syrian Edom@Gen.32.3", "Judah Kiriath-jearim@Jos.9.17", "Iudah Kiriath-jearim@Jos.9.17", "Valley of Baca Topheth@Jos.15.8", "Baca Topheth@Jos.15.8"]);

/* Two places under one id. TIPNR files Cana of Galilee with Kanah in Lebanon, and Arimathea with Mizpah; OpenBible has a record
   for each verse. Where a verse's own record is somewhere else, and the verse doesn't print the first place's name (or both places
   have the same name), the verse goes to a new entry. ONE are peoples and lands that only look like two. */
const ONE = new Set(["Babylon@Gen.10.10", "Assyria@Gen.2.14", "Chaldea@Gen.11.28", "Greece@Isa.66.19", "Paddan@Gen.25.20", "Cush@Gen.2.13", "Euphrates@Gen.2.14", "Bashan@Num.21.33"]);
const recordsAt = new Map();
for (const p of all) for (const v of versesOf(p)) recordsAt.set(v, [...(recordsAt.get(v) || []), p]);
const apart = (a, b) => { const [p, q] = [a, b].map((s) => s.split(",").map(Number)); return Math.hypot((p[0] - q[0]) * 111, (p[1] - q[1]) * 93); }; // km
for (const [id, e] of [...names]) {
  if (e.s !== "p" || !e.ll || ONE.has(id)) continue;
  const forms = [...e.f].filter((f) => !COMMON.has(f) && !WRONG.has(`${f} ${id}`)), moved = new Map();
  for (const ref of e.refs) {
    const here = (recordsAt.get(ref.join(".")) || []).map((p) => [p, whereIs(p)]).filter(([p, w]) => forms.some((f) => f.toLowerCase() === bare(p)));
    if (!here.length || here.some(([, w]) => !w.ll || apart(w.ll, e.ll) < 3)) continue;
    const [place] = here[0], same = bare(place) === e.n.toLowerCase();
    if (!same && says(ref, [e.n])) continue;
    if ([...names.values()].some((o) => o !== e && o.s === "p" && [...o.f].some((f) => f.toLowerCase() === bare(place)) && o.refs.some((r) => r.join() === ref.join()))) continue;
    moved.set(place, [...(moved.get(place) || []), ref]);
  }
  for (const [place, list] of moved) {
    const title = place.friendly_id.replace(/ \d+$/, "");
    if (title !== e.n) list.push(...e.refs.filter((r) => ![...moved.values()].flat().includes(r) && says(r, [title]) && !says(r, [e.n]))); // Arimathea in Luke
    const n = place.friendly_id.replace(/ \d+$/, ""), [b, c, v] = list[0];
    let key = `${n.replace(/ /g, "_")}@${CODES[b]}.${c}.${v}`;
    if (names.has(key)) key += "b";
    names.set(key, { n, s: "p", ...whereIs(place), f: new Set([n, ...forms.filter((f) => list.some((r) => says(r, [f])))]), g: new Set(), refs: list });
    e.refs = e.refs.filter((r) => !list.includes(r));
    if (process.env.SHOW) console.log("SPLIT", id, "->", key, list.length, names.get(key).how, names.get(key).at, [...names.get(key).f].join("/"));
  }
}
// Places OpenBible can't pin or pins badly for a map: a river at its mouth, Italy on top of Rome.
const SPOTS = {
  "Sinai@Exo.3.1": { ty: "mountain", how: 1, ll: "28.539,33.975", at: "Jebel Musa in southern Sinai" }, // where tradition has put it since the 300s
  "Antipatris@Act.23.31": { ty: "settlement", how: 3, ll: "32.105,34.93", at: "Tell Ras el Ain" }, // the same mound as Aphek
  "Euphrates@Gen.2.14": { ll: "35.3,40.1" }, "Tigris@Gen.2.14": { ll: "34.6,43.7" }, "Nile@Gen.41.1": { ll: "29.9,31.25" }, "Jordan@Gen.13.10": { ll: "32.1,35.55" }, "Italy@Act.10.1": { ll: "42.7,12.9" },
};
for (const [id, spot] of Object.entries(SPOTS)) { if (!names.has(id)) throw new Error(`SPOTS is out of date: ${id}`); Object.assign(names.get(id), spot); }

const kept = new Map();
for (const [id, e] of names) {
  for (const f of e.f) if (COMMON.has(f) || WRONG.has(`${f} ${id}`)) e.f.delete(f);
  e.refs = e.refs.filter((ref) => says(ref, [...e.f, ...e.g])); // only verses where some translation prints the name
  const forms = used(e, e.f), group = used(e, e.g).filter((x) => !forms.includes(x));
  if (forms.length || group.length) kept.set(id, { forms, group });
}
const lines = [];
for (const [id, { forms, group }] of kept) {
  const { f, g, refs, ...rest } = names.get(id);
  for (const k of ["fa", "mo", "si", "sp", "ch"]) if (rest[k]) { rest[k] = rest[k].filter((p) => kept.has(p) && p !== id); if (!rest[k].length) delete rest[k]; }
  lines.push(`${JSON.stringify(id)}:${JSON.stringify({ ...rest, ...(forms.length === 1 && forms[0] === rest.n ? {} : { f: forms }), ...(group.length ? { g: group } : {}), r: pack(refs) })}`);
}
const note = "Generated by scripts/build/build-bible-names.mjs. Do not edit; hand-written entries go in glossary.json.";
const credit = "Names: TIPNR, STEPBible.org (Tyndale House Cambridge), CC BY 4.0. Places: Bible Geocoding Data, OpenBible.info, CC BY 4.0. Trimmed and reformatted.";
await fs.writeFile(path.join(DATA, "names.json"), `{"note":${JSON.stringify(note)},"credit":${JSON.stringify(credit)},"names":{\n${lines.join(",\n")}\n}}\n`);
console.log(`${lines.length} names written.`);

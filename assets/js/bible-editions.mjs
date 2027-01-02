// Famous printings for the Bible reader: each sets the chapter in that Bible's page, type and paper.
//
// The pages themselves (columns, turning, paper grain) are the book reader's, in reader-pages.mjs. The looks are in
// assets/css/pages/bible-editions.css. To add one: an entry here and a block there; the Display panel lists these by itself.
//
// `cols` is text columns on a page, `lines` starts every verse on a new line, `evenFrom` is the narrowest column (in
// ems) whose right edge is kept even, `words` is the translation that goes with the printing. Every one has `single`:
// a chapter that fits on one page opens as one page, not beside an empty one.

const LAID = { fibres: 150, flecks: 70, mottle: 13, laid: 0.5 };

export const PRINTINGS = {
  gutenberg: {
    name: "Gutenberg", date: "about 1455", cols: 2, lines: false, evenFrom: 12, narrowest: 12.5,
    fonts: ['400 1em "Bible Blackletter"', '400 1em "Reader Uncial"'],
    line: { tight: 1.2, normal: 1.32, loose: 1.56 },
    paper: { ...LAID, seed: 1455 },
    about: "Mainz, Germany. The first major book printed in Europe with movable type, in letters that copy a scribe's hand. Red and blue were added by hand afterwards. The real one is in Latin, and its verses have no numbers.",
  },
  geneva: {
    name: "Geneva", date: "1560", cols: 2, lines: true, evenFrom: 14, words: "gen",
    fonts: ['400 1em "Reader Fell"'],
    line: { tight: 1.18, normal: 1.3, loose: 1.54 },
    paper: { ...LAID, mottle: 15, seed: 1560 },
    about: "Geneva, Switzerland. The first whole English Bible with numbered verses, set in plain roman type when most English Bibles were still in black letter.",
  },
  king1611: {
    name: "King James", date: "1611", cols: 2, lines: true, evenFrom: 12, narrowest: 12.5, words: "kjv",
    fonts: ['400 1em "Bible Blackletter"', '400 1em "Reader Fell"'],
    line: { tight: 1.2, normal: 1.32, loose: 1.56 },
    paper: { ...LAID, mottle: 15, seed: 1611 },
    about: "London, England. Robert Barker's large church Bible: black letter in two ruled columns, with ornamental capitals. The spelling here is from the 1769 edition.",
  },
  baskerville: {
    name: "Baskerville", date: "1763", cols: 2, lines: true, evenFrom: 15, words: "kjv",
    fonts: ['400 1em "Bible Baskerville"'],
    line: { tight: 1.34, normal: 1.5, loose: 1.74 },
    paper: { fibres: 60, flecks: 20, mottle: 7, seed: 1763 },
    about: "Cambridge, England. John Baskerville designed his own type, made his own ink and developed smoother paper. This large Bible is his best-known work.",
  },
  doves: {
    name: "Doves Press", date: "1903–05", cols: 1, lines: false, words: "kjv",
    fonts: ['400 1em "Bible Cardo"'],
    line: { tight: 1.24, normal: 1.38, loose: 1.6 },
    paper: { ...LAID, mottle: 9, flecks: 30, seed: 1903 },
    about: "London, England. No pictures or borders, only fine type and red capitals. Edward Johnston's long red I runs down the whole first page of Genesis.",
  },
  india: {
    name: "Oxford India paper", date: "from 1875", cols: 2, lines: true, evenFrom: 15, words: "kjv",
    fonts: ['400 1em "Reader Old Standard"', '700 1em "Reader Old Standard"'],
    line: { tight: 1.2, normal: 1.34, loose: 1.58 },
    paper: { fibres: 40, flecks: 8, mottle: 5, seed: 1875 },
    about: "Oxford, England. Paper so thin and tough that a whole Bible was light enough to carry. You can just see the lines on the other side.",
  },
};

for (const printing of Object.values(PRINTINGS)) printing.single = true;

/** 1 to 3999 in Roman numerals, as old Bibles number their chapters. */
export function roman(n) {
  let out = "";
  for (const [value, mark] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) {
    while (n >= value) { out += mark; n -= value; }
  }
  return out;
}

/** Splits a chapter's opening words for its large capital: [capital, rest of the first word, everything after]. */
export function opening(text) {
  const m = /^([^\p{L}]*\p{L})([\p{L}'’]*)([\s\S]*)$/u.exec(text);
  return m ? [m[1], m[2], m[3]] : ["", "", text];
}

/** The chapter heading as the printing words it. A psalm is headed as a psalm in every one. */
export function chapterHeading(key, ch, psalm = false) {
  if (psalm) return `Psalm ${key === "india" ? ch : roman(ch)}${key === "india" || key === "gutenberg" || key === "doves" ? "" : "."}`;
  if (key === "india") return `Chapter ${ch}`;
  if (key === "gutenberg") return roman(ch);
  if (key === "doves") return `Chapter ${roman(ch)}`;
  return `Chap. ${roman(ch)}.`;
}

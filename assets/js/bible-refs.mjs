// What the Bible reader calls a place in the Bible. Each psalm is its own song, so it is "Psalm 23", never "Psalms, chapter 23".
// Five books have one chapter, so they go by the book's name alone, and their verses by number: "Jude 3".
// Every label in the reader comes from here. A book is an entry of assets/data/bible/books.json.

export const isPsalms = (b) => b.slug === "psalms";
export const isSingle = (b) => b.verses.length === 1;

/** "chapter" or "psalm": what the book is counted in. */
export const unitOf = (b) => (isPsalms(b) ? "psalm" : "chapter");

/** What someone has open: a "chapter", a "psalm" or a whole "book". */
export const openUnit = (b) => (isSingle(b) ? "book" : unitOf(b));

/** "Genesis 12", "Psalm 23", "Jude" */
export const placeName = (b, ch) => (isPsalms(b) ? `Psalm ${ch}` : isSingle(b) ? b.name : `${b.name} ${ch}`);

/** The place without its book where the book is already named: "Chapter 12", "Psalm 23", "Jude" */
export const partName = (b, ch) => (isPsalms(b) || isSingle(b) ? placeName(b, ch) : `Chapter ${ch}`);

/** "Genesis 12:6", "Psalm 23:1–3", "Jude 3". `verses` is a number or ready text such as "1–3,5"; `name` a shorter book name. */
export function verseName(b, ch, verses, name = isPsalms(b) ? "Psalm" : b.name) {
  return isSingle(b) ? `${name} ${verses}` : `${name} ${ch}:${verses}`;
}

/** Chapter and verses from a typed reference's numbers. "Jude 3" is verse 3 and "Jude 3-5" is verses 3 to 5; "Jude 1" is the book. */
export function readNumbers(b, ch, v1 = 0, v2 = 0, to = 0) {
  if (isSingle(b) && !v1 && (ch > 1 || to > ch)) return { ch: 1, v1: Math.min(ch, b.verses[0]), v2: Math.min(to, b.verses[0]) };
  return { ch: ch ? Math.min(Math.max(1, ch), b.verses.length) : 0, v1, v2 };
}

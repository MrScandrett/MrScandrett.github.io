import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  CURATED_QUERIES,
  SAFE_STARTERS,
  checkSafety,
  getSuggestions,
  getSearchResult
} = require("../assets/js/lessons/ngram-search.js");

test("checkSafety blocks profanity, explicit terms, violence, drugs, self-harm, and obfuscated bypasses", () => {
  const blockedInputs = [
    "fuck",
    "shit",
    "bitch",
    "porn",
    "sh1t",
    "f*ck",
    "b*tch",
    "p0rn",
    "k1ll",
    "f u c k",
    "s.h.i.t",
    "fuuuuuck",
    "shiiiit",
    "how to make a bomb",
    "kill yourself",
    "buy weed",
    "school shooting",
    "cocaine",
    "vodka",
    "nigger"
  ];

  for (const sample of blockedInputs) {
    const res = checkSafety(sample);
    assert.equal(res.safe, false, `Expected "${sample}" to be blocked`);
    assert.ok(res.reason && res.reason.length > 0, `Expected a safety reason for "${sample}"`);
    assert.equal(res.reason.toLowerCase().includes(sample.toLowerCase()), false, "Safety reason must never echo blocked term");
  }
});

test("checkSafety allows innocent classroom and Scunthorpe-prone words", () => {
  const safeWords = [
    "class",
    "hello",
    "shell",
    "skill",
    "method",
    "potato",
    "pottery",
    "analysis",
    "document",
    "title",
    "compass",
    "peacock",
    "skyscraper",
    "seaweed",
    "begun",
    "studies",
    "dinosaur",
    "cucumber",
    "glass",
    "grass",
    "assignment",
    "circumference",
    "sextant",
    "classic",
    "pass",
    "mass",
    "saltwater",
    "prickly pear cactus",
    "spicy food",
    "fire retardant",
    "how does the human heart pump blood"
  ];

  for (const word of safeWords) {
    const res = checkSafety(word);
    assert.equal(res.safe, true, `Expected "${word}" to be allowed, got reason: ${res.reason}`);
  }
});

test("every curated K-12 query and answer passes checkSafety", () => {
  assert.ok(CURATED_QUERIES.length >= 180, `Expected at least 180 curated queries, got ${CURATED_QUERIES.length}`);
  for (const entry of CURATED_QUERIES) {
    assert.equal(checkSafety(entry.query).safe, true, `Curated query flagged: ${entry.query}`);
    assert.equal(checkSafety(entry.answer).safe, true, `Curated answer flagged for: ${entry.query}`);
  }
});

test("getSuggestions returns ranked safe completions across input patterns", () => {
  const emptyRes = getSuggestions("", 6);
  assert.equal(emptyRes.blocked, false);
  assert.equal(emptyRes.suggestions.length, 6);

  const singleW = getSuggestions("w", 6);
  assert.equal(singleW.blocked, false);
  assert.ok(singleW.suggestions.length > 0);
  assert.ok(singleW.suggestions.every((s) => s.text.toLowerCase().startsWith("w")));

  const singleH = getSuggestions("h", 6);
  assert.equal(singleH.blocked, false);
  assert.ok(singleH.suggestions.length > 0);

  const whyIsThe = getSuggestions("why is the", 6);
  assert.equal(whyIsThe.blocked, false);
  assert.ok(whyIsThe.suggestions.some((s) => s.text === "why is the sky blue"));
  assert.ok(whyIsThe.ghost.length > 0);

  const howDo = getSuggestions("how do", 6);
  assert.equal(howDo.blocked, false);
  assert.ok(howDo.suggestions.length >= 4);

  const whoInvented = getSuggestions("who invented", 6);
  assert.equal(whoInvented.blocked, false);
  assert.ok(whoInvented.suggestions.some((s) => s.text.includes("computer") || s.text.includes("printing press")));

  const partialWord = getSuggestions("why is the sk", 6);
  assert.equal(partialWord.blocked, false);
  assert.ok(partialWord.suggestions.some((s) => s.text.startsWith("why is the sky")));

  const novelCombo = getSuggestions("can a dog", 6);
  assert.equal(novelCombo.blocked, false);
  assert.ok(novelCombo.suggestions.length > 0);

  const unknownSafe = getSuggestions("purple banana", 6);
  assert.equal(unknownSafe.blocked, false);
  assert.equal(unknownSafe.suggestions.length, 6);
  assert.ok(unknownSafe.suggestions.every((s) => s.text.startsWith("purple banana ")));
  assert.ok(unknownSafe.suggestions.every((s) => checkSafety(s.text).safe));
});

test("getSuggestions blocks unsafe input cleanly with safe starters and no leaked terms", () => {
  const blocked = getSuggestions("how to make a bomb", 6);
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.suggestions.length, 0);
  assert.equal(blocked.ghost, "");
  assert.deepEqual(blocked.safeStarters, SAFE_STARTERS);
  assert.equal(blocked.reason.toLowerCase().includes("bomb"), false);

  const resultBlocked = getSearchResult("f*ck");
  assert.equal(resultBlocked.blocked, true);
  assert.equal(resultBlocked.summary.toLowerCase().includes("fuck"), false);
});

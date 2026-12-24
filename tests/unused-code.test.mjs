import test from "node:test";
import assert from "node:assert/strict";
import { findUnused } from "../scripts/check/check-unused-code.mjs";

const run = (files) => findUnused(Object.keys(files), (f) => files[f]);

test("a file nothing names is unused, and naming itself doesn't count", () => {
  assert.deepEqual(run({
    "index.html": '<script src="assets/js/used.js"></script>',
    "assets/js/used.js": 'import "./lessons/part.mjs"',
    "assets/js/lessons/part.mjs": "",
    "assets/js/dead.js": "// dead.js",
  }), ["assets/js/dead.js"]);
});

test("a longer name doesn't cover a shorter one, and tests and docs don't count", () => {
  assert.deepEqual(run({
    "index.html": '<script src="assets/js/design-home.js"></script>',
    "assets/js/design-home.js": "",
    "assets/js/home.js": "",
    "tests/home.test.mjs": 'import "../assets/js/home.js"',
  }), ["assets/js/home.js"]);
});

test("skins in the registry are used", () => {
  assert.deepEqual(run({
    "index.html": '<script src="assets/js/skin-registry.js"></script>',
    "assets/js/skin-registry.js": '{"id": "museum"}, { id: "glass" }',
    "assets/css/skins/museum.css": "",
    "assets/css/skins/old.css": "",
  }), ["assets/css/skins/old.css"]);
});

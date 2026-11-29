// Farmland Fury: Round-Up draws its farm days as text maps. Every day must be winnable:
// rectangular, fenced in, one start and one dinner bell, and every animal, key and the
// bell reachable from the start once the keys found on the way open their gates.
import test from "node:test";
import assert from "node:assert/strict";
import { DAYS, mapProblems, reachable } from "../student-projects/Ivan/farmland-fury/maps.js";

test("every Farmland Fury day is a valid, winnable map", () => {
  assert.ok(DAYS.length >= 3);
  for (const day of DAYS) {
    assert.deepEqual(mapProblems(day.map), [], day.name);
    assert.ok(/[cgspwX]/.test(day.map.join("")), `${day.name} has animals`);
  }
});

test("a locked room stays locked without its key", () => {
  const map = [
    "#######",
    "#P..#E#",
    "#...G.#",
    "#######"
  ];
  const W = map[0].length;
  assert.ok(!reachable(map).has(1 * W + 5), "bell behind a red gate with no key");
  assert.ok(mapProblems(map).some((p) => p.includes("no red key")));
  const withKey = ["#######", "#PK.#E#", "#...G.#", "#######"];
  assert.deepEqual(mapProblems(withKey), []);
});

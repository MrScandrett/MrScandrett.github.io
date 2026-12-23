// The water, moss, ferns and mist in Crawlspace are only for looking at. These
// tests hold them to that: nothing here may change, hide or give away the game.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../student-projects/Mr. Scandrett/crawlspace/engine.js";
import { createTileLayer } from "../student-projects/Mr. Scandrett/crawlspace/assets.js";
import { createMist, createSite, createWater, paintKnown, plant, surveySite } from "../student-projects/Mr. Scandrett/crawlspace/scenery.js";

const GAMES = ["classic", "expedition"].flatMap((mode) =>
  ["lantern", "orchard", "w1-4", "damp", "seven"].map((seed) => createGame({ mode, seed })));

function dress(game) {
  const site = createSite();
  const survey = surveySite(site, game);
  const layers = plant(site, survey, game);
  createWater(site, survey);
  createMist(site, survey);
  paintKnown(site, game);
  const spots = layers.flatMap((layer, i) => layer.userData.cells.map((c) => ({ ...c, layer: i })));
  return { data: site.site.image.data.slice(), survey, spots, piers: layers[0].userData.cells };
}

test("dressing a level leaves the game exactly as it was", () => {
  for (const game of GAMES) {
    const before = JSON.stringify(game.snapshot());
    dress(game);
    assert.equal(JSON.stringify(game.snapshot()), before);
  }
});

test("the same dungeon always grows the same way", () => {
  for (const game of GAMES) {
    const a = dress(game), b = dress(game);
    assert.deepEqual(a.data, b.data);
    const place = ({ layer, x, y, size }) => [layer, x, y, size];
    assert.deepEqual(a.spots.map(place), b.spots.map(place));
  }
});

test("water, plants and stones keep off the stairs and the puzzles", () => {
  for (const game of GAMES) {
    const { spots, survey } = dress(game);
    const busy = new Set(game.fixtures.map((f) => `${f.x},${f.y}`));
    game.tiles.forEach((line, y) => [...line].forEach((t, x) => {
      if (t !== ">") return;
      busy.add(`${x},${y}`);
      assert.equal(survey.water(x + 0.5, y + 0.5), 0, "the stairs are dry");
    }));
    for (const s of spots) assert.ok(!busy.has(`${s.col},${s.row}`), `something grows at ${s.col},${s.row}`);
  }
});

test("nothing gives a secret room away", () => {
  let secrets = 0;
  for (const game of GAMES) {
    const { piers } = dress(game);
    for (const { x, y, w, h } of game.rooms.filter((r) => r.secret)) {
      secrets++;
      const shared = (c, r) => game.rooms.some((o) => !o.secret && (c === o.x - 1 || c === o.x + o.w) && (r === o.y - 1 || r === o.y + o.h));
      for (const [c, r] of [[x - 1, y - 1], [x + w, y - 1], [x - 1, y + h], [x + w, y + h]]) {
        assert.ok(shared(c, r) || !piers.some((p) => p.col === c && p.row === r));
      }
    }
  }
  assert.ok(secrets > 0, "the test dungeons have secret rooms in them");
});

test("only real cracks look like cracks on top of a wall", () => {
  const cells = Array.from({ length: 200 }, (_, i) => ({ col: i, row: 0, x: i, y: 0, seed: i * 4093 }));
  const slabs = (kind) => {
    const { array } = createTileLayer(kind, cells, createSite()).geometry.attributes.pick;
    return new Set(Array.from({ length: cells.length }, (_, i) => array[i * 2] + array[i * 2 + 1] * 2));
  };
  assert.deepEqual([...slabs("wallCap")].sort(), [0, 1], "slabs 2 and 3 are the cracked ones");
  assert.equal(slabs("floor").size, 4);
});

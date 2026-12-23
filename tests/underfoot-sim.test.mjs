// Underfoot (student-projects/Mr. Scandrett/underfoot) — ant colony simulation.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../student-projects/Mr. Scandrett/underfoot/sim.mjs";

const run = (g, seconds) => { for (let i = 0; i < Math.round(seconds * 30); i++) S.step(g, 1 / 30); };

function fingerprint(g) {
  return JSON.stringify({
    t: g.t.toFixed(3),
    ants: g.ants.map((a) => [a.id, a.layer, a.x.toFixed(2), a.y.toFixed(2), a.cx.toFixed(2), a.cy.toFixed(2), a.hp.toFixed(2)]),
    food: g.colonies.map((c) => c.food.toFixed(3)),
    cells: Array.from(g.nest.cells).join(""),
  });
}

test("same seed and commands play out identically", () => {
  const a = S.createGame({ seed: 12 });
  const b = S.createGame({ seed: 12 });
  for (const g of [a, b]) { S.placeRoom(g, "nursery", 27, 10); S.setSoldierShare(g, 0.4); }
  run(a, 90);
  run(b, 90);
  assert.equal(fingerprint(a), fingerprint(b));
});

test("diggers dig out reachable marks and leave unreachable ones alone", () => {
  const g = S.createGame({ seed: 99 });
  // Find a column of plain dirt right of the starter tunnel, from row 12 down.
  const col = 41;
  let marked = 0;
  for (let r = 12; r <= 18; r++) if (S.designate(g, col, r, true)) marked++;
  assert.ok(marked > 0, "marked some dirt");
  // An island of marks far from any tunnel.
  const island = [];
  for (let c = 6; c <= 8; c++) if (S.designate(g, c, 34, true)) island.push(S.nestIndex(c, 34));
  const reach = S.reachableMarks(g);
  for (const i of island) assert.equal(reach[i], 0, "island marks are unreachable");
  run(g, 120);
  for (let r = 12; r <= 18; r++) {
    const i = S.nestIndex(col, r);
    if (g.nest.marks[i] || g.nest.cells[i] === S.OPEN) assert.equal(g.nest.cells[i], S.OPEN, `cell ${col},${r} dug`);
  }
  for (const i of island) assert.equal(g.nest.cells[i], S.DIRT, "island not dug");
  assert.ok(g.stats.dug >= marked);
});

test("rooms are validated, connected, built, and change the colony's limits", () => {
  const g = S.createGame({ seed: 5 });
  assert.equal(S.roomProblem(g, "granary", 0, 10), "Too close to the edge.");
  assert.match(S.roomProblem(g, "granary", 33, 10) || "", /overlaps/);
  const cap0 = S.foodCap(g);
  // Directly right of the queen's chamber (cols 33–39, rows 10–12): touches open tunnel.
  const res = S.placeRoom(g, "granary", 40, 10);
  assert.ok(res.ok, res.reason);
  assert.equal(res.connected, true);
  run(g, 150);
  assert.equal(S.roomCount(g, "granary"), 1, "granary got built");
  assert.equal(S.foodCap(g), cap0 + 100);
  // A plan can be cancelled while it's still unbuilt.
  const far = S.placeRoom(g, "barracks", 4, 30);
  if (far.ok) {
    assert.equal(far.connected, false);
    assert.ok(S.cancelRoom(g, far.room.id));
    assert.equal(S.roomCount(g, "barracks"), 0);
  }
});

test("job sliders steer the worker split", () => {
  const g = S.createGame({ seed: 3 });
  S.setAlloc(g, { forage: 20, dig: 20, nurse: 60 });
  run(g, 3);
  const c = S.colonyCounts(g, 0);
  assert.ok(c.nurse >= c.forage, `nurses ${c.nurse} vs foragers ${c.forage}`);
  assert.ok(Math.abs(c.nurse - Math.round(c.workers * 0.6)) <= 1);
});

test("squish kills what's under it, then recharges", () => {
  const g = S.createGame({ seed: 8 });
  const ant = g.ants.find((a) => a.layer === "surface" && a.col === 1);
  const { x, y } = ant;
  assert.equal(S.usePower(g, "squish", x, y), true);
  assert.ok(ant.dead);
  assert.equal(S.usePower(g, "squish", x, y), false, "on cooldown");
  run(g, 16);
  assert.equal(S.usePower(g, "squish", 900, 900), true, "recharged");
  const before = g.foods.length;
  assert.equal(S.usePower(g, "crumbs", 700, 700), true);
  assert.equal(g.foods.length, before + 1);
});

test("the exterminator warns, walks in, sprays and leaves", () => {
  const g = S.createGame({ seed: 21 });
  g.humanT = 1;
  run(g, 2);
  assert.ok(g.human && g.human.phase === "warn");
  assert.ok(g.log.some((l) => /pest-control/.test(l.text)));
  let sawSpray = false;
  for (let i = 0; i < 30 * 120 && g.human; i++) {
    S.step(g, 1 / 30);
    if (g.clouds.length) sawSpray = true;
  }
  assert.ok(sawSpray, "sprayed poison");
  assert.equal(g.human, null, "left the yard");
});

test("ten minutes of play keeps the world sane", () => {
  const g = S.createGame({ seed: 31, difficulty: "hard" });
  S.placeRoom(g, "nursery", 27, 10);
  S.setMarker(g, "rally", 1420, 300);
  run(g, 600);
  for (const a of g.ants) {
    for (const k of ["x", "y", "cx", "cy", "hp", "heading"]) assert.ok(Number.isFinite(a[k]), `ant ${a.id} ${k}`);
    if (a.layer === "surface") {
      assert.ok(a.x >= 0 && a.x <= S.WORLD.w && a.y >= 0 && a.y <= S.WORLD.h, "inside the yard");
    } else {
      assert.ok(S.isOpen(g.nest, Math.floor(a.cx), Math.floor(a.cy)), "underground ants stand in tunnels");
    }
  }
  for (const c of g.colonies) assert.ok(c.food >= 0 && Number.isFinite(c.food));
  assert.ok(g.colonies[0].food <= S.foodCap(g) + 1e-9);
  assert.ok(g.history.length > 100);
  const eff = S.efficiency(g);
  assert.ok(Number.isFinite(eff.perMin) && /^[A-DF]$/.test(eff.grade));
});

test("drawn nursery keeps a concave footprint through planning, cancellation and hatching slots", () => {
  const g=S.createGame({seed:17});
  const tiles=[];
  for(let r=23;r<29;r++) for(let c=5;c<11;c++){
    const i=S.nestIndex(c,r);
    g.nest.cells[i]=S.DIRT;
    if(c<7 || r>26) tiles.push(i);
  }
  const hole=S.nestIndex(9,24);
  S.designate(g,9,24);
  assert.equal(S.placeDrawnRoom(g,"nursery",tiles.slice(0,10)).ok,false);
  assert.equal(S.placeDrawnRoom(g,"nursery",[...tiles,hole]).ok,false);
  const plan=S.placeDrawnRoom(g,"nursery",tiles);
  assert.ok(plan.ok);
  assert.equal(S.roomAt(g.nest,9,24),null);
  assert.ok(S.cancelRoom(g,plan.room.id));
  assert.equal(g.nest.marks[hole],1);
  for(const i of tiles) g.nest.cells[i]=S.OPEN;
  const {room}=S.placeDrawnRoom(g,"nursery",tiles);
  assert.ok(room.built);
  for(let slot=0;slot<8;slot++){
    const {c,r}=S.broodCell(g,{loc:room.id,slot});
    assert.ok(tiles.includes(S.nestIndex(c,r)));
  }
});

test("reassigning a fetching nurse clears fetch state and frees the egg and nursery slot", () => {
  const g = S.createGame({ seed: 19 });
  for (let r = 10; r < 13; r++) {
    for (let c = 40; c < 46; c++) {
      g.nest.cells[S.nestIndex(c, r)] = S.OPEN;
    }
  }
  g.nest.version++;
  const res = S.placeRoom(g, "nursery", 40, 10);
  assert.ok(res.ok && res.room.built);
  // Move a nurse to the far end of the nursery so she has a multi-step fetch path to the queen.
  S.setAlloc(g, { forage: 0, dig: 0, nurse: 100 });
  run(g, 1.5);
  const starterNurse = g.ants.find((a) => !a.dead && a.col === 0 && a.job === "nurse" && a.layer === "nest");
  assert.ok(starterNurse);
  starterNurse.cx = 45.5;
  starterNurse.cy = 11.5;
  starterNurse.path = null;
  starterNurse.thinkT = 0;
  let fetching = null;
  for (let i = 0; i < 30 * 6 && !fetching; i++) {
    S.step(g, 1 / 30);
    fetching = g.ants.find((a) => !a.dead && a.col === 0 && a.job === "nurse" && a.state === "fetch");
  }
  assert.ok(fetching, "a nurse started fetching an egg");
  const eggId = fetching.fetchId;
  // Reassign all workers to dig so the fetching nurse switches jobs mid-fetch.
  S.setAlloc(g, { forage: 0, dig: 100, nurse: 0 });
  run(g, 1.5);
  assert.notEqual(fetching.state, "fetch");
  assert.equal(fetching.fetchId, 0);
  assert.equal(fetching.fetchDest, 0);
  // Switch back to nurses and verify the egg gets carried to the nursery.
  S.setAlloc(g, { forage: 0, dig: 0, nurse: 100 });
  run(g, 15);
  assert.ok(g.colonies[0].brood.some((b) => b.id === eggId && b.loc === res.room.id) || g.stats.hatched > 0);
});

test("rival-vs-rival siege defeat attributes fall to rival colony", () => {
  const g = S.createGame({ seed: 23 });
  const rust = g.colonies[1];
  const amber = g.colonies[2];
  // Remove Amber defenders and place Rust soldiers right on Amber's mound.
  for (const a of g.ants) {
    if (a.col === amber.id) a.dead = true;
    else if (a.col === rust.id && a.caste === "soldier") {
      a.x = amber.entrance.x;
      a.y = amber.entrance.y;
    }
  }
  amber.nestHp = 1;
  amber.queenHp = 1;
  run(g, 5);
  assert.equal(amber.alive, false);
  assert.ok(g.log.some((l) => l.text.includes("A rival colony stormed its nest.")));
  assert.ok(!g.log.some((l) => l.text.includes("Your army stormed its nest.")));
});

test("isConnectedTiles distinguishes connected shapes from disconnected islands", () => {
  const connected = [
    S.nestIndex(10, 15), S.nestIndex(11, 15), S.nestIndex(12, 15),
    S.nestIndex(12, 16), S.nestIndex(12, 17),
  ];
  assert.equal(S.isConnectedTiles(connected), true);
  const disconnected = [
    S.nestIndex(10, 15), S.nestIndex(11, 15),
    S.nestIndex(14, 15), S.nestIndex(15, 15),
  ];
  assert.equal(S.isConnectedTiles(disconnected), false);
});

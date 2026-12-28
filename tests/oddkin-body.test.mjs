// Oddkin: Wild Worlds: the player's body on the real land of all four worlds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createPlayerBody } from '../student-projects/Johnathan/oddkin-wild-worlds/player-body.mjs';
import { placePushables } from '../student-projects/Johnathan/oddkin-wild-worlds/pushables.mjs';

const src = fs.readFileSync(new URL('../student-projects/Johnathan/oddkin-wild-worlds/game.js', import.meta.url), 'utf8');
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, `${from} is still in game.js`); return src.slice(a, b); };
const game = vm.createContext({ out: {} });
vm.runInContext(`const TAU=Math.PI*2, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t,
  smoothstep=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  ${cut('const PLANETS', 'const TRAITS')}${cut('const pond', '// Seamless')}${cut('function channelOffset', 'const geoCache')}
  out.pick=i=>{terrainPlanet=PLANETS[i];activePools=PLANETS[i].lava?volcanicPools:[pond];return PLANETS[i].name};
  out.ground=terrainHeight;`, game);
const { pick, ground } = game.out;
const RADIUS = 84, RUN = 9.2, DT = 1 / 60;
const make = (obstacles = []) => createPlayerBody({ ground, obstacles, radius: RADIUS, scale: .85 });
const run = (body, seconds, vx, vz, dt = DT, each = () => {}) => { for (let t = 0; t < seconds - 1e-9; t += dt) { body.move(dt, vx, vz, RUN); each(body); } };

for (let w = 0; w < 4; w++) {
  const name = pick(w);
  test(`${name}: walks every heading to the edge, feet on the ground, at full speed`, () => {
    pick(w);
    const body = make();
    for (let k = 0; k < 24; k++) {
      const a = k * Math.PI / 12, vx = Math.cos(a) * RUN, vz = Math.sin(a) * RUN;
      body.place(0, 0);
      let worst = 0, air = 0, frames = 0;
      while (Math.hypot(body.x, body.z) < RADIUS - 1 && frames++ < 700) {
        body.move(DT, vx, vz, RUN);
        worst = Math.max(worst, Math.abs(body.y - ground(body.x, body.z)));
        if (body.airborne) air++;
      }
      assert.ok(frames < 1.06 * (RADIUS - 1) / RUN * 60 + 10, `heading ${k * 15}: ${frames} frames`);
      assert.ok(worst < .25, `heading ${k * 15}: feet ${worst.toFixed(2)} m off the land`);
      assert.equal(air, 0, `heading ${k * 15}: never thrown into the air`);
      run(body, 1, vx, vz);
      assert.ok(body.edge && Math.hypot(body.x, body.z) <= RADIUS + 1e-6);
    }
  });
}

test('a jump is the same height at any frame rate, and lands once', () => {
  pick(0);
  for (const dt of [1 / 144, 1 / 60, 1 / 30, 1 / 20]) {
    const body = make(), start = body.y; let peak = 0, takeoffs = 0, air = 0;
    body.jump();
    run(body, 1.5, 0, 0, dt, (b) => { peak = Math.max(peak, b.y - start); takeoffs += b.tookOff; air += b.airborne ? dt : 0; });
    assert.equal(takeoffs, 1);
    assert.ok(peak > 1.4 && peak < 1.56, `${peak} m at ${dt}`);
    assert.ok(air > .6 && air < .8, `${air} s at ${dt}`);
    assert.equal(body.airborne, false);
  }
});

test('trees stop the body and let it slide round', () => {
  pick(0);
  const tree = { x: 0, z: 10, r: 1.2, top: ground(0, 10) + 5 }, body = make([tree]);
  run(body, 3, 0, RUN, DT, (b) => assert.ok(Math.hypot(b.x - tree.x, b.z - tree.z) > tree.r * .85));
  body.place(.5, 0);
  run(body, 3, 0, RUN);
  assert.ok(body.z > 12, 'slid past an off-centre tree');
});

test('a rock blocks walking, can be jumped onto, and gives a fall when left', () => {
  pick(0);
  const y = ground(0, 10), rock = { x: 0, z: 10, r: 1.6, top: y + 1.6, tiers: [[1.6, y + .9], [.8, y + 1.2]] }, body = make([rock]);
  body.place(0, 6);
  run(body, 1.5, 0, 4);
  assert.ok(body.z < 8.7 && body.onLand);
  body.jump(); run(body, .45, 0, 4); run(body, 1, 0, 0);
  assert.equal(body.onLand, false);
  assert.ok(body.y > y + .8 && !body.airborne, 'standing on the rock');
  let fell = false; run(body, 1, 0, RUN, DT, (b) => { fell ||= b.airborne; });
  assert.ok(fell && body.onLand);
});

/* ── Things to push ── */
const seeded = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
const place = (w) => { pick(w); return placePushables(w, { rnd: seeded(9100 + w * 77), ground, open: () => true }); };
const withThings = (loose) => createPlayerBody({ ground, obstacles: [], loose, radius: RADIUS, scale: .85 });
const thing = (kind, x, z) => ({ ...[0, 1, 2, 3].flatMap(place).find((o) => o.kind === kind), id: kind, x, z });
const spot = (item) => item.balls[0].p;

test('every world gets its nine things, and they lie still until touched', () => {
  for (let w = 0; w < 4; w++) {
    const loose = place(w), body = withThings(loose);
    assert.equal(loose.length, 9);
    const before = body.items.map((i) => [...spot(i)]);
    run(body, 3, 0, 0);
    body.items.forEach((item, i) => { assert.deepEqual(spot(item), before[i]); assert.ok(item.balls.every((b) => !b.awake)); });
  }
});

test('running into things moves them, light ones furthest, and they come to rest', () => {
  pick(0);
  const far = {};
  for (const kind of ['boulder', 'gourd', 'puff']) {
    const body = withThings([thing(kind, 0, 6)]), [item] = body.items;
    run(body, .75, 0, RUN); run(body, 15, 0, 0);
    far[kind] = Math.hypot(spot(item)[0], spot(item)[2] - 6);
    assert.ok(!item.balls[0].awake, `${kind} is still rolling`);
    assert.ok(Math.abs(spot(item)[1] - item.r - ground(spot(item)[0], spot(item)[2])) < .2, `${kind} rests on the land`);
  }
  assert.ok(far.boulder > .2 && far.gourd > far.boulder * 1.5 && far.puff > 2, JSON.stringify(far));
});

test('a log rolls as one piece', () => {
  pick(0);
  const body = withThings([thing('log', 0, 6)]), [item] = body.items, ends = () => Math.hypot(...item.balls[1].p.map((v, i) => v - item.balls[2].p[i]));
  const long = ends(), from = [...spot(item)];
  run(body, 1.5, 0, RUN, DT, () => assert.ok(Math.abs(ends() - long) < .06, `${ends()} m, was ${long}`));
  assert.ok(Math.hypot(spot(item)[0] - from[0], spot(item)[2] - from[2]) > .8);
});

test('things stay in the world, on the land, at any frame rate', () => {
  for (let w = 0; w < 4; w++) for (const dt of [1 / 60, 1 / 20]) {
    const loose = place(w), body = withThings(loose);
    for (let k = 0; k < 6; k++) {   // creatures barge into everything, always outwards
      for (const item of body.items) { const [x, , z] = spot(item), d = Math.hypot(x, z); body.nudge(x - x / d * .5, z - z / d * .5, .7); }
      run(body, .5, 0, 0, dt, () => body.items.forEach((item) => item.balls.forEach((b) => {
        assert.ok(Math.hypot(b.p[0], b.p[2]) <= RADIUS + .1);
        assert.ok(b.p[1] - ground(b.p[0], b.p[2]) > b.r * .6, `${item.id} sank`);
        assert.ok(Math.hypot(...b.v) < 10);
      })));
    }
  }
});

test('a thing that is taken away comes back where it began, after the player leaves', () => {
  pick(1);
  const body = withThings([thing('log', 0, 6)]), [item] = body.items, home = [...spot(item)];
  run(body, 1, 0, RUN); body.remove(item); run(body, 1, 0, 0);
  assert.ok(item.away);
  body.place(0, 60); run(body, .1, 0, 0);
  assert.ok(!item.away); assert.deepEqual(spot(item), home);
  run(body, 1, 0, 0); assert.deepEqual(spot(item), home);
});

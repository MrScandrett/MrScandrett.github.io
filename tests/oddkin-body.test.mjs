// Oddkin: Wild Worlds: the player's body on the real land of all four worlds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createPlayerBody } from '../student-projects/Johnathan/oddkin-wild-worlds/player-body.mjs';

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

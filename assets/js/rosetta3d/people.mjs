/* rosetta3d/people.mjs: the people of a level while it is played (pure: no DOM or Three.js). Their minds are data: see minds.mjs.
 *
 *   const people = createPeople(world, player, { says });
 *   people.step(dt);                       // game.mjs calls it after player.step()
 *   people.list → [{ id, data, body, state, seen, trip, away, prev }]
 *   people.enter(id, stateId); people.setAway(id, true);
 *
 * Every step each person senses (can I see the player?), thinks (does an exit of my state come true?), then acts (where to, how fast).
 * Their bodies are the same capsule controller as the player's, so stairs, slopes, lifts and doors behave the same for them.
 */
import { DEFAULTS, createCharacter } from './controller.mjs';
import { createNav } from './nav.mjs';

const WORK = 40;            // squares of path-finding all the people together may look at in one step
const CLOSE = 1.6;          // m: how near a follower comes
const HIDDEN = 0.6;         // × sight, when the player crouches
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function createPeople(world, player, { says } = {}) {
  let list = [], navs = new Map(), turn = 0, talking = null;

  /* The same dice every time, so a level plays the same way twice. */
  const dice = (word) => { let s = [...word].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
  function reset() {
    navs = new Map(); talking = null;
    list = (world.scene.people || []).map((data) => {
      const p = { id: data.id, data, home: { pos: data.pos, yaw: data.yaw }, away: false, seen: false, unseen: 1e9, spot: null, random: dice(data.id), stop: 0, leg: 1, spin: null };
      p.body = createCharacter(world, { height: data.height, walkSpeed: data.walk, runSpeed: Math.max(data.run, data.walk), step: DEFAULTS.step, gravity: player.config.gravity }, { home: () => p.home, hands: false });
      const size = `${data.height}`; if (!navs.has(size)) navs.set(size, createNav(world, { height: data.height, radius: p.body.radius, step: DEFAULTS.step }));
      p.nav = navs.get(size); p.prev = [...p.body.pos]; begin(p, data.states[0]); return p;
    });
    world.near = list.length ? (who) => (who === player ? list.filter((p) => !p.away).map((p) => p.body) : [player]) : null;
  }
  function begin(p, state) {
    p.state = state; p.time = 0; p.arrived = false; p.trip = p.next = null; p.goal = null; p.rest = 0; p.tries = 0; p.stuck = 0; p.look = null; p.fresh = true;
    if (state.do === 'patrol' && p.stop >= p.data.stops.length) p.stop = 0;
  }
  function enter(id, stateId) {
    const p = list.find((o) => o.id === id), s = p?.data.states.find((o) => o.id === stateId); if (!s || p.state === s) return;
    begin(p, s);
  }

  /* ── Senses ──────────────────────────────────────────────────────── */
  const touches = (p) => flat(p.body.pos, player.pos) < p.body.radius + player.radius + 0.12 && p.body.pos[1] < player.pos[1] + player.tall && p.body.pos[1] + p.body.tall > player.pos[1];
  function sees(p) {
    const { body, data } = p, d = flat(body.pos, player.pos); if (d > data.sight * (player.crouched ? HIDDEN : 1) || Math.abs(player.pos[1] - body.pos[1]) > data.sight) return false;
    if (d > 0.8 && Math.abs(wrap(Math.atan2(player.pos[0] - body.pos[0], player.pos[2] - body.pos[2]) - body.yaw)) > data.view * Math.PI / 360) return false;
    const eye = [body.pos[0], body.pos[1] + body.tall * 0.92, body.pos[2]];
    return [0.9, 0.5].some((h) => { const to = [player.pos[0] - eye[0], player.pos[1] + player.tall * h - eye[1], player.pos[2] - eye[2]], l = Math.hypot(...to); return l < 0.01 || !world.raycast(eye, to.map((v) => v / l), l); });
  }
  const passes = (p, e) => {
    const far = Math.hypot(...p.body.pos.map((v, i) => v - player.pos[i]));
    switch (e.when) {
      case 'sees': return p.seen;
      case 'lost': return Math.min(p.unseen, p.time) >= e.value;
      case 'hears': return player.speed > (player.config.walkSpeed + player.config.runSpeed) / 2 && player.grounded && far <= e.value;
      case 'near': return far < e.value;
      case 'far': return far > e.value;
      case 'touches': return touches(p);
      case 'arrives': return p.arrived;
      case 'after': return p.time >= e.value;
      default: return false;
    }
  };

  /* ── Walking somewhere ───────────────────────────────────────────── */
  /* What to walk round: loose things, and everyone standing about. */
  const bumps = (p, toPlayer) => [
    ...(world.physics?.bodies || []).filter((b) => !b.box.off && b !== world.physics.held).map((b) => ({ x: b.p[0], y: b.p[1], z: b.p[2], r: Math.max(b.box.reach[0], b.box.reach[2]) })),
    ...(toPlayer ? [] : [player]).concat(list.filter((o) => o !== p && !o.away).map((o) => o.body)).filter((c) => c.speed < 0.2 && flat(c.pos, p.body.pos) < 4).map((c) => ({ x: c.pos[0], y: c.pos[1], z: c.pos[2], r: c.radius })),
  ];
  /* Steers towards a place. Returns 'there', 'going' or 'stuck' (as close as it gets), and leaves the wanted movement in p.input. */
  function walk(p, to, { stop = 0.2, toPlayer = false } = {}) {
    const { body } = p, d = flat(body.pos, to), level = Math.abs(to[1] - body.pos[1]) < 1.2;
    if (d <= stop && level) return 'there';
    const old = p.trip;
    const again = !old || flat(old.to, to) > Math.max(0.6, d * 0.12) || Math.abs(old.to[1] - to[1]) > 1 || old.version !== world.version || (old.plan.done && !old.plan.reached && old.age > 2) || p.stuck > 0.8;
    if (again && (!p.next || flat(p.next.to, to) > 2) && (!old || old.age > 0.3 || old.version !== world.version)) {
      if (p.stuck > 0.8) { p.tries++; p.stuck = 0; }
      p.next = { to: [...to], version: world.version, age: 0, i: 0, plan: p.nav.plan(body.pos, to, { avoid: bumps(p, toPlayer) }) };
    }
    const trip = p.trip; if (!trip) return 'going';
    const { path } = trip.plan;
    while (trip.i < path.length - 1 && flat(body.pos, path[trip.i]) < 0.22) trip.i++;
    const aim = path[trip.i]; if (!aim) return trip.plan.reached ? 'going' : 'stuck';
    const x = aim[0] - body.pos[0], z = aim[2] - body.pos[2], l = Math.hypot(x, z), last = trip.i === path.length - 1;
    if (last && l < 0.12) return trip.plan.reached && !toPlayer && level ? 'there' : trip.plan.reached ? 'going' : 'stuck';
    const pace = last && !toPlayer ? Math.min(1, Math.max(0.25, l / 0.5)) : 1;
    p.input.x = x / l * pace; p.input.z = z / l * pace; p.input.run = !!p.state.fast;
    return 'going';
  }
  const face = (p, to) => { p.look = Math.atan2(to[0] - p.body.pos[0], to[2] - p.body.pos[2]); };

  function act(p, dt) {
    const { data, body } = p, away = flat(body.pos, player.pos);
    switch (p.state.do) {
      case 'patrol': {
        const { stops } = data; if (!stops.length) return;
        if (p.rest > 0) { p.rest -= dt; return; }
        if (p.arrived) return;
        const got = walk(p, stops[p.stop]);
        if (got === 'going' && p.tries < 4) return;
        p.tries = 0; p.rest = Math.max(data.rest, got === 'there' ? 0 : 1);   // a stop nobody can get to is skipped
        const n = stops.length;
        if (data.tour === 'round') p.stop = (p.stop + 1) % n;
        else if (p.stop + p.leg >= 0 && p.stop + p.leg < n) p.stop += p.leg;
        else if (data.tour === 'once') { if (got === 'there') { p.arrived = true; p.stop = 0; } } else { p.leg = -p.leg; p.stop = Math.min(n - 1, Math.max(0, p.stop + p.leg)); }
        return;
      }
      case 'wander': {
        if (p.rest > 0) { p.rest -= dt; return; }
        if (!p.goal) { const a = p.random() * Math.PI * 2, d = 1.5 + p.random() * 4.5, h = p.home.pos, at = p.nav.nearest([h[0] + Math.sin(a) * d, h[1], h[2] + Math.cos(a) * d], 0.8); if (at) p.goal = at; else p.rest = 0.2; return; }
        if (walk(p, p.goal) !== 'going' || p.tries > 1) { p.goal = null; p.tries = 0; p.rest = 0.5 + p.random() * 2.5; }
        return;
      }
      case 'watch': face(p, player.pos); return;
      case 'follow': if (away > CLOSE * (p.near ? 1.35 : 1) || Math.abs(player.pos[1] - body.pos[1]) > 1.2) { p.near = false; walk(p, player.pos, { stop: CLOSE, toPlayer: true }); if (away < 4) p.input.run &&= player.speed > data.walk * 1.1; } else { p.near = true; face(p, player.pos); } return;
      case 'chase': if (touches(p)) face(p, player.pos); else walk(p, player.pos, { stop: 0.05, toPlayer: true }); return;
      case 'flee': {
        // Of twelve ways to run, the one that ends farthest from the player, counting a little against turning round into them.
        if (!p.goal || p.fled > 0.7 || p.stuck > 0.5) {
          p.fled = 0; let best = -Infinity; const from = Math.atan2(body.pos[0] - player.pos[0], body.pos[2] - player.pos[2]);
          for (let i = 0; i < 12; i++) for (const d of [5, 2]) {
            const a = from + i * Math.PI / 6, to = [body.pos[0] + Math.sin(a) * d, body.pos[1], body.pos[2] + Math.cos(a) * d], at = p.nav.nearest(to, 0.6); if (!at) continue;
            const score = flat(at, player.pos) + (p.nav.straight(body.pos, at) ? 2 : -2) - Math.abs(wrap(a - from)) * 0.4; if (score > best) { best = score; p.goal = at; }
          }
          if (!p.goal) return;
        }
        p.fled = (p.fled || 0) + dt; if (walk(p, p.goal, { stop: 0.3 }) !== 'going') p.fled = 1; return;
      }
      case 'search': { if (!p.spot) p.spot = [...player.pos]; if (p.arrived) { p.look = (p.sweep ??= body.yaw) + Math.sin(p.time * 1.4) * 1.6; return; } p.sweep = undefined; if (walk(p, p.spot, { stop: 0.4 }) !== 'going' || p.tries > 2) p.arrived = true; return; }
      case 'go': { const z = world.scene.zones.find((o) => o.id === p.state.place); if (!z) return; if (!p.arrived && walk(p, [z.pos[0], z.pos[1] - z.size[1] / 2, z.pos[2]], { stop: 0.35 }) === 'there') p.arrived = true; return; }
      case 'home': if (p.arrived) { p.look = data.yaw * Math.PI / 180; return; } if (walk(p, p.home.pos) === 'there') p.arrived = true; return;
      default: if (flat(body.pos, p.home.pos) < 0.5) p.look = data.yaw * Math.PI / 180;
    }
  }

  function step(dt) {
    for (const p of list) {
      p.prev = [...p.body.pos]; p.input = { x: 0, z: 0, run: false }; p.look = null; if (p.away) continue;
      p.time += dt; if (p.trip) p.trip.age += dt;
      p.seen = sees(p); p.unseen = p.seen ? 0 : p.unseen + dt; if (p.seen) p.spot = [...player.pos];
      if (talking === p.id) { face(p, player.pos); p.trip = p.next = null; } else {
        if (p.fresh) { p.fresh = false; if (p.state.says) says?.(p, p.state.says); }
        const e = p.time > dt * 1.5 && p.state.exits.find((o) => o.to && passes(p, o)), s = e && p.data.states.find((o) => o.id === e.to);
        if (s) begin(p, s);
        act(p, dt);
      }
      const { body } = p, was = [...body.pos], wants = Math.hypot(p.input.x, p.input.z);
      body.config.gravity = player.config.gravity; body.step(dt, p.input);
      if (body.respawns) { body.respawns = 0; p.prev = [...body.pos]; }
      if (p.look !== null && wants < 0.05) body.yaw += wrap(p.look - body.yaw) * (1 - Math.exp(-8 * dt));
      p.stuck = wants > 0.2 && flat(was, body.pos) < 0.25 * wants * p.data.walk * dt ? p.stuck + dt : Math.max(0, p.stuck - dt * 2);
    }
    // Two people meeting in a doorway squeeze past each other, or they would stand there for ever.
    for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
      const a = list[i], b = list[k]; if (a.away || b.away || Math.abs(a.body.pos[1] - b.body.pos[1]) > 1.5) continue;
      const d = flat(a.body.pos, b.body.pos), touch = a.body.radius + b.body.radius; if (d >= touch) continue;
      const by = Math.min((touch - d) / 2, 0.6 * dt), n = d > 1e-4 ? [(a.body.pos[0] - b.body.pos[0]) / d, (a.body.pos[2] - b.body.pos[2]) / d] : [1, 0];
      a.body.pos[0] += (n[0] + n[1] * 0.5) * by; a.body.pos[2] += (n[1] - n[0] * 0.5) * by; b.body.pos[0] -= (n[0] + n[1] * 0.5) * by; b.body.pos[2] -= (n[1] - n[0] * 0.5) * by;
    }
    // Share this step's path-finding out, starting with someone else each time.
    let left = WORK;
    for (let i = 0; i < list.length && left > 0; i++) {
      const p = list[(turn + i) % list.length], n = p.next; if (!n) continue;
      left -= n.plan.run(left);
      if (n.plan.stale) p.next = null; else if (n.plan.done) { p.trip = n; p.next = null; p.stuck = 0; }
    }
    turn++;
  }
  return {
    reset, step, enter, get list() { return list; }, find: (id) => list.find((p) => p.id === id), says,
    setAway(id, away) { const p = list.find((o) => o.id === id); if (p) p.away = away; },
    /* Someone in a conversation stands still and faces the player. */
    set talking(id) { talking = id; }, get talking() { return talking; },
  };
}

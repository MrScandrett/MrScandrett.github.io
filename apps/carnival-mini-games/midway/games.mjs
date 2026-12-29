// The six games: their rules, scores and movement, with no drawing or sound. Points, prizes, ranks and the
// hammer's sums are the Purple Group's own from the 2D game; the studio's physics decides where things fly and fall.
import { BALL, CAN_X, COUNTER, ELEPHANTS, FERRIS, RING, RING_X, SHELF, TARGETS, buildFair } from './fair.mjs';

const TAU = Math.PI * 2, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), mod = (v, m) => ((v % m) + m) % m, SUB = 6;
export const MODES = ['ring', 'wheel', 'sling', 'strong', 'ferris', 'elephant'];
export const PRIZES = [
  { label: 'Jackpot', points: 100, color: '#ffc44d' }, { label: '+10', points: 10, color: '#4ca3ff' }, { label: 'Try Again', points: 0, color: '#f47c57' }, { label: '+25', points: 25, color: '#59b861' },
  { label: 'Mystery', points: 40, color: '#9b8fe8' }, { label: '+5', points: 5, color: '#ffe66b' }, { label: 'Bonus', points: 50, color: '#ff5a4d' }, { label: '+15', points: 15, color: '#72d6d1' },
];
export const RIDER_SPEED = 0.3;
const THROW = {
  ring: { hand: [RING_X, 1.42, 1.25], loft: 0.8, slow: 3.4, fast: 7.2, turn: 0.42 },
  sling: { hand: [CAN_X, 1.42, 1.3], loft: 0.34, slow: 5.8, fast: 14, turn: 0.3 },
};
const START = { ring: { turn: 0, power: 0.45 }, sling: { turn: 0, power: 0.4 } };
export const rankOf = (power) => (power >= 98 ? 'Bell Ringer' : power >= 86 ? 'Thunder Hit' : power >= 68 ? 'Mighty Swing' : power >= 42 ? 'Solid Hit' : 'Warm Up');
export const ringRank = (score) => (score >= 100 ? 'Grand Prize Champion' : score >= 65 ? 'Prize Table Star' : score >= 35 ? 'Bottle Bouncer' : 'Practice Toss Hero');
/** How hard a swing lands: how near the pointer was to the sweet spot, plus a little for the middle of the bar. */
export function swingPower(meter, sweet) {
  const timing = clamp(1 - Math.abs(meter - sweet) / 0.5, 0, 1), middle = clamp(1 - Math.abs(meter - 0.5) * 1.25, 0.25, 1);
  return clamp(Math.round(10 + timing * 82 + middle * 8), 5, 100);
}

/** `studio`: createWorld and validateScene. `best`: best scores so far. `on(what, data)` hears everything worth a sound or a sparkle. */
export function createGames({ createWorld, validateScene }, { random = Math.random, best = {}, on = () => {}, say = () => {} } = {}) {
  const level = validateScene(buildFair()), world = createWorld(level), { physics } = world, body = (id) => physics.bodies.find((b) => b.id === id);
  const g = { level, world, mode: 'home', helper: true, time: 0, best: { ring: 0, wheel: 0, sling: 0, strong: 0, ...best }, aim: { on: false, turn: 0, power: 0 } };
  const top = (key, score) => { if (score > g.best[key]) { g.best[key] = score; on('best', key); } };
  const later = []; const after = (seconds, run) => later.push({ at: g.time + seconds, run });

  // ---- aiming and flying: shared by the rings and the balls ----
  const speedFor = (key, { turn, power }) => { const t = THROW[key], v = t.slow + (t.fast - t.slow) * power, flat = v * Math.cos(t.loft); return [Math.sin(turn) * flat, v * Math.sin(t.loft), -Math.cos(turn) * flat]; };
  /** Follow a throw the way the physics will. `see(before, now)` returns something to stop. */
  function fly(key, aim, see, seconds = 1.8) {
    const p = [...THROW[key].hand], v = speedFor(key, aim), h = 1 / 60 / SUB;
    for (let i = 0; i < seconds * 60; i++) {
      const was = [...p];
      for (let s = 0; s < SUB; s++) { v[1] -= 9.81 * h; for (let k = 0; k < 3; k++) { v[k] *= 1 - 0.01 * h; p[k] += v[k] * h; } }
      const found = see(was, p); if (found) return found;
      if (p[1] < 0) return null;
    }
    return null;
  }
  const held = (key) => (key === 'ring' ? g.ring.hand : g.sling.hand);
  g.canThrow = () => (g.mode === 'ring' || g.mode === 'sling') && !!held(g.mode);
  g.setAim = (turn, power) => { if (!g.canThrow()) return; const t = THROW[g.mode].turn; Object.assign(g.aim, { on: true, turn: clamp(turn, -t, t), power: clamp(power, 0, 1) }); };
  g.nudge = (x, y) => { if (!g.canThrow()) return; const from = g.aim.on ? g.aim : START[g.mode]; g.setAim(from.turn + x, from.power + y); };
  g.dropAim = () => { g.aim.on = false; };
  g.aimed = () => (g.aim.on ? g.aim : null);
  g.hand = () => { const { hand } = THROW[g.mode === 'sling' ? 'sling' : 'ring'], a = g.aim; if (!a.on) return hand; const back = a.power * 0.3; return [hand[0] - Math.sin(a.turn) * back, hand[1] - back * 0.35, hand[2] + Math.cos(a.turn) * back]; };
  /** The dotted line, and what it leads to. */
  g.path = () => {
    if (!g.aim.on) return { points: [], hit: null }; const points = [], ring = g.mode === 'ring'; let n = 0, end = null;
    const hit = fly(g.mode, g.aim, (was, p) => {
      if (n++ % 3 === 0) points.push([...p]);
      const t = ring ? caught(was, p) : struck(was, p); if (t) { end = [...p]; return t; }
      if (p[2] < -3.4 || (ring && p[2] < -0.7 && p[1] < 0.93)) { end = [...p]; return { nothing: true }; }
      return null;
    });
    return { points: g.helper ? points : points.slice(0, Math.ceil(points.length * 0.4)), hit: hit?.nothing ? null : hit, end: g.helper ? end : null };
  };
  /** Helper Mode: the nearest aim that hits something, if there is one close by. */
  function guide(key, aim) {
    const see = key === 'ring' ? caught : struck; if (fly(key, aim, see)) return aim;
    let good = null, least = Infinity;
    for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const off = i * i + j * j; if (off >= least) continue; const a = { turn: aim.turn + i * 0.014, power: clamp(aim.power + j * 0.02, 0, 1) }; if (fly(key, a, see)) { good = a; least = off; } }
    return good || aim;
  }
  g.throw = () => {
    if (!g.canThrow()) return false; const key = g.mode, aim = g.aim.on ? { ...g.aim } : { ...START[key] }, use = g.helper ? guide(key, aim) : aim, game = g[key], item = game.hand;
    world.setOff(item.b.id, false); physics.put(item.b, THROW[key].hand); item.b.q = [0, 0, 0, 1]; item.b.v = speedFor(key, use); item.b.w = key === 'ring' ? [0, 9, 0] : [-6, 0, 0];
    item.state = 'fly'; item.age = 0; game.hand = null; game.left--; g.aim.on = false; on('throw', { key }); say(key === 'ring' ? 'Nice toss!' : 'Good launch! Knock down those cans.'); return true;
  };

  // ---- Ring Toss ----
  const reach = (t) => (t.kind === 'bottle' ? 0.105 : 0.12) + (g.helper ? 0.05 : 0);
  /** A ring goes on when its middle comes down past the top of something, close enough to the centre. */
  function caught(was, p) {
    if (p[1] >= was[1]) return null;
    for (const t of TARGETS) { if (g.ring.hit.has(t.id) || was[1] < t.top || p[1] >= t.top) continue; const k = (was[1] - t.top) / (was[1] - p[1]); if (Math.hypot(was[0] + (p[0] - was[0]) * k - t.pos[0], was[2] + (p[2] - was[2]) * k - t.pos[2]) < reach(t)) return t; }
    return null;
  }
  g.ring = { score: 0, left: 6, round: 1, hit: new Set(), hand: null, over: false, items: Array.from({ length: 6 }, (_, i) => ({ b: body(`ring${i}`), state: 'stack', age: 0 })) };
  function pick(key) {   // the next ring or ball goes into your hand
    const game = g[key], item = game.items.findLast((x) => x.state === 'stack'); if (!item || game.hand) return;
    item.state = 'hand'; world.setOff(item.b.id, true); game.hand = item;
  }
  function restock(key) { for (const x of g[key].items) { x.state = 'stack'; x.age = 0; world.setOff(x.b.id, true); } for (const x of g[key].items) world.setOff(x.b.id, false); g[key].hand = null; g.aim.on = false; pick(key); }
  function newRings(next) { const r = g.ring; if (next) r.round++; Object.assign(r, { score: 0, left: 6, over: false }); r.hit.clear(); r.serial = (r.serial || 0) + 1; restock('ring'); on('ring-reset'); }
  function ringDone(item) {
    const r = g.ring, serial = r.serial;
    if (r.left > 0) return after(0.45, () => { if (serial === r.serial) pick('ring'); });
    after(0.9, () => { if (serial !== r.serial) return; r.over = true; say(`Ring Toss complete: ${ringRank(r.score)}! Score ${r.score}.`); on(r.score >= 65 ? 'cheer' : 'end', { at: [RING_X, 2.2, -1.6] }); });
  }
  function stepRings(dt) {
    const r = g.ring;
    for (const x of r.items) {
      if (x.state === 'on') { x.age += dt; const k = Math.min(1, x.age / 0.28), e = k * k; x.pos = x.from.map((v, i) => v + ([x.on.pos[0], x.on.rest, x.on.pos[2]][i] - v) * (i === 1 ? e : Math.min(1, k * 2.2))); x.turn = x.age < 0.9 ? Math.sin(x.age * 26) * 0.2 * (1 - x.age / 0.9) : 0; continue; }
      if (x.state !== 'fly') continue; x.age += dt; const t = caught(x.b.prevP, x.b.p);
      if (t) {
        Object.assign(x, { state: 'on', on: t, age: 0, from: [...x.b.p], pos: [...x.b.p], turn: 0 }); world.setOff(x.b.id, true);
        r.hit.add(t.id); r.score += t.points; top('ring', r.score); say(`${t.name}! +${t.points} points`); on('ringed', { at: [t.pos[0], t.top, t.pos[2]], points: t.points, color: t.color }); ringDone(x);
      } else if (x.age > 2.4 || (x.age > 0.6 && Math.hypot(...x.b.v) < 0.25) || x.b.p[1] < 0.3) { x.state = 'missed'; on('miss'); if (r.left > 0) say('So close. Watch for the glowing target while you aim.'); ringDone(x); }
    }
  }

  // ---- Ball Slingshot ----
  g.sling = { score: 0, left: 5, round: 1, hand: null, over: false, cleared: false, items: Array.from({ length: 5 }, (_, i) => ({ b: body(`ball${i}`), state: 'stack', age: 0 })), cans: physics.bodies.filter((b) => b.id.startsWith('can')).map((b) => ({ b, down: false })) };
  const standing = () => g.sling.cans.filter((c) => !c.down).length; g.standing = standing;
  function struck(was, p) {
    const front = SHELF.z + 0.1; if (was[2] < front || p[2] >= front) return null; const k = (was[2] - front) / (was[2] - p[2]), x = was[0] + (p[0] - was[0]) * k, y = was[1] + (p[1] - was[1]) * k;
    if (y < SHELF.y + BALL * 0.95) return null;   // it would hit the edge of the shelf first
    for (const c of g.sling.cans) if (!c.down && Math.abs(c.b.p[0] - x) < 0.1 + BALL * 0.7 && Math.abs(c.b.p[1] - y) < 0.14 + BALL * 0.7) return c;
    return null;
  }
  function newCans(next) {
    const s = g.sling; if (next) s.round++; Object.assign(s, { score: 0, left: 5, over: false, cleared: false }); s.serial = (s.serial || 0) + 1;
    for (const c of s.cans) world.setOff(c.b.id, true); for (const c of s.cans) { world.setOff(c.b.id, false); c.down = false; c.was = [0, 0, 0]; } restock('sling');
  }
  function stepCans(dt) {
    const s = g.sling;
    for (const c of s.cans) {
      const { b } = c, jolt = Math.hypot(b.v[0] - (c.was?.[0] || 0), b.v[1] - (c.was?.[1] || 0) + 9.81 * dt, b.v[2] - (c.was?.[2] || 0)); c.was = [...b.v]; if (b.awake && jolt > 1.1) on('clank', { at: [...b.p], power: Math.min(1, jolt / 7) });
      // Knocked down means toppled or well away from its place. A nudged can that still stands does not count.
      if (!c.down && b.awake && (Math.hypot(b.p[0] - b.home[0], b.p[1] - b.home[1], b.p[2] - b.home[2]) > 0.32 || Math.abs(b.axes[1][1]) < Math.cos(0.75))) {
        c.down = true; s.score += 10; top('sling', s.score); on('down', { at: [...b.p] });
        if (!s.cleared && !standing()) { s.cleared = true; s.score += 50; top('sling', s.score); say('Pyramid cleared! +50 bonus!'); on('cheer', { at: [CAN_X, 2.2, -1.6] }); }
      }
    }
    for (const x of s.items) {
      if (x.state !== 'fly') continue; const speed = Math.hypot(...x.b.v), was = x.speed ?? speed; if (was - speed > 1.5) on('thump', { at: [...x.b.p], power: Math.min(1, (was - speed) / 8) }); x.speed = speed;
      x.age += dt; if (x.age < (s.left > 0 ? 1.5 : 3.2)) continue; x.state = 'spent'; x.speed = undefined; const left = standing();
      if (!left) { s.over = true; say(`All cans down! Score ${s.score}. Set them up again?`); } else if (s.left > 0) { pick('sling'); say(`${left} ${left === 1 ? 'can' : 'cans'} left. Line up the next launch.`); } else { s.over = true; say(`Round over. Score ${s.score}. Set the cans up to play again.`); on('end'); }
    }
  }

  // ---- Prize Wheel: `angle` turns clockwise, and the pointer is at the top ----
  const SLICE = TAU / PRIZES.length;
  g.wheel = { credits: 0, spins: 0, angle: 0.3, speed: 0, spinning: false, grabbed: false, last: 'Ready', prize: null };
  g.prizeAt = (angle) => PRIZES[Math.floor(mod(-angle, TAU) / SLICE) % PRIZES.length];
  function spin(flick = 0) {
    const w = g.wheel; if (w.spinning) return; const way = flick < 0 ? -1 : 1;
    Object.assign(w, { speed: way * clamp(Math.max(Math.abs(flick), 6.5) + random() * 5, 6.5, 15), spinning: true, grabbed: false, prize: null, last: 'Spinning' }); w.spins++; say('Round and round it goes!'); on('spin');
  }
  g.grabWheel = () => { if (g.wheel.spinning) return false; g.wheel.grabbed = true; return true; };
  g.turnWheel = (by) => { if (g.wheel.grabbed) g.wheel.angle += by; };
  g.letGo = (speed) => { if (!g.wheel.grabbed) return; g.wheel.grabbed = false; if (Math.abs(speed) > 0.8) spin(speed); };
  function stepWheel(dt) {
    const w = g.wheel, before = Math.floor(w.angle / SLICE);
    if (w.spinning) {
      const s = Math.sign(w.speed), v = Math.max(0, Math.abs(w.speed) * Math.exp(-0.42 * dt) - 0.32 * dt); w.speed = v * s; w.angle += w.speed * dt;
      if (!v) {
        const edge = mod(w.angle, SLICE); if (edge < 0.03) w.angle += 0.03 - edge; else if (edge > SLICE - 0.03) w.angle -= edge - SLICE + 0.03;   // a peg never stops dead on the pointer
        const p = g.prizeAt(w.angle); w.spinning = false; w.prize = p; w.last = p.label; w.credits += p.points; top('wheel', w.credits); say(p.points ? `${p.label}! +${p.points} credits` : 'Try Again! Spin for the Jackpot.'); on('prize', p);
      }
    }
    if (Math.floor(w.angle / SLICE) !== before) { w.tick = 1; on('tick'); } w.tick = Math.max(0, (w.tick || 0) - dt * 9);
  }

  // ---- Strongman ----
  g.strong = { score: 0, left: 5, round: 1, combo: 0, meter: 0, way: 1, sweet: 0.5, puck: 0, rise: 0, swing: null, power: 0, last: 'Ready', bell: 0 };
  function newSwings(next) { const s = g.strong; if (next) s.round++; Object.assign(s, { score: 0, left: 5, combo: 0, sweet: 0.5, puck: 0, rise: 0, swing: null, power: 0, last: 'Ready', bell: 0 }); }
  function hammer() {
    const s = g.strong; if (s.left <= 0 || s.swing || s.puck > 0) return;
    const power = swingPower(s.meter, s.sweet); s.combo = power >= 80 ? s.combo + 1 : 0; const extra = s.combo > 1 ? (s.combo - 1) * 10 : 0;
    s.left--; s.swing = { t: 0, power, extra, points: (power >= 98 ? 150 : power) + extra, struck: false }; on('swing');
  }
  function stepStrong(dt) {
    const s = g.strong; if (!s.swing) { s.meter += s.way * (0.84 + s.round * 0.09) * dt; if (s.meter >= 1) { s.meter = 1; s.way = -1; } if (s.meter <= 0) { s.meter = 0; s.way = 1; } }
    if (s.swing) {
      const w = s.swing; w.t += dt;
      if (!w.struck && w.t >= 0.2) {
        w.struck = true; s.power = w.power; s.last = rankOf(w.power); s.score += w.points; top('strong', s.score); s.rise = Math.sqrt(2 * 2.6 * Math.min(1, w.power / 98)); s.puck = 0.001; on('strike', { power: w.power });
        say(w.power >= 98 ? `BELL RINGER! ${w.points} points!` : w.power >= 42 ? `${s.last}! ${w.points} points${w.extra ? ` with combo +${w.extra}` : ''}.` : `${s.last}. Swing when the pointer is on the glowing sweet spot.`);
      }
      if (w.t > 0.75 && s.puck <= 0) { s.swing = null; s.sweet = 0.26 + random() * 0.48; if (!s.left) { say(`Strongman round over. Score ${s.score}.`); on('end'); } }   // 0.26 to 0.74: every sweet spot can ring the bell
    }
    if (s.puck > 0) { s.puck += s.rise * dt; s.rise -= 2.6 * dt; if (s.puck >= 0.985 && s.power >= 98 && s.rise > -0.01) { s.puck = 0.985; s.rise = -0.6; s.bell = 1.6; on('bell'); } if (s.puck <= 0) { s.puck = 0; s.rise = 0; on('land'); } }
    s.bell = Math.max(0, s.bell - dt);
  }

  // ---- Ferris Wheel: gondola 0 is the gold one, and angle 0 puts it at the platform ----
  g.ferris = { angle: 0, speed: 0, riding: false, stopping: false, rides: 0, fireworks: true, next: 1 };
  g.carAt = (i) => { const a = g.ferris.angle + i * TAU / FERRIS.cars; return [FERRIS.x + Math.sin(a) * FERRIS.r, FERRIS.y - Math.cos(a) * FERRIS.r, FERRIS.z]; };
  function toggleFerris() {
    const f = g.ferris;
    if (f.riding && !f.stopping) { f.stopping = true; say('Coming round to the platform.'); } else if (f.riding) { f.stopping = false; say('Round again! Enjoy the view.'); } else { Object.assign(f, { riding: true, stopping: false, next: 1.2 }); f.rides++; on('board'); say('You are aboard the golden gondola. Up, up, and away!'); }
  }
  function stepFerris(dt) {
    const f = g.ferris; if (!f.riding) return; const rem = mod(-f.angle, TAU), want = f.stopping ? Math.min(RIDER_SPEED, Math.sqrt(0.1 * rem) + 0.012) : RIDER_SPEED;
    f.speed = want < f.speed ? want : Math.min(want, f.speed + 0.12 * dt);
    if (f.stopping && (rem <= f.speed * dt || rem < 0.002)) { Object.assign(f, { angle: 0, speed: 0, riding: false, stopping: false }); on('arrive'); say('Safely back at the platform. Ride again anytime!'); return; }
    f.angle = mod(f.angle + f.speed * dt, TAU);
    if (f.fireworks && g.mode === 'ferris') { f.next -= dt; if (f.next <= 0) { f.next = 0.9 + random() * 0.9; on('firework', { at: [FERRIS.x + (random() - 0.5) * 44, 17 + random() * 11, FERRIS.z + (random() < 0.5 ? 34 : -24) + random() * 6], color: ['#ff4d6d', '#ffe45e', '#64d8ff', '#b388ff', '#6dff9b'][Math.floor(random() * 5)] }); } }
  }

  // ---- Flying Elephants ----
  g.elephant = { angle: 0, speed: 0, riding: false, rides: 0, chosen: 0, lift: 0, height: 0.45, lever: 0 };
  g.elephantAt = (i) => { const e = g.elephant, a = e.angle + i * TAU / ELEPHANTS.count, h = i === e.chosen ? e.height : 0.5 + 0.4 * Math.sin(a * 2 + e.angle * 2 + i); return { pos: [ELEPHANTS.x + Math.sin(a) * ELEPHANTS.r, 1.15 + e.lift * h * 3.4, ELEPHANTS.z + Math.cos(a) * ELEPHANTS.r], yaw: a + Math.PI / 2 }; };
  function toggleElephants() { const e = g.elephant; e.riding = !e.riding; if (e.riding) { e.rides++; on('board'); say('Your elephant is flying! Hold Up or Down to change how high.'); } else { e.lever = 0; on('arrive'); say('A gentle landing! Choose another elephant or ride again.'); } }
  function stepElephants(dt) { const e = g.elephant, ease = 1 - Math.exp(-dt * (e.riding ? 0.7 : 1.1)); e.speed += ((e.riding ? 0.55 : 0) - e.speed) * ease; if (!e.riding && e.speed < 0.004) e.speed = 0; e.lift += ((e.riding ? 1 : 0) - e.lift) * ease; if (!e.riding && e.lift < 0.003) e.lift = 0; e.angle = mod(e.angle + e.speed * dt, TAU); if (e.riding) e.height = clamp(e.height + e.lever * 0.55 * dt, 0, 1); }

  // ---- what the buttons and keys do ----
  const HELLO = {
    home: 'Step right up! Pick a game.', ring: 'Drag back like a slingshot, or push forward, then let go. The dots show the toss.', wheel: 'Press Spin, or grab the wheel and fling it.', sling: 'Pull back and let go. Pull further to hit higher.',
    strong: 'Press Swing when the pointer is on the glowing sweet spot.', ferris: 'The gold gondola is yours. Climb aboard!', elephant: 'Your elephant has the golden saddle. Ready to fly?',
  };
  g.go = (mode) => { g.mode = mode; g.aim.on = false; g.wheel.grabbed = false; g.elephant.lever = 0; say(HELLO[mode]); };
  g.main = () => {
    if (g.mode === 'home') g.go('ring'); else if (g.mode === 'ring') { newRings(true); say(HELLO.ring); } else if (g.mode === 'wheel') spin(); else if (g.mode === 'sling') { newCans(true); say(HELLO.sling); }
    else if (g.mode === 'strong') { if (g.strong.left > 0) hammer(); else if (!g.strong.swing) { newSwings(true); say(HELLO.strong); } } else if (g.mode === 'ferris') toggleFerris(); else toggleElephants();
  };
  g.second = () => {
    if (g.mode === 'ring' || g.mode === 'sling') { g.helper = !g.helper; say(g.helper ? 'Helper Mode steers near misses onto the target.' : 'Helper Mode is off. Precision mode!'); }
    else if (g.mode === 'wheel') { if (g.wheel.spinning) return; Object.assign(g.wheel, { credits: 0, spins: 0, last: 'Ready', prize: null }); say('Prize Wheel reset. Go for the Jackpot!'); }
    else if (g.mode === 'strong') { newSwings(true); say(HELLO.strong); } else if (g.mode === 'ferris') { g.ferris.fireworks = !g.ferris.fireworks; say(g.ferris.fireworks ? 'Fireworks are ready for the ride!' : 'Fireworks paused. Enjoy the lights!'); }
    else if (g.mode === 'elephant') { g.elephant.chosen = (g.elephant.chosen + 1) % ELEPHANTS.count; say(`Elephant ${g.elephant.chosen + 1} is yours. Look for the golden saddle!`); }
  };
  /** A fast ball covers more than half a can in one step and could slip between two of them, so its flight is cut finer. */
  function move(dt) {
    const parts = g.sling.items.some((x) => x.state === 'fly' && x.age < 1.2) ? 4 : 1; if (parts === 1) { world.step(dt); return; }
    const from = physics.bodies.map((b) => [b, [...b.p], b.q]); for (let i = 0; i < parts; i++) world.step(dt / parts); for (const [b, p, q] of from) { b.prevP = p; b.prevQ = q; }
  }
  g.step = (dt) => {
    g.time += dt; move(dt); for (const x of later.filter((l) => l.at <= g.time)) { later.splice(later.indexOf(x), 1); x.run(); }
    stepRings(dt); stepCans(dt); stepWheel(dt); if (g.mode === 'strong' || g.strong.swing) stepStrong(dt); stepFerris(dt); stepElephants(dt);
  };
  pick('ring'); pick('sling'); say(HELLO.home); return g;
}

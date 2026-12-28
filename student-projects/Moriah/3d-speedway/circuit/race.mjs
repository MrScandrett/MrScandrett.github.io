// A race: the field, the laps, the places and the bumps. No drawing and no page.
import { ROAD, WALL, clamp, speedPlan, turn } from './track.mjs';
import { GRIP, createCar, drive } from './car.mjs';

export const LEVELS = {
  easy: { label: 'Relaxed', share: 0.46, help: true, catchUp: 0.1 },
  medium: { label: 'Racer', share: 0.64, help: false, catchUp: 0.06 },
  hard: { label: 'Champion', share: 0.82, help: false, catchUp: 0 },
};
export const FIELD = [
  { name: 'Comet', color: 0x2f7de1 }, { name: 'Marigold', color: 0xf2b21b }, { name: 'Juniper', color: 0x1f9d63 },
  { name: 'Glacier', color: 0xdfe8ef }, { name: 'Violet', color: 0x7a4fd0 },
];

export function createRace(track, { laps = 3, level = 'medium', grip = GRIP.dry, solo = false } = {}) {
  const rules = LEVELS[level], safe = speedPlan(track, grip, 0.62);
  const spot = (row) => track.start - 9 - row * 8;
  const you = { name: 'You', you: true, color: 0xe42330, car: createCar(), s: 0, off: 0, dist: 0, lap: 0, lapFrom: 0, laps: [], done: null };
  const rivals = solo ? [] : FIELD.map((f, i) => {
    const share = rules.share * (1 - i * 0.035);
    return { ...f, s: spot(i), off: i % 2 ? 3 : -3, v: 0, h: 0, dist: -9 - i * 8, plan: speedPlan(track, grip, share), dodge: 0, done: null, laps: [], lap: 0, braking: false };
  });
  const place = (row, off) => { const p = track.at(spot(row), off); Object.assign(you.car, createCar(p.x, p.z, p.h)); you.s = spot(row); you.off = off; you.dist = -9 - row * 8; };
  place(solo ? 0 : 5, solo ? 0 : 3);
  const race = {
    you, rivals, laps, clock: 0, rules, safe, all: [you, ...rivals], bump: 0, wall: 0, helping: false, wrongWay: false,
    get order() { return [...race.all].sort((a, b) => (a.done ?? Infinity) - (b.done ?? Infinity) || b.dist - a.dist); },
    get place() { return race.order.indexOf(you) + 1; },
    /** Put the car back in the middle of the road, stopped and facing the right way. */
    reset() { const p = track.at(you.s, 0); Object.assign(you.car, createCar(p.x, p.z, p.h)); you.off = 0; },
    step(input, dt) {
      race.clock += dt; race.bump = 0; race.wall = 0;
      movePlayer(input, dt);
      for (const r of rivals) moveRival(r, dt);
      bumps();
      for (const r of race.all) count(r);
    },
  };

  function movePlayer(input, dt) {
    const car = you.car, here = track.at(you.s), edge = Math.abs(you.off) > ROAD + 0.8;
    const pace = safe[Math.round(you.s / track.gap) % track.n];
    race.helping = rules.help && car.v > pace * 1.02 && !input.brake;
    if (race.helping) input = { ...input, gas: 0, brake: Math.min(0.8, 0.25 + (car.v - pace) * 0.12) };
    // Relaxed also keeps the nose pointing along the road while nobody is steering.
    if (rules.help && !solo && !input.steer && car.v > 6) input = { ...input, steer: clamp(turn(car.h - track.at(you.s + 6 + car.v * 0.35).h) * 3.2 - you.off * 0.07, -1, 1) };
    if (you.done !== null) input = { gas: 0, brake: car.v > 1 ? 0.35 : 0, steer: input.steer };
    drive(car, input, { grip: edge ? Math.min(grip, GRIP.grass) : grip, grade: here.grade * Math.cos(turn(car.h - here.h)), drag: edge ? 3.2 : 0 }, dt);
    let at = track.find(car.x, car.z, you.s);
    if (Math.abs(at.off) > WALL - 1) {      // the barrier: stop going outward, scrape along it
      const p = track.at(at.s, Math.sign(at.off) * (WALL - 1)), away = turn(car.h - p.h);
      const wide = Math.cos(car.h) * car.side + Math.sin(car.h) * car.v, long = Math.cos(car.h) * car.v - Math.sin(car.h) * car.side;
      const out = (-Math.cos(p.h) * wide + Math.sin(p.h) * long) * Math.sign(at.off);
      if (out > 0) {
        race.wall = out;
        const run = (Math.sin(p.h) * wide + Math.cos(p.h) * long) * (1 - Math.min(0.35, out * 0.03)), way = Math.abs(away) < Math.PI / 2 ? 1 : -1;
        car.h = turn((way > 0 ? p.h : p.h + Math.PI) + clamp(turn(away - (way > 0 ? 0 : Math.PI)), -0.15, 0.15) * 0.3);
        car.v = Math.abs(run); car.side = 0; car.yaw = 0;
      }
      car.x = p.x; car.z = p.z; at = { s: at.s, off: Math.sign(at.off) * (WALL - 1) };
    }
    you.dist += track.ahead(you.s, at.s); you.s = at.s; you.off = at.off; you.edge = edge;
    race.wrongWay = car.v > 4 && Math.cos(turn(car.h - here.h)) < -0.3;
  }

  function moveRival(r, dt) {
    const i = Math.round(r.s / track.gap) % track.n;
    const gap = you.dist - r.dist, pull = clamp(gap / 260, -1, 1) * rules.catchUp;
    let aim = r.plan[i] * (1 + (you.done === null ? pull : 0));
    if (r.done !== null) aim = Math.min(aim, 24);
    // Someone slower close in front: go round on whichever side has more road, or hang back.
    let dodge = 0;
    for (const o of race.all) if (o !== r) {
      const d = track.ahead(r.s, o.s), v = o.you ? o.car.v : o.v;
      if (d <= 0 || d > 8 + Math.max(0, r.v - v) * 1.6 || Math.abs(o.off - r.off) > 2.9) continue;
      dodge = (o.off > 0 ? -1 : 1) * 3.4 + o.off - track.line[i];
      if (d < 7.5) aim = Math.min(aim, Math.max(3, v * 0.97));
    }
    r.dodge += clamp(dodge - r.dodge, -3.2 * dt, 3.2 * dt);
    r.braking = r.v > aim + 0.8;
    r.v += clamp(aim - r.v, -grip * 8.5 * dt, Math.min(8.2, 320 / Math.max(r.v, 1)) * 0.9 * dt);
    const to = clamp(track.line[i] + r.dodge, -ROAD + 1.3, ROAD - 1.3), move = clamp((to - r.off) * 1.6, -3.6, 3.6) * Math.min(1, r.v / 12);
    r.off += move * dt;
    const bend = track.pts[i].bend, step = r.v * dt / Math.max(0.6, 1 + bend * r.off);   // the inside is a shorter way round
    r.s = (r.s + step) % track.length; r.dist += step;
    r.h = -Math.atan2(move, Math.max(r.v, 8));
  }

  function bumps() {
    for (let a = 0; a < race.all.length; a++) for (let b = a + 1; b < race.all.length; b++) {
      const p = race.all[a], q = race.all[b], ds = track.ahead(p.s, q.s), wide = q.off - p.off;
      const deep = 4.4 - Math.abs(ds), over = 1.95 - Math.abs(wide);
      if (deep <= 0 || over <= 0) continue;
      const mine = p.you ? p.car.v : p.v;
      if (over < deep * 0.45) shift(p, q, over / 2 * (wide < 0 ? 1 : -1));
      else {
        const front = ds >= 0 ? q : p, back = front === p ? q : p, fv = front.you ? front.car.v : front.v, bv = back.you ? back.car.v : back.v;
        if (bv > fv) { const mean = (fv + bv) / 2, hit = bv - fv; set(front, mean + hit * 0.1); set(back, mean - hit * 0.15); if (p.you) race.bump = Math.max(race.bump, hit); }
      }
      if (p.you) race.bump = Math.max(race.bump, Math.abs(mine) > 3 ? 1 : 0);
    }
  }
  const set = (r, v) => { if (r.you) r.car.v = v; else r.v = v; };
  function shift(p, q, by) {
    for (const [r, d] of [[p, by], [q, -by]]) {
      if (r.you) { const h = track.at(r.s).h; r.car.x -= Math.cos(h) * d; r.car.z += Math.sin(h) * d; }
      else r.off = clamp(r.off + d, -ROAD + 1, ROAD - 1);
    }
  }
  function count(r) {
    const lap = Math.floor(r.dist / track.length);
    if (r.done !== null || lap < r.lap || r.dist < 0) return;
    if (lap > r.lap) { r.laps.push(race.clock - (r.laps.reduce((a, b) => a + b, 0) + (r.lapFrom || 0))); r.lap = lap; if (lap >= laps) r.done = race.clock; }
  }
  return race;
}

// The rules of a battle: creatures, moves, minds, falling buildings and Sparks. No drawing, so tests can play it.
// Moves, damage, cooldowns, prices and rewards come from Dom's original game. Walking, jumping, throwing and falling
// come from Game Studio 3D (assets/js/rosetta3d), which is passed in as `studio`.
import { buildCity } from './city.mjs';

export const KINDS = {   // the keys are the ones Dom's game saves unlocks under
  godzilla: { name: 'Mossback', role: 'Balanced', hp: 500, speed: 5.1, price: 0, about: 'Steady and strong.' },
  rodan: { name: 'Emberkite', role: 'Aerial', hp: 400, speed: 6.4, price: 100, glide: true, about: 'Hold jump to glide.' },
  mothra: { name: 'Glowfin', role: 'Speedster', hp: 300, speed: 7.8, price: 300, glide: true, about: 'Fastest of all. Hold jump to glide.' },
  kong: { name: 'Boulderkin', role: 'Tank', hp: 700, speed: 4.4, price: 500, firm: 0.35, about: 'Hard to knock back.' },
  mecha: { name: 'Gearpod', role: 'Attacker', hp: 450, speed: 5.8, price: 1000, power: 1.25, about: 'Hits a quarter harder.' },
};
export const MOVES = {   // seconds: `wind` before it lands, `rest` until it can be used again
  tail: { name: 'Tailwhip', damage: 12, wind: 0.1, length: 0.42, rest: 0.67 },
  stomp: { name: 'Stomp', damage: 20, wind: 0, length: 1.6, rest: 1.33 },
  bite: { name: 'Bite', damage: 30, wind: 0.12, length: 0.4, rest: 1.5 },
  beam: { name: 'Beam', damage: 50, wind: 0.14, length: 0.8, rest: 1.67 },
};
export const WAVES = 10;      // beaten creatures before the boss arrives
const BEAM = 24, PULSE = 9;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function createMatch(studio, { creature = 'godzilla', mode = 'survival', ultimate = 'thermo', sky = 'sunset', random = Math.random } = {}) {
  const level = studio.validateScene(buildCity(studio.packLand, sky)), world = studio.createWorld(level), { physics } = world;
  const m = { level, world, fighters: [], gusts: [], events: [], time: 0, state: 'fight', beaten: 0, wave: 0, charge: 0, sparks: 0, blocks: 0, boss: null, player: null };
  const say = (type, data = {}) => m.events.push({ type, ...data });
  const cars = physics.bodies.filter((b) => b.id.startsWith('car')), blocks = physics.bodies.filter((b) => !b.id.startsWith('car'));
  for (const b of physics.bodies) Object.assign(b, { hp: 100, down: 0, was: [0, 0, 0], by: null, bump: 0, block: /-\d+$/.test(b.id), tower: b.id.split('-')[0] });
  const towers = new Map(); for (const b of blocks) towers.set(b.tower, [...(towers.get(b.tower) || []), b]);

  function add(kind, pos, extra = {}) {
    const k = KINDS[kind], boss = !!extra.boss, scale = boss ? 2 : 1, height = 2.6 * scale;
    const speed = extra.player ? k.speed : boss ? 3.6 : 2.4 + k.speed * 0.17, hp = extra.player ? k.hp : boss ? 3000 : 100;
    const f = { id: `f${add.n = (add.n || 0) + 1}`, kind, name: boss ? 'Titan Mossback' : k.name, scale, height, wide: 0.85 * scale, hp, max: hp, act: null, busy: 0, rest: {}, stun: 0, hurt: 0, dead: 0, stuck: 0, think: 0.6 + random(), thermo: 0, calm: 0, side: random() < 0.5 ? 1 : -1, power: extra.player ? k.power || 1 : 1, firm: boss ? 0 : k.firm || 1, glide: k.glide, ...extra };
    const yaw = Math.atan2(-pos[0], -pos[2]) * 180 / Math.PI;
    f.char = studio.createCharacter(world, { height, walkSpeed: speed, runSpeed: speed, jumpHeight: 2.3, step: 0.6, maxSlope: 55, airControl: 0.5 }, { home: () => ({ pos, yaw }), hands: !!extra.player });
    m.fighters.push(f); return f;
  }
  world.near = (c) => m.fighters.filter((f) => f.char !== c && !f.dead).map((f) => ({ pos: f.char.pos, radius: f.wide * 0.75, tall: f.height * 0.9 }));
  const alive = () => m.fighters.filter((f) => !f.dead), chest = (f, k = 0.55) => [f.char.pos[0], f.char.pos[1] + f.height * k, f.char.pos[2]];
  const ahead = (f, d, k = 0.45) => [f.char.pos[0] + Math.sin(f.char.yaw) * d, f.char.pos[1] + f.height * k, f.char.pos[2] + Math.cos(f.char.yaw) * d];
  const foes = (f) => alive().filter((o) => o !== f);

  // ---- hitting things ----
  function hurt(t, damage, from, by, push = 0) {
    if (t.dead || m.state !== 'fight') return;
    if (by && !by.player && !t.player) damage *= 0.4;                 // they fight each other too, but leave some for you
    if (t.boss && t.act?.name === 'leap') push = 0;
    damage = Math.round(damage * (by?.power || 1)); t.hp -= damage; t.hurt = 0.25; t.calm = 0;
    if (by) t.grudge = by;
    if (by?.player && damage < 120) m.charge = Math.min(100, m.charge + damage * 0.5);
    say('hit', { at: chest(t, 0.9), damage, to: t, by });
    if (push && t.firm) { const dx = t.char.pos[0] - from[0], dz = t.char.pos[2] - from[2], l = Math.hypot(dx, dz) || 1, v = push * t.firm; t.char.launch(0.12 * v / 6); t.char.vel[0] = dx / l * v; t.char.vel[2] = dz / l * v; t.stun = Math.max(t.stun, 0.22); if (!t.player && t.act && t.act.t < t.act.wind) t.act = null; }
    if (t.hp <= 0) fall(t, by);
  }
  function fall(t, by) {
    t.hp = 0; t.dead = 1e-6; t.act = null; t.thermo = 0; say('fall', { who: t, at: chest(t) });
    if (t.player) { physics.hold(null); m.state = 'lost'; say('lost'); return; }
    if (by?.player) { const n = t.boss ? 500 : 10; if (!t.boss) m.beaten++; earn(n, chest(t, 1)); }
    if (t.boss) { earn(1000); m.state = 'won'; say('won'); }
  }
  function earn(n, at) { m.sparks += n; say('sparks', { n, at }); }

  const reach = (b, p) => Math.hypot(...p.map((v, i) => Math.max(b.min[i] - v, 0, v - b.max[i])));
  /** Hit every loose thing within r of a point: wear it down and throw it `dir`-ward, or outward when dir is null. */
  function wreck(p, r, damage, speed, dir, by, skip) {
    let n = 0;
    for (const b of physics.bodies) {
      if (b.box.off || b === physics.held || skip?.has(b) || reach(b, p) > r) continue;
      n++; skip?.add(b); b.by = by; b.hp -= damage;
      if (b.hp <= 0) { shatter(b, by); continue; }
      const out = dir || b.p.map((v, i) => v - p[i]), l = Math.hypot(out[0], out[2]) || 1, light = b.block ? 1 : 1.9, v = speed * light * b.m;
      physics.push(b, [out[0] / l * v, (b.block ? 0.15 : 0.8) * v, out[2] / l * v], p.map((x, i) => clamp(x, b.min[i], b.max[i])));
      say('thud', { at: b.p.map((v, i) => clamp(p[i], b.min[i], b.max[i])), hard: b.block });
    }
    return n;
  }
  function shatter(b, by) {
    if (b.box.off) return;
    if (physics.held === b) physics.hold(null);
    say('shatter', { at: [...b.p], size: b.half.map((v) => v * 2), id: b.id, block: b.block });
    if (b.block && by?.player) m.blocks++;
    world.setOff(b.id, true);
  }

  // ---- moves ----
  function aim(f, far, cone = 1.3) {   // turn towards whoever is in front, so a beam does not need a perfect angle
    let best = null;
    for (const o of foes(f)) { const d = flat(f.char.pos, o.char.pos), off = Math.abs(turnTo(f.char.yaw, Math.atan2(o.char.pos[0] - f.char.pos[0], o.char.pos[2] - f.char.pos[2]))); if (d < far && (off < cone || d < 3.4) && (!best || d + off * 8 < best.score)) best = { o, score: d + off * 8 }; }
    if (best) f.char.yaw = Math.atan2(best.o.char.pos[0] - f.char.pos[0], best.o.char.pos[2] - f.char.pos[2]);
    return best?.o || null;
  }
  const face = (f, o) => { f.char.yaw = Math.atan2(o.char.pos[0] - f.char.pos[0], o.char.pos[2] - f.char.pos[2]); return o; };
  function start(f, name) {
    const move = MOVES[name]; if (f.dead || f.act || f.stun > 0 || f.busy > 0 || f.rest[name] > 0) return false;
    if (f.player && physics.held) { toss(f); return true; }
    if (name === 'stomp' && !f.char.grounded && f.char.pos[1] < 0.8) return false;
    const slow = f.player ? 0 : 0.38, act = { name, t: 0, wind: move.wind + slow, length: move.length + slow, hit: new Set(), target: name === 'stomp' ? null : aim(f, name === 'beam' ? BEAM : 5) };
    f.act = act; f.rest[name] = move.rest; f.busy = 0.33;
    if (name === 'stomp') { if (f.char.grounded) f.char.launch(1.9); act.drop = false; }
    say('move', { who: f, name }); return true;
  }
  function toss(f) {
    const b = physics.held; if (!b) return;
    const t = aim(f, 20); f.char.throwIt(); b.by = f; b.thrown = 1.6;
    if (t) { const to = chest(t), T = clamp(flat(b.p, to) / 15, 0.18, 1.1); b.v = [0, 1, 2].map((i) => (to[i] - b.p[i]) / T + (i === 1 ? 0.5 * world.gravity * T : 0)); }
    f.busy = 0.3; say('throw', { who: f });
  }
  /** The first loose thing in a beam's way, how far away it is, and where it starts. Buildings stop beams: they are cover. */
  function ray(f, act) {
    const from = ahead(f, f.wide * 0.9, 0.72), to = act.target && !act.target.dead ? chest(act.target) : ahead(f, BEAM, 0.45), up = clamp((to[1] - from[1]) / Math.max(1, flat(from, to)), -0.5, 0.5), l = Math.hypot(1, up), dir = [Math.sin(f.char.yaw) / l, up / l, Math.cos(f.char.yaw) / l];
    const hit = world.raycast(from, dir, BEAM), far = hit ? hit.t : BEAM; return { from, dir, far, body: hit?.box?.body || null };
  }
  function beam(f, act, dt, damage, wide, bore) {
    const r = ray(f, act); act.ray = { ...r, wide }; const end = r.from.map((v, i) => v + r.dir[i] * r.far);
    for (const o of foes(f)) {
      const c = chest(o), along = clamp(r.dir.reduce((s, d, i) => s + d * (c[i] - r.from[i]), 0), 0, r.far), p = r.from.map((v, i) => v + r.dir[i] * along);
      if (flat(p, c) > o.wide + wide || Math.abs(p[1] - c[1]) > o.height * 0.6 + wide) continue;
      act.owed = act.owed || new Map(); const due = (act.owed.get(o) || 0) + damage * dt; if (due >= damage * 0.16) { hurt(o, due, r.from, f, act.hit.has(o) ? 0 : 6); act.hit.add(o); act.owed.set(o, 0); } else act.owed.set(o, due);
    }
    if (r.body) { act.bore = (act.bore || 0) + dt; if (act.bore > 0.05) { wreck(end, 0.35 + wide, bore * act.bore, 0.7, r.dir, f); act.bore = 0; } }
  }
  function land(f, r, damage, r2 = r) {   // the shock wave of a stomp
    const at = [...f.char.pos]; say('slam', { at, r, who: f });
    for (const o of foes(f)) if (flat(at, o.char.pos) < r + o.wide * 0.6 && Math.abs(o.char.pos[1] - at[1]) < 1.6) hurt(o, damage, at, f, 7);
    wreck([at[0], at[1] + 0.4, at[2]], r2, 45, 2.2, null, f);
  }
  function act(f, dt) {
    const a = f.act; if (!a) return; const was = a.t; a.t += dt;
    const now = was < a.wind && a.t >= a.wind, d = MOVES[a.name]?.damage;
    if (a.name === 'tail' && now) {
      for (const o of foes(f)) if (flat(f.char.pos, o.char.pos) < 2.3 * f.scale + o.wide * 0.6 && Math.abs(o.char.pos[1] - f.char.pos[1]) < f.height) { hurt(o, d * (f.boss ? 2.6 : 1), f.char.pos, f, 9); a.hit.add(o); }
      wreck(chest(f, 0.3), 2.1 * f.scale, f.boss ? 60 : 34, 3, null, f);
      const p = ahead(f, 1.4 * f.scale, 0.35); if (!f.boss) m.gusts.push({ p, dir: [Math.sin(f.char.yaw), 0, Math.cos(f.char.yaw)], by: f, life: 0.75, hit: new Set(a.hit) });
    } else if (a.name === 'bite' && now) {
      const p = ahead(f, 1.35 * f.scale); let got = false;
      for (const o of foes(f)) if (flat(p, o.char.pos) < 1.15 * f.scale + o.wide * 0.5 && Math.abs(chest(o)[1] - p[1]) < f.height * 0.9) { hurt(o, d * (f.boss ? 1.4 : 1), f.char.pos, f, 4.5); got = true; }
      wreck(p, 0.9 * f.scale, 62, 1.2, [Math.sin(f.char.yaw), 0, Math.cos(f.char.yaw)], f); say('snap', { at: p, got });
    } else if (a.name === 'beam') {
      if (now) say('beam', { who: f }); a.ray = null;
      if (a.t >= a.wind && a.t < a.length) beam(f, a, dt, d / (a.length - a.wind), 0.2, 260);
    } else if (a.name === 'stomp') {
      const c = f.char; if (!a.drop && c.vel[1] < 0.5 && a.t > 0.1) { a.drop = true; c.vel[1] = -13; }
      if (c.grounded && a.t > 0.12) { land(f, 3.2, d, 2.3); f.act = null; return; }
    } else if (a.name === 'burning') {
      if (now) say('beam', { who: f, big: true }); a.ray = null;
      if (a.t >= a.wind && a.t < a.length) beam(f, a, dt, 1100, 0.65, 1500);
    } else if (a.name === 'titan-beam') {   // you can see it coming: the glow first, then a slow sweep you can outrun
      if (now) say('beam', { who: f, big: true }); a.ray = null;
      if (a.target && !a.target.dead) { const c = f.char, to = Math.atan2(a.target.char.pos[0] - c.pos[0], a.target.char.pos[2] - c.pos[2]), most = (a.t < a.wind ? 2.4 : 0.42) * dt; c.yaw += clamp(turnTo(c.yaw, to), -most, most); }
      if (a.t >= a.wind && a.t < a.length) beam(f, a, dt, 85, 0.45, 260);
    } else if (a.name === 'leap') {
      const c = f.char;
      if (now) { c.launch(3.4); a.up = true; const T = 1.2, dx = a.to[0] - c.pos[0], dz = a.to[2] - c.pos[2]; a.v = [dx / T, dz / T]; }
      if (a.up) { c.vel[0] = a.v[0]; c.vel[2] = a.v[1]; if (c.vel[1] < 0) c.vel[1] -= 9 * dt; }
      if (a.up && a.t > a.wind + 0.2 && c.grounded) { land(f, 4.8, 45, 4); f.act = null; return; }
      if (a.t > a.wind + 3) f.act = null;
    }
    if (f.act && a.t >= a.length && a.name !== 'leap') { f.act = null; for (const [o, due] of a.owed || []) if (due >= 1) hurt(o, due, f.char.pos, f); }
  }

  function command(name) {   // what the player pressed
    const f = m.player; if (m.state !== 'fight' || f.dead) return false;
    if (name === 'ultimate') {
      if (m.charge < 100 || f.act) return false;
      m.charge = 0; physics.hold(null);
      if (ultimate === 'burning') f.act = { name: 'burning', t: 0, wind: 0.45, length: 1.45, hit: new Set(), target: m.boss && !m.boss.dead ? face(f, m.boss) : aim(f, BEAM, 4) }; else f.thermo = 10;
      say('ultimate', { who: f, name: ultimate }); return true;
    }
    if (name === 'grab') {
      if (f.act || f.stun > 0) return false;
      if (physics.held) { toss(f); return true; }
      let b = null; for (const o of physics.bodies) if (!o.box.off && o.m <= 40 && reach(o, chest(f, 0.3)) < 2.3 && (!b || reach(o, chest(f, 0.3)) < reach(b, chest(f, 0.3)))) b = o;
      if (!b) { say('empty'); return false; }
      f.char.yaw = Math.atan2(b.p[0] - f.char.pos[0], b.p[2] - f.char.pos[2]); if (!f.char.grab().ok) physics.hold(b);
      say('grab', { who: f }); return true;
    }
    return start(f, name);
  }

  // ---- minds ----
  function mind(f, dt) {
    const still = { x: 0, z: 0 }; f.think -= dt;
    if (f.act || f.stun > 0) return still;
    let t = null, near = Infinity; for (const o of foes(f)) { const d = flat(f.char.pos, o.char.pos) * (o.player ? 0.65 : 1) * (f.grudge === o ? 0.8 : 1); if (d < near) { near = d; t = o; } }
    if (f.boss && !m.player.dead) t = m.player;
    if (!t) return still;
    const c = f.char, d = flat(c.pos, t.char.pos), to = Math.atan2(t.char.pos[0] - c.pos[0], t.char.pos[2] - c.pos[2]), face = Math.abs(turnTo(c.yaw, to));
    if (f.boss) return titan(f, t, d, to, dt);
    const close = f.wide + t.wide + 0.55;
    if (f.think <= 0 && face < 0.7) {
      if (d < close + 0.5) { const r = random(); if (start(f, r < 0.3 ? 'stomp' : r < 0.65 ? 'bite' : 'tail')) f.think = 1.15 + random() * 0.8; }
      else if (d > 6 && d < 15 && m.time > 5 && random() < 0.3) { if (start(f, 'beam')) f.think = 2.8 + random() * 1.5; } else f.think = 0.5;
    }
    f.stuck = c.blocked && d > close ? f.stuck + dt : Math.max(0, f.stuck - dt * 2);
    if (f.stuck > 0.7) { f.stuck = 0; f.side *= -1; if (start(f, 'bite')) return still; }   // a building in the way: go through it
    const want = d > close ? 1 : d < close - 0.7 ? -0.5 : 0, bend = f.stuck > 0.15 ? f.side * 1.1 : d < 7 ? f.side * 0.45 : 0, a = to + bend;
    if (!want) { c.yaw += clamp(turnTo(c.yaw, to), -4 * dt, 4 * dt); return still; }
    return { x: Math.sin(a) * want, z: Math.cos(a) * want };
  }
  function titan(f, t, d, to, dt) {
    const c = f.char, angry = f.hp < f.max / 2, face = Math.abs(turnTo(c.yaw, to));
    if (angry && !f.angry) { f.angry = true; c.config.walkSpeed = c.config.runSpeed = 4.7; say('angry', { who: f }); }
    if (f.think <= 0) {
      const r = random(), wait = angry ? 1 : 1.7;
      if (d < 4.4 && face < 0.9 && r < 0.72) { f.act = { name: r < 0.4 ? 'bite' : 'tail', t: 0, wind: 0.55, length: 1, hit: new Set(), target: t }; f.think = 1 + wait; return { x: 0, z: 0 }; }
      if (d < 13 && r < 0.5) { f.act = { name: 'leap', t: 0, wind: angry ? 0.75 : 0.95, length: 9, hit: new Set(), to: [...t.char.pos] }; say('warn', { at: [t.char.pos[0], 0, t.char.pos[2]], r: 4.8, time: f.act.wind + 1.2 }); f.think = 3.2 + wait; return { x: 0, z: 0 }; }
      if (d > 5 && face < 0.8) { f.act = { name: 'titan-beam', t: 0, wind: 1.05, length: angry ? 3 : 2.5, hit: new Set(), target: t }; say('charge', { who: f }); f.think = 3.4 + wait; return { x: 0, z: 0 }; }
      f.think = 0.4;
    }
    f.plow = (f.plow || 0) - dt;                                        // walks through buildings
    if (f.plow <= 0 && c.speed > 1) { f.plow = 0.22; wreck(ahead(f, 1.5, 0.3), 1.3, 30, 1.4, null, f); wreck(chest(f, 0.7), 1.3, 30, 1.4, null, f); }
    if (c.blocked && c.speed < 1) { f.stuck += dt; if (f.stuck > 0.5) { f.stuck = 0; wreck(ahead(f, 1.4, 0.4), 2, 70, 2, null, f); } }
    const go = d > 3.4 ? 1 : 0; if (!go) c.yaw += clamp(turnTo(c.yaw, to), -2 * dt, 2 * dt);
    return { x: Math.sin(to) * go, z: Math.cos(to) * go };
  }

  // ---- falling and flying things ----
  function rubble(dt) {
    for (const b of physics.bodies) {
      if (b.box.off) continue;
      b.bump -= dt; if (b.thrown) b.thrown = Math.max(0, b.thrown - dt);
      const v = Math.hypot(...b.v), change = Math.hypot(b.v[0] - b.was[0], b.v[1] - b.was[1], b.v[2] - b.was[2]), fast = Math.hypot(...b.was);
      if (b !== physics.held && b.awake && fast > (b.thrown ? 4 : 3.4) && b.bump <= 0) for (const f of alive()) {
        if (f === b.by && (b.thrown || !b.block)) continue;
        const p = f.char.pos, tall = f.height, gx = Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]), gz = Math.max(b.min[2] - p[2], 0, p[2] - b.max[2]);
        if (Math.hypot(gx, gz) > f.wide * 0.8 || b.min[1] > p[1] + tall || b.max[1] < p[1] + 0.2) continue;
        if (b.block && b.was[1] > -2.2) continue;                      // only a block that comes down on you hurts
        const by = b.by?.dead ? null : b.by, damage = b.thrown ? 45 : b.block ? clamp(fast * 9, 30, 70) : 15; b.bump = 1;
        hurt(f, f.player ? damage * 0.4 : damage, b.p, by === f ? null : by, b.block ? 0 : 7); say('crash', { at: chest(f, 0.9), block: b.block }); if (b.block || b.thrown) { shatter(b, by); break; }
      }
      if (b.box.off) continue;
      if (b !== physics.held && change > 4.6 && fast > v) { b.hp -= (change - 3.4) * (b.block ? 24 : 9); say('thud', { at: [b.p[0], b.min[1], b.p[2]], hard: true, big: b.block }); if (b.hp <= 0) shatter(b, b.by); }
      if (b.box.off) continue;
      b.was = [...b.v];
      if (!b.block && b !== physics.held && !b.thrown) for (const f of alive()) if (flat(f.char.pos, b.p) < f.wide * 0.55 && Math.abs(f.char.pos[1] - b.min[1]) < 0.9 && f.char.speed > 0.5) { shatter(b, f); break; }   // squashed underfoot
      const moved = Math.hypot(b.p[0] - b.home[0], b.p[2] - b.home[2]) > 1.2 || (b.block && b.axes[1][1] < 0.94);
      b.down = b.block && moved && !b.awake ? b.down + dt : 0; if (b.down > 7) shatter(b, null);   // clear the streets
    }
  }
  /** Put wrecked towers and cars back where nobody is standing. */
  function rebuild() {
    let n = 0; const clear = (p, r) => alive().every((f) => flat(f.char.pos, p) > r);
    const again = (b) => { world.setOff(b.id, true); world.setOff(b.id, false); Object.assign(b, { hp: 100, down: 0, was: [0, 0, 0], by: null, thrown: 0 }); };
    for (const list of towers.values()) if (clear(list[0].home, 5) && list.some((b) => b.box.off || Math.hypot(...b.p.map((v, i) => v - b.home[i])) > 0.3)) { for (const b of list) world.setOff(b.id, true); for (const b of list) again(b); n++; }
    for (const b of cars) if (b !== physics.held && b.box.off && clear(b.home, 4)) again(b);
    if (n) say('rebuilt', { n });
  }

  // ---- waves ----
  const corner = () => { const p = m.player.char.pos, spots = [[-15.75, -15.75], [15.75, -15.75], [15.75, 15.75], [-15.75, 15.75], [0, -15.75], [15.75, 5.25], [-15.75, 5.25], [5.25, 15.75]].filter(([x, z]) => Math.hypot(x - p[0], z - p[2]) > 10 && alive().every((f) => Math.hypot(x - f.char.pos[0], z - f.char.pos[2]) > 5)); return spots[Math.floor(random() * spots.length)] || [15.75, 15.75]; };
  function next() {
    m.fighters = m.fighters.filter((f) => !f.dead || f.dead < 2);
    if (mode === 'boss' || m.beaten >= WAVES) { const [x, z] = corner(); m.boss = add('godzilla', [x, 0.1, z], { boss: true }); m.boss.think = 2.5; wreck([x, 1, z], 3.2, 200, 1, null, null); say('boss', { who: m.boss }); return; }
    m.wave++; const kinds = Object.keys(KINDS).filter((k) => k !== creature);
    for (let i = 0; i < 3; i++) { const [x, z] = corner(); add(kinds[(m.wave * 3 + i) % kinds.length], [x, 0.1, z]); }
    say('wave', { n: m.wave });
  }
  m.player = add(creature, [0, 0.05, 0], { player: true }); m.player.char.yaw = Math.PI;
  let pause = 0; next();

  /** One step of 1/60 s. input: { x, z, jump, hold } with x and z the way to walk in the world. */
  function step(dt, input = {}) {
    m.time += dt; world.step(dt);
    for (const f of [...m.fighters]) {
      if (f.dead) { f.dead += dt; continue; }
      f.busy -= dt; f.stun -= dt; f.hurt -= dt; for (const k in f.rest) f.rest[k] -= dt;
      const c = f.char; let go = f.player ? (m.state === 'fight' && f.stun <= 0 ? input : {}) : m.state === 'fight' ? mind(f, dt) : {};
      if (f.act && !['stomp', 'leap'].includes(f.act.name)) { const slow = f.act.name === 'bite' || f.act.name === 'tail' ? 0.55 : 0.15, yaw = c.yaw; c.step(dt, { x: (go.x || 0) * slow, z: (go.z || 0) * slow }); c.yaw = yaw; if (f.player && f.act.name === 'burning' && Math.hypot(go.x || 0, go.z || 0) > 0.1) c.yaw += clamp(turnTo(yaw, Math.atan2(go.x, go.z)), -1.3 * dt, 1.3 * dt); }
      else c.step(dt, { x: go.x || 0, z: go.z || 0, run: true, jump: go.jump });
      if (f.player && f.glide && input.hold && c.vel[1] < -1.6 && !f.act) { c.vel[1] = -1.6; f.gliding = true; } else f.gliding = false;
      act(f, dt);
      if (f.thermo > 0) {
        const old = Math.floor(f.thermo); f.thermo -= dt;
        if (Math.floor(f.thermo) !== old) { say('pulse', { at: [...c.pos], r: PULSE, who: f }); for (const o of foes(f)) if (flat(c.pos, o.char.pos) < PULSE + o.wide - 0.85) hurt(o, o.boss ? 125 : 120, c.pos, f, 5); wreck(chest(f, 0.4), 4.5, 26, 1.5, null, f); }
      }
      if (f.player && !f.dead) { f.calm = foes(f).some((o) => flat(o.char.pos, c.pos) < 11) ? 0 : f.calm + dt; if (f.calm >= 1 && f.hp < f.max) { f.calm = 0; f.hp = Math.min(f.max, f.hp + 5); say('heal', { at: chest(f, 1) }); } }
    }
    for (const g of [...m.gusts]) {   // Dom's tailwind
      g.life -= dt; g.p[0] += g.dir[0] * 15 * dt; g.p[2] += g.dir[2] * 15 * dt; let stop = g.life <= 0;
      for (const o of foes(g.by)) if (!g.hit.has(o) && flat(g.p, o.char.pos) < o.wide + 0.5 && Math.abs(g.p[1] - chest(o)[1]) < o.height) { g.hit.add(o); hurt(o, 12, g.by.char.pos, g.by, 7); stop = true; }
      if (!stop && wreck(g.p, 0.45, 12, 1.6, g.dir, g.by)) stop = true;
      if (stop) m.gusts.splice(m.gusts.indexOf(g), 1);
    }
    rubble(dt);
    if (m.state === 'fight' && alive().length === 1) { pause += dt; if (pause > 1.6) { pause = 0; if (m.beaten) rebuild(); next(); } } else pause = 0;
    m.fighters = m.fighters.filter((f) => f.player || f.boss || f.dead < 2);
  }
  return Object.assign(m, { step, command, rebuild, wreck, hurt, add, start, chest });
}

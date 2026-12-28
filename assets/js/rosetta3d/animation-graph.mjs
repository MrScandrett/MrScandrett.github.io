/* rosetta3d/animation-graph.mjs: decides which clips play, how strongly, and at what moment (pure: no DOM or Three.js).
 *
 *   const graph = createGraph({ idle: { duration: 2 }, walk: { duration: 1.1, pace: 0.9, lead: 0.2 } }, settings);
 *   graph.step(dt, player);          // a rosetta3d/controller.mjs character
 *   graph.weights.walk               // 0–1; everything playing adds up to 1
 *   graph.times.walk                 // seconds into the clip
 *
 * Two layers of blending:
 *  - Poses (ground, crouch, jump, fall, land, preview) crossfade over `fade` seconds.
 *  - Inside "ground", idle, walk and run mix by real speed, so 3 m/s is part walk and part run.
 * Walk and run share one clock, the `phase` of the stride, or blending would cross the legs. `lead` lines them up: it is
 * where in the clip the same foot is furthest forward. `pace` is metres travelled per second per metre of height.
 * Settings and the clip choices are plain data, so engine exporters can translate them.
 */
import { airTime } from './controller.mjs';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const toward = (from, to, by) => from + clamp(to - from, -by, by);
const wrap = (v) => v - Math.floor(v);

export const SLOTS = {
  idle: 'Standing', walk: 'Walking', run: 'Running', jump: 'Jumping', fall: 'Falling', land: 'Landing',
  crouch: 'Crouching', crouchWalk: 'Crouch walking', swim: 'Swimming', action: 'Action',
};
export const ANIM_DEFAULTS = { fade: 0.15, blend: true, match: true, fit: true, dip: true, plant: true };
export const STATES = {
  ground: 'Ground', jump: 'Jump', fall: 'Fall', land: 'Land', crouch: 'Crouch', swim: 'Swim'
};
export const TRIGGERS = {
  fallSpeed: ['Start falling at', 0, 5, 0.1, 0],
  impact: ['Minimum landing impact', 0, 12, 0.1, 2.5],
  landSpeed: ['Skip landing at', 0, 10, 0.1, 0.5],
  creep: ['Crouch walk above', 0, 3, 0.05, 0.15]
};
export function transitionSettings(input) {
  const result = { fades: {} };
  for (const [key, [, min, max, , normal]] of Object.entries(TRIGGERS))
    result[key] = Number.isFinite(input?.[key]) ? clamp(input[key], min, max) : normal;
  for (const from of Object.keys(STATES)) for (const to of Object.keys(STATES)) {
    const edge = from + '-' + to, value = input?.fades?.[edge];
    if (from !== to && Number.isFinite(value)) result.fades[edge] = clamp(value, 0, .6);
  }
  return result;
}

/* The mix at one speed. Points are [slot, speed] in order; between two points it is a straight blend. */
export function speedMix(points, speed) {
  const out = Object.fromEntries(points.map(([slot]) => [slot, 0]));
  if (!points.length) return out;
  const at = points.findIndex(([, s]) => s > speed);
  if (at === 0) out[points[0][0]] = 1;
  else if (at < 0) out[points.at(-1)[0]] = 1;
  else {
    const [a, from] = points[at - 1], [b, to] = points[at], k = (speed - from) / (to - from);
    out[a] = 1 - k; out[b] = k;
  }
  return out;
}

/* Reads one foot through one cycle: `samples` are evenly spaced { along, up }, measured relative to the body.
 * Speed: while the foot is down the ground carries it backwards, so its speed near its lowest point is the speed the clip was
 * made for. (Dividing the stride by the cycle is wrong for a run, where both feet are in the air part of the time.)
 * A swinging foot can pass just as low, but it goes the other way and faster, so the direction with more samples wins. */
export function strideOf(samples, duration) {
  const n = samples.length, up = samples.map((s) => s.up), along = samples.map((s) => s.along);
  const low = Math.min(...up), band = low + Math.max(1e-6, (Math.max(...up) - low) * 0.12), step = duration / n;
  const speeds = [];
  samples.forEach((s, i) => { if (s.up <= band) speeds.push((along[(i + 1) % n] - along[(i + n - 1) % n]) / (2 * step)); });
  const back = speeds.filter((v) => v < 0), forth = speeds.filter((v) => v > 0), down = (back.length >= forth.length ? back : forth).map(Math.abs).sort((a, b) => a - b);
  return { speed: down[down.length >> 1] || 0, lead: along.indexOf(Math.max(...along)) / n };
}

export function createGraph(clips, settings = ANIM_DEFAULTS) {
  const has = (slot) => !!clips[slot];
  const g = {
    clips, settings, weights: {}, times: {}, layer: 'ground', phase: 0,
    bend: 0,        // 0–1: how far to bend the legs by hand (crouching without a clip, or soaking up a landing)
    action: { time: 0, upper: 0, lower: 0 }, preview: null,
  };
  const layers = { ground: 1, crouch: 0, jump: 0, fall: 0, land: 0, swim: 0, preview: 0 };
  const mix = {};          // smoothed idle/walk/run weights
  const crouchMix = { crouch: 0, crouchWalk: 0 };
  let landings = null, lastUp = 0, impact = 0, dip = 0, dipAge = 1, landLeft = 0, crouch = 0, acting = false, lower = 0;
  let jumpTime = 0, fallTime = 0, landTime = 0, crouchTime = 0, crouchWalkTime = 0, idleTime = 0, previewTime = 0;

  g.act = () => { if (has('action')) { acting = true; g.action.time = 0; } };
  g.show = (slot) => {
    if (slot === 'action') { g.act(); return; }
    g.preview = has(slot) ? slot : null; previewTime = 0;
  };

  g.step = (dt, player) => {
    const cfg = player.config, height = cfg.height, speed = player.speed;
    const rate = settings.fade > 0.001 ? dt / settings.fade : 1;
    const transitions = settings.transitions;
    const air = ['jump', 'fall', 'slide'].includes(player.state);
    if (landings === null) landings = player.landings;
    if (!player.grounded) impact = Math.max(0, -player.vel[1]);
    if (player.landings !== landings) {
      landings = player.landings;
      if (impact > (transitions?.impact ?? 2.5)) {
        if (has('land')) { landLeft = Math.min(clips.land.duration, 1); landTime = 0; }
        else if (settings.dip) { dip = clamp((impact - 1) / 12, 0.12, 0.7); dipAge = 0; }
      }
    }
    if (g.preview && (speed > 0.2 || air || player.crouched || player.state === 'swim')) g.preview = null;

    /* 1. Which pose? */
    const crouchClip = has('crouch') || has('crouchWalk');
    landLeft = Math.max(0, landLeft - dt);
    const threshold = transitions?.fallSpeed ?? 0;
    const falling = player.vel[1] < -threshold || (player.state === 'fall' && threshold === 0);
    const was = g.layer;
    g.layer = player.state === 'swim' && has('swim') ? 'swim' : air && has('fall') && (falling || !has('jump')) ? 'fall' : air && has('jump') ? 'jump'
      : g.preview ? 'preview' : player.crouched && crouchClip && !air ? 'crouch' : landLeft > 0 && speed < (transitions?.landSpeed ?? .5) && !air ? 'land' : 'ground';
    if (was !== g.layer) {
      g.edge = was + '-' + g.layer;
      if (was !== 'preview' && g.layer !== 'preview') g.lastTransition = [was, g.layer];
    }
    const fade = transitions?.fades?.[g.edge] ?? settings.fade;
    const layerRate = fade > .001 ? dt / fade : 1;
    let sum = 0;
    for (const name of Object.keys(layers)) sum += layers[name] = toward(layers[name], name === g.layer ? 1 : 0, layerRate);

    /* 2. Standing, walking and running, mixed by speed. */
    const points = [['idle', 0], ['walk', cfg.walkSpeed], ['run', cfg.runSpeed]].filter(([slot]) => has(slot)).sort((a, b) => a[1] - b[1]);
    let want = speedMix(points, speed);
    if (!settings.blend && points.length) {
      const wanted = player.state === 'run' ? ['run', 'walk', 'idle'] : player.state === 'walk' ? ['walk', 'run', 'idle'] : ['idle', 'walk', 'run'];
      const only = wanted.find(has);
      want = Object.fromEntries(points.map(([slot]) => [slot, slot === only ? 1 : 0]));
    }
    let mixed = 0;
    for (const [slot] of points) mixed += mix[slot] = toward(mix[slot] ?? want[slot], want[slot], rate);

    /* 3. The stride clock. Distance per cycle is mixed the same way, so feet stay put at in-between speeds too. */
    const gaits = ['walk', 'run'].filter(has), moving = gaits.reduce((s, slot) => s + want[slot], 0);
    const share = (slot) => (moving > 0 ? want[slot] / moving : slot === gaits[0] ? 1 : 0);
    const natural = gaits.reduce((s, slot) => s + share(slot) / clips[slot].duration, 0);
    const stride = gaits.reduce((s, slot) => s + share(slot) * (clips[slot].pace || 0) * clips[slot].duration * height, 0) * (settings.blend ? moving : 1);
    g.cycles = !speed ? 0 : settings.match && stride > 0.05 ? clamp(speed / stride, natural * 0.4, natural * 3) : natural;
    g.phase = wrap(g.phase + g.cycles * dt);

    /* 4. Clocks for everything else. */
    idleTime += dt;
    const hang = airTime(cfg.gravity, cfg.jumpHeight);
    if (g.layer === 'jump') {
      const length = clips.jump.duration, again = player.vel[1] > lastUp + 1;
      if (was !== 'jump') jumpTime = player.state === 'jump' ? 0 : length / 2;   // walked off a ledge: skip the take-off
      else if (again) jumpTime = 0;
      const fit = settings.fit ? clamp(length / (has('fall') ? hang / 2 : hang), 0.2, 4) : 1;
      jumpTime = Math.min(length, jumpTime + dt * fit);
    }
    lastUp = player.vel[1];
    fallTime = g.layer === 'fall' && was !== 'fall' ? 0 : fallTime + dt;
    landTime += dt; crouchTime += dt; previewTime += dt;
    if (has('crouchWalk')) {
      const own = (clips.crouchWalk.pace || 0) * height;
      crouchWalkTime += dt * (settings.match && own > 0.05 ? clamp(speed / own, 0, 3) : speed > 0.05 ? 1 : 0);
    }
    const creep = has('crouchWalk') && (speed > (transitions?.creep ?? .15) || !has('crouch')) ? 1 : 0;
    crouchMix.crouchWalk = toward(crouchMix.crouchWalk, creep, rate); crouchMix.crouch = 1 - crouchMix.crouchWalk;

    /* 5. Bend the legs where there is no clip to do it. */
    const down = player.crouched && !crouchClip ? 1 : 0;
    crouch += (down - crouch) * (1 - Math.exp(-14 * dt));
    dipAge += dt;
    const soak = dipAge < 0.06 ? dipAge / 0.06 : Math.exp(-(dipAge - 0.06) * 9);
    g.bend = clamp(Math.max(crouch, settings.dip ? dip * soak : 0), 0, 1);
    if (g.bend < 0.005) g.bend = 0;

    /* 6. Add it up. */
    const w = {}, add = (slot, value) => { if (has(slot)) w[slot] = (w[slot] || 0) + value / sum; };
    for (const [slot] of points) add(slot, layers.ground * mix[slot] / (mixed || 1));
    for (const slot of ['jump', 'fall', 'land', 'swim']) add(slot, layers[slot]);
    for (const slot of ['crouch', 'crouchWalk']) add(slot, layers.crouch * crouchMix[slot]);
    if (g.preview) g.shown = g.preview;
    if (g.shown) add(g.shown, layers.preview);
    const t = g.times, loop = (slot, time) => { if (has(slot)) t[slot] = wrap(time / clips[slot].duration) * clips[slot].duration; };
    loop('idle', idleTime); loop('fall', fallTime); loop('swim', idleTime); loop('crouch', crouchTime); loop('crouchWalk', crouchWalkTime);
    for (const slot of gaits) t[slot] = wrap(g.phase + (clips[slot].lead || 0)) * clips[slot].duration;
    if (has('jump')) t.jump = jumpTime;
    if (has('land')) t.land = Math.min(landTime, clips.land.duration);
    if (g.shown && layers.preview > 0) loop(g.shown, previewTime);
    g.weights = w;

    /* 7. The action plays once, on the whole body when standing still and on the upper body otherwise. */
    const still = speed < 0.2 && !air && !player.crouched ? 1 : 0;
    if (acting) {
      const length = clips.action.duration, edge = Math.min(Math.max(settings.fade, 0.01), length / 3);
      g.action.time += dt;
      if (g.action.time >= length) acting = false;
      lower = g.action.time <= dt ? still : toward(lower, still, rate);
      g.action.upper = acting ? clamp(Math.min(g.action.time, length - g.action.time) / edge, 0, 1) : 0;
      g.action.lower = g.action.upper * lower;
    }
  };
  return g;
}

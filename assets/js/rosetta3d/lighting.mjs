/* rosetta3d/lighting.mjs: the sun, the moon, the sky and lamps, as numbers (pure: no DOM or Three.js). light-view.mjs draws them.
 *
 * In a scene file:
 *   sky?: { time, turn, fog, fill, day }
 *     time  0–24, the hour when the level starts      turn  degrees to turn the sun's path about the upright axis
 *     fog   how many metres you can see               fill  how bright the light from the whole sky is (1 is normal)
 *     day   seconds in a full day, or 0 for a sun that stands still
 *   object.light?: { kind: 'glow'|'spot', color, power, reach, cone?, flicker? }
 *     The object is the lamp. A glow shines all round; a spot shines out of its underside, so turning the object aims it.
 *     power is in candela, reach in metres, cone in degrees from edge to edge.
 * A level with no `sky` is lit plainly, by day or night to match the site's theme.
 *
 * The sun follows a real path: the one at 35° north on the equinox, up at 6 in the east (+X), high in the south (+Z) at noon,
 * down at 18 in the west. The moon is full, so it is always opposite.
 */
const RAD = Math.PI / 180, LATITUDE = 35 * RAD;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const within = (v, lo, hi, usual) => (Number.isFinite(v) ? clamp(v, lo, hi) : usual);
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const COLOR = /^#[0-9a-f]{6}$/i;

export const MAX_LAMPS = 60;
export const SKY = { time: 10, turn: 0, fog: 90, fill: 1, day: 0 };
export const LIGHT = { kind: 'glow', color: '#ffc37a', power: 12, reach: 9 };
export const SKIES = {
  dawn: { label: 'Dawn', icon: '🌅', time: 6.6, fog: 60 }, day: { label: 'Day', icon: '☀️', time: 11, fog: 120 }, golden: { label: 'Golden hour', icon: '🌇', time: 16.8, fog: 100 },
  dusk: { label: 'Dusk', icon: '🌆', time: 18.4, fog: 70 }, night: { label: 'Night', icon: '🌙', time: 23, fog: 60 }, mist: { label: 'Mist', icon: '🌫️', time: 8, fog: 26 },
};

export function checkSky(s) {
  if (typeof s !== 'object' || s === null) throw new Error('The sky needs a time of day.');
  const time = within(s.time, 0, 24, SKY.time), day = within(s.day, 0, 3600, 0);
  return { time: time === 24 ? 0 : time, turn: ((within(s.turn, -3600, 3600, 0) % 360) + 360) % 360, fog: within(s.fog, 8, 180, SKY.fog), fill: within(s.fill, 0.1, 2, 1), day: day && Math.max(30, day) };
}
export function checkLight(l, id) {
  if (l.kind !== 'glow' && l.kind !== 'spot') throw new Error(`The light on "${id}" has to be a glow or a spot.`);
  if (l.color !== undefined && !COLOR.test(l.color)) throw new Error(`The light on "${id}" needs a color like #ffc37a.`);
  return { kind: l.kind, color: l.color || LIGHT.color, power: within(l.power, 0, 200, LIGHT.power), reach: within(l.reach, 0.5, 40, LIGHT.reach), ...(l.kind === 'spot' && { cone: within(l.cone, 10, 150, 60) }), ...(l.flicker && { flicker: true }) };
}

/* The hour, `seconds` after the level started. */
export const hourAt = (sky, seconds) => (sky.day ? (sky.time + seconds / sky.day * 24) % 24 : sky.time);
/* Which way the sun is, as a unit vector pointing at it. */
export function sunAt(hour, turn = 0) {
  const h = (hour - 12) * 15 * RAD, x = -Math.sin(h), y = Math.cos(LATITUDE) * Math.cos(h), z = Math.sin(LATITUDE) * Math.cos(h), a = turn * RAD;
  return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
}
export function clock(hour) {
  const m = Math.round(hour * 60) % 1440, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/* Colours by how high the sun is, in degrees: [height, overhead, horizon, sunlight, light from the ground, sky brightness]. */
const LOOKS = [
  [-18, '#070d24', '#18233f', '#ff7a3a', '#20283a', 0.5], [-7, '#18245a', '#4d426f', '#ff7a3a', '#2c3040', 0.68], [-1, '#3b5796', '#d98058', '#ff7a3a', '#4a4844', 0.95],
  [7, '#5488c6', '#f3c48e', '#ffb878', '#66685a', 1.3], [22, '#5296da', '#c4def0', '#fff0d8', '#6d7a64', 1.7], [90, '#4a8fd8', '#cbe2f2', '#fff5e6', '#6d7a64', 1.85],
].map(([height, ...rest]) => [height, ...rest.map((v) => (typeof v === 'string' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) : v))]);
const MOON = [0.72, 0.8, 1];

/* Everything the drawing needs at one moment. Colours are [r, g, b] from 0 to 1, as on a screen (sRGB). */
export function skyAt(sky, seconds = 0) {
  const hour = hourAt(sky, seconds), sun = sunAt(hour, sky.turn), height = Math.asin(sun[1]) / RAD;
  let i = 0; while (i < LOOKS.length - 2 && height > LOOKS[i + 1][0]) i++;
  const a = LOOKS[i], b = LOOKS[i + 1], t = clamp((height - a[0]) / (b[0] - a[0]), 0, 1), mix = (k) => (Array.isArray(a[k]) ? a[k].map((v, n) => v + (b[k][n] - v) * t) : a[k] + (b[k] - a[k]) * t);
  // One light does for both: it dies away as the sun sets and comes back as the moon, so shadows never jump across the ground.
  const up = height >= 0, horizon = mix(2), haze = clamp(1 - sky.fog / 90, 0, 0.9);
  return {
    hour, height, sun, moon: sun.map((v) => -v), night: ease(2, -10, height), stars: ease(-3, -13, height) * (1 - haze),
    overhead: mix(1).map((v, n) => v + (horizon[n] - v) * haze), horizon, haze,
    key: { dir: up ? sun : sun.map((v) => -v), color: up ? mix(3) : MOON, power: (up ? 2.8 * ease(0, 16, height) : 0.75 * ease(0, 14, -height)) * (1 - 0.6 * haze) },
    fill: { sky: mix(1).map((v) => 0.5 * v + 0.5), ground: mix(4), power: mix(5) * sky.fill },
    fog: { near: sky.fog * 0.3, far: sky.fog },
  };
}

/* A flame: slow, shallow and never sudden, well clear of what can trouble people who are sensitive to flashing light. */
export const flicker = (seconds, seed) => 1 + 0.07 * Math.sin(seconds * 5.1 + seed) + 0.05 * Math.sin(seconds * 8.3 + seed * 2.3) + 0.04 * Math.sin(seconds * 2.2 + seed * 5.7);

/* A screen can only light a few lamps at once, so the ones that matter most take turns. Each slot fades its lamp out before
   it takes another, so nothing pops. offers: [{ id, score }]; only scores above 0 count. */
export function createSlots(count, seconds = 0.35) {
  const slots = Array.from({ length: count }, () => ({ id: null, gain: 0 }));
  return {
    slots,
    /* `skip`: straight to the answer, for a new level or a jump of the camera. */
    update(offers, dt, skip = false) {
      const wanted = offers.filter((o) => o.score > 0).map((o) => ({ id: o.id, score: o.score * (slots.some((s) => s.id === o.id) ? 1.2 : 1) })).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, count).map((o) => o.id);
      const waiting = wanted.filter((id) => !slots.some((s) => s.id === id)), pace = skip ? Infinity : dt / seconds;
      for (const s of slots) {
        const stay = s.id !== null && wanted.includes(s.id);
        if (!stay) { s.gain = Math.max(0, s.gain - pace); if (s.gain === 0 || s.id === null) { s.id = waiting.shift() ?? null; s.gain = 0; } }
        if (s.id !== null && wanted.includes(s.id)) s.gain = Math.min(1, s.gain + pace);
      }
      return slots;
    },
  };
}

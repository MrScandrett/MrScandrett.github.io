// Wi-Fi & Bluetooth: the radio maths behind the lesson's sims. Pure, DOM-free.
// Tested by tests/wifi-radio-core.test.mjs.
//
// Units: metres, MHz/GHz, dB, dBm. Floor plans use metres with y pointing down.
// The numbers are classroom models, not a site survey: a log-distance path loss
// plus a fixed loss for each wall the straight line crosses.

export const C = 299792458; // speed of light, m/s

/* ── Bands and channels ───────────────────────────────────────────── */

export const BANDS = {
  '2.4': { id: '2.4', label: '2.4 GHz', ghz: 2.437, txDbm: 17, channels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  '5': { id: '5', label: '5 GHz', ghz: 5.5, txDbm: 17, channels: [36, 40, 44, 48, 149, 153, 157, 161, 165] },
  '6': { id: '6', label: '6 GHz', ghz: 6.4, txDbm: 17, channels: [1, 5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45] }
};

/** Centre frequency of a Wi-Fi channel, in MHz. */
export function channelCenterMHz(band, ch) {
  if (band === '2.4') return ch === 14 ? 2484 : 2407 + 5 * ch;
  if (band === '5') return 5000 + 5 * ch;
  if (band === '6') return 5950 + 5 * ch;
  throw new Error('unknown band ' + band);
}

/** Wavelength in metres for a frequency in GHz. */
export function wavelength(ghz) {
  return C / (ghz * 1e9);
}

/**
 * How much of channel a's width is shared with channel b (0 … 1), treating each
 * as a flat block `widthMHz` wide. 2.4 GHz channels 1 and 6 are 25 MHz apart: 0.
 */
export function channelOverlap(band, a, b, widthMHz = 20) {
  const d = Math.abs(channelCenterMHz(band, a) - channelCenterMHz(band, b));
  return Math.max(0, widthMHz - d) / widthMHz;
}

/* ── Signal strength ──────────────────────────────────────────────── */

/** Free-space path loss in dB (distance in metres, frequency in MHz). */
export function fspl(dMeters, fMHz) {
  return 20 * Math.log10(dMeters) + 20 * Math.log10(fMHz) - 27.55;
}

/** Loss in dB for one pass through a wall, per band. Typical teaching values; real walls vary. */
export const MATERIALS = {
  drywall: { label: 'Drywall', loss: { '2.4': 3, '5': 4, '6': 5 }, color: '#cbd5e1' },
  glass: { label: 'Window glass', loss: { '2.4': 3, '5': 6, '6': 7 }, color: '#7dd3fc' },
  wood: { label: 'Wooden door', loss: { '2.4': 4, '5': 6, '6': 7 }, color: '#b45309' },
  brick: { label: 'Brick', loss: { '2.4': 8, '5': 14, '6': 16 }, color: '#c2410c' },
  concrete: { label: 'Concrete', loss: { '2.4': 15, '5': 25, '6': 28 }, color: '#78716c' },
  metal: { label: 'Metal (fridge, lift)', loss: { '2.4': 30, '5': 35, '6': 38 }, color: '#94a3b8' }
};

export const PATH_LOSS_EXPONENT = 3; // typical indoors (furniture, people, bounces); walls are counted separately

/** Do segments p1-p2 and q1-q2 cross? (Touching at an end counts.) */
export function segmentsCross(p1, p2, q1, q2) {
  const d = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(q1, q2, p1), d2 = d(q1, q2, p2), d3 = d(p1, p2, q1), d4 = d(p1, p2, q2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (a, b, c) => Math.min(a.x, b.x) - 1e-9 <= c.x && c.x <= Math.max(a.x, b.x) + 1e-9 &&
    Math.min(a.y, b.y) - 1e-9 <= c.y && c.y <= Math.max(a.y, b.y) + 1e-9;
  if (d1 === 0 && on(q1, q2, p1)) return true;
  if (d2 === 0 && on(q1, q2, p2)) return true;
  if (d3 === 0 && on(p1, p2, q1)) return true;
  if (d4 === 0 && on(p1, p2, q2)) return true;
  return false;
}

/** Total wall loss (dB) on the straight line from a to b. */
export function wallLoss(a, b, walls, band) {
  let loss = 0;
  for (const w of walls) {
    if (segmentsCross(a, b, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 })) {
      const m = MATERIALS[w.material] || MATERIALS.drywall;
      loss += m.loss[band];
    }
  }
  return loss;
}

/**
 * Received power (dBm) at point p from a router at r.
 * opts: { band, walls, txDbm, exponent }
 */
export function rssiAt(r, p, opts) {
  const band = opts.band || '2.4';
  const b = BANDS[band];
  const tx = opts.txDbm ?? b.txDbm;
  const n = opts.exponent ?? PATH_LOSS_EXPONENT;
  const d = Math.max(0.5, Math.hypot(p.x - r.x, p.y - r.y));
  const pl = fspl(1, b.ghz * 1000) + 10 * n * Math.log10(d);
  return tx - pl - wallLoss(r, p, opts.walls || [], band);
}

/** A signal-strength reading in words, the way a phone's Wi-Fi bars would. */
export function signalLabel(dbm) {
  if (dbm >= -50) return { bars: 4, word: 'Excellent' };
  if (dbm >= -60) return { bars: 4, word: 'Very good' };
  if (dbm >= -67) return { bars: 3, word: 'Good: video calls are fine' };
  if (dbm >= -75) return { bars: 2, word: 'Fair: web pages, slow video' };
  if (dbm >= -85) return { bars: 1, word: 'Weak: drops out' };
  return { bars: 0, word: 'No connection' };
}

export const NOISE_FLOOR_DBM = -95; // thermal noise in a 20 MHz channel plus a receiver's own noise

/** Wi-Fi 6, 20 MHz, one antenna stream: [min SNR dB, Mbps] for MCS 0–11 (approximate thresholds). */
export const MCS_TABLE = [
  [2, 8.6], [5, 17.2], [9, 25.8], [11, 34.4], [15, 51.6], [18, 68.8],
  [20, 77.4], [25, 86.0], [29, 103.2], [31, 114.7], [34, 129.0], [37, 143.4]
];
export const MAX_MBPS = MCS_TABLE[MCS_TABLE.length - 1][1];

/** Fastest rate the radio can pick at this signal-to-noise ratio. mcs -1 = cannot connect. */
export function rateForSnr(snrDb) {
  let best = { mcs: -1, mbps: 0 };
  MCS_TABLE.forEach(([min, mbps], i) => { if (snrDb >= min) best = { mcs: i, mbps }; });
  return best;
}

/**
 * dBm across a floor plan. Returns { cols, rows, cell, data: Float32Array } with
 * data[row * cols + col] the strongest signal from any router at that cell's centre.
 * plan: { w, h, walls, routers: [{ x, y }] }, opts: { band, cell }.
 */
export function coverageGrid(plan, opts = {}) {
  const cell = opts.cell || 0.25;
  const cols = Math.ceil(plan.w / cell);
  const rows = Math.ceil(plan.h / cell);
  const data = new Float32Array(cols * rows);
  const band = opts.band || '2.4';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const p = { x: (i + 0.5) * cell, y: (j + 0.5) * cell };
      let best = -200;
      for (const r of plan.routers) best = Math.max(best, rssiAt(r, p, { band, walls: plan.walls }));
      data[j * cols + i] = best;
    }
  }
  return { cols, rows, cell, data };
}

/** Share of a coverage grid at or above a threshold (default -67 dBm, "good"). */
export function coverageShare(grid, threshold = -67) {
  let n = 0;
  for (const v of grid.data) if (v >= threshold) n++;
  return n / grid.data.length;
}

/* ── Neighbours: channels and interference ────────────────────────── */

export const PREAMBLE_DETECT_DBM = -82; // a Wi-Fi radio hears another Wi-Fi signal above this and waits
export const ENERGY_DETECT_DBM = -62; // any radio energy above this makes a Wi-Fi radio wait

const toMw = (dbm) => Math.pow(10, dbm / 10);
const toDbm = (mw) => 10 * Math.log10(mw);

/**
 * Score a set of neighbouring routers on their chosen channels.
 * routers: [{ x, y, ch, client: { x, y } }]; opts: { band, walls }.
 * For each router: who it takes turns with (heard on the same channel, or loud
 * enough on an overlapping one), the noise left over from overlapping channels
 * it can't decode, its SINR, rate, airtime share and a 0–1 score
 * (share × rate / best rate).
 */
export function neighbourReport(routers, opts = {}) {
  const band = opts.band || '2.4';
  const walls = opts.walls || [];
  return routers.map((r, i) => {
    const client = r.client || r;
    const signal = rssiAt(r, client, { band, walls });
    let noiseMw = toMw(NOISE_FLOOR_DBM);
    const sharesWith = [];
    const interferers = [];
    routers.forEach((o, j) => {
      if (i === j) return;
      const ov = channelOverlap(band, r.ch, o.ch);
      if (ov <= 0) return;
      const heardAtRouter = rssiAt(o, r, { band, walls });
      const sameChannel = r.ch === o.ch;
      const heard = sameChannel ? heardAtRouter >= PREAMBLE_DETECT_DBM
        : heardAtRouter + 10 * Math.log10(ov) >= ENERGY_DETECT_DBM;
      if (heard) { sharesWith.push(j); return; }
      // Not heard, so it talks over us: its power in our channel lands on our client as noise.
      const atClient = rssiAt(o, client, { band, walls }) + 10 * Math.log10(ov);
      noiseMw += toMw(atClient);
      interferers.push(j);
    });
    const noiseDbm = toDbm(noiseMw);
    const sinr = signal - noiseDbm;
    const rate = rateForSnr(sinr);
    const share = 1 / (1 + sharesWith.length);
    return { signal, noiseDbm, sinr, rate, share, sharesWith, interferers, score: share * rate.mbps / MAX_MBPS, mbps: share * rate.mbps };
  });
}

/** Sum of scores: how well the whole neighbourhood is doing. */
export function neighbourhoodScore(routers, opts) {
  return neighbourReport(routers, opts).reduce((s, r) => s + r.score, 0);
}

/** Greedy channel plan: each router in turn takes the channel that helps the whole block most. */
export function suggestChannels(routers, opts = {}) {
  const band = opts.band || '2.4';
  const choices = opts.choices || (band === '2.4' ? [1, 6, 11] : BANDS[band].channels);
  const out = routers.map((r) => ({ ...r }));
  for (let pass = 0; pass < 3; pass++) {
    for (const r of out) {
      let bestCh = r.ch, bestScore = -1;
      for (const ch of choices) {
        r.ch = ch;
        const s = neighbourhoodScore(out, { band, walls: opts.walls });
        if (s > bestScore + 1e-9) { bestScore = s; bestCh = ch; }
      }
      r.ch = bestCh;
    }
  }
  return out.map((r) => r.ch);
}

/* ── Taking turns: CSMA/CA ────────────────────────────────────────── */

/** Small seeded PRNG (mulberry32) so a run can be replayed. */
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Slotted listen-before-talk. Every station always has a frame to send. Each
 * counts down a random backoff in [0, CW] while the air is quiet, freezes while
 * someone else is sending, and transmits at zero. One sender = success; two or
 * more at once = collision, and each doubles its CW (up to cwMax).
 * opts: { stations, slots, cwMin = 15, cwMax = 1023, frameSlots = 10, seed = 1, rts = false }
 * Returns { events: [{ t, dur, who: [...], ok }], successes, collisions, efficiency, perStation }.
 */
export function csmaSimulate(opts) {
  const n = opts.stations;
  const slots = opts.slots || 2000;
  const cwMin = opts.cwMin ?? 15;
  const cwMax = opts.cwMax ?? 1023;
  const frame = opts.frameSlots || 10;
  // With RTS/CTS a collision only wastes the short RTS (2 slots), not a whole frame.
  const collideDur = opts.rts ? 2 : frame;
  const rand = rng(opts.seed ?? 1);
  const cw = new Array(n).fill(cwMin);
  const backoff = cw.map((w) => Math.floor(rand() * (w + 1)));
  const perStation = new Array(n).fill(0);
  const events = [];
  let successes = 0, collisions = 0, busySlots = 0, t = 0;
  while (t < slots) {
    const ready = [];
    for (let i = 0; i < n; i++) if (backoff[i] === 0) ready.push(i);
    if (ready.length === 0) {
      for (let i = 0; i < n; i++) backoff[i]--;
      t++;
      continue;
    }
    const ok = ready.length === 1;
    const dur = ok ? frame + (opts.rts ? 2 : 0) : collideDur;
    events.push({ t, dur, who: ready, ok });
    if (ok) { successes++; perStation[ready[0]]++; busySlots += frame; } else collisions++;
    for (const i of ready) {
      cw[i] = ok ? cwMin : Math.min(cwMax, cw[i] * 2 + 1);
      backoff[i] = Math.floor(rand() * (cw[i] + 1));
    }
    t += dur + 1; // +1: the gap (DIFS) before anyone may count again
  }
  return { events, successes, collisions, efficiency: busySlots / t, perStation };
}

/* ── Bluetooth ────────────────────────────────────────────────────── */

/** Bluetooth Classic channel k (0–78), 1 MHz apart, in MHz. */
export function btClassicMHz(k) {
  return 2402 + k;
}

/**
 * Bluetooth Low Energy channel index (0–39) to MHz. Indexes 37, 38, 39 are the
 * advertising channels, placed at 2402, 2426 and 2480 MHz, in the gaps between
 * Wi-Fi channels 1, 6 and 11. 0–36 are data channels.
 */
export function bleMHz(index) {
  if (index === 37) return 2402;
  if (index === 38) return 2426;
  if (index === 39) return 2480;
  if (index <= 10) return 2404 + 2 * index;
  return 2428 + 2 * (index - 11);
}

export const BLE_ADVERTISING = [37, 38, 39];

/** Is a Bluetooth carrier at this MHz strictly inside a busy 20 MHz Wi-Fi channel? */
export function insideWifi(mhz, wifiChannels, halfWidth = 10) {
  return wifiChannels.some((ch) => Math.abs(mhz - channelCenterMHz('2.4', ch)) < halfWidth);
}

/**
 * Adaptive Frequency Hopping channel map: the channels left after removing those
 * inside busy Wi-Fi channels. mode 'classic' → list of k (0–78); 'le' → data
 * channel indexes 0–36. The spec needs at least 20 (classic) or 2 (LE) left.
 */
export function afhMap(mode, busyWifi) {
  if (mode === 'classic') {
    const used = [];
    for (let k = 0; k < 79; k++) if (!insideWifi(btClassicMHz(k), busyWifi)) used.push(k);
    return used.length >= 20 ? used : Array.from({ length: 79 }, (_, k) => k);
  }
  const used = [];
  for (let i = 0; i < 37; i++) if (!insideWifi(bleMHz(i), busyWifi)) used.push(i);
  return used.length >= 2 ? used : Array.from({ length: 37 }, (_, i) => i);
}

/**
 * BLE Channel Selection Algorithm #1 (Bluetooth Core spec, Vol 6, Part B, 4.5.8.2):
 * unmapped = (last + hopIncrement) mod 37; if unmapped is in the map use it,
 * else use used[unmapped mod used.length]. Returns n channel indexes.
 */
export function bleHops(n, { hopIncrement = 7, used = null, start = 0 } = {}) {
  const map = used || Array.from({ length: 37 }, (_, i) => i);
  const set = new Set(map);
  const out = [];
  let last = start;
  for (let i = 0; i < n; i++) {
    const unmapped = (last + hopIncrement) % 37;
    last = unmapped;
    out.push(set.has(unmapped) ? unmapped : map[unmapped % map.length]);
  }
  return out;
}

/**
 * Bluetooth Classic hop list (1600 hops a second). The real sequence comes from
 * the central's address and clock; a seeded generator stands in for it here.
 * With AFH, a hop that lands on an unused channel is remapped onto a used one.
 */
export function classicHops(n, { seed = 7, used = null } = {}) {
  const rand = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = Math.floor(rand() * 79);
    if (!used || used.includes(k)) out.push(k);
    else out.push(used[k % used.length]);
  }
  return out;
}

/** Hops (as MHz) that land inside busy Wi-Fi. */
export function hopsHit(mhzList, busyWifi) {
  return mhzList.filter((f) => insideWifi(f, busyWifi)).length;
}

/**
 * How long a coin cell lasts for a BLE device that wakes once per connection
 * interval, keeps its radio on for onMs, and sleeps the rest of the time.
 * Returns { dutyPercent, averageUa, days }. Defaults: a CR2032 (~225 mAh),
 * ~6 mA with the radio on, ~2 µA asleep.
 */
export function bleBatteryDays({ intervalMs, onMs = 2, activeMa = 6, sleepUa = 2, capacityMah = 225 }) {
  const duty = Math.min(1, onMs / intervalMs);
  const averageUa = duty * activeMa * 1000 + (1 - duty) * sleepUa;
  const hours = capacityMah * 1000 / averageUa;
  return { dutyPercent: duty * 100, averageUa, days: hours / 24 };
}

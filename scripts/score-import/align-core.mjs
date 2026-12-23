// Finds when each bar of a score begins in a recording of it. Pure: samples in, seconds out.
// Both sides become "how much of each of the 12 note names is sounding, and which are starting"; dynamic time warping matches the two,
// then each bar line is moved to the nearest place where its own first notes are struck.
import { tempoAt } from '../../src/score-engine/clock.mjs';
import { barIndexOf } from '../../src/score-engine/model.mjs';

export const RATE = 11025;
const EPS = 1e-6;

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = -2 * Math.PI / len;
    for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const q = i + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[i] - x; im[q] = im[i] - y; re[i] += x; im[i] += y; } }
  }
}

// Loudness in thirds of a semitone from A1 up, one row per hop.
export function spectrum(samples, size, hop) {
  const bands = 36 * 6, rows = [], win = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size)), of = new Int16Array(size / 2).fill(-1);
  for (let k = 2; k < size / 2; k++) { const b = Math.round(36 * Math.log2(k * RATE / size / 55)); if (b >= 0 && b < bands) of[k] = b; }
  for (let t = 0; t < samples.length; t += hop) {
    const re = new Float64Array(size), im = new Float64Array(size), row = new Float32Array(bands), from = t - size / 2;
    for (let i = 0; i < size; i++) { const v = samples[from + i]; if (v) re[i] = v * win[i]; }
    fft(re, im);
    for (let k = 2; k < size / 2; k++) if (of[k] >= 0) row[of[k]] += re[k] * re[k] + im[k] * im[k];
    for (let b = 0; b < bands; b++) row[b] = Math.log1p(1000 * Math.sqrt(row[b]) / size);
    rows.push(row);
  }
  return rows;
}

// Old recordings and other pitch standards sit between our notes: how many thirds of a semitone to move by.
export function tuning(rows) { const sum = [0, 0, 0]; rows.forEach(r => r.forEach((v, b) => { sum[b % 3] += v * v; })); const best = sum.indexOf(Math.max(...sum)); return best === 2 ? -1 : best; }

const unit = v => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n); if (n > EPS) for (let i = 0; i < v.length; i++) v[i] /= n; return v; };
function features(chroma) {
  const starts = chroma.map((c, t) => c.map((v, i) => Math.max(0, v - (t ? chroma[t - 1][i] : 0)))), peak = starts.map(s => Math.hypot(...s)), top = [...peak].sort((a, b) => a - b)[Math.floor(peak.length * 0.95)] || 1;
  // Silence is something to match too: a bar's rest in the score belongs with a hush in the recording.
  const level = chroma.map(c => Math.hypot(...c)), hush = ([...level].sort((a, b) => a - b)[Math.floor(level.length * 0.9)] || 0) * 0.1;
  return chroma.map((c, t) => ({ quiet: level[t] <= hush, c: unit(level[t] <= hush ? new Float32Array(12) : Float32Array.from(c)), s: Float32Array.from(starts[t], v => v / top) }));
}
export function audioFeatures(rows, tune, turn = 0) {
  return features(rows.map(r => { const c = new Array(12).fill(0); r.forEach((v, b) => { const semi = Math.round((b - tune) / 3); if (semi >= 0) c[((semi + 9 - turn) % 12 + 12) % 12] += v * v; }); return c.map(Math.sqrt); }));
}

// The score as played in a given order of bars: notes and bar lines in seconds at the printed tempo.
export function timeline(model, order = model.order) {
  const bars = [], notes = []; let time = 0;
  order.forEach(bi => {
    const len = model.staves[0].bars[bi].length, start = model.barStart[bi], spb = 60 / tempoAt(model, start); bars.push(time);
    model.staves.forEach(st => st.bars[bi].events.forEach(ev => { if (ev.kind === 'note') ev.pitches.forEach(p => notes.push({ midi: p.midi + (st.sounding || 0), at: time + ev.start * spb, dur: ev.dur * spb, grace: !!ev.grace })); }));
    time += len * spb;
  });
  bars.push(time); return { bars, notes, length: time };
}
function scoreFeatures(line, step, count) {
  const chroma = Array.from({ length: count }, () => new Array(12).fill(0));
  line.notes.forEach(n => { const a = Math.round(n.at / step), b = Math.max(a + 1, Math.round((n.at + n.dur) / step)); for (let t = a; t < b && t < count; t++) { const v = Math.exp(-(t - a) * step * 0.7); chroma[t][n.midi % 12] += v; chroma[t][(n.midi + 7) % 12] += v * 0.2; } });
  return features(chroma.map(c => c.map(Math.sqrt)));
}

// Every repeat may be taken or left out; a repeat is a place where the order jumps back.
export function orders(model) {
  const jumps = []; model.order.forEach((b, i) => { if (i && b <= model.order[i - 1]) jumps.push({ from: model.order.indexOf(b), to: i }); });
  if (!jumps.length) return [model.order];
  const out = [], n = jumps.length <= 4 ? jumps.length : 0;
  for (let mask = 0; mask < (n ? 1 << n : 2); mask++) { const drop = new Set(); jumps.forEach((j, k) => { if (n ? mask >> k & 1 : mask) for (let i = j.from; i < j.to; i++) drop.add(i); }); const o = model.order.filter((_, i) => !drop.has(i)); if (o.length && !out.some(x => x.join() === o.join())) out.push(o); }
  return out;
}

const SLIP = 0.5;    // what it costs to dwell or hurry, so a hard passage can't be squeezed into a moment
const FREE = 0.9;     // what a moment of the recording costs when it is before or after the music
function warp(A, B, strike, step) {   // strike: how much a note starting counts beside a note sounding
    // A score, B audio
  const n = A.length, m = B.length, calm = 8 / step, idle = j => j * FREE + Math.max(0, j - calm) * 1.5, from = new Uint8Array(n * m); let prev = new Float64Array(m), row = new Float64Array(m);
  const cost = (a, b) => { let d = 0, e = 0; for (let i = 0; i < 12; i++) { d += a.c[i] * b.c[i]; const x = a.s[i] - Math.min(1, b.s[i]); e += x * x; } if (a.quiet) d = b.quiet ? 1 : 0.4; return 1 - d + strike * Math.min(1.5, Math.sqrt(e)); };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const c = cost(A[i], B[j]); if (!i) { const lead = idle(j), run = j ? row[j - 1] + c + SLIP : Infinity; row[j] = lead + 2 * c <= run ? lead + 2 * c : run; from[j] = lead + 2 * c <= run ? 0 : 2; continue; }
      let best = prev[j] + c + SLIP, k = 1; if (j) { const d = prev[j - 1] + 2 * c, h = row[j - 1] + c + SLIP; if (d < best) { best = d; k = 3; } if (h < best) { best = h; k = 2; } }
      row[j] = best; from[i * m + j] = k;
    }
    [prev, row] = [row, prev];
  }
  let end = 0, best = Infinity; for (let j = 0; j < m; j++) { const v = prev[j] + idle(m - 1 - j); if (v < best) { best = v; end = j; } }
  const first = new Float64Array(n).fill(-1), last = new Float64Array(n); let i = n - 1, j = end; last[i] = j;
  for (;;) { first[i] = j; if (last[i] === 0 && j) last[i] = Math.max(last[i], j); const k = from[i * m + j]; if (!k) break; if (k !== 2) { i--; } if (k !== 1) j--; if (k !== 2) last[i] = j; }
  return { first, last, cost: best / (n + m) };
}
const thin = (f, k) => { const out = []; for (let t = 0; t < f.length; t += k) { const c = new Float32Array(12), s = new Float32Array(12); for (let u = t; u < Math.min(f.length, t + k); u++) for (let i = 0; i < 12; i++) { c[i] += f[u].c[i]; s[i] = Math.max(s[i], f[u].s[i]); } out.push({ quiet: f.slice(t, t + k).every(v => v.quiet), c: unit(c), s }); } return out; };

// Where the last sound has died away, and where the first begins, so silence isn't counted as music.
function sounding(x) { const w = RATE / 5 | 0, level = []; for (let i = 0; i + w <= x.length; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += x[j] * x[j]; level.push(Math.sqrt(e / w)); } const loud = [...level].sort((a, b) => a - b)[Math.floor(level.length * 0.9)] || 0; let end = level.length; while (end > 1 && level[end - 1] < loud * 0.04) end--; let start = 0; while (start < end - 1 && level[start] < loud * 0.12) start++; return [Math.max(0, start - 1) * w, Math.min(x.length, end * w)]; }

// → { order, bars: [second each performed bar starts, …, the end], cost, other, turn, trust: [0–1 per bar] }
export function align(model, samples, options = {}) {
  const unsure = r => r.trust.filter(t => t < 1).length / r.trust.length, whole = match(model, samples, orders(model), options);
  if (unsure(whole) <= 0.18 || !model.score.sections?.length) return whole;
  // Early recordings had to fit one side of a disc or one roll, so some stop where a section ends. Only tried when the whole piece doesn't fit.
  const starts = new Set(model.score.sections.map(s => barIndexOf(model, s.bar))), cuts = new Map();
  for (const order of orders(model)) order.forEach((b, i) => { if (i > order.length / 3 && starts.has(b)) cuts.set(order.slice(0, i).join(), order.slice(0, i)); });
  if (!cuts.size) return whole; const part = match(model, samples, [...cuts.values()], options);
  return unsure(part) < unsure(whole) / 2 ? part : whole;
}
function match(model, samples, orders, { hop = 512, size = 4096 } = {}) {
  const [skip, stop] = sounding(samples), lead = skip / RATE; samples = samples.subarray(skip, stop);
  const rows = spectrum(samples, size, hop), tune = tuning(rows), step = hop / RATE, plain = audioFeatures(rows, tune), tries = [];
  const coarse = Math.max(4, Math.ceil(plain.length / 1200));
  // Which repeats were played, and at what pitch, is settled on a coarse pass. A wrong answer has to squeeze or stretch whole
  // sections, so uneven bar lengths count against it.
  const judge = (order, turn, k) => {
    const line = timeline(model, order), b = thin(turn ? audioFeatures(rows, tune, turn) : plain, k), count = Math.round(b.length * 0.97), scale = line.length / count, path = warp(scoreFeatures(line, scale, count), b, 0.2, step * k);
    const at = line.bars.map(t => path.first[Math.min(count - 1, Math.round(t / scale))]), pace = []; for (let i = 0; i + 2 < at.length; i += 2) pace.push(Math.log(Math.max(0.5, at[i + 2] - at[i]) / (line.bars[i + 2] - line.bars[i])));
    const mid = [...pace].sort((x, y) => x - y)[pace.length >> 1] || 0, uneven = pace.reduce((n, v) => n + Math.min(1, Math.abs(v - mid)), 0) / Math.max(1, pace.length);
    return { order, turn, cost: path.cost + uneven * 0.3 + (turn ? 0.01 : 0) };
  };
  for (const order of orders) for (const turn of [0, -1, 1]) tries.push(judge(order, turn, coarse));
  tries.sort((x, y) => x.cost - y.cost);
  const close = tries.filter((t, i) => i < 5 && t.cost < tries[0].cost + 0.05).map(t => coarse > 4 ? judge(t.order, t.turn, Math.ceil(coarse / 2)) : t).sort((x, y) => x.cost - y.cost);
  const pick = close[0], other = close.find(t => t.order.join() !== pick.order.join()) || tries.find(t => t.order.join() !== pick.order.join());
  const line = timeline(model, pick.order), B = pick.turn ? audioFeatures(rows, tune, pick.turn) : plain, k = Math.max(1, Math.ceil(B.length / 7000)), b = k > 1 ? thin(B, k) : B, count = Math.round(b.length * 0.97), scale = line.length / count;
  const A = scoreFeatures(line, scale, count), paths = [0.35, 0.7, 1].map(w => warp(A, b, w, step * k)), path = paths[1];
  // Three weightings, and the middle answer: where they disagree the bar isn't trusted.
  const place = (p, sec) => { const n = Math.min(count - 1, Math.round(sec / scale)); return (n + 1 < count ? p.first[n] : p.last[n]) * step * k; }, answers = line.bars.map(t => paths.map(p => place(p, t)).sort((x, y) => x - y)), at = sec => place(path, sec);
  // Bar lines, each pulled to where its own first notes are struck.
  const fineHop = 110, fine = spectrum(samples, 1024, fineHop), fs = fineHop / RATE, pc = b => ((Math.round((b - tune) / 3) + 9 - pick.turn) % 12 + 12) % 12;
  const strike = (t, names) => { if (t < 2 || t >= fine.length - 1) return 0; let s = 0; for (let q = 36; q < fine[t].length; q++) if (names.has(pc(q)) || names.has(pc(q - 1)) || names.has(pc(q + 1))) s += Math.max(0, fine[t + 1][q] - fine[t - 2][q]); return s; };
  const guess = answers.map(v => v[1]), trust = [];
  // Each bar line may move to a nearby place where its own first notes are struck. They are chosen together: a strong start, close
  // to the match, and a bar about as long as the one before.
  const usual = guess.slice(1).map((g, i) => (g - guess[i]) / (line.bars[i + 1] - line.bars[i])).sort((x, y) => x - y)[(guess.length - 1) >> 1];
  const options = guess.map((g, i) => {
    trust.push(1); const own = [{ t: g, v: 0 }], names = new Set(line.notes.filter(n => Math.abs(n.at - line.bars[i]) < 0.02 && !n.grace).map(n => n.midi % 12)); if (i === guess.length - 1 || !names.size) return own;
    const c = Math.round(g / fs), w = Math.round(Math.min(0.45, Math.max(0.2, 0.25 * usual * (line.bars[i + 1] - line.bars[i]))) / fs), vals = []; for (let t = c - w; t <= c + w; t++) vals.push(strike(t, names));
    const typical = [...vals].sort((x, y) => x - y)[vals.length >> 1], top = Math.max(...vals), peaks = [];
    vals.forEach((v, q) => { if (v > typical * 1.8 && v > 1 && v >= top * 0.3 && v === Math.max(...vals.slice(Math.max(0, q - 4), q + 5))) peaks.push({ t: (c - w + q) * fs, v: v / top - 0.5 * (Math.abs(q - w) * fs / 0.2) ** 2 * 0.5 }); });
    // Soft, legato entries have no clear start to move to, so the matched time stands.
    return peaks.sort((x, y) => y.v - x.v).slice(0, 6).concat(own);
  });
  let states = options[0].map(o => [{ v: o.v, path: [o.t] }]);   // states[k][h]: the best way to option k from option h of the bar before
  for (let i = 1; i < options.length; i++) states = options[i].map(o => states.map(from => {
    let best = null; for (const st of from) { const prev = st.path.t ?? st.path[0], len = o.t - prev, printed = line.bars[i] - line.bars[i - 1], pace = Math.max(0.02, len) / printed, change = st.pace ? Math.min(1, Math.abs(Math.log(pace / st.pace))) : 0, v = st.v + o.v - 4 * change - (len < 0.05 ? 5 : 0); if (!best || v > best.v) best = { v, pace, path: { t: o.t, back: st.path } }; }
    return best;
  }));
  let end = states.flat().reduce((x, y) => y.v > x.v ? y : x).path; const bars = []; while (end.back) { bars.unshift(end.t); end = end.back; } bars.unshift(end[0]);
  const lastEnd = Math.min(at(line.length), samples.length / RATE); bars[bars.length - 1] = Math.max(lastEnd, bars.at(-2) + 0.2);
  answers.forEach((v, i) => { const off = Math.min(v[1] - v[0], v[2] - v[1]); if (off > 0.4) trust[i] = 0; else if (v[2] - v[0] > 0.4) trust[i] = Math.min(trust[i], 0.5); });
  for (let i = 1; i < bars.length; i++) if (bars[i] <= bars[i - 1] + 0.05) { bars[i] = Math.max(guess[i], bars[i - 1] + 0.05); trust[i] = 0; }
  return { order: pick.order, turn: pick.turn, tune, cost: path.cost, other: other ? other.cost - pick.cost : null, bars: bars.map(t => +(t + lead).toFixed(2)), trust };
}

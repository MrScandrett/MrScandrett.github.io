/* koto.mjs: the instrument, the tune and the player's musical choices (pure).
 *
 * Tuning: hira-jōshi with string 1 on E. Strings are numbered from the far side of the player: 一 to 十, then 斗 為 巾.
 * "Sakura Sakura" is a traditional Edo-period melody with no known composer. Written in string numbers it is the piece many beginners learn first. */
export const STRINGS = [
  ['一', 'ichi', 64], ['二', 'ni', 57], ['三', 'san', 59], ['四', 'shi', 60], ['五', 'go', 64], ['六', 'roku', 65], ['七', 'shichi', 69], ['八', 'hachi', 71], ['九', 'kyū', 72], ['十', 'jū', 76], ['斗', 'to', 77], ['為', 'i', 81], ['巾', 'kin', 83],
].map(([kanji, romaji, midi], i) => ({ n: i + 1, kanji, romaji, midi }));
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteName = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);

/* [string, beats]. Two-bar phrases, with the words sung over them. */
export const SAKURA = [
  { words: 'Sakura, sakura', means: 'Cherry blossoms, cherry blossoms', notes: [[7, 1], [7, 1], [8, 2], [7, 1], [7, 1], [8, 2]] },
  { words: 'yayoi no sora wa', means: 'across the spring sky', notes: [[7, 1], [8, 1], [9, 1], [8, 1], [7, 1], [8, 0.5], [7, 0.5], [6, 2]] },
  { words: 'miwatasu kagiri', means: 'as far as you can see', notes: [[5, 1], [4, 1], [5, 1], [6, 1], [5, 1], [5, 0.5], [4, 0.5], [3, 2]] },
  { words: 'kasumi ka kumo ka', means: 'is it mist, or clouds?', notes: [[7, 1], [8, 1], [9, 1], [8, 1], [7, 1], [8, 0.5], [7, 0.5], [6, 2]] },
  { words: 'nioi zo izuru', means: 'the scent is in the air', notes: [[5, 1], [4, 1], [5, 1], [6, 1], [5, 1], [5, 0.5], [4, 0.5], [3, 2]] },
  { words: 'izaya, izaya', means: 'Come now, come now', notes: [[7, 1], [7, 1], [8, 2], [7, 1], [7, 1], [8, 2]] },
  { words: 'mini yukan', means: 'let us go and see them', notes: [[5, 1], [6, 1], [8, 0.5], [7, 0.5], [6, 1], [5, 4]] },
];
export const melody = (score = SAKURA) => score.flatMap((p, phrase) => p.notes.map(([string, beats]) => ({ string, beats, phrase })));

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ── The performer ──────────────────────────────────────────────────
 * Turns a score into touches: when, which string, how hard, how far the left hand bends it. The choices are ones a listener can
 * check by ear: each phrase opens out slowly, moves on, then settles (jo-ha-kyū); long notes get a breath after them (ma); the
 * last phrase slows; low strings answer phrase endings. A seed makes each performance a little different.
 * Event: { t, string, vel, bend (semitones), rise (s before the bend), long, phrase, main } */
export function perform(score = SAKURA, { tempo = 66, seed = 1, intro = true, ornament = 1 } = {}) {
  const r = rng(seed), beat = 60 / tempo, out = []; let t = 0;
  const add = (e) => out.push({ vel: 0.6, bend: 0, rise: 0, long: false, main: false, phrase: -1, ...e });
  if (intro) {   // sararin: a slow sweep down the strings, then a silence
    for (let k = 0, at = 0; k < 13; k++) { add({ t: at, string: 13 - k, vel: 0.28 + 0.02 * k }); at += 0.19 - 0.1 * Math.sin(k / 12 * Math.PI) + r() * 0.01; t = at; }
    t += beat * 2.2;
  }
  score.forEach((p, phrase) => {
    const total = p.notes.reduce((n, [, b]) => n + b, 0), last = phrase === score.length - 1; let done = 0;
    p.notes.forEach(([string, beats], i) => {
      const x = done / total, pace = 1.1 - 0.2 * Math.sin(Math.min(1, x * 1.15) * Math.PI) + (last ? 0.45 * x * x : 0), ends = i === p.notes.length - 1, long = beats >= 2;
      const vel = Math.min(1, Math.max(0.3, 0.56 + 0.2 * Math.sin(x * Math.PI) + (done % 4 === 0 ? 0.08 : 0) + (r() - 0.5) * 0.1 - (last ? 0.12 * x : 0)));
      // Oshi: on some long notes the left hand presses after the pluck, so the note swells upward and returns.
      // Only the treble bridges have a reachable pressing side from this seat.
      const press = long && !last && r() < 0.5 * ornament && string >= 7;
      add({ t: t + (r() - 0.5) * 0.018, string, vel, long, phrase, main: true, bend: press ? 0.9 : 0, rise: press ? beat * 0.55 : 0 });
      if (ends && ornament) { const low = { 3: 3, 4: 2, 5: 5, 6: 2, 7: 2, 8: 3 }[string] || 2; add({ t: t + beat * (long ? 1 : 0.5), string: low === string ? 1 : low, vel: 0.34, phrase }); }
      t += beats * beat * pace; done += beats;
      if (ends) t += beat * (0.28 + 0.25 * r()) * (phrase % 2 ? 1.5 : 1);
    });
  });
  if (ornament) { add({ t: t + 0.2, string: 5, vel: 0.3, phrase: score.length - 1 }); add({ t: t + 0.9, string: 1, vel: 0.26, phrase: score.length - 1 }); add({ t: t + 1.0, string: 2, vel: 0.22, phrase: score.length - 1 }); t += 1; }
  out.sort((a, b) => a.t - b.t);
  const first = out[0].t; for (const e of out) e.t -= first;
  return { events: out, seconds: t - first + 4, tempo };
}

/* ── Inventing ──────────────────────────────────────────────────────
 * A small language model of one song. It counts which note followed each pair of notes in Sakura, then writes new phrases by
 * drawing from those counts. Same idea as the large models that write text, with 50 notes to learn from instead of a library. */
export function learn(score = SAKURA) {
  const table = new Map(), starts = score.map((p) => p.notes.slice(0, 2));
  const put = (key, next) => { if (!table.has(key)) table.set(key, []); table.get(key).push(next); };
  for (const p of score) for (let i = 0; i < p.notes.length - 1; i++) { put(`${p.notes[i][0]}`, p.notes[i + 1]); if (i) put(`${p.notes[i - 1][0]},${p.notes[i][0]}`, p.notes[i + 1]); }
  return { table, starts };
}
export function invent(model = learn(), { seed = 1, phrases = 4 } = {}) {
  const r = rng(seed), pick = (list) => list[Math.floor(r() * list.length)], out = [];
  for (let n = 0; n < phrases; n++) {
    const end = n === phrases - 1, notes = pick(model.starts).map((v) => [...v]); let sum = notes[0][1] + notes[1][1];
    while (sum < 6 && notes.length < 14) {
      const a = notes.at(-2)[0], b = notes.at(-1)[0], options = model.table.get(`${a},${b}`) || model.table.get(`${b}`) || [[5, 1]], next = [...pick(options)];
      next[1] = Math.min(next[1], 6 - sum); notes.push(next); sum += next[1];
    }
    notes.push([end ? 5 : pick([6, 3, 8, 5]), end ? 4 : 2]);
    out.push({ words: '', means: '', notes });
  }
  return out;
}
/* The pace someone really played at, in beats a minute, from { time, beats } taps. The middle value ignores stumbles. */
export function tempoOf(taps) {
  const each = []; for (let i = 1; i < taps.length; i++) { const s = (taps[i].time - taps[i - 1].time) / taps[i - 1].beats; if (s > 0.2 && s < 3) each.push(s); }
  if (each.length < 6) return null;
  each.sort((a, b) => a - b); return Math.round(Math.min(112, Math.max(40, 60 / each[each.length >> 1])));
}

/* ── The sound ──────────────────────────────────────────────────────
 * Karplus–Strong: a burst of noise goes round a loop as long as one wave and loses its high notes on every lap, as a string does.
 * The pick plays near the bridge, which cancels some overtones (the comb), and the paulownia body rings at a few low pitches. */
export function pluck(frequency, { rate = 44100, seconds = 3.2, vel = 0.7, seed = 7 } = {}) {
  const n = Math.round(rate * seconds), out = new Float32Array(n), r = rng(seed + Math.round(frequency * 10));
  const bright = 0.35 + 0.45 * vel, damp = 0.5, loop = rate / frequency - damp, size = Math.floor(loop - 0.2), frac = loop - size, all = (1 - frac) / (1 + frac);
  const line = new Float32Array(size), pickAt = Math.max(1, Math.round(size * 0.11));
  let soft = 0; for (let i = 0; i < size; i++) { soft += (r() * 2 - 1 - soft) * bright; line[i] = soft; }
  const raw = line.slice(); for (let i = 0; i < size; i++) line[i] = raw[i] - 0.9 * raw[(i - pickAt + size) % size];
  const mean = line.reduce((a, b) => a + b, 0) / size; for (let i = 0; i < size; i++) line[i] -= mean;
  const ring = Math.exp(-6.9 / (frequency * (2.1 + 260 / frequency * 1.1)));   // 60 dB down after about 2 to 4 seconds
  let at = 0, last = 0, ax = 0, ay = 0;
  const body = [[190, 0.012, 0.5], [330, 0.01, 0.3], [620, 0.008, 0.18]].map(([f, w, g]) => { const k = Math.exp(-Math.PI * f * w * 14 / rate); return { a: 2 * k * Math.cos(2 * Math.PI * f / rate), b: -k * k, g: g * (1 - k), y1: 0, y2: 0 }; });
  for (let i = 0; i < n; i++) {
    const x = line[at], low = ring * ((1 - damp) * x + damp * last); last = x;
    const y = all * (low - ay) + ax; ax = low; ay = y; line[at] = y; at = (at + 1) % size;
    let s = x; for (const b of body) { const v = b.a * b.y1 + b.b * b.y2 + x; b.y2 = b.y1; b.y1 = v; s += v * b.g; }
    out[i] = s;
  }
  let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(out[i]));
  const fade = Math.min(n, Math.round(rate * 0.25)), gain = 0.85 / (top || 1); for (let i = 0; i < n; i++) out[i] *= gain * (i < 24 ? i / 24 : 1) * (i > n - fade ? (n - i) / fade : 1);
  return out;
}

// Opening motifs only. Rhythm, responses and variations are Niwa arrangements.
// F. T. Piggott, The Music and Musical Instruments of Japan (1909), p. 69,
// Hitotsu-toya string numbers. R. Taki, Chūgaku Shōka (1901), Kōjō no Tsuki,
// first seven syllables transposed for our tuning.
const line = (words, means, strings, durations) => ({
  words, means, notes: strings.map((n,i) => [n, durations[i]]),
});
export const RECITAL = [
  { title: 'Sakura', tempo: 66, description: 'Cherry blossoms · Traditional melody', score: SAKURA },
  { title: 'Hitotsu-toya', tempo: 86, description: 'New Year counting song · Six opening notes from Piggott (1909), then Niwa variations', score: [
    line('Counting song', 'Listen for the two repeated pairs', [9,9,10,9,10,10], [1,1,1,1,2,2]),
    line('Lower echo', 'The same strings an octave lower in pitch', [4,4,5,4,5,5], [1,1,1,1,2,2]),
    line('Little steps', 'Two quick notes lead back up', [9,9,10,11,10,9,8,9,10], [1,1,.5,.5,1,.5,.5,1,2]),
    line('Answer', 'The high and low strings trade places', [9,9,10,4,5,9,10], [1,1,1,.5,.5,1,3]),
  ] },
  { title: 'Kōjō no Tsuki', tempo: 56, description: 'Moon over the ruined castle · Opening of Taki’s 1901 song, then Niwa variations', score: [
    line('Moonrise', 'Hear the leap after the repeated note', [5,5,7,8,9,8,7], [1,1,1,1,1,1,2]),
    line('Reflection', 'The answer descends into the low strings', [7,6,5,4,3,4,2], [1,.5,.5,1,1,1,3]),
    line('High echo', 'The opening returns with a turn', [5,5,7,8,9,10,9,8,7], [1,1,1,1,.5,.5,.5,.5,2]),
    line('Still water', 'Let the last note ring', [9,8,7,5,6,5,2], [1,1,2,1,.5,.5,4]),
  ] },
];

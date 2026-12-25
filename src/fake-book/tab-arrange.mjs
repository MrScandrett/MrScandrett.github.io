/* Arranges a melody and a bass line for one guitar (or two), section by section.
   Pure: no DOM. Guitar pitches are written pitch, an octave above what sounds, so a score note
   at MIDI n is "at pitch" on guitar as n + 12, and n + 0 sounds an octave lower.

   A plan is a list of sections in bar order:
     { from, to, name, style, mel, bass, pos, status, note }
   style: '' follows the main Style menu, 'lower' is the bass line alone (a second guitar),
   mel / bass: 'auto' | 'pitch' | 'low', pos: 'auto' | fret, status: '' | 'learning' | 'ready'.
   Sections with the same name are the same music, so they share every setting. */
import { arrangeTab, styleTips } from './tab-styles.mjs';
import { arrangeSolo, soloShift } from './guitar-solo.mjs';
import { GREATS, arcOf, arrangeEvans, arrangeWes, greatShift } from './guitar-greats.mjs';

export const LOW = 52, HIGH = 88;               // open low E, and the 12th fret of the high e
export const PLAN_STYLES = ['', 'melody', 'bass', 'lower', 'chord', ...Object.keys(styleTips)];
export const SHARED = ['style', 'mel', 'bass', 'pos', 'status', 'note'];
const EPS = 1e-6;
const pc = n => ((n % 12) + 12) % 12;
const usesBass = style => style === 'bass' || style === 'chord' || style === 'lower';

/* ---- Plans ---- */
const blank = () => ({ style: '', mel: 'auto', bass: 'auto', pos: 'auto', status: '', note: '' });

// Saved plans come from storage: rebuild them field by field, covering every bar exactly once.
export function cleanPlan(raw, bars) {
  if (!Array.isArray(raw) || !(bars > 0)) return [];
  const list = raw.filter(s => s && Number.isInteger(s.from) && s.from >= 1 && s.from <= bars).sort((a, b) => a.from - b.from)
    .filter((s, i, all) => !i || s.from !== all[i - 1].from);
  if (!list.length) return [];
  const shared = new Map();
  return list.map((s, i) => {
    const name = String(s.name || '').trim().slice(0, 12) || letter(i);
    if (!shared.has(name)) {
      const pos = Number(s.pos);
      shared.set(name, {
        style: PLAN_STYLES.includes(s.style) ? s.style : '',
        mel: ['pitch', 'low'].includes(s.mel) ? s.mel : 'auto',
        bass: ['pitch', 'low'].includes(s.bass) ? s.bass : 'auto',
        pos: s.pos !== 'auto' && s.pos !== null && s.pos !== '' && Number.isInteger(pos) && pos >= 0 && pos <= 12 ? pos : 'auto',
        status: ['learning', 'ready'].includes(s.status) ? s.status : '',
        note: String(s.note || '').slice(0, 200)
      });
    }
    return { from: i ? s.from : 1, to: i + 1 < list.length ? list[i + 1].from - 1 : bars, name, ...shared.get(name) };
  });
}
const letter = i => (i < 26 ? '' : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + i % 26);

/* Cuts a tune into phrases of `size` bars. A phrase that matches an earlier one (three notes in four, at
   the same beats) gets its letter, so a returning tune is planned once. A short last phrase only matches
   one of the same length. notes: [{ bar, at (beat in the bar), midi }] from every line of the score. */
export function suggestPlan(notes, bars, size = 4) {
  const seen = [], out = [];
  for (let from = 1; from <= bars; from += size) {
    const to = Math.min(bars, from + size - 1);
    const print = new Set(notes.filter(n => n.bar >= from && n.bar <= to).map(n => (n.bar - from) + ':' + n.at.toFixed(2) + ':' + n.midi));
    let best = -1, high = 0.6;                    // shared / all, so 3 notes in 4 the same on both sides
    seen.forEach((s, i) => {
      if (s.length !== to - from) return;
      const both = [...print].filter(k => s.print.has(k)).length, all = print.size + s.print.size - both;
      const like = all ? both / all : 1;
      if (like >= high) { high = like; best = i; }
    });
    if (best < 0) best = seen.push({ print, length: to - from }) - 1;
    out.push({ from, to, name: letter(best), ...blank() });
  }
  return out;
}
const nextName = plan => { for (let i = 0; ; i++) if (!plan.some(s => s.name === letter(i))) return letter(i); };

export function editSection(plan, index, patch) {
  const name = plan[index].name;
  return plan.map(s => s.name === name ? { ...s, ...patch } : s);
}
// A new name makes the section its own; an existing one joins that group and takes its settings.
export function renameSection(plan, index, name) {
  name = String(name).trim().slice(0, 12);
  if (!name || name === plan[index].name) return plan;
  const twin = plan.find((s, i) => i !== index && s.name === name);
  return plan.map((s, i) => i !== index ? s : { ...s, ...(twin ? Object.fromEntries(SHARED.map(k => [k, twin[k]])) : {}), name });
}
// Splitting gives both halves new letters only where they'd otherwise claim to be the same music.
export function splitSection(plan, index, at) {
  const s = plan[index];
  if (!(at > s.from && at <= s.to)) return plan;
  const first = { ...s, to: at - 1 };
  if (plan.some((x, i) => i !== index && x.name === s.name)) first.name = nextName(plan);
  const second = { ...s, from: at, name: nextName([...plan, first]) };
  return [...plan.slice(0, index), first, second, ...plan.slice(index + 1)];
}
export function joinSection(plan, index) {
  if (index + 1 >= plan.length) return plan;
  const s = { ...plan[index], to: plan[index + 1].to };
  if (plan.some((x, i) => i !== index && x.name === s.name)) s.name = nextName(plan);
  return [...plan.slice(0, index), s, ...plan.slice(index + 2)];
}

/* ---- Arranging ---- */
const SHIFTS = { pitch: [12], low: [0], auto: [12, 0, 24] };
/* The bass, moved by octaves to sit under the melody. Octaves are chosen a bar at a time, so a line keeps
   its shape; a single note moves on its own only when its bar's octave can't hold it.
   bass: [{ start, midi, bar }], leadAt(start) → the melody's guitar pitch there, or null.
   fits(lead, note) → can one hand play both. want: 'auto' | 'pitch' | 'low'.
   low, shifts: another instrument's lowest note and octaves to try (the violin's are in violin-condense.mjs).
   Returns [{ start, m }] with m = null for a note no octave can hold. */
export function placeBass(bass, leadAt, fits, want = 'auto', { low = LOW, shifts = SHIFTS[want] } = {}) {
  const place = (note, shift) => {
    const lead = leadAt(note.start), home = note.midi + shift;
    const ok = m => m >= low && (lead === null || m === lead || (m < lead && fits(lead, m)));
    if (ok(home)) return { m: home, cost: 0 };
    const near = [-12, 12, -24, 24, 36].map(d => home + d).find(ok);
    return near === undefined ? { m: null, cost: 10 } : { m: near, cost: 3 };
  };
  const bars = [];
  bass.forEach(n => {
    const last = bars[bars.length - 1];
    if (last && last.bar === n.bar) last.notes.push(n); else bars.push({ bar: n.bar, notes: [n] });
  });
  let prev = null;
  const rows = bars.map(b => {
    const row = shifts.map((shift, s) => {
      const placed = b.notes.map(n => place(n, shift));
      let cost = placed.reduce((sum, p) => sum + p.cost, 0) + s * 0.4, from = 0;
      if (prev) {
        const steps = prev.map((p, i) => p.cost + (i === s ? 0 : 1));
        from = steps.indexOf(Math.min(...steps));
        cost += steps[from];
      }
      return { placed, cost, from };
    });
    return prev = row;
  });
  const out = [];
  let s = prev ? prev.map(r => r.cost).indexOf(Math.min(...prev.map(r => r.cost))) : 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    out[i] = bars[i].notes.map((n, j) => ({ start: n.start, m: rows[i][s].placed[j].m }));
    s = rows[i][s].from;
  }
  return out.flat();
}

/* melody: [{ start, midi, bar }], bass: the same (the score's bass line, or chord roots),
   chords: [{ start, dur, rootPC, bassPC, type, jazz }] (`jazz` from jazzChords(), for the styles named after players), sections: cleanPlan() output or one whole-tune section,
   barStart(bar) → beat, fits(a, b) → playable together.
   Returns onsets for FakeBookTab.plan(), each tagged with its section's style and position. */
export function arrangeOnsets({ melody, bass, chords, sections, style, position, meter, barStart, fits }) {
  const sectionOf = bar => sections.find(s => bar <= s.to) || sections[sections.length - 1];
  const memo = new Map();
  const canPlay = (a, b) => {
    const k = a + ':' + b;
    if (!memo.has(k)) memo.set(k, fits(a, b));
    return memo.get(k);
  };
  const leads = k => new Map(melody.map(n => [n.start.toFixed(3), n.midi + k]));
  const layBass = (list, map, want) => placeBass(list, start => map.get(start.toFixed(3)) ?? null, canPlay, want);
  // One octave for the whole melody: on the neck, room for the bass beneath, near the middle of the fretboard.
  const withBass = usesBass(style) || sections.some(s => usesBass(s.style));
  let auto = 0, best = Infinity;
  for (let k = -36; melody.length && k <= 36; k += 12) {
    const out = melody.filter(n => n.midi + k < LOW || n.midi + k > HIGH).length;
    const lost = withBass && !out ? layBass(bass, leads(k), 'auto').filter(b => b.m === null).length : 0;
    const mean = melody.reduce((sum, n) => sum + n.midi + k, 0) / melody.length;
    const score = out * 10 + lost * 5 + Math.abs(mean - 69) * 0.1;
    if (score < best) { best = score; auto = k; }
  }
  const all = [], tuneShift = soloShift(melody), upShift = greatShift(melody), [top, unit] = meter, M = top * 4 / unit;
  const pulse = unit === 8 && top % 3 === 0 && top >= 6 ? 1.5 : M >= 4 ? M / 2 : 1;            // the next strong beat after a chord
  sections.forEach((s, i) => {
    const kind = s.style || style, pos = s.pos === 'auto' ? position : s.pos;
    const inside = n => sectionOf(n.bar) === s;
    const shift = s.mel === 'pitch' ? 12 : s.mel === 'low' ? 0 : kind === 'solo' ? tuneShift : GREATS.includes(kind) ? upShift : auto;
    const lead = kind === 'lower' ? [] : melody.filter(inside).map(n => ({ start: n.start, dur: n.dur, mel: n.midi + shift }));
    const from = i ? barStart(s.from) : -Infinity, to = i + 1 < sections.length ? barStart(s.to + 1) : Infinity;
    const local = chords.filter(c => c.start < to - EPS && c.start + c.dur > from + EPS).map(c => {
      const start = Math.max(c.start, from);
      return { ...c, start, dur: Math.min(c.start + c.dur, to) - start };
    });
    let onsets;
    if (kind === 'solo' || kind === 'evans') {
      const bars = [];
      for (let b = s.from; b <= s.to; b++) bars.push(barStart(b));
      onsets = (kind === 'solo' ? arrangeSolo : arrangeEvans)({ melody: lead, chords: local, bars, position: pos, pulse });
    } else if (GREATS.includes(kind)) {
      const arc = arcOf(s.from, s.to), starts = [];
      for (let b = s.from + 1; b <= s.to; b++) starts.push(barStart(b));
      const stage = kind === 'wes' ? () => 'chords' : kind === 'wesOctaves' ? () => 'octaves' : t => arc(s.from + starts.filter(b => b <= t + EPS).length);
      onsets = arrangeWes({ melody: lead, chords: local, beat: pulse === 1.5 ? 1.5 : 1, position: pos, stage });
    } else if (Object.hasOwn(styleTips, kind)) onsets = arrangeTab(kind, lead, local, pos, meter);
    else {
      const at = new Map();
      const slot = start => {
        const k = start.toFixed(3);
        if (!at.has(k)) at.set(k, { start, mel: null, ms: [] });
        return at.get(k);
      };
      lead.forEach(n => { const o = slot(n.start); o.mel = n.mel; o.ms = [n.mel]; });
      if (usesBass(kind)) {
        const map = new Map(lead.map(n => [n.start.toFixed(3), n.mel]));
        layBass(bass.filter(inside), map, s.bass).forEach(b => {
          if (b.m === null) return;
          const o = slot(b.start);
          if (!o.ms.includes(b.m)) o.ms.push(b.m);
        });
      }
      if (kind === 'chord') local.forEach(c => { const o = at.get(c.start.toFixed(3)); if (o) fillChord(o, c); });
      onsets = [...at.values()].filter(o => o.ms.length);
      onsets.forEach(o => { if (o.mel === null) o.free = true; });
    }
    onsets.forEach(o => all.push({ ...o, arranged: true, style: kind, ...(s.pos === 'auto' ? {} : { near: s.pos }) }));
  });
  return all.sort((a, b) => a.start - b.start);
}

// Chord melody: the third and seventh (or fifth) tucked under the melody where the chord changes.
// They're optional: the planner leaves them out when the hand can't reach them.
function fillChord(o, c) {
  const under = o.mel === null ? o.ms : o.ms.slice(1), low = under.length ? Math.max(...under) : 0;
  const tones = [[4, 3, 5, 2], [10, 11, 9, 7]].map(list => list.find(iv => c.type.intervals.includes(iv)))
    .filter(iv => iv !== undefined).map(iv => pc(c.rootPC + iv));
  o.harmony = tones;
  o.extra = tones.map(t => {
    if (o.mel === null) { const up = low + 1 + pc(t - low - 1); return up - low < 3 ? up + 12 : up; }
    return o.mel - 1 - pc(o.mel - 1 - t);
  }).filter(m => m > low + 2 && m >= LOW);
}

/* ---- Checking ---- */
/* Reads the finished tab back and looks for every score note that its section promises to play.
   Works from frets, not from what the arranger meant to do, so a note lost anywhere shows up.
   Octaves are free (that is what arranging does); the melody must be the top note, and a bass
   note the melody already doubles counts as played.
   Returns [{ from, to, name, style, total, played, missing: [{ bar, start, midi, voice }] }]. */
export function checkTab({ melody, bass, tab, tuning, sections, style }) {
  const sounding = new Map((tab || []).map(e => [e.start.toFixed(3), e.f.map(([s, f]) => tuning[s - 1] + f)]));
  const heard = n => {
    const notes = sounding.get(n.start.toFixed(3)) || [];
    return n.voice === 'melody' ? notes.length > 0 && pc(Math.max(...notes)) === pc(n.midi) : notes.some(m => pc(m) === pc(n.midi));
  };
  return sections.map((s, i) => {
    const kind = s.style || style, first = i ? s.from : -Infinity;
    const want = [...(kind === 'lower' ? [] : melody.map(n => ({ ...n, voice: 'melody' }))),
      ...(usesBass(kind) ? bass.map(n => ({ ...n, voice: 'bass' })) : [])].filter(n => n.bar >= first && n.bar <= s.to);
    const missing = want.filter(n => !heard(n))
      .map(({ bar, start, midi, voice }) => ({ bar, start, midi, voice })).sort((a, b) => a.start - b.start);
    return { from: s.from, to: s.to, name: s.name, style: kind, total: want.length, played: want.length - missing.length, missing };
  });
}

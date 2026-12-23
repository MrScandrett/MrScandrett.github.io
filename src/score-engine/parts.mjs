// Listening by part: which notes are the tune, the bass and the accompaniment, and which staves and voices make up a section.
// Pure; needs an analysed model. A part is a yes/no answer for every note, so it can be heard alone, brought forward or left out.
import { voiceLines } from './listening.mjs';

const NEAR = 0.02;
const SECTIONS = ['Soloists', 'Voices', 'Woodwinds', 'Brass', 'Percussion', 'Keyboard', 'Strings', 'Plucked strings', 'Other'];
// The section a staff sits in. Its label decides first: a choir's basses play through a bassoon sound, but they are singers.
export function sectionOf(staff, score = {}) {
  const label = staff.label || '', sound = staff.instrument || score.instrument || 'piano';
  if (/\bsolo|concertino|obbligato|principal/i.test(label)) return 'Soloists';
  if (/bassoon/i.test(label)) return 'Woodwinds';
  if (/\b(soprano|alto|tenor|baritone|choir|voice|vocal)|^bass( I+)?$/i.test(label)) return 'Voices';
  if (/hand\b|manual|pedal|harpsichord|organ (right|left)|piano|accordion/i.test(label)) return 'Keyboard';
  if (/recorder|flute|oboe|clarinet|sax|piccolo\b(?!.*violin)/i.test(label) && !/violin/i.test(label)) return 'Woodwinds';
  if (/horn|trumpet|trombone|tuba/i.test(label)) return 'Brass';
  if (/timpani|drum|percussion|xylophone/i.test(label)) return 'Percussion';
  if (/viol|cello|bass|strings|continuo/i.test(label) && !/piano|organ|pluck/.test(sound)) return 'Strings';
  if (/guitar|harp|lute/i.test(label) || sound === 'pluck' || sound === 'harp') return 'Plucked strings';
  if (/piano|organ|harpsichord/i.test(sound)) return 'Keyboard';
  if (/flute|oboe|clarinet|bassoon|sax/.test(sound)) return 'Woodwinds';
  if (/horn|trumpet/.test(sound)) return 'Brass';
  if (/viol|cello|bass|strings/.test(sound)) return 'Strings';
  return 'Other';
}

// ── Tune, bass, accompaniment ─────────────────────────────────────────────
// One entry per printed event: its pitches from low to high. Hidden copies are left out.
function attacks(model) {
  const out = [];
  model.staves.forEach((st, si) => st.bars.forEach((bar, bi) => bar.events.forEach(ev => {
    if (ev.kind !== 'note' || !ev.pitches || !ev.pitches.length) return;
    const midis = ev.pitches.map(p => p.midi + (st.sounding || 0)).sort((a, b) => a - b);
    out.push({ ev, staff: si, voice: ev.voice, bar: bi, t: ev.abs, end: ev.abs + ev.dur, low: midis[0], high: midis[midis.length - 1], many: midis.length > 1 });
  })));
  return out.sort((a, b) => a.t - b.t || b.high - a.high);
}
// Attacks nothing higher (or lower) is sounding over. A staff or voice that is only outermost now and then, when the real line rests, is dropped.
function outer(list, side) {
  const found = new Set(), better = side === 'high' ? (a, b) => a.high >= b.high : (a, b) => a.low <= b.low; let held = [];
  list.slice().sort((a, b) => a.t - b.t || (side === 'high' ? b.high - a.high : a.low - b.low)).forEach(n => {
    held = held.filter(h => h.end > n.t + NEAR);
    if (!held.some(h => h !== n && better(h, n) && !(h.high === n.high && h.low === n.low && h.t === n.t))) found.add(n);
    held.push(n);
  });
  const of = n => n.staff + ':' + n.voice, all = {}, mine = {};
  list.forEach(n => { all[of(n)] = (all[of(n)] || 0) + 1; }); found.forEach(n => { mine[of(n)] = (mine[of(n)] || 0) + 1; });
  const most = Math.max(0, ...Object.values(mine));
  found.forEach(n => { if (mine[of(n)] < all[of(n)] * 0.3 && mine[of(n)] < most * 0.5) found.delete(n); });
  return found;
}
// Where the tune is a named line: a soloist or singer, or the passages the score marks with `tune` (an empty list says the tune is on top throughout; [{ at: 'measure:beat-measure:beat', staff, voice? }], written like slurs).
function namedTune(model) {
  const staves = model.staves, own = staves.map((s, i) => [s.label || '', i]);
  const led = own.filter(([l]) => /\bsolo|^voice$|^lead$|melody|^soprano \(/i.test(l)).map(x => x[1]);
  if (led.length === 1) return led[0];
  if (staves.length === 2 && /accompaniment/i.test(own[1][0]) || staves.length === 3 && sectionOf(staves[0]) !== 'Keyboard' && own.slice(1).every(([l]) => /hand/i.test(l))) return 0;
  return -1;
}
const spanOf = (model, at) => at.split('-').map(x => { const [m, b] = x.split(':').map(Number); return (model.barStart[m - 1] ?? model.total ?? Infinity) + b; });

function imitated(motifs, all, tune) {
  const info = {};
  all.forEach(n => { const k = n.staff + ':' + n.voice, x = info[k] ||= { notes: 0, single: 0 }; x.notes++; if (!n.many) x.single++; });
  const event = new Map(all.map(n => [n.ev, n]));
  return motifs.some(m => {
    const mine = {}, starts = {}; let top = 0;
    // Two hands moving together share a shape without one answering the other.
    m.places.forEach(p => { const at = Math.round((p.t ?? p.notes[0].t) * 96); (starts[at] ||= new Set()).add(p.staff + ':' + p.voice); });
    m.places.forEach(p => { const k = p.staff + ':' + p.voice; if (starts[Math.round((p.t ?? p.notes[0].t) * 96)].size > 1) return; const ns = p.notes.map(n => event.get(n.events[0])).filter(Boolean); mine[k] = (mine[k] || 0) + 1; if (ns.filter(n => tune.has(n)).length > ns.length / 2) top++; });
    const lines = Object.keys(mine).filter(k => info[k] && info[k].single >= info[k].notes * 0.85).map(k => mine[k]).sort((a, b) => b - a);
    return top >= 3 && lines.length > 1 && lines[1] >= 3 && lines[1] >= lines[0] * 0.5;
  });
}

// Printed event → { tune, bass }: the pitch of that event that belongs to the tune or bass (null for neither).
export function rolesOf(model, motifs = []) {
  const all = attacks(model); if (!all.length) return null;
  const marks = (model.score.tune || []).map(m => ({ ...m, span: spanOf(model, m.at) })), within = (n, m) => n.t >= m.span[0] - NEAR && n.t < m.span[1] - NEAR, marked = n => marks.some(m => within(n, m)),
    sung = n => marks.some(m => within(n, m) && n.staff === m.staff && (m.voice == null || n.voice === m.voice));
  const lead = namedTune(model), keyed = model.staves.some((s, i) => i !== lead && sectionOf(s, model.score) === 'Keyboard');
  let tune = new Set();
  if (lead >= 0) {
    all.forEach(n => { if (n.staff === lead) tune.add(n); });
    // When an orchestra answers its soloist, the tune passes to the top of the orchestra; a pianist's introduction stays accompaniment.
    if (!keyed) { const silent = new Set(model.staves[lead].bars.map((b, i) => (b.events.some(e => e.kind === 'note') ? -1 : i))); outer(all.filter(n => silent.has(n.bar)), 'high').forEach(n => tune.add(n)); }
  } else tune = outer(all, 'high');
  // Imitation: an idea the top line has, heard as often in another single line, belongs to every voice. Then the top line isn't "the melody".
  const shared = lead < 0 && !model.score.tune && imitated(motifs, all, tune);
  // Otherwise a piano's tune is in one line, and the accompaniment showing through its rests is not part of it.
  if (lead < 0 && !shared && model.staves.length < 3) {
    const of = n => n.staff + ':' + n.voice, share = {}; all.forEach(n => { const x = share[of(n)] ||= [0, 0]; x[1]++; if (tune.has(n)) x[0]++; });
    const line = Object.keys(share).filter(k => share[k][0] >= share[k][1] * 0.85 && share[k][0] >= tune.size * 0.15);
    if (line.length) tune.forEach(n => { const x = share[of(n)]; if (x[0] < x[1] * 0.75) tune.delete(n); });
  }
  if (marks.length) {
    tune.forEach(n => { if (marked(n)) tune.delete(n); });
    all.forEach(n => { if (sung(n)) tune.add(n); });
  }
  const free = all.filter(n => !tune.has(n) || n.many && !marked(n)), low = outer(all, 'low'), bass = new Set(), lines = new Map(), every = new Map(), ground = new Map();
  all.forEach(n => { const k = n.staff + ':' + n.voice + ':' + n.bar; (every.get(k) || every.set(k, []).get(k)).push(n); (ground.get(n.bar) || ground.set(n.bar, []).get(n.bar)).push(n); });
  free.forEach(n => { if (low.has(n)) { const k = n.staff + ':' + n.voice + ':' + n.bar; (lines.get(k) || lines.set(k, []).get(k)).push(n); } });
  // A stepping line is all bass. In broken chords and oom-pah patterns only the notes at the bottom of the hand are.
  lines.forEach((list, k) => {
    const mine = every.get(k), leaps = mine.slice(1).filter((n, i) => Math.abs(n.low - mine[i].low) > 2).length, len = model.staves[0].bars[list[0].bar].length;
    const figure = mine.length > 2 && leaps >= (mine.length - 1) * 0.5, start = model.barStart[list[0].bar], half = len >= 4 - NEAR ? len / 2 : len, floor = {}, deep = {};
    const slot = n => Math.floor((n.t - start + NEAR) / half);
    mine.forEach(n => { floor[slot(n)] = Math.min(floor[slot(n)] ?? 999, n.low); });
    ground.get(list[0].bar).forEach(n => { deep[slot(n)] = Math.min(deep[slot(n)] ?? 999, n.low); });
    list.forEach(n => { if ((!figure || n.low <= floor[slot(n)] + 2) && n.low <= deep[slot(n)] + 14) bass.add(n); });
  });
  const roles = new Map(); all.forEach(n => roles.set(n.ev, { tune: tune.has(n) ? n.high : null, bass: bass.has(n) ? n.low : null, whole: lead >= 0 && n.staff === lead && tune.has(n) || !!marked(n) && tune.has(n) }));
  return { roles, clear: lead >= 0 || model.staves.length < 3 && !shared };
}

// ── Every part on offer ───────────────────────────────────────────────────
// [{ id, kind: 'role' | 'section' | 'line', label, has(staff, voice, role) }]
export function partsOf(model, motifs = []) {
  const out = [], found = rolesOf(model, motifs); if (!found) return null;
  const count = {}; voiceLines(model).forEach(l => { count[l.staff + ':' + l.voice] = l; });
  const lines = Object.values(count), played = model.staves.map((_, i) => lines.filter(l => l.staff === i).reduce((s, l) => s + l.notes.length, 0));
  const roleOf = (ev, midi) => { const r = ev && found.roles.get(ev); if (!r) return 'rest'; if (r.whole || midi === r.tune) return 'tune'; return midi === r.bass ? 'bass' : 'rest'; };
  // A layer is offered only when there is enough of it to follow.
  const size = { tune: 0, bass: 0, rest: 0 };
  found.roles.forEach((r, ev) => ev.pitches.forEach(p => { size[roleOf(ev, p.midi + (model.staves[ev.staff].sounding || 0))]++; }));
  if (size.tune >= 6 && size.bass + size.rest >= 6) {
    const role = (id, label) => size[id] >= 6 && out.push({ id, kind: 'role', label, has: (s, v, r) => r === id });
    role('tune', found.clear ? 'Melody' : 'Top line'); role('bass', 'Bass line'); role('rest', found.clear ? 'Accompaniment' : 'Middle parts');
  }
  const sections = new Map();
  model.staves.forEach((st, i) => { if (!played[i]) return; const s = sectionOf(st, model.score); (sections.get(s) || sections.set(s, []).get(s)).push(i); });
  if (model.staves.length > 2 && sections.size > 1) SECTIONS.forEach(name => { const list = sections.get(name); if (list) out.push({ id: 'section:' + name, kind: 'section', label: list.length === 1 && name !== 'Keyboard' ? model.staves[list[0]].label || name : name, staves: list, has: s => list.includes(s) }); });
  model.staves.forEach((st, i) => {
    if (!played[i]) return;
    const name = st.label || (model.staves.length > 1 ? 'Staff ' + (i + 1) : 'This staff'), mean = l => l.notes.reduce((s, n) => s + n.midi, 0) / l.notes.length;
    // A section of one staff is already on the list under its own name.
    if (model.staves.length > 1 && !out.some(p => p.kind === 'section' && p.staves.length === 1 && p.staves[0] === i && p.label === name)) out.push({ id: 'staff:' + i, kind: 'line', label: name, staves: [i], has: s => s === i });
    const voices = lines.filter(l => l.staff === i && l.notes.length >= Math.max(6, played[i] * 0.15)).sort((a, b) => mean(b) - mean(a));
    if (voices.length < 2) return;
    const split = name.replace(/^.*·\s*/, '').split(/ and /), named = voices.length === 2 && split.length === 2 && split.map(x => x[0].toUpperCase() + x.slice(1));
    voices.forEach((l, k) => {
      const place = k === 0 ? 'upper voice' : k === voices.length - 1 ? 'lower voice' : 'middle voice' + (voices.length > 3 ? ' ' + k : '');
      out.push({ id: 'voice:' + i + ':' + l.voice, kind: 'line', label: named ? named[k] : model.staves.length > 1 ? name + ', ' + place : place[0].toUpperCase() + place.slice(1), staves: [i], voice: l.voice, has: (s, v) => s === i && v === l.voice });
    });
  });
  // A staff can carry a layer's own name ("Accompaniment"); the staff then says so.
  out.forEach(p => { if (p.kind === 'line' && out.some(q => q !== p && q.kind !== 'line' && q.label === p.label)) p.label += ' (whole staff)'; });
  if (out.length < 2) return null;
  const events = new Map(); model.staves.forEach((st, si) => st.bars.forEach(b => b.events.forEach(ev => { if (ev.kind === 'note' || ev.graces) events.set(si + ':' + ev.voice + ':' + Math.round(ev.abs * 960), ev); })));
  // What a played note is: ornaments and grace notes go with the note they decorate.
  const noteRole = n => {
    const ev = events.get(n.staff + ':' + n.voice + ':' + Math.round(n.written * 960)); if (!ev || !ev.pitches || !ev.pitches.length) return 'rest';
    const shift = model.staves[n.staff].sounding || 0, own = ev.pitches.some(p => p.midi + shift === n.midi), r = found.roles.get(ev) || {};
    return own ? roleOf(ev, n.midi) : r.tune != null ? 'tune' : r.bass != null ? 'bass' : 'rest';
  };
  return { parts: out, noteRole, roleOf, eventRoles: ev => new Set((ev.pitches || []).map(p => roleOf(ev, p.midi + (model.staves[ev.staff].sounding || 0)))), clear: found.clear };
}

// How loud each layer is: 'alone' (nothing else), 'front' (the rest quietly behind) or 'without' (that part is yours to play).
export const QUIET = 0.22;
export function levelFor(mode, chosen, inside) {
  if (!chosen) return 1;
  return mode === 'without' ? (inside ? 0 : 1) : inside ? 1 : mode === 'front' ? QUIET : 0;
}

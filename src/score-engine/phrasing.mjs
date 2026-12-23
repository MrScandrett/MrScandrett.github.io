// Slurs and pedal: reading the printed marks, and how they sound.
//
// Beside a voice's notes:  "slurs": "1:0-1:2.5 2:0-3:1"   measure:beat to measure:beat, first and last note.
// On the score:            "pedal": "1:0-1:3 1:3-2:0"     pedal down to pedal up.
// Per staff, on the score:  "dynamics": ["1:0=p 3:0-4:0< 4:0=f 9:0-11:0cresc", "…"]   < and > are hairpins; cresc / dim are words.
// Measures count from 1 in written order (a pickup is measure 1); beats are quarter notes from the barline.
const EPS = 1e-6;
const NEAR = 0.01;             // beats are stored to three decimals
const LIFT = 0.09;             // seconds of air after the last note of a slur

function readSpans(text, where) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).map(function (part) {
    const m = /^(\d+):(\d+(?:\.\d+)?)-(\d+):(\d+(?:\.\d+)?)$/.exec(part);
    if (!m) throw new Error(where + ', "' + part + '": marks look like 1:0-2:1.5');
    return { from: { bar: +m[1] - 1, beat: +m[2] }, to: { bar: +m[3] - 1, beat: +m[4] } };
  });
}

function noteAt(st, point, voice) {
  const bar = st.bars[point.bar];
  const hits = bar ? bar.events.filter(ev => ev.kind === 'note' && Math.abs(ev.start - point.beat) < NEAR) : [];
  return hits.find(ev => ev.voice === voice) || hits[0];
}

// model.slurs: [{ staff, voice, from, to, side? }] with the first and last note events; needs analysed events.
export function readSlurs(model) {
  const slurs = [];
  model.staves.forEach((st, si) => {
    const written = model.score.staves[si], voices = written.voices || [written];
    voices.forEach((voice, vi) => {
      const where = model.id + ', staff ' + (si + 1) + ', slur';
      readSpans(voice.slurs, where).forEach(span => {
        const from = noteAt(st, span.from, vi), to = noteAt(st, span.to, vi);
        if (!from || !to || to.abs <= from.abs) throw new Error(where + ' ' + (span.from.bar + 1) + ':' + span.from.beat + ' does not start and end on notes');
        slurs.push({ staff: si, voice: vi, from, to });
      });
    });
  });
  const old = (model.score.expressions || {}).slurs || [];
  old.forEach(span => {
    const si = span.staff || 0, ends = [span.from, span.to].map(p => {
      const bar = model.staves[si].bars[p.bar - 1], notes = bar ? bar.events.filter(ev => ev.kind === 'note' && ev.voice === (p.voice || 0)) : [];
      return notes[p.note < 0 ? notes.length + p.note : p.note || 0];
    });
    if (ends[0] && ends[1] && ends[1].abs > ends[0].abs) slurs.push({ staff: si, voice: span.from.voice || 0, from: ends[0], to: ends[1], side: span.side });
  });
  return slurs;
}

// Marks each slurred note with `phrase` (its loudness in the line) and the last one with `phraseEnd`.
// A phrase grows towards a point past its middle and dies away; a pair leans on its first note.
export function shapePhrases(model) {
  const lines = {};
  model.staves.forEach((st, si) => st.bars.forEach(bar => bar.events.forEach(ev => {
    ev.phrase = null; ev.phraseEnd = false; ev.slurred = false; ev.joined = false;
    (lines[si + ':' + ev.voice] ||= []).push(ev);
  })));
  Object.values(lines).forEach(line => {
    line.sort((a, b) => a.abs - b.abs);
    line.forEach((ev, i) => { const next = line[i + 1]; ev.joined = !!next && next.kind === 'note' && Math.abs(next.abs - ev.abs - ev.dur) < NEAR; });
  });
  const first = (line, at) => { let lo = 0, hi = line.length; while (lo < hi) { const mid = (lo + hi) >>> 1; if (line[mid].abs < at - EPS) lo = mid + 1; else hi = mid; } return lo; };
  const byVoice = {};
  model.slurs.forEach(s => (byVoice[s.staff + ':' + s.voice] ||= []).push(s));
  Object.keys(byVoice).forEach(key => {
    const line = lines[key] || [], slurs = byVoice[key].slice().sort((a, b) => (b.to.abs - b.from.abs) - (a.to.abs - a.from.abs));
    slurs.forEach(s => {
      const notes = [];
      for (let i = first(line, s.from.abs); i < line.length && line[i].abs <= s.to.abs + EPS; i++) if (line[i].kind === 'note') notes.push(line[i]);
      const length = s.to.abs - s.from.abs;
      // Inside a longer phrase mark the long line decides the loudness.
      notes.forEach(ev => {
        ev.slurred = true;
        if (ev.phrase != null) return;
        const x = (ev.abs - s.from.abs) / length;
        ev.phrase = notes.length === 2 ? (x < 0.5 ? 1.03 : 0.9) : x < 0.6 ? 0.97 + 0.09 * x / 0.6 : 1.06 - 0.15 * (x - 0.6) / 0.4;
      });
      const carriedOn = slurs.some(o => o !== s && o.from.abs <= s.to.abs + EPS && o.to.abs > s.to.abs + EPS);
      const end = s.to.abs + s.to.dur, next = line[first(line, end)];
      s.to.phraseEnd = s.to.phraseEnd || (!carriedOn && !s.to.tie && !!next && next.kind === 'note' && Math.abs(next.abs - end) < NEAR);
    });
  });
}
export function liftBeats(ev, qpm) { return Math.min(ev.dur * 0.3, LIFT * qpm / 60); }

// model.pedal: [{ on, off }] in written beats.
export function readPedal(model) {
  const at = p => {
    if (!(p.bar < model.count) || p.beat > model.staves[0].bars[p.bar].length + NEAR) throw new Error(model.id + ', pedal: ' + (p.bar + 1) + ':' + p.beat + ' is outside the score');
    return model.barStart[p.bar] + p.beat;
  };
  return readSpans(model.score.pedal, model.id + ', pedal').map(s => ({ on: at(s.from), off: at(s.to) })).filter(s => s.off > s.on).sort((a, b) => a.on - b.on);
}

const DYNAMIC = /^(\d+):(\d+(?:\.\d+)?)(?:=([pmfsrz]+)|-(\d+):(\d+(?:\.\d+)?)(<|>|cresc|dim))$/;
// model.directions and model.hairpins: the marks above with those of score.expressions, in its form (bars from 1).
export function readDynamics(model) {
  const old = model.score.expressions || {}, lists = model.score.dynamics || [];
  model.directions = (old.directions || []).slice();
  model.hairpins = (old.hairpins || []).slice();
  if (lists.length > model.staves.length) throw new Error(model.id + ', dynamics: more lists than staves');
  lists.forEach((text, staff) => String(text).trim().split(/\s+/).filter(Boolean).forEach(part => {
    const m = DYNAMIC.exec(part), where = model.id + ', staff ' + (staff + 1) + ', dynamic "' + part + '"';
    if (!m) throw new Error(where + ': write 1:0=p or 1:0-2:3<');
    const point = (bar, beat) => {
      if (bar < 1 || bar > model.count || beat > model.staves[0].bars[bar - 1].length + NEAR) throw new Error(where + ' is outside the score');
      return { bar, beat };
    };
    const from = point(+m[1], +m[2]);
    if (m[3]) model.directions.push({ staff, ...from, dynamic: m[3] });
    else model.hairpins.push({ staff, from, to: point(+m[4], +m[5]), type: /<|cresc/.test(m[6]) ? 'crescendo' : 'diminuendo', word: /\w/.test(m[6]) ? m[6] + '.' : null });
  }));
}

export function isPiano(model, si) { return /piano/i.test(model.staves[si].instrument || model.score.instrument || ''); }

// With the pedal down a released piano key goes on sounding until the pedal comes up or the same key is
// struck again: `ring` is that beat. A key let go exactly when the pedal goes down is not caught by it.
export function ringOn(model, notes) {
  if (!model.pedal.length) return;
  const spans = [];
  model.order.forEach((bi, pos) => {
    const start = model.barStart[bi], end = start + model.staves[0].bars[bi].length, off = model.perfStart[pos] - start;
    model.pedal.forEach(s => {
      if (s.on >= end - EPS || s.off <= start + EPS) return;
      const from = Math.max(s.on, start) + off, to = Math.min(s.off, end) + off, last = spans[spans.length - 1];
      if (last && last.span === s && Math.abs(last.to - from) < EPS) last.to = to;
      else spans.push({ span: s, from, to });
    });
  });
  const again = {};
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (!isPiano(model, n.staff)) continue;
    const end = n.start + n.dur, struck = again[n.midi];
    again[n.midi] = n.start;
    let lo = 0, hi = spans.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (spans[mid].from < end - EPS) lo = mid + 1; else hi = mid; }
    if (n.grace || !lo || spans[lo - 1].to <= end + EPS) continue;
    n.ring = Math.max(end, Math.min(spans[lo - 1].to, struck == null ? Infinity : struck));
  }
}

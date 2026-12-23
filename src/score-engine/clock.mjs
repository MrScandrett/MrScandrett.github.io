// The score's own clock: performance beats ↔ seconds at 100% speed. Tempo marks (score.tempos), written
// ramps, fermatas and rubato (interpretation.mjs) all live here, so the scheduler, cursor and timeline agree on when a beat happens.
const EPS = 1e-6;
const RAMP_STEP = 0.5;   // quarter notes per step of an accelerando or ritardando

// marks: [{ at, qpm, until?, to? }] in printed beats, sorted; the tempo in force at a printed beat.
export function tempoAt(model, written) {
  let mark = null;
  for (const m of model.tempoMarks) { if (m.at <= written + EPS) mark = m; else break; }
  if (!mark) return model.baseQpm;
  if (mark.until == null) return mark.qpm;
  const along = Math.min(1, Math.max(0, (written - mark.at) / (mark.until - mark.at)));
  return mark.qpm + (mark.to - mark.qpm) * along;
}

// A fermata holds the beat after the last note under it has been struck. If other parts keep moving to the
// end of the note (a chorale tune over a running accompaniment), nothing stops.
function holds(model, onsets) {
  const groups = new Map();
  model.order.forEach((bi, pos) => {
    const off = model.perfStart[pos] - model.barStart[bi];
    model.staves.forEach(st => st.bars[bi].events.forEach(ev => {
      if (!ev.fermata || ev.hidden) return;
      const from = model.barStart[bi] + ev.start + off, to = from + ev.dur, key = Math.round(to * 960);
      const group = groups.get(key);
      if (!group) groups.set(key, { from, to, written: model.barStart[bi] + ev.start });
      else if (from > group.from) { group.from = from; group.written = model.barStart[bi] + ev.start; }
    }));
  });
  const out = [];
  [...groups.values()].sort((a, b) => a.from - b.from || b.to - a.to).forEach(g => {
    let lo = 0, hi = onsets.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (onsets[mid] <= g.from + EPS) lo = mid + 1; else hi = mid; }
    if (lo < onsets.length && onsets[lo] < g.to - EPS) return;
    if (out.length && g.from < out[out.length - 1].to - EPS) return;
    const seconds = (g.to - g.from) * 60 / tempoAt(model, g.written);
    g.extra = Math.min(2.5, Math.max(0.6, seconds * 0.9));
    out.push(g);
  });
  return out;
}

export function buildClock(model, onsets, timing) {
  const lists = timing ? [timing.bends, timing.closing] : [];
  // The bends that touch one bar. Both lists are in order, so a search finds the first.
  function within(list, from, to) {
    let lo = 0, hi = list.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (list[mid].to <= from + EPS) lo = mid + 1; else hi = mid; }
    const out = [];
    for (; lo < list.length && list[lo].from < to - EPS; lo++) out.push(list[lo]);
    return out;
  }
  const pauses = holds(model, onsets), beats = [], seconds = [], rates = [];
  let time = 0, h = 0;
  function add(from, to, qpm) {
    if (to - from < EPS) return;
    while (h < pauses.length && pauses[h].to <= from + EPS) h++;
    const p = pauses[h];
    if (p && p.from > from + EPS && p.from < to - EPS) { add(from, p.from, qpm); add(p.from, to, qpm); return; }
    if (p && p.from <= from + EPS && p.to < to - EPS) { add(from, p.to, qpm); add(p.to, to, qpm); return; }
    const rate = 60 / qpm + (p && p.from <= from + EPS ? p.extra / (p.to - p.from) : 0);
    if (!rates.length || Math.abs(rates[rates.length - 1] - rate) > 1e-12) { beats.push(from); seconds.push(time); rates.push(rate); }
    time += (to - from) * rate;
  }
  model.order.forEach((bi, pos) => {
    const start = model.barStart[bi], end = start + model.staves[0].bars[bi].length, off = model.perfStart[pos] - start;
    const cuts = [start, end];
    model.tempoMarks.forEach(m => {
      if (m.at > start + EPS && m.at < end - EPS) cuts.push(m.at);
      if (m.until != null) for (let b = m.at; b < m.until + EPS; b += RAMP_STEP) if (b > start + EPS && b < end - EPS) cuts.push(b);
    });
    const bent = lists.flatMap((list, i) => (i === 0 || pos >= model.order.length - 2 ? within(list, start, end) : []));
    bent.forEach(b => { if (b.from > start + EPS && b.from < end - EPS) cuts.push(b.from); if (b.to > start + EPS && b.to < end - EPS) cuts.push(b.to); });
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const middle = (cuts[i - 1] + cuts[i]) / 2;
      const factor = bent.reduce((f, b) => (b.from <= middle && b.to > middle ? f * b.factor : f), 1);
      add(cuts[i - 1] + off, cuts[i] + off, tempoAt(model, cuts[i - 1]) * factor);
    }
  });
  if (!rates.length) { beats.push(0); seconds.push(0); rates.push(60 / model.baseQpm); }
  function find(list, value) {
    let lo = 0, hi = list.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (list[mid] <= value) lo = mid + 1; else hi = mid; }
    return Math.max(0, lo - 1);
  }
  return {
    total: time,
    secondsAt(beat) { const i = find(beats, beat); return seconds[i] + (beat - beats[i]) * rates[i]; },
    beatAt(sec) { const i = find(seconds, sec); return beats[i] + (sec - seconds[i]) / rates[i]; },
  };
}

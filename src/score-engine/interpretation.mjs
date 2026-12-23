// How a performer of the composer's time might treat what the page leaves open: the give and take of the beat
// (rubato), the slowing at the close, and how far unslurred notes are held. Nothing here changes a note.
//
//   rubato   how far the beat leans inside a phrase (0.06 = about 6% quicker at its crest)
//   closing  how much the last bars slow
//   detach   share of an unslurred note given up to silence before the next one
//   metre    how strongly the beats of the bar are weighed (1 = the usual)
const EPS = 1e-6, STEP = 0.5;
const ERAS = [
  { era: 'jazz', who: /Joplin|Morton|Gershwin|Ellington|ClassroomOS/i, rubato: 0, closing: 0, detach: 0, metre: 1 },
  { era: 'baroque', who: /Bach|Handel|Vivaldi|Petzold|Pachelbel|Corelli|Purcell|Scarlatti|Rameau|Couperin|Telemann/i, rubato: 0, closing: 0.1, detach: 0.08, metre: 1.4 },
  { era: 'classical', who: /Mozart|Haydn|Clementi/i, rubato: 0.015, closing: 0.05, detach: 0.05, metre: 1.3 },
  { era: 'classical', who: /Beethoven|Schubert/i, rubato: 0.025, closing: 0.07, detach: 0.04, metre: 1.2 },
  { era: 'romantic', who: /Chopin|Liszt|Rachmaninoff|Scriabin/i, rubato: 0.065, closing: 0.16, detach: 0, metre: 1 },
  { era: 'romantic', who: /Schumann|Brahms|Tchaikovsky|Mendelssohn|Paganini|Grieg|Elgar|Massenet|Mascagni|Saint-Sa|T[aá]rrega/i, rubato: 0.045, closing: 0.14, detach: 0, metre: 1 },
  { era: 'impressionist', who: /Debussy|Ravel|Faur|Satie/i, rubato: 0.03, closing: 0.1, detach: 0, metre: 1 }
];
const PLAIN = { era: null, rubato: 0, closing: 0, detach: 0, metre: 1 };

export function styleOf(composer) { return ERAS.find(s => s.who.test(composer || '')) || PLAIN; }

// The tune's phrases: printed slurs of the top staff between one and eight bars long, longest first, none overlapping.
function phrases(model) {
  const bar = model.staves[0].bars[Math.min(1, model.count - 1)].length, found = [];
  model.slurs.filter(s => s.staff === 0).map(s => ({ from: s.from.abs, to: s.to.abs + s.to.dur }))
    .filter(p => p.to - p.from > bar - EPS && p.to - p.from < bar * 8 + EPS)
    .sort((a, b) => (b.to - b.from) - (a.to - a.from) || a.from - b.from)
    .forEach(p => { if (!found.some(q => p.from < q.to - EPS && p.to > q.from + EPS)) found.push(p); });
  return found.sort((a, b) => a.from - b.from);
}

// model.timing: { bends, closing }, each a list of { from, to, factor } in printed beats; factor multiplies the
// tempo. A phrase takes exactly as long as it would in strict time ("stolen" time is given back). The closing
// belongs to the last time through only. Printed tempo changes always win.
export function shapeTime(model) {
  const style = styleOf(model.score.composer), marks = model.tempoMarks || [], bends = [], closing = [];
  const ramped = (from, to) => marks.some(m => (m.at > from + EPS && m.at < to - EPS) || (m.until != null && m.at < to - EPS && m.until > from + EPS));
  const amount = style.rubato * (model.staves.length > 3 ? 0.4 : 1);      // a large group bends less than a soloist
  if (amount) phrases(model).forEach(p => {
    if (ramped(p.from, p.to)) return;
    const length = p.to - p.from, count = Math.max(2, Math.round(length / STEP)), step = length / count, factors = [];
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) / count;
      factors.push(x < 0.4 ? 1 - 0.5 * amount + 1.5 * amount * Math.sin(x / 0.4 * Math.PI / 2) : 1 + amount - 2.6 * amount * ((x - 0.4) / 0.6) ** 2);
    }
    const mean = factors.reduce((sum, f) => sum + 1 / f, 0) / count;
    factors.forEach((f, i) => bends.push({ from: p.from + i * step, to: p.from + (i + 1) * step, factor: f * mean }));
  });
  const last = model.order[model.order.length - 1], end = model.barStart[last] + model.staves[0].bars[last].length;
  const from = model.barStart[Math.max(0, last - 1)];
  if (style.closing && model.score.complete && model.score.ending !== 'open' && model.count > 8 && model.order[model.order.length - 2] === last - 1 && !ramped(from - EPS, end)) {
    const count = Math.max(2, Math.round((end - from) / STEP)), step = (end - from) / count;
    for (let i = 0; i < count; i++) closing.push({ from: from + i * step, to: from + (i + 1) * step, factor: 1 - style.closing * ((i + 1) / count) ** 1.5 });
  }
  return { bends, closing };
}

// Unslurred notes of the 18th century were held a little short of their value ("ordinary" touch: C.P.E. Bach, Türk).
// Longer notes keep their full value, so held harmonies stay held. Singers join their notes, and where a Classical score's slurs are unknown to us, nothing is assumed.
export function detachBeats(model, si, ev, qpm) {
  const style = model.style;
  if (!style.detach || ev.slurred || ev.tie || !ev.joined || ev.dur > 1 + EPS || (ev.orn && ev.orn.includes('-'))) return 0;
  if (style.era !== 'baroque' && !model.slurs.length) return 0;
  const st = model.staves[si];
  if (/choir|voice|vocal|sax|flute/i.test(st.instrument || model.score.instrument || '') || /soprano|alto|tenor|chorus|voice|baritone/i.test(st.label || '')) return 0;
  return Math.min(ev.dur * style.detach, 0.05 * qpm / 60);
}

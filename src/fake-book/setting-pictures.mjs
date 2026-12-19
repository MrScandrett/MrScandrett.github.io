/* Small piano-roll pictures for the melody and rhythm cards: the opening of the tune after each change.
   Height is pitch (staff steps), width is time. Pure: takes events, returns an SVG string. */
const W = 120, H = 34, PAD = 3;

// Events that start inside [from, from + beats), trimmed to it.
export function opening(events, beats) {
  const sounding = events.filter(e => e.p);
  if (!sounding.length) return [];
  const from = Math.min(...sounding.map(e => e.start)), to = from + beats;
  return sounding.filter(e => e.start < to - 1e-6)
    .map(e => ({ x: e.start - from, w: Math.min(e.dur, to - e.start), y: e.p.dia }));
}

export function phrasePicture(events, beats) {
  const notes = opening(events, beats);
  if (!notes.length) return '';
  const ys = notes.map(n => n.y), lo = Math.min(...ys), hi = Math.max(...ys);
  const step = Math.min(5, (H - 2 * PAD - 4) / Math.max(1, hi - lo));
  const mid = (H - 4) / 2, sx = (W - 2 * PAD) / beats;
  const r = v => Number(v.toFixed(2));
  const grid = Array.from({ length: Math.floor(beats) + 1 }, (_, i) => 'M' + r(PAD + i * sx) + ' 0V' + H).join('');
  return '<svg class="fb-phrase-pic" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">' +
    '<path class="fb-pic-grid" d="' + grid + '"/>' +
    notes.map(n => '<rect x="' + r(PAD + n.x * sx) + '" y="' + r(mid - (n.y - (lo + hi) / 2) * step) +
      '" width="' + r(Math.max(2, n.w * sx - 1.2)) + '" height="4" rx="1.5"/>').join('') + '</svg>';
}

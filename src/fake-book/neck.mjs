// Tab string 1 is the top line. Open strings sit to the left of the fret grid.
export function drawNeck(node, event, position, width, tuning, cue, voices) {
  if (!node || node.hidden || !event) return;
  const pairs = event.f;
  const frets = pairs.map(pair => pair[1]).filter(Boolean);
  const low = frets.length ? Math.min(...frets) : 1;
  const high = frets.length ? Math.max(...frets) : low;
  const count = Math.max(6, high - low + 1);
  const first = Math.max(1, high - count + 1, Math.min(low, Number(position) || low - 1, 23 - count));
  const last = first + count - 1;
  const x = f => 54 + (f - first) * 40;
  const y = s => 22 + (s - 1) * 16;
  const names = 'C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
  const label = pairs.map(([s,f]) => 'string ' + s + (f ? ' fret ' + f : ' open')).join(', ');
  const parts = [];
  for (let f = first; f <= last; f++) {
    if (typeof position === 'number' && f >= Math.max(1, position) && f < Math.max(1, position) + width)
      parts.push(`<rect x="${x(f)-20}" y="14" width="40" height="96" fill="#215e58"/>`);
    parts.push(`<text x="${x(f)}" y="11">${f}</text><path d="M${x(f)-20} 14v96" stroke="#b9ad99"/>`);
  }
  for (let s = 1; s <= 6; s++) {
    parts.push(`<text x="9" y="${y(s)+4}">${names[tuning[s-1]%12]}</text><path d="M34 ${y(s)}h${count*40}" stroke="#d1c7b7" stroke-width="${0.5+s*0.2}"/>`);
  }
  for (const [s,f] of pairs) {
    const color = {melody:'#8bd7ff', harmony:'#e4c0ff', bass:'#ffca8c'}[voices?.[s]];
    const cx = f ? x(f) : 25;
    parts.push(`<circle cx="${cx}" cy="${y(s)}" r="8" fill="${color || (event.exception ? '#ffbe76' : '#99f4d1')}"/><text fill="#10242c" x="${cx}" y="${y(s)+4}">${f}</text>`);
  }
  node.innerHTML = `<svg role="img" viewBox="0 0 ${36+count*40} 112" text-anchor="middle" fill="white">${parts.join('')}</svg><span></span>`;
  node.firstChild.setAttribute('aria-label', label || 'Rest');
  node.lastChild.textContent = (event.exception ? '⚠ ' + event.exception + ' · ' : '') +
    (cue?.home ? 'Position ' + cue.home : 'Frets ' + first + '–' + last) +
    (cue?.next ? ' · Next position ' + cue.next : '');
}

// Bank by fully visible strips. A partial final bank stays flush with the end.
export function bankPosition(left, width, total, pitch, pinned, direction) {
  if (!(pitch > 0)) return 0;
  const count = Math.max(1, Math.floor((width - pinned) / pitch));
  const start = Math.round(left / pitch);
  return Math.max(0, Math.min(total - width, (start + direction * count) * pitch));
}
export function wireDesk(mixer, left) {
  const rail = mixer.querySelector('.daw-strips');
  const prev = mixer.querySelector('[data-page="-1"]'), next = mixer.querySelector('[data-page="1"]');
  if (!rail || !prev || !next) return;
  const master = rail.querySelector('.daw-strip-master');
  const refresh = () => {
    prev.disabled = rail.scrollLeft < 1;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
  };
  rail.scrollLeft = left;
  rail.addEventListener('scroll', refresh, { passive:true });
  for (const button of [prev,next]) button.onclick = () => {
    const pitch = rail.children[1]?.offsetLeft - rail.children[0].offsetLeft;
    const pinned = master && getComputedStyle(master).position === 'sticky' ? master.offsetWidth : 0;
    rail.scrollLeft = bankPosition(rail.scrollLeft,rail.clientWidth,rail.scrollWidth,pitch,pinned,Number(button.dataset.page));
    refresh();
  };
  refresh();
  return refresh;
}

// Reflect recorded moves without writing them back or taking over an active drag.
export function followDesk(mixer, tracks, beat, read, db, pan) {
  if (!tracks.some(t => t.automation?.volume?.length || t.automation?.pan?.length)) return;
  const byId = new Map(tracks.map(track=>[track.id,track]));
  for (const strip of mixer.querySelectorAll('[data-strip]')) {
    const track = byId.get(strip.dataset.strip);
    for (const key of ['volume','pan']) {
      const lane = track?.automation?.[key];
      if (!lane?.length) continue;
      const input = strip.querySelector('input[data-mx="'+key+'"]');
      if (!input || input.matches(':active') || input === mixer.ownerDocument.activeElement) continue;
      const value = read(lane, beat, track[key]);
      input.value = value;
      const out = input.parentElement.querySelector('output');
      const label = key === 'volume' ? db(value)+' dB' : pan(value);
      if (out && out.textContent !== label) out.textContent = label;
    }
  }
}

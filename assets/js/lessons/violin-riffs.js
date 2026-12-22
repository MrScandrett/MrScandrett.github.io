document.addEventListener('DOMContentLoaded', () => {
  const riffs = [
    { id: 'joy', title: 'Ode to Joy', composer: 'Beethoven', notes: [66,66,67,69,69,67,66,64,62,62,64,66,66,64,64], beats: [1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2] },
    { id: 'maman', title: 'Ah, vous dirai-je, maman (Twinkle)', composer: 'Mozart', notes: [62,62,69,69,71,71,69,67,67,66,66,64,64,62], beats: [1,1,1,1,1,1,2,1,1,1,1,1,1,2] },
    { id: 'minuet-g', title: 'Minuet in G (opening)', composer: 'Bach', notes: [74,67,69,71,72,74,67,67,76,72,74,76,78,79,67,67], beats: [1,.5,.5,.5,.5,1,1,1,1,.5,.5,.5,.5,1,1,1] },
    { id: 'spring', title: 'Spring · The Four Seasons', composer: 'Vivaldi', notes: [76,80,80,80,78,76,83,83,81,80,80,80,78,76,83], beats: [1,1,1,1,.5,.5,2,.5,.5,1,1,1,.5,.5,2] },
    { id: 'nachtmusik', title: 'Eine kleine Nachtmusik (opening)', composer: 'Mozart', notes: [67,62,67,62,67,62,67,71,74], beats: [1.5,.5,1.5,.5,.5,.5,.5,.5,2] },
    { id: 'elise', title: 'Für Elise', composer: 'Beethoven', notes: [76,75,76,75,76,71,74,72,69], beats: [.5,.5,.5,.5,.5,.5,.5,.5,1.5] }
  ];
  const get = id => document.getElementById(id);
  const choice = get('riffChoice'), play = get('riffPlay'), status = get('riffStatus');
  const staff = get('riffStaff'), tiles = get('riffNotes');
  const theory = window.ViolinTheory;
  if (!choice || !play || !status || !theory) return;
  let cursor = 0, activeIdx = -1, timer = null, showing = false, pending = false;
  riffs.forEach(riff => choice.add(new Option(riff.title, riff.id)));

  function placeFor(midi) {
    const string = [...theory.STRINGS].reverse().find(s => s.openMidi <= midi) || theory.STRINGS[0];
    return { string, offset: midi - string.openMidi };
  }

  function renderStaff() {
    if (!staff || !window.MusicNotation) return;
    const MN = window.MusicNotation;
    const riff = riffs[choice.selectedIndex];
    const space = 8, bottom = 50, stepPx = space / 2, colW = 24, x0 = 38;
    const width = Math.max(220, x0 + riff.notes.length * colW + 14);
    let svg = '<svg viewBox="0 0 ' + width + ' 76" role="img" aria-label="' + riff.title + ' staff">';
    for (let li = 0; li < 5; li++) {
      const y = bottom - li * space;
      svg += '<line x1="8" x2="' + (width - 6) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>';
    }
    svg += MN.clef('treble', 12, bottom, stepPx);
    riff.notes.forEach((midi, idx) => {
      const x = x0 + idx * colW;
      const p = MN.fromMidi(midi);
      const step = p.diatonic - MN.clefs.treble.bottom;
      const y = bottom - step * stepPx;
      const isCurrent = idx === activeIdx;
      const b = riff.beats[idx] || 1;
      const dotted = b === 1.5;
      const beats = b === 1.5 ? 1.5 : b >= 2 ? 2 : b <= 0.5 ? 0.5 : 1;
      MN.ledgerSteps(step).forEach(s => {
        const ly = bottom - s * stepPx;
        svg += '<line x1="' + (x - 8) + '" x2="' + (x + 8) + '" y1="' + ly + '" y2="' + ly + '" stroke="currentColor" stroke-width="1"/>';
      });
      svg += '<g style="color:' + (isCurrent ? '#0066cc' : '#1d1d1f') + '">' + MN.note(x, y, space, beats, dotted, step < 4, isCurrent ? 'is-on' : '', step % 2 === 0);
      if (MN.preferredHead) svg += MN.preferredHead(p, x, y, beats, space, 'mn-nhead');
      if (p.a) svg += MN.accidental(p.a, x - 11, y, space);
      svg += '</g>';
    });
    svg += '</svg>';
    staff.innerHTML = svg;
  }
  if (window.MusicNotation?.onPreferencesChange) window.MusicNotation.onPreferencesChange(renderStaff);

  function renderTiles() {
    if (!tiles) return;
    const riff = riffs[choice.selectedIndex];
    tiles.replaceChildren();
    riff.notes.forEach((midi, idx) => {
      const { string, offset } = placeFor(midi);
      const finger = theory.fingerForOffset(offset);
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<span>' + theory.noteName(midi) + '</span><small>' + string.label + ' · ' + (finger || '0') + '</small>';
      b.setAttribute('aria-label', 'Note ' + (idx + 1) + ': ' + theory.noteName(midi) + ', ' + string.label + ' string, finger ' + (finger || '0'));
      b.addEventListener('click', () => {
        window.AudioKit?.stopAll();
        stop();
        playAt(idx);
        cursor = (idx + 1) % riff.notes.length;
      });
      tiles.append(b);
    });
  }

  function highlightTile() {
    if (tiles) tiles.querySelectorAll('button').forEach((b, j) => {
      if (j === activeIdx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    renderStaff();
  }

  function stop() {
    pending = false;
    clearTimeout(timer);
    timer = null;
    play.textContent = 'Play phrase';
    if (showing) window.dispatchEvent(new Event('violin-technique-stop'));
    showing = false;
    activeIdx = -1;
    highlightTile();
  }

  function reset() {
    stop();
    cursor = 0;
    const riff = riffs[choice.selectedIndex];
    get('riffLesson').href = '../pioneers/' + riff.composer.toLowerCase() + '.html#piece-' + riff.id;
    get('riffLesson').textContent = riff.composer + ' lesson →';
    status.textContent = riff.notes.length + ' notes · first position';
    renderTiles();
    renderStaff();
  }

  function playAt(idx) {
    const riff = riffs[choice.selectedIndex];
    const midi = riff.notes[idx];
    const { string, offset } = placeFor(midi);
    const duration = riff.beats[idx] * 60000 / Number(get('riffSpeed').value);
    activeIdx = idx;
    highlightTile();
    window.dispatchEvent(new CustomEvent('violin-technique-note', { detail: { label: string.label, offset } }));
    showing = true;
    if (!get('vlnMute').checked) window.ViolinFingerboard.Audio.blip(theory.freqOfMidi(midi), duration * .85);
    status.textContent = (idx + 1) + ' / ' + riff.notes.length + ' · ' + theory.noteName(midi) + ' · ' + string.label + ' string · ' + (offset ? 'finger ' + theory.fingerForOffset(offset) : 'open');
    return duration;
  }

  function note() {
    const riff = riffs[choice.selectedIndex];
    const duration = playAt(cursor);
    cursor = (cursor + 1) % riff.notes.length;
    return duration;
  }

  function tick() {
    timer = setTimeout(() => {
      if (cursor || get('riffLoop').checked) tick();
      else { stop(); status.textContent = 'Phrase complete. Your turn.'; }
    }, note());
  }

  play.addEventListener('click', () => {
    const paused = timer !== null || pending;
    window.AudioKit?.stopAll();
    stop();
    if (!paused) {
      play.textContent = 'Pause';
      const audio = window.ViolinFingerboard?.Audio;
      if (audio?.ready) {
        pending = true;
        audio.ready(() => { if (!pending) return; pending = false; tick(); });
      } else {
        tick();
      }
    }
  });
  get('riffStep').addEventListener('click', () => { window.AudioKit?.stopAll(); stop(); note(); });
  choice.addEventListener('change', () => { window.AudioKit?.stopAll(); reset(); });
  window.AudioKit?.onStop(stop);
  window.addEventListener('violin-user-action', stop);
  get('vlnOpenStrings').addEventListener('click', stop, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  function selectRiff(id) {
    if (!riffs.some(r => r.id === id)) return;
    choice.value = id;
    reset();
    if (window.ViolinDesk && window.ViolinDesk.show) window.ViolinDesk.show('violinRiffs');
    else document.querySelector('[data-vln-view="violinRiffs"]')?.click();
  }

  document.addEventListener('click', event => {
    const btn = event.target.closest && event.target.closest('[data-open-riff]');
    if (!btn) return;
    selectRiff(btn.getAttribute('data-open-riff'));
    play.focus({ preventScroll: true });
  });

  const linked = new URLSearchParams(location.search).get('riff');
  if (riffs.some(riff => riff.id === linked)) {
    selectRiff(linked);
  } else {
    reset();
  }
});

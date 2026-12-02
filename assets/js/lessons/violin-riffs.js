document.addEventListener('DOMContentLoaded', () => {
  const riffs = [
    { id: 'joy', title: 'Ode to Joy', composer: 'Beethoven', notes: [66,66,67,69,69,67,66,64,62,62,64,66,66,64,64], beats: [1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2] },
    { id: 'maman', title: 'Ah, vous dirai-je, maman (Twinkle)', composer: 'Mozart', notes: [62,62,69,69,71,71,69,67,67,66,66,64,64,62], beats: [1,1,1,1,1,1,2,1,1,1,1,1,1,2] },
    { id: 'elise', title: 'Für Elise', composer: 'Beethoven', notes: [76,75,76,75,76,71,74,72,69], beats: [.5,.5,.5,.5,.5,.5,.5,.5,1.5] }
  ];
  const get = id => document.getElementById(id);
  const choice = get('riffChoice'), play = get('riffPlay'), status = get('riffStatus');
  const theory = window.ViolinTheory;
  let cursor = 0, timer = null, showing = false;
  riffs.forEach(riff => choice.add(new Option(riff.title, riff.id)));
  function stop() {
    clearTimeout(timer);
    timer = null;
    play.textContent = 'Play phrase';
    if (showing) window.dispatchEvent(new Event('violin-technique-stop'));
    showing = false;
  }
  function reset() {
    stop();
    cursor = 0;
    const riff = riffs[choice.selectedIndex];
    get('riffLesson').href = '../pioneers/' + riff.composer.toLowerCase() + '.html#piece-' + riff.id;
    get('riffLesson').textContent = riff.composer + ' lesson';
    status.textContent = riff.notes.length + ' notes · first position';
  }
  function note() {
    const riff = riffs[choice.selectedIndex];
    const midi = riff.notes[cursor];
    const string = [...theory.STRINGS].reverse().find(s => s.openMidi <= midi);
    const offset = midi - string.openMidi;
    const duration = riff.beats[cursor] * 60000 / Number(get('riffSpeed').value);
    window.dispatchEvent(new CustomEvent('violin-technique-note', { detail: { label: string.label, offset } }));
    showing = true;
    if (!get('vlnMute').checked) window.ViolinFingerboard.Audio.blip(theory.freqOfMidi(midi), duration * .85);
    status.textContent = (cursor + 1) + ' / ' + riff.notes.length + ' · ' + theory.noteName(midi) + ' · ' + string.label + ' string · ' + (offset ? 'finger ' + theory.fingerForOffset(offset) : 'open');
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
    const paused = timer !== null;
    window.AudioKit?.stopAll();
    stop();
    if (!paused) { play.textContent = 'Pause'; tick(); }
  });
  get('riffStep').addEventListener('click', () => { window.AudioKit?.stopAll(); stop(); note(); });
  choice.addEventListener('change', () => { window.AudioKit?.stopAll(); reset(); });
  window.AudioKit?.onStop(stop);
  window.addEventListener('violin-user-action', stop);
  get('vlnOpenStrings').addEventListener('click', stop, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  const linked = new URLSearchParams(location.search).get('riff');
  if (riffs.some(riff => riff.id === linked)) {
    choice.value = linked;
    document.querySelector('[data-vln-view="violinRiffs"]').click();
  }
  reset();
});

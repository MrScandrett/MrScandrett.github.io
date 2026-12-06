// Shared by Learning Paths, the piano keyboard, and the Fake Book.
(() => {
  const tune = 'mary-had-a-little-lamb';
  const book = 'lessons/music/theory/fake-book.html';
  const piano = 'lessons/music/instruments/piano.html';
  const steps = [
    { id: 'listen', title: 'Listen and sing', summary: 'Press Play. Sing “Mary had a little lamb” with the melody, then stop playback and sing the opening from memory.', mode: 'melody' },
    { id: 'keys', title: 'Find the opening on piano', summary: 'Find middle C just left of two black keys. Put your right thumb on C, then play E–D–C–D–E–E–E with fingers 3–2–1–2–3–3–3.' },
    { id: 'follow', title: 'Play along with the melody', summary: 'Follow the first two measures at 60 BPM. Keep a steady beat through the repeated notes and reach up to G with finger 5.', mode: 'all' },
    { id: 'band', title: 'Take the melody', summary: 'Press Play, count in, and play all four measures with the band. Can you land on the final C and hold it for two beats?', mode: 'band' }
  ].map(step => {
    const page = step.mode ? book : piano;
    const hash = step.mode ? '#tune=' + tune + '&bars=' + (step.id === 'follow' ? 2 : 4) + '&key=C&tempo=60' : '#anatomy';
    return { ...step, primaryModule: 'Piano', url: page + '?pianoStep=' + step.id + hash };
  });
  const current = steps.find(step => step.id === new URLSearchParams(location.search).get('pianoStep'));
  function showGuide(step) {
    const nav = document.querySelector('[data-piano-path-guide]');
    if (!nav) return;
    nav.hidden = !step;
    nav.replaceChildren();
    if (!step) return;
    const i = steps.indexOf(step);
    const cue = document.createElement('p');
    cue.textContent = (i + 1) + ' of 4 · ' + step.title + ' — ' + step.summary;
    const link = document.createElement('a');
    link.href = '../../../' + (steps[i + 1]?.url || 'paths.html#beginner-piano');
    link.textContent = steps[i + 1] ? 'Next: ' + steps[i + 1].title + ' →' : 'Finish · Return to Learning Paths';
    nav.append(cue, link);
  }
  window.BeginnerPianoPath = { steps, current, tune, showGuide };
  if (current?.id === 'keys' && location.pathname.endsWith('/piano.html')) showGuide(current);
})();

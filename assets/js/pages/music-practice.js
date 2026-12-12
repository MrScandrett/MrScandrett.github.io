(() => {
  const room = document.querySelector('#music-room');
  if (!room) return;
  const get = id => room.querySelector('#mr-' + id);
  const key = 'steam.music.practice.v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch {}
  }

  // Schedule the notes on the audio clock so playback doesn't depend on layout.
  let audio, clickTimer, beat = 0, nextBeat;
  const voices = new Set();
  function enable() {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume().catch(audioError);
      return true;
    } catch { audioError(); return false; }
  }
  function audioError() {
    get('error').textContent = 'Audio unavailable. Allow sound in your browser and try again.';
  }
  function tone(note, at, length, click = false) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    osc.type = click ? 'sine' : 'triangle';
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(click ? .12 : .105, at + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(audio.destination);
    if (!click) voices.add(osc);
    osc.onended = () => { voices.delete(osc); gain.disconnect(); osc.disconnect(); };
    osc.start(at);
    osc.stop(at + length);
  }
  function hush() {
    voices.forEach(osc => osc.stop());
    voices.clear();
  }
  const bpm = get('tempo');
  bpm.value = PracticeSettings.read().tempo || saved.tempo || 80;
  window.addEventListener('storage', event => {
    if (event.key === PracticeSettings.key) {
      bpm.value = PracticeSettings.read().tempo || bpm.value;
      get('speed').textContent = bpm.value + ' BPM';
    }
  });
  function tempo() {
    get('speed').textContent = bpm.value + ' BPM';
    saved.tempo = +bpm.value;
    save();
  }
  bpm.oninput = () => { tempo(); PracticeSettings.write({tempo:+bpm.value}); };
  tempo();
  if (!PracticeSettings.read().tempo) PracticeSettings.write({tempo:+bpm.value});
  function tick() {
    if (nextBeat < audio.currentTime) nextBeat = audio.currentTime;
    if (nextBeat < audio.currentTime + .06) {
      tone(beat++ % 4 ? 81 : 88, nextBeat, .055, true);
      nextBeat += 60 / +bpm.value;
    }
  }
  function stopClick() {
    clearInterval(clickTimer);
    clickTimer = null;
    get('click').textContent = 'Start metronome';
  }
  get('click').onclick = () => {
    if (clickTimer) return stopClick();
    if (!enable()) return;
    beat = 0;
    nextBeat = audio.currentTime;
    tick();
    clickTimer = setInterval(tick, 25);
    get('click').textContent = 'Stop metronome';
  };

  const drills = {
    direction: [
      ['Higher',[0,4],'Sing up from the first pitch.'],
      ['Lower',[0,-4],'Slide down to match the second pitch.'],
      ['Same',[0,0],'Hold the first pitch through both notes.']
    ],
    interval: [
      ['Major third',[0,4],'Four semitones. Sing do–mi.'],
      ['Perfect fifth',[0,7],'Seven semitones. Sing do–sol.'],
      ['Perfect fourth',[0,5],'Five semitones. Sing do–fa.'],
      ['Minor third',[0,3],'Three semitones, one fewer than a major third.'],
      ['Octave',[0,12],'Twelve semitones. Same note name, one register higher.']
    ],
    chord: [
      ['Major',[0,4,7],'Listen for the major third above the root.'],
      ['Minor',[0,3,7],'The third sits a semitone below the major third.'],
      ['Diminished',[0,3,6],'Both the third and fifth are lowered from major.'],
      ['Augmented',[0,4,8],'Two major thirds stacked together.']
    ],
    melody: [
      ['Up, up',[0,2,4],'Sing do–re–mi.'],
      ['Up, down',[0,2,0],'Sing do–re–do.'],
      ['Down, up',[0,-2,0],'Sing re–do–re.'],
      ['Down, down',[0,-2,-4],'Sing mi–re–do.']
    ],
    rhythm: [
      ['1 · 2 · 3 · 4',[0,1,2,3],'Four even quarter notes.'],
      ['1 & 2 · 3 · 4',[0,.5,1,2,3],'Two eighth notes on beat one.'],
      ['1 · 2 & 3 · 4',[0,1,1.5,2,3],'Two eighth notes on beat two.'],
      ['1 · 2 · 3 & 4',[0,1,2,2.5,3],'Two eighth notes on beat three.']
    ]
  };
  let question, root, answered;
  const mode = get('mode');
  if (Object.hasOwn(drills, saved.mode)) mode.value = saved.mode;
  const stats = () => saved[mode.value] ||= { correct: 0, total: 0, streak: 0, size: 2 };
  function score() {
    const s = stats();
    get('score').textContent = s.correct + ' / ' + s.total + ' correct  ·  ' + s.streak + ' in a row';
  }
  function reset() {
    hush();
    question = null;
    get('answers').replaceChildren();
    get('feedback').textContent = ({
      rhythm:'Hear four count-in clicks. Where does the beat split in two?',
      chord:'Hear three notes together. Which chord is it?',
      direction:'Does the second note move up, down or stay still?',
      melody:'Trace three pitches with your hand. Which way do they move?',
      interval:'Sing the two notes back. How far apart are they?'
    })[mode.value];
    get('play').textContent = '▶ Play example';
    get('repeat').disabled = true;
    saved.mode = mode.value;
    score();
    save();
  }
  function listen(item) {
    stopClick();
    hush();
    const t = audio.currentTime + .04, step = 60 / +bpm.value;
    if (mode.value === 'rhythm') {
      for (let i = 0; i < 4; i++) tone(i ? 79 : 86, t + i * step, .08);
      item[1].forEach(offset => tone(65, t + (4 + offset) * step, .18));
    } else {
      item[1].forEach((n,i) => tone(root+n, t + (mode.value === 'chord' ? 0 : i * step), .92));
    }
  }
  function answer(item, button) {
    if (answered) {
      if (enable()) listen(item);
      return;
    }
    answered = true;
    const s = stats(), right = item === question;
    s.total++;
    s.correct += Number(right);
    s.streak = right ? s.streak + 1 : 0;
    if (right && s.streak % 3 === 0) s.size = Math.min(drills[mode.value].length, s.size + 1);
    if (!right) s.size = Math.max(2, s.size - 1);
    save();
    score();
    if (!right) button.dataset.result = 'miss';
    get('answers').children[drills[mode.value].indexOf(question)].dataset.result = 'hit';
    get('feedback').textContent = (right ? 'Correct! ' : 'You heard ') + question[0] + '. ' + question[2] + ' Tap any answer to compare.';
    get('play').disabled = false;
    get('play').textContent = '▶ Next example';
  }
  get('play').onclick = () => {
    if (!enable()) return;
    const items = drills[mode.value].slice(0, stats().size);
    question = items[Math.floor(Math.random() * items.length)];
    root = 58 + Math.floor(Math.random() * 8);
    answered = false;
    get('answers').replaceChildren(...items.map(item => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item[0];
      button.onclick = () => answer(item, button);
      return button;
    }));
    get('feedback').textContent = 'Choose what you heard. Replay as often as you need.';
    get('repeat').disabled = false;
    get('play').disabled = true;
    listen(question);
  };
  get('repeat').onclick = () => { if (enable()) listen(question); };
  mode.onchange = () => { get('play').disabled = false; reset(); };
  reset();

  const duration = get('duration');
  if (['5','15','30'].includes(saved.minutes)) duration.value = saved.minutes;
  let remaining, deadline, timer;
  function display() {
    const sec = Math.max(0, Math.ceil(remaining / 1000));
    get('time').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2,'0');
    const progress = 1 - remaining / (duration.value * 60000);
    get('return').hidden = remaining === duration.value * 60000;
    get('return').textContent = 'Practice · ' + get('time').textContent;
    const stage = progress < .2 ? 0 : progress < .6 ? 1 : progress < .8 ? 2 : progress < 1 ? 3 : 4;
    if (+get('task').dataset.stage === stage) return;
    get('task').dataset.stage = stage;
    get('task').textContent = [
      'Listen · Sing or clap an ear training example.',
      'Imitate · Find the pattern on your instrument and repeat it slowly.',
      'Read · Play one measure from the Songbook with a steady pulse.',
      'Create · Change the ending and play your variation twice.',
      'Practice complete. What sounded better the second time?'
    ][stage];
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    get('start').textContent = remaining ? 'Resume' : 'Start practice';
  }
  function restart() {
    pause();
    remaining = duration.value * 60000;
    get('start').textContent = 'Start practice';
    display();
  }
  duration.onchange = () => { saved.minutes = duration.value; save(); restart(); };
  get('reset').onclick = restart;
  get('start').onclick = () => {
    if (timer) return pause();
    if (!remaining) restart();
    deadline = Date.now() + remaining;
    get('start').textContent = 'Pause';
    timer = setInterval(() => {
      remaining = Math.max(0, deadline - Date.now());
      display();
      if (!remaining) { pause(); stopClick(); }
    }, 200);
  };
  restart();
  const panels = room.querySelectorAll('[data-room]');
  function show(id) {
    panels.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.room === id)));
    get('practice').hidden = id !== 'practice';
    get('ear').hidden = id !== 'ear';
    hush();
    stopClick();
  }
  panels.forEach(btn => btn.onclick = () => show(btn.dataset.room));
  window.addEventListener('pagehide', () => { hush(); stopClick(); if (timer) pause(); });
  new MutationObserver(() => {
    if (!room.closest('section').querySelector('.module-banner').classList.contains('open')) { hush(); stopClick(); if (timer) pause(); }
  }).observe(room.closest('section').querySelector('.module-banner'), { attributes:true, attributeFilter:['class'] });
})();

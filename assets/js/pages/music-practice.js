import {scale,names,performed,prompts,phrase,rhythmError,inputs} from './ear-studio.mjs';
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
    playback++;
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
    progression: [
      ['I–V–I',[0,7,0],'The dominant resolves to home.'],
      ['I–IV–V',[0,5,7],'The dominant leaves tension at the end.'],
      ['I–IV–I',[0,5,0],'The subdominant returns directly home.'],
      ['I–V–vi',[0,7,9],'The minor vi replaces the expected I.']
    ],
    timbre: [
      ['Flute','flute/60','Listen for air around the sustained pitch.'],
      ['Piano','piano/63','A hammer starts the note and it fades.'],
      ['Violin','violin/60','Listen for the grain of the bow.'],
      ['Trumpet','trumpet/63','Listen for a bright, buzzing brass tone.'],
      ['Clarinet','clarinet/62','Listen for a rounded reed tone.']
    ],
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
  drills.tap = [...drills.rhythm,
    ['1 · rest · 3 & 4',[0,2,2.5,3],'Leave beat two silent.'],
    ['1 & · & 3 · 4',[0,.5,1.5,2,3],'Wait through beat two and enter on the offbeat.']
  ];
  let question, root, answered, step, exercise, entry=[], playback=0;
  const recordings = new Map();
  const stopInputs=inputs(get,()=>{hush();enable();return audio;},enter);
  async function sample(item) {
    const token=++playback;
    const path=item[1];
    try {
      if(!recordings.has(path)) {
        const response=await fetch('assets/audio/instruments/'+path+'.mp3');
        if(!response.ok) throw Error();
        recordings.set(path,await audio.decodeAudioData(await response.arrayBuffer()));
      }
      if(token!==playback) return;
      const source=audio.createBufferSource(), gain=audio.createGain();
      source.buffer=recordings.get(path);
      source.playbackRate.value=2**((60-Number(path.split('/')[1]))/12);
      const now=audio.currentTime;
      gain.gain.setValueAtTime(.65,now);
      gain.gain.setTargetAtTime(0,now+1,.05);
      source.connect(gain).connect(audio.destination);
      voices.add(source);
      source.onended=()=>{voices.delete(source);gain.disconnect();};
      source.start();
      source.stop(now+1.3);
    } catch {
      if(token===playback) get('feedback').textContent='Recording unavailable. Replay to retry or choose another activity.';
    }
  }
  const mode = get('mode');
  if (Object.hasOwn(drills, saved.mode)) mode.value = saved.mode;
  const stats = () => saved[mode.value] ||= { correct: 0, total: 0, streak: 0, size: 2 };
  function score() {
    const s = stats();
    const recent=s.recent || [];
    get('review').hidden=!recent.length;
    get('review').dataset.reviewDrill=mode.value;
    get('recent').textContent=recent.length ? 'Last '+recent.length+' attempts · '+recent.filter(Boolean).length+' correct'+
      (recent.length===5 && recent.filter(Boolean).length>=4 ? ' · Try without replay, then review your Skill map.' : '') : '';
    get('score').textContent = s.correct + ' / ' + s.total + ' correct  ·  ' + s.streak + ' in a row';
  }
  function reset() {
    hush();
    stopInputs();
    get('response').hidden=true;
    get('keys').replaceChildren();
    question = null;
    get('answers').replaceChildren();
    get('feedback').textContent = ({
      ...prompts,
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
  function listen(item, reveal=false) {
    stopClick();
    hush();
    const t = audio.currentTime + .04;
    const kind=mode.value;
    if(kind==='timbre') return sample(item);
    if(kind==='match') {
      tone(60,t,step*.8);
      tone(60+item[1][0],t+step,step*.9);
    } else if(kind==='progression') {
      item[1].forEach((n,i)=>{
        for(const offset of [0,n===9?3:4,7]) tone(root+n+offset,t+i*step*2,step*1.8);
      });
    } else if(kind==='rhythm' || kind==='tap') {
      for (let i = 0; i < 4; i++) tone(i ? 79 : 86, t + i * step, .08);
      item[1].forEach(offset => tone(65, t + (4 + offset) * step, Math.min(.18,step*.45)));
    } else {
      item[1].forEach((n,i) => {
        tone(root+n, t + (kind === 'chord' ? 0 : i * step), Math.min(.92,step*.92));
        if(kind==='missing' && !reveal && i!==exercise.gap)
          tone(root+n,t+(item[1].length+1+i)*step,step*.9);
      });
    }
  }
  function record(right) {
    answered=true;
    const s=stats();
    s.recent=[...(s.recent||[]),right].slice(-5);
    s.total++;
    s.correct += Number(right);
    s.streak = right ? s.streak + 1 : 0;
    if (right && s.streak % 3 === 0) s.size = Math.min(drills[mode.value]?.length || 6, s.size + 1);
    if (!right) s.size = Math.max(2, s.size - 1);
    save();
    score();
    get('play').disabled=false;
    get('play').textContent='▶ Next example';
  }
  function answer(item,button) {
    if(answered) { if(enable()) listen(item); return; }
    const right=item===question;
    record(right);
    if (!right) button.dataset.result = 'miss';
    get('answers').children[drills[mode.value].indexOf(question)].dataset.result = 'hit';
    get('feedback').textContent = (right ? 'Correct! ' : 'You heard ') + question[0] + '. ' + question[2] + ' Tap any answer to compare.';

  }
  const syllables=notes=>notes.map(n=>names[scale.indexOf(n)]).join(' · ');
  function slots() {
    const tap=mode.value==='tap';
    get('slots').textContent=tap ? entry.length+' taps' :
      exercise.answer.map((_,i)=>entry[i]===undefined?'__':names[scale.indexOf(entry[i])]).join('   ·   ');
    if(exercise) {
      const full=entry.length===exercise.answer.length;
      get('mic').disabled=get('midi').disabled=full;
      if(full) stopInputs();
    }
    get('check').disabled=answered || (tap ? entry.length<2 : entry.length!==exercise.answer.length);
    get('undo').disabled=answered || !entry.length;
  }
  function enter(note) {
    if(answered || !exercise || entry.length>=exercise.answer.length) return;
    if(!scale.includes(note)) {get('device').textContent='That pitch is outside C major. Try a white key.';return;}
    get('device').textContent='';
    entry.push(note);
    tone(60+note,audio.currentTime,.32);
    slots();
  }
  function perform() {
    const kind=mode.value, tap=kind==='tap';
    entry=[];
    root=60;
    exercise=tap ? null : phrase(kind,stats().size);
    if(exercise) question=['',exercise.notes];
    get('response').hidden=false;
    get('tap').hidden=!tap;
    get('tap').disabled=false;
    get('undo').textContent=tap?'Clear taps':'Undo';
    get('mic').hidden=tap || !navigator.mediaDevices?.getUserMedia;
    get('midi').hidden=tap || !navigator.requestMIDIAccess;
    get('keys').replaceChildren();
    if(!tap) scale.forEach((n,i)=>{
      const key=document.createElement('button');
      key.textContent=names[i];
      key.setAttribute('aria-label',names[i]+' · '+'CDEFGAB'[i]);
      key.onclick=()=>{stopInputs();enter(n);};
      get('keys').append(key);
    });
    slots();
    get('feedback').textContent=prompts[kind];
    if(kind==='missing') get('feedback').textContent+=' Gap at note '+(exercise.gap+1)+'.';
  }
  get('tap').onclick=()=>{
    if(answered || entry.length>=12) return;
    entry.push(audio.currentTime);
    tone(65,audio.currentTime,.09);
    slots();
  };
  get('undo').onclick=()=>{if(exercise) entry.pop(); else entry=[]; slots();};
  get('check').onclick=()=>{
    if(answered) return;
    stopInputs();
    const error=exercise ? 0 : rhythmError(entry,question[1],step);
    const right=exercise ? exercise.answer.every((n,i)=>entry[i]===n) : error<=Math.min(.18,step*.28);
    record(right);
    slots();
    get('tap').disabled=true;
    get('mic').hidden=get('midi').hidden=true;
    for(const key of get('keys').children) key.disabled=true;
    const detail=exercise ? 'Phrase · '+syllables(exercise.notes)+
      (mode.value==='missing'?'  /  Missing · '+syllables(exercise.answer):'') :
      question[0]+(Number.isFinite(error)?' · Largest timing difference '+Math.round(error*1000)+' ms':
      ' · Expected '+question[1].length+' taps.');
    get('feedback').textContent=(right?'Correct! ':'Listen again. ')+detail;
    listen(question,true);
  };
  get('play').onclick = () => {
    if (!enable()) return;
    stopInputs();
    step=60/+bpm.value;
    const items = drills[mode.value]?.slice(0,stats().size) || [];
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
    if(performed.includes(mode.value)) {
      get('answers').replaceChildren();
      perform();
    }
    get('repeat').disabled = false;
    get('play').disabled = true;
    listen(question);
  };
  get('repeat').onclick = () => { if (enable()) { stopInputs(); listen(question,answered); } };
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
    stopInputs();
    get('ear').hidden = id !== 'ear';
    hush();
    stopClick();
  }
  panels.forEach(btn => btn.onclick = () => show(btn.dataset.room));
  window.addEventListener('pagehide', () => { stopInputs(); hush(); stopClick(); if (timer) pause(); });
  room.addEventListener('click',event=>{
    if(event.target.closest('[data-music-progress]')) {stopInputs();hush();stopClick();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopInputs();hush();stopClick();}});
  new MutationObserver(() => {
    if (!room.closest('section').querySelector('.module-banner').classList.contains('open')) { stopInputs(); hush(); stopClick(); if (timer) pause(); }
  }).observe(room.closest('section').querySelector('.module-banner'), { attributes:true, attributeFilter:['class'] });
})();

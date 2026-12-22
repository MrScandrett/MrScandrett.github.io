// The trainer's ear room: write down what you hear, name chords and intervals, and sing into the microphone.
// ear-gen.js writes and checks every exercise. Sound from the microphone is measured here and never recorded or sent.
(() => {
  'use strict';
  const $ = id => document.getElementById('er' + id);
  const lab = $('Lab'), set = $('Set'), G = window.EarGen, NAMES = 'classroomos:ear-names:v1';
  G.SETS.forEach((s, i) => {
    let box = [...set.children].find(g => g.label === s.group);
    if (!box) { box = document.createElement('optgroup'); box.label = s.group; set.append(box); }
    box.append(new Option(s.title, i));
  });
  try { $('Names').value = localStorage.getItem(NAMES) || 'movable'; } catch { /* private browsing */ }
  if (!$('Names').value) $('Names').value = 'movable';
  let piece = null, stage = '', entry = [], wrong = new Set(), at = 0, heard = false, scored = false, done = false, held = [0, 0];
  let voices = [], playing = 0, timer = 0, ear = null, mic = null, singing = null;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const say = (text, tone = '') => { $('Result').textContent = text; $('Result').className = tone; };
  const system = () => $('Names').value, label = step => G.name(piece, step, system());

  /* ---------- Sound ---------- */
  function hush() {
    playing++;
    clearTimeout(timer);
    const now = window.AudioKit?.peek?.()?.currentTime || 0;
    for (const v of voices.splice(0)) try { v.kill ? v.kill(now) : v.stop(now); } catch { /* already over */ }
  }
  async function play(notes) {
    const ctx = window.AudioKit?.context();
    if (!ctx || !window.MusicSynth) { say('Audio is unavailable in this browser.'); return false; }
    hush();
    const mine = playing, tones = notes.filter(n => !n.click);
    // Held notes need a voice that keeps sounding, so a half note and a quarter note differ.
    const instrument = piece.style === 'rhythm' ? 'clarinet' : 'piano';
    await window.MusicSynth.prepare?.(ctx, [{ instrument, pitches: tones.map(n => n.midi) }]);
    if (mine !== playing || !lab.open) return false;
    const start = ctx.currentTime + .08;
    for (const n of notes) {
      const v = n.click ? window.AudioKit.click({ at: start + n.at, accent: n.accent, level: .5 })
        : window.AudioKit.note({ instrument, midi: n.midi, delay: n.at + .08, duration: n.length, velocity: n.velocity });
      if (v) voices.push(v);
    }
    const end = Math.max(...notes.map(n => n.at + (n.length || 0)));
    return new Promise(finish => { timer = setTimeout(() => finish(mine === playing), end * 1000 + 250); });
  }

  /* ---------- An exercise ---------- */
  function start() {
    hush(); stopMic();
    piece = G.make(+set.value);
    heard = scored = done = false;
    held = [0, 0];
    say('');
    $('Help').textContent = piece.tip;
    stage = piece.kind !== 'write' ? piece.kind : piece.bars ? 'rhythm' : 'notes';
    begin();
  }
  function begin() {
    entry = stage === 'notes' ? piece.target.slice(0, piece.given) : [];
    wrong = new Set();
    at = entry.length;
    const melody = piece.style === 'melody', writing = piece.kind === 'write';
    $('NamesBox').hidden = !(melody || stage === 'sing');
    $('Prompt').textContent = stage === 'rhythm' ? (piece.style === 'melody' ? 'First, write the rhythm.' : 'Write the rhythm you hear.')
      : stage === 'notes' ? (melody ? 'In ' + G.keyName(piece) + '. Write the tune you hear. The first note is given.' : 'In ' + G.keyName(piece) + '. Name each chord. The first is given.')
      : stage === 'choose' ? piece.prompt
      : { match: 'Listen to each note, then sing it.', echo: 'Listen to the whole tune, then sing it one note at a time.', inside: 'You hear Do. Sing each note before you hear it.' }[piece.style];
    $('Play').textContent = '▶ Listen';
    $('Play').hidden = stage === 'sing';
    $('Home').hidden = !(melody || stage === 'sing');
    $('Home').textContent = 'Hear ' + (piece.minor ? 'La' : 'Do');
    $('Mine').hidden = $('Check').hidden = $('Undo').hidden = $('Show').hidden = !writing;
    $('Sing').hidden = stage !== 'sing';
    $('Sing').textContent = '🎤 Start singing';
    $('Meter').hidden = true;
    $('Privacy').hidden = stage !== 'sing';
    $('New').textContent = stage === 'choose' ? 'Next question' : 'New one';
    draw(); buttons(); sync(); clear();
  }
  function draw() {
    const box = $('Score');
    box.hidden = false;
    if (stage === 'rhythm') {
      box.innerHTML = G.rhythmSvg(piece, entry.join(''), { width: Math.min(632, Math.max(300, box.clientWidth || 632)) });
    } else if (piece.style === 'chords' || (piece.style === 'cadence' && done)) {
      box.replaceChildren(el('ol', { className: 'er-chords' }, ...piece.target.map((id, i) => {
        const shown = done ? id : entry[i], li = el('li', { textContent: shown ?? '?' });
        li.className = [i === at && !done ? 'is-now' : '', wrong.has(i) ? 'is-wrong' : '', shown ? '' : 'is-empty'].join(' ');
        return li;
      })));
    } else if (piece.target && piece.style !== 'cadence') {
      const names = new Map(), marks = new Map(), inside = piece.style === 'inside', sing = stage === 'sing';
      // Singing from the page needs the notes; singing back what you heard must not show them.
      const steps = piece.target.map((s, i) => done || (sing && (inside || i < at)) ? s : sing ? undefined : entry[i]);
      steps.forEach((s, i) => { if (s !== undefined && (!sing || inside || done || i < at)) names.set(i, label(s)); });
      wrong.forEach(i => marks.set(i, 'bad'));
      if (sing) singing?.results.forEach((ok, i) => marks.set(i, ok ? 'good' : 'bad'));
      box.innerHTML = G.staff(piece, steps, { names, marks, at: done || at >= piece.target.length ? null : at });
      const svg = box.firstElementChild, arrow = svg.querySelector('.nt-arrow');
      if (arrow && box.scrollWidth > box.clientWidth) box.scrollLeft = arrow.dataset.x / svg.viewBox.baseVal.width * svg.clientWidth - box.clientWidth / 2;
    } else if (piece.notes) box.innerHTML = window.NotationGen.svg({ key: piece.key, notes: piece.notes }, { at: 0 });
    else box.hidden = true;
    clear();
  }
  // On a short screen the buttons float over the music: scroll until the whole answer is clear of them.
  function clear() {
    const covered = $('Score').getBoundingClientRect().bottom - $('Answers').parentElement.getBoundingClientRect().top;
    if (!$('Score').hidden && covered > 0) lab.scrollTop += covered + 4;
  }
  function buttons() {
    const box = $('Answers');
    if (stage === 'rhythm') {
      box.className = 'is-values';
      box.replaceChildren(...G.valuesFor(piece).map(k => {
        const b = el('button', { type: 'button', ariaLabel: G.rhythmText(k), onclick: () => put(k) });
        b.innerHTML = picture(k);
        b.append(el('small', { textContent: G.rhythmText(k) }));
        b.dataset.answer = k;
        return b;
      }));
    } else if (stage === 'notes') {
      box.className = piece.style === 'melody' ? 'is-steps' : 'is-choices';
      box.replaceChildren(...piece.choices.map(c => {
        const b = el('button', { type: 'button', onclick: () => put(c) }), melody = piece.style === 'melody';
        b.append(el('strong', { textContent: melody ? label(c) : c }));
        if (melody) b.append(el('small', { textContent: G.name(piece, c, system() === 'letters' ? 'movable' : 'letters') }));
        b.dataset.answer = c;
        return b;
      }));
    } else if (stage === 'choose') {
      box.className = 'is-choices';
      box.replaceChildren(...piece.choices.map(c => {
        const b = el('button', { type: 'button' }, el('strong', { textContent: c.label }), ...(c.sub ? [el('small', { textContent: c.sub })] : []));
        b.dataset.answer = c.id;
        b.onclick = () => choose(c, b);
        return b;
      }));
    } else box.replaceChildren();
  }
  function picture(key) {
    const N = window.MusicNotation, rest = { r: 'restQuarter', x: 'rest8' }[key], beats = { q: 1, h: 2, H: 3, d: 1.5, e: .5 }[key];
    return '<svg viewBox="0 0 50 66" aria-hidden="true">' + (rest ? N.glyph(rest, 17, 36, 15) : N.note(23, 54, 14, beats, 'dH'.includes(key), true, '', false)) + '</svg>';
  }
  function sync() {
    if (piece.kind !== 'write') return;
    const full = stage === 'rhythm' ? G.room(piece, entry.join('')) === 0 : entry.filter(x => x !== undefined).length === piece.target.length;
    $('Check').disabled = !full || done || wrong.size > 0;
    $('Mine').disabled = !full;
    $('Undo').disabled = done || entry.length <= (stage === 'notes' ? piece.given : 0);
    $('Show').hidden = done || !scored;
    $('Answers').querySelectorAll('button').forEach(b => {
      b.disabled = done || (stage === 'rhythm' ? !G.fits(piece, entry.join(''), b.dataset.answer) : at >= piece.target.length);
    });
  }

  /* ---------- Writing it down ---------- */
  function put(value) {
    if (done) return;
    if (!heard) { say('Press Listen first.'); return; }
    say('');
    if (stage === 'rhythm') entry.push(value);
    else {
      entry[at] = value;
      wrong.delete(at);
      // On to the next place that still needs a note: a red one, or the first empty one.
      at = wrong.size ? Math.min(...wrong) : entry.length;
      if (piece.style === 'melody') play([{ midi: G.midi(piece, value), at: 0, length: .6, velocity: .55 }]);
    }
    draw(); sync();
    if (!$('Check').disabled) { say('Hear yours, or check it.'); $('Check').focus({ preventScroll: true }); }
  }
  const record = (hits, total) => window.SheetMusicTrainer?.recordActivity('hear', hits, total, ['hear:' + piece.set]);
  function check() {
    const rhythm = stage === 'rhythm', r = rhythm ? G.checkRhythm(piece, entry.join('')) : G.check(piece, entry);
    if (!scored) {
      scored = true;
      held = [held[0] + r.hits, held[1] + r.total];
      // A tune with a rhythm is one exercise in two parts, saved once.
      if (!(rhythm && piece.style === 'melody')) record(...held);
    }
    if (r.ok) return rhythm && piece.style === 'melody' ? tuneNext() : finish(praise(r));
    if (rhythm) {
      entry.length = r.keep;
      const beat = r.wrong % 4 + 1, bar = Math.floor(r.wrong / 4) + 1;
      say(r.hits + ' of ' + r.total + ' beats are right. Listen again from beat ' + beat + (piece.bars.length > 1 ? ' of bar ' + bar : '') + '.', 'is-wrong');
    } else {
      wrong = new Set(r.right.map((ok, i) => ok ? -1 : i).filter(i => i >= 0));
      at = Math.min(...wrong);
      say(r.hits + ' of ' + r.total + ' are right. ' + nudge(), 'is-wrong');
    }
    draw(); sync();
  }
  function nudge() {
    if (piece.style === 'chords') return 'Listen to the lowest note, and fix the red ones.';
    const gap = piece.target[at] - piece.target[at - 1];
    return 'Note ' + (at + 1) + ' is ' + (gap ? (Math.abs(gap) === 1 ? 'a step ' : Math.abs(gap) === 2 ? 'a skip ' : 'a leap ') + (gap > 0 ? 'up from' : 'down from') : 'the same as') + ' the one before.';
  }
  const praise = r => held[0] === held[1] ? 'All right the first time!' : 'That’s it. ' + (r ? held[0] + ' of ' + held[1] + ' were right the first time.' : '');
  function tuneNext() {
    stage = 'notes';
    scored = false;
    begin();
    say('That’s the rhythm. Now listen for the notes.', 'is-right');
  }
  function finish(text, tone = 'is-right') {
    done = true;
    wrong = new Set();
    draw(); sync();
    if (piece.style === 'melody' && system() !== 'letters') text += ' In letters: ' + piece.target.map(s => G.name(piece, s, 'letters')).join(' ') + '.';
    say(text, tone);
    $('New').focus({ preventScroll: true });
  }
  function choose(c, button) {
    if (done) return;
    if (!heard && !piece.quiet) { say('Press Listen first.'); return; }
    const right = c.id === piece.correct;
    if (!scored) record(Number(right), 1);
    scored = true;
    button.classList.add(right ? 'nt-right' : 'nt-wrong');
    if (!right) { button.disabled = true; say('Not that one. Listen again.', 'is-wrong'); return; }
    done = true;
    $('Answers').querySelectorAll('button').forEach(b => { b.disabled = b !== button; });
    draw();
    say('Correct. ' + piece.why, 'is-right');
    $('New').focus({ preventScroll: true });
  }

  /* ---------- Singing ---------- */
  function stopMic() {
    ear = null; singing = null;
    if (mic) { mic.stop(); mic = null; window.AudioKit?.setSessionType?.('playback'); }
    $('Meter').hidden = true;
  }
  async function sing() {
    if (mic) { stopMic(); hush(); at = 0; $('Sing').textContent = '🎤 Start singing'; draw(); say('Stopped. The microphone is off.'); return; }
    const ctx = window.AudioKit?.context(), P = window.FakeBookPitch, mine = piece;
    if (!ctx || !P) { say('Audio is unavailable in this browser.'); return; }
    window.AudioKit.setSessionType?.('play-and-record');
    const listener = mic = P.createListener(ctx, frame => { if (ear && mic === listener) hear(frame); });
    $('Sing').textContent = 'Stop';
    say('Turning on the microphone…');
    try { await listener.start(); } catch {
      if (mic === listener) stopMic();
      $('Sing').textContent = '🎤 Start singing';
      say('The microphone is off or blocked, so singing can’t be checked here. Allow it in the browser, or press Hear Do and check yourself against an instrument.', 'is-wrong');
      return;
    }
    if (mic !== listener || mine !== piece) { listener.stop(); return; }
    singing = { results: [], before: null };
    at = 0; done = false;
    draw();
    if (piece.style !== 'match' && !await playThen(piece.style === 'echo' ? G.performance(piece) : G.homeSound(piece))) return;
    nextNote();
  }
  // Plays with the microphone's ear shut, so the speakers aren't graded.
  async function playThen(notes) {
    const mine = singing;
    ear = null;
    say('Listen…');
    return await play(notes) && mine === singing && Boolean(mine);
  }
  async function nextNote() {
    const step = piece.target[at], target = G.midi(piece, step);
    draw();
    if (piece.style === 'match' && !await playThen([{ midi: target, at: 0, length: 1.2, velocity: .7 }])) return;
    say(piece.style === 'inside' ? 'Now sing ' + label(step) + ' and hold it.' : 'Now you. Sing it and hold it.');
    $('Meter').hidden = false;
    needle(null);
    clear();
    ear = G.listenFor(target, { ignore: singing.before });
  }
  function needle(cents) {
    $('Needle').hidden = cents === null;
    if (cents !== null) $('Needle').style.left = 50 + Math.max(-48, Math.min(48, cents / 6)) + '%';
  }
  async function hear(frame) {
    const r = ear.feed(frame);
    needle(r.cents);
    if (r.state === 'wrong') say(r.cents < 0 ? 'A little higher.' : 'A little lower.', 'is-wrong');
    if (r.state !== 'right') return;
    const step = piece.target[at], midi = G.midi(piece, step);
    singing.results.push(ear.first);
    singing.before = midi;
    ear = null;
    at++;
    say('Yes, that’s ' + label(step) + '.', 'is-right');
    draw();
    const mine = singing;
    // Audiation is checked by hearing the note only after singing it.
    if (piece.style === 'inside') { if (!await play([{ midi, at: 0, length: .8, velocity: .6 }]) || mine !== singing) return; }
    else await new Promise(next => setTimeout(next, 450));
    if (mine !== singing || !mine) return;
    if (at < piece.target.length) return nextNote();
    const results = mine.results, hits = results.filter(Boolean).length;
    if (!scored) record(hits, results.length);
    scored = done = true;
    draw();
    stopMic();
    $('Sing').textContent = '🎤 Sing it again';
    say(hits + ' of ' + results.length + ' in tune on the first try. The microphone is off.', hits === results.length ? 'is-right' : '');
    $('New').focus({ preventScroll: true });
  }

  /* ---------- Wiring ---------- */
  $('Play').onclick = async () => {
    const mine = piece;
    heard = true;                       // answering while it plays is fine
    say(done ? $('Result').textContent : 'Listening…', done ? $('Result').className : '');
    const text = $('Result').textContent;
    if (await play(G.performance(piece)) && mine === piece && $('Result').textContent === text && !done) say(piece.kind === 'choose' ? 'What did you hear?' : '');
  };
  $('Home').onclick = async () => {
    if (mic && !ear) return;            // something is already playing
    const waiting = ear, mine = singing;
    ear = null;
    if (await play(G.homeSound(piece)) && waiting && mine === singing) ear = waiting;
  };
  $('Mine').onclick = () => {
    const bars = stage === 'rhythm' ? G.split(piece, entry.join('')) : piece.bars;
    play(stage === 'rhythm' ? G.performance({ ...piece, style: 'rhythm' }, { bars }) : G.performance(piece, { answer: done ? piece.target : entry, bars, bare: piece.style === 'melody' }));
  };
  $('Check').onclick = check;
  $('Undo').onclick = () => {
    entry.pop();
    if (stage === 'notes') { wrong = new Set([...wrong].filter(i => i < entry.length)); at = wrong.size ? Math.min(...wrong) : entry.length; }
    say(''); draw(); sync();
  };
  $('Show').onclick = () => {
    if (stage === 'rhythm') { entry = [...piece.bars.join('')]; if (piece.style === 'melody') return tuneNext(); }
    else entry = [...piece.target];
    finish('Here it is. Listen again while you follow along.', '');
  };
  $('Sing').onclick = sing;
  $('Names').onchange = () => {
    try { localStorage.setItem(NAMES, system()); } catch { /* kept for this visit */ }
    draw(); buttons(); sync();
  };
  set.onchange = $('New').onclick = start;
  let linkedLevel;
  function open(which) {
    const level = window.SheetMusicTrainer?.sessionSettings().level ?? 0;
    if (which !== undefined) set.value = String(which);
    else if (level !== linkedLevel) set.value = String([0,0,1,2,12,13][level]);
    linkedLevel = level;
    if (!lab.open) lab.showModal();
    start();
  }
  window.EarRoom = { open };
  $('Open').onclick = () => open();
  lab.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const hit = e.key === 'Backspace' ? $('Undo') : /^[1-8]$/.test(e.key) && $('Answers').children[e.key - 1];
    if (!hit || hit.disabled || hit.hidden) return;
    e.preventDefault();
    hit.click();
  });
  const leave = () => { hush(); stopMic(); $('Sing').textContent = '🎤 Start singing'; };
  lab.onclose = leave;
  document.addEventListener('visibilitychange', () => { if (document.hidden && lab.open) leave(); });
})();

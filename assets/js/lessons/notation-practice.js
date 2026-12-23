// The trainer's notation room: read whole lines, and work out signs in context. notation-gen.js writes and draws them.
(() => {
  'use strict';
  const $ = id => document.getElementById('nt' + id);
  const lab = $('Lab'), set = $('Set'), G = window.NotationGen;
  const PACES = [20, 30];               // notes a minute that a skill can ask for
  G.SETS.forEach((s, i) => {
    let box = [...set.children].find(g => g.label === s.group);
    if (!box) { box = document.createElement('optgroup'); box.label = s.group; set.append(box); }
    box.append(new Option(s.title, i));
  });
  let piece = null, at = 0, marks = null, names = null, seconds = [], since = 0, helped = false, done = false, attempted = false;
  let voices = [], playing = 0;

  /* ---------- Sound ---------- */
  function hush() {
    playing++;
    const now = window.AudioKit?.peek?.()?.currentTime || 0;
    for (const v of voices.splice(0)) try { v.kill(now); } catch { /* already over */ }
  }
  async function play(notes) {
    const ctx = window.AudioKit?.context();
    if (!ctx || !window.MusicSynth) { say('Audio is unavailable in this browser.'); return false; }
    hush();
    const mine = playing;
    await window.MusicSynth.prepare?.(ctx, [{ instrument: 'piano', pitches: notes.map(n => n.midi) }]);
    if (mine !== playing || !lab.open) return false;
    for (const n of notes) {
      const v = window.AudioKit.note({ instrument: 'piano', midi: n.midi, delay: n.at + .05, duration: n.length, velocity: n.velocity });
      if (v) voices.push(v);
    }
    return true;
  }
  const say = (text, tone = '') => { $('Result').textContent = text; $('Result').className = tone; };

  /* ---------- An exercise ---------- */
  function start() {
    hush();
    piece = G.make(+set.value);
    at = 0; marks = new Map(); names = new Map(); seconds = [];
    helped = done = attempted = false;
    since = 0;
    delete $('Play').dataset.heard;
    say('');
    $('Help').textContent = G.SETS[piece.set].tip;
    const reading = piece.kind === 'read';
    $('Prompt').textContent = reading ? 'Name each note at the arrow.' : piece.prompt;
    $('New').textContent = reading ? 'New line' : 'Next question';
    $('Hint').hidden = !reading;
    // A question about a sign you can't hear yet shouldn't be given away by the Listen button.
    $('Play').hidden = !reading && piece.form !== 'hear';
    $('Play').textContent = reading ? 'Hear the line' : 'Listen';
    draw();
    answers();
    clear();
  }
  // On a short screen the answer buttons float over the music: scroll until the whole staff is clear of them.
  function clear() {
    const covered = $('Score').getBoundingClientRect().bottom - $('Answers').parentElement.getBoundingClientRect().top;
    if (piece.kind === 'read' && covered > 0) lab.scrollTop += covered + 4;
  }
  function draw() {
    const reading = piece.kind === 'read', show = reading || piece.picture !== null || (done && piece.notes);
    $('Score').hidden = !show;
    if (show) $('Score').innerHTML = G.svg(piece, { at: reading ? (done ? null : at) : piece.target, marks, names, sign: piece.sign });
    // On a phone the line is wider than the screen: keep the arrow in the middle.
    const box = $('Score'), svg = box.firstElementChild, arrow = svg?.querySelector('.nt-arrow');
    if (arrow && box.scrollWidth > box.clientWidth) box.scrollLeft = arrow.dataset.x / svg.viewBox.baseVal.width * svg.clientWidth - box.clientWidth / 2;
    clear();
  }
  function answers() {
    const reading = piece.kind === 'read';
    const list = reading ? G.answers(piece.set).map(label => ({ id: label, label })) : piece.choices;
    $('Answers').className = !reading ? 'is-choices' : list.length > 5 ? 'is-letters' : 'is-choices is-landmarks';
    $('Answers').replaceChildren(...list.map(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.answer = c.id;
      if (c.sign) { b.innerHTML = G.signSvg(c.sign); b.append(Object.assign(document.createElement('span'), { textContent: c.label })); }
      else b.textContent = c.label;
      b.onclick = () => reply(c.id, b);
      return b;
    }));
  }
  function reply(id, button) {
    if (done) return;
    if (piece.kind === 'read') return readNote(id);
    if (piece.form === 'hear' && !attempted && !$('Play').dataset.heard) { say('Press Listen first.'); return; }
    const right = id === piece.correct;
    if (!attempted) record('mark', Number(right), 1, ['mark:' + piece.set]);
    attempted = true;
    button.className = right ? 'nt-right' : 'nt-wrong';
    if (!right) { button.disabled = true; say('Not that one. ' + (piece.form === 'hear' ? 'Listen again.' : 'Try again.'), 'is-wrong'); return; }
    done = true;
    say('Correct. ' + piece.why, 'is-right');
    if (piece.notes) { draw(); $('Play').hidden = false; }
    $('Answers').querySelectorAll('button').forEach(b => { b.disabled = b !== button; });
    $('New').focus({ preventScroll: true });
  }
  function readNote(id) {
    const now = performance.now(), right = id === G.answer(piece, at);
    if (!right) {
      helped = true;
      marks.set(at, 'bad');
      say('Not ' + id + '. ' + G.clue(piece, at), 'is-wrong');
      return draw();
    }
    if (!marks.has(at)) marks.set(at, helped ? 'bad' : 'good');
    names.set(at, G.answers(piece.set).length > 5 ? id : G.letter(piece.notes[at].d));
    // The first note waits for the reader, so the clock starts when it is answered.
    seconds.push(since ? (now - since) / 1000 : 0);
    since = now;
    helped = false;
    at++;
    say('');
    if (at === piece.notes.length) finish();
    draw();
  }
  function finish() {
    done = true;
    const total = piece.notes.length, clean = [...marks.values()].filter(m => m === 'good').length;
    const time = seconds.reduce((a, b) => a + b, 0), pace = Math.round(60 * (total - 1) / Math.max(.1, time));
    $('Hint').hidden = true;
    record('read', clean, total, ['read:' + piece.set]);
    // A paced skill counts each note that was both right first time and quick enough.
    for (const p of PACES) store('read:' + piece.set + ':' + p, seconds.filter((s, i) => marks.get(i) === 'good' && s <= 60 / p).length, total);
    say(clean + ' of ' + total + ' right the first time, at ' + pace + ' notes a minute. ' +
      (clean === total ? 'Clean line.' : 'The red notes are the ones to look at again.'), clean === total ? 'is-right' : '');
    $('New').focus({ preventScroll: true });
  }
  const store = (round, hits, total) => window.SheetMusicTrainer?.recordRound(round, hits, total);
  const record = (kind, hits, total, rounds) => window.SheetMusicTrainer?.recordActivity(kind, hits, total, rounds);

  /* ---------- One question for the placement check ---------- */
  function question(which) {
    let p = G.make(which);
    // Nothing to listen to in the check, and every question needs a staff to look at.
    while (p.kind === 'mark' && !p.key && p.form && p.form !== 'means') p = G.make(which);
    if (p.kind === 'mark') return { prompt: p.prompt, svg: G.svg(p, { at: p.target, sign: p.sign }), choices: p.choices.map(({ id, label }) => ({ id, label })), correct: p.correct };
    const i = Math.floor(Math.random() * p.notes.length), right = G.answer(p, i);
    const near = G.answers(which), spot = near.indexOf(right);
    const picks = near.length > 5 ? [0, 1, 6, 2].map(k => near[(spot + k) % 7]) : [0, 1, 2, 3].map(k => near[(spot + k) % near.length]);
    return { prompt: 'Which note is under the arrow?', svg: G.svg(p, { at: i }), choices: near.filter(n => picks.includes(n)).map(n => ({ id: n, label: n })), correct: right };
  }

  /* ---------- Wiring ---------- */
  let linkedLevel;
  function show(which) {
    const level = window.SheetMusicTrainer?.sessionSettings().level ?? 0;
    if (which !== undefined) set.value = String(which);
    else if (level !== linkedLevel) set.value = String([2,2,4,9,9,7][level]);
    linkedLevel = level;
    if (!lab.open) lab.showModal();
    start();
  }
  window.NotationPractice = { question, open: show };
  $('Open').onclick = () => show();
  set.onchange = $('New').onclick = start;
  $('Hint').onclick = () => {
    if (done) return;
    helped = true;                      // a note named after a hint isn't a first try
    say(G.clue(piece, at));
    clear();
  };
  $('Play').onclick = async () => {
    const mine = piece, button = $('Play');
    if (await play(G.performance(piece)) && mine === piece) button.dataset.heard = 'true';
  };
  lab.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const buttons = [...$('Answers').children], key = e.key.toUpperCase();
    const hit = buttons.find(b => b.dataset.answer === key) || (/^[1-7]$/.test(key) && buttons[key - 1]);
    if (!hit || hit.disabled) return;
    e.preventDefault();
    hit.click();
  });
  lab.onclose = hush;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
})();

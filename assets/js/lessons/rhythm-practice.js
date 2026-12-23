// The trainer's rhythm room: tap along, dictation and finish-the-bar. rhythm-gen.js writes and draws the music.
(() => {
  'use strict';
  const $ = id => document.getElementById('rh' + id);
  const lab = $('Lab'), mode = $('Mode'), set = $('Set'), length = $('Bars'), G = window.RhythmGen;
  const LONG = [4, 8];                  // rounds this long also count toward skills that ask for the length
  G.SETS.forEach((s, i) => {
    let box = [...set.children].find(g => g.label === s.group);
    if (!box) { box = document.createElement('optgroup'); box.label = s.group; set.append(box); }
    box.append(new Option(s.title, i));
  });
  let piece = null, whole = null, gap = null, options = [], marks = null;
  let run = null, solved = false, heard = false, attempted = false;
  const seen = [];
  const group = () => G.SETS[+set.value];
  const hands = () => piece.voices.length > 1;

  /* ---------- Setting up an exercise ---------- */
  function compose() {
    for (let i = 0; i < 20; i++) {
      piece = whole = G.fresh(+set.value, { bars: +length.value }, seen);
      gap = mode.value === 'fill' ? G.gap(piece) : null;
      if (mode.value !== 'fill' || gap) break;
    }
    seen.push(G.written(piece));
    if (seen.length > 12) seen.shift();
    options = mode.value === 'ear' ? shuffle([piece, ...G.lookalikes(piece)]) : gap ? shuffle(gap.options) : [];
  }
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const width = () => Math.min(760, $('Score').clientWidth || 632);
  const engrave = (p, more) => G.svg(p, { width: width(), ...more });
  function draw() {
    const hidden = mode.value === 'ear' && !solved;
    $('Score').innerHTML = hidden ? '' :
      engrave(piece, { blank: gap && !solved ? gap.target : null, counts: $('Counts').checked && !(gap && !solved), marks, cursor: true });
  }
  function reset(next = true) {
    stop();
    // Two-hand rhythms are for tapping; the other exercises have nothing to ask about them.
    if (group().poly) mode.value = 'tap';
    for (const o of mode.options) o.disabled = Boolean(group().poly) && o.value !== 'tap';
    if (next || !piece) compose();
    solved = heard = attempted = false;
    marks = null;
    $('Unit').textContent = piece.unit === 18 ? 'Dotted ♩ BPM' : '♩ BPM';
    $('Result').textContent = '';
    $('Timing').replaceChildren();
    $('Help').textContent = ({ tap: 'After the count-in, tap each new attack. ', ear: 'Listen, then choose the rhythm you heard. ',
      fill: 'Which note completes the bar? ' })[mode.value] + group().tip;
    draw();
    pulse(piece.bars[0]);
    const tapping = mode.value === 'tap';
    $('Pads').hidden = !tapping;
    $('Left').hidden = !hands();
    $('Pad').innerHTML = hands() ? 'Right hand<span class="rh-key"> · J</span>' : 'Tap here<span class="rh-key"> or press Space</span>';
    $('Play').hidden = mode.value === 'fill';
    $('Start').hidden = !tapping;
    $('Whole').hidden = piece === whole;
    choose();
  }
  function pulse(bar) {
    $('Pulse').innerHTML = bar.beats.map((_, i) => '<span>' + (i + 1) + '</span>').join('');
  }
  function choose() {
    const choices = $('Choices'), ear = mode.value === 'ear';
    choices.replaceChildren();
    if (mode.value === 'tap') return;
    for (const choice of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = ear ? engrave(choice) : G.NAMES[choice] + ' note';
      button.onclick = () => {
        if (run || solved) return;
        if (ear && !heard) { $('Result').textContent = 'Press Listen first.'; return; }
        const length = ear ? 0 : G.TICKS[choice];
        solved = ear ? choice === piece : length === gap.target.dur;
        if (!attempted) record(mode.value, Number(solved), 1);
        attempted = true;
        button.className = solved ? 'rh-right' : 'rh-wrong';
        $('Result').textContent = solved ? 'Correct. Listen again or try a new pattern.' : ear ?
          'Listen again. Compare where each sound starts.' :
          length < gap.target.dur ? 'Too short. Count the remaining time.' : 'Too long. Try a shorter note.';
        if (solved) {
          draw();
          $('Play').hidden = false;
          choices.replaceChildren();
        }
      };
      choices.append(button);
    }
  }
  // Practising one bar of a longer exercise is shown in the record but doesn't count as a round.
  function record(kind, hits, total) {
    const id = kind + ':' + piece.set;
    const rounds = piece !== whole ? [] : [id, ...LONG.filter(n => piece.bars.length >= n).map(n => id + ':' + n)];
    window.SheetMusicTrainer?.recordActivity(kind, hits, total, rounds);
  }

  /* ---------- Sound and tapping ---------- */
  const controls = () => lab.querySelectorAll('.rh-tools input,.rh-tools select,.rh-tools button,#rhPlay,#rhStart,#rhWhole,#rhChoices button,#rhTiming button');
  function stop() {
    if (run) {
      cancelAnimationFrame(run.frame);
      if (run.bus) run.bus.disconnect();
      run = null;
    }
    $('Stop').hidden = true;
    $('Pad').disabled = $('Left').disabled = true;
    controls().forEach(b => b.disabled = false);
    $('Cursor')?.setAttribute('visibility', 'hidden');
    $('Pulse').querySelectorAll('span').forEach(b => b.classList.remove('active'));
  }
  function tone(r, at, hz, length, volume) {
    const osc = r.ctx.createOscillator(), gain = r.ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + .005);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(r.bus);
    osc.start(at);
    osc.stop(at + length);
  }
  async function start(test) {
    if (run) return;
    const ctx = window.AudioKit.context();
    if (!ctx) { $('Result').textContent = 'Audio is unavailable in this browser.'; return; }
    const bpm = Math.min(140, Math.max(40, Math.round(+$('Tempo').value || 72)));
    $('Tempo').value = bpm;
    const tick = 60 / bpm / piece.unit;
    const r = run = { ctx, test, tick, taps: [] };
    $('Stop').hidden = false;
    controls().forEach(b => b.disabled = true);
    $('Timing').replaceChildren();
    if (marks) { marks = null; draw(); }
    $('Result').textContent = 'Preparing audio…';
    try { await ctx.resume(); } catch {
      if (run === r) { stop(); $('Result').textContent = 'Enable audio and try again.'; }
      return;
    }
    if (run !== r) return;
    r.bus = ctx.createGain();
    r.bus.connect(ctx.destination);
    // Speakers (Bluetooth most of all) play late. Judge taps and move the cursor by what is heard.
    r.lag = Math.min(.4, ctx.outputLatency || 0);
    const first = piece.bars[0];
    r.zero = ctx.currentTime + .12 + first.ticks * tick;
    const click = (at, strong) => tone(r, r.zero + at * tick, strong ? 1500 : 1000, .065, .16);
    first.beats.forEach((b, i) => click(b - first.ticks, !i));
    const clicks = $('Click').value;
    if (clicks !== 'off') for (const bar of piece.bars) bar.beats.forEach((b, i) => { if (!i || clicks === 'beats') click(bar.at + b, !i); });
    if (!test) for (const e of G.attacks(piece)) tone(r, r.zero + e.at * tick, e.voice ? 220 : 330, e.sound * tick * .95, .3);
    $('Pad').disabled = $('Left').disabled = !test;
    if (test) $('Pad').focus({ preventScroll: true });
    $('Result').textContent = 'Count in…';
    const plan = G.layout(piece, width());
    let shownBar = null, shownBeat = null, shownRow = null;
    function frame() {
      if (r !== run) return;
      const at = (ctx.currentTime - r.lag - r.zero) / tick;
      if (at >= piece.total) {
        stop();
        if (test) grade(r);
        else { heard = true; $('Result').textContent = mode.value === 'ear' && !solved ? 'Choose the rhythm you heard.' : 'Ready to repeat.'; }
        return;
      }
      const bar = at < 0 ? first : piece.bars.findLast(b => b.at <= at), inBar = at < 0 ? at + first.ticks : at - bar.at;
      const beat = bar.beats.findLastIndex(b => b <= inBar), key = at < 0 ? -1 : bar.index;
      if (key !== shownBar) {
        if (shownBar === -1 || (shownBar === null && key === 0)) $('Result').textContent = test ? 'Tap now' : 'Listen…';
        shownBar = key; shownBeat = null;
        pulse(bar);
      }
      if (beat !== shownBeat) {
        shownBeat = beat;
        $('Pulse').querySelectorAll('span').forEach((b, i) => b.classList.toggle('active', i === beat));
      }
      const cursor = $('Cursor'), spot = plan.position(Math.max(0, at));
      if (cursor) {
        if (at >= 0) {
          cursor.setAttribute('visibility', 'visible');
          cursor.setAttribute('transform', 'translate(' + spot.x + ' ' + (spot.row * plan.rowHeight + 14) + ')');
        }
        if (spot.row !== shownRow) { shownRow = spot.row; follow(cursor.ownerSVGElement, spot.row / plan.height * plan.rowHeight); }
      }
      r.frame = requestAnimationFrame(frame);
    }
    frame();
  }
  // Keep the line being played in view when a long exercise is taller than the dialog.
  function follow(svg, part) {
    if (lab.scrollHeight <= lab.clientHeight + 4) return;
    const box = svg.getBoundingClientRect(), top = lab.getBoundingClientRect().top;
    lab.scrollTo({ top: lab.scrollTop + box.top - top + box.height * part - 12,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function tap(voice = 0) {
    if (!run?.test || !run.zero) return;
    const time = run.ctx.currentTime - run.lag - run.zero;
    if (time < -.18 || time >= piece.total * run.tick) return;
    run.taps.push({ time, voice });
    $(voice ? 'Left' : 'Pad').animate?.([{ background: '#edaf4d' }, { background: '#175447' }], { duration: 140 });
  }

  /* ---------- Feedback ---------- */
  function grade(r) {
    marks = new Map();
    const bars = piece.bars.map(() => ({ good: 0, total: 0 })), offsets = [];
    let good = 0, missed = 0, extra = 0, total = 0, aim = .08;
    piece.voices.forEach((events, voice) => {
      const targets = events.filter(e => e.attack), taps = r.taps.filter(t => t.voice === voice).map(t => t.time);
      const windowSec = Math.min(.18, ...targets.slice(1).map((e, i) => (e.at - targets[i].at) * r.tick * .49));
      const tolerance = Math.min(.08, windowSec * .75);
      aim = Math.min(aim, tolerance);
      // One tap for every note: pair them in order, so someone steadily late isn't told "missed, early, missed".
      const inOrder = taps.length === targets.length && targets.every((e, i) => Math.abs(taps[i] - e.at * r.tick) < .3);
      for (const e of targets) {
        total++; bars[e.bar].total++;
        const j = inOrder ? 0 : taps.findIndex(t => Math.abs(t - e.at * r.tick) <= windowSec);
        if (j < 0) { missed++; marks.set(e, 'missed'); continue; }
        const delta = taps.splice(j, 1)[0] - e.at * r.tick;
        offsets.push(delta);
        if (Math.abs(delta) <= tolerance) { good++; bars[e.bar].good++; marks.set(e, 'good'); }
        else marks.set(e, delta < 0 ? 'early' : 'late');
      }
      extra += taps.length;
    });
    record('tap', good, total + extra);
    draw();
    offsets.sort((a, b) => a - b);
    // Rushing or dragging is a habit: say so only when most taps lean the same way.
    const middle = offsets[offsets.length >> 1] || 0, leaning = offsets.filter(d => d * middle > 0 && Math.abs(d) > .02).length;
    const drift = offsets.length > 3 && leaning >= offsets.length * .75 ? Math.round(middle * 1000) : 0;
    $('Result').textContent = good + '/' + total + ' on time · ' + missed + ' missed · ' + extra + ' extra. Aim for ±' + Math.round(aim * 1000) + ' ms.' +
      (Math.abs(drift) < 25 ? '' : drift < 0 ? ' You tend to rush, by about ' + -drift + ' ms.' : ' You tend to drag, by about ' + drift + ' ms.');
    const legend = document.createElement('small');
    legend.textContent = '← early · → late · × missed';
    if (good < total) $('Timing').append(legend);
    // In a longer exercise, any bar that slipped can be practised by itself.
    if (piece.bars.length > 1) $('Timing').append(...bars.map((b, i) => {
      const clean = b.good === b.total, box = document.createElement(clean ? 'span' : 'button');
      box.className = clean ? 'rh-right' : 'rh-wrong';
      box.textContent = 'Bar ' + (i + 1) + ' · ' + b.good + '/' + b.total + (clean ? '' : ' · Practice this bar');
      if (!clean) { box.type = 'button'; box.onclick = () => { piece = G.only(whole, i); reset(false); $('Start').focus(); }; }
      return box;
    }));
  }

  /* ---------- The placement check and the learning path ---------- */
  // One short rhythm to read; leaves the exercise in the dialog alone.
  function question(which) {
    const p = G.make(which, { bars: 1 });
    const count = q => q.bars.map((_, i) => G.counting(q, i)).join(' | ');
    const right = count(p), wrong = [...new Set(G.lookalikes(p, 6).map(count))].filter(text => text !== right).slice(0, 2);
    // Move one count in or out of brackets for a near miss.
    const near = right.includes('(') ? right.replace(/\((\d+)\)/, '$1') : right.replace(/ (\d+)/, ' ($1)');
    if (near !== right && !wrong.includes(near)) wrong.push(near);
    return { prompt: 'How do you count this' + (p.voices.length > 1 ? ' with both hands together' : '') + '? Counts in brackets are felt, not played.',
      svg: G.svg(p, { width: 560 }), choices: shuffle([right, ...wrong].map(text => ({ id: text, label: text }))), correct: right };
  }
  let linkedLevel;
  function sync(force) {
    const trainer = window.SheetMusicTrainer?.sessionSettings();
    if (trainer && (force || trainer.level !== linkedLevel)) {
      linkedLevel = trainer.level;
      set.value = String(trainer.rhythm);
      $('Sync').textContent = 'Use ' + trainer.name + ' defaults';
    }
    reset();
  }
  window.RhythmPractice = {
    question,
    open(which, how, bars) {
      sync(false);
      set.value = String(which);
      mode.value = how;
      // One bar is plenty to hold in memory, except where a single bar has too few possible rhythms.
      length.value = String(bars || (how === 'tap' || which === 0 ? 2 : 1));
      reset();
      lab.showModal();
      draw(); choose();                 // now that the dialog has a width
    }
  };
  $('Sync').onclick = () => sync(true);
  $('Open').onclick = () => { sync(false); lab.showModal(); draw(); choose(); };
  $('Play').onclick = () => start(false);
  $('Start').onclick = () => start(true);
  $('Stop').onclick = () => { stop(); $('Result').textContent = 'Stopped.'; };
  $('Next').onclick = () => reset();
  $('Whole').onclick = () => { piece = whole; reset(false); };
  $('Counts').onchange = draw;
  set.onchange = mode.onchange = length.onchange = () => reset();
  for (const [pad, voice] of [[$('Pad'), 0], [$('Left'), 1]]) {
    pad.onpointerdown = e => { if (e.button === 0) tap(voice); };
    pad.onclick = e => { if (e.detail === 0) tap(voice); };
  }
  document.addEventListener('keydown', e => {
    if (!lab.open || !run?.test || e.metaKey || e.ctrlKey || e.altKey) return;
    const voice = hands() ? { KeyJ: 0, KeyF: 1 }[e.code] : { Space: 0, KeyJ: 0, KeyF: 0 }[e.code];
    if (voice === undefined) return;
    e.preventDefault();
    if (!e.repeat) tap(voice);
  });
  let resizing;
  window.addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => { if (lab.open && !run) { draw(); if (!solved) choose(); } }, 150);
  });
  lab.onclose = stop;
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) $('Stop').click(); });
})();

// The trainer's bell room: games for children who can't read yet. bell-games.js decides; this file plays, shows and listens.
(() => {
  'use strict';
  const $ = id => document.getElementById('bl' + id);
  const lab = $('Lab'), G = window.BellGames, ROUND = 5;
  let which = 0, q = null, levels = {}, stars = 0, asked = 0, answered = false, missed = false, heard = false;
  let place = 0, clean = 0, taps = [], song = [], voices = [], timers = [], playing = 0;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const later = (fn, seconds) => timers.push(setTimeout(fn, seconds * 1000));

  /* ---------- Sound ---------- */
  function hush() {
    playing++;
    timers.splice(0).forEach(clearTimeout);
    window.speechSynthesis?.cancel();
    const now = window.AudioKit?.peek?.()?.currentTime || 0;
    for (const v of voices.splice(0)) try { v.kill(now); } catch { /* already over */ }
    lab.querySelectorAll('.is-lit').forEach(b => b.classList.remove('is-lit'));
  }
  async function sound(notes, { light = false } = {}) {
    const ctx = window.AudioKit?.context();
    if (!ctx || !window.MusicSynth) { say('Sound isn’t available in this browser.'); return false; }
    hush();
    const mine = playing;
    await window.MusicSynth.prepare?.(ctx, [{ instrument: 'xylophone', pitches: notes.map(n => n.midi) }]);
    if (mine !== playing || !lab.open) return false;
    for (const n of notes) {
      const v = window.AudioKit.note({ instrument: 'xylophone', midi: n.midi, delay: n.at + .05, duration: n.length, velocity: n.velocity });
      if (v) voices.push(v);
      const bell = light && n.bell !== undefined && $('Bells').querySelector('[data-bell="' + n.bell + '"]');
      if (bell) { later(() => bell.classList.add('is-lit'), n.at + .05); later(() => bell.classList.remove('is-lit'), n.at + .05 + Math.min(.4, n.length)); }
    }
    const end = Math.max(...notes.map(n => n.at + n.length));
    return new Promise(done => later(() => done(mine === playing), end + .1));
  }
  const ring = bell => sound([{ midi: G.BELLS[bell].midi, at: 0, length: .9, velocity: .8, bell }], { light: true });

  // Reads the instructions aloud, only with a voice that lives on this device, so nothing is sent anywhere.
  const voice = () => window.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith('en'));
  function speak(text) {
    const v = voice();
    if (!v) return;
    hush();
    const words = new SpeechSynthesisUtterance(text.replaceAll('′', ''));
    words.voice = v; words.rate = .9;
    window.speechSynthesis.speak(words);
  }
  const say = (text, tone = '') => { $('Result').textContent = text; $('Result').className = tone; };

  /* ---------- The menu ---------- */
  function menu() {
    hush();
    q = null;
    $('Menu').hidden = false; $('Game').hidden = true; $('All').hidden = true;
    $('Title').textContent = 'Bell games';
  }
  const groups = [...new Set(G.GAMES.map(g => g.group))];
  $('Menu').append(...groups.map(name => el('section', {}, el('h4', { textContent: name }), el('div', {},
    ...G.GAMES.map((g, i) => g.group === name ? el('button', { type: 'button', onclick: () => begin(i) },
      el('span', { textContent: g.icon, ariaHidden: 'true' }), g.title) : null).filter(Boolean)))));

  /* ---------- Playing a game ---------- */
  function begin(game) {
    which = game;
    levels[which] ??= 0;
    stars = asked = 0;
    song = [];
    $('Menu').hidden = true; $('Game').hidden = false; $('All').hidden = false;
    $('Title').textContent = G.GAMES[which].icon + ' ' + G.GAMES[which].title;
    ask();
  }
  function ask() {
    hush();
    q = G.make(which, { level: levels[which] });
    answered = missed = heard = false;
    place = clean = 0; taps = [];
    say('');
    $('Say').textContent = q.say;
    $('Stars').hidden = q.kind === 'free';
    showStars();
    $('Pad').hidden = q.kind !== 'tap';
    $('Pad').disabled = false;
    $('Next').hidden = true;
    $('Clear').hidden = q.kind !== 'free';
    $('Play').textContent = q.kind === 'free' ? '▶ Play my tune' : '▶ Listen';
    // Reading comes from the page, so the tune is heard after it has been rung.
    $('Play').hidden = q.kind === 'read';
    show();
    bells();
    choices();
  }
  function showStars() {
    $('Stars').textContent = '★'.repeat(stars) + '☆'.repeat(ROUND - stars);
    $('Stars').ariaLabel = stars + ' of ' + ROUND + ' stars';
  }
  function show() {
    const box = $('Show');
    box.replaceChildren();
    box.hidden = false;
    if (q.kind === 'read') box.append(reading());
    else if (q.shown) box.append(el('div', { className: 'bl-row' }, ...[...q.shown.map(chip), answered ? chip(q.correct) : el('b', { className: 'bl-chip is-empty', textContent: '?' })]));
    else if (q.kind === 'tap') box.append(pictures(q.row), ...(answered ? [notes(q.row)] : []));
    else if (q.kind === 'free') box.append(song.length ? staff(song.map(b => b.bell), song.map(b => ({ color: G.BELLS[b.bell].color, name: G.BELLS[b.bell].name }))) : el('p', { textContent: 'Your notes will show up here.' }));
    else if (q.kind === 'copy') box.append(el('div', { className: 'bl-row' }, ...q.tune.map((b, i) => i < place ? chip(b) : el('b', { className: 'bl-chip is-empty', textContent: '?' }))));
    else if (answered && q.row) box.append(notes(q.row));
    else if (answered && q.tune) box.append(staff(q.tune, G.aids(0, q.tune)));
    else box.hidden = true;
  }
  function chip(b) {
    const c = el('b', { className: 'bl-chip', textContent: G.BELLS[b].name });
    c.style.setProperty('--bell', G.BELLS[b].color);
    return c;
  }
  function reading() {
    const aids = G.aids(q.stage, q.tune);
    if (q.stage === 0) return el('div', { className: 'bl-row' }, ...q.tune.map((b, i) => { const c = chip(b); c.classList.toggle('is-now', i === place); c.classList.toggle('is-done', i < place); return c; }));
    // A note that has been rung shows its name, so the page fills in as the child reads.
    return staff(q.tune, aids.map((a, i) => i < place ? { ...a, name: G.BELLS[q.tune[i]].name } : a), place < q.tune.length ? place : null);
  }
  function staff(tune, aids, at = null) {
    const box = el('div', { className: 'bl-staff' });
    box.innerHTML = window.NotationGen.svg({ notes: tune.map(b => ({ d: G.BELLS[b].d, a: 0, clef: 'treble' })) }, { at,
      colors: new Map(aids.map((a, i) => [i, a.color]).filter(a => a[1])), names: new Map(aids.map((a, i) => [i, a.name]).filter(a => a[1])) });
    return box;
  }
  function pictures(row) {
    return el('div', { className: 'bl-pictures', role: 'img', ariaLabel: G.words(row) }, ...row.map(k => {
      const p = G.PICTURES[k], card = el('span', {}, el('b', { textContent: p.art }), el('small', { textContent: p.word }));
      card.style.flexGrow = p.beats;
      card.style.flexBasis = 0;
      return card;
    }));
  }
  // The same rhythm in real notes, lined up under its pictures.
  function notes(row) {
    const N = window.MusicNotation, W = 100, out = [];
    let x = 0;
    for (const key of row) {
      const p = G.PICTURES[key], mid = x + p.beats * W / 2;
      if (key === 'r') out.push(N.glyph('restQuarter', mid - 8, 48, 16));
      else if (key === 'e') {
        out.push(N.note(mid - 22, 58, 15, 1, false, true), N.note(mid + 22, 58, 15, 1, false, true));
        out.push('<path d="M' + (mid - 14.5) + ' 8H' + (mid + 30) + '" stroke="currentColor" stroke-width="6"/>');
      } else out.push(N.note(mid, 58, 15, p.beats, false, true));
      x += p.beats * W;
    }
    const box = el('div', { className: 'bl-notes' });
    box.innerHTML = '<svg viewBox="0 0 400 74" role="img" aria-label="The same rhythm in notes">' + out.join('') + '</svg>';
    return box;
  }
  function bells() {
    const list = q.kind === 'free' ? [0,1,2,3,4,5,6,7] : q.bells || [];
    $('Bells').hidden = !list.length;
    $('Bells').replaceChildren(...list.map(b => {
      const bell = G.BELLS[b], button = el('button', { type: 'button', className: 'stb-bell', onclick: () => rung(b), ariaLabel: bell.name.replace('′', ', high') });
      button.dataset.bell = b;
      button.style.setProperty('--bell', bell.color);
      button.append(el('span', { textContent: bell.name }), el('small', { textContent: bell.letter }));
      return button;
    }));
  }
  function choices() {
    const paths = { up: [3,2,1,0], level: [1.5,1.5,1.5,1.5], down: [0,1,2,3] };
    $('Choices').replaceChildren(...(q.choices || []).map(c => {
      const b = el('button', { type: 'button', onclick: () => choose(c, b) });
      if (c.row) b.append(pictures(c.row));
      else if (c.dots) {
        const art = el('span', { className: 'bl-dots', ariaHidden: 'true' });
        art.innerHTML = '<svg viewBox="0 0 100 60">' + paths[c.dots].map((y, i) => '<circle cx="' + (14 + i * 24) + '" cy="' + (9 + y * 14) + '" r="8" fill="currentColor"/>').join('') + '</svg>';
        b.append(art, el('strong', { textContent: c.label }));
      } else b.append(el('span', { textContent: c.art, ariaHidden: 'true' }), el('strong', { textContent: c.label }));
      b.className = c.row ? 'is-row' : '';
      return b;
    }));
  }

  /* ---------- Answers ---------- */
  const record = (hits, total) => window.SheetMusicTrainer?.recordActivity('bell', hits, total, ['bell:' + which]);
  function correct(text) {
    answered = true;
    asked++;
    if (!missed) { stars++; levels[which]++; } else levels[which] = Math.max(0, levels[which] - 1);
    showStars();
    const over = asked === ROUND;
    say('Yes! ' + text + (over ? ' You earned ' + stars + (stars === 1 ? ' star.' : ' stars.') : ''), 'is-right');
    show();
    $('Play').hidden = false;
    $('Next').hidden = false;
    $('Next').textContent = over ? 'Play again' : 'Next';
    $('Next').focus({ preventScroll: true });
  }
  function choose(c, button) {
    if (answered) return;
    if (!heard) { say('Press Listen first.'); return; }
    const right = c.id === q.correct;
    if (!missed) record(Number(right), 1);
    button.classList.add(right ? 'is-right' : 'is-wrong');
    if (right) return correct(q.why);
    missed = true;
    button.disabled = true;
    say('Not that one. Listen again.', 'is-wrong');
  }
  async function rung(b) {
    ring(b);
    if (q.kind === 'free') {
      if (song.length === 16) { say('Your tune is full. Play it, or start a new one.'); return; }
      song.push({ bell: b, time: performance.now() });
      return show();
    }
    if (answered) return;                // just enjoying the bells
    const name = G.BELLS[b].name;
    if (q.kind === 'bell') {
      if (!q.shown && !heard) { say('Press Listen first.'); return; }
      const right = b === q.correct;
      if (!missed) record(Number(right), 1);
      if (right) return correct(q.why);
      missed = true;
      say('That is ' + name + '. ' + (q.shown ? 'Say the pattern out loud.' : 'Listen again.'), 'is-wrong');
      return;
    }
    if (q.kind === 'copy' && !heard) { say('Press Listen first.'); return; }
    const right = b === q.tune[place];
    if (!right) {
      if (!missed || q.slip !== place) clean--;
      q.slip = place;
      missed = true;
      // Copying starts again, as an echo does. Reading carries on from the same note.
      if (q.kind === 'copy') { place = 0; q.slip = undefined; show(); say('That was ' + name + '. Listen again, then start from the first bell.', 'is-wrong'); }
      else say('That was ' + name + '. Look at the arrow again.', 'is-wrong');
      return;
    }
    place++;
    say('');
    if (place < q.tune.length) return show();
    if (q.kind === 'copy') record(Number(!missed), 1);
    else record(Math.max(0, q.tune.length + clean), q.tune.length);
    correct(q.kind === 'copy' ? 'You rang the whole tune.' : 'You read the whole tune.');
  }
  function tapped() {
    if (answered || q?.kind !== 'tap') return;
    if (!heard) { say('Press Listen first.'); return; }
    hush();
    window.AudioKit?.note({ instrument: 'xylophone', midi: 67, duration: .3, velocity: .7 });
    taps.push(performance.now() / 1000);
    $('Pad').animate?.([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 120 });
    say('👏 ' + taps.length);
    // The child has finished once nothing has been tapped for a while.
    later(() => {
      const { ok, why } = G.judge(q.row, taps);
      if (!missed) record(Number(ok), 1);
      taps = [];
      if (ok) { $('Pad').disabled = true; return correct(why); }
      missed = true;
      say(why, 'is-wrong');
    }, 1.8);
  }

  /* ---------- Wiring ---------- */
  $('Play').onclick = async () => {
    const mine = q;
    if (q.kind === 'free') {
      if (!song.length) { say('Ring some bells first.'); return; }
      // Long thinking pauses are trimmed, so the tune plays as a tune.
      let at = 0;
      return sound(song.map((s, i) => { if (i) at += Math.min(1.2, Math.max(.2, (s.time - song[i - 1].time) / 1000)); return { midi: G.BELLS[s.bell].midi, at, length: .8, velocity: .75, bell: s.bell }; }), { light: true });
    }
    if (!answered) { taps = []; if (q.kind === 'copy') { place = 0; show(); } }
    const done = await sound(q.sounds, { light: q.lit || answered });
    if (mine !== q || answered) return;
    if (done) { heard = true; say({ copy: 'Your turn!', tap: 'Your turn! Tap it.' }[q.kind] || 'What do you think?'); }
  };
  $('Next').onclick = () => { if (asked === ROUND) stars = asked = 0; ask(); };
  $('All').onclick = menu;
  $('Clear').onclick = () => { hush(); song = []; say(''); show(); };
  $('Speak').onclick = () => speak(q.say);
  $('Pad').onpointerdown = e => { if (e.button === 0) tapped(); };
  $('Pad').onclick = e => { if (e.detail === 0) tapped(); };
  const voices0 = () => { $('Speak').hidden = !voice(); };
  voices0();
  window.speechSynthesis?.addEventListener?.('voiceschanged', voices0);
  lab.onclose = hush;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
  const open = game => {
    window.SheetMusicTrainer?.sessionSettings();      // stops anything the trainer is playing
    if (!lab.open) lab.showModal();
    if (game === undefined) menu(); else begin(game);
  };
  document.querySelectorAll('[data-bell-games]').forEach(b => { b.onclick = () => open(); });
  window.BellRoom = { open };
})();

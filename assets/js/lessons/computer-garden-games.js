// My First Computer Garden: the three window games (click, drag, type).
// computer-garden.mjs draws the 3D garden behind #yard and reads its data-flowers / data-sprout.
(() => {
  const get = id => document.getElementById(id);
  const yard = get('yard'), next = get('next'), hint = get('hint'), msg = get('msg');
  const names = ['Catch the bee', 'Plant a seed', 'Grow a word'];
  const tips = [
    'Point at the bee. Click once with the left mouse button.',
    'Hold the seed. Move it to the pot. Let go. Or tap the seed, then the pot.',
    'Click the box. Find the glowing letter on your keyboard. Use Backspace to fix a slip.'
  ];
  const words = ['sun', 'bud', 'bug'];
  // Each round moves the bee, the seed and the pot so the same motion never repeats.
  const beeSpots = [[10, 52], [68, 15], [39, 45]];
  const dragSpots = [
    { seed: 'left:7%;top:30%', pot: 'right:7%;bottom:14%' },
    { seed: 'right:9%;top:22%', pot: 'left:9%;bottom:12%' },
    { seed: 'left:44%;top:10%', pot: 'right:16%;bottom:10%' }
  ];
  const scores = [0, 0, 0];
  let mode = 0;

  const allDone = () => scores.every(s => s === 3);
  const chimes = get('chimes');
  let audio;
  function jingle(notes) {
    if (chimes.getAttribute('aria-pressed') !== 'true' || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      notes.forEach((hz, i) => {
        const t = audio.currentTime + i * .105;
        const bell = audio.createOscillator(), gain = audio.createGain();
        bell.frequency.value = hz;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(.065, t + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, t + .38);
        bell.connect(gain).connect(audio.destination);
        bell.start(t);
        bell.stop(t + .4);
      });
    } catch { /* Audio is optional on school devices. */ }
  }
  chimes.onclick = () => {
    const on = chimes.getAttribute('aria-pressed') !== 'true';
    chimes.setAttribute('aria-pressed', String(on));
    chimes.textContent = on ? '♫ Jingles' : 'Jingles off';
    if (on) jingle([523, 784]);
  };
  function finishStep() {
    scores[mode]++;
    jingle(allDone() ? [523,659,784,1047,988,1047] :
      scores[mode] === 3 ? [523,659,784,1047] : [440,659]);
    render(true);
  }
  function markNav() {
    document.querySelectorAll('[data-mode]').forEach(b => {
      const i = Number(b.dataset.mode);
      b.setAttribute('aria-pressed', i === mode);
      b.classList.toggle('done', scores[i] === 3);
      b.setAttribute('aria-label', b.textContent.replace('✓', '').trim() + (scores[i] === 3 ? ', done' : ''));
    });
  }
  function render(after = false) {
    const n = scores[mode];
    yard.dataset.flowers = scores.reduce((sum, score) => sum + score, 0);
    const count = Number(yard.dataset.flowers);
    get('garden-input').textContent = ['Click the bee', 'Drop the seed', 'Type the word'][mode];
    get('garden-rule').textContent = ['Did you hit the bee?', 'Is it in the pot?', 'Do the letters match?'][mode];
    get('garden-output').textContent = count + (count === 1 ? ' flower' : ' flowers') + ' of 9';
    const bed = get('flower-bed');
    if (!bed.children.length) {
      for (let i = 0; i < 9; i++) bed.append(document.createElement('i'));
    }
    Array.from(bed.children).forEach((bud, i) => bud.classList.toggle('bloom', i < count));
    yard.dataset.sprout = 0;
    yard.replaceChildren();
    markNav();
    get('title').textContent = names[mode];
    hint.textContent = n < 3 ? tips[mode] : allDone() ?
      'Nine flowers! You earned your garden star!' : 'Three flowers! Ready for the next game?';
    get('score').textContent = n + ' of 3';
    next.hidden = n < 3;
    showMe.hidden = n === 3;
    msg.textContent = after ? ['Nice work!', 'Great job!', 'You did it!'][(n + 2) % 3] : '';
    if (n === 3) {
      const finished = allDone();
      yard.innerHTML = '<div class="word"><strong>' + (finished ? '🌻 ⭐ 🌻' : '🌷 🌻 🌼') + '</strong>' +
        (finished ? 'You can click, drag, and type! Your whole garden grew.' : 'Your garden grew!') + '</div>';
      next.textContent = finished ? 'Play again' : 'Next game →';
      if (after) next.focus();
      return;
    }
    if (mode === 0) {
      yard.innerHTML = '<button aria-label="Bee">🐝</button>';
      const bee = yard.firstChild;
      bee.style.left = beeSpots[n][0] + '%';
      bee.style.top = beeSpots[n][1] + '%';
      bee.onclick = finishStep;
      if (after) bee.focus();
    } else if (mode === 1) {
      yard.innerHTML = '<button class="seed" aria-label="Seed" aria-pressed="false">🌱</button><button class="pot" aria-label="Pot">🪴</button>';
      const [seed, pot] = yard.children;
      seed.style.cssText = dragSpots[n].seed;
      pot.style.cssText = dragSpots[n].pot;
      const pick = () => {
        if (seed.classList.contains('guide-ring')) {
          seed.classList.remove('guide-ring');
          pot.classList.add('guide-ring');
        }
        seed.setAttribute('aria-pressed', 'true'); msg.textContent = 'Now put it in the pot.';
      };
      seed.onclick = pick;
      pot.onclick = () => {
        if (seed.getAttribute('aria-pressed') === 'true') finishStep();
        else msg.textContent = 'Pick the seed first.';
      };
      seed.onpointerdown = e => {
        if (e.button !== 0) return;
        pick();
        seed.setPointerCapture(e.pointerId);
        const x = e.clientX, y = e.clientY;
        seed.onpointermove = p => { seed.style.transform = 'translate(' + (p.clientX - x) + 'px,' + (p.clientY - y) + 'px)'; };
        seed.onlostpointercapture = () => { seed.onpointermove = null; seed.style.transform = ''; };
        seed.onpointerup = p => {
          const r = pot.getBoundingClientRect();
          if (p.clientX >= r.left && p.clientX <= r.right && p.clientY >= r.top && p.clientY <= r.bottom) finishStep();
        };
      };
      if (after) seed.focus();
    } else {
      const word = words[n];
      yard.innerHTML = '<div class="word"><span class="letters" aria-hidden="true">' +
        word.split('').map(ch => '<span>' + ch + '</span>').join('') +
        '</span><input id="letters" aria-label="Type ' + word + '" autocapitalize="off" autocomplete="off" spellcheck="false"></div>';
      const input = get('letters');
      const tiles = yard.querySelectorAll('.letters span');
      const showLetters = (typed, wrong) => tiles.forEach((tile, i) => {
        tile.className = i < typed.length && !wrong ? 'got' : i === typed.length && !wrong ? 'next' : '';
      });
      showLetters('', false);
      input.oninput = () => {
        const typed = input.value.toLowerCase();
        const onTrack = word.startsWith(typed);
        showLetters(typed, !onTrack);
        input.classList.toggle('oops', !onTrack);
        yard.dataset.sprout = onTrack ? typed.length / word.length : 0;
        if (typed === word) finishStep();
        else msg.textContent = onTrack ? '' : 'Oops! Press Backspace.';
      };
      if (after) input.focus();
    }
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = Number(b.dataset.mode); render(); });
  next.onclick = () => {
    if (allDone()) { scores.fill(0); mode = 0; }
    else for (let step = 1; step <= 3; step++) {
      // The next game that isn't finished yet, wrapping round.
      if (scores[(mode + step) % 3] < 3) { mode = (mode + step) % 3; break; }
    }
    render();
    yard.querySelector('button,input')?.focus();
  };
  const showMe = get('show-me');
  showMe.onclick = () => {
    if (mode === 2) {
      const letter = yard.querySelector('.letters .next');
      msg.textContent = letter ? 'Press ' + letter.textContent.toUpperCase() + '.' : 'Press Backspace.';
      get('letters').focus();
      return;
    }
    const picked = yard.querySelector('.seed[aria-pressed=true]');
    const target = yard.querySelector(picked ? '.pot' : 'button');
    target.classList.add('guide-ring');
    msg.textContent = mode === 0 ? 'Tap the bee!' : picked ? 'Tap the pot!' : 'Tap the seed!';
    target.focus();
  };
  render();
})();


// Match each clue to the caption on a real part.
(() => {
  const labels = [...document.querySelectorAll('.specimens strong')].map(el => el.textContent);
  const clues = [
    [2, 'I remember your score while you play. I forget when the power goes off.'],
    [0, 'I connect the parts. Look for the big board near the fan.'],
    [3, 'I keep your saved picture overnight, even with the computer off.'],
    [1, 'I follow instructions under a shiny lid.']
  ];
  const choices = document.getElementById('guesses');
  const clue = document.getElementById('clue');
  const answer = document.getElementById('answer');
  const next = document.getElementById('another');
  let index = 0;
  function show() {
    clue.textContent = 'Which part am I?  ' + (index + 1) + '/4 · ' + clues[index][1];
    answer.textContent = '';
    next.hidden = true;
  }
  labels.forEach((name, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => {
      if (!next.hidden) return;
      if (i !== clues[index][0]) {
        answer.textContent = ['The board connects parts.', 'The processor follows instructions.',
          'RAM forgets when power goes off.', 'Storage keeps saved files.'][i] + ' Try again.';
        return;
      }
      const done = index === clues.length - 1;
      answer.textContent = 'Yes! ' + name + '.' + (done ? ' You found all four parts!' : '');
      next.textContent = done ? 'Play again' : 'Next clue →';
      next.hidden = false;
    };
    choices.append(button);
  });
  next.onclick = () => {
    index = (index + 1) % clues.length;
    show();
    clue.tabIndex = -1;
    clue.focus();
  };
  show();
})();

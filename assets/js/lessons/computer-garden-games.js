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
  function finishStep() {
    scores[mode]++;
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
    yard.dataset.sprout = 0;
    yard.replaceChildren();
    markNav();
    get('title').textContent = names[mode];
    hint.textContent = tips[mode];
    get('score').textContent = n + ' of 3';
    next.hidden = n < 3;
    msg.textContent = after ? ['Nice work!', 'Great job!', 'You did it!'][(n + 2) % 3] : '';
    if (n === 3) {
      const finished = allDone();
      yard.innerHTML = '<div class="word"><strong>🌷 🌻 🌼</strong>' +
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
      const pick = () => { seed.setAttribute('aria-pressed', 'true'); msg.textContent = 'Now put it in the pot.'; };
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
  const listen = get('listen');
  listen.hidden = !('speechSynthesis' in window);
  listen.onclick = () => {
    speechSynthesis.cancel();
    const n = scores[mode];
    const text = n === 3 ? 'Your garden grew!'
      : names[mode] + '. ' + tips[mode] + (mode === 2 ? ' Type ' + words[n].split('').join(', ') : '');
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'en-US';
    line.rate = .85;
    speechSynthesis.speak(line);
  };
  render();
})();

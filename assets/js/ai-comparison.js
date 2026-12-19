(() => {
  const lab = document.getElementById('ai-comparison');
  if (!lab) return;
  const get = id => lab.querySelector('#ac-' + id);
  const scale = 'CDEFG';
  const banks = [
    ['CDEF', 'DDEF', 'CDEG', 'DEFG', 'GFED', 'CEDF'],
    ['GFED', 'FEDC', 'CDED', 'DDED', 'CEDC', 'GFEF']
  ];
  let choice, ending, audio, active;
  const phrase = () => get('phrase').value.replaceAll(' ', '');
  const examples = () => banks[get('bank').selectedIndex];
  const index = note => scale.indexOf(note);
  const spaced = notes => [...notes].join(' · ');

  function stop() {
    if (active) active.disconnect();
    active = null;
  }

  async function play(notes) {
    stop();
    try {
      audio ??= new AudioContext();
      const bus = active = audio.createGain();
      await audio.resume();
      if (bus !== active) return;
      bus.connect(audio.destination);
      const start = audio.currentTime;
      [...notes].forEach((note, i) => {
        const tone = audio.createOscillator();
        const env = audio.createGain();
        const t = start + i * 0.38;
        tone.frequency.value = [261.63, 293.66, 329.63, 349.23, 392][index(note)];
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(0.21, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        tone.connect(env).connect(bus);
        tone.start(t);
        tone.stop(t + 0.5);
      });
    } catch {
      get('status').textContent = 'Audio unavailable. Follow the letter notes instead.';
    }
  }

  function followers(note) {
    return examples().flatMap(row => [...row.slice(0, 3)].flatMap((n, i) =>
      n === note ? [row[i + 1]] : []));
  }

  function generate() {
    ending = '';
    for (let i = 0; i < 3; i++) {
      const options = followers((phrase() + ending).at(-1));
      if (!options.length) break;
      ending += options[Math.floor(Math.random() * options.length)];
    }
  }

  function render() {
    const input = phrase();
    const last = input[2];
    const direction = index(last) > index(input[1]) ? 1 : -1;
    const rule = scale[index(last) + direction];
    const rows = examples().map((row, i) => ({
      row, i, distance: [...input].reduce((sum, n, j) => sum + Math.abs(index(n) - index(row[j])), 0)
    }));
    const nearest = [...rows].sort((a, b) => a.distance - b.distance).slice(0, 3);
    const votes = nearest.map(r => r.row[3]);
    const count = n => votes.filter(v => v === n).length;
    const winner = votes.find(n => count(n) >= 2) || votes[0];
    get('notes').textContent = spaced(input) + ' · ' + (choice || '?');
    for (const b of get('choices').children) b.setAttribute('aria-pressed', b.textContent === choice);
    get('data').innerHTML = rows.map(r =>
      `<span>${spaced(r.row.slice(0, 3))} → ${r.row[3]} · distance ${r.distance}${nearest.includes(r) ? ' ✓ votes' : ''}</span>`
    ).join('');
    const results = get('results');
    results.replaceChildren();
    if (!choice) return;
    function card(title, notes, text) {
      const el = document.createElement('div');
      el.innerHTML = `<strong>${title}</strong><b>${spaced(notes)}</b><p>${text}</p><button type="button">▶ Hear ending</button>`;
      const listen = el.querySelector('button');
      listen.setAttribute('aria-label', 'Play melody with ' + title + ' ending');
      listen.onclick = () => play(input + notes);
      results.append(el);
    }
    card('Your reasoning', choice, 'Did you follow a pattern, remember a tune or choose a sound you liked?');
    card('Fixed rule', rule, 'Continue one step ' + (direction > 0 ? 'up' : 'down') + ' because the last two notes moved that way.');
    card('ML classifier', winner, `The three closest examples voted ${votes.join(', ')}. ${count(winner) === 1 ? 'The nearest broke the tie.' : count(winner) + ' of 3 agree.'}`);
    card('Generative AI', ending, `This small bigram model drew from ${followers(last).join(', ')} after ${last}.${ending.length < 3 ? ' No next pair, so it stopped.' : ' It repeated twice.'}`);
    const again = document.createElement('button');
    again.type = 'button';
    again.textContent = 'Draw again';
    again.onclick = () => {
      generate();
      render();
      results.lastElementChild.lastElementChild.focus({preventScroll:true});
      play(input + ending);
    };
    results.lastElementChild.append(again);
  }

  for (const note of scale) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = note;
    b.onclick = () => {
      choice = note;
      render();
      play(phrase() + note);
    };
    get('choices').append(b);
  }
  get('play').onclick = () => play(phrase());
  function refresh(clear) {
    stop();
    if (clear) choice = null;
    generate();
    render();
  }
  get('phrase').onchange = () => refresh(true);
  get('bank').onchange = () => refresh(false);
  get('reset').onclick = () => {
    get('phrase').selectedIndex = get('bank').selectedIndex = 0;
    lab.querySelector('details').open = false;
    refresh(true);
  };
  refresh(true);
  lab.hidden = false;
})();

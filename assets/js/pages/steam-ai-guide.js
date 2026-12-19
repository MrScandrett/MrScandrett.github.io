(() => {
  const grid = document.querySelector('#module-ai .module-tile-grid');
  if (!grid) return;
  const lessons = new Map([...grid.querySelectorAll('a.tile')].map(tile =>
    [tile.pathname.split('/').pop().replace(/\.html$/, ''), tile]));

  // Each preview uses the catalog link so the lesson shelf stays authoritative.
  const experiments = {
    'ai-concepts-foundations': ['Listening lab', '', 'Which note comes next?', 'Hear a melody, choose an ending and compare your reasoning with three computer methods.', 'M10 35H150M10 48H150M10 61H150M10 74H150M10 87H150M42 81v-46M42 81a8 6 0 1 0 0 .1M78 74V28M78 74a8 6 0 1 0 0 .1M114 67V21M114 67a8 6 0 1 0 0 .1'],
    'turing-test': ['Imitation game', '1950', 'What would convince you that a stranger behind a screen is human?', 'Compare two conversations and defend your verdict.', 'M8 12H98V49H43L25 63V49H8ZM66 58H154V95H141V107L123 95H66ZM22 29H78M22 37H59M81 74H140M81 82H120'],
    'ai-eliza': ['ELIZA', '1966', 'Can a machine sound caring without understanding you?', 'Try “I feel nervous.” Change just the last word and look for the rule behind the reply.', 'M10 14H150V102H10ZM10 31H150M21 44L30 51 21 58M39 52H94M21 71H128M21 83H76M84 84H96'],
    'expert-system': ['Expert systems', '', 'Can you write down how an expert makes a decision?', 'Turn a diagnosis into if–then rules. Change one answer and trace the new outcome.', 'M60 8H100V28H60ZM80 28V40H36V56M80 40H124V56M16 56H56V76H16ZM104 56H144V76H104ZM36 76V91H12V103M36 91H60V103'],
    'perceptron-lab': ['Perceptron', '1958', 'Can one straight line learn a rule?', 'Train AND, then try XOR. Explain why more training cannot separate the XOR points.', 'M23 8V98H147M33 17L132 90M42 75h12v12H42ZM112 23h12v12H112ZM48 23a6 6 0 1 0 .1 0M118 75a6 6 0 1 0 .1 0'],
    'neural-network-studio': ['Network studio', '', 'Can a hidden layer solve XOR?', 'Train four neurons, then change one weight and watch the boundary move.', 'M20 30L80 18 140 58 80 98 20 30M20 86L80 18M20 86L80 98M20 86L80 58 20 30M80 58H140'],
    'machine-learning-studio': ['ML studio', '', 'Can a perfect score hide mistakes?', 'Draw training examples and test a classifier on points it has never seen.', 'M18 10V100H145M26 91L130 20M42 32h10v10H42ZM71 23h10v10H71ZM104 60a6 6 0 1 0 .1 0M124 78a6 6 0 1 0 .1 0'],
    'how-machines-see': ['Machine vision', '', 'How does a computer find an edge?', 'Choose Teach objects. Add a star and a ring, then compare edge and color matches after shifting the image.', 'M35 12H125V102H35ZM53 12V102M71 12V102M89 12V102M107 12V102M35 30H125M35 48H125M35 66H125M35 84H125M39 34H85V80H39Z'],
    'ngram-predictor': ['Next words', '', 'Does a likely next word make a statement true?', 'Try “why is the” and “how do”. Compare the most likely endings and explain what changed.', 'M18 10V98H146M28 19H136V30H28ZM28 40H99V51H28ZM28 61H70V72H28ZM28 82H46V93H28Z'],
    'seq2seq-attention': ['Attention', '', 'Which input words matter for each output word?', 'Follow a translation one word at a time. Watch which input the decoder emphasizes.', 'M21 24L50 89 80 24 110 89 139 24M21 24L110 89M139 24L50 89M7 10H35V24H7ZM66 10H94V24H66ZM125 10H153V24H125ZM36 89H64V103H36ZM96 89H124V103H96Z'],
    'attention-is-all-you-need': ['Transformer', '2017', 'How does a word borrow meaning from its neighbors?', 'Trace one token through self-attention. Compare its connections with those of another token.', 'M20 91V74Q80 -46 140 74V91M20 74Q50 10 80 74Q110 10 140 74M80 74V91M6 91H34V105H6ZM66 91H94V105H66ZM126 91H154V105H126Z'],
    'language-model-lab': ['Language lab', '', 'What comes after “plays”?', 'Swap a piano for a team. Compare next-word probabilities with and without context.', 'M16 14H66V34H16ZM90 14H140V34H90ZM41 34L78 57 115 34M28 66H134V74H28ZM28 83H98V91H28ZM28 100H63V108H28Z'],
    'generative-ai-studio': ['Generative AI', '', 'Can a model recover an unfamiliar shape?', 'Compare a ring and a heart, then turn note transitions into a melody.', 'M12 58H27L36 22 47 99 59 35 70 73 82 12 95 102 107 36 120 72 133 58H148'],
    'go-ai': ['AlphaGo', '2016', 'How can a program choose among so many moves?', 'Play on the small board. Compare the search strategy with Minimax.', 'M35 12H125V102H35ZM53 12V102M71 12V102M89 12V102M107 12V102M35 30H125M35 48H125M35 66H125M35 84H125M71 40a8 8 0 1 0 .1 0M89 58a8 8 0 1 0 .1 0']
  };
  const routes = [
    ['Beginner', 'No coding needed', ['ai-concepts-foundations', 'ai-eliza', 'turing-test', 'expert-system']],
    ['Intermediate', 'First explore if–then rules', ['perceptron-lab', 'neural-network-studio', 'machine-learning-studio', 'how-machines-see', 'ngram-predictor']],
    ['Advanced', 'Start with next-word prediction', ['ngram-predictor', 'seq2seq-attention', 'attention-is-all-you-need', 'language-model-lab', 'generative-ai-studio']],
    ['Timeline', 'Selected milestones', ['turing-test', 'perceptron-lab', 'ai-eliza', 'go-ai', 'attention-is-all-you-need']]
  ];
  const guide = document.createElement('section');
  guide.className = 'ai-guide';
  guide.setAttribute('aria-label', 'AI learning guide');
  guide.innerHTML = `
    <div class="ai-top"><strong>Start here</strong><div role="group" aria-label="Learning route"></div></div>
    <div class="ai-preview" aria-live="polite" aria-atomic="true"></div>
    <div class="ai-steps" role="group" aria-label="Experiment previews"></div>`;
  const modes = guide.querySelector('[role=group]');
  const steps = guide.querySelector('.ai-steps');
  const preview = guide.querySelector('.ai-preview');
  let mode = 0;
  let selected;
  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.onclick = action;
    return el;
  }
  function show(id) {
    selected = id;
    const [name, year, question, task, diagram] = experiments[id];
    const [label, hint, sequence] = routes[mode];
    const previous = sequence[sequence.indexOf(id) - 1];
    const context = label === 'Timeline' ? year + ' · ' + name :
      previous ? 'Builds on ' + experiments[previous][0] : hint;
    preview.innerHTML = `<svg viewBox="0 0 160 116" aria-hidden="true"><path d="${diagram}"/><path class="ai-signal" d="${diagram}"/></svg>
      <div><small>${context}</small><h3>${question}</h3><p>${task}</p></div>
      <a>Open ${name} ↗</a>`;
    const link = preview.querySelector('a');
    link.href = lessons.get(id).href;
    if (id === 'ai-concepts-foundations') link.hash = 'ai-comparison';
    for (const step of steps.children) step.setAttribute('aria-pressed', step.dataset.id === id);
  }
  const available = id => lessons.has(id) && !lessons.get(id).matches('.grade-hidden,.lesson-hidden,.shelf-miss,[hidden]');
  let lastView;
  function render() {
    const choices = routes.map(([, , ids]) => ids.filter(available));
    if (!choices[mode].length) mode = choices.findIndex(ids => ids.length);
    guide.hidden = mode < 0 || !!grid.querySelector('.shelf-find input')?.value.trim();
    if (mode < 0) { lastView = null; mode = 0; return; }
    // Shelf badges and hover effects can change classes without changing availability.
    // Preserve keyboard focus when the same experiment buttons are still visible.
    const view = JSON.stringify([mode, choices]);
    if (view === lastView && selected) return;
    lastView = view;
    [...modes.children].forEach((el, index) => {
      el.hidden = !choices[index].length;
      el.setAttribute('aria-pressed', index === mode);
    });
    const ids = choices[mode];
    steps.replaceChildren(...ids.map((id, index) => {
      const [name, year] = experiments[id];
      const el = button((mode === 3 ? year : '0' + (index + 1)) + ' · ' + name, () => show(id));
      el.dataset.id = id;
      return el;
    }));
    show(ids.includes(selected) ? selected : ids[0]);
  }
  routes.forEach(([label], index) => modes.append(button(label, () => {
    mode = index;
    selected = null;
    render();
  })));
  grid.before(guide);
  render();
  const observer = new MutationObserver(render);
  for (const tile of lessons.values()) observer.observe(tile, { attributes: true, attributeFilter: ['class', 'hidden'] });
  grid.querySelector('.shelf-find input')?.addEventListener('input', render);
})();

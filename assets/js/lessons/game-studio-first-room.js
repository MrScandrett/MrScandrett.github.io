/* Lesson 1 of the Game Studio 3D pathway: the click-to-explain diagrams, the exit ticket and lesson progress.
   The storage key keeps its old name so saved progress carries over. */
(() => {
  const engineNotes = {
    world: ['A level is a list of things.', 'Each thing has a name, a place and a size. Pieces that belong together share a group, so a house made of nine boxes moves as one.', 'Level → groups → things'],
    transform: ['Every thing has a place, a turn and a size.', 'Position says where it is, turn says which way it faces, and size says how large it is. The arrows and rings in Build change these numbers for you.', 'Move (W) · Turn (E) · Size (R)'],
    systems: ['Behavior is added in layers.', 'Drawing, physics, light, people, rules and sound each do a different job. A crate looks solid because it is drawn, and it falls because it has a weight.', 'Solid · Physics · Lamp · Rules'],
    assets: ['A level uses models; it does not have to build everything.', 'You can use the built-in pieces or bring in your own GLB or OBJ model. One model can be placed many times.', 'Asset library: Import GLB or OBJ'],
    loop: ['A game is a loop.', 'Many times a second the engine reads input, moves the world, runs the rules, and draws a picture. Play, watch, change one thing, and play again.', 'P plays · B builds']
  };
  document.querySelectorAll('.engine-question').forEach(button => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.engine-question').forEach(item => {
        item.classList.toggle('is-active', item === button);
        item.setAttribute('aria-selected', String(item === button));
      });
      const [title, text, here] = engineNotes[button.dataset.engineTab];
      document.getElementById('engineAnswerTitle').textContent = title;
      document.getElementById('engineAnswerText').textContent = text;
      document.getElementById('engineAnswerHere').textContent = here;
    });
  });

  /* A group of buttons that each put a name and a note in one readout. */
  const explain = (selector, key, notes, readout, dash = ' ') => {
    const buttons = [...document.querySelectorAll(selector)], out = document.getElementById(readout);
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => item.classList.toggle('is-active', item === button));
      const [name, note] = notes[button.dataset[key]], strong = document.createElement('strong'), span = document.createElement('span');
      strong.textContent = name; span.textContent = note; out.replaceChildren(strong, dash, span);
    }));
  };
  explain('.scene-blueprint button[data-node]', 'node', {
    player: ['Player:', 'where the player starts and which way they face. Your character drops in here.'],
    floor: ['Floor:', 'a solid thing that never moves. Everything else stands on it.'],
    house: ['House:', 'a group. Its walls, roof and door frame move, turn and copy together.'],
    crate: ['Crate:', 'a box with a weight, so it falls, tips and can be picked up.'],
    lamp: ['Lamp:', 'a thing that also gives light. The light goes wherever the lamp goes.'],
    goal: ['Goal:', 'a place to reach. The level is finished when every goal is done.']
  }, 'nodeReadout');
  explain('.editor-zone', 'panel', {
    view: ['The view', 'Where you place, turn and size things. Drag empty space to look around and scroll to zoom.'],
    bar: ['The edit bar', 'Move, Turn, Size, Land, Undo, Redo, Copy and Delete. The letter on a button is its key.'],
    panel: ['The Build panel', 'Pieces to add, people, rules, variables, sky and light, and the settings of whatever is selected.'],
    check: ['Level check', 'A list of anything that would stop the game working, such as a rule with an empty slot.']
  }, 'editorExplain');
  explain('.code-reading button', 'line', {
    walk: ['Walk speed: 1.8 m/s.', 'A comfortable walking pace. In 5 seconds the player crosses 9 m, so a room 9 m long takes 5 seconds.'],
    run: ['Run speed: 4.5 m/s.', 'Used while Shift is held. Running is two and a half times as fast, so the same room takes 2 seconds.'],
    jump: ['Jump height: 1.2 m.', 'The engine works out the take-off speed from the height you ask for. A 1 m crate is reachable. A 1.5 m wall is not.'],
    gravity: ['Gravity: 9.81 m/s².', 'Each second of falling adds 9.81 m/s of speed. Moon gravity is 1.62, so the same jump stays up much longer.'],
    slope: ['Steepest slope: 45°.', 'The player walks up anything gentler and slides down anything steeper.']
  }, 'codeExplain');

  const anatomyNotes = {
    'wall-shape': ['Shape', 'What you see: a box with a size and a color.'],
    'wall-solid': ['Solid', 'Switched on, so the player and loose things cannot pass through.'],
    'crate-shape': ['Shape', 'The same kind of box as the wall.'],
    'crate-solid': ['Solid', 'You can stand on it.'],
    'crate-physics': ['Physics', 'Weight, bounce and grip. With a weight it falls, slides, tips over and can be carried.'],
    'coin-shape': ['Shape', 'A small gold box turned on its corner.'],
    'coin-tag': ['Tag: coin', 'A shared label. One rule can speak about every thing tagged “coin”.'],
    'coin-rule': ['Rule', 'When the player touches a “coin”: add 1 to Coins, then make it vanish.']
  };
  const anatomy = document.getElementById('anatomyReadout');
  document.querySelectorAll('.object-tree button[data-anat]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.object-tree button').forEach(item => item.classList.toggle('is-active', item === button));
    const [name, note] = anatomyNotes[button.dataset.anat], strong = document.createElement('strong');
    strong.textContent = `${name}: `; anatomy.replaceChildren(strong, note);
  }));
  document.querySelectorAll('.object-tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.object-tab').forEach(item => item.classList.toggle('is-active', item === tab));
    document.querySelectorAll('.object-tree').forEach(tree => tree.classList.toggle('is-active', tree.id === `tree-${tab.dataset.object}`));
    document.querySelectorAll('.object-tree button').forEach(item => item.classList.remove('is-active'));
    document.getElementById('anatomyLabel').textContent = tab.textContent;
    anatomy.textContent = 'Click a layer above to see its job.';
  }));

  let introQuizPassed = false;
  document.getElementById('checkQuiz')?.addEventListener('click', () => {
    const groups = ['q1','q2','q3'];
    const answers = groups.map(name => document.querySelector(`input[name="${name}"]:checked`));
    const result = document.getElementById('quizResult');
    if (answers.some(answer => !answer)) {
      result.textContent = 'Choose one answer for every question.';
      result.style.color = '#b45309';
      return;
    }
    const score = answers.filter(answer => answer.value === 'correct').length;
    introQuizPassed = score === 3;
    result.textContent = score === 3 ? '3/3 — you are ready to build.' : `${score}/3 — read “Mental model” and “Move” again, then try once more.`;
    result.style.color = score === 3 ? '#047857' : '#b45309';
  });

  const completeIntro = document.getElementById('completeIntro');
  const progressKey = 'classroomos-godot-pathway';
  const readProgress = () => { try { return JSON.parse(localStorage.getItem(progressKey) || '[]'); } catch { return []; } };
  const refreshIntro = () => {
    const done = readProgress().includes('1');
    completeIntro?.classList.toggle('is-done', done);
    if (completeIntro) completeIntro.textContent = done ? 'Lesson 1 completed ✓' : 'Mark Lesson 1 complete';
  };
  completeIntro?.addEventListener('click', () => {
    const done = readProgress();
    if (!done.includes('1') && !introQuizPassed) {
      const result = document.getElementById('quizResult');
      if (result) {
        result.textContent = 'Earn 3/3 on the exit ticket before completing Lesson 1.';
        result.style.color = '#b45309';
        result.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    const next = done.includes('1') ? done.filter(item => item !== '1') : [...done, '1'];
    try { localStorage.setItem(progressKey, JSON.stringify(next)); } catch {}
    refreshIntro();
  });
  refreshIntro();

  document.querySelectorAll('.ll-tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.ll-tab').forEach(item => item.setAttribute('aria-selected','false'));
    document.querySelectorAll('.ll-pane').forEach(pane => pane.classList.remove('ll-active'));
    tab.setAttribute('aria-selected','true');
    document.getElementById(tab.dataset.pane)?.classList.add('ll-active');
  }));
})();

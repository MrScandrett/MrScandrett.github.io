(() => {
  const api = window.NewtonLab;
  if (!api) return;
  const get = id => document.getElementById('ng-' + id);
  const lab = get('lab'), level = get('level'), route = get('route');
  const prompt = get('prompt'), options = get('options'), result = get('result'), steps = get('steps');
  const lessons = [
    {
      name: 'Apple', scene: 'drop-classic', action: 'shake',
      question: ['When the stem breaks, which way will the apple move?',
        'When the stem breaks, which way will the apple accelerate?',
        'Just after release, which way does the net force point?'],
      choices: ['Down', 'Sideways', 'It stays still'], answer: 0,
      watch: 'Watch the apple as it leaves the branch.',
      done: s => s.drop.impact,
      why: ['The stem held the apple up. Gravity pulls it down, even while it hangs.',
        'The stem balanced gravity. Once the stem broke, the apple gained speed downward.',
        'At release, drag is zero because speed is zero. The net force is mg downward, so a = g initially.']
    },
    {
      name: 'Law 1', scene: 'push-ice', action: 'push-2s',
      question: ['On perfectly slippery ice, what happens when Newton lets go?',
        'After a two-second push on frictionless ice, what happens to the cart’s speed?',
        'At release the horizontal net force becomes zero. What happens to velocity?'],
      choices: ['It slows down', 'It stays the same', 'It speeds up'], answer: 1,
      watch: 'Watch the wheels after Newton lets go.',
      done: s => s.push.t >= 3.5,
      why: ['The cart keeps rolling just as fast. It takes a push or pull to change its motion.',
        'The graph levels off at 4 m/s. Zero net force means no change in velocity.',
        'During the push, a = 100/50 = 2 m/s². After release a = 0, so velocity stays at 4 m/s to the right.']
    },
    {
      name: 'Law 2', scene: 'push-compare', action: 'push-2s',
      question: ['Two carts weigh the same. B gets twice the push. Which gains speed faster?',
        'A gets 100 N and B gets 200 N. Both are 50 kg. Which gains speed faster?',
        'Two 50 kg carts receive 100 N and 200 N respectively. Which has the steeper speed graph?'],
      choices: ['A', 'B', 'They tie'], answer: 1,
      watch: 'Compare the two carts during the push.',
      done: s => s.push.released,
      why: ['B pulls ahead. With the same load, a bigger push makes speed change faster.',
        'After two seconds A reaches 4 m/s and B reaches 8 m/s. Doubling net force doubled acceleration.',
        'a = Fnet/m gives A 2 m/s² and B 4 m/s². Compare the slopes before release. Why do both become flat?']
    },
    {
      name: 'Law 3', scene: 'skate-cart', action: 'shove',
      question: ['Newton pushes a cart on ice. Who feels the bigger push?',
        'Newton weighs more than the cart. Who feels the bigger push on ice?',
        'Newton (70 kg) pushes a cart (20 kg). Which receives the larger contact force?'],
      choices: ['Newton', 'The cart', 'Equal pushes'], answer: 2,
      watch: 'Look at the two arrows during contact, then compare speeds.',
      done: s => s.skate.t >= 1,
      why: ['They push each other equally in opposite directions. The lighter cart gains more speed.',
        'Each feels 200 N in opposite directions. The pushes act on different objects, so they do not cancel on either one.',
        'Taking right as positive, the cart receives +200 N and Newton −200 N. Their accelerations are +10 and about −2.86 m/s².']
    },
    {
      name: 'Challenge', scene: 'push-ice', action: 'push-2s',
      question: ['Can you get the apple cart to 6 m/s? Pick a push for two seconds.',
        'Start a 50 kg cart from rest. Reach 6 m/s in two seconds on frictionless ice.',
        'Choose a constant net force to take 50 kg from rest to 6 m/s in 2 s. Derive your choice from Δv/Δt.'],
      watch: 'Check the speed when the two-second push ends.',
      done: s => s.push.released
    }
  ];
  const free = lessons.length;
  let index, pick, force = 100;
  function button(parent, text, fn, primary = false) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (primary) b.className = 'primary';
    b.onclick = fn;
    parent.append(b);
    return b;
  }
  function mark(i) {
    index = i;
    lab.classList.remove('ng-running');
    lab.classList.toggle('ng-guided', i !== free);
    lab.classList.toggle('ng-simple', i !== free && level.selectedIndex === 0);
    get('guide').hidden = i === free;
    Array.from(route.children).forEach((b, j) => {
      if (i === j) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  }
  // Side panel presets and the reading links always open the unrestricted lab.
  lab.addEventListener('newton-mode', () => mark(free));
  function start(i, focus = true) {
    if (i === free) {
      mark(free);
      if (focus) lab.querySelector('.ng-mode[aria-selected=true]').focus();
      return;
    }
    const lesson = lessons[i];
    api.scenario(lesson.scene, false);
    mark(i);
    options.replaceChildren();
    steps.replaceChildren();
    result.textContent = '';
    prompt.textContent = lesson.question[level.selectedIndex];
    if (lesson.choices) {
      lesson.choices.forEach((text, j) => button(options, text, () => run(j)));
    } else {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = 0;
      slider.max = 220;
      slider.step = 10;
      slider.value = force;
      const label = document.createElement('label');
      const out = document.createElement('output');
      slider.oninput = () => {
        force = Number(slider.value);
        out.value = force + ' N';
        get('force').value = force;
        get('force').dispatchEvent(new Event('input', { bubbles: true }));
      };
      slider.oninput();
      label.append('Push ', slider, out);
      options.append(label);
      button(options, 'Test push', () => run(null), true);
    }
    if (focus) prompt.focus();
  }
  function run(j) {
    const lesson = lessons[index];
    pick = j;
    prompt.textContent = (lesson.choices ? 'You chose “' + lesson.choices[j] + '”. ' : force + ' N · ') + lesson.watch;
    options.replaceChildren();
    prompt.focus({ preventScroll: true });
    get('guide').scrollIntoView({ block: 'start', behavior: 'instant' });
    lab.classList.add('ng-running');
    lab.querySelector('[data-act="' + lesson.action + '"]').click();
  }
  lab.addEventListener('newton-step', () => {
    const lesson = lessons[index], state = api.state();
    if (!lesson.done(state)) return;
    lab.classList.remove('ng-running');
    let pass = true;
    if (lesson.choices) {
      result.textContent = (pick === lesson.answer ? 'You called it! ' : 'Look again. ') + lesson.why[level.selectedIndex];
    } else {
      const speed = state.push.lanes[0].v;
      pass = Math.abs(speed - 6) < 0.01;
      result.textContent = speed.toFixed(1) + ' m/s. ' + (pass
        ? 'Delivery complete! Why does the cart keep moving? What would you change if the load doubled?'
        : 'Try a ' + (speed < 6 ? 'stronger' : 'gentler') + ' push. Keep the time and load the same.');
    }
    if (pass) button(steps, 'Next · ' + (lessons[index + 1]?.name || 'Free lab'), () => start(index + 1), true);
    button(steps, 'Try again', () => start(index));
  });
  [...lessons.map(l => l.name), 'Free lab'].forEach((name, i) => button(route, name, () => start(i)));
  level.onchange = () => start(index, false);
  get('mission').onclick = () => start(free - 1);
  start(0, false);
})();

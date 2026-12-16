(() => {
  const labs = {
    rover: ['robotics-lab', '3D Robotics Lab', 'Compare two timed runs. Slow the right wheel and predict the turn.'],
    movement: ['robot-movement', 'How Robots Move', 'Reach green at two different speeds. Explain what you changed about time.'],
    motors: ['robot-motors', 'Motors & Gears', 'Compare two gear ratios at the same motor speed. Explain the difference in wheel turns.'],
    steering: ['robot-steering', 'Differential Steering', 'Make a quarter turn in place, then make a curved turn. Compare the two paths.'],
    sensors: ['robot-sensors', 'Robot Senses & Braking', 'Stop 20 cm short of the shelf twice at different speeds. Explain why the threshold changed.'],
    programming: ['robot-programming', 'Program a Rover', 'Use a loop to draw a square. Explain which commands belong inside the loop.'],
    academy: ['robot-mission-academy', 'Mission Academy', 'Finish a mission and revise your route to use fewer commands.'],
    intro: ['robotics-engineering-intro', 'Robot brains', 'Change one sensor input and predict the motor response.'],
    dash: ['dash-dot-lab', 'Dash & Dot', 'Plan a delivery with a turn. Fix one command if Dash misses.'],
    bug: ['bug-bots', 'Bug Bots', 'Compare two walking patterns. Which keeps more feet on the ground?'],
    nxt: ['nxt-robot-lab', 'LEGO NXT', 'Measure how far a wheel travels in one turn. Predict the distance for three.'],
    build: ['robot-build-studio', 'Robot Build Studio', 'Choose a gear ratio for a load and explain the tradeoff in speed.'],
    car: ['robot-car-pilot', 'ELEGOO car', 'Drive a route, then reproduce it with blocks. Measure the final error.'],
    arms: ['robot-arms', 'Robot arms', 'Stack two blocks and identify a point the gripper cannot reach.'],
    fusion: ['sensor-fusion', 'Sensor fusion', 'Compare a filtered reading with a drifting gyro and a noisy accelerometer.'],
    map: ['robot-mapping-localization', 'Mapping & localization', 'Scan a room and explain which observation narrowed down your location.'],
    plan: ['motion-planning', 'Motion planning', 'Run two planners on the same course. Compare distance and clearance.'],
    learn: ['robot-reinforcement-learning', 'Learning from rewards', 'Change one reward and check whether the robot still finds its charger.']
  };
  const paths = {
    k2: {
      grade: 'K–2', title: 'Little Roboticists', ready: 'Teacher-led. Practice forward, turn and stop together.',
      steps: ['dash', 'rover', 'intro', 'bug', 'academy'],
      tasks: {
        academy: 'With a partner, count the squares and deliver the books in Special Delivery.',
        rover: 'Drive from blue to green. Let go before you reach the ring.',
        dash: 'Point to where Dash will stop. Try one move, then add a turn.',
        intro: 'Pretend your hand is a sensor. Show what the wheels should do when a wall is close.',
        bug: 'Watch the legs. Clap each time the front left foot touches down.'
      },
      finish: 'With a partner, act out a delivery. One person gives directions and the other moves like a robot.'
    },
    '3-5': {
      grade: '3–5', title: 'Robot Inventors', ready: 'Use left and right turns and count steps along a route.',
      steps: ['intro', 'dash', 'rover', 'movement', 'steering', 'sensors', 'programming', 'bug', 'nxt', 'car', 'academy'],
      finish: 'Run the same delivery three times. Mark each stopping point and explain one change that improved accuracy.'
    },
    '6-8': {
      grade: '6–8', title: 'Robotics Engineers', ready: 'Read a short block sequence and measure distance in centimeters.',
      steps: ['intro', 'rover', 'movement', 'motors', 'steering', 'sensors', 'programming', 'nxt', 'build', 'car', 'arms', 'map', 'plan', 'academy'],
      finish: 'Design a warehouse pickup. Sketch the route, mark the arm’s reach and defend your choice of path.'
    },
    '9-12': {
      grade: '9–12', title: 'Autonomous Systems', ready: 'Read a graph, compare ratios and trace an if–then rule.',
      steps: ['rover', 'motors', 'steering', 'sensors', 'programming', 'build', 'car', 'arms', 'fusion', 'map', 'plan', 'learn', 'academy'],
      finish: 'Compare a planned route with a learned strategy. Identify one failure mode for each and propose a controlled test.'
    }
  };

  const hub = document.getElementById('robot-pathways');
  const current = Object.keys(labs).find(key => location.pathname.endsWith('/' + labs[key][0] + '.html'));
  if (!hub && !current) return;
  const root = hub || document.createElement('nav');
  root.className = 'robot-path';
  if (!hub) {
    root.setAttribute('aria-label', 'Robotics pathway');
    const old = document.querySelector('.ra-series, .rei-series, .bb-series, .rb-series, .nxt-series');
    if (old) old.replaceWith(root);
    else document.querySelector('main').append(root);
  }

  const available = Object.keys(paths).filter(id => hub || paths[id].steps.includes(current));
  const requested = new URLSearchParams(location.search).get('robotPath');
  const preferred = current === 'dash' ? 'k2' : current === 'learn' || current === 'fusion' ? '9-12' : '6-8';
  let selected = available.includes(requested) ? requested : available.includes(preferred) ? preferred : available[0];

  function render() {
    const {grade, title, steps, ready, tasks, finish} = paths[selected];
    const index = steps.indexOf(current);
    const link = key => (hub ? 'lessons/computer-science/robotics/' : '') + labs[key][0] + '.html?robotPath=' + selected;
    const task = key => tasks?.[key] || labs[key][2];
    const choices = available.map(id => `<button type="button" data-grade="${id}" aria-pressed="${id === selected}">${paths[id].grade}</button>`).join('');
    const previous = steps[index - 1];
    const next = steps[index + 1];
    root.innerHTML = `<div class="rp-bar">
      <strong>${hub ? 'Choose a grade' : 'Grade pathways'}</strong>
      <div role="group" aria-label="Grade pathways">${choices}</div>
      ${hub ? '<span>Simulator • No kit required</span>' : `<a href="../../../steam-lessons.html?robotPath=${selected}#module-robotics">All pathways ↗</a>`}
    </div>
    <div aria-live="polite">
      <h3>${title} · ${hub ? steps.length + ' labs' : 'Step ' + (index + 1) + ' of ' + steps.length}</h3>
      ${hub ? `<p><b>Before you start</b> · ${ready}</p>
        <ol>${steps.map((key, i) => `<li><a href="${link(key)}"><b>${i + 1} · ${labs[key][1]} →</b>${task(key)}</a></li>`).join('')}</ol>`
        : `<p>${previous ? `<a href="${link(previous)}">← Review ${labs[previous][1]}</a> · ${task(previous)}` : ready}</p>
          <p><b>Before moving on</b> · ${task(current)}</p>`}
      ${hub || !next ? `<p><b>Final challenge</b> · ${finish}</p>` : ''}
      ${next ? `<a class="rp-go" href="${link(next)}">${hub ? 'Start' : 'Next'} · ${labs[next][1]} →</a>` : `<a class="rp-go" href="../../../steam-lessons.html?robotPath=${selected}#module-robotics">Return to grades ${grade} →</a>`}
    </div>`;
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-grade]');
    if (!button) return;
    selected = button.dataset.grade;
    const url = new URL(location.href);
    url.searchParams.set('robotPath', selected);
    history.replaceState(history.state, '', url);
    render();
    root.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  render();
})();

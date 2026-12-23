(() => {
  const get = id => document.getElementById(id);
  const court = get('court'), serve = get('serve'), status = get('rally-status');
  const ball = get('rally-ball'), trail = get('rally-trail'), boost = get('boost');
  const player = get('human-pad'), cpu = get('cpu-pad');
  const clamp = y => Math.max(36, Math.min(284, y));
  const keys = new Set();
  let x, y, vx, vy, left, right, hits, state, us = 0, them = 0;
  const history = [];
  function draw() {
    player.setAttribute('y', left - 36);
    cpu.setAttribute('y', right - 36);
    ball.setAttribute('cx', x);
    ball.setAttribute('cy', y);
    trail.setAttribute('d', history.length ? 'M' + history.join(' L') : '');
  }
  function ready(message) {
    loop.pause();
    state = Math.max(us, them) === 3 ? 'finished' : 'ready';
    get('human-score').textContent = us;
    get('cpu-score').textContent = them;
    status.textContent = message;
    serve.textContent = state === 'finished' ? 'Rematch' : '▶ Serve';
    x = 400;
    left = right = y = 160;
    hits = history.length = 0;
    draw();
  }
  function pause() {
    if (state !== 'playing') return;
    loop.pause();
    keys.clear();
    state = 'paused';
    status.textContent = 'Paused · Press Space or Resume to continue.';
    serve.textContent = 'Resume';
  }
  function toggle() {
    if (state === 'playing') return pause();
    if (state === 'finished') {
      us = them = 0;
      ready('');
    }
    if (state === 'ready') {
      vx = -320;
      vy = (us + them) % 2 ? -84 : 84;
    }
    state = 'playing';
    serve.textContent = 'Pause';
    status.textContent = 'Rally in play · First to 3 wins.';
    court.focus({preventScroll:true});
    loop.resume();
  }
  function bounce(center, direction) {
    const angle = Math.max(-1, Math.min(1, (y-center)/36)) * 1.02;
    hits++;
    const speed = boost.checked ? Math.min(680, 330 + hits*32) : 330;
    vx = direction * speed * Math.cos(angle);
    vy = speed * Math.sin(angle);
    x = direction > 0 ? 55 : 745;
  }
  function step(dt) {
    left = clamp(left + (keys.has('ArrowDown') - keys.has('ArrowUp')) * 400 * dt);
    // The opponent has limited reach and reads the current ball height, not its destination.
    const target = vx > 0 ? y : 160;
    right = clamp(right + Math.sign(target-right) * Math.min(Math.abs(target-right), 180*dt));
    const oldX = x;
    x += vx*dt;
    y += vy*dt;
    if (y < 10 || y > 310) {
      y = y < 10 ? 20-y : 620-y;
      vy *= -1;
    }
    if (oldX >= 55 && x < 55 && Math.abs(y-left) <= 44) bounce(left, 1);
    if (oldX <= 745 && x > 745 && Math.abs(y-right) <= 44) bounce(right, -1);
    if (x < 0 || x > 800) {
      if (x > 800) us++;
      else them++;
      const verdict = us === 3 ? 'You win!' : them === 3 ? 'CPU wins.' : x > 800 ? 'Your point!' : 'CPU point.';
      ready(verdict + ' Score ' + us + ' to ' + them + ' · ' + hits + (hits === 1 ? ' return' : ' returns'));
    }
  }
  const loop = SimKit.loop(dt => {
    while (dt > 0 && state === 'playing') {
      const slice = Math.min(dt, 1/120);
      step(slice);
      dt -= slice;
    }
    if (state !== 'playing') return;
    history.push(x + ',' + y);
    if (history.length > 7) history.shift();
    draw();
  }, {el:court, maxDt:0.05});
  serve.addEventListener('click', toggle);
  get('reset-rally').addEventListener('click', () => {
    us = them = 0;
    ready('New match · First to 3 wins.');
  });
  court.addEventListener('keydown', e => {
    if (!['ArrowUp','ArrowDown',' '].includes(e.key)) return;
    e.preventDefault();
    if (e.key === ' ') {
      if (!e.repeat) toggle();
    } else keys.add(e.key);
  });
  window.addEventListener('keyup', e => keys.delete(e.key));
  court.addEventListener('blur', () => keys.clear());
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) pause();
    }).observe(court);
  }
  function move(e) {
    const box = court.getBoundingClientRect();
    left = clamp((e.clientY-box.top)*320/box.height);
    player.setAttribute('y', left - 36);
  }
  court.addEventListener('pointerdown', e => {
    court.setPointerCapture(e.pointerId);
    court.focus({preventScroll:true});
    move(e);
  });
  court.addEventListener('pointermove', e => {
    if (court.hasPointerCapture(e.pointerId) || (state === 'playing' && e.pointerType === 'mouse')) move(e);
  });
  ready('First to 3 wins. Get the ball past the pink paddle.');
})();

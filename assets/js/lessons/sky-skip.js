(() => {
  const get = id => document.getElementById(id);
  const power = get('power'), gravity = get('gravity'), launch = get('launch');
  const robot = get('jumper'), report = get('report');
  let duration, elapsed, attempts = 0;
  // Constant horizontal speed, vertical launch speed proportional to power.
  function position(t) {
    return [66 + 305*t, 180 - 5*power.value*t + 400*gravity.value*t*t];
  }
  function draw(t) {
    const [x,y] = position(t);
    robot.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }
  function preview() {
    duration = power.value / (80 * gravity.value);
    get('power-value').value = power.value + '%';
    const [x] = position(duration);
    const [,peak] = position(duration/2);
    get('guide-arc').setAttribute('d', 'M66 180 Q'+(66+x)/2+' '+(2*peak-180)+' '+x+' 180');
    draw(0);
    if (attempts) report.textContent = 'Watch the dotted path. Where will you land?';
  }
  function finish() {
    loop.pause();
    draw(duration);
    const [x] = position(duration);
    report.textContent = 'Try ' + ++attempts + ' · ' + (x < 328 ? 'Short! Add power or lower gravity.' :
      x > 424 ? 'Too far! Reduce power or raise gravity.' : 'Landed! Switch gravity and try again.');
    launch.textContent = 'Jump again ↗';
    power.disabled = gravity.disabled = false;
    launch.removeAttribute('aria-disabled');
  }
  const loop = SimKit.loop(dt => {
    elapsed += dt;
    if (elapsed >= duration) finish();
    else draw(elapsed);
  }, {el:get('play'), maxDt:0.05});
  loop.pause();
  power.addEventListener('input', preview);
  gravity.addEventListener('change', preview);
  launch.addEventListener('click', () => {
    if (launch.hasAttribute('aria-disabled')) return;
    elapsed = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    power.disabled = gravity.disabled = true;
    launch.setAttribute('aria-disabled', 'true');
    report.textContent = 'In flight…';
    loop.resume();
  });
  preview();
})();

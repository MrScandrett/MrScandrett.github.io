// Desktop presentation only. Headsets use the scene's existing world-space panels.
export function sceneHud(canvas, title, objective, award) {
  const stage = canvas.parentElement;
  const strip = document.createElement('div');
  strip.className = 'mission-strip';
  const label = document.createElement('strong');
  const track = document.createElement('div');
  track.className = 'mission-track';
  track.setAttribute('aria-hidden','true');
  strip.append(label, track);
  stage.before(strip);
  const slate = document.createElement('div');
  slate.className = 'mission-slate';
  const heading = document.createElement('strong');
  const detail = document.createElement('span');
  slate.append(heading,detail);
  stage.append(slate);
  let timer, finished = false;
  function dismiss() {
    clearTimeout(timer);
    slate.hidden = true;
  }
  function show(name, line, duration) {
    clearTimeout(timer);
    heading.textContent = name;
    detail.textContent = line;
    slate.hidden = false;
    timer = setTimeout(dismiss, duration);
  }
  // The title never captures a click or delays entering the scene.
  for (const event of ['pointerdown','keydown']) document.addEventListener(event,dismiss,true);
  show(title,objective,4200);
  return (items, unit) => {
    const done = items.filter(item => item.done).length;
    strip.hidden = !items.length;
    label.textContent = done + ' / ' + items.length + ' ' + unit;
    track.replaceChildren(...items.map(item => {
      const mark = document.createElement('span');
      mark.className = item.done ? 'complete' : item.started ? 'started' : '';
      if (item.started) mark.style.setProperty('--portion', item.started*100+'%');
      mark.title = item.name;
      return mark;
    }));
    const complete = items.length > 0 && done === items.length;
    strip.classList.toggle('earned',complete);
    if (complete && !finished) {
      slate.classList.add('earned');
      show('✦  ' + award, done + ' / ' + items.length + ' ' + unit, 4600);
    }
    finished = complete;
  };
}

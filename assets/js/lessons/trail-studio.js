/* Keep studio controls separate from the downloadable game engine. */
(function () {
  'use strict';
  var studio = document.getElementById('lab');
  var editor = document.getElementById('lab-config');
  var status = document.getElementById('lab-status');
  var fullscreen = document.getElementById('studio-fullscreen');
  var lesson = document.getElementById('studio-lesson');
  var open = document.getElementById('studio-open');
  var anchor = document.createComment('Trail studio lesson position');
  studio.before(anchor);
  document.body.appendChild(studio);
  var key = 'classroomos-trail-studio-draft-v1';
  function setOpen(value) {
    // Moving the studio drops full screen, so leave it alone when it is already in place.
    if (value) { if (studio.parentNode !== document.body) document.body.appendChild(studio); }
    else anchor.after(studio);
    studio.classList.toggle('studio-open', value);
    open.hidden = value;
    lesson.hidden = !value;
    if (!value) studio.scrollIntoView({ block: 'start' });
  }
  lesson.addEventListener('click', async function () {
    if (document.fullscreenElement === studio) await document.exitFullscreen();
    setOpen(false);
    open.focus();
  });
  open.addEventListener('click', function () { setOpen(true); lesson.focus(); });
  fullscreen.addEventListener('click', async function () {
    setOpen(true);
    try {
      if (document.fullscreenElement === studio) await document.exitFullscreen();
      else if (studio.requestFullscreen) await studio.requestFullscreen();
      else throw new Error('Fullscreen unavailable');
    } catch (e) {
      status.className = 'ok';
      status.textContent = 'Full-window studio is active. Browser fullscreen is unavailable here.';
    }
  });
  document.addEventListener('fullscreenchange', function () {
    fullscreen.textContent = document.fullscreenElement === studio ? 'Exit fullscreen' : 'Fullscreen';
  });
  editor.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault(); document.getElementById('lab-run').click();
    }
  });
  function save() {
    try { localStorage.setItem(key, JSON.stringify({ text: editor.value, preset: document.getElementById('lab-preset').value })); } catch (e) { /* Editing remains available without storage. */ }
  }
  editor.addEventListener('input', save);
  // Browsing templates must not replace the saved student design.
  document.getElementById('lab-reset').addEventListener('click', save);
  try {
    var draft = JSON.parse(localStorage.getItem(key));
    if (draft && typeof draft.text === 'string') {
      editor.value = draft.text;
      if (Array.from(document.getElementById('lab-preset').options).some(function (option) { return option.value === draft.preset; })) document.getElementById('lab-preset').value = draft.preset;
      studio.dataset.draft = 'true';
    }
  } catch (e) { /* Ignore unavailable or outdated drafts. */ }
})();

// Keep the editor and game mounted when switching panes at every screen size.
(function () {
  var studio = document.getElementById('lab');
  var panes = studio.querySelectorAll('[data-pane]');
  function showPane(name) {
    studio.dataset.active = name;
    document.getElementById('lab-game')._trail?.pauseAudio(name==='design');
    panes.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.pane === name));
    });
  }
  panes.forEach(function (button) {
    button.addEventListener('click', function () { showPane(button.dataset.pane); });
  });
  function showResult() {
    var failed = document.getElementById('lab-status').classList.contains('bad');
    showPane(failed ? 'design' : 'play');
    if (!failed) studio.querySelector('.studio-preview').scrollTop = 0;
  }
  document.getElementById('lab-run').addEventListener('click', showResult);
  document.getElementById('lab-reset').addEventListener('click', showResult);
  document.getElementById('lab-preset').addEventListener('change', showResult);
  document.getElementById('lab-download').addEventListener('click', function () {
    showPane('design');
  });
})();

(() => {
  const preset = document.getElementById('lab-preset');
  const requested = new URLSearchParams(location.search).get('expedition');
  // Open a lesson link without saving over the student's existing draft.
  if (Object.hasOwn(TRAIL_PRESETS, requested)) {
    preset.value = requested;
    document.getElementById('lab-config').value = JSON.stringify(TRAIL_PRESETS[requested].config, null, 2);
    document.getElementById('lab-run').click();
  }
  const example = document.getElementById('flight-example');
  const dialog = document.getElementById('flight-window');
  function update() { example.hidden = preset.value !== 'earhart'; }
  preset.addEventListener('change', update);
  update();
  document.getElementById('fly-example').onclick = () => {
    const frame = document.createElement('iframe');
    frame.title = 'Amelia Earhart · World flight';
    frame.src = '../../humanities/pioneers/amelia-earhart.html#flight';
    frame.onload = () => {
      const doc = frame.contentDocument;
      const style = doc.createElement('style');
      style.textContent = 'body > :not(#main), #main > :not(#flight){display:none!important} #main{margin:0;padding:0;max-width:none}';
      doc.head.append(style);
      frame.contentWindow.scrollTo(0, 0);
    };
    document.getElementById('lab-game')._trail?.pauseAudio(true);
    dialog.append(frame);
    dialog.showModal();
  };
  dialog.onclose = () => {
    dialog.querySelector('iframe')?.remove();
    document.getElementById('lab-game')._trail?.pauseAudio(false);
  };
})();

// A lesson link launches directly. Otherwise wait for an explicit selection.
(() => {
  const studio = document.getElementById('lab');
  const select = document.getElementById('lab-preset');
  const host = document.getElementById('lab-game');
  const run = document.getElementById('lab-run');
  const menu = document.createElement('dialog');
  menu.className = 'trail-atlas';
  menu.setAttribute('aria-labelledby', 'atlas-title');
  menu.innerHTML = '<header><div><small>TRAIL GAME STUDIO</small><h2 id="atlas-title">Choose a journey</h2></div><button type="button">Back to game</button></header><div class="atlas-grid"></div>';
  studio.append(menu);
  const back = menu.querySelector('button');
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'btn ghost';
  select.before(launch);
  select.hidden = true;
  studio.querySelector('label[for=lab-preset]').hidden = true;
  const periods = {
    rome:['200 CE','🏺','Roads to Rome'], silk:['801','🐪','Silk Road Caravan'],
    magellan:['1519–22','⛵','Magellan & Elcano'], corps:['1804–05','🛶','Lewis & Clark'],
    oregon:['1848','🐂','Oregon Trail'], gold:['1849','⛏️','California Gold Rush'],
    zambezi:['1858','🚢','Livingstone'], earhart:['1937','✈️','Amelia Earhart'],
    sub:['1977','🌊','Deep-Sea Descent'], mars:['Future','🚀','Mission to Mars']
  };
  const grid = menu.querySelector('.atlas-grid');
  for (const key of Object.keys(TRAIL_PRESETS).sort((a,b) =>
    (parseInt(periods[a]?.[0]) || Infinity) - (parseInt(periods[b]?.[0]) || Infinity))) {
    const cfg = TRAIL_PRESETS[key].config;
    const [year, icon, title] = periods[key] || [cfg.era || '', '🧭', cfg.title];
    const card = document.createElement('button');
    card.type = 'button';
    card.dataset.preset = key;
    card.innerHTML = '<span aria-hidden="true"></span><small></small><b></b><em></em>';
    [icon, year, title, cfg.start + ' → ' + cfg.goalName].forEach((value,i) => card.children[i].textContent = value);
    const plate = document.createElement('canvas');
    plate.width = 320;
    plate.height = 120;
    const paint = plate.getContext('2d');
    if (paint) {
      TrailVista(paint,key);
      card.firstElementChild.replaceChildren(plate);
    }
    card.onclick = () => {
      menu.close();
      select.value = key;
      select.dispatchEvent(new Event('change'));
      launch.focus({preventScroll:true});
    };
    grid.append(card);
  }
  function sync() {
    studio.dataset.look = host.querySelector('.tr')?.dataset.look || select.value;
    launch.textContent = '↶ Adventures · ' + (periods[select.value]?.[0] || select.value);
  }
  function open() {
    host.querySelector('.tr-actions button[aria-pressed="true"]')?.click();
    back.hidden = !host._trail && !studio.dataset.draft;
    back.textContent = host._trail ? 'Back to game' : 'Open saved design';
    for (const card of grid.children) card.setAttribute('aria-current', String(!!host._trail && card.dataset.preset === select.value));
    host._trail?.pauseAudio(true);
    menu.showModal();
  }
  menu.addEventListener('close',()=>host._trail?.pauseAudio(studio.dataset.active==='design'));
  back.onclick = () => { menu.close(); if (!host._trail) run.click(); };
  menu.oncancel = event => { if (!host._trail) { event.preventDefault(); if (!back.hidden) back.click(); } };
  launch.onclick = open;
  new MutationObserver(sync).observe(host, {childList:true});
  sync();
  if (!host._trail) open();
})();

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
    if (value) document.body.appendChild(studio);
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
  document.getElementById('lab-preset').addEventListener('change', save);
  document.getElementById('lab-reset').addEventListener('click', save);
  try {
    var draft = JSON.parse(localStorage.getItem(key));
    if (draft && typeof draft.text === 'string') {
      editor.value = draft.text;
      if (Array.from(document.getElementById('lab-preset').options).some(function (option) { return option.value === draft.preset; })) document.getElementById('lab-preset').value = draft.preset;
      document.getElementById('lab-run').click();
    }
  } catch (e) { /* Ignore unavailable or outdated drafts. */ }
})();

// Keep the editor and game mounted when switching panes at every screen size.
(function () {
  var studio = document.getElementById('lab');
  var panes = studio.querySelectorAll('[data-pane]');
  function showPane(name) {
    studio.dataset.active = name;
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
  if (Object.hasOwn(expeditionTemplates, requested)) {
    preset.value = requested;
    document.getElementById('lab-config').value = JSON.stringify(expeditionTemplates[requested].config, null, 2);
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
    dialog.append(frame);
    dialog.showModal();
  };
  dialog.onclose = () => dialog.querySelector('iframe')?.remove();
})();

// Adventure tickets, and studio chrome that takes on the running game's look.
(() => {
  const studio = document.getElementById('lab');
  const select = document.getElementById('lab-preset');
  const host = document.getElementById('lab-game');
  if (typeof TRAIL_PRESETS !== 'object') return;
  const icons = { oregon: '🐂', gold: '⛏️', corps: '🛶', zambezi: '🚢', earhart: '✈️', mars: '🚀', silk: '🐪', sub: '🫧' };
  const picker = document.createElement('div');
  picker.className = 'trail-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Choose an adventure');
  Array.from(select.options).forEach(option => {
    const config = TRAIL_PRESETS[option.value].config;
    const card = document.createElement('button');
    card.type = 'button';
    card.dataset.preset = option.value;
    card.dataset.look = config.look || option.value;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = icons[card.dataset.look] || '🧭';
    const name = document.createElement('b');
    name.textContent = config.title;
    const era = document.createElement('small');
    era.textContent = config.era || '';
    card.append(icon, name, era);
    card.onclick = () => {
      select.value = option.value;
      select.dispatchEvent(new Event('change'));
    };
    picker.append(card);
  });
  studio.querySelector('.studio-toolbar').prepend(picker);
  studio.classList.add('has-picker');

  function sync() {
    picker.querySelectorAll('button').forEach(card => card.setAttribute('aria-pressed', String(card.dataset.preset === select.value)));
    const game = host.querySelector('.tr');
    if (game) studio.dataset.look = game.dataset.look;
  }
  select.addEventListener('change', sync);
  new MutationObserver(sync).observe(host, { childList: true });
  sync();
})();

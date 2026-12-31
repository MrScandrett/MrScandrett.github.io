/* guitar-path.js: one place to start the guitar lesson.
 *
 * instrument-workspace.js makes a Home of tool tiles and instrument-stations.js a second directory of
 * lesson sections. On the guitar page this replaces both with one numbered path of steps (some open a
 * tool, some a lesson section), then the tools and reference pages, each listed once. The button in the
 * hero opens the next step, and only the open step shows: <main data-guitar-view="home|tool|lesson">.
 *
 * It is a layer over those two scripts: links are plain #ids they already know how to open, and it
 * watches which view they show. Ticks live in one localStorage key, { done: { anatomy: true }, last: 'setup' }.
 */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- the path (pure; tested in Node) */
  var PHASES = [
    { name: 'First sounds', steps: [
      { id: 'first-sound', title: 'Tune your strings', about: 'Meet the six strings and play each one.', tool: true },
      { id: 'anatomy', title: 'Strings and frets', about: 'What the parts do, and three kinds of numbers.' },
      { id: 'setup', title: 'Hold the guitar', about: 'Sit well, place both hands, and make a clean note.' },
      { id: 'reading', title: 'Read tab', about: 'Lines are strings. Numbers are frets.' }
    ] },
    { name: 'First music', steps: [
      { id: 'progressions', title: 'Change between two chords', about: 'Em and Am, in steady time.', tool: true },
      { id: 'playapiece', title: 'Play a piece', about: 'Ode to Joy, a blues riff, and three more.' }
    ] },
    { name: 'How chords work', steps: [
      { id: 'intervals', title: 'Intervals', about: 'Measure the distance between two notes.' },
      { id: 'chordtypes', title: 'Chord types', about: 'Why major, minor and 7th chords sound different.' },
      { id: 'triad-assistance', title: 'Build a triad', about: 'Make a chord one note at a time.' }
    ] },
    { name: 'Go deeper', steps: [
      { id: 'arpeggios', title: 'Triad routes', about: 'Follow chord tones across the neck.' },
      { id: 'voicings', title: 'Voicings', about: 'Same chord, different arrangement.' },
      { id: 'next-pieces', title: 'Choose your next piece', about: 'Pick something to keep working on.' },
      { id: 'check', title: 'Look back', about: 'Explain what you learned in your own words.' }
    ] }
  ];
  var STEPS = PHASES.reduce(function (all, phase) { return all.concat(phase.steps); }, []);
  /* Students who said they have played before (First sound's question) start further along. */
  var START_AT = { intermediate: 'progressions', advanced: 'intervals' };

  function indexOf(id) {
    for (var i = 0; i < STEPS.length; i++) if (STEPS[i].id === id) return i;
    return -1;
  }
  /* The step to open next: the one left unfinished, else the first undone one after it, else any
     undone one, else null when the whole path is ticked. */
  function nextStep(state, level) {
    var done = state.done || {}, at = indexOf(state.last);
    if (at < 0) at = Math.max(0, indexOf(START_AT[level]));
    for (var i = 0; i < STEPS.length; i++) {
      var step = STEPS[(at + i) % STEPS.length];
      if (!done[step.id]) return step;
    }
    return null;
  }
  function countDone(state) {
    return STEPS.filter(function (s) { return state.done && state.done[s.id]; }).length;
  }
  /* Saved data can be edited or come from an older version: keep only steps that exist. */
  function cleanState(raw) {
    var state = { done: {}, last: null };
    if (!raw || typeof raw !== 'object') return state;
    STEPS.forEach(function (s) { if (raw.done && raw.done[s.id] === true) state.done[s.id] = true; });
    if (indexOf(raw.last) >= 0) state.last = raw.last;
    return state;
  }
  /* The printable guides that go with each step and tool (ids in guitar-guides-*.js). */
  var PRINTS = {
    'first-sound': ['parts-and-tuning'], anatomy: ['parts-and-tuning', 'note-map'], setup: ['hands-and-fingers'], reading: ['reading-tab', 'tab-symbols'],
    progressions: ['open-chords', 'chords-in-keys'], playapiece: ['rhythm', 'picking'],
    intervals: ['intervals'], chordtypes: ['chord-recipes', 'color-chords'], 'triad-assistance': ['chord-recipes'],
    arpeggios: ['caged'], voicings: ['barre-chords', 'caged'], 'next-pieces': ['practice-plan'], check: ['practice-plan'],
    encyclopedia: ['open-chords', 'barre-chords', 'color-chords'], builder: ['chord-recipes'], scales: ['major-scale', 'minor-scale', 'pentatonic-blues'], guitarTechnique: ['hands-and-fingers'], techniques: ['techniques', 'picking']
  };
  var api = { PRINTS: PRINTS, PHASES: PHASES, STEPS: STEPS, nextStep: nextStep, countDone: countDone, cleanState: cleanState };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------------------------------------------------------------- the page */
  var KEY = 'classroomos:guitar-path:v1';
  var TOOLS = [
    ['encyclopedia', '📚', 'Chord library', 'Any chord, any key.'],
    ['builder', '🧱', 'Chord builder', 'Pick notes, get a name.'],
    ['scales', '🪜', 'Scales', 'Any scale or mode.'],
    ['guitarTechnique', '🖐️', 'Finger exercises', 'Hanon-style patterns.'],
    ['techniques', '👂', 'Techniques', 'Hear 28 ways to play a note.'],
    ['guides', '🖨️', 'Printable guides', 'One page each, to keep.']
  ];
  var MORE = [
    ['history', 'Guitar history'], ['pane-vocab', 'Vocabulary'], ['pane-practice', 'My practice list'],
    ['worksheet', 'Make a worksheet'], ['performer-guide', 'Take-home page'], ['pane-guide', 'For teachers']
  ];

  function read(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
  function el(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }

  function init() {
    var main = document.getElementById('main-content');
    var app = document.getElementById('guitarWorkspace');
    var home = app && app.querySelector('.iw-home');
    var stations = window.InstrumentStations;
    var start = document.getElementById('guitarStart');
    if (!main || !home || !stations || !start) return; /* the two original directories still work */

    var saved = read(KEY);
    if (!saved) {
      /* Carry over "Mark … done" ticks from the shared six-stage pathway, once. */
      var old = (read('classroomos:instrument-pathway:v1') || {}).guitar || {};
      saved = { done: { anatomy: old.meet, setup: old.setup, reading: old.read, check: old.check } };
    }
    var state = cleanState(saved);
    function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
    function level() { return (read('classroomos:performer-guide:v1') || {}).level; }

    /* ---- Home: the path, then tools, then reference */
    var heading = el('div', 'gp-heading');
    el('h2', null, 'Your guitar path', heading).id = 'guitarPathTitle';
    var count = el('span', 'gp-count', null, heading);
    var bar = app.querySelector(':scope > .creation-app-toolbar');
    bar.prepend(heading);

    var rows = {};
    home.replaceChildren();
    home.setAttribute('aria-labelledby', 'guitarPathTitle');
    var phases = el('div', 'gp-phases', null, home);
    var number = 0;
    PHASES.forEach(function (phase) {
      var box = el('section', 'gp-phase', null, phases);
      el('h3', null, phase.name, box);
      var list = el('ol', 'gp-steps', null, box);
      list.start = number + 1;
      phase.steps.forEach(function (step) {
        var n = ++number;
        var li = el('li', 'gp-step', null, list);
        var tick = el('button', 'gp-tick', null, li);
        tick.type = 'button';
        el('span', 'gp-dot', null, tick);
        tick.addEventListener('click', function () {
          if (state.done[step.id]) delete state.done[step.id]; else state.done[step.id] = true;
          save(); paint();
        });
        var link = el('a', 'gp-link' + (step.id === 'first-sound' ? ' iw-start' : ''), null, li);
        link.href = '#' + step.id;
        el('strong', null, step.title, link);
        el('span', null, step.about, link);
        rows[step.id] = { li: li, tick: tick, link: link, number: n, step: step };
      });
    });

    function shelf(name, cls) {
      var box = el('section', 'gp-shelf ' + cls, null, home);
      el('h3', null, name, box);
      return el('div', 'gp-shelf-items', null, box);
    }
    var tools = shelf('Tools, any time', 'gp-tools');
    TOOLS.forEach(function (t) {
      var a = el('a', 'gp-tool', null, tools);
      a.href = '#' + t[0];
      el('span', 'gp-tool-icon', t[1], a).setAttribute('aria-hidden', 'true');
      var copy = el('span', null, null, a);
      el('strong', null, t[2], copy);
      el('span', null, t[3], copy);
    });
    var more = shelf('Practice and reference', 'gp-more');
    var practice = app.querySelector('.pr-entry'); /* Practice Room links, from the toolbar */
    if (practice) more.appendChild(practice);
    MORE.forEach(function (m) { el('a', 'gp-ref', m[1], more).href = '#' + m[0]; });
    app.querySelectorAll('.iw-panel[aria-label$=" help"]').forEach(function (panel) {
      var label = panel.getAttribute('aria-label');
      var b = el('button', 'gp-ref', label === 'Guitar help' ? 'How the tools work' : label, more);
      b.type = 'button';
      b.addEventListener('click', function () {
        document.dispatchEvent(new CustomEvent('instrument-reveal', { detail: panel.id }));
      });
    });

    /* ---- the end of a step: back, or done and on to the next */
    var foot = el('nav', 'gp-foot');
    foot.setAttribute('aria-label', 'Guitar path');
    var current = null;
    /* Fresh links for every view: opening a step runs in the middle of the click that asked for it,
       so a link that was re-aimed at the following step would skip one. */
    function paintFoot() {
      foot.replaceChildren();
      var step = current, i = step ? indexOf(step.id) : 0, after = STEPS[i + 1];
      var prev = el('a', 'gp-prev', i ? '‹ ' + STEPS[i - 1].title : '‹ Guitar path', foot);
      prev.href = i ? '#' + STEPS[i - 1].id : '#stations';
      var ids = view === 'tool' ? Object.keys(PRINTS).filter(function (id) { return openPanel().querySelector('#' + id); }) : [shown];
      var guides = global.GuitarGuides ? global.GuitarGuides.GUIDES.filter(function (g) { return ids.some(function (id) { return (PRINTS[id] || []).indexOf(g.id) >= 0; }); }) : [];
      if (guides.length) {
        var prints = el('p', 'gp-prints', '🖨️ Print a guide: ', foot);
        guides.forEach(function (g) { el('a', null, g.title, prints).href = '#guide-' + g.id; });
      }
      if (!step) return;
      var next = el('a', 'gp-done', after ? '✓ Done. Next: ' + after.title + ' ›' : '✓ Done. Finish the path', foot);
      next.href = after ? '#' + after.id : '#stations';
      next.addEventListener('click', function () { state.done[step.id] = true; save(); paint(); });
    }

    function paint() {
      var upcoming = nextStep(state, level()), done = countDone(state);
      count.textContent = done + ' of ' + STEPS.length + ' done';
      STEPS.forEach(function (step) {
        var r = rows[step.id], on = !!state.done[step.id];
        r.li.classList.toggle('is-done', on);
        r.li.classList.toggle('is-next', step === upcoming);
        if (step === upcoming) r.link.setAttribute('aria-current', 'step'); else r.link.removeAttribute('aria-current');
        r.tick.firstChild.textContent = on ? '✓' : r.number;
        r.tick.setAttribute('aria-pressed', String(on));
        r.tick.setAttribute('aria-label', 'Step ' + r.number + ', ' + step.title + ': done');
        r.tick.title = on ? 'Done. Press to untick.' : 'Mark done';
      });
      var target = upcoming || STEPS[indexOf('next-pieces')];
      start.href = '#' + target.id;
      start.textContent = !upcoming ? 'Path finished 🎉 Choose a piece'
        : (done || state.last ? 'Continue: ' : 'Start: ') + target.title;
    }

    /* ---- one thing on screen at a time */
    var board = stations.root;
    var lesson = board.querySelector('.ist-view'), lessonBody = board.querySelector('.ist-body');
    var back = app.querySelector('.iw-back');
    var homeButton = stations.rail.querySelector('.ist-home');
    homeButton.textContent = '‹ Home';
    var view = null, shown = null;

    function openPanel() { return app.querySelector('.iw-panel:not([hidden])'); }
    function openLesson() {
      var s = stations.stations.filter(function (x) { return lessonBody.contains(x.el); })[0];
      return s ? s.id : null;
    }
    function setView(name, id) {
      var first = view === null, changed = view !== name || shown !== id;
      var from = current;
      view = name;
      shown = id;
      main.dataset.guitarView = name;
      current = STEPS[indexOf(id)] || null;
      if (current && !first && state.last !== current.id) { state.last = current.id; save(); }
      if (current && first && location.hash) { state.last = current.id; save(); }
      if (name === 'lesson') lesson.appendChild(foot); else app.appendChild(foot);
      foot.hidden = name === 'home';
      paintFoot();
      paint();
      if (name === 'lesson') {
        /* Station numbers count a different list, so show the path's numbers instead. */
        var where = board.querySelector('.ist-where-stage'), whereName = board.querySelector('.ist-where-name');
        if (whereName && current) whereName.textContent = current.title;
        if (where) where.textContent = current ? 'Step ' + rows[current.id].number + ' of ' + STEPS.length : 'Reference';
        board.querySelectorAll('.ist-chip:not(.is-tool)').forEach(function (chip) {
          var label = chip.lastChild;
          if (label && label.nodeType === 3) label.nodeValue = label.nodeValue.replace(/^\d+\. /, '');
          chip.title = chip.title.replace(/^.*? · station \d+/, 'Lesson');
        });
      }
      if (first || !changed) return;
      record(name);
      if (name === 'home') {
        var row = from && rows[from.id];
        if (row) { row.link.focus({ preventScroll: true }); row.li.scrollIntoView({ block: 'center' }); }
        else main.scrollIntoView({ block: 'start' });
      } else {
        var box = name === 'lesson' ? board : app;
        box.scrollIntoView({ block: 'start' });
        if (!box.contains(document.activeElement) || document.activeElement === box) {
          var target = name === 'lesson' ? board.querySelector('.ist-where') : openPanel();
          if (target) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
        }
      }
    }
    /* Keep the address on what is showing when it was not a link that opened it (the Home button, a
       tool chip in a lesson), so Reload and Back do what a student expects. Lessons record themselves. */
    function record(name) {
      var id = 'stations';
      if (name === 'lesson') return;
      /* A link's own click changes the address a moment later; only step in if nothing did. */
      setTimeout(function () {
        if (view !== name) return;
        if (name === 'tool') {
          var panel = openPanel(), at = document.getElementById(location.hash.slice(1));
          if (at && panel.contains(at)) return;
          id = [].concat(STEPS.map(function (s) { return s.id; }), TOOLS.map(function (t) { return t[0]; }))
            .filter(function (x) { return panel.querySelector('#' + x); })[0] || panel.id;
        } else if (!location.hash || location.hash === '#stations') return;
        history.pushState({ ist: name === 'home' ? 'board' : 'link' }, '', '#' + id);
      }, 0);
    }
    function stepInPanel(panel) {
      var hit = STEPS.filter(function (s) { return s.tool && panel.querySelector('#' + s.id); })[0];
      return hit ? hit.id : panel.id;
    }
    function syncApp() {
      if (app.dataset.iwView !== 'activity') { if (view !== 'lesson') setView('home', null); return; }
      var panel = openPanel();
      if (panel) setView('tool', stepInPanel(panel));
    }
    function syncBoard() {
      var name = board.dataset.view;
      if (name === 'board') {
        if (app.dataset.iwView === 'activity') syncApp(); else setView('home', null);
        return;
      }
      /* A lesson took over: put the tools back to Home, so returning shows the path. */
      if (app.dataset.iwView === 'activity') { back.click(); appWatch.takeRecords(); }
      if (window.AudioKit) window.AudioKit.stopAll();
      setView('lesson', name === 'station' ? openLesson() : name);
    }
    var appWatch = new MutationObserver(syncApp);
    appWatch.observe(app, { attributes: true, attributeFilter: ['data-iw-view'] });
    new MutationObserver(syncBoard).observe(board, { attributes: true, attributeFilter: ['data-view'] });

    /* #stations (and the Home button of a lesson) mean the path now. */
    function goHome() { if (app.dataset.iwView === 'activity') back.click(); }
    document.addEventListener('click', function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link || !main.contains(link)) return;
      if (link.hash === '#stations') goHome();
      /* A lesson sits outside the full-screen workspace, so leave full screen to show it. */
      if (!app.contains(document.getElementById(link.hash.slice(1)))) {
        if (document.fullscreenElement === app) document.exitFullscreen();
        else if (app.classList.contains('creation-app-expanded')) bar.querySelector('.creation-app-fullscreen').click();
      }
    }, true);
    window.addEventListener('popstate', function () {
      if (!location.hash || location.hash === '#stations') goHome();
    });
    document.addEventListener('instrument-level', paint);

    var hint = app.querySelector('.fs-note-below');
    if (hint) hint.textContent = 'Your answer sets where the Start button takes you. You can open any step of the path, in any order.';

    if (app.dataset.iwView === 'activity') syncApp();
    else if (board.dataset.view !== 'board') syncBoard();
    else setView('home', null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);

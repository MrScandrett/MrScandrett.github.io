/* online-check.js: "Is this real?", the online mode of the Baloney Detection Kit's analyzer.
 * A pretend browser: make a gut call, open checks, decide, then see what settled it. Cases: online-check-model.js.
 * Open it directly with baloney-detection-kit.html#online
 */
(function () {
  'use strict';
  var M = window.OnlineCheckModel;
  var host = document.getElementById('online-check');
  var sim = document.querySelector('.bdk-sim-area');
  if (!M || !host || !sim) return;

  var results = {};
  var current = M.CASES[0].id;
  var state = fresh();
  function fresh() { return { gut: null, tab: 'post', opened: {}, verdict: null, sure: null, done: false }; }

  /* ---------------------------------------------------------------- pictures (drawn, so nothing real is implied) */
  var SHARK = '<rect width="480" height="200" fill="#17617f"/><path d="M0 150q60-22 120 0t120 0 120 0 120 0v50H0z" fill="#0f4a63"/>' +
    '<g fill="#a9bcc6"><path d="M150 104q62-44 150-14l34-26-8 34 12 26-34-14q-88 28-154-6z"/><path d="M222 76l26-34 14 36z"/><path d="M232 112l-12 32 34-26z"/></g>' +
    '<path d="M150 104q50 20 120 12-70 16-116-8z" fill="#e8eff2"/><circle cx="176" cy="97" r="3.5" fill="#10222b"/>' +
    '<g stroke="#7f98a5" stroke-width="2"><path d="M196 92v14M203 91v14M210 90v14"/></g>';
  var SCENES = {
    shark: ['110 20 250 140', SHARK, 'A shark in blue water, seen through glass'],
    'shark-wide': ['0 -40 480 280', '<rect y="-40" width="480" height="280" fill="#20313a"/>' + SHARK +
      '<path d="M0-40h480V60Q240-36 0 60z" fill="#33464f"/><rect x="150" y="-32" width="180" height="30" rx="5" fill="#f4e7bd"/>' +
      '<text x="240" y="-11" text-anchor="middle" font-size="19" font-weight="700" fill="#22343c">OCEAN TUNNEL</text>' +
      '<g fill="#101a1f"><circle cx="70" cy="172" r="15"/><path d="M44 240q0-50 26-50t26 50z"/><circle cx="124" cy="190" r="11"/><path d="M104 240q0-36 20-36t20 36z"/><circle cx="406" cy="168" r="16"/><path d="M378 240q0-54 28-54t28 54z"/></g>',
      'The whole photo: the same shark in an aquarium tunnel, with visitors and a sign that says Ocean Tunnel'],
    octopus: ['0 0 250 140', '<rect width="250" height="140" fill="#cfe6ee"/><g fill="none" stroke="#b0573f" stroke-width="11" stroke-linecap="round"><path d="M102 82q-34 6-46 34M112 88q-20 16-20 40M124 90v40M136 88q20 16 20 40M146 82q34 6 46 34"/></g><ellipse cx="124" cy="58" rx="36" ry="40" fill="#c96a4e"/><circle cx="111" cy="66" r="6" fill="#fff"/><circle cx="137" cy="66" r="6" fill="#fff"/><circle cx="111" cy="66" r="3" fill="#222"/><circle cx="137" cy="66" r="3" fill="#222"/><g fill="#3d6fc4"><circle cx="108" cy="40" r="5"/><circle cx="124" cy="32" r="6"/><circle cx="140" cy="40" r="5"/></g>', 'A child-like drawing of an octopus with three blue hearts'],
    chick: ['0 0 250 140', '<rect width="250" height="140" fill="#dcebc9"/><g transform="translate(125 104)">' +
      [-70, -47, -24, 0, 24, 47, 70].map(function (a) { return '<g transform="rotate(' + a + ')"><path d="M0 0L-7-74a7 9 0 0 1 14 0z" fill="#1c8c78"/><circle cy="-74" r="8" fill="#e0b32e"/><circle cy="-74" r="4.5" fill="#2442a8"/></g>'; }).join('') +
      '</g><ellipse cx="125" cy="104" rx="25" ry="21" fill="#2a7fd0"/><circle cx="125" cy="75" r="17" fill="#3b96e6"/><circle cx="118" cy="73" r="4.5" fill="#111"/><circle cx="132" cy="73" r="4.5" fill="#111"/><path d="M121 80h8l-4 7z" fill="#eba23a"/>', 'A tiny bright blue chick with a full fan of peacock feathers'],
    voice: ['0 0 250 140', '<rect width="250" height="140" fill="#e6e3f3"/><rect x="18" y="42" width="214" height="56" rx="28" fill="#5a4a9c"/><circle cx="48" cy="70" r="17" fill="#fff"/><path d="M43 61l14 9-14 9z" fill="#5a4a9c"/><g stroke="#fff" stroke-width="4" stroke-linecap="round">' +
      [8, 16, 26, 12, 30, 20, 9, 24, 32, 14, 22, 10, 18, 7].map(function (h, i) { var x = 80 + i * 10; return '<path d="M' + x + ' ' + (70 - h / 2) + 'v' + h + '"/>'; }).join('') + '</g>', 'A voice message with a play button and sound wave'],
    drink: ['0 0 250 140', '<rect width="250" height="140" fill="#fbf0cf"/><rect x="103" y="34" width="44" height="92" rx="9" fill="#dd9c1c"/><rect x="113" y="14" width="24" height="24" rx="4" fill="#6b4a12"/><rect x="103" y="62" width="44" height="34" fill="#fff"/><path d="M125 68v22M114 79h22" stroke="#b3372f" stroke-width="6"/><g fill="#1f5b39"><circle cx="196" cy="58" r="27"/><path d="M181 76l-8 34 22-11 22 11-8-34z"/></g><text x="196" y="63" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">STUDY</text>', 'A golden bottle with a medical cross and an official-looking seal'],
    boom: ['0 0 250 140', '<rect width="250" height="140" fill="#161f3d"/><path d="M125 12l9 24 25-9-13 22 24 12-27 4 6 26-20-17-18 20 1-27-27-1 22-15-15-22 26 7z" fill="#ffd76a"/><path d="M0 140v-34h34V92h30v22h36V98h26v20h40V94h32v18h52v28z" fill="#070b18"/><g fill="#ffd76a"><path d="M10 116h6v6h-6zM44 102h6v6h-6zM176 104h6v6h-6zM220 120h6v6h-6z"/></g>', 'A flash in the night sky above rooftops'],
    telescope: ['0 0 250 140', '<rect width="250" height="140" fill="#e9dfcf"/><g><rect x="14" y="20" width="70" height="70" fill="#8a6644"/><path d="M20 26h9v26h-9z" fill="#b3372f"/><path d="M31 30h8v22h-8z" fill="#2c6d8a"/><path d="M41 26h10v26H41z" fill="#d9a634"/><path d="M53 31h8v21h-8zM20 58h8v26h-8z" fill="#3f7a4a"/><path d="M30 60h11v24H30z" fill="#5a4a9c"/><path d="M44 57h8v27h-8z" fill="#b3372f"/></g><rect y="106" width="250" height="34" fill="#a57f57"/><g transform="rotate(-24 150 66)"><rect x="104" y="54" width="86" height="24" rx="4" fill="#26364f"/><rect x="186" y="50" width="14" height="32" rx="3" fill="#3c5578"/><rect x="92" y="60" width="14" height="12" fill="#3c5578"/></g><path d="M146 74l-20 34M150 74v34M154 74l20 34" stroke="#26364f" stroke-width="5"/>', 'A small telescope on a library desk beside a bookshelf']
  };
  function scene(name) {
    var s = SCENES[name];
    return '<svg class="oc-scene" viewBox="' + s[0] + '" role="img" aria-label="' + s[2] + '">' + s[1] + '</svg>';
  }

  /* ---------------------------------------------------------------- drawing */
  function label(list, id) { return list.filter(function (x) { return x.id === id; })[0].label; }
  function choices(list, act, picked) {
    return list.map(function (x) {
      return '<button type="button" class="oc-choice" data-act="' + act + '" data-id="' + x.id + '" aria-pressed="' + (picked === x.id) + '"><strong>' +
        x.label + '</strong>' + (x.hint ? '<small>' + x.hint + '</small>' : '') + '</button>';
    }).join('');
  }

  function browser(c) {
    var locked = !state.gut;
    var check = M.CHECKS.filter(function (k) { return k.id === state.tab; })[0];
    var tabs = [{ id: 'post', move: 'The post' }].concat(M.CHECKS).map(function (k) {
      var seen = state.opened[k.id];
      return '<button type="button" class="oc-tab" data-act="tab" data-id="' + k.id + '" aria-pressed="' + (state.tab === k.id) + '"' + (locked && k.id !== 'post' ? ' disabled' : '') + '>' +
        (k.question ? '<small>' + k.question + '</small>' : '<small>Start here</small>') + '<span>' + k.move + (seen ? ' <b aria-label="checked">✓</b>' : '') + '</span></button>';
    }).join('');
    var page = check
      ? '<h3>' + check.move + '</h3><ul class="oc-results">' + c.found[check.id].map(function (f) {
          return '<li><strong>' + f.from + '</strong><p>' + f.text + '</p>' + (f.scene ? scene(f.scene) : '') + '</li>';
        }).join('') + '</ul>'
      : '<div class="oc-post">' + scene(c.scene) + '<div><strong>' + c.by + '</strong><p>' + c.text + '</p></div></div>';
    return '<div class="oc-bar">Practice browser</div><div class="oc-tabs" role="group" aria-label="Browser tabs">' + tabs + '</div>' +
      '<div class="oc-address"><span aria-hidden="true">🔎</span> ' + (check ? check.address : c.site) + '</div>' +
      '<div class="oc-page" aria-live="polite">' + page + '</div>';
  }

  function step(c) {
    if (!state.gut) {
      return '<h3>1. What is your gut call?</h3><p>One quick guess, before you check anything.</p><div class="oc-choices">' + choices(M.VERDICTS, 'gut', null) + '</div>';
    }
    if (state.done) return reveal(c);
    if (!M.canDecide(state.opened)) {
      var n = M.CHECKS.filter(function (k) { return state.opened[k.id]; }).length;
      return '<h3>2. Now leave the post and check</h3><p>Open at least ' + M.NEEDED + ' of the other tabs above. You have opened ' + n + '.</p>';
    }
    return '<h3>3. What should you do next? Decide.</h3><div class="oc-choices">' + choices(M.VERDICTS, 'verdict', state.verdict) + '</div>' +
      '<p class="oc-ask">How sure are you?</p><div class="oc-choices oc-sure">' + choices(M.SURE, 'sure', state.sure) + '</div>' +
      '<button type="button" class="oc-go" data-act="finish"' + (state.verdict && state.sure ? '' : ' disabled') + '>Show what happened</button>';
  }

  function reveal(c) {
    var f = M.feedback(c, state.verdict, state.sure);
    var settled = M.CHECKS.filter(function (k) { return k.id === c.decisive; })[0];
    var s = M.summary(results);
    var all = s.done === M.CASES.length;
    return '<h3>' + f.title + ' The answer is “' + label(M.VERDICTS, c.answer) + '.”</h3><p>' + c.why + '</p>' +
      '<dl class="oc-facts"><div><dt>Your gut call</dt><dd>' + label(M.VERDICTS, state.gut) + '</dd></div>' +
      '<div><dt>After checking</dt><dd>' + label(M.VERDICTS, state.verdict) + ', ' + label(M.SURE, state.sure).toLowerCase() + '</dd></div>' +
      '<div><dt>Most useful check</dt><dd>' + settled.move + (state.opened[c.decisive] ? '' : ' (you skipped this one)') + '</dd></div></dl>' +
      '<p>' + f.note + '</p><p class="oc-habit"><strong>Keep this habit:</strong> ' + c.habit + '</p>' +
      (all ? '<p class="oc-total"><strong>All ' + s.done + ' posts checked.</strong> Your gut was right on ' + s.gut + '. After checking, you were right on ' + s.checked + '.</p>' : '') +
      '<div class="oc-row">' + (all ? '' : '<button type="button" class="oc-go" data-act="next">Next post</button>') +
      '<button type="button" class="oc-again" data-act="again">Try this one again</button></div>';
  }

  function render(focus) {
    var c = M.byId(current);
    host.querySelector('.oc-cases').innerHTML = M.CASES.map(function (k) {
      return '<button type="button" class="oc-case" data-act="case" data-id="' + k.id + '" aria-pressed="' + (k.id === current) + '">' + k.tab + (results[k.id] ? ' <b aria-label="done">✓</b>' : '') + '</button>';
    }).join('');
    host.querySelector('.oc-browser').innerHTML = browser(c);
    host.querySelector('.oc-step').innerHTML = step(c);
    if (!focus) return;
    var target = typeof focus === 'string' ? host.querySelector(focus) : null;
    if (target) target.focus({ preventScroll: focus !== '.oc-step' });
  }

  function open(id) { current = id; state = fresh(); render('.oc-case[data-id="' + id + '"]'); }

  host.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (!button || button.disabled) return;
    var act = button.dataset.act, id = button.dataset.id;
    if (act === 'case') return open(id);
    if (act === 'again') return open(current);
    if (act === 'next') {
      var at = M.CASES.findIndex(function (c) { return c.id === current; });
      for (var i = 1; i <= M.CASES.length; i++) {
        var c = M.CASES[(at + i) % M.CASES.length];
        if (!results[c.id]) return open(c.id);
      }
      return;
    }
    if (act === 'tab') { state.tab = id; if (id !== 'post') state.opened[id] = true; return render('.oc-tab[data-id="' + id + '"]'); }
    if (act === 'gut') { state.gut = id; return render('.oc-step'); }
    if (act === 'verdict' || act === 'sure') { state[act] = id; return render('[data-act="' + act + '"][data-id="' + id + '"]'); }
    if (act === 'finish') {
      state.done = true;
      results[current] = { gut: state.gut, verdict: state.verdict };
      return render('.oc-step');
    }
  });

  /* ---------------------------------------------------------------- switching between the two halves of the lab */
  var modes = document.querySelectorAll('[data-bdk-mode]');
  function setMode(mode) {
    sim.classList.toggle('is-online', mode === 'online');
    host.hidden = mode !== 'online';
    modes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.bdkMode === mode)); });
  }
  modes.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.bdkMode); }); });
  function fromHash() { if (location.hash === '#online') setMode('online'); }
  window.addEventListener('hashchange', fromHash);
  // The frame is built once and only its contents change, so the full-screen button and view survive every click.
  host.innerHTML = '<div class="oc-cases" role="group" aria-label="Choose a post"></div>' +
    '<div class="oc-lab" data-present><div class="oc-browser"></div><div class="oc-step" tabindex="-1"></div></div>' +
    '<p class="oc-note">Every post, person and website here is made up for practice. The science is real.</p>';
  render();
  setMode('claims');
  fromHash();
})();

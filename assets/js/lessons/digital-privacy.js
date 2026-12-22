(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

  function makeIcon(paths, className = '') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.85');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (className) svg.setAttribute('class', className);
    svg.innerHTML = paths;
    return svg;
  }

  const ICONS = {
    game: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="6"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    school: '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>',
    music: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    social: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    shopping: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h8M8 14h5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    location: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    photos: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>'
  };

  const tabs = all('.dp-tabs [role="tab"]');
  function openTab(index, focus = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      get(tab.getAttribute('aria-controls')).hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => openTab(i));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      openTab(next, true);
    });
  });

  // The rules live in digital-privacy-model.js; from here on it is only drawing and wiring.
  const Model = globalThis.DigitalPrivacyModel;
  const checked = name => document.querySelector(`input[name="${name}"]:checked`).value;
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function say(id, text, state) {
    const node = get(id);
    node.textContent = text;
    if (state) node.dataset.state = state; else delete node.dataset.state;
  }
  function badge(id, text, kind) {
    get(id).textContent = text;
    get(id).className = 'dp-badge dp-badge-' + kind;
  }

  /* ---- 1. Passwords. Examples are random, for show only; the page never accepts a password. ---- */
  const picks = [
    { code: 'Biscuit2013!', how: 'Dog’s name, birth year, symbol', recipe: 'pattern' },
    { code: 'vR7q_Xm2', how: '8 random characters', recipe: 'chars', size: 8 },
    { code: 'lantern pebble cello orchard thimble raft', how: '6 random words', recipe: 'words', size: 6 }
  ];
  const stolenTime = (recipe, size) => Model.duration(Model.averageSeconds(Model.space(recipe, size), Model.RATES.stolen));
  get('dp-picks').replaceChildren(...picks.map((pick, index) => {
    const button = make('button', 'dp-pick');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    const time = make('span', 'dp-pick-time', 'How long?');
    button.append(make('code', '', pick.code), make('small', '', pick.how), time);
    button.addEventListener('click', () => {
      all('.dp-pick').forEach((other, i) => {
        other.setAttribute('aria-pressed', String(i === index));
        other.dataset.revealed = i === 2 ? 'best' : 'fell';
        other.querySelector('.dp-pick-time').textContent = 'Guessed in ' + stolenTime(picks[i].recipe, picks[i].size);
      });
      const known = Model.duration(Model.averageSeconds(Model.space('known'), Model.RATES.login));
      say('dp-pick-result', (index === 2 ? 'Right: the six random words last longest. ' : 'It was the six random words. ')
        + 'Biscuit2013! has capitals, numbers and a symbol, but guessing programs try name + year + symbol early. '
        + 'Someone who knows the dog’s name needs only about ' + known + ' at the login page.', index === 2 ? 'ok' : 'wrong');
    });
    return button;
  }));

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // 64 demo words. Real lists are far longer, and the count on the page uses a real one (7,776 words).
  const demoWords = ('acorn anchor apron badge bamboo barley beacon bucket cactus candle canyon carrot cedar cobalt comet copper '
    + 'cricket daisy ember falcon feather fossil garlic glacier hammock harbor hazel igloo ivory jigsaw kettle ladder '
    + 'lemon magnet maple marble meadow mitten nectar noodle orbit otter paddle parrot pebble pepper pickle pillow '
    + 'planet pocket quartz radish ribbon rocket saddle salmon spiral tulip turnip velvet violin walnut willow zipper').split(' ');
  function charClass(ch) {
    if (ch >= '0' && ch <= '9') return 'dp-ch-d';
    if (ch === '-' || ch === '_') return 'dp-ch-s';
    return ch <= 'Z' ? 'dp-ch-u' : 'dp-ch-l';
  }
  const sizes = { chars: 10, words: 3 };
  const scientific = n => '≈ ' + n.toExponential(1).replace(/e\+(\d+)/, (_, power) => ' × 10' + [...power].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''));
  function drawPassword() {
    const recipe = checked('dp-recipe');
    const slider = get('dp-length');
    const size = sizes[recipe] = Number(slider.value);
    slider.style.setProperty('--dp-pct', (size - slider.min) / (slider.max - slider.min) * 100 + '%');
    get('dp-length-name').textContent = recipe === 'words' ? 'Words' : 'Length';
    get('dp-length-value').textContent = size + (recipe === 'words' ? ' words' : ' characters');

    const example = get('dp-example');
    if (!globalThis.crypto?.getRandomValues) example.textContent = 'Random examples unavailable';
    else {
      const bytes = [...crypto.getRandomValues(new Uint8Array(size))];
      if (recipe === 'words') example.textContent = bytes.map(byte => demoWords[byte & 63]).join(' ');
      else example.replaceChildren(...bytes.map(byte => make('span', charClass(alphabet[byte & 63]), alphabet[byte & 63])));
      example.classList.toggle('dp-is-words', recipe === 'words');
    }

    const space = Model.space(recipe, size);
    const seconds = Model.averageSeconds(space, Model.RATES.stolen);
    get('dp-combinations').textContent = scientific(space);
    get('dp-combinations-how').textContent = recipe === 'words'
      ? '7,776 words to choose from, ' + size + ' times' : '64 characters to choose from, ' + size + ' times';
    get('dp-time').textContent = Model.duration(seconds);
    const reached = seconds >= 1e4 * 31557600;
    const enough = size >= (recipe === 'words' ? 6 : 15);
    say('dp-password-result', !reached
      ? 'Not there yet. Each extra ' + (recipe === 'words' ? 'word multiplies the guesses by 7,776.' : 'character multiplies the guesses by 64.')
      : enough ? 'Goal reached. ' + (recipe === 'words' ? 'Random words suit the one or two passwords you must remember.' : 'A password manager can remember this for you.')
        : 'Goal reached. For real accounts go to 15 or more, because computers keep getting faster.', reached ? 'ok' : 'wrong');
  }
  all('input[name="dp-recipe"]').forEach(input => input.addEventListener('change', () => {
    const slider = get('dp-length'), words = input.value === 'words';
    slider.min = words ? 3 : 8;
    slider.max = words ? 10 : 32;
    slider.value = sizes[input.value];
    drawPassword();
  }));
  get('dp-length').addEventListener('input', drawPassword);
  get('dp-generate').addEventListener('click', () => {
    const button = get('dp-generate');
    button.classList.remove('dp-spin');
    void button.offsetWidth;
    button.classList.add('dp-spin');
    drawPassword();
  });
  drawPassword();

  /* ---- 2. One leak ---- */
  const accountNames = { game: 'Game', email: 'Email', school: 'School', music: 'Music', social: 'Social', shopping: 'Shopping' };
  const keyColors = ['#6ee7b7', '#7dd3fc', '#c4b5fd', '#fcd34d', '#f9a8d4', '#a5f3fc'];
  const fates = {
    safe: 'Still safe', leaked: 'Password leaked', reset: 'Reset through email', held: 'Stopped by second step'
  };
  let leakedFrom = null;
  const accountCards = Model.ACCOUNTS.map((id, index) => {
    const card = make('button', 'dp-account');
    card.type = 'button';
    const top = make('span', 'dp-account-top'), icon = make('span', 'dp-account-icon');
    icon.append(makeIcon(ICONS[id]));
    const key = make('small', 'dp-key-pill'), status = make('small', 'dp-account-status');
    top.append(icon, key);
    card.append(top, make('strong', '', accountNames[id]), status);
    card.addEventListener('click', () => { leakedFrom = id; drawAccounts(); });
    return { id, index, card, key, status };
  });
  get('dp-accounts').replaceChildren(...accountCards.map(item => item.card));
  function drawAccounts() {
    const strategy = checked('dp-strategy'), second = get('dp-second-step').checked;
    const result = leakedFrom && Model.spread(strategy, second, leakedFrom);
    accountCards.forEach(({ id, index, card, key, status }) => {
      const fate = result ? result[id] : 'safe';
      card.dataset.fate = fate;
      card.dataset.exposed = String(fate !== 'safe' && fate !== 'held');
      card.setAttribute('aria-pressed', String(id === leakedFrom));
      key.style.setProperty('--dp-key-color', strategy === 'unique' ? keyColors[index] : '#fbbf24');
      key.textContent = strategy === 'unique' ? 'Password ' + 'ABCDEF'[index] : strategy === 'variation' ? 'Biscuit-' + id : 'Password A';
      status.textContent = !result ? 'Tap to leak' : fate === 'reused' ? (strategy === 'reuse' ? 'Same password' : 'Easy to guess') : fates[fate];
    });
    const worst = Model.worstCase(strategy, second);
    badge('dp-vault-badge', 'Worst case: ' + worst + ' of 6', worst === 1 ? 'safe' : 'danger');
    get('dp-restore').disabled = !result;
    if (!result) return say('dp-leak-result', 'Nothing has leaked yet. Predict how many accounts will fall, then tap one.');
    const opened = Model.openedCount(result), name = accountNames[leakedFrom].toLowerCase();
    let why;
    if (strategy === 'reuse') why = 'Intruders try a leaked password on every other site.';
    else if (strategy === 'variation') why = 'Anyone who sees “Biscuit-' + leakedFrom + '” can guess the rest.';
    else if (leakedFrom === 'email' && !second) why = 'Every password was different, but email receives the “forgot password” links. It is the key to all the others.';
    else if (worst > 1) why = 'Different passwords stopped it there. But is every account this harmless to lose? Try the others.';
    else why = 'Goal reached: whichever account you leak, no more than one opens.';
    if (result.email === 'held' && strategy !== 'unique') why += ' The second step saved only the email.';
    if (leakedFrom === 'email' && worst === 1) why = 'The password got out, but the second step kept the door shut. Goal reached: change that password and carry on.';
    say('dp-leak-result', 'The ' + name + ' leak opened ' + opened + ' of 6. ' + why, opened > 1 ? 'wrong' : 'ok');
  }
  all('input[name="dp-strategy"]').forEach(input => input.addEventListener('change', drawAccounts));
  get('dp-second-step').addEventListener('change', drawAccounts);
  get('dp-restore').addEventListener('click', () => { leakedFrom = null; drawAccounts(); });
  drawAccounts();

  /* ---- 3. Codes and keys ---- */
  function radios(host, name, choices, onChange) {
    get(host).append(...choices.map(([value, text], i) => {
      const label = make('label'), input = make('input');
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.checked = i === 0;
      input.addEventListener('change', onChange);
      label.append(input, make('span', '', text));
      return label;
    }));
  }
  const keyModes = {
    codes: ['How does the phone know the code?', '🔑 + 🕒 = code'],
    events: ['Which second step survives?', ''],
    move: ['Move to one authenticator', '']
  };
  const spaced = code => code.slice(0, 3) + ' ' + code.slice(3);
  const now = () => Date.now() / 1000;
  const currentTry = () => Model.CODE_TRIES.find(item => item.id === checked('dp-code-try'));
  function drawCodes() {
    const attempt = currentTry(), time = now(), phoneTime = time - (attempt.id === 'slow' ? attempt.lag : 0);
    const clock = seconds => new Date(seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    get('dp-phone-secret').textContent = attempt.secret;
    get('dp-site-secret').textContent = Model.SITE_SECRET;
    get('dp-phone-clock').textContent = clock(phoneTime);
    get('dp-site-clock').textContent = clock(time);
    get('dp-phone-code').textContent = spaced(Model.loginCode(attempt.secret, phoneTime));
    get('dp-site-code').textContent = spaced(Model.loginCode(Model.SITE_SECRET, time));
    const left = Model.STEP - Math.floor(time) % Model.STEP;
    get('dp-code-left').textContent = 'New code in ' + left + ' s';
    get('dp-code-bar').style.width = left / Model.STEP * 100 + '%';
  }
  function newTry() {
    drawCodes();
    say('dp-code-result', 'Will the website accept this code? Decide, then press the button.');
  }
  radios('dp-code-tries', 'dp-code-try', Model.CODE_TRIES.map(item => [item.id, item.text]), newTry);
  get('dp-code-send').addEventListener('click', () => {
    const attempt = currentTry(), time = now(), typed = Model.loginCode(attempt.secret, time - attempt.lag);
    const ok = Model.acceptsCode(Model.SITE_SECRET, time, typed);
    say('dp-code-result', spaced(typed) + (ok ? ': accepted. ' : ': refused. ') + attempt.why, ok ? 'ok' : 'wrong');
  });
  newTry();
  // Only tick while someone can see the clocks.
  setInterval(() => { if (!document.hidden && !get('dp-keys').hidden && !get('dp-keys-codes').hidden) drawCodes(); }, 1000);

  const tried = new Set();
  const eventCards = Model.EVENTS.map(event => {
    const card = make('button', 'dp-account dp-event'), status = make('small', 'dp-account-status');
    card.type = 'button';
    const icon = make('span', 'dp-post-icon', event.icon);
    icon.setAttribute('aria-hidden', 'true');
    card.append(icon, make('strong', '', event.text), status);
    card.addEventListener('click', () => { tried.add(event.id); drawEvents(); });
    return { event, card, status };
  });
  get('dp-events').replaceChildren(...eventCards.map(item => item.card));
  function drawEvents() {
    const method = checked('dp-method'), backup = get('dp-backup').checked;
    let held = 0;
    eventCards.forEach(({ event, card, status }) => {
      const result = Model.holds(method, backup, event.id), shown = tried.has(event.id);
      if (shown && result.ok) held++;
      card.dataset.exposed = String(shown && !result.ok);
      card.dataset.fate = shown ? (result.ok ? 'held' : 'open') : 'safe';
      status.textContent = shown ? (result.ok ? '✓ ' : '✗ ') + result.why : 'Tap to try it';
    });
    keyModes.events[1] = 'Survives ' + held + ' of ' + (tried.size || 4);
    const all4 = tried.size === 4;
    say('dp-event-result', !tried.size ? 'Pick a second step, then test it against all four problems.'
      : !all4 ? 'Keep testing: ' + (4 - tried.size) + ' to go.'
        : held === 4 ? 'All four survived: a passkey, with a backup for the day the phone is gone.'
          : held + ' of 4 survived. Change the second step or the backup until all four do.', held === 4 ? 'ok' : tried.size ? 'wrong' : undefined);
    drawKeys();
  }
  radios('dp-methods', 'dp-method', Model.METHODS, drawEvents);
  get('dp-backup').addEventListener('change', drawEvents);

  let moved = 0;
  const moveOrder = ['delete', 'scan', 'list', 'test', 'backup'];   // a fixed shuffle, so a class sees the same one
  function drawMoves(message, state) {
    get('dp-moves-done').replaceChildren(...Model.MOVES.slice(0, moved).map(move => make('li', '', move.text)));
    get('dp-moves').replaceChildren(...moveOrder.filter(id => Model.MOVES.findIndex(move => move.id === id) >= moved).map(id => {
      const button = make('button', '', Model.MOVES.find(move => move.id === id).text);
      button.type = 'button';
      button.addEventListener('click', () => {
        const result = Model.tryMove(moved, id);
        if (result.ok) moved++;
        drawMoves(!result.ok ? result.why : moved === 5 ? 'Moved safely. Repeat for each account, starting with email.' : 'Good. What comes next?', result.ok ? 'ok' : 'wrong');
        (get('dp-moves').querySelector('button') || get('dp-move-reset')).focus({ preventScroll: true });
      });
      return button;
    }));
    keyModes.move[1] = moved + ' of 5 steps';
    say('dp-move-result', message || 'What should Juno do first?', state);
    drawKeys();
  }
  get('dp-move-reset').addEventListener('click', () => { moved = 0; drawMoves(); });
  function drawKeys() {
    const mode = checked('dp-key-mode');
    Object.keys(keyModes).forEach(id => { get('dp-keys-' + id).hidden = id !== mode; });
    get('dp-keys-title').textContent = keyModes[mode][0];
    const solved = (mode === 'move' && moved === 5) || keyModes[mode][1] === 'Survives 4 of 4';
    badge('dp-keys-badge', keyModes[mode][1], solved ? 'safe' : 'good');
  }
  all('input[name="dp-key-mode"]').forEach(input => input.addEventListener('change', () => { drawCodes(); drawKeys(); }));
  drawEvents();
  drawMoves();

  /* ---- 4. Real or fake? ---- */
  const messages = Model.MESSAGES;
  let queue, place, verdicts, answered;
  // "Show address" / "Show where it goes": facts only, never the verdict.
  function evidence(hostId, lead, address, action) {
    const host = get(hostId);
    host.replaceChildren();
    if (!lead) return;
    const detail = make('span', 'dp-evidence-detail');
    detail.hidden = true;
    const own = Model.owner(address);
    const at = address.includes('.example') ? address.indexOf(own) : -1;
    if (at < 0) detail.textContent = address;
    else {
      detail.append(address.slice(0, at), make('b', '', own), address.slice(at + own.length), make('small', '', 'Owner: ' + own));
    }
    const button = make('button', 'dp-inspect', action);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      detail.hidden = !detail.hidden;
      button.setAttribute('aria-expanded', String(!detail.hidden));
    });
    host.append(lead, button, detail);
  }
  function drawDots() {
    get('dp-message-dots').replaceChildren(...messages.map((_, i) => {
      const dot = make('span', 'dp-step-dot');
      if (verdicts[i]) dot.dataset.state = verdicts[i] === 'best' || verdicts[i] === 'safe' ? 'correct' : 'wrong';
      else if (i === queue[place]) dot.dataset.state = 'current';
      return dot;
    }));
  }
  function showMessage() {
    const index = queue[place], message = messages[index];
    answered = false;
    delete verdicts[index];
    get('dp-message-count').textContent = (place + 1) + ' / ' + queue.length;
    get('dp-message-type').textContent = message.type;
    get('dp-message-title').textContent = message.title;
    get('dp-message-body').textContent = message.body;
    get('dp-message').dataset.channel = message.channel;
    get('dp-channel-icon').replaceChildren(makeIcon(ICONS[message.channel]));
    evidence('dp-evidence-from', make('strong', '', message.name), message.from, message.channel === 'email' ? 'Show address' : 'Show sender');
    evidence('dp-evidence-link', message.link && make('span', 'dp-fake-link', message.link.text), message.link?.to, 'Show where it goes');
    get('dp-message-know').textContent = 'What Juno knows: ' + message.know;
    say('dp-message-feedback', 'Look at the evidence, then choose what Juno should do.');
    get('dp-message-next').disabled = true;
    get('dp-message-next').textContent = place === queue.length - 1 ? 'See results' : 'Next message';
    drawDots();
    get('dp-message-options').replaceChildren(...Model.ACTIONS.map(([action, text], i) => {
      const button = make('button');
      button.type = 'button';
      button.dataset.action = action;
      const key = make('span', 'dp-opt-key', 'ABCD'[i]);
      key.setAttribute('aria-hidden', 'true');
      button.append(key, make('span', '', text));
      button.addEventListener('click', () => answer(index, action));
      return button;
    }));
  }
  function answer(index, action) {
    if (answered) return;
    answered = true;
    const message = messages[index], verdict = verdicts[index] = Model.judge(message, action);
    const good = verdict === 'best' || verdict === 'safe';
    all('#dp-message-options button').forEach(button => {
      button.disabled = true;
      if (button.dataset.action === message.best) button.dataset.feedback = 'correct';
      else if (button.dataset.action === action) button.dataset.feedback = good ? 'safe' : 'wrong';
    });
    all('#dp-message .dp-inspect[aria-expanded="false"]').forEach(button => button.click());
    const opening = {
      best: message.trap ? 'Trap avoided. ' : 'Good call. ',
      safe: 'Safe. The green choice is even better. ',
      caught: 'That was a trap. ',
      misjudged: 'This one was real, and there was a better choice. '
    }[verdict];
    say('dp-message-feedback', opening + message.why, good ? 'correct' : 'wrong');
    drawDots();
    get('dp-message-next').disabled = false;
    get('dp-message-next').focus({ preventScroll: true });
  }
  function showResults() {
    const score = Model.tally(verdicts);
    get('dp-message').dataset.channel = 'done';
    get('dp-channel-icon').replaceChildren(makeIcon(ICONS.check));
    get('dp-message-type').textContent = 'Results';
    get('dp-message-title').textContent = score.trapsHandled + ' of ' + score.traps + ' traps avoided · ' + score.realHandled + ' of ' + score.real + ' real messages handled well';
    get('dp-message-body').textContent = score.missed.length
      ? 'Look again at: ' + score.missed.map(i => messages[i].name + ' (“' + messages[i].title.replace(/[“”]/g, '') + '”)').join(', ') + '.'
      : 'You avoided every trap without treating ordinary messages as dangerous. Both halves matter.';
    evidence('dp-evidence-from'); evidence('dp-evidence-link');
    get('dp-message-know').textContent = '';
    get('dp-message-options').replaceChildren();
    say('dp-message-feedback', score.trapsHandled === score.traps && score.missed.length
      ? 'Safe but over-careful: some real messages got the wrong treatment.'
      : score.missed.length ? 'Go back to the ones you missed. Tap the evidence before you choose.' : 'All ten handled.', score.missed.length ? 'wrong' : 'correct');
    const next = get('dp-message-next');
    next.textContent = 'Retry the ones I missed';
    next.disabled = !score.missed.length;
    place = queue.length;
    drawDots();
    (next.disabled ? get('dp-message-reset') : next).focus({ preventScroll: true });
  }
  function startMessages(which) {
    queue = which;
    place = 0;
    showMessage();
  }
  get('dp-message-next').addEventListener('click', () => {
    if (place >= queue.length) startMessages(Model.tally(verdicts).missed);
    else if (!answered) return;
    else if (++place < queue.length) showMessage();
    else return showResults();
    get('dp-message-options').querySelector('button').focus({ preventScroll: true });
  });
  function resetMessages() { verdicts = []; startMessages(messages.map((_, i) => i)); }
  get('dp-message-reset').addEventListener('click', resetMessages);
  resetMessages();

  /* ---- 5. Apps and posts ---- */
  const permissionInfo = {
    location: ['location', 'Location'], camera: ['camera', 'Camera'], mic: ['mic', 'Microphone'],
    photos: ['photos', 'Photos'], contacts: ['contacts', 'Contacts']
  };
  let levels, currentApp, publicPosts;
  const review = app => Model.reviewApp(app, levels[app.id]);
  function learnItem(text, note, state) {
    const item = make('li', '', text);
    item.dataset.state = state;
    if (note) item.append(make('small', '', note));
    return item;
  }
  function drawApps() {
    const report = review(currentApp), set = Model.APPS.filter(app => review(app).done).length;
    get('dp-app-list').replaceChildren(...Model.APPS.map(app => {
      const button = make('button', '', (review(app).done ? '✓ ' : '') + app.name);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(app === currentApp));
      button.addEventListener('click', () => {
        currentApp = app;
        drawPermissions();
        drawApps();
        get('dp-app-list').querySelector('[aria-pressed="true"]').focus();
      });
      return button;
    }));
    get('dp-app-job').textContent = 'Its job: ' + currentApp.job + '.';
    get('dp-learns').replaceChildren(...(report.learns.length
      ? report.learns.map(item => learnItem(item.text, item.extra ? 'More than its job needs' : 'Needed for its job', item.extra ? 'open' : 'closed'))
      : [learnItem('Nothing from these permissions', '', 'closed')]));
    const names = report.extra.map(id => permissionInfo[id][1].toLowerCase()).join(', ');
    say('dp-permission-result', report.broken.length ? 'Too tight: ' + report.broken.join('; ') + '.'
      : report.extra.length ? 'It works, but it still gets more than it needs: ' + names + '.'
        : set === 3 ? 'All three apps do their jobs with only what they need.' : 'Just enough. It works and learns no more than it needs. Try the next app.',
    report.done ? 'ok' : 'wrong');
    badge('dp-data-badge', set + ' of 3 apps set', set === 3 ? 'safe' : 'warn');
  }
  function drawPermissions() {
    get('dp-permissions').replaceChildren(...Object.keys(currentApp.asks).map(id => {
      const row = make('fieldset', 'dp-perm-row');
      row.append(make('legend', '', permissionInfo[id][1]));
      const info = make('span', 'dp-perm-info'), icon = make('span', 'dp-perm-icon');
      icon.setAttribute('aria-hidden', 'true');
      icon.append(makeIcon(ICONS[permissionInfo[id][0]]));
      const name = make('strong', '', permissionInfo[id][1]);
      name.setAttribute('aria-hidden', 'true');
      info.append(icon, name);
      const choices = make('span', 'dp-levels');
      const most = id === 'photos' || id === 'contacts' ? 'All' : 'Always';
      ['Off', Model.LIMITED[id], most].forEach((text, level) => {
        const label = make('label'), input = make('input');
        input.type = 'radio';
        input.name = 'dp-perm-' + id;
        input.value = level;
        input.checked = levels[currentApp.id][id] === level;
        input.addEventListener('change', () => { levels[currentApp.id][id] = level; drawApps(); });
        label.append(input, make('span', '', text));
        choices.append(label);
      });
      row.append(info, choices);
      return row;
    }));
  }
  function drawPosts() {
    const facts = Model.revealed(publicPosts), most = Model.mostPublicPosts();
    const clues = facts.flatMap(fact => fact.from), shared = new Set(clues).size < clues.length;
    get('dp-facts').replaceChildren(...Model.FACTS.map(fact => {
      const known = facts.includes(fact);
      const icons = fact.from.map(id => Model.POSTS.find(post => post.id === id).icon).join(' + ');
      return learnItem(fact.text, known ? 'From ' + icons : 'Can’t tell', known ? 'open' : 'closed');
    }));
    badge('dp-data-badge', publicPosts.length + ' of 8 public', facts.length ? 'warn' : 'safe');
    say('dp-posts-result', facts.length ? 'A stranger can still work out ' + facts.length + (facts.length === 1 ? ' thing.' : ' things.')
        + (shared ? ' Look for a post that appears in more than one.' : ' Hiding one post from each is enough.')
      : publicPosts.length < most ? 'Private, but you hid more than you had to. ' + most + ' posts can stay public.'
        : 'Solved: the stranger learns nothing and ' + most + ' posts stay public. Privacy is about choosing, not hiding everything.',
    !facts.length && publicPosts.length === most ? 'ok' : 'wrong');
  }
  function buildPosts() {
    get('dp-posts').replaceChildren(...Model.POSTS.map(post => {
      const label = make('label', 'dp-post'), input = make('input');
      const icon = make('span', 'dp-post-icon', post.icon), audience = make('small', '', 'Public');
      icon.setAttribute('aria-hidden', 'true');
      input.type = 'checkbox';
      input.checked = true;
      input.value = post.id;
      input.addEventListener('change', () => {
        publicPosts = all('#dp-posts input:checked').map(box => box.value);
        audience.textContent = input.checked ? 'Public' : 'Friends only';
        drawPosts();
      });
      label.append(input, icon, make('span', '', post.text), audience);
      return label;
    }));
  }
  function drawData() {
    const apps = checked('dp-data-mode') === 'apps';
    get('dp-apps').hidden = !apps;
    get('dp-posts-lab').hidden = apps;
    get('dp-data-title').textContent = apps ? 'Give each app just enough' : 'What do eight posts add up to?';
    if (apps) drawApps(); else drawPosts();
  }
  function resetData(which) {
    if (which !== 'posts') {
      levels = Object.fromEntries(Model.APPS.map(app => [app.id, Object.fromEntries(Object.keys(app.asks).map(id => [id, 2]))]));
      currentApp = Model.APPS[0];
      drawPermissions();
    }
    if (which !== 'apps') {
      publicPosts = Model.POSTS.map(post => post.id);
      buildPosts();
    }
    drawData();
  }
  all('input[name="dp-data-mode"]').forEach(input => input.addEventListener('change', drawData));
  get('dp-data-reset').addEventListener('click', () => resetData(checked('dp-data-mode')));
  resetData();

  /* ---- 6. Your reset. Nothing here is stored. ---- */
  function checkbox(text, onChange) {
    const label = make('label'), input = make('input'), body = make('span', '', text);
    input.type = 'checkbox';
    input.addEventListener('change', onChange);
    label.append(input, body);
    return { label, input, body };
  }
  const signs = Model.SIGNS.map(sign => ({ id: sign.id, ...checkbox(sign.text, drawPlan) }));
  const tasks = Model.TASKS.map(task => {
    const item = make('li'), box = checkbox(task.text, countTasks);
    const tag = make('b', 'dp-start-tag', 'Start here');
    box.body.prepend(tag);
    box.body.append(make('small', '', task.time + (task.adult ? ' · with a parent or guardian' : '')));
    item.append(box.label);
    return { id: task.id, item, tag, ...box };
  });
  get('dp-signs').replaceChildren(...signs.map(sign => sign.label));
  function countTasks() {
    const count = tasks.filter(task => task.input.checked).length;
    get('dp-plan-count').textContent = count + ' of ' + tasks.length + ' complete';
    get('dp-plan-progress').value = count;
  }
  function drawPlan() {
    const start = Model.startWith(signs.filter(sign => sign.input.checked).map(sign => sign.id));
    const rank = task => (start.includes(task.id) ? start.indexOf(task.id) : 3);
    tasks.forEach(task => { task.tag.hidden = !start.includes(task.id); });
    get('dp-checklist').replaceChildren(...[...tasks].sort((a, b) => rank(a) - rank(b)).map(task => task.item));
    get('dp-plan-title').textContent = start.length ? 'Your list, in a good order for you' : 'Ten jobs, most important first';
  }
  get('dp-plan-reset').addEventListener('click', () => {
    [...signs, ...tasks].forEach(box => { box.input.checked = false; });
    drawPlan();
    countTasks();
  });
  get('dp-print').addEventListener('click', () => {
    document.body.classList.add('dp-print-plan');
    window.print();
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('dp-print-plan'));
  drawPlan();
  countTasks();
})();

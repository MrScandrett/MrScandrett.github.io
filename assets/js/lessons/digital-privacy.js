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
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h8M8 14h5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    location: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    photos: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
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

  // All examples are ephemeral, random demonstration values. Never accept secrets.
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function charClass(ch) {
    if (ch >= '0' && ch <= '9') return 'dp-ch-d';
    if (ch === '-' || ch === '_') return 'dp-ch-s';
    if (ch >= 'A' && ch <= 'Z') return 'dp-ch-u';
    return 'dp-ch-l';
  }
  function examplePassword() {
    const slider = get('dp-length');
    const length = Number(slider.value);
    const bits = length * 6; // Each of the 64 characters has six bits of ideal entropy.
    const pct = (length - 8) / (32 - 8) * 100;
    slider.style.setProperty('--dp-pct', pct + '%');
    if (get('dp-scale-fill')) get('dp-scale-fill').style.width = pct + '%';

    const available = Boolean(globalThis.crypto?.getRandomValues);
    const exampleEl = get('dp-example');
    if (available) {
      const bytes = crypto.getRandomValues(new Uint8Array(length));
      const str = Array.from(bytes, byte => alphabet[byte & 63]).join('');
      const frag = document.createDocumentFragment();
      for (const ch of str) {
        const span = document.createElement('span');
        span.className = charClass(ch);
        span.textContent = ch;
        frag.append(span);
      }
      exampleEl.replaceChildren(frag);
    } else {
      exampleEl.textContent = 'Random examples unavailable';
    }

    get('dp-length-value').textContent = length + ' characters';
    get('dp-bits').textContent = bits + ' bits';
    get('dp-combinations').textContent = '≈ ' + (64 ** length).toExponential(2).replace('e+', ' × 10^');

    const strengthBar = get('dp-strength');
    const tier = length < 12 ? 'weak' : length < 15 ? 'fair' : length < 20 ? 'strong' : 'best';
    const tierMeta = {
      weak: { color: '#f59e7a', label: 'Too short', badge: 'dp-badge dp-badge-warn' },
      fair: { color: '#f2c170', label: 'Below target', badge: 'dp-badge dp-badge-warn' },
      strong: { color: '#6fd8e8', label: 'Strong', badge: 'dp-badge dp-badge-good' },
      best: { color: '#6ee7b7', label: 'Very strong', badge: 'dp-badge dp-badge-strong' }
    }[tier];
    strengthBar.style.width = (length / 32 * 100) + '%';
    strengthBar.style.backgroundColor = tierMeta.color;
    strengthBar.dataset.tier = tier;
    const badge = get('dp-strength-label');
    if (badge) {
      badge.textContent = tierMeta.label;
      badge.className = tierMeta.badge;
    }

    const resultEl = get('dp-password-result');
    resultEl.dataset.state = length < 15 ? 'wrong' : 'ok';
    resultEl.textContent = length < 15
      ? 'Below the recommended 15-character starting point. Increase the length.'
      : length < 20
        ? 'Longer is better. A manager can generate and remember even more characters for you.'
        : 'Excellent length for a randomly generated, unique password. Add MFA or use a passkey where possible.';
  }
  get('dp-length').addEventListener('input', examplePassword);
  get('dp-generate').addEventListener('click', () => {
    const btn = get('dp-generate');
    btn.classList.remove('dp-spin');
    void btn.offsetWidth;
    btn.classList.add('dp-spin');
    examplePassword();
  });
  examplePassword();

  const accounts = [
    ['game', 'Game account'], ['email', 'Email'], ['school', 'School'],
    ['music', 'Music'], ['social', 'Social'], ['shopping', 'Shopping']
  ];
  const keyColors = ['#6ee7b7', '#7dd3fc', '#c4b5fd', '#fcd34d', '#f9a8d4', '#a5f3fc'];
  let leaked = false;
  function renderAccounts() {
    const reused = document.querySelector('input[name="dp-strategy"]:checked').value === 'reuse';
    let exposedCount = 0;
    get('dp-accounts').replaceChildren(...accounts.map(([iconKey, name], index) => {
      const exposed = leaked && (reused || index === 0);
      if (exposed) exposedCount++;
      const card = document.createElement('div');
      card.className = 'dp-account';
      card.dataset.exposed = String(exposed);

      const top = document.createElement('div');
      top.className = 'dp-account-top';
      const symbol = document.createElement('span');
      symbol.className = 'dp-account-icon';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.append(makeIcon(exposed ? ICONS.alert : ICONS[iconKey]));

      const key = document.createElement('small');
      key.className = 'dp-key-pill';
      key.style.setProperty('--dp-key-color', reused ? '#fbbf24' : keyColors[index]);
      key.textContent = 'Password ' + (reused ? 'A' : String.fromCharCode(65 + index));
      top.append(symbol, key);

      const title = document.createElement('strong');
      title.textContent = name;
      const status = document.createElement('small');
      status.className = 'dp-account-status';
      status.textContent = exposed ? 'Password exposed' : 'Not exposed in this leak';
      card.append(top, title, status);
      return card;
    }));

    const badge = get('dp-vault-badge');
    if (badge) {
      if (!leaked) {
        badge.textContent = 'All safe';
        badge.className = 'dp-badge dp-badge-safe';
      } else if (exposedCount === 6) {
        badge.textContent = '6 / 6 exposed';
        badge.className = 'dp-badge dp-badge-danger';
      } else {
        badge.textContent = exposedCount + ' / 6 exposed';
        badge.className = 'dp-badge dp-badge-warn';
      }
    }

    const resultEl = get('dp-leak-result');
    resultEl.dataset.state = !leaked ? 'ok' : reused ? 'wrong' : 'ok';
    resultEl.textContent = !leaked
      ? 'No leak simulated yet.'
      : reused ? '6 of 6 passwords exposed. One reused secret puts every login in this example at risk.'
        : '1 of 6 passwords exposed. The other five have different passwords, so this leak does not directly expose them.';
  }
  all('input[name="dp-strategy"]').forEach(input => input.addEventListener('change', renderAccounts));
  get('dp-leak').addEventListener('click', () => { leaked = true; renderAccounts(); });
  get('dp-restore').addEventListener('click', () => { leaked = false; renderAccounts(); });
  renderAccounts();

  const messages = [
    {channel:'email', type:'Email · Known newsletter', title:'Your weekly music store newsletter', body:'You signed up last year, but no longer read these promotions. The sender is recognized.', choices:['Use the mail app’s unsubscribe control','Mark every message with “unsubscribe” as spam','Reply with your password','Delete it without unsubscribing'], correct:0, explanation:'Use the provider’s unsubscribe feature or the store’s official preference page. Deleting old messages does not stop new ones.'},
    {channel:'email', type:'Email · Unexpected message', title:'URGENT: Verify your mailbox now', body:'A stranger asks you to enter your email password to avoid losing access. There is also an “unsubscribe” link.', choices:['Click unsubscribe inside this email','Enter your login before time runs out','Report phishing, then delete','Reply to find out if they are real'], correct:2, explanation:'Report and delete. Don’t interact with links or attachments, including an unsubscribe link in a suspicious message.'},
    {channel:'phone', type:'Phone · Automated recording', title:'Press 9 to remove your number', body:'An unsolicited robocall promises to stop calling if you press a button.', choices:['Press 9','Hang up and report or block','Call the displayed number back','Give the caller your phone PIN'], correct:1, explanation:'Hang up rather than pressing buttons. The caller ID may be fake. Report and block where appropriate.'},
    {channel:'text', type:'Text · Unknown sender', title:'Package delivery failed', body:'You weren’t expecting a package. The sender asks you to open a link and pay a fee.', choices:['Send STOP to the unknown sender','Pay the fee to avoid losing the package','Open the link to investigate','Report junk; verify independently if needed'], correct:3, explanation:'Report junk or forward to 7726 when supported. Check deliveries using the company’s known site or app rather than that message.'},
    {channel:'phone', type:'Phone · Known organization', title:'Marketing calls from your gym', body:'You confirmed that these are legitimate sales calls from your gym, but you no longer want them.', choices:['Ask the verified gym to remove you from marketing lists','Give the caller a verification code','Ignore every future gym communication','Post your phone number publicly'], correct:0, explanation:'Contact the gym through its verified phone number or account page and request removal. The U.S. Do Not Call Registry can also reduce eligible sales calls.'},
    {channel:'text', type:'Text · Established subscription', title:'Weekly coupon alerts', body:'You recognize the store and previously signed up for its coupon texts. Its official instructions say to reply STOP.', choices:['Share your address to cancel','Use the documented STOP opt-out','Reply to every unknown text with STOP','Change your email password'], correct:1, explanation:'Use documented opt-out instructions for legitimate, recognized subscriptions. Don’t apply that rule to suspicious texts.'},
    {channel:'email', type:'Email · Possible account alert', title:'New login detected', body:'The message claims someone signed into your account. You cannot tell whether the message is genuine.', choices:['Click the email’s login button','Send a verification code to the sender','Open your account through its official app or address','Ignore every security alert'], correct:2, explanation:'Visit the service independently and review its security activity. If the login is unfamiliar, secure the account and revoke unknown sessions.'},
    {channel:'phone', type:'Phone · Impersonation', title:'“I’m from your bank”', body:'The caller asks you to read out a one-time login code. The caller ID looks like your bank.', choices:['Read the code quickly','Trust caller ID','Approve the unexpected login prompt','Hang up and call the bank’s known number'], correct:3, explanation:'Never share a sign-in code or approve a prompt you did not initiate. Use a number from a trusted source, such as the official app or card.'}
  ];
  let messageIndex = 0, score = 0, answered = false, results = [];
  function renderDots() {
    const dots = get('dp-message-dots');
    if (!dots) return;
    dots.replaceChildren(...messages.map((_, i) => {
      const dot = document.createElement('span');
      dot.className = 'dp-step-dot';
      if (results[i] === true) dot.dataset.state = 'correct';
      else if (results[i] === false) dot.dataset.state = 'wrong';
      else if (i === messageIndex && results.length < messages.length) dot.dataset.state = 'current';
      return dot;
    }));
  }
  function showMessage() {
    const message = messages[messageIndex];
    answered = false;
    get('dp-message-count').textContent = (messageIndex + 1) + ' / ' + messages.length;
    get('dp-message-type').textContent = message.type;
    get('dp-message-title').textContent = message.title;
    get('dp-message-body').textContent = message.body;
    get('dp-message').dataset.channel = message.channel;
    const chIcon = get('dp-channel-icon');
    if (chIcon) chIcon.replaceChildren(makeIcon(ICONS[message.channel] || ICONS.email));
    get('dp-message-feedback').textContent = 'Choose an action.';
    delete get('dp-message-feedback').dataset.state;
    get('dp-message-next').disabled = true;
    get('dp-message-next').textContent = messageIndex === messages.length - 1 ? 'View results' : 'Next message';
    renderDots();
    get('dp-message-options').replaceChildren(...message.choices.map((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const key = document.createElement('span');
      key.className = 'dp-opt-key';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = String.fromCharCode(65 + index);
      const label = document.createElement('span');
      label.textContent = choice;
      button.append(key, label);
      button.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const correct = index === message.correct;
        results[messageIndex] = correct;
        if (correct) score++;
        renderDots();
        all('#dp-message-options button').forEach((b, i) => {
          b.disabled = true;
          if (i === message.correct) b.dataset.feedback = 'correct';
          else if (i === index) b.dataset.feedback = 'wrong';
        });
        get('dp-message-feedback').dataset.state = correct ? 'correct' : 'wrong';
        get('dp-message-feedback').textContent = (correct ? 'Good decision. ' : 'Not quite. ') + message.explanation;
        get('dp-message-score').textContent = score + ' / ' + messages.length + ' correct';
        get('dp-message-next').disabled = false;
        get('dp-message-next').focus();
      });
      return button;
    }));
  }
  function resetMessages() {
    messageIndex = score = 0;
    results = [];
    get('dp-message-score').textContent = '0 / ' + messages.length + ' correct';
    showMessage();
  }
  get('dp-message-next').addEventListener('click', () => {
    if (!answered) return;
    if (messageIndex < messages.length - 1) {
      messageIndex++;
      showMessage();
      get('dp-message-options').querySelector('button').focus();
    } else {
      get('dp-message-type').textContent = 'Practice complete';
      get('dp-message-title').textContent = score + ' of ' + messages.length + ' correct';
      get('dp-message-body').textContent = 'Recognize the sender, verify independently, and choose the right response. Repeat the practice anytime.';
      get('dp-message').dataset.channel = 'done';
      const chIcon = get('dp-channel-icon');
      if (chIcon) chIcon.replaceChildren(makeIcon(ICONS.check));
      get('dp-message-options').replaceChildren();
      get('dp-message-feedback').textContent = 'Finished! Apply these decisions to your real inbox only with permission.';
      delete get('dp-message-feedback').dataset.state;
      get('dp-message-next').disabled = true;
      get('dp-message-reset').focus();
    }
  });
  get('dp-message-reset').addEventListener('click', resetMessages);
  resetMessages();

  const permissions = [
    ['location', 'Location', 'Can reveal where you are.'],
    ['contacts', 'Contacts', 'May expose other people’s information.'],
    ['mic', 'Microphone', 'Can capture nearby sound.'],
    ['photos', 'Photo library', 'May expose personal images.'],
    ['bell', 'Notifications', 'Can interrupt your attention.']
  ];
  function permissionCount() {
    const enabled = all('#dp-permissions input:checked').length;
    const resultEl = get('dp-permission-result');
    resultEl.dataset.state = enabled ? 'wrong' : 'ok';
    resultEl.textContent = enabled
      ? enabled + ' unnecessary permission' + (enabled === 1 ? ' is' : 's are') + ' still enabled in this example.'
      : 'Nice! A basic flashlight should not need any of these permissions.';
    const badge = get('dp-perm-badge');
    if (badge) {
      badge.textContent = enabled ? enabled + ' unnecessary' : 'Minimal exposure';
      badge.className = enabled ? 'dp-badge dp-badge-warn' : 'dp-badge dp-badge-safe';
    }
    const meter = get('dp-exposure-fill');
    if (meter) {
      meter.style.width = (enabled / permissions.length * 100) + '%';
      meter.dataset.safe = String(enabled === 0);
    }
  }
  get('dp-permissions').replaceChildren(...permissions.map(([iconKey, name, description]) => {
    const label = document.createElement('label');
    label.className = 'dp-perm-row';
    const left = document.createElement('div');
    left.className = 'dp-perm-info';
    const iconBox = document.createElement('span');
    iconBox.className = 'dp-perm-icon';
    iconBox.setAttribute('aria-hidden', 'true');
    iconBox.append(makeIcon(ICONS[iconKey]));
    const text = document.createElement('span');
    const title = document.createElement('strong'); title.textContent = name;
    const detail = document.createElement('small'); detail.textContent = description;
    text.append(title, detail);
    left.append(iconBox, text);

    const toggleWrap = document.createElement('span');
    toggleWrap.className = 'dp-switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = true;
    input.setAttribute('role', 'switch');
    input.setAttribute('aria-label', 'Allow ' + name.toLowerCase());
    input.addEventListener('change', permissionCount);
    const track = document.createElement('span');
    track.className = 'dp-switch-track';
    track.setAttribute('aria-hidden', 'true');
    toggleWrap.append(input, track);

    label.append(left, toggleWrap);
    return label;
  }));
  get('dp-permission-reset').addEventListener('click', () => {
    all('#dp-permissions input').forEach(input => input.checked = true);
    permissionCount();
  });
  permissionCount();

  const tasks = [
    'Secure primary email and recovery options.',
    'Choose and lock a trusted password manager.',
    'Replace weak, reused, or leaked passwords.',
    'Enable passkeys or MFA; store backup codes safely.',
    'Unsubscribe from recognized unwanted newsletters.',
    'Report spam and clear old unwanted messages.',
    'Review call and text filtering; join Do Not Call if appropriate.',
    'Review app permissions and public profile settings.',
    'Cancel unwanted subscriptions and delete unused accounts.',
    'Review public personal information and request eligible opt-outs.'
  ];
  function countTasks() {
    const count = all('#dp-checklist input:checked').length;
    get('dp-plan-count').textContent = count + ' of ' + tasks.length + ' complete';
    get('dp-plan-progress').value = count;
  }
  get('dp-checklist').replaceChildren(...tasks.map(task => {
    const label = document.createElement('label');
    const input = document.createElement('input'); input.type = 'checkbox';
    input.addEventListener('change', countTasks);
    const span = document.createElement('span');
    span.textContent = task;
    label.append(input, span);
    return label;
  }));
  get('dp-plan-reset').addEventListener('click', () => {
    all('#dp-checklist input').forEach(input => input.checked = false);
    countTasks();
  });
  get('dp-print').addEventListener('click', () => {
    document.body.classList.add('dp-print-plan');
    window.print();
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('dp-print-plan'));
  countTasks();
})();

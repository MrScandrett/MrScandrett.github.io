/* Interactive labs for the Isaiah lesson:
   1. Four Servant Songs explorer (Isaiah 42, 49, 50, 52–53)
   2. Claim sorter (Observation vs. Passage's claim vs. Later interpretation)
   3. Side-by-side translation comparison lab (BSB / KJV / ASV)
   4. Route panel inline Scripture sync
   5. Off-screen pause for the hero emblem animation */

// 1. Four Servant Songs Explorer
(() => {
  'use strict';
  const track = document.getElementById('servant-stops');
  if (!track) return;
  const songs = [
    {
      label: 'First Song',
      ref: 'Isaiah 42:1–9',
      spec: '42:1-4; 42:6-7',
      go: 'Isaiah 42:1-9',
      heading: 'A quiet justice-bringer',
      speaker: 'God speaks, introducing the servant to the assembly of nations.',
      action: 'Empowered by God’s Spirit, he brings justice gently: a bruised reed he will not break, and a smoldering wick he will not snuff out.',
      reach: 'Justice reaches “the islands” and the servant is appointed “a light for the nations.”',
      question: 'How does this servant’s method contrast with the loud imperial power of Assyria and Babylon?'
    },
    {
      label: 'Second Song',
      ref: 'Isaiah 49:1–6',
      spec: '49:1-6',
      go: 'Isaiah 49:1-6',
      heading: 'A light to the ends of the earth',
      speaker: 'The servant speaks in the first person, addressing “coastlands” and “distant peoples.”',
      action: 'Called before birth, he admits feeling he has labored in vain—yet God enlarges his mission.',
      reach: 'Not only restoring the tribes of Jacob, but bringing salvation “to the ends of the earth.”',
      question: 'Notice verse 3 calls the servant “Israel,” yet verse 5 sends the servant to bring Israel back. How do readers wrestle with that tension?'
    },
    {
      label: 'Third Song',
      ref: 'Isaiah 50:4–9',
      spec: '50:4-7',
      go: 'Isaiah 50:4-9',
      heading: 'A listening ear, a face like flint',
      speaker: 'The servant speaks as a disciplined listener who suffers insult for obeying.',
      action: 'Instead of retaliating when struck and mocked, he trusts God to vindicate him and refuses to turn back.',
      reach: 'His “instructed tongue” is meant to sustain the weary with a word.',
      question: 'What holds together vulnerability (offering his back) and courage (setting his face like flint)?'
    },
    {
      label: 'Fourth Song',
      ref: 'Isaiah 52:13–53:12',
      spec: '52:13-15; 53:3-7',
      go: 'Isaiah 53',
      heading: 'Wounded, yet exalted',
      speaker: 'God frames the opening and closing (52:13–15; 53:11–12); a stunned “we” speaks in the center.',
      action: 'Misunderstood and rejected, the servant carries the grief and guilt of others—and is raised high after suffering.',
      reach: '“Many nations” and kings fall silent in astonishment at what they finally see.',
      question: 'What does the text itself say happens to the servant? Separate those textual details from later identifications.'
    }
  ];

  const $ = id => document.getElementById(id);
  const readLink = $('servant-read');
  const useBtn = $('servant-use');
  let active = 0;

  function show(i) {
    active = i;
    const s = songs[i];
    $('servant-ref').textContent = s.ref;
    $('servant-heading').textContent = s.heading;
    $('servant-speaker').textContent = s.speaker;
    $('servant-action').textContent = s.action;
    $('servant-reach').textContent = s.reach;
    $('servant-question').textContent = s.question;
    readLink.href = '../../bible.html#/go/' + encodeURIComponent(s.go);
    if (window.IsaiahPassages) {
      window.IsaiahPassages.mount($('servant-passage'), s.spec);
    }
    track.querySelectorAll('button').forEach((b, n) => {
      b.setAttribute('aria-pressed', String(n === i));
      b.parentElement.classList.toggle('is-here', n === i);
      b.parentElement.classList.toggle('is-past', n < i);
    });
  }

  songs.forEach((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${i + 1} · ${s.label}`;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => show(i));
    li.append(b);
    track.append(li);
  });

  if (useBtn) {
    useBtn.addEventListener('click', () => {
      const notes = $('prophet-notes');
      if (!notes) return;
      const s = songs[active];
      const starter = `${s.ref} · ${s.heading}\nWhat the text itself shows: \nWhat question remains open: \nMy reading lens and connection: `;
      const before = notes.value.trim();
      notes.value = before ? `${before}\n\n${starter}` : starter;
      notes.dispatchEvent(new Event('input', { bubbles: true }));
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('reflect').scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start' });
      notes.focus({ preventScroll: true });
      notes.setSelectionRange(notes.value.length, notes.value.length);
    });
  }

  show(0);
})();

// 2. Claim Sorter (Isaiah 5:1–7 & 53:1–12)
(() => {
  'use strict';
  const form = document.getElementById('isa-evidence-form');
  if (!form) return;
  const categories = ['Observation', 'Passage’s own claim', 'Later interpretation'];
  const claims = [
    ['In Isaiah 53:3, the servant is described as despised, rejected, and familiar with grief.', 0, '53:3 directly states how the speaker describes the servant’s rejection and sorrow.'],
    ['Isaiah 5:7 declares that the vineyard is the house of Israel and the people of Judah.', 1, 'The song supplies its own explicit interpretation right at the end of the poem (5:7).'],
    ['The Ethiopian official in Acts 8 asks whether Isaiah 53 refers to the prophet or someone else, and Philip proclaims Jesus.', 2, 'Connecting Isaiah 53 specifically to Jesus is an explicit New Testament / Christian interpretive reading of the passage.'],
    ['In Isaiah 11:6, the wolf lives with the lamb and a little child leads them.', 0, '11:6 names the animals and the child directly inside the poetic vision.'],
    ['In Isaiah 49:3, the text calls the servant “Israel, in whom I will display My glory.”', 0, 'That exact wording appears in the text of 49:3, which is why Jewish interpreters often read the servant corporately as faithful Israel.'],
    ['Isaiah 58:6–7 explains that the fast God chooses is freeing the oppressed, feeding the hungry, and sheltering the homeless.', 1, 'Verses 6–7 explicitly interpret what authentic fasting means inside the passage itself.']
  ];
  const host = document.getElementById('isa-evidence-items');
  claims.forEach(([claim], i) => {
    const field = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = `${i + 1}. ${claim}`;
    field.append(legend);
    categories.forEach((cat, n) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `isa-ev-${i}`;
      input.value = n;
      input.required = true;
      label.append(input, document.createTextNode(` ${cat}`));
      field.append(label);
    });
    const fb = document.createElement('p');
    fb.className = 'isa-item-feedback';
    fb.hidden = true;
    field.append(fb);
    host.append(field);
  });
  const status = document.getElementById('isa-evidence-status');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const answers = new FormData(form);
    let score = 0;
    claims.forEach(([, answer, explanation], i) => {
      const right = Number(answers.get(`isa-ev-${i}`)) === answer;
      if (right) score++;
      const fb = host.children[i].querySelector('p');
      fb.hidden = false;
      fb.classList.toggle('is-correct', right);
      fb.classList.toggle('is-review', !right);
      fb.textContent = `${right ? 'Correct' : 'Revisit'} · ${categories[answer]}. ${explanation}`;
    });
    status.textContent = `${score} of ${claims.length} matched. Read each explanation, then revise any answer to test your reasoning.`;
  });
  form.addEventListener('reset', () => {
    host.querySelectorAll('.isa-item-feedback').forEach(p => {
      p.hidden = true;
      p.textContent = '';
      p.classList.remove('is-correct', 'is-review');
    });
    status.textContent = 'Choose a category for each claim. You can revise and check again.';
  });
})();

// 3. Side-by-Side Translation Comparison Lab
(() => {
  'use strict';
  const select = document.getElementById('isa-compare-select');
  const grid = document.getElementById('isa-compare-grid');
  const note = document.getElementById('isa-compare-note');
  if (!select || !grid || !note) return;
  const presets = [
    {
      label: 'Isaiah 1:17–18 · Justice & scarlet sins',
      spec: '1:17-18',
      note: 'Compare verbs of action in 1:17 (“correct the oppressor” vs. “relieve the oppressed”) and the wordplay of crimson/scarlet vs. snow/wool in 1:18.'
    },
    {
      label: 'Isaiah 5:7 · The vineyard explained',
      spec: '5:7',
      note: 'Notice how each translation renders the second half: “bloodshed / oppression” and “cry of distress / outcry.” In Hebrew, these lines rhyme sharply.'
    },
    {
      label: 'Isaiah 6:3 · The seraphim’s song',
      spec: '6:3',
      note: 'Compare “LORD of Hosts” vs. “LORD of hosts” and word order around “the whole earth is full of His glory.”'
    },
    {
      label: 'Isaiah 9:6 · The royal child',
      spec: '9:6',
      note: 'Notice where the comma sits in “Wonderful Counselor” (two titles or one phrase?) and how modern vs. early modern English shapes cadence.'
    },
    {
      label: 'Isaiah 40:1–3 · Comfort & the highway',
      spec: '40:1-3',
      note: 'Look at “A voice of one calling” — notice how punctuation places “in the wilderness” either with the voice crying out or with preparing the highway!'
    },
    {
      label: 'Isaiah 53:4–5 · The wounded servant',
      spec: '53:4-5',
      note: 'Compare “infirmities / griefs”, “pierced / wounded”, and “peace / chas­tisement” across 250 years of English translation.'
    },
    {
      label: 'Isaiah 58:6–7 · The fast God chooses',
      spec: '58:6-7',
      note: 'Notice how direct and physical the imperatives stay across all three translations: chains, yokes, bread, shelter, clothing.'
    },
    {
      label: 'Isaiah 65:17 · New heavens & new earth',
      spec: '65:17',
      note: 'Compare “former things” vs. “former” and how the ending echoes directly into Revelation 21:1–4.'
    }
  ];
  presets.forEach((p, i) => {
    const o = document.createElement('option');
    o.value = i;
    o.textContent = p.label;
    select.append(o);
  });
  function update() {
    const p = presets[Number(select.value) || 0];
    note.textContent = p.note;
    if (window.IsaiahPassages) {
      window.IsaiahPassages.renderCompare(grid, p.spec);
    }
  }
  select.addEventListener('change', update);
  update();
})();

// 4. Route panel: show the chosen section's focus passages inline.
(() => {
  'use strict';
  const buttons = document.getElementById('route-buttons');
  const host = document.getElementById('route-passage');
  const data = window.MajorProphets && window.MajorProphets.isaiah;
  if (!buttons || !host || !data) return;
  const sync = () => {
    const i = [...buttons.querySelectorAll('button')].findIndex(b => b.getAttribute('aria-pressed') === 'true');
    if (i < 0 || !window.IsaiahPassages) return;
    window.IsaiahPassages.mount(host, data.route[i][2]);
  };
  buttons.addEventListener('click', sync);
  sync();
})();

// 5. Hero emblem: pause CSS animation when off-screen or tab is hidden.
(() => {
  'use strict';
  const hero = document.querySelector('.isa-hero');
  if (!hero || !('IntersectionObserver' in window)) return;
  let visible = true;
  const apply = () => hero.classList.toggle('is-offscreen', !visible || document.hidden);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    apply();
  }).observe(hero);
  document.addEventListener('visibilitychange', apply);
})();

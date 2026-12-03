/*
 * when-tools-think.js — Interactive logic for When Tools Think for Us
 *
 * Powers:
 *   1. Timeline filtering by human capacity at stake and kind of evidence
 *   2. Case verdict logging + Pattern Ledger (persisted in localStorage)
 *   3. Pattern Mirror Lab (transparent mini-ELIZA rule X-ray + human contrast)
 *   4. Cross-Era Dialogue Builder (curated pairings + custom critic comparison)
 *   5. Exit Ticket Tool Charter live preview & clipboard export
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'wtt-verdicts-v1';

  var EVIDENCE_LABELS = {
    philosophy: "Philosopher's warning",
    labor: 'Labor & guild dispute',
    panic: 'Moral panic',
    rights: 'Public-interest & rights'
  };

  var CAPACITY_LABELS = {
    memory: 'Memory & Judgment',
    craft: 'Art & Craft',
    attention: 'Attention & Media',
    work: 'Work & Power',
    care: 'Care & Connection'
  };

  var VERDICT_NOTES = {
    panic: 'You read this mainly as a moral panic: look closely at what causal evidence critics lacked at the time.',
    tradeoff: 'You see a real trade-off: the tool brought genuine gains while quietly reshaping a human habit or power balance.',
    urgent: 'You see an urgent question today: the core stakes about human agency, skill, or care remain unresolved.'
  };

  var CASES = [
    {
      id: 1,
      era: '4th c. BCE',
      tool: 'Writing',
      critic: 'Plato / King Thamus',
      question: 'Can a page remember for you?',
      evidence: 'philosophy',
      capacity: 'memory',
      claim: 'External marks create the feeling of knowing without the internal practice of questioning and recall.',
      detail: 'Plato puts this critique of writing inside a written dialogue, challenging readers to defend ideas aloud.',
      aftermath: 'Writing became essential to law, science, and philosophy, while schools preserved oral debate to test comprehension.'
    },
    {
      id: 2,
      era: '1299',
      tool: 'Zero & Hindu-Arabic numerals',
      critic: 'Florentine Guild Statute',
      question: 'Who can check the books?',
      evidence: 'labor',
      capacity: 'work',
      claim: 'Written Hindu-Arabic digits in official ledgers were easier to alter than Roman numerals or spelled-out words.',
      detail: 'The guild barred merchants from official account-book entries in digits, not from private calculation.',
      aftermath: 'Double-entry bookkeeping with Hindu-Arabic numerals spread across Europe once tamper-resistant ledger habits developed.'
    },
    {
      id: 3,
      era: '1545',
      tool: 'Printing press',
      critic: 'Conrad Gessner',
      question: 'What if there are too many books to know anything well?',
      evidence: 'rights',
      capacity: 'memory',
      claim: 'Abundant print overwhelmed a single reader’s time, creating a struggle over whose selection counts as authoritative.',
      detail: 'Gessner answered the flood of printed books with his Bibliotheca Universalis—a printed guide to books.',
      aftermath: 'Indexes, encyclopedias, libraries, and citation rules arose to filter print—raising new questions about gatekeeping.'
    },
    {
      id: 4,
      era: 'Late 1700s',
      tool: 'Novels (Lesesucht)',
      critic: '18th-century commentators',
      question: 'Who gets to lose an afternoon in a book?',
      evidence: 'panic',
      capacity: 'attention',
      claim: 'Commentators warned that immersive fiction ruined attention and led readers—especially women—to neglect duties.',
      detail: 'Critics attacked absorbing novels while praising sermons or dutiful reading of the same duration.',
      aftermath: 'The novel became a cornerstone of literature and empathy, though debates over immersive leisure never disappeared.'
    },
    {
      id: 5,
      era: '1810s',
      tool: 'Power looms & textile frames',
      critic: 'Luddites (Ned Ludd)',
      question: 'What happens to the person who mastered the craft?',
      evidence: 'labor',
      capacity: 'work',
      claim: 'Employers used machinery to reorganize factories, cut wages, and replace skilled weavers’ bargaining power.',
      detail: 'Luddite proclamations targeted wage-cutting owners and specific frames, not every machine indiscriminately.',
      aftermath: 'Parliament sent troops and made frame-breaking a capital crime; later labor unions won limits on hours and pay.'
    },
    {
      id: 6,
      era: '1854',
      tool: 'Electric telegraph',
      critic: 'Henry David Thoreau',
      question: 'Does faster news give us more to say?',
      evidence: 'philosophy',
      capacity: 'attention',
      claim: 'Instant long-distance speed creates pressure to react before people have something thoughtful worth communicating.',
      detail: 'Thoreau asked what Maine and Texas urgently had to tell each other just because a wire could link them.',
      aftermath: 'Telegraphy revolutionized rail safety, weather warnings, and finance—while turning trivial gossip into breaking news.'
    },
    {
      id: 7,
      era: '1859',
      tool: 'Photography',
      critic: 'Charles Baudelaire',
      question: 'If light makes the picture, where is the artist?',
      evidence: 'philosophy',
      capacity: 'craft',
      claim: 'Optical exactness could train audiences to confuse faithful copying with imagination and artistic judgment.',
      detail: 'Baudelaire worried photography would reduce art to mechanical copying rather than serving as a humble archive.',
      aftermath: 'Painting pivoted toward Impressionism and abstraction, while photography proved itself an expressive art of framing and timing.'
    },
    {
      id: 8,
      era: '1906',
      tool: 'Phonograph & recorded music',
      critic: 'John Philip Sousa',
      question: 'Who will sing if the machine can sing for us?',
      evidence: 'labor',
      capacity: 'craft',
      claim: 'Effortless playback of polished performances could weaken amateur singing and neighborhood music-making.',
      detail: 'Sousa warned that “canned music” would replace the family gathering around a piano or amateur band.',
      aftermath: 'Recorded music built a global listening culture and helped learners study phrases by ear, even as parlor singing declined.'
    },
    {
      id: 9,
      era: '1954',
      tool: 'Crime & horror comics',
      critic: 'US Senate Subcommittee',
      question: 'Can a picture turn a reader into a delinquent?',
      evidence: 'panic',
      capacity: 'attention',
      claim: 'Critics blamed lurid comic panels for youth crime without isolating comics from poverty, war trauma, or family stress.',
      detail: 'Televised hearings focused on scary covers while ignoring how everyday readers actually used comics.',
      aftermath: 'Publishers created the restrictive Comics Code Authority; later research failed to prove comics caused delinquency.'
    },
    {
      id: 10,
      era: '1961',
      tool: 'Broadcast television',
      critic: 'Newton Minow (FCC)',
      question: 'Who chooses what a whole country watches?',
      evidence: 'rights',
      capacity: 'attention',
      claim: 'Commercial broadcasters held public airwaves yet filled prime hours with formulaic programming to sell ads.',
      detail: 'Minow challenged executives to watch a full day of their own broadcasts to confront the “vast wasteland.”',
      aftermath: 'The speech helped build political support for public broadcasting (PBS) and children’s educational mandates.'
    },
    {
      id: 11,
      era: '1960s–70s',
      tool: 'ELIZA chatbot',
      critic: 'Joseph Weizenbaum',
      question: 'How little does it take to feel heard?',
      evidence: 'rights',
      capacity: 'care',
      claim: 'Simple pattern matching and pronoun reflection trick people into attributing real empathy to a blind script.',
      detail: 'Even colleagues who knew ELIZA’s code asked Weizenbaum to leave the room so they could speak privately with it.',
      aftermath: 'Weizenbaum became a vocal critic of replacing human judgment and therapy with opaque computer systems.'
    },
    {
      id: 12,
      era: '2008',
      tool: 'Web search & hyperlinks',
      critic: 'Nicholas Carr',
      question: 'What happens to a reader who practices skimming?',
      evidence: 'philosophy',
      capacity: 'memory',
      claim: 'Constant link-hopping trains working memory for rapid scanning while making sustained deep reading feel harder.',
      detail: 'Carr noticed his own mind growing restless after a couple of pages of a book or long essay.',
      aftermath: 'Research suggests skimming and deep reading use distinct habits; digital tools speed lookup while print aids deep focus.'
    },
    {
      id: 13,
      era: '2020s',
      tool: 'Generative AI',
      critic: 'UNESCO Guidance',
      question: 'Whose thinking is in the finished work?',
      evidence: 'rights',
      capacity: 'craft',
      claim: 'Fluent machine output can hide whether a student or creator tested ideas, made choices, or skipped the struggle.',
      detail: 'UNESCO urged schools to protect human agency rather than letting automated drafts replace learning.',
      aftermath: 'Debates over disclosure, training rights, assessment, and intellectual skill are unfolding in real time.'
    },
    {
      id: 14,
      era: 'Possible future',
      tool: 'Companion robots',
      critic: 'UN Older Persons’ Rights Report',
      question: 'What part of care is a promise between people?',
      evidence: 'rights',
      capacity: 'care',
      claim: 'Assistive machines can bridge distance between people—or become an excuse to cut real human visits and staffing.',
      detail: 'The report asks who chooses the device, who can override it, and whether it supports or replaces human contact.',
      aftermath: 'Care facilities face live policy choices between human-connecting tools and cost-cutting simulated companionship.'
    }
  ];

  var CURATED_PAIRS = {
    '1-13': {
      tension: 'Both Plato and UNESCO ask what happens when an external tool produces convincing language before the learner has built internal understanding.',
      difference: 'A written book sits still and can be questioned word for word; generative AI drafts fluent new answers on demand, hiding which ideas the human ever wrestled with.',
      prompt: 'If a student can use writing as a study note and AI as a tutor, where does helpful scaffolding cross into replacing the student’s own thinking?'
    },
    '8-13': {
      tension: 'Sousa feared recorded sound would turn active players into passive consumers; AI music generators go a step further by composing and performing without a human performer at all.',
      difference: 'A phonograph record preserves an actual musician’s breath, timing, and practice; a generator supplies a polished track before anyone has learned an instrument or sung a note.',
      prompt: 'Would the same classroom rule apply to listening to a recording for inspiration and turning in an AI-generated chorus as your own composition?'
    },
    '5-13': {
      tension: 'Both disputes ask who keeps bargaining power, credit, and livelihood when an employer or platform captures a craft inside an automated system.',
      difference: 'Power looms standardized physical cloth in factories; generative AI is trained on vast archives of existing human writing, art, and music without paying or crediting each maker.',
      prompt: 'When workers or artists protest an automated tool, what evidence tells you whether they are reacting out of fear or defending concrete economic rights?'
    },
    '4-12': {
      tension: 'Both critics worry about how reading technologies shape human attention—yet they fear almost opposite habits.',
      difference: '18th-century critics feared readers getting too deeply lost in a single long novel; Carr feared web hyperlinks leaving readers unable to stay inside one long text at all.',
      prompt: 'What would count as healthy reading attention to both an 18th-century critic and Nicholas Carr?'
    },
    '7-13': {
      tension: 'Baudelaire feared the camera would mistake mechanical copying for artistic vision; generative image and text tools raise the question of authorship when no camera lens points at the world.',
      difference: 'A photographer chooses framing, timing, light, and meaning in a real place; a generative prompt delegates pixel-by-pixel rendering to statistical patterns learned from millions of existing works.',
      prompt: 'Look at Daguerre’s 1838 boulevard photo: what decisions clearly belonged to Daguerre, and how do those compare to writing a prompt?'
    },
    '11-14': {
      tension: 'Weizenbaum showed how easily humans feel heard by a tiny script; UN rights experts ask what happens when that illusion moves into vulnerable care settings.',
      difference: 'ELIZA ran as an experimental teletype demo in an MIT lab; companion robots are physical machines proposed for elders’ daily routines, where simulated affection can displace real visits.',
      prompt: 'Compare a telepresence robot that brings a real doctor into a room with an autonomous companion robot that generates its own empathy. Which promise matters more?'
    }
  };

  /* ── Helpers ── */
  function byId(id) {
    return document.getElementById(id);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function getCase(num) {
    var id = Number(num);
    for (var i = 0; i < CASES.length; i++) {
      if (CASES[i].id === id) return CASES[i];
    }
    return CASES[0];
  }

  /* ── 1 & 2. Timeline Filters + Verdict Pattern Ledger ── */
  var state = {
    capacity: 'all',
    evidence: 'all',
    verdicts: {}
  };

  function loadVerdicts() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveVerdicts() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.verdicts));
    } catch (_) {
      /* Ignore storage quota / privacy mode errors */
    }
  }

  function applyFilters() {
    var items = document.querySelectorAll('#wtt-case-list > li[data-case]');
    var visible = 0;
    items.forEach(function (li) {
      var capOk = state.capacity === 'all' || li.dataset.capacity === state.capacity;
      var evOk = state.evidence === 'all' || li.dataset.evidence === state.evidence;
      var show = capOk && evOk;
      li.hidden = !show;
      if (show) visible++;
    });

    var statusEl = byId('wtt-filter-status');
    var resetBtn = byId('wtt-reset-filters');
    var emptyEl = byId('wtt-empty');
    var isFiltered = state.capacity !== 'all' || state.evidence !== 'all';

    if (statusEl) {
      statusEl.textContent = 'Showing ' + visible + ' of ' + items.length + ' cases';
    }
    if (resetBtn) {
      resetBtn.hidden = !isFiltered;
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  }

  function setCapacityFilter(cap) {
    state.capacity = cap || 'all';
    document.querySelectorAll('[data-capacity-filter]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.capacityFilter === state.capacity ? 'true' : 'false');
    });
    applyFilters();
  }

  function setEvidenceFilter(ev) {
    state.evidence = ev || 'all';
    var sel = byId('wtt-evidence-filter');
    if (sel && sel.value !== state.evidence) sel.value = state.evidence;
    applyFilters();
  }

  function resetAllFilters() {
    setCapacityFilter('all');
    setEvidenceFilter('all');
  }

  function updateVerdictUI() {
    var counts = { panic: 0, tradeoff: 0, urgent: 0 };
    var total = 0;

    document.querySelectorAll('#wtt-case-list > li[data-case]').forEach(function (li) {
      var cid = li.dataset.case;
      var choice = state.verdicts[cid] || '';
      if (choice && counts.hasOwnProperty(choice)) {
        counts[choice]++;
        total++;
      }

      li.querySelectorAll('[data-verdict-btn]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.dataset.verdict === choice ? 'true' : 'false');
      });

      var noteEl = li.querySelector('.wtt-verdict-note');
      if (noteEl) {
        if (choice && VERDICT_NOTES[choice]) {
          noteEl.textContent = VERDICT_NOTES[choice];
          noteEl.hidden = false;
        } else {
          noteEl.textContent = '';
          noteEl.hidden = true;
        }
      }
    });

    var prog = byId('wtt-progress');
    if (prog) prog.textContent = 'Verdicts: ' + total + ' / ' + CASES.length;

    var denom = total || 1;
    var segP = byId('wtt-seg-panic');
    var segT = byId('wtt-seg-tradeoff');
    var segU = byId('wtt-seg-urgent');
    if (segP) segP.style.width = (total ? (counts.panic / denom) * 100 : 0) + '%';
    if (segT) segT.style.width = (total ? (counts.tradeoff / denom) * 100 : 0) + '%';
    if (segU) segU.style.width = (total ? (counts.urgent / denom) * 100 : 0) + '%';

    var cP = byId('wtt-count-panic');
    var cT = byId('wtt-count-tradeoff');
    var cU = byId('wtt-count-urgent');
    if (cP) cP.textContent = String(counts.panic);
    if (cT) cT.textContent = String(counts.tradeoff);
    if (cU) cU.textContent = String(counts.urgent);

    var summary = byId('wtt-ledger-summary');
    if (summary) {
      if (total === 0) {
        summary.textContent = 'Log verdicts on any cases below to track whether past fears look like moral panics, real trade-offs, or live questions today.';
      } else {
        var dominant = 'real trade-offs';
        if (counts.panic > counts.tradeoff && counts.panic >= counts.urgent) {
          dominant = 'moral panics';
        } else if (counts.urgent > counts.tradeoff && counts.urgent > counts.panic) {
          dominant = 'urgent questions still open today';
        }
        summary.textContent = 'Across ' + total + ' reviewed case' + (total === 1 ? '' : 's') + ', you most often spotted ' + dominant + '. Notice which tools actually replaced a human habit versus shifting who held control.';
      }
    }
  }

  function initTimeline() {
    state.verdicts = loadVerdicts();

    document.querySelectorAll('[data-capacity-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setCapacityFilter(btn.dataset.capacityFilter);
      });
    });

    var evSelect = byId('wtt-evidence-filter');
    if (evSelect) {
      evSelect.addEventListener('change', function () {
        setEvidenceFilter(evSelect.value);
      });
    }

    document.querySelectorAll('[data-lens-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setCapacityFilter('all');
        setEvidenceFilter(btn.dataset.lensJump);
        var tl = byId('timeline');
        if (tl) tl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    var resetBtn = byId('wtt-reset-filters');
    if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);

    var emptyReset = byId('wtt-empty-reset');
    if (emptyReset) emptyReset.addEventListener('click', resetAllFilters);

    document.querySelectorAll('.wtt-era-jumps a[href^="#case-"]').forEach(function (link) {
      link.addEventListener('click', function () {
        resetAllFilters();
      });
    });

    document.querySelectorAll('[data-verdict-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.dataset.case;
        var val = btn.dataset.verdict;
        if (state.verdicts[cid] === val) {
          delete state.verdicts[cid];
        } else {
          state.verdicts[cid] = val;
        }
        saveVerdicts();
        updateVerdictUI();
      });
    });

    var clearVerdictsBtn = byId('wtt-clear-verdicts');
    if (clearVerdictsBtn) {
      clearVerdictsBtn.addEventListener('click', function () {
        state.verdicts = {};
        saveVerdicts();
        updateVerdictUI();
      });
    }

    applyFilters();
    updateVerdictUI();
  }

  /* ── 3. Pattern Mirror Lab (Mini-ELIZA X-Ray) ── */
  var REFLECTIONS = {
    am: 'are',
    was: 'were',
    i: 'you',
    "i'd": 'you would',
    "i've": 'you have',
    "i'll": 'you will',
    "i'm": 'you are',
    im: 'you are',
    my: 'your',
    me: 'you',
    myself: 'yourself',
    you: 'me',
    your: 'my',
    yours: 'mine',
    are: 'am'
  };

  function reflectPhrase(text) {
    var words = text.trim().split(/\s+/);
    var swaps = [];
    var reflected = words.map(function (word) {
      var match = word.match(/^([^a-zA-Z']*)([a-zA-Z']+)([^a-zA-Z']*)$/);
      if (!match) return word;
      var lower = match[2].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(REFLECTIONS, lower)) {
        var rep = REFLECTIONS[lower];
        swaps.push(match[2] + ' -> ' + rep);
        return match[1] + rep + match[3];
      }
      return word;
    });
    return {
      text: reflected.join(' ').replace(/[.!?]+$/, ''),
      swaps: swaps
    };
  }

  var MIRROR_RULES = [
    {
      name: 'KEYWORD: MISS',
      pattern: /\bmiss(?:ing)?\s+(.+)/i,
      template: 'What do you miss most about {X}?',
      human: [
        'A person who has also felt homesick can share an actual memory or stay on the phone with you.',
        'A human friend notices your voice or posture—not just the four-letter string "miss".',
        'A real relationship carries responsibility: someone remembers to check in tomorrow.'
      ]
    },
    {
      name: 'KEYWORD: AI / SCHOOL',
      pattern: /\b(ai|chatbot|essay|homework|assignment|cheat)/i,
      template: 'What makes {X} feel tempting or stressful right now?',
      human: [
        'A teacher or peer can ask what argument you actually want to defend in your own words.',
        'Humans know why struggling through a messy draft builds judgment you can trust later.',
        'A chatbot echoes your stress without having any stake in whether you actually learn.'
      ]
    },
    {
      name: 'KEYWORD: MUSIC / ART',
      pattern: /\b(music|sing|song|draw|paint|art|practice)/i,
      template: 'When you think about {X}, what do you wish came easier?',
      human: [
        'A bandmate or teacher hears which phrase tripped you up and can practice it alongside you.',
        'Human audiences value the risk and effort inside a live performance, imperfections included.',
        'The machine offers a question template without ever having held an instrument.'
      ]
    },
    {
      name: 'KEYWORD: FRIEND / FAMILY',
      pattern: /\b(friend|friends|family|mom|dad|parent|sister|brother|someone)\b(.*)/i,
      template: 'Tell me more about your {X1} and how that situation leaves you feeling.',
      human: [
        'A real person understands social silence, mixed signals, and repair after disagreement.',
        'Human care risks awkwardness or conflict; ELIZA never risks offending you or losing trust.',
        'Feeling heard by a script can feel soothing for a minute, yet nothing in your real relationship changes.'
      ]
    },
    {
      name: 'KEYWORD: WORRY / FEAR',
      pattern: /\b(?:worried|afraid|scared|anxious|nervous)(?:\s+(?:about|that))?\s+(.+)/i,
      template: 'Why are you worried about {X}?',
      human: [
        'A trusted adult or friend can weigh whether a fear is realistic and help you take a concrete step.',
        'The script cannot tell whether your worry is small or urgent—it applies the same template either way.',
        'Real reassurance comes from someone who knows you and will stand beside you.'
      ]
    },
    {
      name: 'PATTERN: I FEEL / I AM',
      pattern: /\b(?:i feel|i am|i'm)\s+(.+)/i,
      template: 'How long have you felt {X}?',
      human: [
        'A human listener hears tone, context, and history behind "I feel".',
        'A script simply slices everything after the verb and pastes it into a question.',
        'Weizenbaum warned that projecting wisdom onto this trick mistakes surface grammar for care.'
      ]
    },
    {
      name: 'FALLBACK: MEMORYLESS PROMPT',
      pattern: null,
      template: 'Can you say more about what led you to say "{RAW}"?',
      human: [
        'When no keyword matches, the script hides its ignorance behind an open-ended prompt.',
        'A real listener admits when they missed your point and asks a specific follow-up.',
        'Understanding requires shared world knowledge and lived stakes—not just string substitution.'
      ]
    }
  ];

  function runMirror(rawInput) {
    var clean = (rawInput || '').trim();
    if (!clean) clean = 'I miss home';

    var matched = MIRROR_RULES[MIRROR_RULES.length - 1];
    var captured = clean;
    var reply = '';
    var swaps = [];

    for (var i = 0; i < MIRROR_RULES.length - 1; i++) {
      var rule = MIRROR_RULES[i];
      var m = clean.match(rule.pattern);
      if (m) {
        matched = rule;
        if (rule.name === 'KEYWORD: FRIEND / FAMILY') {
          captured = m[1];
          reply = rule.template.replace('{X1}', m[1].toLowerCase());
        } else {
          captured = (m[1] || clean).trim();
          var ref = reflectPhrase(captured);
          swaps = ref.swaps;
          reply = rule.template.replace('{X}', ref.text || captured);
        }
        break;
      }
    }

    if (!reply) {
      reply = matched.template.replace('{RAW}', clean.replace(/["]+/g, ''));
    }

    var replyEl = byId('wtt-mirror-reply');
    var xrayEl = byId('wtt-mirror-xray');
    var humanEl = byId('wtt-mirror-human');

    if (replyEl) replyEl.textContent = reply;

    if (xrayEl) {
      xrayEl.textContent = '';
      var lines = [
        '1. Rule matched: ' + matched.name,
        '2. Captured text: "' + captured + '"',
        '3. Pronoun flip: ' + (swaps.length ? swaps.join(', ') : 'none needed'),
        '4. Template: ' + matched.template,
        '5. Meaning parsed by machine: 0% (string pattern only)'
      ];
      lines.forEach(function (line) {
        xrayEl.appendChild(el('span', null, line));
      });
    }

    if (humanEl) {
      humanEl.textContent = '';
      matched.human.forEach(function (point) {
        humanEl.appendChild(el('li', null, point));
      });
    }
  }

  function initMirrorLab() {
    var form = byId('wtt-mirror-form');
    var input = byId('wtt-mirror-input');
    document.querySelectorAll('[data-mirror-prompt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.dataset.mirrorPrompt || '';
        if (input) input.value = text;
        runMirror(text);
      });
    });

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        runMirror(input ? input.value : '');
      });
    }

    runMirror('I miss home');
  }

  /* ── 4. Cross-Era Dialogue Builder ── */
  function buildGenericPair(a, b) {
    var sameCap = a.capacity === b.capacity;
    var tension = sameCap
      ? 'Both ' + a.critic + ' (' + a.era + ') and ' + b.critic + ' (' + b.era + ') focus on ' + CAPACITY_LABELS[a.capacity].toLowerCase() + '—asking what human habit fades when ' + a.tool.toLowerCase() + ' or ' + b.tool.toLowerCase() + ' steps in.'
      : a.critic + ' (' + a.era + ') guards ' + CAPACITY_LABELS[a.capacity].toLowerCase() + ', while ' + b.critic + ' (' + b.era + ') worries about ' + CAPACITY_LABELS[b.capacity].toLowerCase() + '. Putting them side by side reveals how technological fears shift across society.';

    var difference = a.tool + ' (' + EVIDENCE_LABELS[a.evidence].toLowerCase() + ') raises a question about ' + a.claim.charAt(0).toLowerCase() + a.claim.slice(1) + ' Meanwhile, ' + b.tool.toLowerCase() + ' (' + EVIDENCE_LABELS[b.evidence].toLowerCase() + ') shifts the stakes: ' + b.claim.charAt(0).toLowerCase() + b.claim.slice(1);

    var prompt = 'Which tool leaves more decisions in the user’s hands—' + a.tool.toLowerCase() + ' or ' + b.tool.toLowerCase() + '—and would one classroom or civic rule cover both?';
    return { tension: tension, difference: difference, prompt: prompt };
  }

  function renderCriticCard(slot, c) {
    var card = el('article', 'wtt-critic-card');
    card.appendChild(el('span', 'wtt-era', slot + ' · ' + c.era + ' · ' + c.tool));
    card.appendChild(el('h3', null, c.critic + ': “' + c.question + '”'));

    var badges = el('div', 'wtt-case-meta');
    badges.appendChild(el('span', 'wtt-tag wtt-tag--' + c.evidence, EVIDENCE_LABELS[c.evidence]));
    badges.appendChild(el('span', 'wtt-tag wtt-tag--capacity', CAPACITY_LABELS[c.capacity]));
    card.appendChild(badges);

    card.appendChild(el('p', null, c.claim));
    var detailP = el('p', null);
    var detailStrong = el('strong', null, 'Key detail: ');
    detailP.appendChild(detailStrong);
    detailP.appendChild(document.createTextNode(c.detail));
    card.appendChild(detailP);

    var jump = el('a', 'wtt-source-link', 'Inspect Case ' + c.id + ' in timeline ↑');
    jump.href = '#case-' + c.id;
    jump.addEventListener('click', function () {
      resetAllFilters();
    });
    card.appendChild(jump);
    return card;
  }

  function renderDialogue() {
    var selA = byId('wtt-pair-a');
    var selB = byId('wtt-pair-b');
    var cardsWrap = byId('wtt-pair-cards');
    var tensionEl = byId('wtt-pair-tension');
    var diffEl = byId('wtt-pair-difference');
    var promptEl = byId('wtt-pair-prompt');

    if (!selA || !selB || !cardsWrap) return;

    var idA = Number(selA.value);
    var idB = Number(selB.value);
    var a = getCase(idA);
    var b = getCase(idB);

    cardsWrap.textContent = '';
    cardsWrap.appendChild(renderCriticCard('Critic A', a));
    cardsWrap.appendChild(renderCriticCard('Critic B', b));

    var low = Math.min(idA, idB);
    var high = Math.max(idA, idB);
    var key = low + '-' + high;

    var analysis;
    if (idA === idB) {
      analysis = {
        tension: 'You selected the same era twice (' + a.critic + '). Try pairing two different centuries to see what changed between tools.',
        difference: 'Compare ' + a.tool.toLowerCase() + ' against a modern digital system (like Generative AI or Companion Robots) to test whether the same rule still holds.',
        prompt: 'Pick a second critic in the Critic B menu to launch a dialogue across eras.'
      };
    } else if (CURATED_PAIRS[key]) {
      analysis = CURATED_PAIRS[key];
    } else {
      analysis = buildGenericPair(a, b);
    }

    if (tensionEl) tensionEl.textContent = analysis.tension;
    if (diffEl) diffEl.textContent = analysis.difference;
    if (promptEl) promptEl.textContent = analysis.prompt;

    document.querySelectorAll('[data-pair-preset]').forEach(function (btn) {
      var parts = (btn.dataset.pairPreset || '').split('-').map(Number);
      var match = (parts[0] === idA && parts[1] === idB) || (parts[0] === idB && parts[1] === idA);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    });
  }

  function initDialogue() {
    var selA = byId('wtt-pair-a');
    var selB = byId('wtt-pair-b');
    if (!selA || !selB) return;

    CASES.forEach(function (c) {
      var label = c.id + '. ' + c.era + ' — ' + c.tool + ' (' + c.critic + ')';
      var optA = el('option', null, label);
      optA.value = String(c.id);
      var optB = el('option', null, label);
      optB.value = String(c.id);
      selA.appendChild(optA);
      selB.appendChild(optB);
    });

    selA.value = '8';
    selB.value = '13';

    selA.addEventListener('change', renderDialogue);
    selB.addEventListener('change', renderDialogue);

    document.querySelectorAll('[data-pair-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = (btn.dataset.pairPreset || '1-13').split('-');
        selA.value = parts[0];
        selB.value = parts[1];
        renderDialogue();
      });
    });

    var swapBtn = byId('wtt-swap-pair');
    if (swapBtn) {
      swapBtn.addEventListener('click', function () {
        var temp = selA.value;
        selA.value = selB.value;
        selB.value = temp;
        renderDialogue();
      });
    }

    renderDialogue();
  }

  /* ── 5. Exit Ticket Tool Charter ── */
  function updateCharterPreview() {
    var tool = byId('wtt-charter-tool');
    var help = byId('wtt-charter-help');
    var keep = byId('wtt-charter-keep');
    var because = byId('wtt-charter-because');
    var change = byId('wtt-charter-change');
    var preview = byId('wtt-charter-preview');
    if (!preview) return;

    var toolName = (tool && tool.value.trim()) || 'this tool';
    var helpText = (help && help.value.trim()) || '___';
    var keepText = (keep && keep.value.trim()) || '___';
    var becauseText = (because && because.value.trim()) || '___';
    var changeText = (change && change.value.trim()) || '___';

    preview.textContent =
      'Tool: ' + toolName + ' — ' +
      '“I would let the tool help with ' + helpText + '. ' +
      'I would keep practicing ' + keepText + ' myself because ' + becauseText + '. ' +
      'I would change my mind if I saw ' + changeText + '.”';
  }

  function initCharter() {
    var form = byId('wtt-charter-form');
    var statusEl = byId('wtt-charter-status');
    var preview = byId('wtt-charter-preview');
    if (!form) return;

    form.querySelectorAll('input').forEach(function (input) {
      input.addEventListener('input', updateCharterPreview);
    });

    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        updateCharterPreview();
        if (statusEl) statusEl.textContent = '';
      }, 0);
    });

    function copyCharter() {
      if (!preview) return;
      var text = preview.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (statusEl) statusEl.textContent = 'Charter copied to clipboard.';
        }, function () {
          if (statusEl) statusEl.textContent = 'Select the preview box above to copy your charter.';
        });
      } else if (statusEl) {
        statusEl.textContent = 'Select the preview box above to copy your charter.';
      }
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      copyCharter();
    });

    updateCharterPreview();
  }

  /* ── Boot ── */
  document.addEventListener('DOMContentLoaded', function () {
    initTimeline();
    initMirrorLab();
    initDialogue();
    initCharter();
  });
}());

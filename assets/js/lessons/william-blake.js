/* Interactive engines for William Blake: Songs of Innocence and of Experience
 * Companion to lessons/language-literature/books/william-blake-songs.html
 */
(function () {
  'use strict';

  /* ── Shared Tab Builder (ARIA + Arrow/Home/End keyboard nav) ─── */
  function wireTabs(tabsEl, panelsEl, items, buildPanel, prefix) {
    if (!tabsEl || !panelsEl) return;
    tabsEl.textContent = '';
    panelsEl.textContent = '';
    var tabs = [];
    var panels = [];

    items.forEach(function (item, i) {
      var tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'bk-tab';
      tab.setAttribute('role', 'tab');
      tab.id = prefix + '-tab-' + i;
      tab.setAttribute('aria-controls', prefix + '-panel-' + i);
      tab.textContent = item.label;
      tabsEl.appendChild(tab);

      var panel = document.createElement('div');
      panel.className = 'bk-panel';
      panel.setAttribute('role', 'tabpanel');
      panel.id = prefix + '-panel-' + i;
      panel.setAttribute('aria-labelledby', tab.id);
      buildPanel(panel, item, i);
      panelsEl.appendChild(panel);

      tabs.push(tab);
      panels.push(panel);
    });

    function select(n, focus) {
      tabs.forEach(function (t, i) {
        var on = i === n;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[n].focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) {
          e.preventDefault();
          select(n, true);
        }
      });
    });

    select(0, false);
  }

  /* ── 1. Sticky Jump-Nav Active Section Highlighter ───────────── */
  function initJumpNav() {
    var nav = document.getElementById('bk-jump-nav');
    if (!nav || !window.IntersectionObserver) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var byId = new Map();
    links.forEach(function (a) {
      byId.set(a.getAttribute('href').slice(1), a);
    });
    var targets = [];
    byId.forEach(function (_, id) {
      var el = document.getElementById(id);
      if (el) targets.push(el);
    });
    if (!targets.length) return;

    function setActive(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    var obs = new IntersectionObserver(function (entries) {
      var visible = entries
        .filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      if (visible.length) setActive(visible[0].target.id);
    }, { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 });

    targets.forEach(function (el) { obs.observe(el); });
  }

  /* ── 2. Close-Reading Lens Bar (The Lamb & The Tyger) ────────── */
  function initPoemLenses() {
    var scope = document.getElementById('bk-pair-scope');
    var summary = document.getElementById('bk-lens-summary');
    if (!scope) return;
    var buttons = Array.prototype.slice.call(scope.querySelectorAll('[data-lens]'));
    var active = new Set();
    var msgs = {
      questions: 'Questions highlighted: The Lamb asks 1 gentle question and answers it. The Tyger has 13 question marks (14 questions total including the stanza 4 exclamation) and leaves every one unanswered.',
      fire: 'Forge & fire imagery highlighted: Notice how Blake turns the maker into a blacksmith with hammer, chain, furnace, and anvil—echoing London’s early factories.',
      diff: 'Refrain diff highlighted: Stanza 6 repeats Stanza 1 almost word for word—except "Could frame" becomes "Dare frame" (and punctuation tightens). From ability to moral courage.'
    };

    function sync() {
      var list = Array.from(active);
      if (list.length) scope.setAttribute('data-lens', list.join(' '));
      else scope.removeAttribute('data-lens');
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', active.has(btn.dataset.lens) ? 'true' : 'false');
      });
      if (summary) {
        if (!list.length) {
          summary.textContent = 'Toggle one or more lenses above to highlight patterns across both poems at once.';
        } else {
          summary.textContent = list.map(function (k) { return msgs[k]; }).join(' ');
        }
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.lens;
        if (active.has(key)) active.delete(key);
        else active.add(key);
        sync();
      });
    });
    sync();
  }

  /* ── 3. Synchronized Tyger Stanza Explorer + Meter Scrubber ──── */
  var audioCtx = null;
  function playBeat(stressed, gentle) {
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      if (gentle) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(stressed ? 392 : 293.66, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(stressed ? 0.14 : 0.06, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      } else {
        // Soft blacksmith anvil / pulse
        osc.type = stressed ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(stressed ? 196 : 146.83, now);
        osc.frequency.exponentialRampToValueAtTime(stressed ? 110 : 98, now + 0.14);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(stressed ? 0.18 : 0.07, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      }
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (_) { /* ignore audio errors */ }
  }

  function initTygerExplorer() {
    var stanzas = [
      {
        label: 'Stanza 1',
        title: 'The opening image',
        text: 'Tyger Tyger, burning bright,\nIn the forests of the night;\nWhat immortal hand or eye,\nCould frame thy fearful symmetry?',
        note: 'The rhythm pounds like a drum (trochaic tetrameter: DUM-da DUM-da DUM-da DUM). "Burning bright" makes the animal a fire against darkness. "Frame" means both to build and to put in a picture frame. "Fearful symmetry" holds two ideas: perfectly balanced, and terrifying.',
        beat: [
          ['TY', 1], ['ger', 0], ['TY', 1], ['ger', 0], ['BUR', 1], ['ning', 0], ['BRIGHT', 1]
        ],
        gentle: false,
        beatLabel: 'Anvil trochees · Stanza 1, line 1'
      },
      {
        label: 'Stanza 2',
        title: 'Where was it made?',
        text: 'In what distant deeps or skies.\nBurnt the fire of thine eyes?\nOn what wings dare he aspire?\nWhat the hand, dare seize the fire?',
        note: 'The setting stretches from the ocean deeps to the sky. The maker is compared to Icarus (flying too high) or Prometheus (stealing fire). Both myths punish anyone who reaches for divine power, so making the tiger sounds like a dangerous act.',
        beat: [
          ['BURNT', 1], ['the', 0], ['FIRE', 1], ['of', 0], ['THINE', 1], ['EYES', 1]
        ],
        gentle: false,
        beatLabel: 'Stressed closing · Stanza 2, line 2'
      },
      {
        label: 'Stanza 3',
        title: 'The body takes shape',
        text: 'And what shoulder, & what art,\nCould twist the sinews of thy heart?\nAnd when thy heart began to beat,\nWhat dread hand? & what dread feet?',
        note: 'Now the maker has a body: shoulder, hand, feet. "Twist the sinews" is physical effort. Then comes the moment the heart begins, and the word "dread" appears twice. The maker seems to be as frightening as the creation.',
        beat: [
          ['WHAT', 1], ['dread', 0], ['HAND?', 1], ['&', 0], ['WHAT', 1], ['dread', 0], ['FEET?', 1]
        ],
        gentle: false,
        beatLabel: 'Heartbeat thud · Stanza 3, line 4'
      },
      {
        label: 'Stanza 4',
        title: 'The forge',
        text: 'What the hammer? what the chain,\nIn what furnace was thy brain?\nWhat the anvil? what dread grasp,\nDare its deadly terrors clasp!',
        note: 'The creation becomes industrial: hammer, chain, furnace, anvil. Blake was living through the start of the Industrial Revolution, and its factories echo here. Notice the pile-up of tools—almost no verbs, just pounding questions.',
        beat: [
          ['WHAT', 1], ['the', 0], ['HAM', 1], ['mer?', 0], ['WHAT', 1], ['the', 0], ['CHAIN', 1]
        ],
        gentle: false,
        beatLabel: 'Hammer & anvil · Stanza 4, line 1'
      },
      {
        label: 'Stanza 5',
        title: 'The turning point',
        text: 'When the stars threw down their spears\nAnd water\'d heaven with their tears:\nDid he smile his work to see?\nDid he who made the Lamb make thee?',
        note: 'Everything shifts. The stars "threw down their spears" may show surrender, or rebellion. Then comes the poem\'s big question: did the same maker create the gentle Lamb and the fierce tiger? Blake does not answer.',
        beat: [
          ['DID', 1], ['he', 0], ['WHO', 0], ['MADE', 1], ['the', 0], ['LAMB', 1], ['make', 0], ['THEE?', 1]
        ],
        gentle: false,
        beatLabel: 'The big question · Stanza 5, line 4'
      },
      {
        label: 'Stanza 6',
        title: 'The return, with one change',
        text: 'Tyger Tyger burning bright,\nIn the forests of the night:\nWhat immortal hand or eye,\nDare frame thy fearful symmetry?',
        note: 'The poem ends by repeating stanza one, but "Could" has become "Dare." The question is no longer about ability—it is about courage and responsibility. Nothing is resolved, so the reader is left holding the question.',
        beat: [
          ['DARE', 1], ['frame', 0], ['THY', 1], ['fear', 0], ['ful', 0], ['SYM', 1], ['me', 0], ['TRY?', 1]
        ],
        gentle: false,
        beatLabel: 'Final dare · Stanza 6, line 4'
      }
    ];

    var timers = [];
    function clearTimers() {
      timers.forEach(function (id) { clearTimeout(id); });
      timers = [];
      document.querySelectorAll('.bk-syl.is-active').forEach(function (el) {
        el.classList.remove('is-active');
      });
    }

    function buildMeter(container, beat, label, gentle) {
      var box = document.createElement('div');
      box.className = 'bk-meter-box';

      var head = document.createElement('div');
      head.className = 'bk-meter-head';
      var title = document.createElement('strong');
      title.textContent = 'Feel the Beat: ' + label;
      var playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'bk-btn small';
      playBtn.textContent = '▶ Hear beat';
      head.appendChild(title);
      head.appendChild(playBtn);

      var row = document.createElement('div');
      row.className = 'bk-syllables';
      var els = beat.map(function (pair) {
        var s = document.createElement('span');
        s.className = 'bk-syl' + (pair[1] ? ' is-stress' : '') + (gentle ? ' is-gentle' : '');
        var txt = document.createElement('span');
        txt.textContent = pair[0];
        var bar = document.createElement('span');
        bar.className = 'bk-syl-bar';
        bar.setAttribute('aria-hidden', 'true');
        s.appendChild(txt);
        s.appendChild(bar);
        row.appendChild(s);
        return s;
      });

      playBtn.addEventListener('click', function () {
        clearTimers();
        var step = gentle ? 310 : 280;
        els.forEach(function (el, idx) {
          timers.push(setTimeout(function () {
            els.forEach(function (e) { e.classList.remove('is-active'); });
            el.classList.add('is-active');
            playBeat(!!beat[idx][1], gentle);
          }, idx * step));
        });
        timers.push(setTimeout(clearTimers, els.length * step + 260));
      });

      box.appendChild(head);
      box.appendChild(row);
      container.appendChild(box);
    }

    wireTabs(
      document.getElementById('bk-tyger-tabs'),
      document.getElementById('bk-tyger-panels'),
      stanzas,
      function (panel, item) {
        var poem = document.createElement('p');
        poem.className = 'bk-stanza-poem';
        poem.textContent = item.text;
        panel.appendChild(poem);

        buildMeter(panel, item.beat, item.beatLabel, item.gentle);

        var note = document.createElement('div');
        note.className = 'bk-note';
        var strong = document.createElement('strong');
        strong.textContent = item.title;
        var p = document.createElement('p');
        p.textContent = item.note;
        note.appendChild(strong);
        note.appendChild(p);
        panel.appendChild(note);
      },
      'bk-tyger'
    );

    // Optional Lamb lullaby beat comparison under the tabs
    var lambMount = document.getElementById('bk-lamb-beat-mount');
    if (lambMount) {
      buildMeter(
        lambMount,
        [['LIT', 1], ['tle', 0], ['LAMB', 1], ['who', 0], ['MADE', 1], ['thee?', 0]],
        'Compare with The Lamb (gentle rocking lullaby)',
        true
      );
    }
  }

  /* ── 4. Interactive London Lens Cards ────────────────────────── */
  function initLondonLenses() {
    var scope = document.getElementById('bk-london-scope');
    var note = document.getElementById('bk-london-status');
    if (!scope) return;
    var btns = Array.prototype.slice.call(scope.querySelectorAll('[data-london-btn]'));
    var statusMsgs = {
      charter: 'Showing "charter\'d" (2×): Even London\'s river is mapped, licensed, and turned into property.',
      manacles: 'Showing "mind-forg\'d manacles" (1×): Chains forged inside human minds by fear, habit, and obedience.',
      every: 'Showing "every" (7× total — 5× in stanza 2 alone!): Repetition makes the suffering impossible to escape.',
      sounds: 'Showing cries/sounds (green) & institutions (red): Blake names the Church, Palace, and Marriage through the people they hurt.'
    };

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.dataset.londonBtn;
        var current = scope.getAttribute('data-london-lens');
        var next = current === key ? '' : key;
        if (next) scope.setAttribute('data-london-lens', next);
        else scope.removeAttribute('data-london-lens');

        btns.forEach(function (b) {
          b.setAttribute('aria-pressed', b.dataset.londonBtn === next ? 'true' : 'false');
        });
        if (note) {
          note.textContent = next
            ? statusMsgs[next]
            : 'Click any note card to highlight those exact words inside "London."';
        }
      });
    });
  }

  /* ── 5. Religion in Two Contrary States Tabs ─────────────────── */
  function initFaithPairs() {
    function poemCard(poem, kind) {
      var card = document.createElement('article');
      card.className = 'bk-poem-card ' + kind;
      var tag = document.createElement('span');
      tag.className = 'bk-poem-tag';
      tag.textContent = poem.book;
      var h = document.createElement('h3');
      h.textContent = poem.title;
      card.appendChild(tag);
      card.appendChild(h);
      if (poem.excerpt) {
        var ex = document.createElement('span');
        ex.className = 'bk-poem-excerpt';
        ex.textContent = poem.excerpt;
        card.appendChild(ex);
      }
      var body = document.createElement('p');
      body.className = 'bk-poem';
      body.textContent = poem.text;
      card.appendChild(body);
      return card;
    }

    var pairs = [
      {
        label: 'The Divine Image',
        title: 'The same virtues, turned inside out',
        note: 'In Innocence, Mercy, Pity, Peace, and Love are God, and they live in every human face, "In heathen, turk or jew." In Experience the same virtues become suspicious: pity needs someone to be poor, and mercy needs someone to be unhappy. The Tree of Mystery grows from "holy fears" and false humility, and it grows "in the Human Brain," not in nature. Blake is not rejecting mercy. He is asking whether a religion can use kind words to keep people in their place.',
        inn: { book: 'Songs of Innocence · 1789', title: 'The Divine Image', text: 'To Mercy Pity Peace and Love,\nAll pray in their distress:\nAnd to these virtues of delight\nReturn their thankfulness.\n\nFor Mercy Pity Peace and Love,\nIs God our father dear:\nAnd Mercy Pity Peace and Love,\nIs Man his child and care.\n\nFor Mercy has a human heart\nPity, a human face:\nAnd Love, the human form divine,\nAnd Peace, the human dress.\n\nThen every man of every clime,\nThat prays in his distress,\nPrays to the human form divine\nLove Mercy Pity Peace.\n\nAnd all must love the human form,\nIn heathen, turk or jew.\nWhere Mercy, Love & Pity dwell,\nThere God is dwelling too.' },
        exp: { book: 'Songs of Experience · 1794', title: 'The Human Abstract', text: 'Pity would be no more,\nIf we did not make somebody Poor:\nAnd Mercy no more could be,\nIf all were as happy as we;\n\nAnd mutual fear brings peace;\nTill the selfish loves increase.\nThen Cruelty knits a snare,\nAnd spreads his baits with care.\n\nHe sits down with holy fears,\nAnd waters the ground with tears:\nThen Humility takes its root\nUnderneath his foot.\n\nSoon spreads the dismal shade\nOf Mystery over his head;\nAnd the Caterpiller and Fly,\nFeed on the Mystery.\n\nAnd it bears the fruit of Deceit,\nRuddy and sweet to eat;\nAnd the Raven his nest has made\nIn its thickest shade.\n\nThe Gods of the earth and sea,\nSought thro\' Nature to find this Tree\nBut their search was all in vain:\nThere grows one in the Human Brain' }
      },
      {
        label: 'Holy Thursday',
        title: 'One church service, two ways of seeing',
        note: 'Each year thousands of London\'s <span data-glossary="charity school">charity-school</span> children were marched into St Paul\'s Cathedral for a service of thanksgiving. The Innocence speaker sees a glorious crowd of "lambs," led by <span data-glossary="beadle">beadles</span> with white wands, and ends with a moral about pity. The Experience speaker asks the question the ceremony hides: why are there so many poor children in "a rich and fruitful land" at all? Charity is good, Blake suggests, but charity that needs poverty to display itself is "cold and usurous."',
        inn: { book: 'Songs of Innocence · 1789', title: 'Holy Thursday', text: '\'Twas on a Holy Thursday their innocent faces clean\nThe children walking two & two in red & blue & green\nGrey headed beadles walkd before with wands as white as snow\nTill into the high dome of Pauls they like Thames waters flow\n\nO what a multitude they seemd these flowers of London town\nSeated in companies they sit with radiance all their own\nThe hum of multitudes was there but multitudes of lambs\nThousands of little boys & girls raising their innocent hands\n\nNow like a mighty wind they raise to heaven the voice of song\nOr like harmonious thunderings the seats of heaven among\nBeneath them sit the aged men wise guardians of the poor\nThen cherish pity, lest you drive an angel from your door' },
        exp: { book: 'Songs of Experience · 1794', title: 'Holy Thursday', text: 'Is this a holy thing to see,\nIn a rich and fruitful land,\nBabes reducd to misery,\nFed with cold and usurous hand?\n\nIs that trembling cry a song?\nCan it be a song of joy?\nAnd so many children poor?\nIt is a land of poverty!\n\nAnd their sun does never shine.\nAnd their fields are bleak & bare.\nAnd their ways are fill\'d with thorns.\nIt is eternal winter there.\n\nFor where-e\'er the sun does shine,\nAnd where-e\'er the rain does fall:\nBabe can never hunger there,\nNor poverty the mind appall.' }
      },
      {
        label: 'The Chimney Sweeper',
        title: 'Heaven as comfort, or heaven as an excuse?',
        note: 'In Innocence, a sold child finds real comfort in a dream of an angel who frees the sweepers. But the last line, "So if all do their duty, they need not fear harm," is a lie the reader can see through: the boys will be harmed anyway. In Experience, the child speaks for himself. His parents "are gone up to the church to pray," and he accuses "God & his Priest & King" of building "a heaven of our misery." Notice who Blake blames: not God alone, but God as used by the powerful.',
        inn: { book: 'Songs of Innocence · 1789', title: 'The Chimney Sweeper', text: 'When my mother died I was very young,\nAnd my father sold me while yet my tongue,\nCould scarcely cry weep weep weep weep.\nSo your chimneys I sweep & in soot I sleep.\n\nTheres little Tom Dacre, who cried when his head\nThat curl\'d like a lambs back, was shav\'d, so I said.\nHush Tom never mind it, for when your head\'s bare,\nYou know that the soot cannot spoil your white hair.\n\nAnd so he was quiet, & that very night,\nAs Tom was a sleeping he had such a sight,\nThat thousands of sweepers Dick, Joe, Ned & Jack\nWere all of them lock\'d up in coffins of black,\n\nAnd by came an Angel who had a bright key,\nAnd he opend the coffins & set them all free.\nThen down a green plain leaping laughing they run\nAnd wash in a river and shine in the Sun.\n\nThen naked & white, all their bags left behind,\nThey rise upon clouds, and sport in the wind.\nAnd the Angel told Tom if he\'d be a good boy,\nHe\'d have God for his father & never want joy.\n\nAnd so Tom awoke and we rose in the dark\nAnd got with our bags & our brushes to work.\nTho\' the morning was cold, Tom was happy & warm,\nSo if all do their duty, they need not fear harm.' },
        exp: { book: 'Songs of Experience · 1794', title: 'The Chimney Sweeper', text: 'A little black thing among the snow:\nCrying weep, weep, in notes of woe!\nWhere are thy father & mother? say?\nThey are both gone up to the church to pray.\n\nBecause I was happy upon the heath,\nAnd smil\'d among the winters snow:\nThey clothed me in the clothes of death,\nAnd taught me to sing the notes of woe.\n\nAnd because I am happy, & dance & sing,\nThey think they have done me no injury:\nAnd are gone to praise God & his Priest & King\nWho make up a heaven of our misery.' }
      },
      {
        label: 'The Garden of Love',
        title: 'The chapel built on the playground',
        note: 'The Echoing Green is a village green where children play while the old folk watch, and the whole place echoes with joy. In The Garden of Love the speaker returns to "the green" where he "used to play" and finds a chapel on it, with "Thou shalt not." written over the door. The Ten Commandments\' wording becomes a locked gate. Look at the last two lines: the rhythm stretches out and drags, as if it too is bound "with briars." Blake\'s target is religion that teaches mainly by forbidding.',
        inn: { book: 'Songs of Innocence · 1789', title: 'The Echoing Green', excerpt: 'First stanza of three', text: 'The Sun does arise,\nAnd make happy the skies.\nThe merry bells ring,\nTo welcome the Spring.\nThe sky-lark and thrush,\nThe birds of the bush,\nSing louder around,\nTo the bells chearful sound.\nWhile our sports shall be seen\nOn the Ecchoing Green.' },
        exp: { book: 'Songs of Experience · 1794', title: 'The Garden of Love', text: 'I went to the Garden of Love,\nAnd saw what I never had seen:\nA Chapel was built in the midst,\nWhere I used to play on the green.\n\nAnd the gates of this Chapel were shut,\nAnd Thou shalt not. writ over the door;\nSo I turn\'d to the Garden of Love,\nThat so many sweet flowers bore.\n\nAnd I saw it was filled with graves,\nAnd tomb-stones where flowers should be:\nAnd Priests in black gowns, were walking their rounds,\nAnd binding with briars, my joys & desires.' }
      }
    ];

    wireTabs(
      document.getElementById('bk-faith-tabs'),
      document.getElementById('bk-faith-panels'),
      pairs,
      function (panel, pair) {
        var grid = document.createElement('div');
        grid.className = 'bk-pair';
        grid.appendChild(poemCard(pair.inn, 'innocence'));
        grid.appendChild(poemCard(pair.exp, 'experience'));
        var note = document.createElement('div');
        note.className = 'bk-note';
        // Static strings written in this file; innerHTML preserves data-glossary marks.
        note.innerHTML = '<strong>' + pair.title + '</strong><p>' + pair.note + '</p>';
        panel.appendChild(grid);
        panel.appendChild(note);
      },
      'bk-faith'
    );
  }

  /* ── 6. Interactive Book of Job Split Slider & Symbol Pins ───── */
  function initJobCompare() {
    var frame = document.getElementById('bk-job-compare');
    var range = document.getElementById('bk-job-range');
    var sliderWrap = document.getElementById('bk-job-slider-wrap');
    var sideBySide = document.getElementById('bk-job-side-by-side');
    var btnSlider = document.getElementById('bk-job-mode-slider');
    var btnSide = document.getElementById('bk-job-mode-side');
    var pinNote = document.getElementById('bk-job-pin-note');
    var pinBtns = Array.prototype.slice.call(document.querySelectorAll('[data-job-pin]'));

    if (!frame || !range) return;

    function setSplit(val) {
      var clamped = Math.max(0, Math.min(100, Number(val)));
      frame.style.setProperty('--job-split', clamped + '%');
      range.value = String(clamped);
    }

    range.addEventListener('input', function () { setSplit(range.value); });
    setSplit(50);

    function setMode(mode) {
      var isSlider = mode === 'slider';
      if (sliderWrap) sliderWrap.hidden = !isSlider;
      if (sideBySide) sideBySide.hidden = isSlider;
      if (btnSlider) {
        btnSlider.setAttribute('aria-pressed', isSlider ? 'true' : 'false');
        btnSlider.classList.toggle('solid', isSlider);
      }
      if (btnSide) {
        btnSide.setAttribute('aria-pressed', isSlider ? 'false' : 'true');
        btnSide.classList.toggle('solid', !isSlider);
      }
    }

    if (btnSlider) btnSlider.addEventListener('click', function () { setMode('slider'); });
    if (btnSide) btnSide.addEventListener('click', function () { setMode('side'); });
    setMode('slider');

    var pins = [
      { split: 50, title: '1. Silent instruments vs. living music', text: 'In Plate 1 the harps and horns hang unused in the tree, like the exiles\' harps hung on willows in Psalm 137. In Plate 21 everyone plays together. For Blake, art and song are worship.' },
      { split: 46, title: '2. Open books vs. no books', text: 'Plate 1\'s family reads from heavy open books on their laps. In Plate 21 the books are gone: faith has moved from obeying written rules to living vision.' },
      { split: 20, title: '3. Sunset vs. sunrise', text: 'Look at the horizon line. Plate 1 sinks into dusk and crescent moon; Plate 21 glows with dawn. The ending is a new morning.' },
      { split: 62, title: '4. The words on the altar', text: 'Plate 1\'s altar reads "The Letter Killeth / The Spirit giveth Life" (2 Corinthians 3:6). Plate 21\'s reads "In burnt Offerings for Sin thou hast had no Pleasure" (Hebrews 10:6).' },
      { split: 80, title: '5. The border texts', text: 'Plate 1 opens with "Our Father which art in Heaven." Plate 21 crowns the page with Revelation 15:3: "Great & Marvellous are thy Works." Blake frames suffering with prayer and praise.' }
    ];

    pinBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.dataset.jobPin);
        var pin = pins[idx];
        if (!pin) return;
        setMode('slider');
        setSplit(pin.split);
        pinBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        if (pinNote) {
          pinNote.textContent = '';
          var strong = document.createElement('strong');
          strong.textContent = pin.title;
          var p = document.createElement('p');
          p.textContent = pin.text;
          pinNote.appendChild(strong);
          pinNote.appendChild(p);
        }
      });
    });
  }

  /* ── 7. Illuminated Plate Studio (Canvas Contrary Composer) ──── */
  function initPlateStudio() {
    var canvas = document.getElementById('bk-plate-canvas');
    var box = document.getElementById('bk-plate-canvas-box');
    if (!canvas || !box || !window.SimKit) return;

    var presetEl = document.getElementById('bk-studio-preset');
    var washEl = document.getElementById('bk-studio-wash');
    var titleEl = document.getElementById('bk-studio-title');
    var innEl = document.getElementById('bk-studio-inn');
    var expEl = document.getElementById('bk-studio-exp');
    var modeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-plate-mode]'));
    var mirrorBtn = document.getElementById('bk-studio-mirror');
    var dlBtn = document.getElementById('bk-studio-download');

    var presets = {
      phone: {
        title: 'The Little Screen',
        inn: 'Little glowing glass of blue,\nBringing friends across to you;\nWindow to a singing world,\nEvery wonder there unfurl’d.',
        exp: 'Who hath trapped thee in the palm,\nStealing silence, breaking calm?\nWatching every tap & sigh,\nCounting hours passing by.'
      },
      city: {
        title: 'The Streetlamp',
        inn: 'Golden lantern warm & bright,\nGuiding children through the night;\nStanding watch beside the door,\nLike a quiet star on shore.',
        exp: 'Buzzing tower, sodium glare,\nHides the constellations there;\nEvery shadow clipped & sold,\nEven darkness bought for gold.'
      },
      bell: {
        title: 'The School Bell',
        inn: 'Silver chime across the hall,\nCalling voices, great & small;\nOpen pages, rising cheer,\nFriends & stories waiting here.',
        exp: 'Iron clamor splits the day,\nChops the wandering mind away;\nRows of clocks that never bend,\nMeasuring where thoughts must end.'
      },
      river: {
        title: 'The River',
        inn: 'Rippling ribbon clear & free,\nSinging downward to the sea;\nSilver fish & willow shade,\nWhere the happy lambs have play’d.',
        exp: 'Charter’d banks in stone & rail,\nBarges bearing soot for sale;\nWhere the laughing waters ran,\nStands the mirror made by man.'
      }
    };

    var washes = {
      copyA: {
        name: 'Copy A · Cream & Sky',
        innBg: ['#f8f3e3', '#dbe9df'],
        expBg: ['#f4e6d8', '#ead0c4'],
        ink: '#2a2230',
        innAccent: '#2b6b4c',
        expAccent: '#8e2d25',
        gold: '#a66b1e',
        frame: '#6b4d32'
      },
      copyY: {
        name: 'Copy Y · Gold & Crimson',
        innBg: ['#f7ecd0', '#d8e3c5'],
        expBg: ['#f0d6be', '#d8a695'],
        ink: '#221719',
        innAccent: '#25523b',
        expAccent: '#8a1e18',
        gold: '#b87614',
        frame: '#4b2d73'
      },
      nocturne: {
        name: 'Nocturne · Indigo & Amber',
        innBg: ['#233246', '#182532'],
        expBg: ['#2e1920', '#1c1118'],
        ink: '#f6ebd5',
        innAccent: '#88d4ad',
        expAccent: '#ef927d',
        gold: '#e6b468',
        frame: '#e6b468'
      },
      sage: {
        name: 'Pastoral · Sage & Ochre',
        innBg: ['#edf4e4', '#d3e4c7'],
        expBg: ['#f3ead8', '#e2c9a6'],
        ink: '#26211c',
        innAccent: '#1f5a40',
        expAccent: '#7f3320',
        gold: '#9c6d1b',
        frame: '#3d4c3e'
      }
    };

    var state = {
      mode: 'pair', // 'inn' | 'exp' | 'pair'
      mirror: false,
      wash: 'copyA'
    };

    function drawVineBorder(ctx, x, y, w, h, color, accent, fiery) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.72;

      var sides = 10;
      for (var i = 0; i <= sides; i++) {
        var t = i / sides;
        var px = x + 12 + t * (w - 24);
        if (fiery) {
          // Flame / thorn flicks along top & bottom
          ctx.beginPath();
          ctx.moveTo(px - 6, y + 4);
          ctx.quadraticCurveTo(px, y - 9 - (i % 2) * 5, px + 6, y + 4);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(px - 5, y + h - 4);
          ctx.quadraticCurveTo(px, y + h + 8 + (i % 2) * 4, px + 5, y + h - 4);
          ctx.stroke();
        } else {
          // Botanical vine curls along top & bottom
          ctx.beginPath();
          ctx.ellipse(px, y + 5, 7, 3.2, (i % 2 ? 0.5 : -0.5), 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(px, y + h - 5, 7, 3.2, (i % 2 ? -0.5 : 0.5), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Corner tendrils / sparks
      [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0], c[1] + c[3] * 16);
        ctx.quadraticCurveTo(c[0] + c[2] * 14, c[1] + c[3] * 14, c[0] + c[2] * 16, c[1]);
        ctx.stroke();
      });

      // Bottom emblem (lamb/sun vs flame/anvil star)
      var cx = x + w / 2;
      var cy = y + h - 30;
      ctx.globalAlpha = 0.85;
      if (fiery) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 16);
        ctx.quadraticCurveTo(cx + 12, cy - 4, cx + 6, cy + 10);
        ctx.lineTo(cx, cy + 5);
        ctx.lineTo(cx - 6, cy + 10);
        ctx.quadraticCurveTo(cx - 12, cy - 4, cx, cy - 16);
        ctx.fill();
      } else {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 2);
        ctx.quadraticCurveTo(cx - 12, cy - 14, cx - 10, cy - 2);
        ctx.moveTo(cx + 22, cy - 2);
        ctx.quadraticCurveTo(cx + 12, cy - 14, cx + 10, cy - 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function wrapLines(ctx, text, maxWidth) {
      var raw = String(text || '').split('\n');
      var out = [];
      raw.forEach(function (line) {
        if (!line.trim()) { out.push(''); return; }
        var words = line.split(/\s+/);
        var cur = '';
        words.forEach(function (word) {
          var test = cur ? cur + ' ' + word : word;
          if (ctx.measureText(test).width > maxWidth && cur) {
            out.push(cur);
            cur = word;
          } else {
            cur = test;
          }
        });
        if (cur) out.push(cur);
      });
      return out.slice(0, 8);
    }

    function drawSinglePlate(ctx, x, y, w, h, opts) {
      var grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, opts.bg[0]);
      grad.addColorStop(1, opts.bg[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Subtle paper vignette
      var rad = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.1, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
      rad.addColorStop(0, 'rgba(255,255,255,0.08)');
      rad.addColorStop(1, 'rgba(30,18,12,0.14)');
      ctx.fillStyle = rad;
      ctx.fillRect(x, y, w, h);

      drawVineBorder(ctx, x + 16, y + 16, w - 32, h - 32, opts.gold, opts.accent, opts.fiery);

      // Top kicker
      ctx.save();
      ctx.fillStyle = opts.accent;
      ctx.font = '700 ' + Math.max(9, Math.round(w * 0.032)) + 'px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opts.kicker, x + w / 2, y + 46);

      // Title
      ctx.fillStyle = opts.ink;
      ctx.font = 'italic 700 ' + Math.max(15, Math.round(w * 0.068)) + 'px Georgia, serif';
      ctx.fillText(opts.title || 'Untitled Song', x + w / 2, y + 78);

      // Thin flourish rule
      ctx.strokeStyle = opts.gold;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.28, y + 92);
      ctx.lineTo(x + w * 0.72, y + 92);
      ctx.stroke();

      // Poem body
      var bodySize = Math.max(11, Math.round(w * 0.044));
      ctx.font = '400 ' + bodySize + 'px Georgia, serif';
      ctx.fillStyle = opts.ink;
      ctx.textAlign = 'center';
      var lines = wrapLines(ctx, opts.text, w - 72);
      var lineH = Math.round(bodySize * 1.62);
      var startY = y + 128 + Math.max(0, Math.round((h - 210 - lines.length * lineH) * 0.3));
      lines.forEach(function (line, i) {
        ctx.fillText(line, x + w / 2, startY + i * lineH);
      });
      ctx.restore();
    }

    var kit = null;

    function render(passedCtx, passedW, passedH) {
      var ctx = passedCtx || (kit && kit.ctx);
      var w = passedW || (kit && kit.width);
      var h = passedH || (kit && kit.height);
      if (!ctx || !w || !h) return;
      var pal = washes[state.wash] || washes.copyA;
      var title = (titleEl && titleEl.value.trim()) || 'Untitled Song';
      var innText = (innEl && innEl.value) || '';
      var expText = (expEl && expEl.value) || '';

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = pal.frame;
      ctx.fillRect(0, 0, w, h);

      if (state.mirror) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }

      if (state.mode === 'pair') {
        var gap = 10;
        var pw = (w - gap * 3) / 2;
        var ph = h - gap * 2;
        drawSinglePlate(ctx, gap, gap, pw, ph, {
          bg: pal.innBg,
          ink: pal.ink,
          accent: pal.innAccent,
          gold: pal.gold,
          fiery: false,
          kicker: 'SONGS OF INNOCENCE',
          title: title,
          text: innText
        });
        drawSinglePlate(ctx, gap * 2 + pw, gap, pw, ph, {
          bg: pal.expBg,
          ink: pal.ink,
          accent: pal.expAccent,
          gold: pal.gold,
          fiery: true,
          kicker: 'SONGS OF EXPERIENCE',
          title: title,
          text: expText
        });
      } else {
        var isExp = state.mode === 'exp';
        drawSinglePlate(ctx, 10, 10, w - 20, h - 20, {
          bg: isExp ? pal.expBg : pal.innBg,
          ink: pal.ink,
          accent: isExp ? pal.expAccent : pal.innAccent,
          gold: pal.gold,
          fiery: isExp,
          kicker: isExp ? 'SONGS OF EXPERIENCE · 1794' : 'SONGS OF INNOCENCE · 1789',
          title: title,
          text: isExp ? expText : innText
        });
      }

      ctx.restore();

      if (state.mirror) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 14, 24, 0.78)';
        ctx.fillRect(10, 10, 232, 26);
        ctx.fillStyle = '#f5d38c';
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.fillText('COPPERPLATE MIRROR VIEW (REVERSED)', 20, 27);
        ctx.restore();
      }
    }

    // Seed initial preset before first canvas resize render
    if (titleEl && !titleEl.value) titleEl.value = presets.phone.title;
    if (innEl && !innEl.value) innEl.value = presets.phone.inn;
    if (expEl && !expEl.value) expEl.value = presets.phone.exp;

    kit = window.SimKit.canvas2d(canvas, {
      box: box,
      height: 430,
      onResize: function (ctx, w, h) { render(ctx, w, h); }
    });

    if (presetEl) {
      presetEl.addEventListener('change', function () {
        var p = presets[presetEl.value];
        if (!p) return;
        if (titleEl) titleEl.value = p.title;
        if (innEl) innEl.value = p.inn;
        if (expEl) expEl.value = p.exp;
        render();
      });
    }
    if (washEl) {
      washEl.addEventListener('change', function () {
        state.wash = washEl.value;
        render();
      });
    }
    [titleEl, innEl, expEl].forEach(function (el) {
      if (el) el.addEventListener('input', function () { render(); });
    });
    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.dataset.plateMode;
        modeBtns.forEach(function (b) {
          var on = b === btn;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('solid', on);
        });
        render();
      });
    });
    if (mirrorBtn) {
      mirrorBtn.addEventListener('click', function () {
        state.mirror = !state.mirror;
        mirrorBtn.setAttribute('aria-pressed', state.mirror ? 'true' : 'false');
        mirrorBtn.classList.toggle('solid', state.mirror);
        render();
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        try {
          var url = canvas.toDataURL('image/png');
          var a = document.createElement('a');
          var slug = ((titleEl && titleEl.value) || 'blake-plate').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'blake-plate';
          a.download = slug + '-illuminated-plate.png';
          a.href = url;
          a.click();
        } catch (_) { /* ignore */ }
      });
    }

    render();
  }

  /* ── 8. Grade-Band Inquiry Track Tabs ────────────────────────── */
  function initTrackTabs() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('[data-track-filter]'));
    var tracks = Array.prototype.slice.call(document.querySelectorAll('[data-track-panel]'));
    if (!btns.length || !tracks.length) return;

    function apply(filter) {
      btns.forEach(function (b) {
        b.setAttribute('aria-selected', b.dataset.trackFilter === filter ? 'true' : 'false');
      });
      tracks.forEach(function (t) {
        t.hidden = filter !== 'all' && t.dataset.trackPanel !== filter;
      });
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () { apply(btn.dataset.trackFilter); });
    });
    apply('all');
  }

  /* ── 9. Upgraded Quizzes (with progress bar & feedback color) ── */
  function makeQuiz(o) {
    if (!o.line || !o.feedback || !o.score || !o.next) return;
    var idx = 0, correct = 0, answered = false, finished = false;
    var keys = Object.keys(o.buttons);

    function setButtons(disabled) {
      keys.forEach(function (k) { o.buttons[k].disabled = disabled; });
    }
    function progress() {
      o.score.textContent = 'Line ' + (idx + 1) + ' of ' + o.items.length + ' · Correct so far: ' + correct;
      if (o.meter) {
        var pct = finished ? 100 : Math.round(((idx + (answered ? 1 : 0)) / o.items.length) * 100);
        o.meter.style.width = pct + '%';
      }
    }
    function render() {
      answered = false;
      o.line.textContent = '“' + o.items[idx].text + '”';
      o.feedback.textContent = o.prompt;
      o.feedback.classList.remove('is-ok', 'is-no');
      o.next.hidden = true;
      setButtons(false);
      progress();
    }
    function answer(choice) {
      if (answered || finished) return;
      answered = true;
      var item = o.items[idx];
      var ok = choice === item.ans;
      if (ok) correct++;
      o.feedback.textContent = (ok ? 'Yes. ' : 'Not quite. ') + item.why;
      o.feedback.classList.remove('is-ok', 'is-no');
      o.feedback.classList.add(ok ? 'is-ok' : 'is-no');
      setButtons(true);
      progress();
      o.next.hidden = false;
      o.next.textContent = idx === o.items.length - 1 ? 'See results' : 'Next line';
      o.next.focus();
    }

    keys.forEach(function (k) {
      o.buttons[k].addEventListener('click', function () { answer(k); });
    });
    o.next.addEventListener('click', function () {
      if (finished) {
        finished = false; idx = 0; correct = 0;
        render();
        return;
      }
      if (idx === o.items.length - 1) {
        finished = true;
        o.line.textContent = 'You matched ' + correct + ' of ' + o.items.length + ' lines.';
        o.feedback.textContent = o.wrapUp;
        o.feedback.classList.remove('is-ok', 'is-no');
        o.next.textContent = 'Play again';
        progress();
        return;
      }
      idx++;
      render();
    });
    render();
  }

  function initQuizzes() {
    makeQuiz({
      line: document.getElementById('bk-quiz-line'),
      feedback: document.getElementById('bk-quiz-feedback'),
      score: document.getElementById('bk-quiz-score'),
      meter: document.getElementById('bk-quiz-meter'),
      next: document.getElementById('bk-quiz-next'),
      buttons: { inn: document.getElementById('bk-quiz-inn'), exp: document.getElementById('bk-quiz-exp') },
      prompt: 'Choose a book.',
      wrapUp: 'Now argue with the answer key: which line could belong to both books?',
      items: [
        { text: 'Little Lamb who made thee\nDost thou know who made thee', ans: 'inn', why: 'A gentle, sing-song question that is answered right away. This is the trusting voice of Innocence.' },
        { text: 'What the hammer? what the chain,\nIn what furnace was thy brain?', ans: 'exp', why: 'Piled-up questions and factory tools. The maker is frightening and no answer comes, which is a mark of Experience.' },
        { text: 'He is meek & he is mild,\nHe became a little child', ans: 'inn', why: 'Comfort, calm, and certainty. The world is safe because the creator is kind.' },
        { text: 'The mind-forg\'d manacles I hear', ans: 'exp', why: 'Here Blake sees invisible chains in ordinary people. Recognizing them takes experience.' },
        { text: 'Gave thee clothing of delight,\nSoftest clothing wooly bright', ans: 'inn', why: 'Soft sounds and sensory delight. The world is a gift.' },
        { text: 'Did he who made the Lamb make thee?', ans: 'exp', why: 'The tiger poem looks back at the Lamb and doubts the simple story. Asking this question is Experience.' }
      ]
    });

    makeQuiz({
      line: document.getElementById('bk-fq-line'),
      feedback: document.getElementById('bk-fq-feedback'),
      score: document.getElementById('bk-fq-score'),
      meter: document.getElementById('bk-fq-meter'),
      next: document.getElementById('bk-fq-next'),
      buttons: { honor: document.getElementById('bk-fq-a'), attack: document.getElementById('bk-fq-b') },
      prompt: 'Choose one.',
      wrapUp: 'Look back at the "attack" lines. Is Blake attacking faith itself, or the ways people and institutions use it? Find one line to support your answer.',
      items: [
        { text: 'Where Mercy, Love & Pity dwell,\nThere God is dwelling too.', ans: 'honor', why: 'From The Divine Image. God is found wherever people show mercy, in any nation or faith.' },
        { text: 'And Thou shalt not. writ over the door', ans: 'attack', why: 'From The Garden of Love. Blake attacks religion that teaches mainly by forbidding, locking up the place where children played.' },
        { text: 'Mutual Forgiveness of each Vice\nSuch are the Gates of Paradise', ans: 'honor', why: 'From the prologue to The Gates of Paradise (c. 1818). For Blake, forgiveness is the heart of the gospel.' },
        { text: 'And are gone to praise God & his Priest & King\nWho make up a heaven of our misery.', ans: 'attack', why: 'From The Chimney Sweeper (Experience). The target is church and crown working together to make suffering look holy.' },
        { text: 'I know of no other Christianity and of no other Gospel than the liberty both of body & mind to exercise the Divine Arts of Imagination', ans: 'honor', why: 'From Jerusalem (plate 77). Blake defines Christianity as freedom to create, an unusual but sincere definition.' },
        { text: 'Babes reducd to misery,\nFed with cold and usurous hand', ans: 'attack', why: 'From Holy Thursday (Experience). Blake attacks charity that is cold and calculating, and a rich country that allows hunger.' },
        { text: 'He becomes an infant small.\nHe becomes a man of woe\nHe doth feel the sorrow too.', ans: 'honor', why: 'From On Another\'s Sorrow (Innocence). God shares human suffering by becoming human, a central Christian belief Blake embraces.' },
        { text: 'As the catterpiller chooses the fairest leaves to lay her eggs on, so the priest lays his curse on the fairest joys.', ans: 'attack', why: 'One of the Proverbs of Hell in The Marriage of Heaven and Hell. Blake attacks priests who treat joy itself as sin. (His "Hell" is an ironic label for the energy that strict religion condemned.)' }
      ]
    });
  }

  initJumpNav();
  initPoemLenses();
  initTygerExplorer();
  initLondonLenses();
  initFaithPairs();
  initJobCompare();
  initPlateStudio();
  initTrackTabs();
  initQuizzes();
})();

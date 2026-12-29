/* Revelation lesson: act map, seven-church filter, seven beatitudes, hear/see cards,
   interactive sevens explorer, echo finder, reading lenses, text-or-interpretation practice,
   check quiz, and creative-letter tools. */
(function () {
  'use strict';
  var page = document.querySelector('.rv-page');
  if (!page) return;

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }
  function bibleLink(ref, label) {
    return el('a', {
      href: '../../bible.html#/go/' + encodeURIComponent(ref),
      'data-bible-ref': '',
      class: 'bq-ref'
    }, label || ref);
  }
  function shuffle(list, seed) {
    var a = list.slice(), s = seed || 7;
    for (var i = a.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      var j = Math.floor(s / 233280 * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* Act map: width by chapter count, highlight the act on screen. */
  var mapLinks = Array.prototype.slice.call(page.querySelectorAll('.rv-acts-map a'));
  mapLinks.forEach(function (a) { a.parentNode.style.setProperty('--span', a.getAttribute('data-span') || '2'); });
  if ('IntersectionObserver' in window && mapLinks.length) {
    var acts = mapLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        mapLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + e.target.id;
          a.classList.toggle('is-current', on);
          if (on) { a.classList.add('is-read'); a.setAttribute('aria-current', 'step'); }
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-33% 0px -62% 0px' });
    acts.forEach(function (act) { io.observe(act); });
  }

  /* Seven churches filter */
  var filterBtns = page.querySelectorAll('.rv-filter-btn');
  var letterCards = page.querySelectorAll('.rv-letter');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      letterCards.forEach(function (card) {
        card.hidden = mode !== 'all' && card.getAttribute('data-tone') !== mode;
      });
    });
  });

  /* Hear / see cards */
  page.querySelectorAll('.rv-flip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.setAttribute('aria-pressed', btn.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });

  /* Seven beatitudes checklist (Act IX) */
  var BEATITUDES = [
    ['Revelation 1:3', '“Blessed is the one who reads aloud the words of this prophecy, and blessed are those who hear, and who keep what is written in it.”'],
    ['Revelation 14:13', '“Blessed are the dead who die in the Lord from now on.”'],
    ['Revelation 16:15', '“Blessed is the one who stays awake, keeping his garments on.”'],
    ['Revelation 19:9', '“Blessed are those who are invited to the marriage supper of the Lamb.”'],
    ['Revelation 20:6', '“Blessed and holy is the one who shares in the first resurrection!”'],
    ['Revelation 22:7', '“Blessed is the one who keeps the words of the prophecy of this book.”'],
    ['Revelation 22:14', '“Blessed are those who wash their robes, so that they may have the right to the tree of life.”']
  ];
  var beatList = page.querySelector('[data-beat-list]');
  var beatCount = page.querySelector('[data-beat-count]');
  if (beatList) {
    var updateBeatCount = function () {
      var done = beatList.querySelectorAll('input:checked').length;
      if (beatCount) beatCount.textContent = done + ' of 7 checked';
    };
    BEATITUDES.forEach(function (item, idx) {
      var li = el('li', { class: 'rv-beat-item' });
      var cb = el('input', { type: 'checkbox', id: 'rv-beat-' + (idx + 1), 'aria-label': 'Mark ' + item[0] + ' read' });
      cb.addEventListener('change', function () {
        li.classList.toggle('is-checked', cb.checked);
        updateBeatCount();
      });
      var body = el('div');
      var refRow = el('strong');
      refRow.appendChild(bibleLink(item[0], item[0]));
      body.appendChild(refRow);
      body.appendChild(document.createTextNode(item[1]));
      li.appendChild(cb);
      li.appendChild(body);
      beatList.appendChild(li);
    });
    updateBeatCount();
  }

  /* Interactive Sevens Explorer + Sequence / Spiral switch */
  var SEVENS = {
    seals: {
      scope: 'Limit: ¼ of the earth',
      items: [
        { n: 1, title: 'White horse', ref: 'Revelation 6:1-2', text: 'A rider with a bow and crown goes out conquering—imperial expansion.', echo: 'Zechariah 6:1–8' },
        { n: 2, title: 'Red horse', ref: 'Revelation 6:3-4', text: 'Peace is taken from the earth; people slay one another with a great sword.', echo: 'Zechariah 6:2' },
        { n: 3, title: 'Black horse', ref: 'Revelation 6:5-6', text: 'A day’s wage buys one quart of wheat, while luxury oil and wine are untouched.', echo: 'Ezekiel 4:16' },
        { n: 4, title: 'Pale horse', ref: 'Revelation 6:7-8', text: 'Death and Hades follow, given power over a fourth of the earth.', echo: 'Ezekiel 14:21' },
        { n: 5, title: 'Souls under the altar', ref: 'Revelation 6:9-11', text: 'Martyrs cry, “How long, O Lord?” and receive white robes.', echo: 'Psalm 13; 79' },
        { n: 6, title: 'Cosmic shaking', ref: 'Revelation 6:12-17', text: 'Earthquake, sun black as sackcloth, sky rolled up like a scroll: “Who can stand?”', echo: 'Isaiah 34:4; Hosea 10:8' },
        { n: 7, title: 'Silence in heaven', ref: 'Revelation 8:1-5', text: 'Half an hour of silence; saints’ prayers rise with incense before fire strikes the earth.', echo: 'Habakkuk 2:20' }
      ]
    },
    trumpets: {
      scope: 'Limit: ⅓ of the earth',
      items: [
        { n: 1, title: 'Hail, fire and blood', ref: 'Revelation 8:7', text: 'A third of the earth and a third of the trees are burned up, along with all the green grass.', echo: 'Exodus 9:23–25' },
        { n: 2, title: 'Burning mountain', ref: 'Revelation 8:8-9', text: 'A great mountain plunges into the sea; a third becomes blood.', echo: 'Exodus 7:20–21' },
        { n: 3, title: 'Star called Wormwood', ref: 'Revelation 8:10-11', text: 'A third of the rivers and springs turn bitter.', echo: 'Jeremiah 9:15' },
        { n: 4, title: 'Heavens darkened', ref: 'Revelation 8:12', text: 'A third of the sun, moon and stars are struck and lose their light.', echo: 'Exodus 10:21–23' },
        { n: 5, title: 'Locusts from the abyss', ref: 'Revelation 9:1-12', text: 'Armoured locusts led by Abaddon / Apollyon (“Destroyer”).', echo: 'Exodus 10; Joel 1–2' },
        { n: 6, title: 'Army from the Euphrates', ref: 'Revelation 9:13-21', text: 'A third of humanity falls, yet survivors “did not repent.”', echo: 'Exodus 7–11' },
        { n: 7, title: 'The kingdom proclaimed', ref: 'Revelation 11:15-19', text: '“The kingdom of the world has become the kingdom of our Lord,” followed by thunder and great hail.', echo: 'Psalm 2; Daniel 7:14' }
      ]
    },
    bowls: {
      scope: 'Reach: total (no partial fraction)',
      items: [
        { n: 1, title: 'Painful sores', ref: 'Revelation 16:2', text: 'Sores strike those who bear the mark of the beast and worship its image.', echo: 'Exodus 9:8–11' },
        { n: 2, title: 'Sea of blood', ref: 'Revelation 16:3', text: 'The entire sea becomes like the blood of a corpse; every living thing in it dies.', echo: 'Exodus 7:20–21' },
        { n: 3, title: 'Rivers of blood', ref: 'Revelation 16:4-7', text: 'The angel of the waters calls the judgment just: “You have given them blood to drink.” The altar agrees.', echo: 'Exodus 7:19' },
        { n: 4, title: 'Scorching sun', ref: 'Revelation 16:8-9', text: 'People are burned by fierce heat and curse God rather than repenting.', echo: 'Isaiah 24:6' },
        { n: 5, title: 'Darkness on the throne', ref: 'Revelation 16:10-11', text: 'The beast’s own kingdom is plunged into darkness and anguish.', echo: 'Exodus 10:21–23' },
        { n: 6, title: 'Euphrates dried up', ref: 'Revelation 16:12-16', text: 'Kings gather at Armageddon (Har-Megiddo), interrupted by “I am coming like a thief.”', echo: 'Judges 5:19; Isaiah 11:15' },
        { n: 7, title: '“It is done!”', ref: 'Revelation 16:17-21', text: 'The greatest earthquake in history, Babylon split, and hundred-pound hailstones.', echo: 'Ezekiel 38:22' }
      ]
    }
  };
  var structure = page.querySelector('.rv-structure');
  var sevenDetail = page.querySelector('[data-seven-detail]');
  var switchBtns = page.querySelectorAll('.rv-switch-btn');
  function setMode(mode) {
    switchBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode)); });
    page.querySelectorAll('.rv-switch-panel').forEach(function (p) { p.hidden = p.getAttribute('data-mode') !== mode; });
    if (structure) structure.setAttribute('data-mode', mode);
  }
  switchBtns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
  if (switchBtns.length) setMode('sequence');

  if (structure && sevenDetail) {
    var svgNS = 'http://www.w3.org/2000/svg';
    var interactiveNodes = Array.prototype.slice.call(structure.querySelectorAll('circle[data-series]'));
    // On narrow screens the circles shrink to about 10px, so these buttons take over.
    var sevenPick = el('div', { class: 'rv-seven-pick' });
    Object.keys(SEVENS).forEach(function (series) {
      var name = series.charAt(0).toUpperCase() + series.slice(1);
      var row = el('div', { class: 'rv-seven-row', role: 'group', 'aria-label': name });
      row.appendChild(el('span', { 'aria-hidden': 'true' }, name));
      SEVENS[series].items.forEach(function (item) {
        var b = el('button', {
          type: 'button', 'data-pick': series + item.n, 'aria-pressed': 'false',
          'aria-label': name.slice(0, -1) + ' ' + item.n + ': ' + item.title
        }, String(item.n));
        b.addEventListener('click', function () { showSeven(series, item.n); });
        row.appendChild(b);
      });
      sevenPick.appendChild(row);
    });
    sevenDetail.parentNode.insertBefore(sevenPick, sevenDetail);
    function showSeven(series, n) {
      var data = SEVENS[series];
      if (!data) return;
      var item = data.items[n - 1];
      if (!item) return;
      interactiveNodes.forEach(function (c) {
        var on = c.getAttribute('data-series') === series && Number(c.getAttribute('data-n')) === n;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      sevenPick.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === series + n));
      });
      structure.querySelectorAll('.rv-sv-dot-n').forEach(function (t) {
        t.classList.toggle('is-active', t.getAttribute('data-series') === series && Number(t.getAttribute('data-n')) === n);
      });
      var label = series.charAt(0).toUpperCase() + series.slice(1, -1) + ' ' + item.n + ' · ' + item.title;
      sevenDetail.textContent = '';
      sevenDetail.appendChild(el('h4', null, label));
      sevenDetail.appendChild(el('p', null, item.text));
      var meta = el('p', { class: 'rv-seven-meta' });
      meta.appendChild(bibleLink(item.ref, item.ref.replace('-', '–')));
      meta.appendChild(document.createTextNode(' · ' + data.scope + ' · Echo: ' + item.echo));
      sevenDetail.appendChild(meta);
    }
    interactiveNodes.forEach(function (c) {
      var series = c.getAttribute('data-series');
      var n = Number(c.getAttribute('data-n'));
      var item = SEVENS[series] && SEVENS[series].items[n - 1];
      c.setAttribute('tabindex', '0');
      c.setAttribute('role', 'button');
      c.setAttribute('aria-label', series.slice(0, -1) + ' ' + n + ': ' + (item ? item.title : ''));
      if (n <= 6) {
        var t = document.createElementNS(svgNS, 'text');
        t.setAttribute('x', c.getAttribute('cx'));
        t.setAttribute('y', String(Number(c.getAttribute('cy')) + 4.5));
        t.setAttribute('text-anchor', 'middle');
        t.setAttribute('class', 'rv-sv-dot-n');
        t.setAttribute('data-series', series);
        t.setAttribute('data-n', String(n));
        t.setAttribute('data-contrast-guard-skip', '');
        t.textContent = String(n);
        c.parentNode.appendChild(t);
      }
      c.addEventListener('click', function () { showSeven(series, n); });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showSeven(series, n); }
      });
    });
    showSeven('seals', 1);
    // Only one set of controls is in the keyboard and screen-reader order at a time.
    var narrow = window.matchMedia('(max-width:860px)');
    var syncControls = function () {
      interactiveNodes.forEach(function (c) {
        c.setAttribute('tabindex', narrow.matches ? '-1' : '0');
        if (narrow.matches) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
      });
    };
    narrow.addEventListener('change', syncControls);
    syncControls();
  }

  /* Echo finder */
  var ECHOES = [
    { image: 'Seven lampstands', rev: 'Revelation 1:12, 20; 11:4', revLink: 'Revelation 1:12-20', answer: 'Zechariah 4', otLink: 'Zechariah 4:1-6', options: ['Zechariah 4', 'Genesis 15', 'Psalm 23'],
      source: '“I see, and behold, a lampstand all of gold… And there are two olive trees by it” (Zechariah 4:2–3).',
      why: 'Zechariah’s lampstand and olive trees stand for God’s Spirit at work through his people (“not by might, nor by power, but by my Spirit”, 4:6). Revelation makes the churches and the two witnesses lampstands: small, but burning with the Spirit.' },
    { image: 'Four living creatures', rev: 'Revelation 4:6–8', revLink: 'Revelation 4:6-8', answer: 'Ezekiel 1 and Isaiah 6', otLink: 'Ezekiel 1:4-14', options: ['Ezekiel 1 and Isaiah 6', 'Daniel 2', 'Jonah 1'],
      source: '“Each had four faces… the face of a human being… a lion… an ox… an eagle” (Ezekiel 1:10). “Each had six wings… And one called to another: Holy, holy, holy” (Isaiah 6:2–3).',
      why: 'John merges the two greatest throne visions of the prophets. The creatures stand for all living creation, worshipping without end.' },
    { image: 'A beast from the sea', rev: 'Revelation 13:1–2', revLink: 'Revelation 13:1-2', answer: 'Daniel 7', otLink: 'Daniel 7:1-8', options: ['Daniel 7', 'Job 41 only', 'Genesis 1'],
      source: '“Four great beasts came up out of the sea… like a lion… like a bear… like a leopard… and it had ten horns” (Daniel 7:3–7).',
      why: 'Daniel saw four empires as four beasts. Revelation’s beast combines all of them: Rome as the sum of every empire that made itself a god.' },
    { image: 'Eating the scroll', rev: 'Revelation 10:9–10', revLink: 'Revelation 10:9-10', answer: 'Ezekiel 3', otLink: 'Ezekiel 3:1-3', options: ['Ezekiel 3', 'Exodus 16', 'Proverbs 9'],
      source: '“Son of man, eat this scroll, and go, speak to the house of Israel.” … “It was in my mouth as sweet as honey” (Ezekiel 3:1–3).',
      why: 'Like Ezekiel, John is being commissioned as a prophet. The word is sweet to receive and bitter to deliver.' },
    { image: 'Hail, blood, darkness, locusts', rev: 'Revelation 8–9; 16', revLink: 'Revelation 8:7-12', answer: 'Exodus 7–10', otLink: 'Exodus 7:14-24', options: ['Exodus 7–10', 'Joshua 6', '1 Samuel 5'],
      source: 'The plagues on Egypt: water to blood, frogs, boils, hail and fire, locusts, darkness (Exodus 7–10).',
      why: 'Revelation retells the church’s story as a new Exodus: an empire judged, a people freed, a song sung beside the sea (15:3).' },
    { image: 'Babylon thrown down', rev: 'Revelation 18:21', revLink: 'Revelation 18:21', answer: 'Jeremiah 51', otLink: 'Jeremiah 51:60-64', options: ['Jeremiah 51', 'Genesis 11 only', 'Nahum 1'],
      source: '“Bind a stone to it and cast it into the midst of the Euphrates, and say, ‘Thus shall Babylon sink, to rise no more’” (Jeremiah 51:63–64).',
      why: 'Jeremiah’s oracle against the empire that destroyed Jerusalem becomes the template for Rome’s fall, and for every empire that rules by violence and luxury.' },
    { image: 'A river and healing leaves', rev: 'Revelation 22:1–2', revLink: 'Revelation 22:1-2', answer: 'Ezekiel 47', otLink: 'Ezekiel 47:1-12', options: ['Ezekiel 47', 'Psalm 137', 'Amos 5'],
      source: '“Water was issuing from below the threshold of the temple… on both banks… all kinds of trees… their leaves for healing” (Ezekiel 47:1, 12).',
      why: 'Ezekiel saw a river flowing from a rebuilt temple. In Revelation it flows from the throne of God and the Lamb, and its leaves heal not Israel only but “the nations”.' },
    { image: 'The tree of life', rev: 'Revelation 2:7; 22:2, 14', revLink: 'Revelation 22:1-5', answer: 'Genesis 2–3', otLink: 'Genesis 2:8-9', options: ['Genesis 2–3', 'Judges 9', 'Matthew 13'],
      source: '“The tree of life in the midst of the garden” (Genesis 2:9); “he placed the cherubim… to guard the way to the tree of life” (3:24).',
      why: 'The way that was barred at the beginning of the Bible stands open at the end.' }
  ];
  var pick = page.querySelector('.rv-echo-pick');
  var stage = page.querySelector('.rv-echo-stage');
  var scoreEl = page.querySelector('.rv-echo-score');
  var solved = {};
  var echoIdx = 0;
  function updateScore() {
    var n = Object.keys(solved).length;
    scoreEl.textContent = n + ' of ' + ECHOES.length + ' echoes traced' + (n === ECHOES.length ? '. You heard every melody!' : '');
  }
  function showEcho(i) {
    echoIdx = i;
    var item = ECHOES[i];
    pick.querySelectorAll('button').forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
    stage.textContent = '';
    stage.appendChild(el('p', { class: 'rv-kind' }, item.rev));
    stage.appendChild(el('h3', null, item.image));
    stage.appendChild(el('p', null, 'Where did John’s first hearers meet this image before?'));
    var opts = el('div', { class: 'rv-echo-options' });
    shuffle(item.options, i + 3).forEach(function (opt) {
      var b = el('button', { type: 'button' }, opt);
      b.addEventListener('click', function () {
        if (opt === item.answer) {
          b.classList.add('is-right');
          opts.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          var r = el('div', { class: 'rv-echo-reveal' });
          r.appendChild(el('blockquote', null, item.source));
          r.appendChild(el('p', null, item.why));
          var refs = el('div', { class: 'rv-echo-refs' });
          refs.appendChild(bibleLink(item.revLink, 'Read ' + item.revLink.replace('-', '–') + ' →'));
          refs.appendChild(bibleLink(item.otLink, 'Compare ' + item.otLink.replace('-', '–') + ' →'));
          r.appendChild(refs);
          stage.appendChild(r);
          solved[i] = true;
          pick.children[i].classList.add('is-solved');
          updateScore();
          var nextBtn = el('button', { type: 'button', class: 'rv-echo-next' }, i < ECHOES.length - 1 ? 'Next echo →' : 'Back to echo 1 →');
          nextBtn.addEventListener('click', function () { showEcho((i + 1) % ECHOES.length); });
          var nav = el('div', { class: 'rv-echo-nav' });
          nav.appendChild(nextBtn);
          stage.appendChild(nav);
        } else {
          b.classList.add('is-wrong'); b.disabled = true;
        }
      });
      opts.appendChild(b);
    });
    stage.appendChild(opts);
  }
  if (pick && stage) {
    ECHOES.forEach(function (item, i) {
      var b = el('button', { type: 'button', 'aria-pressed': 'false' }, item.image);
      b.addEventListener('click', function () { showEcho(i); });
      pick.appendChild(b);
    });
    showEcho(0);
    updateScore();
  }

  /* Reading lenses (tabs) */
  var tabs = Array.prototype.slice.call(page.querySelectorAll('.rv-lenses [role=tab]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Home') selectTab(tabs[0], true);
      else if (e.key === 'End') selectTab(tabs[tabs.length - 1], true);
      else if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* Text or interpretation? (with score + reset) */
  var SORT = [
    ['John was on Patmos “on account of the word of God and the testimony of Jesus.”', 'text', 'Revelation 1:9 says this directly.'],
    ['The number 666 refers to Nero.', 'interp', 'A strong and widely held proposal, but the text does not name anyone.'],
    ['The seven heads of the beast are seven hills.', 'text', 'The angel says so in 17:9.'],
    ['The thousand years is the present age of the church.', 'interp', 'This is the amillennial reading (Augustine). Others read it differently.'],
    ['Laodicea’s lukewarm water supply lies behind 3:15–16.', 'interp', 'A well-supported historical suggestion; the letter itself does not mention the aqueduct.'],
    ['The seven lampstands are the seven churches.', 'text', 'Revelation 1:20 explains the image.'],
    ['Each series of seven retells the same period of history.', 'interp', 'The recapitulation reading, argued from clues like the repeated storm at the end of each series.'],
    ['In the new Jerusalem, John saw no temple.', 'text', 'Revelation 21:22.']
  ];
  var sortList = page.querySelector('.rv-sort-list');
  var sortScore = page.querySelector('.rv-sort-score');
  var sortReset = page.querySelector('[data-sort-reset]');
  var sortState = {};
  function renderSort() {
    if (!sortList) return;
    sortList.textContent = '';
    sortState = {};
    if (sortScore) sortScore.textContent = '0 of ' + SORT.length + ' sorted';
    SORT.forEach(function (row, idx) {
      var li = el('li'); li.appendChild(el('span', null, row[0]));
      var btns = el('span', { class: 'rv-sort-btns', role: 'group', 'aria-label': 'Classify this statement' });
      var why = el('span', { class: 'rv-sort-why', 'aria-live': 'polite' });
      [['text', 'What the text says'], ['interp', 'An interpretation']].forEach(function (c) {
        var b = el('button', { type: 'button', 'aria-pressed': 'false' }, c[1]);
        b.addEventListener('click', function () {
          btns.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.classList.remove('is-right', 'is-wrong'); });
          b.setAttribute('aria-pressed', 'true');
          var ok = c[0] === row[1];
          b.classList.add(ok ? 'is-right' : 'is-wrong');
          why.textContent = (ok ? 'Yes. ' : 'Look again. ') + row[2];
          sortState[idx] = ok;
          var done = Object.keys(sortState).length;
          var right = Object.keys(sortState).filter(function (k) { return sortState[k]; }).length;
          if (sortScore) {
            sortScore.textContent = done + ' of ' + SORT.length + ' sorted · ' + right + ' matching' +
              (done === SORT.length ? ' — knowing the difference keeps discussions honest and curious.' : '');
          }
        });
        btns.appendChild(b);
      });
      li.appendChild(btns); li.appendChild(why); sortList.appendChild(li);
    });
  }
  if (sortList) renderSort();
  if (sortReset) sortReset.addEventListener('click', renderSort);

  /* Check quiz (8 questions, verse links, retry) */
  var QUIZ = [
    ['Who were Revelation’s first readers?', ['Seven churches in the Roman province of Asia', 'Christians living two thousand years later', 'The Roman emperor’s court'], 0,
      'The book is addressed “to the seven churches that are in Asia” (1:4). Whatever else it means, it first meant something to them.', 'Revelation 1:4'],
    ['How do Genesis 1–3 and Revelation 21–22 bookend the Bible?', ['Revelation erases human history and starts over as a quiet forest', 'What was lost in Eden returns healed and enlarged as a garden-city', 'They have no shared images'], 1,
      'The tree of life, the river, no curse, and God dwelling with people all return—and the nations bring their glory into the city.', 'Revelation 22:1-5'],
    ['Which two churches in Revelation 2–3 receive no rebuke?', ['Ephesus and Sardis', 'Smyrna and Philadelphia', 'Laodicea and Pergamum'], 1,
      'Smyrna was poor and slandered, yet Jesus calls it rich (2:9). Philadelphia had little strength, yet kept his word (3:8).', 'Revelation 2:8-11'],
    ['John hears “the Lion of the tribe of Judah has conquered” and turns to see…', ['A lion with seven heads', 'A Lamb standing, as though it had been slain', 'An army on white horses'], 1,
      'Revelation 5:5–6 is the hinge of the book: Christ conquers by self-giving death, not by force.', 'Revelation 5:5-6'],
    ['Why do the trumpet and bowl judgments resemble hail, blood, darkness and locusts?', ['They predict modern weapons', 'They replay the plagues of the Exodus', 'They are random disasters'], 1,
      'Revelation frames the church’s story as a new Exodus from a new Pharaoh, Rome.', 'Revelation 15:3'],
    ['What finally leads people to “give glory to the God of heaven” in chapter 11?', ['The sixth trumpet’s army', 'The faithful witness, death and rising of the two witnesses', 'A great hailstorm'], 1,
      'After the plagues, “they did not repent” (9:20). After the witnesses, the survivors give God glory (11:13).', 'Revelation 11:11-13'],
    ['What is missing from the New Jerusalem?', ['A river', 'A temple building', 'Gates'], 1,
      '“I saw no temple in the city, for its temple is the Lord God the Almighty and the Lamb” (21:22). The whole city is God’s dwelling.', 'Revelation 21:22'],
    ['Which is the most careful way to read the number 666?', ['Match it to a current headline', 'Ignore it', 'Use the book’s own clues and history, and label any identification as an interpretation'], 2,
      'John invites calculation (13:18). Nero Caesar is a strong proposal, but it remains an argued reading, not the text itself.', 'Revelation 13:18']
  ];
  var quiz = page.querySelector('.rv-quiz');
  function renderQuiz() {
    if (!quiz) return;
    quiz.textContent = '';
    var answered = 0, right = 0;
    var bar = el('div', { class: 'rv-quiz-bar' });
    var score = el('p', { class: 'rv-quiz-score' }, '0 of ' + QUIZ.length + ' answered');
    var retry = el('button', { type: 'button', class: 'rv-mini-btn' }, 'Try again');
    retry.addEventListener('click', renderQuiz);
    bar.appendChild(score); bar.appendChild(retry);
    QUIZ.forEach(function (q, qi) {
      var box = el('div', { class: 'rv-q' });
      box.appendChild(el('h3', null, (qi + 1) + '. ' + q[0]));
      var opts = el('div', { class: 'rv-q-opts' });
      var why = el('p', { class: 'rv-q-why', hidden: '' });
      q[1].forEach(function (text, oi) {
        var b = el('button', { type: 'button' }, text);
        b.addEventListener('click', function () {
          opts.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          b.classList.add(oi === q[2] ? 'is-right' : 'is-wrong');
          if (oi !== q[2]) opts.children[q[2]].classList.add('is-right');
          why.textContent = (oi === q[2] ? 'Correct. ' : 'Not quite. ') + q[3] + ' ';
          if (q[4]) why.appendChild(bibleLink(q[4], 'Read ' + q[4].replace('-', '–') + ' →'));
          why.hidden = false;
          answered++; if (oi === q[2]) right++;
          score.textContent = answered === QUIZ.length
            ? 'You answered ' + right + ' of ' + QUIZ.length + ' correctly.'
            : answered + ' of ' + QUIZ.length + ' answered · ' + right + ' right';
        });
        opts.appendChild(b);
      });
      box.appendChild(opts); box.appendChild(why); quiz.appendChild(box);
    });
    quiz.appendChild(bar);
  }
  renderQuiz();

  /* Creative letter word count + copy button */
  // The answer boxes have no id or name on purpose: saved answers are matched by position,
  // and adding one would strand what students already saved.
  var letterBox = page.querySelector('[data-letter-draft]');
  var wordCount = page.querySelector('[data-word-count]');
  var copyBtn = page.querySelector('[data-copy-letter]');
  var copyStatus = page.querySelector('.rv-copy-status');
  function updateWords() {
    if (!letterBox || !wordCount) return;
    var text = letterBox.value.trim();
    var count = text ? text.split(/\s+/).length : 0;
    wordCount.textContent = count + (count === 1 ? ' word' : ' words');
  }
  if (letterBox) {
    letterBox.addEventListener('input', updateWords);
    updateWords();
  }
  if (copyBtn && letterBox) {
    copyBtn.addEventListener('click', function () {
      var text = letterBox.value;
      if (!text.trim()) {
        if (copyStatus) copyStatus.textContent = 'Write a draft first to copy it.';
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (copyStatus) copyStatus.textContent = 'Copied to clipboard!';
        }).catch(function () {
          if (copyStatus) copyStatus.textContent = 'Select the text and press Ctrl/Cmd+C.';
        });
      } else {
        letterBox.select();
        if (copyStatus) copyStatus.textContent = 'Selected—press Ctrl/Cmd+C to copy.';
      }
    });
  }
})();

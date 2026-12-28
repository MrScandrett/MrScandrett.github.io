/* Library storefront: the default Browse view of library.html.
 *
 * Big covers on genre shelves, a "See all" grid per genre and a book sheet, in the
 * spirit of a phone book store. It owns no book data: every title is read from the
 * catalogue markup already on the page (#section-classics and #section-nasa .book),
 * so adding a book there adds it here. Reading still goes through the page's own
 * reading-check / reader flow: the sheet's Read button clicks the book's original
 * link, and Want to Read / Like click the buttons reading-shelves.mjs puts on it.
 *
 * The one row that isn't from the catalogue is "Your Uploaded Books": files opened in the
 * reader (reader-files.mjs), at every grade setting. Its cards link straight to the reader.
 *
 * Project recipes and tool manuals keep their own rooms (opened from "More in the
 * library"); body.lib-store-legacy shows the old catalogue while one is open. */
(function () {
  'use strict';

  var root = document.getElementById('libStore');
  if (!root) return;

  /* Genre per title. Keys are the start of the normalised title; first match wins.
     A title nobody listed falls back by collection (NASA → Space) or into Classics. */
  var GENRES = [
    { id: 'popular', name: 'Popular Classics', blurb: 'The ones everybody starts with.', pick: [
      'treasure island', 'alice s adventures', 'the time machine', 'frankenstein', 'the adventures of sherlock',
      'the wonderful wizard of oz', 'twenty thousand leagues', 'anne of green gables', 'the call of the wild',
      'pride and prejudice', 'the war of the worlds', 'a christmas carol', 'dracula', 'the secret garden'] },
    { id: 'scifi', name: 'Science Fiction', blurb: 'Time machines, robots, rockets and other worlds.', match: [
      'the time machine', 'a connecticut yankee', 'looking backward', 'when the sleeper', 'journey to the center',
      'from the earth to the moon', 'twenty thousand leagues', 'the war of the worlds', 'the lost world',
      'the first men in the moon', 'a voyage to arcturus', 'r u r', 'the eternal moment', 'the food of the gods',
      'herland', 'the fun they had', 'the feeling of power', 'the egg', 'erewhon', 'tom swift'] },
    { id: 'adventure', name: 'Adventure', blurb: 'Shipwrecks, treasure maps and journeys around the world.', match: [
      'the mysterious island', 'the swiss family', 'robinson crusoe', 'treasure island', 'the call of the wild',
      'around the world', 'kidnapped', 'gulliver', 'the odyssey', 'the wonderful adventures of nils'] },
    { id: 'mystery', name: 'Mystery & Suspense', blurb: 'Detectives, monsters and things that go bump.', match: [
      'the adventures of sherlock', 'the hound of the', 'dracula', 'frankenstein', 'the strange case', 'the invisible man'] },
    { id: 'fantasy', name: 'Fantasy & Wonder', blurb: 'Rabbit holes, talking animals and emerald cities.', match: [
      'alice s adventures', 'through the looking', 'the wonderful wizard', 'the wind in the willows', 'a tangled tale',
      'the adventures of pinocchio', 'tolstoi for the young'] },
    { id: 'readaloud', name: 'Read-Aloud & Picture Books', blurb: 'Short, warm and made for sharing.', match: [
      'the velveteen', 'aesop', 'the tale of peter', 'a child s garden', 'fables for children', 'sing song', 'a book of nonsense'] },
    { id: 'family', name: 'Family & Growing Up', blurb: 'Friends, families and finding your place.', match: [
      'heidi', 'the secret garden', 'black beauty', 'little women', 'a christmas carol', 'the railway children', 'anne of green'] },
    { id: 'literature', name: 'Literary Classics', blurb: 'The great novels, from Austen to Tolstoy and Sōseki.', match: [
      'pride and prejudice', 'great expectations', 'the pickwick', 'our mutual friend', 'the red and the black', 'war and peace',
      'master and man', 'what men live by', 'short fiction the death', 'botchan', 'kusamakura', 'kokoro'] },
    { id: 'stage', name: 'Plays & Poetry', blurb: 'Shakespeare on stage and poems to read out loud.', match: [
      'a midsummer', 'twelfth night', 'much ado', 'the tempest', 'henry v', 'julius caesar', 'romeo and juliet', 'hamlet',
      'macbeth', 'the importance of being', 'songs of innocence', 'the complete poems'] },
    { id: 'science', name: 'Science & Nature', blurb: 'Candles, beetles, light and the origin of species.', match: [
      'among the pond', 'the burgess', 'the fairy land of science', 'the story book of science', 'the chemical history',
      'the story of electricity', 'relativity', 'treatise on light', 'opticks', 'the voyage of the beagle', 'on the origin',
      'walden', 'the mountains of california', 'the land of little rain', 'fabre', 'micrographia', 'the sidereal',
      'experiments and observations'] },
    { id: 'space', name: 'Space & the Universe', blurb: 'Black holes, Saturn and strange new worlds, from NASA and beyond.', match: [
      'the story of the solar system', 'the story of the heavens', 'black holes', 'earth at night', 'earth as art',
      'the saturn system', 'our amazing solar', 'strange new worlds', 'the lives of stars', 'dark universe'] },
    { id: 'lives', name: 'Biography & Memoir', blurb: 'Real lives, in their own words.', match: [
      'the autobiography of', 'pierre curie', 'microbe hunters', 'narrative of the life', 'the story of my life',
      'up from slavery', 'american indian stories', 'wonderful adventures of mrs'] },
    { id: 'math', name: 'Math, Logic & Puzzles', blurb: 'Brain-teasers, Euclid and calculus made easy.', match: [
      'flatland', 'the first six books', 'amusements in mathematics', 'calculus made easy', 'the canterbury puzzles',
      'the game of logic', 'symbolic logic'] },
    { id: 'making', name: 'Art, Music & Making', blurb: 'Draw, build, listen and make things.', match: [
      'the boy mechanic', 'electricity for boys', 'the elements of drawing', 'concerning the spiritual', 'how to listen',
      'the book of tea', 'aesthetical essays'] },
    { id: 'ideas', name: 'Big Ideas', blurb: 'How we think, learn, trade and live together.', match: [
      'the souls of black folk', 'how we think', 'the wealth of nations', 'novum organum', 'the foundations of science',
      'nicomachean'] },
    { id: 'faith', name: 'Faith & Philosophy', blurb: 'Scripture and the thinkers who wrestled with it.', match: [
      'the holy bible', 'the confessions', 'against celsus', 'summa theologica', 'selections from the writings',
      'where the conflict'] },
    { id: 'activity', name: 'Activity & Coloring Books', blurb: 'Puzzles, mazes and coloring pages from NASA.', match: [
      'webb telescope', 'space place', 'power up', 'hubble activity', 'exoplanet travel', 'nasa coloring'] },
    { id: 'classics', name: 'More Classics', blurb: 'Everything else on the shelves.', match: [] }
  ];
  var MAX_ROW = 14;

  function norm(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function starts(title, keys) { return keys.some(function (k) { return title.indexOf(k) === 0; }); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ── Read the catalogue ── */
  var books = Array.from(document.querySelectorAll('#section-classics .book, #section-nasa .book')).map(function (node, i) {
    var q = function (sel) { var n = node.querySelector(sel); return n ? n.textContent.trim() : ''; };
    var link = node.querySelector('.book-popup-cta[href]');
    var tag = q('.book-popup-tag');
    var m = tag.match(/Grades?\s+(K|\d+)(?:\s*[–-]\s*(K|\d+))?/i);
    var grade = m ? 'Grades ' + m[1].toUpperCase() + (m[2] ? '–' + m[2].toUpperCase() : '') : /all grades/i.test(tag) ? 'All ages' : '';
    var nasa = !!node.closest('#section-nasa');
    var title = q('.book-popup-title') || q('.book-spine-label');
    var kicker = tag.split('·').map(function (t) { return t.trim(); }).filter(function (t) { return t && !/^\W*grades?\b/i.test(t) && !/^all grades/i.test(t); })[0] || '';
    return {
      i: i, node: node, link: link, href: link ? link.getAttribute('href') : '',
      lesson: node.querySelector('.book-popup-lesson'),
      title: title, key: norm(title),
      author: q('.book-popup-author').split('—')[0].trim(),
      desc: q('.book-popup-desc'),
      kicker: kicker.replace(/^[^\w(]+/, ''),
      grade: nasa ? 'NASA' : grade,
      color: ((node.getAttribute('style') || '').match(/--sc:\s*([^;]+)/) || [0, '#3b4a5a'])[1].trim(),
      nasa: nasa
    };
  }).filter(function (b) { return b.title; });

  var shelves = GENRES.map(function (g) { return { g: g, items: [] }; });
  var byId = {};
  shelves.forEach(function (s) { byId[s.g.id] = s; });
  books.forEach(function (b) {
    var home = GENRES.filter(function (g) { return g.match && starts(b.key, g.match); })[0];
    if (!home) home = b.nasa ? byId.space.g : byId.classics.g;
    byId[home.id].items.push(b);
  });
  byId.popular.items = byId.popular.g.pick.map(function (k) {
    return books.filter(function (b) { return b.key.indexOf(k) === 0; })[0];
  }).filter(Boolean);
  shelves = shelves.filter(function (s) { return s.items.length; });

  /* ── Covers ── */
  var covers = {};
  function coverFor(b, size) {
    var c = el('span', 'ls-cover ls-cover--' + size);
    c.style.setProperty('--ls-c', b.color);
    var type = el('span', 'ls-cover-type');
    type.append(el('span', 'ls-cover-kicker', b.kicker), el('span', 'ls-cover-title' + (b.title.length > 36 ? ' is-long' : ''), b.title), el('span', 'ls-cover-author', b.author));
    c.append(type);
    var info = covers[b.href];
    if (info) {
      var img = new Image();
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.width = info.width; img.height = info.height;
      img.addEventListener('load', function () { c.classList.add('has-art'); });
      img.addEventListener('error', function () { img.remove(); });
      img.src = info.src;
      c.append(img);
    }
    var p = progress(b);
    if (p) {
      var bar = el('span', 'ls-cover-progress');
      bar.style.setProperty('--p', Math.min(1, p).toFixed(3));
      c.append(bar);
    }
    return c;
  }
  function progress(b) {
    try {
      var pos = JSON.parse(localStorage.getItem('reader:pos:' + b.href));
      return pos && typeof pos.p === 'number' && pos.p > 0.005 ? pos.p : 0;
    } catch (e) { return 0; }
  }

  /* ── Uploaded books ── */
  var uploads = [];
  var FORMATS = { epub: 'EPUB', pdf: 'PDF', txt: 'Text' };
  var UPLOAD_COLORS = ['#7a3b2e', '#2f5d50', '#34507a', '#6a4a7c', '#8a5a1f', '#3b4a5a'];
  function readJson(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }

  function uploadedBook(f, inDrive) {
    var title = String(f.title || f.name || 'Untitled');
    var sum = Array.from(String(f.id)).reduce(function (n, c) { return n + c.charCodeAt(0); }, 0);
    return {
      href: 'local:' + f.id, url: 'reader.html?' + new URLSearchParams({ file: f.id }),
      title: title, author: String(f.author || ''), kicker: FORMATS[f.kind] || '', grade: inDrive ? 'In your Drive' : '',
      color: UPLOAD_COLORS[sum % UPLOAD_COLORS.length], at: f.opened || f.added || 0
    };
  }
  function loadUploads() {
    import('../reader-files.mjs').then(function (files) { return files.myFiles.list(); }).then(function (list) {
      var here = list.map(function (f) { return f.id; });
      /* Books synced from another device that this one hasn't downloaded: the reader fetches them. */
      var drive = readJson('classroomos:drive') || {};
      var known = (drive.account && drive.library && drive.library.books) || {};
      var away = Object.keys(drive.files || {}).filter(function (id) { return known[id] && here.indexOf(id) === -1; });
      var next = list.map(function (f) { return uploadedBook(f); })
        .concat(away.map(function (id) { return uploadedBook(Object.assign({}, known[id], { id: id }), true); }))
        .sort(function (a, b) { return b.at - a.at; });
      if (JSON.stringify(next) === JSON.stringify(uploads)) return;
      uploads = next;
      renderHome();
    }).catch(function () { /* storage blocked: there are no uploads to show */ });
  }
  function uploadShelf() {
    var sec = shelfRow('Your Uploaded Books', 'Your own EPUB, PDF and text files.', uploads, '', true);
    var add = el('a', 'ls-btn ls-upload', '＋ Upload another');
    add.href = 'reader.html';
    sec.querySelector('.ls-paging').before(add);
    return sec;
  }

  /* ── Cards ── */
  function card(b) {
    var btn = el(b.url ? 'a' : 'button', 'ls-book');
    if (b.url) btn.href = b.url;
    else { btn.type = 'button'; btn.dataset.book = b.i; }
    btn.setAttribute('aria-label', b.title + (b.author ? ', ' + b.author : '') + (b.grade ? ', ' + b.grade : ''));
    var meta = el('span', 'ls-book-meta');
    meta.setAttribute('aria-hidden', 'true');
    meta.append(el('span', 'ls-book-title', b.title), el('span', 'ls-book-author', b.author));
    if (b.grade) meta.append(el('span', 'ls-pill', b.grade));
    btn.append(coverFor(b, 'card'), meta);
    return btn;
  }

  function syncShelf(row) {
    if (!row.clientWidth) return;
    var tools = row.parentElement.querySelector('.ls-paging');
    var end = row.scrollWidth - row.clientWidth;
    tools.hidden = end <= 1;
    tools.firstChild.disabled = row.scrollLeft <= 1;
    tools.lastChild.disabled = row.scrollLeft >= end - 1;
  }

  var shelfObserver = window.ResizeObserver && new ResizeObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.target.isConnected) syncShelf(entry.target);
    });
  });

  function shelfRow(title, blurb, items, id, all) {
    var sec = el('section', 'ls-shelf');
    var head = el(id ? 'button' : 'div', 'ls-shelf-head');
    var h = el('h2', 'ls-shelf-title', title);
    sec.setAttribute('aria-label', title);
    if (id) {
      head.type = 'button';
      head.dataset.shelf = id;
      head.setAttribute('aria-label', 'See all ' + items.length + ' in ' + title);
      head.append(h, el('span', 'ls-chev', '›'));
    } else head.append(h);
    var bar = el('div', 'ls-shelf-bar');
    var tools = el('div', 'ls-paging');
    tools.hidden = true;
    bar.append(head, tools);
    sec.append(bar);
    if (blurb) sec.append(el('p', 'ls-shelf-blurb', blurb));
    var row = el('div', 'ls-row');
    (all ? items : items.slice(0, MAX_ROW)).forEach(function (b) { row.append(card(b)); });
    sec.append(row);
    [-1, 1].forEach(function (direction) {
      var arrow = el('button', 'ls-step', direction < 0 ? '←' : '→');
      arrow.type = 'button';
      arrow.setAttribute('aria-label', (direction < 0 ? 'Previous books in ' : 'More books in ') + title);
      arrow.addEventListener('click', function () {
        var stride = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
        if (stride <= 0) return;
        var count = Math.max(1, Math.floor(row.clientWidth / stride));
        row.scrollBy({ left: direction * count * stride, behavior: 'auto' });
      });
      tools.append(arrow);
    });
    if (shelfObserver && row.children.length > 1) {
      shelfObserver.observe(row);
      row.addEventListener('scroll', function () { syncShelf(row); }, { passive: true });
    }
    return sec;
  }

  var home = el('div', 'ls-home');
  var page = el('div', 'ls-page');
  page.hidden = true;
  var results = el('div', 'ls-results');
  results.hidden = true;
  root.append(home, page, results);

  function renderHome() {
    if (shelfObserver) shelfObserver.disconnect();
    home.replaceChildren();
    var reading = books.filter(function (b) { var p = progress(b); return p && p < 0.99; })
      .sort(function (a, b) { return readAt(b) - readAt(a); });
    if (reading.length) home.append(shelfRow('Continue Reading', '', reading));
    if (uploads.length) home.append(uploadShelf());
    shelves.forEach(function (s) { home.append(shelfRow(s.g.name, s.g.blurb, s.items, s.g.id)); });
    home.append(moreShelf());
  }
  function readAt(b) { try { return JSON.parse(localStorage.getItem('reader:pos:' + b.href)).at || 0; } catch (e) { return 0; } }

  function moreShelf() {
    var sec = el('section', 'ls-shelf ls-more');
    sec.append(el('h2', 'ls-shelf-title', 'More in the Library'));
    var row = el('div', 'ls-more-grid');
    [
      { room: 'recipes', icon: '⚙', name: 'Project Recipes', sub: 'Start-to-finish builds' },
      { room: 'manuals', icon: '⌘', name: 'Tool Manuals', sub: 'Quick starts for class software' },
      { href: 'bible.html', icon: '✝', name: 'The Holy Bible', sub: 'BSB, KJV & ASV reader' },
      { href: 'reader.html', icon: '↥', name: 'Your Own Book', sub: 'Open an EPUB, PDF or text file' }
    ].forEach(function (t) {
      var a = el(t.href ? 'a' : 'button', 'ls-more-tile');
      if (t.href) a.href = t.href; else { a.type = 'button'; a.dataset.room = t.room; }
      var icon = el('span', 'ls-more-icon', t.icon);
      icon.setAttribute('aria-hidden', 'true');
      var txt = el('span', 'ls-more-text');
      txt.append(el('strong', '', t.name), el('span', '', t.sub));
      a.append(icon, txt);
      row.append(a);
    });
    sec.append(row);
    return sec;
  }

  /* ── See all ── */
  function renderPage(id) {
    var s = byId[id];
    if (!s) return false;
    page.replaceChildren();
    var bar = el('div', 'ls-page-bar');
    var back = el('button', 'ls-back');
    back.type = 'button';
    back.dataset.back = '';
    back.setAttribute('aria-label', 'Back to all genres');
    back.textContent = '‹';
    bar.append(back, el('h2', 'ls-page-title', s.g.name));
    var grid = el('div', 'ls-grid');
    s.items.forEach(function (b) { grid.append(card(b)); });
    page.append(bar, el('p', 'ls-page-blurb', s.g.blurb + ' ' + s.items.length + ' books.'), grid);
    return back;
  }

  function show(view, id) {
    var focusEl = null;
    if (view === 'page') focusEl = renderPage(id);
    if (view === 'page' && !focusEl) view = 'home';
    home.hidden = view !== 'home';
    page.hidden = view !== 'page';
    results.hidden = view !== 'results';
    if (focusEl) { window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - 90 }); focusEl.focus({ preventScroll: true }); }
  }

  function routeHash() {
    if (location.hash === '#comics' || /^#comics-/.test(location.hash) || location.hash === '#libPersonal') {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    var m = location.hash.match(/^#genre-([a-z]+)$/);
    if (m) { setLegacy(false); show('page', m[1]); }
    else show('home');
  }
  function route() {
    if (searchQuery()) runSearch(); else routeHash();
  }

  /* ── Search ── */
  var search = document.getElementById('librarySearch');
  function searchQuery() { return search && !document.body.classList.contains('lib-store-legacy') ? search.value.trim() : ''; }
  function runSearch() {
    var q = norm(searchQuery());
    if (!q) { routeHash(); return; }
    var terms = q.split(' ');
    var hits = books.filter(function (b) {
      var hay = norm([b.title, b.author, b.kicker, b.desc, b.grade].join(' '));
      return terms.every(function (t) { return (' ' + hay).indexOf(' ' + t) !== -1; });
    });
    results.replaceChildren();
    results.append(el('h2', 'ls-page-title', hits.length ? hits.length + (hits.length === 1 ? ' book' : ' books') : 'No books found'));
    if (!hits.length) results.append(el('p', 'ls-page-blurb', 'Try a title, an author or a subject like “space” or “mystery”.'));
    var grid = el('div', 'ls-grid');
    hits.forEach(function (b) { grid.append(card(b)); });
    results.append(grid);
    show('results');
  }
  if (search) search.addEventListener('input', runSearch);
  var clear = document.getElementById('librarySearchClear');
  if (clear) clear.addEventListener('click', function () { setTimeout(runSearch); });

  /* ── Book sheet ── */
  var sheet = el('dialog', 'ls-sheet');
  sheet.setAttribute('aria-labelledby', 'lsSheetTitle');
  document.body.append(sheet);
  var opener = null;

  function stateOf(listKey, b) {
    try { return (JSON.parse(localStorage.getItem(listKey)) || []).indexOf(b.href) !== -1; } catch (e) { return false; }
  }
  function openSheet(b, from) {
    opener = from || null;
    sheet.replaceChildren();
    var close = el('button', 'ls-sheet-close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', function () { sheet.close(); });
    var body = el('div', 'ls-sheet-body');
    var info = el('div', 'ls-sheet-info');
    var h = el('h2', 'ls-sheet-title', b.title);
    h.id = 'lsSheetTitle';
    info.append(h, el('p', 'ls-sheet-author', b.author));
    var tags = el('p', 'ls-sheet-tags');
    [b.grade, b.kicker].filter(Boolean).forEach(function (t) { tags.append(el('span', 'ls-pill', t)); });
    info.append(tags);

    var actions = el('div', 'ls-sheet-actions');
    var p = progress(b);
    var read = el('button', 'ls-btn ls-btn--primary', p >= 0.99 ? 'Read again' : p ? 'Continue · ' + Math.max(1, Math.round(p * 100)) + '%' : (b.nasa ? 'Open' : 'Read'));
    read.type = 'button';
    read.addEventListener('click', function () { sheet.close(); if (b.link) b.link.click(); });
    actions.append(read);
    var want = b.node.querySelector('.catalog-save');
    var like = b.node.querySelector('.catalog-like');
    if (want) actions.append(toggle(want, 'library:want-to-read', b, '＋ Want to Read', '✓ On your list'));
    if (like) actions.append(toggle(like, 'library:liked', b, '♡ Like', '♥ Liked'));
    info.append(actions);
    body.append(coverFor(b, 'sheet'), info);
    sheet.append(close, body);
    if (b.desc) sheet.append(el('p', 'ls-sheet-desc', b.desc));
    if (b.lesson) {
      var l = el('a', 'ls-sheet-lesson', b.lesson.textContent.trim());
      l.href = b.lesson.getAttribute('href');
      sheet.append(l);
    }
    sheet.showModal();
    read.focus();
  }
  function toggle(source, listKey, b, off, on) {
    var t = el('button', 'ls-btn');
    t.type = 'button';
    var sync = function () {
      var pressed = stateOf(listKey, b);
      t.textContent = pressed ? on : off;
      t.setAttribute('aria-pressed', String(pressed));
    };
    sync();
    t.addEventListener('click', function () { source.click(); sync(); });
    return t;
  }
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener('close', function () { if (opener && opener.isConnected) opener.focus({ preventScroll: true }); });

  /* ── Legacy rooms (recipes, manuals, deep links to #section-*) ── */
  function setLegacy(on) {
    document.body.classList.toggle('lib-store-legacy', on);
    if (!on) {
      var back = document.getElementById('libBackBtn');
      if (back && back.offsetParent) back.click();
    }
  }
  var storeBack = document.getElementById('libStoreBack');
  if (storeBack) storeBack.addEventListener('click', function () {
    setLegacy(false);
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    route();
    root.scrollIntoView();
  });

  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-book], [data-shelf], [data-back], [data-room]');
    if (!t) return;
    if (t.dataset.book != null) openSheet(books.filter(function (b) { return String(b.i) === t.dataset.book; })[0], t);
    else if (t.dataset.shelf) { location.hash = 'genre-' + t.dataset.shelf; }
    else if (t.dataset.back != null) {
      if (history.state && history.state.lsFromHome) history.back();
      else { history.pushState(null, '', location.pathname + location.search); route(); }
    } else if (t.dataset.room) {
      var explore = document.querySelector('[data-explore="' + t.dataset.room + '"]');
      setLegacy(true);
      if (explore) explore.click();
      window.scrollTo({ top: 0 });
    }
  });
  window.addEventListener('hashchange', function () {
    if (/^#genre-/.test(location.hash)) history.replaceState({ lsFromHome: true }, '');
    if (/^#section-/.test(location.hash) || location.hash === '#comics' || /^#comics-/.test(location.hash)) {
      if (location.hash === '#comics' || /^#comics-/.test(location.hash)) root.hidden = true;
      return;
    }
    route();
  });

  /* Tabs: the storefront belongs to Browse only. */
  document.querySelectorAll('[data-catalog-tab]').forEach(function (b) {
    b.addEventListener('click', function () { root.hidden = b.dataset.catalogTab !== 'browse'; });
  });

  /* ── Start ── */
  if (/^#section-(recipes|manuals)$/.test(location.hash)) document.body.classList.add('lib-store-legacy');
  fetch('data/book-covers.json')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (d) { covers = d.covers || {}; })
    .catch(function () { /* typeset covers only */ })
    .then(function () { renderHome(); route(); });
  renderHome();
  route();
  window.addEventListener('pageshow', loadUploads); // also after Back from the reader
  document.body.classList.add('lib-store-on');
})();

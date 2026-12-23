(function () {
  'use strict';

  var data = window.BiblePathway;
  var host = document.getElementById('bfp-board-rows');
  if (!data || !host) return;

  // The shared route manifest defines the order, not the lesson identifiers.
  // Cards below the pathway retain the detailed teaching notes and search text.
  var cards = new Map(Array.from(document.querySelectorAll('#foundation-grid .bfp-foundation')).map(function (card) {
    return [card.querySelector('.bfp-open-lesson').getAttribute('href'), card];
  }));
  var byId = new Map(data.lessons.map(function (lesson) { return [lesson.id, lesson]; }));
  var routeKeys = ['world-core', 'presence-core', 'israel-core', 'jesus-core', 'church-core', 'wisdom-core', 'whole-bible-capstone'];
  var coreOrder = routeKeys.flatMap(function (key) { return data.routes[key].items; });
  var ordered = coreOrder.concat(data.lessons.map(function (lesson) { return lesson.id; }).filter(function (id) {
    return !coreOrder.includes(id);
  })).map(function (id) { return byId.get(id); });

  function make(tag, className, value) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }

  var stageKeys = Object.keys(data.stages).sort(function (a, b) {
    return data.stages[a].number - data.stages[b].number;
  });

  host.replaceChildren();
  var groups = stageKeys.map(function (key) {
    var stage = data.stages[key];
    var members = ordered.filter(function (lesson) { return lesson.stage === key; });
    var details = make('details', 'bfp-hub-stage');
    details.id = 'bfp-stage-' + key;
    details.dataset.stage = key;
    var summary = make('summary', 'bfp-hub-stage-summary');
    var number = make('span', 'bfp-hub-stage-number', stage.number);
    number.setAttribute('aria-label', 'Stage ' + stage.number);
    var label = make('span', 'bfp-hub-stage-label');
    label.append(make('strong', '', stage.title), make('small', '', stage.short));
    var count = make('span', 'bfp-hub-stage-count', members.length + ' lessons');
    var arrow = make('span', 'bfp-hub-chevron');
    arrow.setAttribute('aria-hidden', 'true');
    summary.append(number, label, count, arrow);
    details.append(summary);

    var body = make('div', 'bfp-hub-stage-body');
    var sections = [
      { label: 'Main lessons', items: members.filter(function (item) { return coreOrder.includes(item.id); }) },
      { label: 'Further study', items: members.filter(function (item) { return !coreOrder.includes(item.id); }) }
    ].filter(function (section) { return section.items.length; }).map(function (section) {
      var group = make('div', 'bfp-hub-lesson-group');
      var heading = make('h3', '', section.label);
      var list = make('ul', 'bfp-hub-lesson-list');
      group.append(heading, list);
      body.append(group);
      var rows = section.items.map(function (item) {
        var card = cards.get(item.href);
        var li = make('li');
        var link = make('a', 'bfp-hub-lesson');
        link.href = item.href;
        var title = make('span', 'bfp-dir-body');
        title.append(make('strong', '', item.title));
        var grades = make('span', 'bfp-hub-lesson-grade', card ? card.querySelector('.bfp-foundation-top small').textContent : '');
        var arrow = make('span', 'bfp-hub-lesson-arrow', '→');
        arrow.setAttribute('aria-hidden', 'true');
        link.append(title, grades, arrow);
        li.append(link);
        list.append(li);
        return { li: li, item: item, text: (item.title + ' ' + item.code + ' ' + stage.title + ' ' + stage.short + ' ' + (card ? card.textContent : '')).toLowerCase() };
      });
      return { group: group, rows: rows };
    });
    details.append(body);
    host.append(details);
    return { details: details, sections: sections, count: count };
  });

  var search = document.getElementById('bfp-search');
  var grade = document.getElementById('bfp-age-select');
  var status = document.getElementById('bfp-board-status');
  var beforeSearch = null;
  function update() {
    var query = search.value.trim();
    var words = query.toLowerCase().split(/\s+/).filter(Boolean);
    var path = data.agePaths[grade.value];
    var allowed = path ? new Set(path.items) : null;
    if (words.length && !beforeSearch) beforeSearch = groups.map(function (group) { return group.details.open; });
    var total = 0;
    groups.forEach(function (group, index) {
      var shown = 0;
      group.sections.forEach(function (section) {
        var matches = 0;
        section.rows.forEach(function (row) {
          var visible = (!allowed || allowed.has(row.item.id)) && words.every(function (word) { return row.text.includes(word); });
          row.li.hidden = !visible;
          if (visible) matches++;
        });
        section.group.hidden = !matches;
        shown += matches;
      });
      group.details.hidden = !shown;
      group.count.textContent = shown + (shown === 1 ? ' lesson' : ' lessons');
      if (words.length) group.details.open = shown > 0;
      else if (beforeSearch) group.details.open = beforeSearch[index];
      total += shown;
    });
    if (!words.length) beforeSearch = null;
    status.hidden = !query && !path;
    if (!total) status.textContent = 'No matching lessons. Try another search or choose All grades.';
    else if (query) status.textContent = total + (total === 1 ? ' lesson matches' : ' lessons match') + ' “' + query + '”' + (path ? ' in ' + path.label.split(' · ')[0] : '') + '.';
    else if (path) status.textContent = total + ' recommended lessons. ' + path.note;
    else status.textContent = '';
  }
  search.addEventListener('input', update);
  grade.addEventListener('change', update);
  document.getElementById('bfp-hub-filters').hidden = false;
  document.getElementById('bfp-live-count').textContent = data.lessons.length + ' guided lessons';
  document.getElementById('bfp-heading-count').textContent = data.lessons.length;
  var plannedCount = document.querySelectorAll('#bfp-soon .bfp-foundation.is-planned').length;
  document.getElementById('bfp-planned-heading-count').textContent = plannedCount;
  update();

  // Keep deep links to the resources and individual stages working even when
  // their enclosing disclosure is closed (including links from outside the hub).
  function revealHash() {
    var id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    if (!id) return;
    var target = document.getElementById(id);
    if (id === 'bfp-study-progress' && !target) target = document.getElementById('bfp-notebook-resource');
    if (!target) return;
    if (target.classList.contains('bfp-hub-stage') && target.hidden) {
      grade.value = 'all'; search.value = ''; update();
    }
    if (target.tagName === 'DETAILS') target.open = true;
    if (id === 'bible-lessons') document.getElementById('bfp-lesson-details').open = true;
    for (var parent = target.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS') parent.open = true;
    }
  }
  window.addEventListener('hashchange', revealHash);
  revealHash();
  if (location.hash) window.addEventListener('load', function () {
    var target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({ block: 'start' });
  }, { once: true });

  // A printout is a usable six-stage checklist, not six closed panels.
  var printState;
  window.addEventListener('beforeprint', function () {
    if (printState) return;
    printState = groups.map(function (group) { return group.details.open; });
    groups.forEach(function (group) { group.details.open = true; });
  });
  window.addEventListener('afterprint', function () {
    if (!printState) return;
    groups.forEach(function (group, index) { group.details.open = printState[index]; });
    printState = null;
  });

  // Detailed stage questions belong in the teaching reference, not in the pathway.
  var stageNotes = {
    world: {
      summary: 'Students build the geographic, chronological, literary, and historical framework needed to read individual passages well.',
      question: 'How do place, time, genre, and transmission help us understand what Scripture communicates?',
      scripture: 'Genesis 1–12 · Deuteronomy 6:4–9 · Luke 24:25–27 · 2 Timothy 3:14–17'
    },
    presence: {
      summary: 'Students trace God’s holy presence from Eden through sanctuary and Temple to Christ, the Church, and new creation.',
      question: 'How can a holy God dwell with His people, and how does this theme find its fulfillment in Christ?',
      scripture: 'Genesis 2–3 · Exodus 25–40 · 1 Kings 8 · John 1:14 · Revelation 21–22',
    },
    israel: {
      summary: 'Students connect Israel’s worship, monarchy, division, prophetic witness, exile, return, and hope.',
      question: 'What happens when covenant people reject God’s rule, and how do judgment, mercy, and hope remain connected?',
      scripture: '1 Samuel 8 · 1 Kings 11–12 · 2 Kings 17, 25 · Isaiah 40 · Jeremiah 31 · Ezra 1',
    },
    jesus: {
      summary: 'Students encounter Jesus’ setting, teaching, signs, death, and resurrection as the center of the biblical story.',
      question: 'Who is Jesus, what is the kingdom He announces, and how do the Gospels call their hearers to respond?',
      scripture: 'Matthew 5–7, 13 · Mark 1:14–15 · Luke 4:16–21 · John 20:30–31',
    },
    church: {
      summary: 'Students follow the Holy Spirit’s work as witnesses carry the gospel from Jerusalem through the Roman world.',
      question: 'How does the risen Christ continue His mission through the Spirit-empowered witness of the Church?',
      scripture: 'Acts 1:1–8 · Acts 2 · Acts 8–11 · Acts 13–21',
    },
    wisdom: {
      summary: 'Students practice reading biblical wisdom and Jesus’ teaching as a call to faithful judgment, character, and obedience.',
      question: 'What does a wise and faithful life look like when outward actions, inward motives, relationships, and trust all matter?',
      scripture: 'Proverbs 1:1–7 · Micah 6:8 · Matthew 5–7 · James 1:19–27',
    }
  };
  var notes = document.getElementById('bfp-stage-notes');
  stageKeys.forEach(function (key) {
    var stage = data.stages[key];
    var note = stageNotes[key];
    var article = make('article', 'bfp-stage-note');
    article.append(make('h3', '', stage.number + '. ' + stage.title), make('p', '', note.summary));
    var dl = make('dl');
    [['Essential question', note.question], ['Scripture horizon', note.scripture]].forEach(function (pair) {
      dl.append(make('dt', '', pair[0]), make('dd', '', pair[1]));
    });
    article.append(dl);
    notes.append(article);
  });
})();

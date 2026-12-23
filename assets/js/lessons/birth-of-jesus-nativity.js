// birth-of-jesus-nativity.js — interactive Gospel-or-tradition sort, Greek word
// explorer, one-Gospel scene builder, and quiz on
// lessons/bible-studies/birth-of-jesus-nativity.html.
// The 3D Greccio scene is greccio-nativity.mjs.
(function () {
  'use strict';

  var LABELS = { gospel: 'In the Gospels', tradition: 'Later tradition' };

  var WORD_DATA = {
    katalyma: {
      greek: '\u03ba\u03b1\u03c4\u03ac\u03bb\u03c5\u03bc\u03b1',
      translit: 'kat\u00e1lyma',
      gloss: '\u201cguest room / lodging space\u201d',
      where: 'Luke 2:7 (\u201cno place for them in the kat\u00e1lyma\u201d) and Luke 22:11 (\u201cWhere is the guest chamber where I may eat the Passover?\u201d).',
      why: 'If Joseph was returning to his ancestral hometown (Luke 2:4), his extended family\u2019s guest room may already have been packed for the census\u2014leading Mary and Joseph into the main living space where animals slept below.'
    },
    pandocheion: {
      greek: '\u03c0\u03b1\u03bd\u03b4\u03bf\u03c7\u03b5\u1fd6\u03bf\u03bd',
      translit: 'pandoche\u00eeon',
      gloss: '\u201ccommercial roadside inn\u201d',
      where: 'Luke 10:34, in the parable of the Good Samaritan (\u201cbrought him to an inn, and took care of him\u201d), where an innkeeper accepts coins for lodging.',
      why: 'Because Luke knows and uses pandoche\u00eeon when he specifically means a paid travelers\u2019 inn, his choice of kat\u00e1lyma in Luke 2:7 points many historians toward a private family guest room.'
    },
    phatne: {
      greek: '\u03c6\u03ac\u03c4\u03bd\u03b7',
      translit: 'ph\u00e1tn\u0113',
      gloss: '\u201cmanger / animal feeding trough\u201d',
      where: 'Luke 2:7, 2:12, and 2:16 (the newborn lies in a ph\u00e1tn\u0113), and Luke 13:15 (untying an ox or donkey from its ph\u00e1tn\u0113 to lead it to water).',
      why: 'A ph\u00e1tn\u0113 could be carved into a stone floor step or hollowed from stone/wood inside the lower animal bay of a village house. Its humble practicality becomes the exact sign given to the shepherds.'
    }
  };

  var BUILDER_ITEMS = {
    mary: { label: 'Mary', scope: 'both', verse: 'Luke 1:27; 2:5\u20137 | Matthew 1:18; 2:11' },
    joseph: { label: 'Joseph', scope: 'both', verse: 'Luke 2:4\u20135 | Matthew 1:19\u201324; 2:13' },
    baby: { label: 'Newborn baby Jesus', scope: 'both', verse: 'Luke 2:7, 16 | Matthew 1:25; 2:11' },
    manger: { label: 'A manger', scope: 'luke', verse: 'Luke 2:7, 12, 16 (only Luke mentions the manger)' },
    house: { label: 'A house', scope: 'matthew', verse: 'Matthew 2:11 (\u201cwhen they were come into the house\u201d)' },
    shepherds: { label: 'Shepherds', scope: 'luke', verse: 'Luke 2:8\u201320 (only Luke mentions shepherds)' },
    angels: { label: 'Angels', scope: 'both', verse: 'Luke 2:9\u201314 (to shepherds) | Matthew 1:20; 2:13, 19 (to Joseph in dreams)' },
    magi: { label: 'Magi (wise men)', scope: 'matthew', verse: 'Matthew 2:1\u201312 (only Matthew mentions the magi)' },
    star: { label: 'A star', scope: 'matthew', verse: 'Matthew 2:2, 9\u201310 (only Matthew mentions the star)' },
    gifts: { label: 'Gold, frankincense & myrrh', scope: 'matthew', verse: 'Matthew 2:11 (only Matthew names these three gifts)' },
    animals: { label: 'An ox & a donkey', scope: 'tradition', verse: 'Later tradition (Isaiah 1:3 + Gospel of Pseudo-Matthew, c. 7th c.)' },
    cave: { label: 'A cave', scope: 'tradition', verse: 'Later tradition (Justin Martyr, Dialogue 78, c. AD 155)' }
  };

  var REQUIRED_FOR = {
    luke: ['mary', 'joseph', 'baby', 'manger', 'shepherds', 'angels'],
    matthew: ['mary', 'joseph', 'baby', 'house', 'angels', 'magi', 'star', 'gifts']
  };

  function ensureSourceBadge(card, why) {
    if (!why || !card.dataset.source || why.querySelector('.sort-source')) return;
    why.appendChild(document.createTextNode(' '));
    var badge = document.createElement('span');
    badge.className = 'sort-source';
    badge.textContent = card.dataset.source;
    why.appendChild(badge);
  }

  function setupSort(list) {
    var score = document.querySelector('[data-sort-score]');
    var revealBtn = document.querySelector('[data-sort-reveal]');
    var resetBtn = document.querySelector('[data-sort-reset]');
    var cards = Array.prototype.slice.call(list.querySelectorAll('li[data-answer]'));

    function update() {
      var answered = cards.filter(function (c) {
        return c.dataset.result === 'right' || c.dataset.result === 'wrong';
      });
      var right = answered.filter(function (c) { return c.dataset.result === 'right'; }).length;
      var revealed = cards.filter(function (c) { return c.dataset.result === 'revealed'; }).length;
      if (!score) return;
      if (answered.length) {
        score.textContent = right + ' of ' + answered.length + ' right so far (' + cards.length + ' cards).';
      } else if (revealed) {
        score.textContent = 'All ' + cards.length + ' answers revealed. Reset cards anytime to test yourself.';
      } else {
        score.textContent = 'Choose “In the Gospels” or “Later tradition” on each card (' + cards.length + ' cards).';
      }
    }

    cards.forEach(function (card) {
      var row = document.createElement('div');
      row.className = 'sort-buttons';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', card.querySelector('h3').textContent);
      Object.keys(LABELS).forEach(function (key) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = LABELS[key];
        b.dataset.choice = key;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          var right = key === card.dataset.answer;
          card.dataset.result = right ? 'right' : 'wrong';
          row.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          var why = card.querySelector('.sort-why');
          if (why) {
            why.hidden = false;
            why.dataset.verdict = (right ? '\u2713 ' : '\u2717 ') + LABELS[card.dataset.answer] + '. ';
            ensureSourceBadge(card, why);
          }
          update();
        });
        row.appendChild(b);
      });
      card.insertBefore(row, card.querySelector('.sort-why'));
    });

    if (revealBtn) {
      revealBtn.addEventListener('click', function () {
        cards.forEach(function (card) {
          if (card.dataset.result === 'right' || card.dataset.result === 'wrong') return;
          card.dataset.result = 'revealed';
          var ans = card.dataset.answer;
          card.querySelectorAll('.sort-buttons button').forEach(function (btn) {
            btn.setAttribute('aria-pressed', String(btn.dataset.choice === ans));
          });
          var why = card.querySelector('.sort-why');
          if (why) {
            why.hidden = false;
            why.dataset.verdict = LABELS[ans] + '. ';
            ensureSourceBadge(card, why);
          }
        });
        update();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        cards.forEach(function (card) {
          delete card.dataset.result;
          card.querySelectorAll('.sort-buttons button').forEach(function (btn) {
            btn.setAttribute('aria-pressed', 'false');
          });
          var why = card.querySelector('.sort-why');
          if (why) {
            why.hidden = true;
            delete why.dataset.verdict;
          }
        });
        update();
      });
    }

    update();
  }

  function setupWordLab(root) {
    var out = root.querySelector('[data-word-output]');
    var btns = Array.prototype.slice.call(root.querySelectorAll('[data-word]'));
    if (!out || !btns.length) return;

    function render(key) {
      var item = WORD_DATA[key];
      if (!item) return;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.word === key)); });
      out.textContent = '';

      var pTitle = document.createElement('p');
      pTitle.className = 'word-greek';
      var spanGr = document.createElement('span');
      spanGr.setAttribute('lang', 'grc');
      spanGr.textContent = item.greek;
      pTitle.appendChild(spanGr);
      pTitle.appendChild(document.createTextNode(' \u00b7 '));
      var em = document.createElement('em');
      em.textContent = item.translit;
      pTitle.appendChild(em);
      pTitle.appendChild(document.createTextNode(' \u2014 ' + item.gloss));

      var pWhere = document.createElement('p');
      var st1 = document.createElement('strong');
      st1.textContent = 'Where Luke uses it: ';
      pWhere.appendChild(st1);
      pWhere.appendChild(document.createTextNode(item.where));

      var pWhy = document.createElement('p');
      var st2 = document.createElement('strong');
      st2.textContent = 'Why it matters: ';
      pWhy.appendChild(st2);
      pWhy.appendChild(document.createTextNode(item.why));

      out.appendChild(pTitle);
      out.appendChild(pWhere);
      out.appendChild(pWhy);
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () { render(btn.dataset.word); });
    });
  }

  function setupGospelBuilder(root) {
    var modeBtns = Array.prototype.slice.call(root.querySelectorAll('[data-builder-mode]'));
    var promptEl = root.querySelector('[data-builder-prompt]');
    var checkBtn = root.querySelector('[data-builder-check]');
    var clearBtn = root.querySelector('[data-builder-clear]');
    var feedbackEl = root.querySelector('[data-builder-feedback]');
    var boxes = Array.prototype.slice.call(root.querySelectorAll('input[type="checkbox"]'));
    var activeMode = 'luke';

    function setMode(mode) {
      activeMode = mode;
      modeBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.builderMode === mode)); });
      if (promptEl) {
        promptEl.textContent = '';
        promptEl.appendChild(document.createTextNode('Select every figure, setting, or object that appears in '));
        var strong = document.createElement('strong');
        strong.textContent = mode === 'luke' ? 'Luke\u2019s' : 'Matthew\u2019s';
        promptEl.appendChild(strong);
        promptEl.appendChild(document.createTextNode(' birth account\u2014and leave out anything from ' + (mode === 'luke' ? 'Matthew' : 'Luke') + ' or later tradition.'));
      }
      if (feedbackEl) feedbackEl.hidden = true;
    }

    function appendList(parent, heading, lines) {
      if (!lines.length) return;
      var h4 = document.createElement('h4');
      h4.textContent = heading;
      var ul = document.createElement('ul');
      lines.forEach(function (txt) {
        var li = document.createElement('li');
        li.textContent = txt;
        ul.appendChild(li);
      });
      parent.appendChild(h4);
      parent.appendChild(ul);
    }

    if (checkBtn && feedbackEl) {
      checkBtn.addEventListener('click', function () {
        var picked = boxes.filter(function (cb) { return cb.checked; }).map(function (cb) { return cb.value; });
        feedbackEl.hidden = false;
        feedbackEl.textContent = '';

        if (!picked.length) {
          var p = document.createElement('p');
          p.textContent = 'Check at least one item above first, then click “Check my scene.”';
          feedbackEl.appendChild(p);
          return;
        }

        var inGospel = [];
        var otherGospel = [];
        var tradition = [];
        var otherName = activeMode === 'luke' ? 'Matthew' : 'Luke';

        picked.forEach(function (id) {
          var info = BUILDER_ITEMS[id];
          if (!info) return;
          if (info.scope === 'both' || info.scope === activeMode) {
            inGospel.push(info.label + ' \u2014 ' + info.verse);
          } else if (info.scope === 'tradition') {
            tradition.push(info.label + ' \u2014 ' + info.verse);
          } else {
            otherGospel.push(info.label + ' belongs in ' + otherName + ', not ' + (activeMode === 'luke' ? 'Luke' : 'Matthew') + ': ' + info.verse);
          }
        });

        var missing = REQUIRED_FOR[activeMode].filter(function (id) {
          return picked.indexOf(id) === -1;
        }).map(function (id) {
          return BUILDER_ITEMS[id].label + ' (' + BUILDER_ITEMS[id].verse + ')';
        });

        var summary = document.createElement('p');
        var strong = document.createElement('strong');
        if (!otherGospel.length && !tradition.length && !missing.length) {
          strong.textContent = 'Spot-on ' + (activeMode === 'luke' ? 'Luke' : 'Matthew') + ' scene!';
        } else {
          strong.textContent = 'Scene check for ' + (activeMode === 'luke' ? 'Luke 2' : 'Matthew 1\u20132') + ': ';
        }
        summary.appendChild(strong);
        if (otherGospel.length || tradition.length || missing.length) {
          summary.appendChild(document.createTextNode(
            inGospel.length + ' match, ' + (otherGospel.length + tradition.length) + ' outside this Gospel, ' + missing.length + ' left out.'
          ));
        }
        feedbackEl.appendChild(summary);

        appendList(feedbackEl, 'Belongs in this Gospel', inGospel);
        appendList(feedbackEl, 'From the other Gospel (leave out for a single-Gospel scene)', otherGospel);
        appendList(feedbackEl, 'From later tradition (not in either Gospel)', tradition);
        appendList(feedbackEl, 'Key details you left out', missing);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        boxes.forEach(function (cb) { cb.checked = false; });
        if (feedbackEl) {
          feedbackEl.hidden = true;
          feedbackEl.textContent = '';
        }
      });
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { setMode(btn.dataset.builderMode); });
    });
  }

  function setupQuiz(form) {
    var out = form.querySelector('[data-quiz-result]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var sets = form.querySelectorAll('fieldset');
      var right = 0;
      sets.forEach(function (fs) {
        var picked = fs.querySelector('input:checked');
        var ok = picked && picked.value === 'right';
        if (ok) right++;
        fs.dataset.result = picked ? (ok ? 'right' : 'wrong') : '';
      });
      out.textContent = right + ' of ' + sets.length + ' correct.' + (right === sets.length ? ' Well done!' : ' Look again at the ones marked, then try once more.');
    });
  }

  function init() {
    var houseNote = document.getElementById('house-note');
    if (houseNote) {
      var stars = document.querySelectorAll('.house-star');
      houseNote.hidden = false;
      stars.forEach(function (star) {
        star.hidden = false;
        star.addEventListener('click', function () {
          stars.forEach(function (item) { item.setAttribute('aria-pressed', String(item === star)); });
          var title = document.createElement('strong');
          title.textContent = star.getAttribute('aria-label') + '. ';
          houseNote.replaceChildren(title, star.dataset.note);
        });
      });
    }
    var list = document.querySelector('[data-sort-cards]');
    if (list) setupSort(list);
    var wordLab = document.querySelector('[data-word-lab]');
    if (wordLab) setupWordLab(wordLab);
    var builder = document.querySelector('[data-gospel-builder]');
    if (builder) setupGospelBuilder(builder);
    var quiz = document.getElementById('nativity-quiz');
    if (quiz) setupQuiz(quiz);

    // Print the text version of the 3D tour and quiz explanations on paper.
    var details = document.querySelector('[data-gn-text-details]');
    var quizExp = document.querySelector('[data-quiz-explanations]');
    var wasTourOpen = false;
    var wasQuizOpen = false;
    window.addEventListener('beforeprint', function () {
      if (details) { wasTourOpen = details.open; details.open = true; }
      if (quizExp) { wasQuizOpen = quizExp.open; quizExp.open = true; }
    });
    window.addEventListener('afterprint', function () {
      if (details) details.open = wasTourOpen;
      if (quizExp) quizExp.open = wasQuizOpen;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());

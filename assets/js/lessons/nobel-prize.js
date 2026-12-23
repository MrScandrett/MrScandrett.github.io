(function () {
  'use strict';

  var filters = Array.from(document.querySelectorAll('.nobel-filter button'));
  var dossiers = Array.from(document.querySelectorAll('.nobel-dossier'));
  var filterStatus = document.getElementById('filter-status');

  const search = document.querySelector('#hall-search');
  const order = document.querySelector('#hall-order');
  const profile = document.querySelector('#hall-profile');
  const grid = document.querySelector('.nobel-archive-grid');
  const wall = document.createElement('div');
  wall.className = 'hp-grid';
  grid.before(wall);
  profile.append(grid);
  let field = 'all';
  let visible = [];
  let current;

  function normalize(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  const entries = dossiers.map(card => {
    const name = card.querySelector('h3').textContent;
    const awards = Array.from(card.querySelectorAll('.nobel-dossier-tab span'), span => span.textContent);
    const button = document.createElement('button');
    button.className = 'hp-card';
    button.type = 'button';
    button.innerHTML = '<span class="hall-faces"></span><span class="hp-name"></span><span class="hp-sub"></span>';
    button.querySelector('.hp-name').textContent = name;
    card.querySelectorAll('.nobel-portrait img').forEach(img => {
      const oval = document.createElement('span');
      oval.className = 'hp-oval';
      const copy = img.cloneNode();
      copy.alt = '';
      oval.append(copy);
      button.firstElementChild.append(oval);
    });
    card.hidden = true;
    const entry = { card, name, awards, button, text: normalize(card.textContent) };
    button.onclick = () => show(entry);
    return entry;
  });

  function closeProfile(restoreFocus) {
    profile.hidden = true;
    wall.hidden = !visible.length;
    if (current) {
      current.card.hidden = true;
      if (restoreFocus) current.button.focus();
      current = null;
    }
  }

  function show(entry) {
    if (current) current.card.hidden = true;
    current = entry;
    wall.hidden = true;
    profile.hidden = entry.card.hidden = false;
    const title = entry.card.querySelector('h3');
    title.tabIndex = -1;
    title.focus({preventScroll:true});
    profile.scrollIntoView({block:'start'});
  }

  function step(delta) {
    show(visible[(visible.indexOf(current) + delta + visible.length) % visible.length]);
  }

  function render() {
    closeProfile(false);
    const query = normalize(search.value.trim());
    filters.forEach(button => {
      const active = button.dataset.filter === field;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    visible = entries.filter(entry => {
      if (!entry.text.includes(query)) return false;
      const awards = entry.awards.filter(a => field === 'all' || a.toLowerCase().startsWith(field === 'economics' ? 'economic' : field));
      if (!awards.length) return false;
      if (order.value === 'late') awards.reverse();
      entry.year = Number(awards[0].slice(-4));
      entry.button.lastElementChild.textContent = awards.join(' / ');
      return true;
    });
    visible.sort((a,b) => order.value === 'name' ? a.name.localeCompare(b.name) :
      (a.year - b.year) * (order.value === 'late' ? -1 : 1));
    wall.replaceChildren(...visible.map(entry => entry.button));
    wall.hidden = !visible.length;
    filterStatus.textContent = visible.length ? visible.length + ' of ' + entries.length + ' profiles' : 'No matches. Try another search or reset the gallery.';
    document.querySelector('#hall-prev').disabled = document.querySelector('#hall-next').disabled = visible.length < 2;
    entries.forEach(entry => entry.card.querySelectorAll('.nobel-portrait').forEach(figure => {
      figure.dataset.lightboxGroup = visible.includes(entry) ? 'nobel-prize' : 'excluded';
    }));
  }

  filters.forEach(button => button.onclick = () => { field = button.dataset.filter; render(); });
  search.oninput = order.onchange = render;
  document.querySelector('#hall-reset').onclick = () => {
    search.value = '';
    order.value = 'early';
    field = 'all';
    render();
  };
  document.querySelector('#hall-prev').onclick = () => step(-1);
  document.querySelector('#hall-next').onclick = () => step(1);
  document.querySelector('#hall-close').onclick = () => closeProfile(true);
  profile.onkeydown = event => {
    if (event.key === 'Escape') closeProfile(true);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  };
  render();

  var candidates = {
    amara: { name: 'Dr. Amara Okafor', impact: 9, evidence: 9, access: 9, lasting: 7 },
    ilya: { name: 'Dr. Ilya Moreno', impact: 10, evidence: 8, access: 4, lasting: 9 },
    sanaa: { name: 'Sanaa Bekele Network', impact: 7, evidence: 7, access: 8, lasting: 8 }
  };
  var weights = ['impact', 'evidence', 'access', 'lasting'];
  function updateCommittee() {
    var weightValues = {};
    weights.forEach(function (key) {
      var input = document.getElementById('weight-' + key);
      weightValues[key] = Number(input.value);
      document.getElementById('weight-' + key + '-out').textContent = input.value;
    });
    var totalWeight = weights.reduce(function (sum, key) { return sum + weightValues[key]; }, 0);
    var scores = Object.keys(candidates).map(function (key) {
      var candidate = candidates[key];
      var raw = weights.reduce(function (sum, factor) { return sum + candidate[factor] * weightValues[factor]; }, 0);
      return { key: key, score: Math.round((raw / (totalWeight * 10)) * 100) };
    }).sort(function (a, b) { return b.score - a.score; });

    scores.forEach(function (result) {
      var article = document.querySelector('[data-candidate="' + result.key + '"]');
      article.querySelector('meter').value = result.score;
      article.querySelector('.candidate-score').textContent = result.score;
      article.classList.toggle('is-leading', result.key === scores[0].key);
    });
    document.getElementById('committee-winner').textContent = candidates[scores[0].key].name;
    var highest = weights.slice().sort(function (a, b) { return weightValues[b] - weightValues[a]; })[0];
    var labels = { impact: 'large-scale benefit', evidence: 'strong existing evidence', access: 'wide access', lasting: 'lasting change' };
    document.getElementById('committee-reason').textContent = 'Your heaviest priority is ' + labels[highest] + '. Change a slider and watch how an apparently neutral rule changes the result.';
  }
  weights.forEach(function (key) { document.getElementById('weight-' + key).addEventListener('input', updateCommittee); });
  updateCommittee();

  var reviewResults = new Map();
  document.querySelectorAll('.nobel-question').forEach(function (question, index) {
    question.querySelectorAll('button').forEach(function (button) {
      button.addEventListener('click', function () {
        var correct = button.dataset.choice === question.dataset.answer;
        question.querySelectorAll('button').forEach(function (item) {
          item.classList.remove('is-correct', 'is-wrong');
          if (item === button) item.classList.add(correct ? 'is-correct' : 'is-wrong');
        });
        reviewResults.set(index, correct);
        var feedback = question.querySelector('.nobel-question-feedback');
        feedback.className = 'nobel-question-feedback ' + (correct ? 'is-good' : '');
        feedback.textContent = (correct ? 'Correct. ' : 'Not yet. ') + question.dataset.explain;
        var correctCount = Array.from(reviewResults.values()).filter(Boolean).length;
        document.getElementById('review-score').textContent = reviewResults.size + ' of 5 checked · ' + correctCount + ' correct';
      });
    });
  });
}());

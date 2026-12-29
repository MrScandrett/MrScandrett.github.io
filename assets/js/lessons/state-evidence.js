(() => {
  const desk = document.querySelector('#evidence');
  const clues = [
    'The first clause names both states. It does not tell us whether later sections add conditions.',
    'Iowa had to agree to the terms. Section 4 allowed approval by a majority of qualified voters or by the legislature. Voters rejected the proposed boundaries.',
    'Congress specifically admitted Iowa in December 1846 after the boundary terms changed.'
  ];
  const hints = [
    '“Hereby” means by this act. Look for two names.',
    '“Said State” points back to Iowa. Look for a requirement.',
    'That is the country. Find the individual state.'
  ];
  const get = id => desk.querySelector('#e-' + id);
  const cards = [...desk.querySelectorAll('article')];
  const originals = cards.map(card => card.querySelector('blockquote').textContent);
  const found = new Set();
  function update() {
    get('count').textContent = 'Evidence · ' + found.size + ' of 3';
    get('list').replaceChildren();
    clues.forEach((text, i) => {
      if (!found.has(i)) return;
      const note = document.createElement('li');
      note.textContent = text;
      get('list').append(note);
    });
    get('verdict').hidden = found.size !== clues.length;
  }
  cards.forEach((card, i) => {
    const quote = card.querySelector('blockquote');
    const feedback = document.createElement('p');
    feedback.setAttribute('role','status');
    card.append(feedback);
    card.querySelectorAll('button').forEach(button => {
      button.onclick = () => {
        if (button.dataset.clue === undefined) {
          feedback.textContent = hints[i];
          return;
        }
        const phrase = button.textContent;
        const [before, after] = originals[i].split(phrase);
        const mark = document.createElement('mark');
        mark.textContent = phrase;
        quote.replaceChildren(before, mark, after);
        found.add(i);
        card.querySelectorAll('button').forEach(b => b.disabled = true);
        feedback.textContent = 'Clue recorded. ' + clues[i];
        update();
        if (found.size === clues.length) get('feedback').textContent = 'All three clues collected. Make your case.';
      };
    });
  });
  get('verdict').querySelectorAll('button').forEach((button,i) => {
    button.onclick = () => {
      get('feedback').textContent = [
        'Check Section 4. Naming Iowa did not complete its admission.',
        'Correct. Florida joined on March 3, 1845. Iowa joined on December 28, 1846.',
        'Read the condition again. It applied only to Iowa.'
      ][i];
      get('finish').hidden = i !== 1;
    };
  });
  desk.querySelectorAll('[data-map]').forEach(link => {
    link.onclick = () => {
      document.querySelector('#at-state').value = link.dataset.map;
      document.querySelector('#at-jump').click();
    };
  });
  get('reset').onclick = () => {
    found.clear();
    cards.forEach((card,i) => {
      card.querySelector('blockquote').textContent = originals[i];
      card.querySelector('[role=status]').textContent = '';
      card.querySelectorAll('button').forEach(b => b.disabled = false);
    });
    get('feedback').textContent = 'Select a phrase below each excerpt.';
    get('finish').hidden = true;
    update();
    cards[0].querySelector('button').focus();
  };
})();

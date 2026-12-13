(() => {
  'use strict';

  const views = {
    lawyer: ['The lawyer', 'He is an expert in the Law of Moses. His question is serious: a command to love your neighbor needs to know who that is. Leviticus 19:18 speaks first of “your people,” while 19:34 says to love the foreigner living among you too.', 'What answer do you think he hoped to hear?'],
    man: ['The wounded man', 'He cannot choose his rescuer. He hears footsteps, then hears them move away. The person who finally kneels beside him may be someone he was raised to avoid.', 'Would you find it harder to give help or to receive it from an enemy?'],
    priest: ['The priest', 'He serves in the Temple. He may be thinking about purity, safety, or where he has to be. The story reports only what he does: he sees, and he crosses to the other side.', 'What good reason can become an excuse?'],
    levite: ['The Levite', 'Levites assisted with Temple worship and teaching. He also sees. Someone ahead of him has already walked past, which can make walking past feel normal.', 'How does watching others ignore a need change what we do?'],
    samaritan: ['The Samaritan', 'He is a traveler in unfriendly territory. If he is found beside a beaten man, people may blame him. He has his own plans, and changes them.', 'What did he risk that the others kept safe?'],
    innkeeper: ['The innkeeper', 'A stranger asks him to nurse another stranger and promises to pay later. He is part of the rescue too: helping often takes more than one person.', 'Who else is needed after the first brave moment?']
  };

  const symbols = {
    man: ['The man is Adam,', 'standing for all humanity, wounded and unable to save itself.'],
    city: ['The descent is a fall:', 'from Jerusalem (paradise, or the heavenly city) down to Jericho (the world, or for Augustine our mortal life).'],
    robbers: ['The robbers are the devil', 'or the hostile powers that strip and wound people.'],
    passers: ['The priest and Levite are the Law and the prophets,', 'which see the wound but, in this reading, cannot finally heal it.'],
    samaritan: ['The Samaritan is Christ,', 'an outsider to many, who comes near, binds wounds and carries the helpless.'],
    inn: ['The inn is the Church,', 'where the wounded are cared for while they recover.'],
    return: ['The promised return is Christ’s second coming,', 'when what has been entrusted will be settled.']
  };

  function choose(button, attribute) {
    button.parentElement.querySelectorAll(`[${attribute}]`).forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    choose(button, 'data-view');
    const [heading, body, question] = views[button.dataset.view];
    const prompt = element('p', question);
    prompt.prepend(element('strong', 'Ask: '));
    document.querySelector('#gs-view').replaceChildren(element('h4', heading), element('p', body), prompt);
  }));

  document.querySelectorAll('[data-symbol]').forEach(button => button.addEventListener('click', () => {
    choose(button, 'data-symbol');
    const [lead, rest] = symbols[button.dataset.symbol];
    document.querySelector('#gs-symbol').replaceChildren(element('strong', lead), ' ' + rest);
  }));

  document.querySelectorAll('[data-guess]').forEach(button => button.addEventListener('click', () => {
    choose(button, 'data-guess');
    document.querySelector('#gs-result').textContent = button.dataset.guess === 'hurry'
      ? 'That matches the study: rushed students stopped far less often. Open the results below.'
      : 'Many people guess this. In the study, hurry mattered much more. Open the results below.';
  }));

  document.querySelector('#gs-quiz').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const score = ['q1', 'q2', 'q3'].filter(key => data.get(key) === 'right').length;
    document.querySelector('#gs-quiz-result').textContent = score + ' of 3 correct. ' + (score === 3 ? 'You caught the turn in the question.' : 'Reread the story, then try again.');
  });
})();

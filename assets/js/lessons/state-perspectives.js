(() => {
  const claims = [
    ['Weedon continued treating Osceola after the transfer to South Carolina.', 0,
      'The account follows Weedon from St. Augustine to Fort Moultrie.'],
    ['The capture could have made other families less willing to attend future talks.', 1,
      'A broken truce gives families reason to distrust another invitation. The record does not tell us how every family reacted.'],
    ['Every Seminole leader agreed with Osceola about how to respond to removal.', 2,
      'The account describes different responses. One leader cannot speak for an entire people.'],
    ['Jesup called the meeting and soldiers took the visitors prisoner.', 0,
      'Both actions appear in the account. Notice who could summon a meeting and who controlled the outcome.'],
    ['Treating Osceola proves that Weedon supported the Army’s removal policy.', 2,
      'Medical care tells us what Weedon did. We would need other evidence to establish his political views.']
  ];
  const get = id => document.getElementById('people-' + id);
  const buttons = [...get('choices').querySelectorAll('button')];
  const next = get('next');
  let index = 0, attempts = 0, first = 0;
  function show(){
    attempts = 0;
    get('question').textContent = (index+1)+' of '+claims.length+' · '+claims[index][0];
    get('answer').textContent = '';
    buttons.forEach(b => b.disabled = false);
    next.hidden = true;
  }
  buttons.forEach((button, choice) => {
    button.onclick = () => {
      const [,correct,why] = claims[index];
      attempts++;
      if(choice !== correct){
        get('answer').textContent = [
          'Can you point to a passage that directly confirms the whole claim?',
          'Look for a conclusion that goes beyond the record but has a clue to support it.',
          'Check whether the record gives direct evidence or a clue supporting this claim.'
        ][choice]+' Try again.';
        return;
      }
      if(attempts === 1) first++;
      const last = index === claims.length-1;
      get('answer').textContent = 'Correct. '+why+(last ? ' First try: '+first+' of '+claims.length+'.' : '');
      buttons.forEach(b => b.disabled = true);
      next.textContent = last ? 'Try again' : 'Next claim';
      next.hidden = false;
      next.focus({preventScroll:true});
    };
  });
  next.onclick = () => {
    index = (index+1)%claims.length;
    if(!index) first = 0;
    show();
    get('question').focus({preventScroll:true});
  };
  get('map').onclick = () => {
    document.getElementById('at-state').value = 'FL';
    const range = document.getElementById('at-range');
    range.value = '1837';
    range.dispatchEvent(new Event('input'));
  };
  show();
})();

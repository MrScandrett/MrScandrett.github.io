(() => {
  const el = id => document.getElementById('c-' + id);
  const towns = ['Pensacola', 'Tallahassee', 'St. Augustine'];
  const rounds = [
    ['Choose the meeting place', [
      ['Pensacola', 0, 'Use a western hall. The eastern trip takes six days.'],
      ['Tallahassee', 3, 'Prepare a central hall. Both outer towns travel three days.'],
      ['St. Augustine', 0, 'Use an eastern hall. The western trip takes six days.']
    ]],
    ['Prepare the roads', [
      ['Keep the trails', 0, 'Leave travel times unchanged.'],
      ['Improve the western road', 2, 'Save two days between Pensacola and Tallahassee.'],
      ['Improve the eastern road', 2, 'Save two days between Tallahassee and St. Augustine.']
    ]],
    ['Heavy rain floods the eastern road', [
      ['Wait for the water to fall', 0, 'Keep the two extra days shown above.'],
      ['Hire a ferry', 2, 'Remove the two rain days on the eastern road.'],
      ['Send relay riders', 4, 'Carry every proposal in half the time, rounded up. The speakers stay home.']
    ]]
  ];
  const picks = [];
  let previous = '';
  function render(focus = true) {
    const step = picks.length;
    const [site, road, response] = picks;
    const choices = picks.map((pick, i) => rounds[i][1][pick]);
    const funds = 8 - choices.reduce((sum, choice) => sum + choice[1], 0);
    const west = road === 1 ? 1 : 3;
    const rain = step >= 2 && response !== 1 ? 2 : 0;
    const east = (road === 2 ? 1 : 3) + rain;
    const positions = [0, west, west + east];
    const days = positions.map(x => Math.ceil(Math.abs(x - positions[site]) / (response === 2 ? 2 : 1)));
    const onTime = days.filter(d => d <= 4).length;
    el('round').textContent = step === 3 ? 'Council report' : 'Decision ' + (step + 1) + ' of 3';
    el('funds').textContent = funds + ' of 8 tokens left';
    el('routes').innerHTML = towns.map((name, i) => {
      const d = days[i];
      const label = !step ? ['West','Center','East'][i] : !d ? 'Host' : d + (d === 1 ? ' day' : ' days') + (d > 4 ? ' · late' : ' · on time');
      return '<div><strong>'+name+'</strong><span>'+label+'</span>' +
        (step ? '<div class="c-track"><i style="width:'+d*12.5+'%;background:'+(d>4?'#b74d29':'#21776b')+'"></i></div>' : '') + '</div>';
    }).join('');
    const turn = el('turn');
    const record = choices.map(c => c[0]).join(' → ');
    if(step < 3){
      const [title, options] = rounds[step];
      turn.innerHTML = '<h3>'+title+'</h3><p>'+[
        'Each road takes three days. A trip between the outer towns uses both roads.',
        'Meeting in '+towns[site]+'. '+onTime+' of 3 proposals can arrive on time. Which road needs work?',
        'The eastern leg now takes '+east+' days, including a two-day delay. The western leg takes '+west+'.'
      ][step]+'</p><div class="c-options"></div>';
      options.forEach(([title,cost,detail],i)=>{
        const button = document.createElement('button');
        button.disabled = cost > funds;
        button.innerHTML = '<strong>'+title+'</strong><span>'+detail+'</span><b>'+cost+' tokens'+(button.disabled?' · over budget':'')+'</b>';
        button.onclick = () => { picks.push(i); render(); };
        turn.lastElementChild.append(button);
      });
    } else {
      const report = record+' · '+onTime+'/3 on time · '+funds+' tokens left';
      const late = towns.filter((_,i)=>days[i]>4);
      turn.innerHTML = '<h3>'+onTime+' of 3 proposals arrived on time</h3><p>'+record+'</p><p>'+
        (late.length ? 'Too late to be heard before the decision: '+late.join(' and ')+'.' :
          response===2 ? 'Every proposal arrived, but visiting speakers could not answer questions in person.' :
          'All three towns could speak and answer questions in person.')+'</p>'+
        (previous ? '<p><strong>Last plan</strong> · '+previous+'</p>' : '')+
        '<p><strong>What happened in 1824?</strong> Tallahassee became the territorial capital, roughly midway between Pensacola and St. Augustine. Which trade-off in your plan helps explain that choice?</p>'+
        '<button id="c-replay">Try another plan</button> <a href="#capitol" id="c-visit">Visit the 1824 cabin →</a> · <a href="https://www.floridacapitol.myflorida.com/the_capitol/capitol_history">Read the history</a>';
      el('replay').onclick = () => { previous = report; picks.length = 0; render(); };
      el('visit').onclick = () => document.querySelector('#capitol [data-era="1824"]').click();
    }
    el('undo').disabled = !step;
    el('reset').disabled = !step && !previous;
    if(focus) turn.focus({preventScroll:true});
  }
  el('undo').onclick = () => { picks.pop(); render(); };
  el('reset').onclick = () => { picks.length = 0; previous = ''; render(); };
  render(false);
})();

(() => {
  const get = key => document.getElementById('m-' + key);
  const towns = ['Pensacola', 'St. Augustine'];
  const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const rain = [-1, 0, 1, -1];
  const project = get('project'), toll = get('toll');
  const initial = {coins:6, built:[false,false], totals:[0,0], earnings:0};
  const history = [];
  let last = '';
  const current = () => history.at(-1) || initial;

  function forecast(){
    const before = current(), turn = history.length;
    const road = Number(project.value), fee = Number(toll.value);
    const cost = road < 0 ? 0 : 6;
    const built = before.built.map((done,i) => done || road === i);
    const capacities = built.map((done,i) => (done ? 6 : 3) - (rain[turn] === i ? 2 : 0));
    const willing = [6,5,3][fee];
    const loads = capacities.map(limit => Math.min(willing,limit));
    const total = loads[0] + loads[1];
    const revenue = total * fee;
    const upkeep = Math.min(2,before.coins - cost + revenue);
    return {
      road, fee, built, capacities, loads, cost, revenue, upkeep,
      totals: before.totals.map((n,i) => n + loads[i]),
      coins: before.coins - cost + revenue - upkeep,
      earnings: before.earnings + total * (3 - fee)
    };
  }

  function render(){
    const turn = history.length, now = current(), done = turn === 4;
    get('season').textContent = done ? 'Annual report' : seasons[turn]+' · '+(turn+1)+' of 4';
    get('balance').textContent = 'Treasury · '+now.coins+' coins';
    get('controls').hidden = done;
    get('undo').disabled = !turn;
    get('pass').textContent = done ? 'Compare another plan' : 'Pass budget for '+seasons[turn].toLowerCase();
    towns.forEach((town,i) => {
      const option = project.options[i+1];
      option.disabled = now.built[i] || now.coins < 6;
      option.textContent = (i ? 'East' : 'West')+' road · '+(now.built[i] ? 'upgraded' : '6 coins');
    });
    if(project.selectedOptions[0].disabled) project.value = '-1';
    const plan = done ? now : forecast();
    get('event').textContent = done ? 'Who benefited from your toll policy? Use two numbers from the ledger.' :
      rain[turn] < 0 ? 'Clear roads. Preview a budget before voting.' :
      'Rain on the road from '+towns[rain[turn]]+' removes two spaces this season.';
    get('roads').innerHTML = towns.map((town,i) => {
      const n = now.totals[i], extra = done ? 0 : plan.loads[i];
      const label = done ? (n >= 17 ? 'Goal met' : (17-n)+' short') :
        extra+' loads on '+plan.capacities[i]+' spaces';
      return '<div><strong>'+town+' → Tallahassee</strong><div>'+label+'</div>'+
        '<div class="m-bar"><i style="width:'+100*n/24+'%"></i><b style="width:'+100*extra/24+'%"></b></div>'+
        n+' delivered'+(done ? '' : ' + '+extra+' planned')+' · goal 17</div>';
    }).join('');
    const report = now.totals.join(' / ')+' loads (west / east), '+now.coins+' coins saved, '+now.earnings+' earned by merchants.';
    const success = now.totals.every(n=>n>=17) && now.coins>=6;
    get('preview').textContent = done ? (success ? 'All goals met. ' : 'Goals still open. ')+report :
      'Forecast · '+now.coins+' − '+plan.cost+' construction + '+plan.revenue+' tolls − '+plan.upkeep+' upkeep = '+plan.coins+
      ' coins left. Merchants keep '+(plan.earnings-now.earnings)+' coins this season.';
    get('book').innerHTML = history.map((h,i) => '<li><strong>'+seasons[i]+'</strong> · '+
      ['No upgrade','West upgraded','East upgraded'][h.road+1]+' · toll '+h.fee+' · '+h.loads.join(' / ')+
      ' loads (west / east) · '+h.coins+' coins left</li>').join('');
    get('last').textContent = last ? 'Previous year · '+last : '';
    if(done) get('pass').onclick = () => { last = report; restart(); };
    else get('pass').onclick = () => {
      history.push(forecast());
      project.value = '-1';
      render();
    };
  }
  function restart(){
    history.length = 0;
    project.value = '-1';
    toll.value = '1';
    render();
  }
  project.onchange = toll.onchange = render;
  get('undo').onclick = () => {
    const restored = history.pop();
    project.value = String(restored.road);
    toll.value = String(restored.fee);
    render();
  };
  get('reset').onclick = () => { last = ''; restart(); };
  render();
})();

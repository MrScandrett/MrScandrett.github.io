import {emergency,responseOptions} from './earth-emergencies.mjs';
import {develop,initialSociety,policies,supply} from './earth-civilization.mjs';
import { PRESETS, computeClimate } from './climate-model.mjs';

const events = [
  ['A growing grid', 'New cities need power. Coal plants add 8 ppm CO₂.', {co2:8}],
  ['Amazon drought', 'Fires reduce regional vegetation.', {deforest:5}],
  ['Pipeline rupture', 'A gas leak adds 200 ppb methane.', {ch4:200}],
  ['Freight boom', 'Diesel shipping adds 10 ppm CO₂.', {co2:10}],
  ['Frontier roads', 'New farmland replaces vegetation.', {deforest:6}],
  ['Thawing north', 'Warming soils release 150 ppb methane.', {ch4:150}]
];
const projects = [
  ['Clean power', 3, 'Expand clean generation · −20 ppm scenario adjustment', {co2:-20}],
  ['Restore forests', 2, 'Restore regional vegetation · −4 ppm CO₂', {deforest:-7,co2:-4}],
  ['Capture methane', 1, 'Reduce methane by 180 ppb', {ch4:-180}]
];
const warming = world => Number(computeClimate(world).tempAnomaly.toFixed(2));
export function advance(world, turn, choices, policy, regions) {
  const future = regions.forecast(policy,choices,events[turn][2],projects);
  const society = develop(world,policy,future.stats,future.climate.tempAnomaly);
  return {...world,...society,...future.climateState};
}

export function startCampaign(updateGlobe, inspectRegion, regions) {
  const panel = document.getElementById('council');
  let world, turn, funds, choices, policy;
  const fieldwork = [];
  const protectedSites = new Set();
  let decision, incidentWorld;
  let speed = 1, elapsed = 0, quarter = 0, target = null, running = false;
  const clock = SimKit.loop(dt => {
    elapsed += dt * speed;
    progress(Math.floor(elapsed * 4));
  }, {maxDt:0.25});
  clock.pause();

  function progress(requested) {
    const step = Math.min(decision ? 48 : 24, requested);
    if (step === quarter) return;
    if (step === 48) return finish();
    quarter = step;
    const current = {...(incidentWorld || world)};
    // Interpolate economic targets between decisions. Regional fields advance annually.
    for (const key of Object.keys(initialSociety)) {
      const fraction = incidentWorld ? (quarter-24)/24 : quarter/48;
      current[key] += (target[key] - current[key]) * fraction;
    }
    updateGlobe(current, turn, null, quarter);
    if (quarter===24 && !decision) return respond(current);
    panel.querySelector('progress').value = turn + quarter / 48;
    panel.querySelector('.date').textContent = (2028 + turn*12 + Math.floor(quarter/4)) + ' Q' + (1+quarter%4);
    panel.querySelector('.now-temp').textContent = warming(current).toFixed(2);
    panel.querySelector('.now-loss').textContent = current.deforest.toFixed(1);
  }

  function respond(current) {
    pause();
    elapsed = 6;
    incidentWorld = current;
    const event = emergency(turn);
    const ready = protectedSites.has(event.name);
    const options = responseOptions(event,current,target,warming(current),ready);
    panel.onchange = null;
    panel.innerHTML = `
      <div class="era">${event.year} · EMERGENCY <b>${funds} credits</b></div>
      <h2>${event.title}</h2>
      <p>${event.name} · ${event.story}</p>
      <button class="inspect-region">Locate on 2D Earth ↗</button>
      <p>${ready ? event.asset+' already reduce damage.' : 'Choose a response. Infrastructure also protects this region in future emergencies.'}</p>
      <small>Projected supply in ${event.year+6}. Damage to ${event.system==='water'?'water efficiency':'crop productivity'} carries into later turns.</small>
      ${options.map(o=>`<button data-response="${o.cost}" ${o.cost>funds?'disabled':''}>
        <b>${o.cost} cr</b>${o.name}
        <small>${o.damage}% damage · ${supply(o.after)}</small>
      </button>`).join('')}
      <small>Simulation paused. Local crews are always available.</small>`;
    panel.scrollTop = 0;
    panel.querySelector('[data-response]').focus({preventScroll:true});
    panel.onclick = e => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      if (btn.matches('.inspect-region')) return inspectRegion(event.lat,event.lon);
      const result = options[Number(btn.dataset.response)];
      if (!result || result.cost>funds) return;
      funds -= result.cost;
      if (result.cost===2) protectedSites.add(event.name);
      target = result.after;
      decision = event.year+' '+event.name+' '+event.title+' · '+result.name+' ('+result.damage+'% damage)';
      panel.innerHTML = `
        <div class="era"><span class="date">${event.year} Q1</span> <b>${funds} credits</b></div>
        <progress max="6" value="${turn+0.5}" aria-label="Turns complete"></progress>
        <h2>${result.name}</h2><p>${event.name} · ${result.damage}% damage to ${event.system==='water'?'water efficiency':'crop productivity'}.</p>
        <p>${event.year+6} projection · ${supply(target)}</p>
        <div class="forecast"><span>Warming <strong><span class="now-temp">${warming(current).toFixed(2)}</span>°C</strong></span>
        <span>Forest loss <strong><span class="now-loss">${current.deforest.toFixed(1)}</span>%</strong></span></div>
        ${timeControls(false)}
        <button class="skip-time">Skip to next decision →</button>`;
      panel.onclick = handleTime;
      panel.querySelector('.commit').focus({preventScroll:true});
    };
  }

  function pause() {
    running = false;
    clock.pause();
    if (target && panel.querySelector('.commit')) panel.querySelector('.commit').textContent = 'Resume';
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  function finish() {
    running = false;
    clock.pause();
    world = target;
    target = null;
    elapsed = quarter = 0;
    turn++;
    if (turn < events.length) funds += policy==='factory' ? 5 : 4;
    updateGlobe(world, turn, [policies[policy][0],...choices.map(i => projects[i][0]),...fieldwork,decision]);
    fieldwork.length = 0;
    decision = incidentWorld = null;
    choices = [];
    render();
    panel.scrollTop = 0;
    panel.querySelector('.commit').focus({preventScroll:true});
  }

  function reset() {
    protectedSites.clear();
    fieldwork.length = 0;
    decision = incidentWorld = null;
    world = {...PRESETS.today,...initialSociety};
    turn = 0;
    policy = 'compact';
    funds = 4;
    choices = [];
    updateGlobe(world, turn, []);
    render();
  }
  function timeControls(done) {
    return `      <div class="time-controls">
        <button class="commit">${done?'Play again':(decision?'Resume':'Run to '+(2034+12*turn))}</button>
        ${done?'':[1,4,12].map(rate => `<button data-rate="${rate}" aria-pressed="${rate===speed}" aria-label="${rate} years per second">${rate}×</button>`).join('')}
      </div>
`;
  }
  function handleTime(e) {
    const button = e.target.closest('button');
    if (!button) return;
      if (button.dataset.rate) {
        speed = Number(button.dataset.rate);
        panel.querySelectorAll('[data-rate]').forEach(el => el.setAttribute('aria-pressed',String(el === button)));
        return;
      }
      if (button.matches('.skip-time') && target) return progress(48);
    if (!button.matches('.commit')) return;
    if (running) return pause();
    running = true;
    button.textContent = 'Pause';
    clock.resume();
  }
  function render() {
    const done = turn === events.length;
    const left = funds - choices.reduce((sum,i) => sum + projects[i][1], 0);
    const next = done ? world : advance(world,turn,choices,policy,regions);
    const temp = warming(next);
    const win = temp <= 1.5 && next.deforest <= 25 && next.food >= 100 && next.water >= 100;
    const [title, story] = events[turn] || [
      win ? 'A safer future' : 'A fragile future',
      (temp > 1.5 ? 'Try replacing coal earlier or capturing more methane. ' : 'Warming target met. ') +
      (next.deforest > 25 ? 'Fund more forest restoration.' : 'Forest target met.') +
      (next.water<100?' Water shortfall. Reuse water before expanding farms.':'') +
      (next.food<100?' Food shortfall. '+(next.water<100?'Restore irrigation supplies.':'Expand farms earlier.'):'')
    ];
    panel.innerHTML = `
      <div class="era"><span class="date">${2028+12*turn} Q1</span> · ${done ? 'FINAL REPORT' : 'TURN '+(turn+1)+' / 6'} <b>${left} credits</b></div>
      <progress max="6" value="${turn}" aria-label="Turns complete"></progress>
      <h2>${title}</h2><p>${story}</p>
      ${done?`<p>Infrastructure upgraded in ${protectedSites.size} of 3 regions. See Logbook for each response.</p>`:
        `<div class="hazard-watch">${2034+12*turn} · ${emergency(turn).name} · ${emergency(turn).title}
        <small>${protectedSites.has(emergency(turn).name)?'Protected · Relief costs 1 credit.':'Reserve 1 credit for relief or 2 for infrastructure.'}</small></div>`}
      <p>2100 goals · ≤1.50°C warming · ≤25% forest loss · Meet food and water demand.</p>
      ${done?'':`<label>Development <select id="policy">${Object.entries(policies).map(([key,[name]])=>`<option value="${key}" ${key===policy?'selected':''}>${name}</option>`).join('')}</select></label>
      <small>${policy==='factory' && turn===5?'More fuel use. No further funding rounds.':policies[policy][1]}</small>`}
      <div class="supply ${next.food<100 || next.water<100?'shortage':''}" aria-live="polite">${done?'2100':'Before damage'} · ${supply(next)}</div>
      ${done ? '' : projects.map(([name,cost,detail],i) => `
        <button data-id="${i}" aria-pressed="${choices.includes(i)}" ${!choices.includes(i) && cost>left?'disabled':''}>
          <b>${cost} cr</b>${choices.includes(i)?'✓ ':''}${name}<small>${detail}</small>
        </button>`).join('')}
      <div class="forecast" aria-live="polite">
        <span>Warming <strong class="${temp>1.5?'over':''}"><span class="now-temp">${warming(world).toFixed(2)}</span> → ${temp.toFixed(2)}°C</strong></span>
        <span>Forest loss <strong class="${next.deforest>25?'over':''}"><span class="now-loss">${world.deforest.toFixed(1)}</span> → ${next.deforest.toFixed(1)}%</strong></span>
      </div>
      ${timeControls(done)}
      ${done?'':'<button class="skip-time" hidden>Skip to next decision →</button><small>1× = 1 year per second. Projects lock when you run. Time stops at each decision.</small>'}
      <small>${done?'': 'Save unused credits. Base income is 4 per turn. '}Scenario estimates. Fossil energy raises CO₂. Water shortages reduce harvests.</small>`;
    panel.onchange = e => {
      if (target || e.target.id !== 'policy') return;
      policy = e.target.value;
      render();
      panel.querySelector('#policy').focus({preventScroll:true});
    };
    panel.onclick = e => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      if (button.dataset.rate || (target && button.matches('.skip-time,.commit'))) return handleTime(e);
      if (button.matches('.commit')) {
        if (done) return reset();
        if (running) return pause();
        if (!target) {
          target = next;
          pause.onLock?.();
          panel.querySelector('#policy').disabled = true;
          funds = left;
          panel.querySelectorAll('[data-id]').forEach(el => el.disabled = true);
          panel.querySelector('.skip-time').hidden = false;
        }
        return handleTime(e);
      }
      if (!target && button.dataset.id !== undefined) {
        const id = Number(button.dataset.id);
        choices = choices.includes(id) ? choices.filter(i => i !== id) : [...choices,id];
      }
      render();
      panel.querySelector('[data-id="'+button.dataset.id+'"]')?.focus({preventScroll:true});
    };
  }
  pause.canDeploy = () => !target && turn<events.length;
  pause.commitSite = label => {
    fieldwork.push(label);
    const g=regions.current;
    Object.assign(world,g.climateState,{clean:g.stats.cleanShare});
    updateGlobe(world,turn,null,0);
    render();
  };
  reset();
  return pause;
}

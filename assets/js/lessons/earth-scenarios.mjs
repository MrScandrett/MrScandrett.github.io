import {PRESETS, computeClimate, clamp} from './climate-model.mjs';

import {SCENARIOS,stepWorld,setSandboxParam} from './gaia-engine.mjs';

export const isTimeline = id => Object.hasOwn(SCENARIOS,id);
export const scenarios = {
  campaign:['2100 campaign','Six decisions, regional emergencies and a limited budget.'],
  ...Object.fromEntries(Object.entries(SCENARIOS).map(([id,s])=>[id,[s.name,s.subtitle]])),
  today:['Free play','Start with modern conditions. Change the climate and watch habitats respond.',PRESETS.today],
  iceage:['Ice Age','Explore a colder Earth. Try raising CO₂ while keeping sunlight fixed.',PRESETS.iceage],
  preindustrial:['Preindustrial Earth','Double CO₂ from 280 to 560 ppm and compare warming with the baseline.',PRESETS.preindustrial],
  dim:['Faint Sun','Can greenhouse gases offset a 3% reduction in sunlight?',{...PRESETS.preindustrial,solar:97}],
  greenhouse:['Greenhouse Earth','Start with high methane and little ice. Try to reverse the warming.',{...PRESETS.bau,ice:5}],
  volcanic:['Volcanic winter','Watch a heavy aerosol veil thin out, then trigger a second eruption.',{...PRESETS.preindustrial,aerosols:100}]
};

export function scenarioPicker() {
  const key = new URLSearchParams(location.search).get('world');
  const active = Object.hasOwn(scenarios,key) ? key : 'campaign';
  const dialog = document.getElementById('world-picker');
  dialog.querySelector('.world-list').innerHTML = Object.entries(scenarios).map(([id,[name,summary]])=>
    `<a href="?world=${id}" ${id===active?'aria-current="true"':''}><strong>${name}${id===active?' · Restart':''}</strong><span>${summary}</span></a>`).join('');
  return active;
}

const controls = [
  ['co2','CO₂',180,700,1,' ppm'], ['ch4','Methane',350,4000,1,' ppb'],
  ['solar','Sunlight',95,105,0.1,'%'], ['ice','Ice index',0,100,1,'%'],
  ['deforest','Forest loss',0,100,1,'%'], ['ocean','Ocean heat uptake',0,100,1,'%'],
  ['aerosols','Volcanic haze',0,100,1,'%']
];

export function startSandbox(id,update) {
  const [name,summary,preset] = scenarios[id];
  const panel = document.getElementById('council');
  const world = {...preset,sandbox:true};
  const initial = computeClimate(world).tempAnomaly;
  let tick=0, elapsed=0, running=false;
  const changes = new Map();
  panel.innerHTML = `
    <div class="era">SANDBOX <b id="sim-date"></b></div>
    <h2>${name}</h2><p>${summary}</p>
    <div id="world-delta"></div>
    <div class="world-clock"><button class="commit">Run</button><button id="one-year">+1 year</button>
    <select aria-label="Years per second" id="world-rate"><option value="1">1×</option><option value="4">4×</option><option value="12">12×</option></select></div>
    ${controls.map(([key,label,min,max,step])=>`<label class="world-param">${label}<b id="read-${key}"></b>
    <input type="range" data-world="${key}" min="${min}" max="${max}" step="${step}"></label>`).join('')}
    <button id="erupt">Trigger eruption</button>
    <small>1× advances one year per second. Haze fades and ice responds to warming. Other sliders hold their settings. Logbook keeps the latest 100 annual entries. All worlds use modern geography and simplified climate assumptions.</small>`;
  const find = selector => panel.querySelector(selector);
  const run = find('.commit');
  const rate = find('#world-rate');
  const inputs = [...panel.querySelectorAll('[data-world]')];

  function refresh(entry=null) {
    const temp = computeClimate(world).tempAnomaly;
    const signed = v => (v>=0?'+':'')+v.toFixed(2)+'°C';
    find('#world-delta').textContent = signed(temp)+' vs. preindustrial · '+signed(temp-initial)+' since start';
    find('#sim-date').textContent = 'Year '+Math.floor(tick/4)+' · Q'+(tick%4+1);
    inputs.forEach((input,i)=>{
      const [key,,,,step,unit] = controls[i];
      input.value = world[key];
      const text = world[key].toFixed(step===0.1?1:0)+unit;
      find('#read-'+key).textContent = text;
      input.setAttribute('aria-valuetext',text);
    });
    update({...world},Math.floor(tick/4),entry,tick%4);
  }
  function advance(count) {
    for(let i=0;i<count;i++) {
      tick++;
      world.aerosols *= 0.84;
      world.ice = clamp(world.ice-computeClimate(world).tempAnomaly*0.1,0,100);
      if(tick%4===0) {
        refresh(changes.size ? [...changes.values()] : ['No intervention']);
        changes.clear();
      }
    }
    if(tick%4) refresh();
  }
  const clock = SimKit.loop(dt=>{
    elapsed += dt*4*Number(rate.value);
    const count = Math.floor(elapsed);
    elapsed -= count;
    if(count) advance(count);
  },{maxDt:0.25});
  function pause() {
    running=false;
    clock.pause();
    run.textContent='Run';
  }
  pause();
  run.onclick=()=>{
    if(running) return pause();
    running=true;
    run.textContent='Pause';
    clock.resume();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  find('#one-year').onclick=()=>{pause();advance(4);};
  inputs.forEach((input,i)=>input.oninput=()=>{
    const [key,label,,,,unit] = controls[i];
    world[key]=Number(input.value);
    changes.set(key,label+' '+input.value+unit);
    refresh();
  });
  find('#erupt').onclick=()=>{
    world.aerosols=100;
    changes.set('aerosols','Eruption');
    refresh();
  };
  pause.canDeploy = () => true;
  pause.commitSite = (label,regions) => {
    pause();
    Object.assign(world,regions.current.climateState);
    changes.set(label,label);
    refresh();
  };
  refresh([name]);
  return pause;
}

// Long campaigns advance the same regional world used for probes, maps and tools.
export function startTimeline(id,update,regions) {
  const cfg=SCENARIOS[id];
  const panel=document.getElementById('council');
  const free=id==='sandbox';
  panel.innerHTML=`
    <div class="era">YEAR <b id="sim-date"></b></div>
    <h2>${cfg.name.split(' · ')[1]}</h2>
    <div class="world-clock"><button class="commit">Run</button><button id="one-year">+1 year</button>
    <select aria-label="Years per second" id="world-rate"><option value="1">1×</option><option value="5">5×</option><option value="10">10×</option></select></div>
    <p id="timeline-stats"></p>
    <p id="timeline-alert" role="status"></p>
    <small>${free?'Unlimited regional energy. Moving a slider holds that parameter.':'Reach 2150 with health at least 55% and warming below +2.5°C. Pause to plan projects.'} Modern geography · simulated scenarios.</small>
    ${free?controls.map(([key,label,min,max,step])=>`<label class="world-param">${label}<b></b>
      <input type="range" data-world="${key}" min="${min}" max="${max}" step="${step}"></label>`).join(''):''}`;
  const find=s=>panel.querySelector(s);
  const run=find('.commit'), next=find('#one-year'), rate=find('#world-rate');
  let timer=null;
  const projects=[];
  function pause() {
    clearInterval(timer);
    timer=null;
    run.textContent=regions.current?.outcome ? 'Play again' : 'Run';
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  function render(entry=null, reset=false) {
    const elapsed=reset || !regions.current?.timeline ? 0 : regions.current.year-cfg.startYear;
    update({timeline:id},elapsed,entry);
    const g=regions.current, s=g.stats;
    find('#sim-date').textContent=Math.round(g.year);
    find('#timeline-stats').textContent=`Health ${Math.round(s.gaiaHealth)}% · ${s.populationB.toFixed(2)} billion · Biodiversity ${Math.round(s.biodiversity)}% · Clean energy ${Math.round(s.cleanShare)}% · Technology ${Math.round(g.techLevel)}%`;
    find('#timeline-alert').textContent=g.outcomeReason || g.alerts[0]?.text || cfg.subtitle;
    panel.querySelectorAll('[data-world]').forEach((input,i)=>{
      const value=g.climateState[input.dataset.world];
      input.value=value;
      const text=value.toFixed(controls[i][4]===0.1?1:0)+controls[i][5];
      input.previousElementSibling.textContent=text;
      input.setAttribute('aria-valuetext',text);
    });
    if(g.outcome) {
      pause();
      next.disabled=true;
      run.disabled=false;
      run.textContent='Play again';
    }
  }
  function advance() {
    if (document.hidden) return;
    for(let quarter=0;quarter<4;quarter++) stepWorld(regions.current,0.25);
    render(projects.length ? projects.splice(0) : ['Monitoring']);
  }
  function play() {
    pause();
    run.textContent='Pause';
    timer=setInterval(advance,1000/Number(rate.value));
  }
  run.onclick=()=>{
    if (regions.current.outcome) {
      projects.length=0;
      next.disabled=false;
      run.textContent='Run';
      return render([],true);
    }
    return timer===null?play():pause();
  };
  next.onclick=()=>{pause();advance();};
  rate.onchange=()=>{if(timer!==null) play();};
  panel.querySelectorAll('[data-world]').forEach(input=>input.oninput=()=>{
    setSandboxParam(regions.current,input.dataset.world,input.value);
    render();
  });
  pause.canDeploy=()=>!regions.current.outcome;
  pause.commitSite=label=>{projects.push(label);render();};
  render([]);
  return pause;
}

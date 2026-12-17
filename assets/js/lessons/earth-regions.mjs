import {createWorld,stepWorld,buildLandMaskFromPixels,updateTileClimatesAndBiomes,
  probeTile,lonLatToTile,idx,N,clamp,applyTool,TOOLS,interventionArea} from './gaia-engine.mjs';
import {computeClimate,computeEnergyBudget,evaluateTippingPoints} from './climate-model.mjs';

function sync(world) {
  const s = world.climateState;
  world.climate = computeClimate(s);
  world.energyBudget = computeEnergyBudget(s,world.climate);
  world.tippingPoints = evaluateTippingPoints(s,world.climate);
  updateTileClimatesAndBiomes(world,0,true);
}

export function createRegions(pixels) {
  const mask = buildLandMaskFromPixels(pixels,720,360);
  let active, years;
  const deployed = new Set();
  const tools = ['forest','sanctuary','soil','cleantech','remediate'];
  function preview(id,lat,lon) {
    const tool=TOOLS[id];
    if (!tools.includes(id) || !Number.isFinite(lat) || !Number.isFinite(lon))
      return {error:'Select a location on the map.'};
    const {tx,ty}=lonLatToTile(lon,lat);
    const center=idx(tx,ty);
    if (active.timeline) {
      if (!active.unlimitedOmega && active.omega < tool.cost) return {error:'Advance time to recharge regional energy.'};
      return {tx,ty,tool,cells:interventionArea(tool,tx,ty)};
    }
    const key=[active.year,center,id].join('/');
    const valid = i=>id==='remediate' || (active.isLand[i] && !active.flooded[i]);
    if (!valid(center)) return {error:'Choose unflooded land for this project.'};
    if (id==='sanctuary' && active.sanctuary[center]) return {error:'This site is already protected.'};
    if (deployed.has(key)) return {error:'Already applied here this year.'};
    const cells=interventionArea(tool,tx,ty).filter(a=>valid(a.i));
    if (!active.unlimitedOmega && active.omega<tool.cost) return {error:'Insufficient regional energy. Advance time to recharge.'};
    return {tx,ty,key,cells,tool};
  }
  function intervene(id,lat,lon) {
    const plan=preview(id,lat,lon);
    if(plan.error) return plan;
    const {tx,ty,key,tool,cells}=plan;
    const g=structuredClone(active);
    const result=applyTool(g,id,tx,ty);
    if(!result.ok) return {error:result.message};
    if (active.timeline) {
      active=g;
      return {name:tool.name,summary:result.message,cost:g.unlimitedOmega?0:tool.cost,after:probe(lat,lon)};
    }
    let gain=0, changed=0;
    for(const {i} of cells) {
      gain+=g.veg[i]-active.veg[i];
      if(['veg','life','pollution','resources','sanctuary','cleanTech','fire'].some(k=>g[k][i]!==active[k][i])) changed++;
    }
    if(!changed) return {error:'No improvement possible here. Choose another region.'};
    if(id==='forest') g.climateState.co2=clamp(active.climateState.co2-gain*0.45,180,700);
    g.climateState.deforest=clamp(active.climateState.deforest-100*gain/g.baseVegSum,0,100);
    const metrics = {veg:'Vegetation',life:'Wildlife',resources:'Resources',pollution:'Pollution',
      cleanTech:'Clean power',sanctuary:'Protected area',fire:'Fire intensity'};
    const average = (world,k) => cells.reduce((sum,c)=>sum+world[k][c.i],0)*100/cells.length;
    const impacts = Object.entries(metrics).map(([key,label])=>({
      label,before:average(active,key),after:average(g,key)
    })).sort((a,b)=>Math.abs(b.after-b.before)-Math.abs(a.after-a.before));
    const impact=impacts[0];
    const summary=impact.label+' avg. '+impact.before.toFixed(1)+'% → '+impact.after.toFixed(1)+'%';
    sync(g);
    active=g;
    deployed.add(key);
    years=[active];
    return {name:tool.name,changed,summary,cost:g.unlimitedOmega?0:tool.cost,after:probe(lat,lon)};
  }

  function reset(state) {
    deployed.clear();
    if (state.timeline) {
      active=createWorld({scenario:state.timeline,landMask:mask.slice()});
      active.timeline=state.timeline;
      tools.splice(0,tools.length,...Object.keys(TOOLS).filter(id=>id!=='inspect'));
      years=[active];
      return;
    }
    active = createWorld({scenario:state.sandbox?'sandbox':'crisis',landMask:mask.slice()});
    // Mother Earth owns the campaign ending and budget.
    active.scenario = 'sandbox';
    active.year = state.sandbox ? 0 : 2028;
    active.history = [];
    active.alerts = [];
    active.sandboxOverrides = {deforest:true};
    const ratio = state.sandbox ? 0 : state.people/Math.max(0.001,active.stats.populationB);
    for(let i=0;i<N;i++) {
      active.pop[i] *= ratio;
      if (state.sandbox) {
        active.pollution[i] = 0;
        active.veg[i] = active.baseVeg[i]*(1-state.deforest/100);
      }
    }
    for(const k of Object.keys(active.climateState)) active.climateState[k] = state[k];
    sync(active);
    years = [active];
  }

  // Forecast on an isolated branch. Playback and skip both consume these exact
  // annual snapshots; previewing another policy never advances the live planet.
  function forecast(policy,choices,event,projects) {
    years = [active];
    const g = structuredClone(active);
    const effects = {co2:0,ch4:0,deforest:0};
    for(const effect of [event,...choices.map(i=>projects[i][3])]) {
      for(const key of Object.keys(effect)) effects[key]+=effect[key];
    }
    // Scenario coefficients convert regional fuel intensity to annual ppm.
    g.emissionScale = {factory:0.021,compact:0.016,reuse:0.019,farming:0.018}[policy];
    g.clearingScale = policy==='farming'?1.6:policy==='compact'?0.65:1;
    if(choices.includes(0)) g.globalCleanFloor = Math.min(0.95,g.stats.cleanShare/100+0.14);
    const cs = g.climateState;
    const vegStart = g.veg.reduce((a,b)=>a+b,0);
    const lossStart = cs.deforest;
    for(let year=1;year<=12;year++) {
      cs.co2 = clamp(cs.co2+effects.co2/12,180,700);
      cs.ch4 = clamp(cs.ch4+effects.ch4/12,350,4000);
      for(let i=0;i<N;i++) {
        if(!g.isLand[i] || g.flooded[i]) continue;
        const shift = (effects.deforest+(policy==='farming'?3:0))/1200;
        if(g.sanctuary[i] && shift>0) continue;
        g.veg[i] = clamp(g.veg[i]-shift*g.baseVeg[i],0,1);
      }
      stepWorld(g,1);
      const vegNow = g.veg.reduce((a,b)=>a+b,0);
      cs.deforest = clamp(lossStart+100*(vegStart-vegNow)/g.baseVegSum,0,100);
      sync(g);
      years.push(structuredClone(g));
    }
    return years[12];
  }

  function sandbox(state,advance) {
    const cs = active.climateState;
    const change = (cs.deforest-state.deforest)/100;
    if(change) for(let i=0;i<N;i++) active.veg[i]=clamp(active.veg[i]+active.baseVeg[i]*change,0,1);
    for(const k of Object.keys(cs)) {
      cs[k]=state[k];
      active.sandboxOverrides[k]=true;
    }
    sync(active);
    if(advance) stepWorld(active,1);
  }

  function select(index) {
    active = years[index];
    return active;
  }
  function rainfall(lat,lon) {
    const {tx,ty} = lonLatToTile(lon,lat);
    return active.rain[idx(tx,ty)];
  }
  function probe(lat,lon) {
    const {tx,ty}=lonLatToTile(lon,lat);
    return probeTile(active,tx,ty);
  }
  return {tools,preview,intervene,reset,forecast,sandbox,select,probe,rainfall,get current(){return active;}};
}

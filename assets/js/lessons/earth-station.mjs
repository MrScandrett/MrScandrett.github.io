import {createSurface,surfaceKeys} from './earth-surface.mjs';
import {idx,BIOMES,TOOLS,tileLonLat} from './gaia-engine.mjs';
import {createRegions} from './earth-regions.mjs';
import {trends} from './earth-observatory.mjs';
import {initialSociety,supply} from './earth-civilization.mjs';
import {biosphere,colors} from './earth-biosphere.mjs';
import {createCutaway} from './earth-cutaway.mjs';
import {circulation,describeFlow,paintField} from './earth-circulation.mjs';
import {computeLocalProbe, clamp} from './climate-model.mjs';

export function createStation(pin) {
  const get = id => document.getElementById(id);
  const globe = get('globe-outer'), atlas = get('atlas'), log = get('log');
  const map = get('atlas-map'), layer = get('map-layer');
  const surface = createSurface();
  const ctx = map.getContext('2d');
  const mask = EarthEngine.landCanvas(720,360,{land:'#ffffff',ocean:'#000000'});
  const pixels = mask.getContext('2d').getImageData(0,0,720,360).data;
  const land = (x,y) => pixels[4*(y*720+x)] > 128;
  const flow = get('flow-layer'), overlay = get('flow-canvas');
  const field = overlay.getContext('2d');
  let season = 0;
  function sample(a,b,l) {
    const field = circulation(a,b,l,season,state,climate);
    // Modulate seasonal rainfall by regional moisture, including transpiration.
    if(l) field.rain *= 0.5 + regions.rainfall(a,b);
    return field;
  }
  const isLand = (a,b) => {
    const {u,v} = EarthEngine.lonLatToUV(b,a);
    return land(Math.min(719,Math.floor(u*720)),Math.min(359,Math.floor(v*360)));
  };
  const regions = createRegions(pixels);
  const life = biosphere(isLand);
  get('life-colors').innerHTML = Object.entries(colors).map(([name,color]) =>
    `<span style="--swatch:${color}">${name}</span>`).join('');
  function lifePanel() {
    const people = get('people-panel');
    people.hidden = flow.value !== 'people' || get('flow-bar').hidden;
    if (!people.hidden) {
      const s = {...initialSociety,...state};
      get('people-metrics').textContent = state.timeline
        ? s.people.toFixed(2)+' billion · '+Math.round(s.clean)+'% clean power'
        : s.people.toFixed(2)+' billion · '+Math.round(s.urban)+'% urban · '+supply(s)+
        ' · Farm area '+Math.round(s.farms)+' · Industry '+Math.round(s.industry)+' · Energy '+Math.round(s.energy)+' ('+Math.round(s.clean)+'% clean)';
      const tile = regions.probe(lat,lon);
      get('people-site').textContent = tile.biomeName+' · '+tile.popMillions+' million residents · Resources '+tile.resourcesPct+'% · Pollution '+tile.pollutionPct+'%';
    }
    const panel = get('life-panel');
    panel.hidden = flow.value !== 'life' || get('flow-bar').hidden;
    if(panel.hidden) return;
    const {forests,total,losses,returns} = life.stats();
    get('life-site').textContent = life.describe(lat,lon);
    get('life-totals').textContent = 'Biodiversity '+Math.round(regions.current.stats.biodiversity)+'% · '+forests+' forest sites of '+total+' · '+losses+' local extinctions · '+returns+' recolonizations';
  }
  const legends = {
    people:'Simulated land use · Probe a settlement',
    life:'Annual habitat model · Probe land to track wildlife',
    none:'Seasonal model · Select an overlay',
    wind:'Wind direction · Longer arrows show stronger winds',
    rain:'Precipitation in mm/day · Gold <1 · Cyan 1–4 · Blue ≥4',
    current:'Surface drift · Longer arrows show stronger currents'
  };
  function legend() {
    get('flow-key').textContent = ['Jan–Mar','Apr–Jun','Jul–Sep','Oct–Dec'][season]+' · '+(flow.value==='none'?surfaceKeys[layer.value]:legends[flow.value]);
  }
  function reading(a,b) {
    const l = isLand(a,b);
    const tile = regions.probe(a,b);
    const delta = surface.change(idx(tile.tx,tile.ty));
    const detail = {
      day:'Vegetation '+tile.vegPct+'% · Pollution '+tile.pollutionPct+'%',
      change:'Vegetation '+tile.vegPct+'% ('+(delta>0?'+':'')+delta+' points)',
      pollution:'Pollution index '+tile.pollutionPct+'%',
      hazards:tile.flooded?'Flooded':tile.fire?'Active fire':'No active hazard'
    }[layer.value];
    return (tile.sanctuary?'Protected sanctuary · ':'')+(detail?detail+' · ':'')+tile.biomeName+' · '+tile.localTempC.toFixed(1)+'°C · Wildlife '+tile.wildlifePct+'% · '+describeFlow(sample(a,b,l),l);
  }
  const tool = get('site-tool'), apply = get('site-apply'), status = get('site-status');
  let controller, selected=false, footprint=[], receipt='';
  const metrics = {
    forest:['Vegetation','vegPct'], soil:['Resources','resourcesPct'],
    sanctuary:['Wildlife','wildlifePct'], cleantech:['Clean power','cleanPct'],
    remediate:['Pollution','pollutionPct']
  };
  const siteName = () => Math.abs(lat).toFixed(1)+(lat<0?'°S':'°N')+' '+Math.abs(lon).toFixed(1)+(lon<0?'°W':'°E');
  function preview() {
    if(!controller) return;
    const g=regions.current;
    get('site-energy').textContent = g.unlimitedOmega?'Unlimited Ω':Math.floor(g.omega)+' Ω';
    const id=tool.value;
    const plan = !controller.canDeploy() ? {error:'Projects unlock at the next planning round.'}
      : !id && g.timeline ? {error:'Choose a tool, select a site on Earth and apply it. Ω is regional energy.'}
      : !id ? {error:'Regional energy (Ω) is separate from credits. Select a project.'}
      : !selected ? {error:'Click Earth or use the 2D map arrow keys to choose a site.'}
      : regions.preview(id,lat,lon);
    footprint = plan.cells || [];
    apply.disabled = !!plan.error;
    const tile=selected && regions.probe(lat,lon);
    status.textContent = receipt || plan.error || (g.timeline ? siteName()+' · '+tile.biomeName+' · '+TOOLS[id].desc : (siteName()+' · '+tile.biomeName+' · '+footprint.length+
      ' regional samples · '+metrics[id][0]+' '+tile[metrics[id][1]]+'%'));
    lastLayer=null;
    if(!footprint.length) field.clearRect(0,0,overlay.width,overlay.height);
  }
  function paintSites(context,project,size) {
    if(!footprint.length) return;
    context.save();
    context.lineWidth=1.5;
    context.strokeStyle='#e0fff4';
    context.fillStyle='#00bd9e88';
    for(const cell of footprint) {
      const point=tileLonLat(cell.tx,cell.ty);
      const p=project(point.lat,point.lon);
      if(!p) continue;
      context.beginPath();
      context.arc(p.x,p.y,size,0,Math.PI*2);
      context.fill();
      context.stroke();
    }
    context.restore();
  }
  function clearSite() {
    selected=false;
    receipt='';
    preview();
  }
  function bindFieldwork(game) {
    controller=game;
    for(const id of regions.tools) {
      const option=document.createElement('option');
      option.value=id;
      option.textContent=TOOLS[id].name+(regions.current.unlimitedOmega?'':' · '+TOOLS[id].cost+' Ω');
      option.title=TOOLS[id].desc;
      tool.append(option);
    }
    controller.onLock=()=>{receipt='';preview();draw();};
    tool.onchange=()=>{receipt='';preview();draw();};
    apply.onclick=()=>{
      if(!selected || !tool.value || !controller.canDeploy() || apply.disabled) return;
      const id=tool.value;
      const result=regions.intervene(id,lat,lon);
      if(result.error) {status.textContent=result.error;return;}
      receipt=regions.current.timeline ? result.summary : result.name+' · '+result.changed+' regions · '+result.summary;
      const label=result.name+' at '+siteName()+' ('+result.cost+' Ω)';
      life.refresh(regions.current);
      controller.commitSite(label,regions);
      preview();
      draw();
    };
    preview();
  }
  let lastMatrix, lastState, lastLayer;
  function renderGlobe(project,width,height,matrix) {
    if ((flow.value==='none' && !footprint.length) || !width || !height) return;
    const resized = overlay.width!==width || overlay.height!==height;
    if (!resized && matrix && lastState===state && lastLayer===flow.value &&
        matrix.every((n,i)=>n===lastMatrix?.[i])) return;
    lastMatrix = matrix?.slice();
    lastState = state;
    lastLayer = flow.value;
    if (resized) {
      overlay.width = width;
      overlay.height = height;
    }
    field.clearRect(0,0,width,height);
    if (['people','life'].includes(flow.value)) life.paint(field,project,clamp(width/210,1.5,4),flow.value==='people');
    else if(flow.value!=='none') paintField(field,flow.value,project,isLand,sample,clamp(width/55,7,16));
    paintSites(field,project,clamp(width/180,2,6));
  }
  const satellite = new Image();
  const night = new Image();
  night.onload = draw;
  night.onerror = draw;
  const history = [];
  let state, climate, lat = 28.5, lon = -81.4;
  function probe(lat,lon) {
    const tile = regions.probe(lat,lon);
    const isLand = !!regions.current.isLand[idx(tile.tx,tile.ty)] && !tile.flooded;
    const p = computeLocalProbe({lat,lon,isLand,state,climate});
    p.isIceCovered = tile.biomeId===BIOMES.POLAR_ICE || tile.biomeId===BIOMES.SEA_ICE;
    p.surfaceType = tile.biomeName;
    p.localAlbedo = p.isIceCovered ? (isLand?0.78:0.62) : (isLand?0.22+state.deforest*0.0006:0.07);
    return p;
  }

  function locate(latitude,longitude,pick=true) {
    if(pick) { selected=true; receipt=''; }
    lat = latitude;
    lon = longitude;
    if(pick) preview();
    lifePanel();
    const {u,v} = EarthEngine.lonLatToUV(lon,lat);
    const p = probe(lat,lon);
    get('sensor').style.left = u*100+'%';
    get('sensor').style.top = v*100+'%';
    get('map-reading').textContent = [p.regionName,
      Math.abs(lat).toFixed(1)+'°'+(lat<0?'S':'N'),Math.abs(lon).toFixed(1)+'°'+(lon<0?'W':'E'),
      (p.localAnomaly>=0?'+':'')+p.localAnomaly.toFixed(2)+'°C',Math.round(p.localAlbedo*100)+'% reflected',reading(lat,lon)].join(' · ');
  }

  function draw() {
    if (atlas.hidden || !state) return;
    const dark = layer.value === 'night';
    const source = dark ? night : satellite;
    ctx.drawImage(source.naturalWidth ? source : mask,0,0,1440,720);
    ctx.drawImage(surface.canvas,0,0,1440,720);
    ctx.fillStyle = '#c3ffff24';
    for(let x=0;x<1440;x+=120) ctx.fillRect(x,0,1,720);
    for(let y=0;y<720;y+=120) ctx.fillRect(0,y,1440,1);
    if (['people','life'].includes(flow.value)) {
      life.paint(ctx,(a,b)=>({x:(b+180)*4,y:(90-a)*4}),5,flow.value==='people');
    } else if (flow.value !== 'none') {
      paintField(ctx,flow.value,(a,b)=>({x:(b+180)*4,y:(90-a)*4}),isLand,sample,21);
    }
    get('map-key').textContent = dark && !night.naturalWidth ? 'Loading night imagery · Land mask shown' :
      '30° grid · Polar areas enlarged · '+(flow.value==='none'?'3° regional estimates':surfaceKeys[layer.value]);
    paintSites(ctx,(a,b)=>({x:(b+180)*4,y:(90-a)*4}),5);
    locate(lat,lon,false);
  }
  satellite.onload = draw;
  satellite.src = EarthEngine.textures.day;
  layer.onchange = () => {
    surface.update(regions.current,layer.value);
    legend();
    if (layer.value==='night' && !night.src) night.src = EarthEngine.textures.night;
    draw();
  };
  flow.onchange = () => {
    lastLayer = null;
    globe.classList.toggle('field-active',flow.value !== 'none');
    field.clearRect(0,0,overlay.width,overlay.height);
    legend();
    lifePanel();
    draw();
  };
  map.onclick = e => {
    const r = map.getBoundingClientRect();
    locate(90-180*(e.clientY-r.top)/r.height,360*(e.clientX-r.left)/r.width-180);
    pin(lat,lon);
    draw();
  };
  map.onkeydown = e => {
    const delta = {ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,0],ArrowDown:[-1,0]}[e.key];
    if (!delta) return;
    e.preventDefault();
    locate(clamp(lat+delta[0],-90,90),(lon+delta[1]+540)%360-180);
    pin(lat,lon);
    draw();
  };
  const section = get('cutaway');
  const cutaway = createCutaway(section);
  function refreshSection() {
    if (section.hidden) return;
    const landHere = isLand(lat,lon);
    cutaway(state,climate,probe(lat,lon),landHere,sample(lat,lon,landHere),season);
  }
  const tabs = document.querySelectorAll('.station-nav button');
  tabs.forEach(button => button.onclick = () => {
    const view = button.dataset.view;
    tabs.forEach(tab => tab.setAttribute('aria-pressed',String(tab===button)));
    globe.hidden = view !== 'orbit';
    atlas.hidden = view !== 'atlas';
    log.hidden = view !== 'log';
    section.hidden = view !== 'section';
    get('flow-bar').hidden = !log.hidden || !section.hidden;
    refreshSection();
    lifePanel();
    draw();
  });

  function record(world,turn,actions,step=0) {
    if (world.timeline && actions !== null) receipt='';
    season = step % 4;
    state = world;
    if(!turn && !step && actions!==null) {selected=false;receipt='';}
    flow.querySelector('[value="people"]').disabled = Boolean(world.sandbox);
    life.update(regions,turn,step,world,actions !== null);
    if (world.timeline) {
      const g=regions.current;
      Object.assign(world,g.climateState,{people:g.stats.populationB,clean:g.stats.cleanShare});
    }
    surface.update(regions.current,layer.value,turn===0 && actions!==null,!!world.sandbox || !!world.timeline);
    lifePanel();
    legend();
    climate = regions.current.climate;
    preview();
    refreshSection();
    if (actions === null) {
      draw();
      return;
    }
    if (!turn) history.length = 0;
    const {losses,returns} = life.stats();
    const stats = regions.current.stats;
    history.push([world.timeline ? Math.round(regions.current.year) : world.sandbox ? turn : 2028+turn*12,climate.tempAnomaly.toFixed(2),Math.round(state.co2),Math.round(state.ch4),state.deforest.toFixed(1)+'%',world.sandbox?'—':stats.populationB.toFixed(2)+' B',Math.round(stats.biodiversity)+'%',world.sandbox || world.timeline ? '—' : supply({...initialSociety,...world}),losses+' / '+returns,
      turn || world.sandbox ? actions.join(' · ') || 'Saved funds' : 'Baseline']);
    if (history.length>100) history.shift();
    log.innerHTML = '<h2>Station log</h2>'+trends(history)+'<table><thead><tr><th>Year</th><th>Δ°C</th><th>CO₂ ppm</th><th>CH₄ ppb</th><th>Forest loss</th><th>Population</th><th>Biodiversity</th><th>Demand met</th><th>Local losses / returns</th><th>Actions</th></tr></thead><tbody>'+
      history.map(row => '<tr>'+row.map(value => '<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    draw();
  }
  function inspectRegion(a,b) {
    document.querySelector('[data-view="atlas"]').click();
    locate(a,b);
    pin(a,b);
    draw();
    atlas.scrollIntoView({block:'nearest'});
  }
  return {record,bindFieldwork,clearSite,locate,reading,renderGlobe,inspectRegion,regions,surface,probe};
}

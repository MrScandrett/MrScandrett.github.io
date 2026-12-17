import {BIOME_META,BIOMES} from './gaia-engine.mjs';
const unit = x => Math.min(1,Math.max(0,x));
export const colors = Object.fromEntries(BIOME_META.filter(b=>!b.isWater).map(b=>[b.name,b.color]));
const key = (x,y) => y*120+(x+120)%120;

export function biosphere(isLand) {
  const grid = new Map();
  let year, losses, returns;
  for(let y=0;y<60;y++) for(let x=0;x<120;x++) {
    const lat = 88.5-3*y, lon = 3*x-178.5;
    if (!isLand(lat,lon)) continue;
    grid.set(key(x,y),{lat,lon,x,y});
  }
  const sites = [...grid.values()];
  for(const s of sites) {
    s.neighbors = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>grid.get(key(s.x+dx,s.y+dy))).filter(Boolean);
  }

  // Wildlife groups disperse between neighboring habitats. Vegetation,
  // settlement density and habitat quality come directly from the regional grid.
  function grow(g,initial,instant=false) {
    for(const s of sites) {
      const i = key(s.x,s.y);
      const trees = g.veg[i];
      const biome = BIOME_META[g.biome[i]].name;
      const use = g.pop[i]>0.25 ? (g.pollution[i]>0.45?'Industry':'City') :
        g.pop[i]>0.02 && g.rain[i]>0.18 ? 'Farm' : 'Open land';
      const habitat = g.flooded[i] || g.biome[i]===BIOMES.POLAR_ICE ? 0 : g.life[i];
      const birds = habitat*unit((trees-0.28)*2.3);
      const grazers = habitat*unit(g.rain[i]*2)*unit(1.3-trees*1.6);
      function population(group,capacity) {
        if(instant) return s[group];
        if(initial) return capacity<0.08 ? 0 : capacity;
        const old = s[group];
        if(!old) {
          if(capacity>0.16 && s.neighbors.some(n=>n[group]>0.18)) {
            returns++;
            return 0.08;
          }
          return 0;
        }
        const next = old+(capacity-old)*(capacity<old?0.32:0.15);
        if(next<0.04) { losses++; return 0; }
        return next;
      }
      s.next = {trees,biome,use,color:BIOME_META[g.biome[i]].color,birds:population('birds',birds),grazers:population('grazers',grazers)};
    }
    // All dispersal uses the previous year's neighbors.
    for(const s of sites) Object.assign(s,s.next);
  }

  function update(regions,turn,step,world,entry) {
    if (!turn && !step && entry) {
      year = losses = returns = 0;
      regions.reset(world);
      grow(regions.current,true);
    } else if (world.timeline) {
      if (entry) grow(regions.current,false);
    } else if (world.sandbox) {
      regions.sandbox(world,entry);
      if (entry) grow(regions.current,false);
    } else {
      const end = turn*12+Math.floor(step/4);
      while(year<end) {
        year++;
        grow(regions.select(1+(year-1)%12),false);
      }
      const g = regions.current;
      Object.assign(world,g.climateState,{people:g.stats.populationB,clean:g.stats.cleanShare});
    }
  }
  function nearest(lat,lon) {
    if(!isLand(lat,lon)) return;
    const x = Math.floor((lon+180)/3), y = Math.floor((90-lat)/3);
    let best, distance = 5;
    for(let j=y-1;j<=y+1;j++) for(let i=x-1;i<=x+1;i++) {
      const s = grid.get(key(i,j));
      if(!s) continue;
      const d = Math.hypot(lat-s.lat,Math.min(Math.abs(lon-s.lon),360-Math.abs(lon-s.lon)));
      if(d<distance) { best=s; distance=d; }
    }
    return best;
  }
  function describe(lat,lon) {
    const s = nearest(lat,lon);
    return s ? s.use+' · '+s.biome+' · Trees '+Math.round(s.trees*100)+'% · Forest birds '+Math.round(s.birds*100)+' · Grazers '+Math.round(s.grazers*100)
      : 'Choose a sampled land region to inspect wildlife.';
  }
  function paint(ctx,project,radius,development=false) {
    ctx.save();
    ctx.globalAlpha = development ? 0.95 : 0.78;
    for(const s of sites) {
      if(development && s.use==='Open land') continue;
      const p = project(s.lat,s.lon);
      if(!p) continue;
      if(development) {
        const r = radius*(s.use==='Farm'?0.78:1.35);
        ctx.beginPath();
        if (s.use==='Industry') {
          ctx.moveTo(p.x,p.y-r*1.3);
          ctx.lineTo(p.x+r*1.15,p.y+r);
          ctx.lineTo(p.x-r*1.15,p.y+r);
          ctx.closePath();
        } else ctx.arc(p.x,p.y,r,0,2*Math.PI);
        ctx.strokeStyle = '#071821';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = s.use==='Farm'?'#b8f66a':s.use==='City'?'#ffdf70':'#ff8366';
        ctx.fill();
        continue;
      }
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(p.x,p.y,radius,0,2*Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  function stats() {
    return {year,losses,returns,forests:sites.filter(s=>/Forest|Rainforest|Taiga/.test(s.biome)).length,total:sites.length};
  }
  return {update,describe,paint,stats,refresh:g=>grow(g,false,true)};
}

// Fictional scenarios. The same three regions recur so preparation carries forward.
const regions = [
  {name:'Bengal delta', lat:22.8, lon:90.3, asset:'Raised pump stations', system:'water'},
  {name:'Amazon basin', lat:-3.1, lon:-60, asset:'Firebreaks and water tanks', system:'food'},
  {name:'Central California', lat:36.7, lon:-119.8, asset:'Reservoir upgrades', system:'water'}
];
const events = [
  ['Cyclone','Storm surge floods drinking-water pumps.'],
  ['Wildfire','Fire damages orchards and food storage.'],
  ['Drought','Low reservoirs force water restrictions.'],
  ['River flood','High water cuts power to pumping stations.'],
  ['Heat wave','Extreme heat stresses crops and raises fire risk.'],
  ['Mountain snow drought','Low spring runoff leaves reservoirs short.']
];

export function emergency(turn) {
  const [title,story] = events[turn];
  return {...regions[turn%regions.length],title,story,year:2034+12*turn};
}

export function responseOptions(event,world,forecast,warming,protectedSite) {
  const water = event.system==='water';
  const stress = water ? Math.max(0,105-world.water)/5 : world.deforest/12;
  const risk = Math.round(5+stress+Math.max(0,warming-1)*4);
  const options = ['Local crews','Emergency relief',event.asset];
  return options.slice(0,protectedSite?2:3).map((name,cost)=>{
    const damage = Math.round(risk*(protectedSite?0.35:1)*[1,0.25,0.1][cost]);
    const after = {...forecast};
    // Unrepaired damage reduces future water efficiency or crop productivity.
    if (water) {
      after.efficiency *= 1-damage/100;
      after.water *= 1-damage/100;
      after.food *= Math.min(100,after.water)/Math.min(100,forecast.water);
    } else {
      after.yieldIndex *= 1-damage/100;
      after.food *= 1-damage/100;
    }
    return {name,cost,damage,after};
  });
}

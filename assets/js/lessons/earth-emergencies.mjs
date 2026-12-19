// Fictional scenarios. The same three regions recur so preparation carries forward.
const regions = [
  {name:'Bengal delta', lat:22.8, lon:90.3, asset:'Raised pump stations', system:'water'},
  {name:'Amazon basin', lat:-3.1, lon:-60, asset:'Firebreaks and water tanks', system:'food'},
  {name:'Central California', lat:36.7, lon:-119.8, asset:'Reservoir upgrades', system:'water'}
];
export const hazardPools = [
  [
    ['Cyclone','Storm surge floods drinking-water pumps.'],
    ['River flood','High water cuts power to pumping stations.'],
    ['Monsoon deluge','Record rain overwhelms drains and wells.']
  ],
  [
    ['Wildfire','Fire damages orchards and food storage.'],
    ['Heat wave','Extreme heat stresses crops and raises fire risk.'],
    ['Flash drought','Rivers drop and cassava fields wilt.']
  ],
  [
    ['Drought','Low reservoirs force water restrictions.'],
    ['Mountain snow drought','Low spring runoff leaves reservoirs short.'],
    ['Atmospheric river','Flood runoff overtops and damages canals.']
  ]
];

export function emergency(turn, picks=[0,0,0,1,1,1]) {
  const poolIdx = turn%regions.length;
  const [title,story] = hazardPools[poolIdx][picks[turn]];
  return {...regions[poolIdx],title,story,year:2034+12*turn};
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

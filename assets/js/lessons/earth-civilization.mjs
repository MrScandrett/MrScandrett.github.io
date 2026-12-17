// Scenario parameters, not historical measurements. Output and demand use
// 2028 = 100. Food and water are percentages of current demand supplied.
export const initialSociety = {
  people:8.2, urban:57, industry:100, farms:100, yieldIndex:100,
  efficiency:100, energy:100, clean:30, food:106, water:112, footprint:100
};

export const policies = {
  compact:['Compact cities','Less sprawl and lower transport demand'],
  farming:['Expand farms','More food, higher water use and clearing'],
  reuse:['Reuse water','Lower withdrawals, more electricity for treatment'],
  factory:['Industrial growth','More fuel use, +1 credit next turn']
};

export function develop(world,policy,stats,warming) {
  const s = {...initialSociety,...world};
  const people = stats.populationB;
  const demand = people/8.2;
  const urban = s.urban + (84-s.urban)*0.13;
  const industry = s.industry + (policy==='factory'?17:6);
  // Urban population and density together determine how far cities spread.
  const urbanGrowth = people*urban/(s.people*s.urban)-1;
  const footprint = s.footprint*(1+urbanGrowth*(policy==='compact'?0.25:1));
  const farms = s.farms + (policy==='farming'?6:1);
  const yieldIndex = s.yieldIndex + 2 + (policy==='factory'?2:0);
  const efficiency = s.efficiency + (policy==='reuse'?10:1);
  const energy = 48*demand + 0.42*industry + 0.10*footprint + (policy==='reuse'?6:0);
  const clean = stats.cleanShare;
  const heat = Math.max(0,warming-1.3);
  const water = 112*efficiency/(0.65*farms+0.15*industry+20*demand)/(1+0.05*heat);
  const food = 106*(farms/100)*(yieldIndex/100)*Math.min(1,water/100)*
    Math.max(0.6,1-0.055*heat)/demand;
  return {people,urban,industry,footprint,farms,yieldIndex,efficiency,energy,clean,water,food};
}

export const supply = s => 'Food '+Math.floor(s.food)+'% · Water '+Math.floor(s.water)+'%';

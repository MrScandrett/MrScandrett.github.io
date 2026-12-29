// Accelerated classroom model. Rates per second, waste normalized to 0–1.
export function tank(){
  return {temp:25,o2:7,ph:8.1,waste:.12,health:1,ammonia:.04,nitrite:.03,nitrate:.6,
    first:.8,second:.8,algae:.18};
}

export function exchangeWater(w){
  for(const key of ['waste','ammonia','nitrite','nitrate']) w[key]*=.7;
  w.o2+=(7-w.o2)*.3;
  w.ph+=(8.1-w.ph)*.3;
}

// Relative stress index. Warmer, more alkaline water increases the toxic fraction.
export function risk(w){
  return w.ammonia*2**((w.temp-25)/10)*10**(w.ph-8.1)>.24 || w.nitrite>.32;
}

export function step(w, dt, n, light, air, heater) {
  const approach = (a,b,k) => a+(b-a)*(1-Math.exp(-k*dt));
  w.temp = approach(w.temp,heater,.09);
  w.waste = approach(w.waste,n*.024,.012);
  // Two attached colonies process nitrogen in sequence. Limit each flow to
  // the available substrate and slow both when oxygen runs low.
  const oxygen=Math.min(1,w.o2/5);
  const input=n*.0012+w.waste*.045;
  const convert=(pool,colony)=>Math.min(pool,dt*.062*oxygen*colony*pool/(pool+.08));
  const a=convert(w.ammonia,w.first), b=convert(w.nitrite,w.second);
  const mature=(colony,pool)=>approach(colony,oxygen,.041*pool/(pool+.08)+.001);
  w.first=mature(w.first,w.ammonia);
  w.second=mature(w.second,w.nitrite);
  w.ammonia+=input*dt-a;
  w.nitrite+=a-b;
  w.nitrate+=b;

  // Algae take up nitrate in light. Grazing and turnover limit their growth.
  const uptake=light?Math.min(w.nitrate,dt*(.008+.062*w.algae)*w.nitrate/(.4+w.nitrate)):0;
  w.nitrate-=uptake;
  w.algae=Math.min(1,w.algae*Math.exp(-.012*dt)+uptake*.26);
  const demand = (.045+n*.009+w.waste*.24)*2**((w.temp-25)/10);
  const net = (light ? .15+.17*w.algae : 0)-demand-.075*w.algae-(a+b)*.25/Math.max(dt,1e-9);
  const exchange = air ? .17 : .021;
  const saturation = 7-.13*(w.temp-25);
  w.o2 = Math.max(0, approach(w.o2,saturation+net/exchange,exchange));
  w.ph = approach(w.ph,8.1+net*(air ? .9 : 2.4),.065);
  w.health = approach(w.health,w.o2<5 || w.temp>29 || w.ph<7.8 || risk(w) ? .15 : 1,.07);
}

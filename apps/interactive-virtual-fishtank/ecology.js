// Accelerated classroom model. Rates per second, waste normalized to 0–1.
export function step(w, dt, n, light, air, heater) {
  const approach = (a,b,k) => a+(b-a)*(1-Math.exp(-k*dt));
  w.temp = approach(w.temp,heater,.09);
  w.waste = approach(w.waste,n*.024,.012);
  const demand = (.045+n*.009+w.waste*.24)*2**((w.temp-25)/10);
  const net = (light ? .16 : 0)-demand;
  const exchange = air ? .17 : .021;
  const saturation = 7-.13*(w.temp-25);
  w.o2 = Math.max(0, approach(w.o2,saturation+net/exchange,exchange));
  w.ph = approach(w.ph,8.1+net*(air ? .9 : 2.4),.065);
  w.health = approach(w.health,w.o2<5 || w.temp>29 || w.ph<7.8 ? .15 : 1,.07);
}

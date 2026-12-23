/* Weather Watch · idealized atmospheric science models, SI units internally. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const layers = [
    { name:'Troposphere', low:0, high:12, trend:'Usually cools upward', feature:'Clouds, rain and almost all weather', detail:'Sunlight heats the surface, which warms the air above it. Water vapor and most atmospheric mass are concentrated here.' },
    { name:'Stratosphere', low:12, high:50, trend:'Warms upward above the lower isothermal region', feature:'Ozone absorbs ultraviolet radiation', detail:'The relatively stable temperature structure limits vertical mixing.' },
    { name:'Mesosphere', low:50, high:80, trend:'Cools upward', feature:'Most meteors burn up here', detail:'The thin air becomes colder toward the mesopause, the coldest region of the atmosphere.' },
    { name:'Thermosphere', low:80, high:700, trend:'Kinetic temperature rises', feature:'Auroras and the space station', detail:'Solar radiation energizes sparse particles. A high kinetic temperature does not mean it would feel hot in this near-vacuum.' },
    { name:'Exosphere', low:700, high:10000, trend:'Scarce particles; temperature varies', feature:'Gradual transition into space', detail:'Particles rarely collide; some escape Earth. There is no sharp upper boundary to the atmosphere.' }
  ];
  // Equal-height graphical bands make the lowest layers visible. Never use the
  // graphical position as a linear altitude scale.
  function altitudeAt(position) {
    const p = clamp(position, 0, 500), i = Math.min(4, Math.floor(p / 100));
    const l = layers[i];
    return l.low + (l.high - l.low) * (p - i * 100) / 100;
  }
  function layerAt(km) { return layers.find(l => km < l.high) || layers[4]; }
  // Hydrostatic standard-atmosphere approximation (geopotential km treated as
  // geometric here). Piecewise temperature gradients, ideal gas and constant g.
  const standard = [[0,-6.5],[11,0],[20,1],[32,2.8],[47,0],[51,-2.8],[71,-2],[80,0]];
  function profile(km) {
    if (!Number.isFinite(km) || km < 0 || km > 80) return null;
    let t = 288.15, p = 1013.25;
    for (let i = 0; i < standard.length-1; i++) {
      const [base, lapse] = standard[i], dz = Math.min(km, standard[i+1][0]) - base;
      if (dz <= 0) break;
      const next = t + lapse * dz;
      p *= lapse === 0 ? Math.exp(-34.1632 * dz / t) : Math.pow(next / t, -34.1632 / lapse);
      t = next;
      if (km <= standard[i+1][0]) break;
    }
    return { temperature: t - 273.15, pressure: p, density: p * 100 / (287.05 * t), pressurePercent: p / 1013.25 * 100 };
  }
  // Two idealized environmental profiles. A nighttime inversion is a cool
  // surface under warmer air, not a change of the dry parcel lapse rate.
  function environment(km, inversion) {
    return inversion ? (km <= 1 ? 10 + 8 * km : 18 - 6.5 * (km - 1)) : 20 - 6.5 * km;
  }
  function parcel(km, heating, inversion) {
    const z = clamp(km,0,5), start = environment(0, inversion) + heating;
    const temp = start - 9.8 * z, ambient = environment(z, inversion);
    const pressure = profile(z).pressure;
    const expansion = ((temp+273.15)/(start+273.15)) * (1013.25 / pressure);
    return { temp, ambient, delta: temp - ambient, start, pressure, expansion };
  }
  function belt(latitude) {
    const lat = clamp(latitude,-90,90), a = Math.abs(lat);
    if (a < 0.001) return { name:'Equatorial convergence', wind:'Trade winds meet; air tends to rise', cell:'Hadley', vertical:'Rising', pressure:'Low' };
    if (Math.abs(a-30)<0.001) return { name:'Subtropical high', wind:'Diverging surface flow', cell:'Hadley / Ferrel', vertical:'Sinking', pressure:'High' };
    if (Math.abs(a-60)<0.001) return { name:'Subpolar low', wind:'Converging surface flow', cell:'Ferrel / Polar', vertical:'Rising', pressure:'Low' };
    if (a===90) return { name:'Polar high', wind:'Air spreads equatorward', cell:'Polar', vertical:'Sinking', pressure:'High' };
    if (a<30) return { name:'Trade winds', wind:lat>0?'Northeast trades (toward southwest)':'Southeast trades (toward northwest)', cell:'Hadley', vertical:'Surface flow toward equator', pressure:'Between belts' };
    if (a<60) return { name:'Westerlies', wind:lat>0?'Toward northeast':'Toward southeast', cell:'Ferrel', vertical:'Surface flow toward pole', pressure:'Between belts' };
    return { name:'Polar easterlies', wind:lat>0?'Toward southwest':'Toward northwest', cell:'Polar', vertical:'Surface flow toward equator', pressure:'Between belts' };
  }
  // Local f-plane, initial velocity due north, no pressure gradient or friction.
  // x east, y north, metres; direction turns right for f>0, left for f<0.
  function coriolis(latitude, seconds, rotation = true, speed = 20) {
    const f = rotation ? 2 * 7.292115e-5 * Math.sin(latitude*Math.PI/180) : 0;
    const t = seconds;
    if (Math.abs(f)<1e-12) return { x:0, y:speed*t, f };
    return { x:speed*(1-Math.cos(f*t))/f, y:speed*Math.sin(f*t)/f, f };
  }
  root.AtmosphereEngine = { layers, altitudeAt, layerAt, profile, environment, parcel, belt, coriolis };
})(typeof window !== 'undefined' ? window : globalThis);

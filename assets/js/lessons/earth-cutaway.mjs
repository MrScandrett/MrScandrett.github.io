import {computeEnergyBudget} from './climate-model.mjs';

// Boundaries are representative. The vertical scale expands thin layers.
const air = [
  ['Troposphere','Most weather happens here. Rising air cools, and water vapor can condense into clouds.'],
  ['Stratosphere','Ozone absorbs ultraviolet sunlight, warming the upper part of this layer.'],
  ['Mesosphere','Air is thin here. Many incoming meteoroids heat up and break apart in this layer.'],
  ['Thermosphere','Solar radiation energizes sparse gas particles. Auroras can shine here.']
];
const rock = [
  ['Crust',''],
  ['Mantle','Mostly solid rock slowly deforms as heat moves outward. A mantle circulation takes far longer than this campaign.'],
  ['Outer core','Flowing liquid iron alloy carries electric currents that help generate Earth’s magnetic field.'],
  ['Inner core','Pressure is so high that the iron-rich center stays solid despite intense heat.']
];

function surface(land,ice) {
  if (ice) return '<path fill="#c5f5ff" d="M0 0L95 -10L153 -5L189 -23L260 -7L340 -15L480 0L480 18H0Z"/>';
  if (!land) return '<path fill="#10769c" d="M0 0 Q30 -7 60 0 T120 0 T180 0 T240 0 T300 0 T360 0 T420 0 T480 0 V18H0Z"/>';
  return '<path fill="#536b65" d="M0 0L82 -28L110 -12L134 -20L182 -4L230 -12L300 -3L399 -34L480 0V18H0Z"/><path fill="#77aa72" d="M0 0Q70 -16 179 -4T327 -7T480 0V18H0Z"/>';
}

function illustration(deep,land,ice,wet) {
  const cells = [76,237].map((x,i)=>`<path transform="translate(${x} 0) scale(${i?-1:1} 1)" d="M-45 140 C-108 52 83 45 55 120 Q46 150 -20 139 l12 -7 m-12 7 l10 9"/>`).join('');
  const drops = Array.from({length:Math.min(22,Math.round(wet*3))},(_,i)=>
    `M${129+i*4} ${214+i%3*4}l-4 10`).join('');
  return `<svg viewBox="0 0 480 280" role="img" aria-label="${deep?'Interior from surface to center':'Atmosphere from surface to 500 km'}. Select a layer below.">
    <defs>
      <radialGradient id="slice-core" cx=".45" cy="1" r=".95">
        <stop stop-color="#fff8c2"/><stop offset=".5" stop-color="#ffc364"/><stop offset="1" stop-color="#fa7f3c"/>
      </radialGradient>
      <radialGradient id="slice-sun"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fff4c6"/><stop offset="1" stop-color="#ffcc68" stop-opacity="0"/></radialGradient>
      <linearGradient id="slice-cloud" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#bccdda"/></linearGradient>
      <linearGradient id="slice-sky" x2="0" y2="1">
        <stop stop-color="#030a21"/><stop offset=".5" stop-color="#0d2141"/><stop offset=".73" stop-color="#2471ab"/><stop offset="1" stop-color="#85d7ed"/>
      </linearGradient>
      <linearGradient id="slice-earth" x2="0" y2="1">
        <stop stop-color="#362535"/><stop offset=".5" stop-color="#c04124"/><stop offset=".82" stop-color="#ff9528"/><stop offset="1" stop-color="#fff4ae"/>
      </linearGradient>
    </defs>
    <rect width="480" height="280" fill="url(#slice-${deep?'earth':'sky'})"/>
    ${deep?`
      <path fill="#775441" d="M0 0H480V54L300 58L224 44L114 59L0 51Z"/>
      <path fill="#392e34" d="M0 23L85 33L150 23L201 38L313 22L480 33V42L320 33L196 44L146 30L89 41L0 32Z"/>
      <g transform="translate(0 8)">${surface(land,ice)}</g>
      <g stroke="#ffca71" stroke-width="2.5" fill="none">${cells}</g>
      <path stroke="#ffdb72" stroke-width="2.5" fill="none" d="M10 187 Q60 153 110 187T210 187T310 187 M10 207Q60 173 110 207T210 207T310 207"/>
      <path fill="url(#slice-core)" d="M0 268Q145 198 314 268V280H0Z"/>`:`
      <path stroke="#73f4bb" stroke-width="3" opacity=".32" fill="none" d="M0 35Q63 -12 128 27T288 15"/>
      <circle cx="45" cy="52" r="31" fill="url(#slice-sun)"/><circle cx="45" cy="52" r="12" fill="#fffbea"/>
      <path stroke="#ffeaa3" stroke-width="2.5" fill="none" d="M52 78L104 238l-13 -10m13 10l5 -16"/>
      <path stroke="#ffb08c" stroke-width="2.5" fill="none" d="M255 249V58l-9 12m9 -12l9 12M266 163Q298 161 290 228l-8 -12m8 12l10 -10"/>
      <path fill="url(#slice-cloud)" d="M105 208Q102 195 118 196Q122 184 139 189Q147 165 164 177Q177 176 181 188Q195 181 203 195Q221 191 225 208Q155 214 105 208Z"/>
      <path stroke="#11559a" stroke-width="2" d="${drops}"/>
      <g transform="translate(0 263)">${surface(land,ice)}</g>`}
    <rect x="310" width="170" height="280" fill="#041022" opacity=".84"/>
    <g id="slice-bands"></g>
    <path id="slice-line" d="M0 0H310" stroke="white" stroke-width="2" stroke-dasharray="6 4"/>
  </svg>`;
}

export function createCutaway(root) {
  const el = key => root.querySelector('#slice-'+key);
  const modes = root.querySelectorAll('.slice-controls:first-child button');
  const range = el('range');
  const positions = [2,0];
  let deep = 0, land, limits, rows, site, lastKey, artKey;
  function inspect() {
    const value = positions[deep];
    const idx = rows.findIndex((_,i)=>value<limits[i+1] || i===3);
    const frac = (value-limits[idx])/(limits[idx+1]-limits[idx]);
    const bounds = deep?[0,55,160,225,280]:[280,170,115,60,0];
    const y = bounds[idx]+frac*(bounds[idx+1]-bounds[idx]);
    el('line').setAttribute('transform','translate(0 '+Math.min(279,Math.max(1,y))+')');
    el('bands').innerHTML = rows.map(([name],i)=>{
      const mid = (bounds[i]+bounds[i+1])/2;
      return `<g data-band="${i}"><rect width="480" y="${Math.min(bounds[i],bounds[i+1])}" height="${Math.abs(bounds[i+1]-bounds[i])}" fill="${i===idx?'#68ffd62b':'transparent'}" stroke="#ffffff38"/>
      <text x="318" y="${mid-2}" font-size="18" font-weight="bold" fill="${i===idx?'#9fffe3':'white'}">${name}</text>
      <text x="318" y="${mid+17}" font-size="15" fill="#d1e7ff">${limits[i]}–${limits[i+1]} km</text></g>`;
    }).join('');
    el('value').textContent = value+' km · '+rows[idx][0];
    range.setAttribute('aria-valuetext',el('value').textContent);
    el('info').textContent = deep && idx===0 ?
      (land?'Continental crust is usually thicker and less dense than oceanic crust.':'Oceanic crust forms at spreading ridges and can sink beneath another plate.') : rows[idx][1];
    Array.from(el('layers').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===idx)));
  }
  function jump(i) {
    range.value = Math.floor((limits[i]+limits[i+1])/2);
    range.oninput();
  }
  range.oninput = () => { positions[deep] = Number(range.value); inspect(); };
  el('art').onclick = e => {
    const band = e.target.closest('[data-band]');
    if (band) jump(Number(band.dataset.band));
  };
  modes.forEach((btn,i)=>btn.onclick=()=>{ deep=i; render(); });
  function render() {
    const {state,climate,p,flow,season} = site;
    rows = deep?rock:air;
    limits = deep?[0,land?35:7,2890,5150,6371]:[0,12,50,85,500];
    const key = deep+'-'+land;
    if (key!==lastKey) {
      lastKey = key;
      modes.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===deep)));
      range.max = limits[4];
      range.value = positions[deep];
      el('axis').textContent = deep?'Depth below rock surface':'Altitude';
      el('layers').replaceChildren(...rows.map(([name],i)=>{
        const btn = document.createElement('button');
        btn.textContent = name;
        btn.onclick = ()=>jump(i);
        return btn;
      }));
    }
    const art = key+'-'+p.isIceCovered+'-'+(deep?0:Math.round(flow.rain*3));
    const redraw = artKey!==art;
    if (redraw) {
      artKey = art;
      el('art').innerHTML = illustration(deep,land,p.isIceCovered,flow.rain);
    }
    const budget = computeEnergyBudget(state,climate);
    el('site').textContent = p.regionName+' · '+p.surfaceType+' · Q'+(season+1)+' · '+(p.localAnomaly>=0?'+':'')+p.localAnomaly.toFixed(2)+'°C local change';
    el('note').textContent = deep ?
      'Illustrative depths, not a local survey. Thin layers enlarged. Select a new site on either map to compare crust thickness.' :
      'Global energy (W/m²) · Sunlight '+budget.incomingSolar.toFixed(1)+' · Reflected '+budget.reflectedSolar.toFixed(1)+' · Infrared to space '+budget.outgoingIR.toFixed(1)+'. Local precipitation '+flow.rain.toFixed(1)+' mm/day. Layer heights approximate and enlarged for clarity.';
    if (redraw) inspect();
  }
  return (state,climate,p,isLand,flow,season)=>{
    land = isLand;
    site = {state,climate,p,flow,season};
    render();
  };
}

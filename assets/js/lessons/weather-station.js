/* Weather Watch Phase 2: time-series explorer and independent location comparison. */
(function (global) {
  'use strict';
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  const F = (v, metric) => metric ? (v - 32) * 5 / 9 : v;
  const P = (v, metric) => metric ? v : v * .029529983;
  const W = (v, metric) => metric ? v * 1.609344 : v;
  const definitions = {
    temperature: { label:'Temperature', fields:['temp','dewPoint'], names:['Air temperature','Dew point'], convert:F, unit:m=>m?'°C':'°F', decimals:1 },
    pressure: { label:'Sea-level pressure', fields:['pressure'], names:['Pressure'], convert:P, unit:m=>m?'hPa':'inHg', decimals:2 },
    humidity: { label:'Relative humidity', fields:['humidity'], names:['Relative humidity'], convert:v=>v, unit:()=> '%', decimals:0, range:[0,100] },
    wind: { label:'Wind & gusts', fields:['windSpeed','windGust'], names:['Wind','Gusts'], convert:W, unit:m=>m?'km/h':'mph', decimals:1, zero:true },
    rain: { label:'Precipitation probability', fields:['precipProb'], names:['Precipitation probability'], convert:v=>v, unit:()=> '%', decimals:0, range:[0,100] }
  };
  function sourceName(data) {
    return data?.source === 'example' || data?.isSimulated ? 'SIMULATED EXAMPLE'
      : data?.source === 'cached' ? 'CACHED MODEL' : data?.source === 'model' ? 'RECENT MODEL' : 'UNAVAILABLE';
  }
  function localTime(ms, data, options = {}) {
    if (!finite(ms)) return 'Unavailable';
    try { return new Intl.DateTimeFormat(undefined,{timeZone:data?.timezone || 'UTC',month:'short',day:'numeric',hour:'numeric',minute:'2-digit', ...options}).format(ms); }
    catch (_) { return new Date(ms).toISOString(); }
  }
  function provenance(data) {
    if (!data) return 'Waiting for data…';
    if (data.source === 'example') return 'SIMULATED EXAMPLE · weather service unavailable · fictional teaching values (device time).';
    const fetchTime = localTime(data.savedAt,data);
    return sourceName(data) + ' · Valid ' + localTime(data.validAt,data) + ' · ' +
      (data.source === 'cached' ? 'Saved ' : 'Fetched ') + fetchTime + ' · ' + (data.timezone || 'UTC') + ' · Open-Meteo model, not station observations.';
  }
  function seriesWindow(data, hours=24) {
    if (!data || !finite(data.validAt)) return [];
    return (data.series || []).filter(p=>finite(p.ms) && p.ms >= data.validAt-hours*3600000 && p.ms <= data.validAt+24*3600000).sort((a,b)=>a.ms-b.ms);
  }
  function pressureTrend(data) {
    const recent = (data?.series || []).filter(p=>finite(p.pressure) && p.ms <= data.validAt);
    const now = data?.pressure?.hPa;
    const target = data?.validAt - 3*3600000;
    if (!finite(now) || !recent.length) return null;
    const prior = recent.reduce((a,b)=>Math.abs(a.ms-target)<Math.abs(b.ms-target)?a:b);
    return Math.abs(prior.ms-target)<=3600000 ? now-prior.pressure : null;
  }
  const format = (v, spec, metric) => finite(v) ? spec.convert(v,metric).toFixed(spec.decimals) + ' ' + spec.unit(metric) : 'Unavailable';
  const comparable = (a,b) => a?.source === 'model' && b?.source === 'model' && finite(a.validAt) && finite(b.validAt) && Math.abs(a.validAt-b.validAt)<=3600000;
  global.WeatherStation = { definitions, sourceName, provenance, localTime, seriesWindow, pressureTrend, format, comparable };
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const variable = $('ww-trend-variable'), windowSelect=$('ww-trend-window'), scrub=$('ww-trend-time'), plot=$('ww-trend-plot');
  const compareSelect=$('ww-compare-select'), compareResults=$('ww-compare-results'), compareStatus=$('ww-compare-status');
  if (!variable || !compareSelect) return;
  let current=null, secondary=null, metric=false, points=[], selectedMs=null, compareToken=0, comparisonLoading=false;
  let location=null;
  const label = l => (l?.label || 'Current location').replace(/\s*\(Classroom Base\)$/,'');
  function refreshProvenance() {
    ['ww-station-provenance','ww-forecast-provenance','ww-trend-provenance'].forEach(id=>{const e=$(id);if(e){e.textContent=provenance(current);e.dataset.source=current?.source||'pending';}});
    const e=$('ww-station-feed'); if(e) {e.textContent=sourceName(current);e.dataset.source=current?.source||'pending';}
  }
  function renderTrends() {
    if (!plot) return;
    const spec=definitions[variable.value], data=current;
    points=seriesWindow(data,Number(windowSelect.value));
    if (!points.length) { plot.innerHTML='<p>No time series available yet.</p>'; scrub.disabled=true; $('ww-trend-summary').textContent=''; $('ww-trend-value').textContent='—'; return; }
    const now=data.validAt, converted=points.flatMap(p=>spec.fields.map(k=>finite(p[k])?spec.convert(p[k],metric):null)).filter(finite);
    if (!converted.length) {plot.innerHTML='<p>No values available for this quantity.</p>';scrub.disabled=true;$('ww-trend-summary').textContent='';return;}
    let min=spec.range?.[0] ?? (spec.zero?0:Math.min(...converted)), max=spec.range?.[1] ?? Math.max(...converted);
    if (!spec.range) {const span=Math.max(max-min, spec.fields[0]==='pressure'&&!metric? .3 : 1); min=spec.zero?0:min-span*.12;max+=span*.14;}
    if (max<=min) max=min+1;
    const L=76,R=978,T=26,B=255, a=points[0].ms,b=points.at(-1).ms||a+3600000;
    const x=ms=>L+(ms-a)/Math.max(1,b-a)*(R-L), y=v=>B-(v-min)/(max-min)*(B-T);
    const cursor=Number.isFinite(selectedMs)?points.reduce((best,p,i)=>Math.abs(p.ms-selectedMs)<Math.abs(points[best].ms-selectedMs)?i:best,0):points.reduce((best,p,i)=>Math.abs(p.ms-now)<Math.abs(points[best].ms-now)?i:best,0);
    scrub.max=String(points.length-1);scrub.value=String(cursor);scrub.disabled=false;
    const tickText=v=>spec.fields[0]==='pressure'&&!metric?v.toFixed(2):v.toFixed(1).replace(/\.0$/,'');
    const grid=Array.from({length:5},(_,i)=>{const v=min+(max-min)*i/4,yy=y(v);return `<line x1="${L}" y1="${yy}" x2="${R}" y2="${yy}" stroke="#31506c"/><text x="${L-8}" y="${yy+5}" text-anchor="end">${tickText(v)}</text>`;}).join('');
    const ticks=Array.from({length:5},(_,i)=>{const p=points[Math.round(i*(points.length-1)/4)],xx=x(p.ms);return `<line x1="${xx}" y1="${T}" x2="${xx}" y2="${B}" stroke="#294662"/><text x="${xx}" y="275" text-anchor="${i===0?'start':i===4?'end':'middle'}">${esc(localTime(p.ms,data,{month:'short',day:'numeric',hour:'numeric',minute:undefined}))}</text>`;}).join('');
    const colors=['#81d8ff','#e6b5f5'];
    function buildPaths(field,future) {
      let path='',open=false;
      for (const p of points) {
        const take=future?p.ms>=now-3600000:p.ms<=now;
        if (!take||!finite(p[field])) {open=false;continue;}
        path+=(open?'L':'M')+x(p.ms).toFixed(1)+' '+y(spec.convert(p[field],metric)).toFixed(1)+' ';open=true;
      }
      return path;
    }
    const lines=spec.fields.map((f,i)=>[false,true].map(future=>`<path d="${buildPaths(f,future)}" stroke="${colors[i]}" stroke-width="3" fill="none" ${future?'stroke-dasharray="8 5"':''}/>`).join('')).join('');
    const nowX=Math.max(L,Math.min(R,x(now)));
    const pick=points[cursor],pickX=x(pick.ms);
    const markers=spec.fields.map((f,i)=>finite(pick[f])?`<circle cx="${pickX}" cy="${y(spec.convert(pick[f],metric))}" r="5" fill="${colors[i]}" stroke="#0b2138" stroke-width="2"/>`:'').join('');
    plot.innerHTML=`<svg viewBox="0 0 1000 292" aria-hidden="true"><rect x="${nowX}" y="${T}" width="${Math.max(0,R-nowX)}" height="${B-T}" fill="#b87d38" opacity=".12"/><g class="ww-trend-ticks">${grid}${ticks}<text x="${L}" y="17">${esc(spec.unit(metric))}</text><text x="${nowX}" y="17" text-anchor="middle">Model valid time</text></g><line x1="${nowX}" x2="${nowX}" y1="${T}" y2="${B}" stroke="#ffd090" stroke-dasharray="3 4" stroke-width="2"/>${lines}<line x1="${pickX}" x2="${pickX}" y1="${T}" y2="${B}" stroke="#fff" opacity=".7"/>${markers}</svg>`;
    plot.setAttribute('aria-label',spec.label+' graph: '+points.length+' hours, past model estimates and forecasts. Use the hour slider to read individual values.');
    $('ww-trend-time-label').textContent=localTime(pick.ms,data)+(pick.ms>now?' · Forecast':' · Past/model');
    $('ww-trend-value').textContent=spec.fields.map((f,i)=>spec.names[i]+': '+format(pick[f],spec,metric)).join(' · ');
    $('ww-trend-series-key').textContent=spec.names.join(' / ');
    const delta=pressureTrend(data);
    $('ww-trend-summary').textContent=variable.value==='pressure'&&delta!==null?'3-hour change: '+(delta>=0?'+':'')+P(delta,metric).toFixed(metric?1:2)+' '+spec.unit(metric)+' · pressure trend alone does not predict a storm.':spec.label+' range: '+min.toFixed(1)+'–'+max.toFixed(1)+' '+spec.unit(metric)+' (chart scale)';
  }
  function populateCompare() {
    const prev=compareSelect.value;
    const list=global.WeatherEngine.PRESET_LOCATIONS.filter(p=>!location||Math.abs(p.latitude-location.latitude)>.001||Math.abs(p.longitude-location.longitude)>.001);
    compareSelect.innerHTML=list.map(p=>`<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('');
    if (list.some(p=>p.id===prev)) compareSelect.value=prev; else if(list.some(p=>p.id==='nyc')) compareSelect.value='nyc';
  }
  function renderComparison() {
    const a=current,b=secondary;
    if (!a || !b) {compareResults.innerHTML=''; return;}
    const rows=[
      ['Air temperature',a.temperature,b.temperature,F,metric?'°C':'°F',1],
      ['Dew point',a.dewPoint,b.dewPoint,F,metric?'°C':'°F',1],
      ['Humidity',a.humidity,b.humidity,v=>v,'%',0],
      ['Sea-level pressure',a.pressure?.hPa,b.pressure?.hPa,P,metric?'hPa':'inHg',metric?1:2],
      ['Wind',a.wind,b.wind,W,metric?'km/h':'mph',1],
      ['Daily rain chance (local day)',a.rainChance,b.rainChance,v=>v,'%',0],
    ];
    const ok=comparable(a,b);
    compareStatus.textContent=(ok?'Model valid times align within one hour. Differences are second place minus first.':'Different times or data sources: compare as a teaching example; differences are not shown as simultaneous readings.');
    const cell=(v,fn,u,n)=>finite(v)?fn(v,metric).toFixed(n)+' '+u:'—';
    compareResults.innerHTML=`<div class="ww-compare-head"><article><h3>${esc(label(a.location))}</h3><p>${esc(a.location.climate)}</p><strong>${esc(sourceName(a))}</strong><small>${esc(localTime(a.validAt,a))} · ${esc(a.timezone)}</small></article><article><h3>${esc(label(b.location))}</h3><p>${esc(b.location.climate)}</p><strong>${esc(sourceName(b))}</strong><small>${esc(localTime(b.validAt,b))} · ${esc(b.timezone)}</small></article></div><table class="ww-compare-table"><thead><tr><th scope="col">Reading</th><th scope="col">${esc(label(a.location))}</th><th scope="col">${esc(label(b.location))}</th><th scope="col">Difference</th></tr></thead><tbody>${rows.map(([name,av,bv,fn,unit,n])=>{const delta=finite(av)&&finite(bv)?fn(bv,metric)-fn(av,metric):null;return `<tr><th scope="row">${name}</th><td>${cell(av,fn,unit,n)}</td><td>${cell(bv,fn,unit,n)}</td><td>${ok&&finite(delta)&&!name.startsWith('Daily rain')?(delta>=0?'+':'')+delta.toFixed(n)+' '+unit:'—'}</td></tr>`;}).join('')}</tbody></table>`;
  }
  async function loadCompare() {
    const target=global.WeatherEngine.PRESET_LOCATIONS.find(p=>p.id===compareSelect.value);
    if (!target) return;
    const token=++compareToken; comparisonLoading=true; secondary=null; compareResults.innerHTML=''; compareStatus.textContent='Fetching '+target.label+'…';
    $('ww-compare-load').disabled=true;
    try {const data=await global.WeatherEngine.fetchWeather(target);if(token!==compareToken)return;secondary=data;renderComparison();}
    catch (_) {if(token===compareToken)compareStatus.textContent='Comparison unavailable. Try again.';}
    finally {if(token===compareToken){comparisonLoading=false;$('ww-compare-load').disabled=false;}}
  }
  global.addEventListener('ww:location',e=>{location=e.detail.location;current=null;secondary=null;compareToken++;comparisonLoading=false;$('ww-compare-load').disabled=false;compareStatus.textContent='Select a second location, then fetch comparison.';populateCompare();refreshProvenance();renderTrends();renderComparison();});
  global.addEventListener('ww:weather',e=>{current=e.detail.weather;location=e.detail.location;refreshProvenance();selectedMs=null;renderTrends();renderComparison();});
  global.addEventListener('ww:units',e=>{metric=e.detail.system==='metric';renderTrends();renderComparison();});
  variable.addEventListener('change',renderTrends);windowSelect.addEventListener('change',()=>{selectedMs=null;renderTrends();});
  scrub.addEventListener('input',()=>{selectedMs=points[Number(scrub.value)]?.ms;renderTrends();});
  compareSelect.addEventListener('change',()=>{secondary=null;compareToken++;comparisonLoading=false;$('ww-compare-load').disabled=false;compareResults.innerHTML='';compareStatus.textContent='Ready to fetch '+compareSelect.selectedOptions[0].textContent+'.';});
  $('ww-compare-load').addEventListener('click',loadCompare);
  global.addEventListener('ww:workspacechange',e=>{if(e.detail.tool==='station-compare'&&!secondary&&!comparisonLoading)loadCompare();});
  populateCompare();
})(typeof window!=='undefined'?window:globalThis);

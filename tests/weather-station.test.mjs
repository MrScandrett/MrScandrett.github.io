import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const engineCode=fs.readFileSync(new URL('../assets/js/weather-engine.js',import.meta.url),'utf8');
const stationCode=fs.readFileSync(new URL('../assets/js/lessons/weather-station.js',import.meta.url),'utf8');
function load(fetch=async()=>{throw new Error('offline')},storage=new Map()){
  const ctx=vm.createContext({URL,AbortController,setTimeout,clearTimeout,fetch,console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  vm.runInContext(engineCode,ctx);vm.runInContext(stationCode,ctx);
  return ctx;
}
function fixture() {
  const times=Array.from({length:216},(_,i)=>new Date(Date.UTC(2026,11,19,i)).toISOString().slice(0,16));
  const values=v=>times.map((_,i)=>typeof v==='function'?v(i):v);
  const d=(v)=>Array.from({length:9},(_,i)=>typeof v==='function'?v(i):v);
  return { timezone:'Asia/Tokyo',utc_offset_seconds:32400,current:{time:'2026-12-21T23:15',temperature_2m:57,relative_humidity_2m:0,apparent_temperature:52,is_day:0,weather_code:0,pressure_msl:1015,wind_speed_10m:4,wind_direction_10m:0,wind_gusts_10m:null},hourly:{time:times,temperature_2m:values(i=>40+i/10),relative_humidity_2m:values(50),dew_point_2m:values(20),apparent_temperature:values(42),weather_code:values(0),pressure_msl:values(i=>1000+i/10),wind_speed_10m:values(5),wind_gusts_10m:values(7),precipitation_probability:values(0),visibility:values(i=>i===71?0:null)},daily:{time:Array.from({length:9},(_,i)=>new Date(Date.UTC(2026,11,19+i)).toISOString().slice(0,10)),temperature_2m_min:d(i=>20+i),temperature_2m_max:d(i=>40+i),weather_code:d(0),precipitation_probability_max:d(0),sunrise:d(i=>new Date(Date.UTC(2026,11,19+i,7)).toISOString().slice(0,16)),sunset:d(i=>new Date(Date.UTC(2026,11,19+i,17)).toISOString().slice(0,16)),uv_index_max:d(null)}};
}
test('past_days uses selected city time and local date, not the browser clock',()=>{
  const c=load(), E=c.WeatherEngine, p=fixture(),data=E.normalizeWeather(p,E.PRESET_LOCATIONS.find(l=>l.id==='tokyo'));
  assert.equal(data.validAt,Date.UTC(2026,11,21,14,15));
  assert.equal(data.hourly[0].timeLabel,'11 PM');
  assert.equal(data.hourly[1].timeLabel,'12 AM');
  assert.equal(data.daily[0].dateStr,'2026-12-21');
  assert.equal(data.min,22);assert.equal(data.max,42);assert.equal(data.daily.length,7);
  assert.equal(data.visibilityMiles,0);assert.equal(data.humidity,0);
  assert.equal(data.uvIndex,null);assert.equal(data.windGusts,null);
  assert.ok(data.series.some(p=>p.ms<data.validAt-24*3600000));
});
test('missing readings remain missing and do not masquerade as zero',()=>{
  const c=load(),p=fixture(),E=c.WeatherEngine;p.hourly.pressure_msl[70]=null;p.hourly.visibility[71]=null;
  const d=E.normalizeWeather(p,E.DEFAULT_LOCATION);
  assert.equal(d.visibilityMiles,null);assert.ok(d.series.some(p=>p.pressure===null));
  p.current.temperature_2m=null;assert.throws(()=>E.normalizeWeather(p,E.DEFAULT_LOCATION),/Incomplete/);
});
test('failed fetch uses only labeled cache or labeled synthetic sample',async()=>{
  const storage=new Map();let offline=false;
  const c=load(async()=>{if(offline)throw new Error('offline');return {ok:true,json:async()=>fixture()};},storage),E=c.WeatherEngine;
  const live=await E.fetchWeather(E.DEFAULT_LOCATION);assert.equal(live.source,'model');
  offline=true;const cached=await E.fetchWeather(E.DEFAULT_LOCATION);
  assert.equal(cached.source,'cached');assert.equal(cached.savedAt,live.savedAt);assert.equal(cached.validAt,live.validAt);
  const example=await E.fetchWeather(E.PRESET_LOCATIONS[1]);assert.equal(example.source,'example');assert.ok(example.series.length>=48);
  assert.equal(c.WeatherStation.comparable(live,cached),false);assert.match(c.WeatherStation.provenance(example),/SIMULATED EXAMPLE/);
});
test('unit conversions, time window and synchronized comparison',()=>{
  const c=load(), E=c.WeatherEngine,S=c.WeatherStation,d=E.normalizeWeather(fixture(),E.DEFAULT_LOCATION);
  assert.equal(S.format(32,S.definitions.temperature,true),'0.0 °C');
  assert.equal(S.format(null,S.definitions.pressure,false),'Unavailable');
  assert.equal(S.comparable(d,{...d,validAt:d.validAt+7200000}),false);
  assert.equal(S.comparable(d,d),true);
  assert.ok(S.seriesWindow(d,24).every(p=>p.ms>=d.validAt-24*3600000 && p.ms<=d.validAt+24*3600000));
});

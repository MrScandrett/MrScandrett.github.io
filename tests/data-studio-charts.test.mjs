import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {renderChartSvg,linearRegression} from '../assets/js/lessons/data-studio-charts.mjs';
import {boxStats,tileLayout} from '../assets/js/lessons/data-studio-statistics.mjs';

const chart = (type, opts={}) => renderChartSvg({type,headers:['x','y','z'],rows:[[1,2,3],[2,3,1],[3,7,4]],...opts});
function inspect(out) {
  assert.equal(out.error,'');
  assert.doesNotMatch(out.svg,/NaN|Infinity/);
  return new JSDOM(out.svg,{contentType:'image/svg+xml'}).window.document;
}
test('95% mean band uses regression residuals and Student t degrees of freedom',()=>{
  const fit = linearRegression([[0,1],[1,3],[2,2]]);
  assert.equal(fit.slope,.5);
  assert.ok(Math.abs(fit.margin(1)-12.706204736*Math.sqrt(.5))<1e-6);
  assert.ok(fit.margin(0)>fit.margin(1));
  assert.equal(linearRegression([[4,1],[4,3]]),null);
  assert.equal(linearRegression([[1,3],[2,3]]).r2,null);
  assert.equal(inspect(chart('scatter',{showBand:true})).querySelectorAll('polygon').length,1);
  assert.equal(inspect(chart('scatter',{showBand:true,showTrendline:false})).querySelectorAll('polygon').length,0);
});
test('box plot uses interpolated quartiles, observed whiskers and separate outliers',()=>{
  assert.deepEqual(boxStats([9,7,8,10,24,8]),{low:7,high:10,q1:8,median:8.5,q3:9.75,outliers:[24]});
  const out=chart('box',{groupBoxes:true,rows:[['A',2],['A',5],['B',9]]});
  assert.equal(inspect(out).querySelectorAll('g[data-tip]').length,2);
});
test('heatmap conserves records including upper endpoints, bubbles scale by area',()=>{
  const cells = inspect(chart('heatmap',{rows:[[0,0],[0,0],[5,5],[10,10],[null,3]]})).querySelectorAll('[data-tip]');
  assert.equal([...cells].reduce((n,el)=>n+Number(el.dataset.tip.match(/(\d+) records/)[1]),0),4);
  const radii = [...inspect(chart('bubble')).querySelectorAll('circle')].map(c=>Number(c.getAttribute('r')));
  assert.equal(radii[0]/radii[2],2);
});
test('treemap preserves area and sums repeated categories, escapes labels',()=>{
  const tiles = tileLayout([{value:3},{value:2},{value:1}],0,0,120,100);
  assert.deepEqual(tiles.map(t=>Math.round(t.w*t.h)),[6000,4000,2000]);
  const doc=inspect(chart('treemap',{rows:[['<script>',4],['<script>',6],['B',10]]}));
  assert.equal(doc.querySelectorAll('script').length,0);
  assert.equal(doc.querySelectorAll('g[data-tip]').length,2);
  assert.match(doc.querySelector('g').dataset.tip,/50%/);
  assert.ok(chart('treemap',{rows:[['x',-1]]}).error);
});
test('financial and summary views handle negatives and invalid ranges',()=>{
  const opts={rows:[['a',7],['b',-10]]};
  assert.match(chart('waterfall',opts).summary,/-3/);
  assert.match(inspect(chart('kpi',opts)).documentElement.textContent,/-1.5/);
  assert.ok(inspect(chart('area',opts)).querySelector('polygon'));
  assert.ok(chart('candle',{rows:[['D',10,9,5,7]],yCol:4}).error);
});
test('geographic SVG uses local Earth Engine land and rejects impossible coordinates',()=>{
  const context={URL,window:{},document:{currentScript:{src:'https://example.invalid/assets/js/earth-engine.js'}}};
  context.window=context;
  for(const name of ['vendor/d3-geo-runtime.min.js','geodata/world/world-data.js','js/earth-engine.js'])
    runInNewContext(readFileSync(new URL('../assets/'+name,import.meta.url),'utf8'),context);
  const earth=context.EarthEngine;
  const project=earth.projection('natural-earth',{extent:[[6,32],[754,317]]});
  const map={project,land:earth.path(project,earth.data().land),ocean:earth.path(project,{type:'Sphere'})};
  const out=chart('map',{map,rows:[[0,0,'Origin'],[22,99,'Invalid'],[-81,28,'Florida']]});
  assert.match(out.summary,/2 mapped · 1 invalid/);
  assert.ok(map.land.length>10000);
  assert.match(out.svg,/Natural Earth/);
});

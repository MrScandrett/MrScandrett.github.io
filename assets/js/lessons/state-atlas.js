// Generalized teaching outlines. Coordinate pairs are degrees west, north.
// Alaska and Hawaii use separate inset drawings in display coordinates.
(() => {
const rows = `WA|Washington|Olympia|1889|120 47|124.7 48.5 123 48 123 49 117 49 117 46 122 45.6 124 46.3
OR|Oregon|Salem|1859|121 44|124 46.3 122 45.6 117 46 116.5 45 117 44 117 42 124.4 42
CA|California|Sacramento|1850|120 37|124.4 42 120 42 120 39 114.6 35 114.7 32.7 117 32.5 118 34 120.5 34.5 122.5 37.8 124 40
NV|Nevada|Carson City|1864|117 39|120 42 114 42 114 37 114.6 35 120 39
ID|Idaho|Boise|1890|114.6 43.8|117 49 116 49 116 47 114.5 45.6 113 44.5 111 44.5 111 42 117 42 117 44 116.5 45 117 46
MT|Montana|Helena|1889|109 47|116 49 104 49 104 45 111 45 111 44.5 113 44.5 114.5 45.6 116 47
WY|Wyoming|Cheyenne|1890|107.5 43|111 45 104 45 104 41 111 41
UT|Utah|Salt Lake City|1896|111.7 39.3|114 42 111 42 111 41 109 41 109 37 114 37
AZ|Arizona|Phoenix|1912|111.8 34.5|114 37 109 37 109 31.3 111 31.3 114.7 32.7 114.6 35
CO|Colorado|Denver|1876|105.5 39|109 41 102 41 102 37 109 37
NM|New Mexico|Santa Fe|1912|106 34.5|109 37 103 37 103 32 106.5 32 106.5 31.3 109 31.3
ND|North Dakota|Bismarck|1889|100 47.5|104 49 97.2 49 96.6 46 104 46
SD|South Dakota|Pierre|1889|100 44.5|104 46 96.6 46 96.5 43.5 96.5 42.5 98 43 104 43
NE|Nebraska|Lincoln|1867|99.5 41.6|104 43 98 43 96.5 42.5 95.4 40 102 40 102 41 104 41
KS|Kansas|Topeka|1861|98.5 38.5|102 40 95.4 40 94.6 39 94.6 37 102 37
OK|Oklahoma|Oklahoma City|1907|97 35.6|103 37 94.6 37 94.5 33.6 96 33.9 97 33.7 100 34.6 100 36.5 103 36.5
TX|Texas|Austin|1845|99 31|106.5 32 103 32 103 36.5 100 36.5 100 34.6 97 33.7 96 33.9 94.5 33.6 94 33 94 31.8 93.7 29.8 95 29.3 97.4 27.7 97.2 26 99 26.5 100 28.5 101.5 29.8 103 29 104.5 29.7
MN|Minnesota|Saint Paul|1858|94.6 46.3|97.2 49 95 49 95 49.4 94 49 89.5 48 92.2 46.7 92.8 45 91.2 43.5 96.5 43.5 96.6 46
IA|Iowa|Des Moines|1846|93.5 42|96.5 43.5 91.2 43.5 91.1 42.5 90.2 41.7 91.5 40.5 95.6 40.5 96.5 42.5
MO|Missouri|Jefferson City|1821|92.5 38.5|95.6 40.5 91.5 40.5 90.2 38.6 89.2 37 89.6 36 90.3 36 90 36.5 94.6 36.5 94.6 39 95.4 40
AR|Arkansas|Little Rock|1836|92.4 34.9|94.6 36.5 90 36.5 90.3 36 89.6 36 90.3 35 91.2 33 94 33 94.5 33.6
LA|Louisiana|Baton Rouge|1812|92.5 31.4|94 33 91.2 33 91.6 31 89.8 31 89.5 30.2 89 29.2 91 29.6 93.7 29.8 94 31.8
WI|Wisconsin|Madison|1848|89.8 44.5|92.2 46.7 90.5 47 90.5 46.5 87.7 45.2 87 45.4 87.8 43.8 87.8 42.5 91.1 42.5 91.2 43.5 92.8 45
IL|Illinois|Springfield|1818|89 40.2|91.1 42.5 87.8 42.5 87.5 41.7 87.5 39 88 37.8 89.2 37 90.2 38.6 91.5 40.5 90.2 41.7
MI|Michigan|Lansing|1837|84.9 43.5|86.8 41.7 86.2 43 86 44.8 84.7 45.8 83.4 44 82.7 44 82.5 43 83.5 41.7/90.5 46.5 88 47.5 88.5 46.8 84.5 46.5 83.9 46 85 45.9 87 45.8 87.7 45.2
IN|Indiana|Indianapolis|1816|86.2 40|87.5 41.7 84.8 41.7 84.8 39.1 86 38 88 37.8 87.5 39
OH|Ohio|Columbus|1803|82.7 40.4|84.8 41.7 83.5 41.7 82.6 41.4 80.5 42 80.5 40.6 81 39.6 82.6 38.4 84.8 39.1
KY|Kentucky|Frankfort|1792|85 37.6|89.6 36 89.2 37 88 37.8 86 38 84.8 39.1 82.6 38.4 82 37.5 83.7 36.6 88 36.5 88 36
TN|Tennessee|Nashville|1796|86.3 35.8|89.6 36 88 36 88 36.5 83.7 36.6 81.7 36.6 84.3 35 90.3 35
MS|Mississippi|Jackson|1817|89.7 32.6|90.3 35 88.2 35 88.5 30.3 89.5 30.2 89.8 31 91.6 31 91.2 33
AL|Alabama|Montgomery|1819|86.7 32.8|88.2 35 85.6 35 85 31 87.6 31 87.5 30.3 88.5 30.3
GA|Georgia|Atlanta|1788|83.3 32.7|85.6 35 83.1 35 81 32 81.4 30.7 85 31
FL|Florida|Tallahassee|1845|81.6 28|87.6 31 85 31 81.4 30.7 80.1 26.5 80.5 25.2 81.2 25.3 82.8 28 82.7 29 84.4 30 85.5 29.7 87.5 30.3
SC|South Carolina|Columbia|1788|80.8 33.8|83.1 35 81 35.2 79.7 34.8 78.6 33.9 81 32
NC|North Carolina|Raleigh|1789|79.1 35.6|84.3 35 81.7 36.6 75.9 36.6 75.5 35.5 78.6 33.9 79.7 34.8 81 35.2 83.1 35
VA|Virginia|Richmond|1788|78.5 37.6|83.7 36.6 82 37.5 80.3 37.5 78.2 39.3 77 38.9 76.3 38 75.9 36.6
WV|West Virginia|Charleston|1863|80.5 38.7|82 37.5 82.6 38.4 81 39.6 80.5 40.6 80.5 39.7 79.5 39.7 79.5 39.2 78.2 39.3 80.3 37.5
PA|Pennsylvania|Harrisburg|1787|77.8 40.9|80.5 42 79.8 42.3 79.8 42 75.3 42 74.8 41.4 75.4 40.5 75.4 39.7 80.5 39.7
NY|New York|Albany|1788|75.3 43|79.8 42 79.8 42.3 79 43.4 76.2 43.6 76 44.2 74.7 45 73.4 45 73.3 42.7 73.5 41 72 41 74 40.6 74 41 74.8 41.4 75.3 42
MD|Maryland|Annapolis|1788|76.8 39.3|79.5 39.7 75.8 39.7 75.7 38.5 75.1 38.5 75.8 38 76.4 39.3 76.3 38 77 38.9 78.2 39.3 79.5 39.2
DE|Delaware|Dover|1787|75.5 39|75.8 39.7 75.4 39.7 75.1 38.5 75.7 38.5
NJ|New Jersey|Trenton|1787|74.5 40|74.8 41.4 74 41 74 39.5 74.9 39 75.4 39.7 75.4 40.5
CT|Connecticut|Hartford|1788|72.7 41.5|73.5 42 71.8 42 71.8 41.3 73.5 41
RI|Rhode Island|Providence|1790|71.5 41.6|71.8 42 71.2 42 71.2 41.4 71.8 41.3
MA|Massachusetts|Boston|1788|72 42.4|73.3 42.7 70.8 42.9 70.5 42 70 41.8 71 41.6 71.2 42 73.5 42
VT|Vermont|Montpelier|1791|72.7 44|73.4 45 71.5 45 72.5 42.8 73.3 42.7
NH|New Hampshire|Concord|1788|71.5 43.6|71.5 45 71 45.3 70.8 42.9 72.5 42.8
ME|Maine|Augusta|1820|69 45.5|71 45.3 70 47.3 68.3 47 67 45 70.8 42.9
AK|Alaska|Juneau|1959|110 453|53 421 92 399 145 410 145 466 160 463 191 495 151 476 127 470 110 480 118 465 68 499 98 474 62 485 40 463 65 446 43 436 77 435
HI|Hawaii|Honolulu|1959|250 493|206 451 215 450 213 456 206 455/228 458 236 457 237 465/250 465 264 469 258 474/270 478 287 489 274 501 268 494`;
const get = key => document.getElementById('at-' + key);
const map = get('map'), range = get('range'), select = get('state');
const states = rows.split('\n').map(row => {
  const [id,name,capital,date,center,shape] = row.split('|');
  return {id,name,capital,year:Number(date),center,shape};
});
const years = [...new Set(states.map(s => s.year))].sort((a,b)=>a-b);
const labels = {VT:[770,38],NH:[835,50],MA:[897,115],RI:[902,148],CT:[895,182],NJ:[884,218],DE:[870,254],MD:[855,290]};
function point(id,x,y) {
  if (id==='AK'||id==='HI') return [x,y];
  const d = 96-x;
  return [465+d*(15+(39-y)*.2),100+(49-y)*18-d*d*.09];
}
function svg(parent,tag,attrs) {
  const node = document.createElementNS(map.namespaceURI,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  parent.append(node);
  return node;
}
// Remove the shared boundary before separation. Keep the modern label for lookup.
const splits = {KY:['VA','Virginia','82 37.5 83.7 36.6'],WV:['VA','Virginia','82 37.5 80.3 37.5 78.2 39.3'],ME:['MA','Massachusetts','']};
const shapes = svg(map,'g',{}), seams = svg(map,'g',{'pointer-events':'none'}), names = svg(map,'g',{});
for (const s of states.sort((a,b)=>a.name.localeCompare(b.name))) {
  const {id,name,shape,center} = s;
  select.add(new Option(name,id));
  const d = shape.split('/').map(poly=>{
    const coords = poly.split(' ').map(Number);
    const points = [];
    for(let i=0;i<coords.length;i+=2) points.push(point(id,coords[i],coords[i+1]));
    return 'M'+points.join('L')+'Z';
  }).join('');
  s.path = svg(shapes,'path',{d,'data-id':id});
  svg(s.path,'title',{}).textContent = name;
  if(splits[id]?.[2]){
    const coords=splits[id][2].split(' ').map(Number), pts=[];
    for(let i=0;i<coords.length;i+=2) pts.push(point(id,coords[i],coords[i+1]));
    s.seam=svg(seams,'polyline',{points:pts.join(' '),fill:'none',stroke:'currentColor','stroke-width':3});
  }
  const [cx,cy] = point(id,...center.split(' ').map(Number));
  const [x,y] = labels[id] || [cx,cy];
  s.label = svg(names,'g',{'data-id':id});
  if(labels[id]) svg(s.label,'line',{x1:cx,y1:cy,x2:x,y2:y,stroke:'#456276'});
  svg(s.label,'rect',{x:x-16,y:y-12,width:32,height:24,rx:6,fill:labels[id]||id==='HI'?'currentColor':'transparent'});
  svg(s.label,'text',{x,y:y+5}).textContent = id;
}
select.value='FL';
const selected = () => states.find(s=>s.id===select.value);
function render(){
  const year = +range.value, state = selected();
  get('date').textContent = year;
  get('count').textContent = states.filter(s=>s.year<=year).length+' / 50 states';
  get('back').disabled = year===years[0];
  get('next').disabled = year===years.at(-1);
  for (const s of states){
    const parent = year<s.year && splits[s.id];
    const date = parent ? states.find(t=>t.id===parent[0]).year : s.year;
    const cls = (date===year?'new':date<year?'past':'future')+(s===state?' chosen':'');
    if(s.seam){
      s.seam.setAttribute('class',cls);
      s.seam.setAttribute('visibility',parent?'visible':'hidden');
    }
    for(const el of [s.path,s.label]) el.setAttribute('class',cls);
  }
  const action = state.year<=1790?'Ratified the Constitution':'Joined the Union';
  get('detail').innerHTML = '<p>Capital today<br><strong>'+state.capital+'</strong></p><p>'+action+' in <strong>'+state.year+'</strong>.</p>';
  if(year<state.year && splits[state.id]) get('detail').innerHTML+='<p>In '+year+', this area was part of '+splits[state.id][1]+'.</p>';
  get('result').textContent='';
}
map.addEventListener('click',e=>{
  const target=e.target.closest('[data-id]');
  if(target){select.value=target.dataset.id;render();}
});
select.onchange=range.oninput=render;
function jump(year){range.value=year;render();}
get('jump').onclick=()=>jump(selected().year);
get('back').onclick=()=>jump(years.filter(y=>y<+range.value).at(-1));
get('next').onclick=()=>jump(years.find(y=>y>+range.value));
const tasks=[
  ['Select the other state that joined the same year as Florida. Set the year to match.', 'TX','Look west along the Gulf Coast.'],
  ['Find the last of the original 13 to ratify. Select it and its year.', 'RI','Try the smallest state in New England.'],
  ['Select the state that separated from Virginia and set its joining year.', 'WV','Look just west of Virginia during the Civil War.'],
  ['Select the Pacific island state and set the first year with 50 states.', 'HI','Check the lower inset and the end of the timeline.']
];
let index=0, solved=false;
get('task').textContent=tasks[0][0];
get('check').onclick=()=>{
  const result=get('result'), button=get('check');
  if(solved){
    index=(index+1)%tasks.length;
    get('task').textContent=tasks[index][0];
    button.textContent='Check my answer';
    result.textContent='';
    solved=false;
  } else if(select.value!==tasks[index][1]) result.textContent=tasks[index][2];
  else if(+range.value!==selected().year) result.textContent='Right state! Move to its joining year.';
  else {
    solved=true;
    result.textContent='Correct! '+selected().name+' · '+range.value;
    button.textContent=index===tasks.length-1?'Play again':'Next challenge';
  }
};
render();
})();

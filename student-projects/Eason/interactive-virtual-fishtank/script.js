import {step,tank,exchangeWater,risk} from './ecology.js';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let W, water, school, predator, food, time, paused;
const options={light:true,air:true,hunter:false};
function resize(){
  const old=W;
  W=400*canvas.clientWidth/canvas.clientHeight;
  if(old && school){
    for(const f of [...school,predator,...food]) f.x*=W/old;
  }
  canvas.width=Math.round(W*2);
  c.setTransform(2,0,0,2,0,0);
}
new ResizeObserver(()=>{resize();draw()}).observe(canvas);
resize();
function fish(big=false){
  const type=big?2:school.length%2;
  return {big,type,z:2+Math.random()*3,yaw:0,x:W*(.2+.6*Math.random()),y:70+Math.random()*225,
    vx:Math.random()<.5?-48:48,vy:0,phase:Math.random()*7,burst:0,
    color:type===1?'#168cec':'#ffac36'};
}
function toggle(id,value){
  options[id]=value;
  $(id).setAttribute('aria-pressed',value);
}
function reset(){
  water=tank();
  school=[]; food=[]; time=0; paused=false;
  for(let i=0;i<7;i++) school.push(fish());
  predator=fish(true);
  $('heat').value=25;
  $('pause').textContent='Pause';
  for(const id in options) toggle(id,id!=='hunter');
  report();draw();
}
$('reset').onclick=reset;
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';report()};
for(const id in options) $(id).onclick=()=>{toggle(id,!options[id]);report();draw()};
$('addFishBtn').onclick=()=>{if(school.length<20) school.push(fish());report();draw()};
$('remove').onclick=()=>{if(school.length>1) school.pop();report();draw()};
$('heat').oninput=report;
$('change').onclick=()=>{
  exchangeWater(water);
  report();draw();
};
$('fresh').onclick=()=>{
  water.first=water.second=.025;
  report();
};
$('seed').onclick=()=>{
  water.first=water.second=1;
  report();
};
$('harvest').onclick=()=>{
  water.algae*=.4;
  report();draw();
};
$('feed').onclick=()=>{
  for(let i=0;i<8 && food.length<40;i++) food.push({x:W*(.3+.4*Math.random()),y:Math.random()*20});
  report();draw();
};
canvas.onpointerdown=e=>{
  for(const f of school){
    const dx=f.x-e.offsetX*400/canvas.clientHeight,dy=f.y-e.offsetY*400/canvas.clientHeight;
    if(Math.hypot(dx,dy)<140){f.vx=dx*3;f.vy=dy*3;f.burst=.7}
  }
};
function report(){
  const w=water;
  $('oxygen').textContent=w.o2.toFixed(1)+' mg/L';
  $('temp').textContent=w.temp.toFixed(1)+' °C';
  $('target').textContent=$('heat').value+' °C';
  $('ph').textContent=w.ph.toFixed(2);
  $('count').textContent=school.length+Number(options.hunter);
  $('waste').value=w.waste;
  $('remove').disabled=school.length===1;
  $('addFishBtn').disabled=school.length===20;
  $('feed').disabled=food.length>=40;
  for(const key of ['ammonia','nitrite','nitrate']) $(key).textContent=w[key].toFixed(2);
  for(const key of ['first','second','algae','health']) $(key).textContent=Math.round(w[key]*100)+'%';
  const tip=paused?'Paused • Resume to observe changes.':
    w.o2<5?'Low oxygen • Restore light and aeration. Change water if fish stay near the surface.':
    risk(w)?'Nitrogen stress • Change water, pause feeding and add mature filter media.':
    w.algae>.65?'Algae bloom • Harvest algae to remove stored nitrogen. Watch oxygen after dark.':
    w.first<.4?'New filter • Predict which rises first, ammonia or nitrite. Watch both colonies grow.':
    w.temp>29 || w.temp<23?'Temperature outside the reef target • Set the heater to 25 °C.':
    w.waste>.55?'Waste is building up • Change water and let the fish finish their food.':
    w.ph<7.8?'Low pH • Turn on aeration to help excess CO₂ escape.':
    !options.light?'Darkness • Respiration continues. Watch oxygen and pH.':
    options.hunter?'Watch the striped hunter • How does the school respond during a chase?':
    'Keep oxygen above 5 mg/L and pH above 7.8. Tap the water to startle the school.';
  if($('guide').textContent!==tip) $('guide').textContent=tip;
}
function swim(f,dt){
  let ax=0,ay=Math.sin(time*1.7+f.phase)*32,nearest=Infinity,target;
  const chase=options.hunter && time%10<5;
  for(const other of f.big?school:food){
    const d=Math.hypot(other.x-f.x,other.y-f.y);
    if(d<nearest){nearest=d;target=other}
  }
  if(target && (!f.big || chase)){
    ax+=(target.x-f.x)*3; ay+=(target.y-f.y)*3;
    if(!f.big && nearest<16){food.splice(food.indexOf(target),1);water.waste=Math.min(1,water.waste+.009)}
  }
  if(!target && !f.big) ay+=((f.type?122:242)-f.y)*.52;
  if(!f.big){
    for(const g of school){
      if(g===f) continue;
      const x=g.x-f.x,y=g.y-f.y,d=Math.hypot(x,y);
      if(d>210) continue;
      const k=d<43?-8:.13;
      ax+=x*k+(g.vx-f.vx)*.28;ay+=y*k+(g.vy-f.vy)*.28;
    }
    const dx=f.x-predator.x,dy=f.y-predator.y;
    if(options.hunter && Math.hypot(dx,dy)<125){ax+=dx*7;ay+=dy*7;f.burst=.45}
    if(water.o2<5) ay+=(38-f.y)*6;
  }
  ax+=Math.max(0,95-f.x)*7-Math.max(0,f.x-W+95)*7;
  ay+=Math.max(0,60-f.y)*6-Math.max(0,f.y-292)*6;
  f.burst-=dt;
  const speed=f.burst>0?155:f.big?(chase?89:42):water.o2<5 || risk(water)?32:f.type?73:51;
  f.vx+=clamp(ax,-550,550)*dt; f.vy+=clamp(ay,-380,380)*dt;
  const angle=Math.atan2(f.vy,f.vx);
  f.vx=Math.cos(angle)*speed;f.vy=Math.sin(angle)*speed;
  f.x=clamp(f.x+dt*f.vx,31,W-31);f.y=clamp(f.y+dt*f.vy,19,332);
  const heading=f.vx<0?Math.PI:0;
  f.yaw+=clamp(heading-f.yaw,-dt*6,dt*6);
  const depth=target?target.z??3:3.2+1.65*Math.sin(time*.46+f.phase*.05+f.y*.018);
  f.z+=(depth-f.z)*dt*1.5;
  f.phase+=dt*(5+speed*.072);
}
function oval(x,y,a,b,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fill();
}
function paintFish(f){
  c.save();c.translate(f.x,f.y);
  const s=f.big?1.65:.88;
  c.scale(f.vx<0?-s:s,s);
  c.rotate(Math.atan2(f.vy,Math.abs(f.vx))*.82);
  const beat=Math.sin(f.phase);
  c.fillStyle=f.big?'#98d2df':f.type?'#ffdb42':'#ff8544';
  c.beginPath();c.moveTo(-13,0);c.lineTo(-31+4*beat,-11);c.lineTo(-27,0);c.lineTo(-31+4*beat,11);c.fill();
  oval(-3,-8,10,5,c.fillStyle);
  const skin=c.createLinearGradient(0,-11,0,11);
  skin.addColorStop(0,f.type?'#243656':'#d64a2f');skin.addColorStop(.54,f.big?'#85becd':f.color);skin.addColorStop(1,'#fff9d8');
  oval(0,0,21,11,skin);
  c.save();c.clip();
  c.fillStyle=f.type?'#142d46':'#fff7db';
  for(let i=-15;i<10;i+=f.big?8:11)c.fillRect(i,-12,4,f.big?18:24);
  c.restore();
  oval(-3,4+beat*2,7,3,f.big?'#467893':'#ec702c');
  oval(13,-2,3.7,3.7,'white');oval(14,-2,2.6,2.6,'#08192b');oval(15,-3,.8,.8,'white');c.restore();
}
let renderReef, use3D=false;
function fallback(){
  use3D=false;
  $('reef').hidden=true;
  $('view').disabled=true;
  $('view').textContent='2D only';
}
$('reef').addEventListener('webglcontextlost',()=>{fallback();draw()});
$('view').onclick=()=>{
  use3D=!use3D;
  $('reef').hidden=!use3D;
  $('view').textContent=use3D?'View 2D':'View 3D';
  draw();
};
const moduleURL=new URL('reef.mjs',document.baseURI);
import(moduleURL.href).then(({createReef})=>{
  renderReef=createReef($('reef'));
  $('view').disabled=false;
  $('view').click();
}).catch(fallback);
function draw(){
  if(use3D){
    try{return renderReef({school,predator,water,food,options,W,time})}
    catch(error){console.warn(error);fallback()}
  }
  const bg=c.createLinearGradient(0,0,0,400);
  ['#5ad9d3','#107e99','#064364','#022a43'].forEach((v,i)=>bg.addColorStop(i/3,v));
  c.fillStyle=bg;c.fillRect(0,0,W,400);
  for(let i=0;i<W+200;i+=95){
    c.fillStyle='#c2ffff13';c.beginPath();c.moveTo(i,0);c.lineTo(i+48,0);c.lineTo(i-88+18*Math.sin(time*.4+i),360);c.lineTo(i-180,360);c.fill();
    oval(i,375,110,55+30*Math.sin(i),'#06415a');
  }
  oval(W/2,411,W,64,'#d9b489');
  oval(W*.27,420,W,61,'#ffe1ac');
  c.lineCap='round';
  for(let i=0;i<W;i+=9){
    if(Math.sin(i*.018)<-.35)continue;
    const h=(40+90*(.5+.5*Math.cos(i*11)))*(.65+.35*water.health);
    c.strokeStyle=i%2?'#10796f':'#48b88a';c.lineWidth=5;
    c.beginPath();c.moveTo(i,363);c.bezierCurveTo(i-15,330,i+18,360-h*.7,i+16*Math.sin(time+i*.05),360-h);c.stroke();
  }
  for(let x=35;x<W;x+=178){
    oval(x,365,56,21,'#295160');oval(x+15,358,33,17,'#488184');
    for(let j=-3;j<=3;j++){
      const y=292+4*j*j+10*Math.sin(x+j),tip=x+j*12;
      c.lineWidth=8;c.strokeStyle=water.health<.55?'#e4d9ca':j%2?'#fc7968':'#d84d66';
      c.beginPath();c.moveTo(x,360);c.lineTo(tip,y+17);c.lineTo(tip+3,y);c.moveTo(tip,y+17);c.lineTo(tip-8,y+8);c.stroke();
      oval(tip+3,y,4+Math.sin(time*2+j),4,'#ffd69a');
    }
  }
  // Intersecting moving wave fronts concentrate light on the sand.
  c.strokeStyle='#fffedc64';c.lineWidth=2;
  for(let j=0;j<10;j++){
    c.beginPath();
    for(let x=0;x<W;x+=5)c.lineTo(x,352+j*6+6*Math.sin(x*.052+time+j*.8)+3*Math.cos(x*.085-time*.7-j));
    c.stroke();
  }
  if(!options.light){c.fillStyle='#001331ad';c.fillRect(0,0,W,400)}
  if(options.air)for(let i=0;i<33;i++){
    const y=360-(time*55+i*83)%370;
    oval(W*.14+10*Math.sin(i+y*.04),y,2+i%4,2+i%4,'#dfffff77');c.stroke();
  }
  for(const p of food)oval(p.x,p.y,3,3,'#ffc37a');
  school.forEach(paintFish);
  if(options.hunter)paintFish(predator);
  c.fillStyle='rgba(66,156,43,'+water.algae*.42+')';c.fillRect(0,0,W,400);
  c.fillStyle='rgba(116,103,38,'+water.waste*.32+')';c.fillRect(0,0,W,400);
}
reset();
let last=0,renderTime=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!paused && !document.hidden){
    time+=dt;
    step(water,dt,school.length+Number(options.hunter),options.light,options.air,+$('heat').value);
    for(const p of food) p.y+=dt*27;
    food=food.filter(p=>{
      if(p.y<350)return true;
      water.waste=Math.min(1,water.waste+.05);return false;
    });
    if(options.hunter)swim(predator,dt);
    for(const f of school)swim(f,dt);
    renderTime+=dt;
    if(!use3D || renderTime>=1/30){renderTime%=1/30;draw()}
    if(Math.floor(time*5)!==Math.floor((time-dt)*5))report();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

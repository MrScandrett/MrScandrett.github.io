/* Phase 3 · interactive atmospheric cross-section and experiments. */
(function () {
  'use strict';
  const E = window.AtmosphereEngine;
  const $ = id => document.getElementById('ww-atm-'+id);
  const lab = $('canvas')?.closest('.ww-atm-lab');
  if (!E || !lab || !window.SimKit) return;
  const canvas = $('canvas');
  const fields = ['alt','heat','lift','inversion','lat','rotation-lat','time','rotating'];
  const defaults = {alt:0,heat:12,lift:1,inversion:false,lat:15,'rotation-lat':45,time:90,rotating:true};
  const modes = {
    layers:{title:'Vertical cross-section',legend:[['#fdd47f','Altitude probe'],['#8bc9fa','Atmospheric bands']],challenge:'Try this: climb past 12 km. Why does weather happen so close to the surface?'},
    parcel:{title:'Solar heating & dry-air parcel',legend:[['#85d9ff','Surrounding air'],['#ffbb72','Dry parcel temperature'],['#ba9cf6','Inversion (when enabled)']],challenge:'Try this: turn on the inversion and reduce heating. Can the lifted parcel become colder than its surroundings?'},
    winds:{title:'Idealized north–south circulation',legend:[['#ffcb77','Warmer / rising'],['#7acfff','Cooler / sinking']],challenge:'Try this: compare 0°, 30° and 60° in both hemispheres. Where does air tend to rise and sink?'},
    rotation:{title:'Northward parcel on a rotating Earth',legend:[['#ffce7d','Rotating-frame path'],['#8bc9fa','No-rotation reference']],challenge:'Try this: compare 45° N, the equator and 45° S, then switch Earth rotation off.'}
  };
  let mode = 'layers';
  const v = key => $(key).type === 'checkbox' ? $(key).checked : Number($(key).value);
  const num = (n,d=1) => n.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
  const latText = n => n === 0 ? '0° · Equator' : Math.abs(n)+'° '+(n>0?'N':'S');
  const altText = n => n<1 ? Math.round(n*1000)+' m' : num(n,n<100?1:0)+' km';
  const grid = pairs => '<dl class="ww-atm-read-grid">'+pairs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
  function reading(title, pairs, note) {
    $('reading').innerHTML = '<h3>'+title+'</h3>'+grid(pairs)+'<p>'+note+'</p>';
  }
  function updateRead() {
    $('scene-title').textContent = modes[mode].title;
    $('legend').innerHTML = modes[mode].legend.map(([color,label])=>'<span><i style="background:'+color+'"></i>'+label+'</span>').join('');
    $('challenge').textContent = modes[mode].challenge;
    if (mode === 'layers') {
      const km=E.altitudeAt(v('alt')), layer=E.layerAt(km), p=E.profile(km);
      $('alt-out').textContent=altText(km);
      $('alt').setAttribute('aria-valuetext',altText(km)+', '+layer.name);
      lab.querySelectorAll('[data-atm-layer]').forEach(b=>b.setAttribute('aria-pressed',String(E.layers[+b.dataset.atmLayer]===layer)));
      const pressure = p ? (p.pressure>=1?num(p.pressure):p.pressure.toPrecision(3))+' hPa' : 'Not modeled';
      const fraction = p ? (p.pressurePercent>=1?num(p.pressurePercent):p.pressurePercent.toPrecision(2))+'%' : 'Very sparse';
      reading(layer.name,[['Altitude',altText(km)],['Reference pressure',pressure],['Reference temp.',p?num(p.temperature)+' °C':'Variable'],['Sea-level pressure fraction',fraction]],layer.feature+'. '+layer.detail+' '+layer.trend+'.');
      canvas.setAttribute('aria-label','Five enlarged atmosphere layers. Probe at '+altText(km)+' in the '+layer.name+'.');
    } else if (mode==='parcel') {
      const z=v('lift'), heat=v('heat'), inversion=v('inversion'), p=E.parcel(z,heat,inversion);
      $('heat-out').textContent='+'+heat+' °C';
      $('lift-out').textContent=altText(z);
      const state=p.delta>0.1?'Positive buoyancy':p.delta<-.1?'Negative buoyancy':'Near-neutral buoyancy';
      reading(state,[['Parcel temperature',num(p.temp)+' °C'],['Surrounding air',num(p.ambient)+' °C'],['Temp. difference',(p.delta>0?'+':'')+num(p.delta)+' °C'],['Parcel volume',num(p.expansion,2)+'×']],(p.delta>0.1?'The warmer parcel tends to rise.':p.delta<-.1?'The colder parcel tends to sink; lifting it requires forcing.':'The parcel is near the same temperature as its surroundings.')+' Lower pressure lets the lifted parcel expand and cool at 9.8 °C/km.');
      canvas.setAttribute('aria-label','Cross-section and temperature profiles at '+altText(z)+'. '+state+'.');
    } else if (mode==='winds') {
      const lat=v('lat'), b=E.belt(lat);
      $('lat-out').textContent=latText(lat);
      lab.querySelectorAll('[data-atm-lat]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.atmLat)===lat)));
      reading(b.name,[['Latitude',latText(lat)],['Cell',b.cell],['Vertical / surface flow',b.vertical],['Pressure belt',b.pressure]],b.wind+'. The Sun heats low latitudes more strongly on average; heat transport, Earth rotation and midlatitude weather organize the circulation.');
      canvas.setAttribute('aria-label','Six idealized circulation cells between the south pole and north pole. Selected '+latText(lat)+': '+b.name+'.');
    } else {
      const lat=v('rotation-lat'), min=v('time'), rotate=v('rotating'), p=E.coriolis(lat,min*60,rotate);
      $('rotation-lat-out').textContent=latText(lat); $('time-out').textContent=min+' min';
      const direction=Math.abs(p.x)<1?'Straight north':p.x>0?'Deflected right (east)':'Deflected left (west)';
      reading(direction,[['Latitude',latText(lat)],['East/west displacement',num(Math.abs(p.x)/1000)+' km '+(p.x>1?'E':p.x<-1?'W':'')],['Northward displacement',num(p.y/1000)+' km'],['Initial speed','20 m/s']],!rotate?'With rotation off, the model travels straight north.':lat===0?'The horizontal Coriolis parameter is zero at the equator.':'Earth’s rotation turns moving air '+(lat>0?'to its right in the Northern Hemisphere.':'to its left in the Southern Hemisphere.')+' Coriolis changes direction, not speed in this idealized experiment.');
      canvas.setAttribute('aria-label','Coriolis path at '+latText(lat)+' after '+min+' minutes. '+direction+'.');
    }
  }
  // Drawing helpers. The scientific charts use a constant dark plotting surface
  // (like the surrounding weather instruments) with high-contrast plot marks.
  function text(c,s,x,y,color='#e5f4ff',size=12,align='left',bold=false) {
    c.fillStyle=color;c.font=(bold?'700 ':'500 ')+size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
  }
  function line(c,x1,y1,x2,y2,color,width=1,dash=[]) {
    c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);
  }
  function dot(c,x,y,r,color) {c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function arrow(c,x1,y1,x2,y2,color,width=2) {
    line(c,x1,y1,x2,y2,color,width);
    const a=Math.atan2(y2-y1,x2-x1),r=6+width;
    c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-r*Math.cos(a-.5),y2-r*Math.sin(a-.5));c.lineTo(x2-r*Math.cos(a+.5),y2-r*Math.sin(a+.5));c.closePath();c.fillStyle=color;c.fill();
  }
  function graphLine(c,points,color,width=2,dashed=false) {
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashed?[5,4]:[]);
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
  }
  function layers(c,w,h) {
    const top=13, bottom=h-22, height=bottom-top, band=height/5, left=8, right=w-9, wide=w>500;
    const fills=[['#477bb1','#203f72'],['#264b76','#132f53'],['#233761','#14203f'],['#182b4d','#101b34'],['#111e35','#080e1e']];
    const names=['Weather • clouds','Ozone layer','Meteors','Aurora • ISS','Toward space'];
    const km=E.altitudeAt(v('alt')), active=E.layerAt(km);
    for(let i=0;i<5;i++) {
      const l=E.layers[i], y=bottom-(i+1)*band;
      const g=c.createLinearGradient(0,y,0,y+band);g.addColorStop(0,fills[i][1]);g.addColorStop(1,fills[i][0]);c.fillStyle=g;c.fillRect(left,y,right-left,band);
      line(c,left,y,right,y,'#678aa9',.8);
      if(active===l){c.strokeStyle='#ffcf7d';c.lineWidth=2;c.strokeRect(left+1,y+1,right-left-2,band-2);}
      const labelX=left+10;
      text(c,l.name,labelX,y+band*.3,'#fff',wide?15:13,'left',true);
      text(c,l.low+'–'+l.high.toLocaleString('en-US')+' km',labelX,y+band*.72,'#cfe4f8',11);
      const featureX=wide?right-12:right-9;
      text(c,names[i],featureX,y+band*.52,'#e1eeff',wide?13:10,'right');
      // Symbolic particles: progressively sparser. Not a quantitative density plot.
      if(wide){
        const center=w*.56;
        for(let j=0;j<Math.max(1,15-i*4);j++){
          const px=center+(j%5-2)*11,py=y+band*.3+Math.floor(j/5)*8;
          dot(c,px,py,1.5,'#9cdafa77');
        }
      }
    }
    const y=bottom-v('alt')/500*height;
    // Keep the probe between the two text columns, rather than crossing labels.
    const probeX=w*.5;
    line(c,probeX-10,y,probeX+10,y,'#ffd18a',2);dot(c,probeX,y,4,'#ffd18a');
    c.fillStyle='#224a42';c.fillRect(left,bottom,right-left,8);
    text(c,'Earth’s surface',left+5,h-5,'#bce6cf',10);
    text(c,'Bands enlarged · not to scale',right,h-5,'#bbd6eb',10,'right');
  }
  function parcel(c,w,h) {
    const z=v('lift'), heat=v('heat'), inverse=v('inversion'), p=E.parcel(z,heat,inverse);
    const top=24,bottom=h-30,H=bottom-top, y=km=>bottom-km/5*H;
    const divide=Math.round(w*.34), gx=divide+33, gr=w-12, x=t=>gx+(t+50)/100*(gr-gx);
    const bg=c.createLinearGradient(0,top,0,bottom);bg.addColorStop(0,'#182d52');bg.addColorStop(1,inverse?'#42627c':'#527e9e');
    c.fillStyle=bg;c.fillRect(8,top,divide-12,H);
    c.fillStyle='#324e36';c.fillRect(8,bottom,divide-12,11);
    if(inverse){c.fillStyle='#ba9cf649';c.fillRect(8,y(1),divide-12,bottom-y(1));text(c,'Inversion',divide/2,y(.5),'#e7d5ff',10,'center',true);}
    const center=(divide+5)/2;
    if(!inverse){
      const sunX=8+(divide-12)*.2;
      dot(c,sunX,top+19,9,'#fbd77b');
      arrow(c,sunX,top+31,sunX,bottom-8,'#ffdb8b',2);
    }
    const cy=y(z),r=Math.min((divide-20)/4,Math.max(7,12*Math.cbrt(p.expansion)));
    if(p.delta>.1 && cy>top+20) arrow(c,center+Math.min(22,divide/4),Math.min(bottom-2,cy+18),center+Math.min(22,divide/4),Math.max(top+2,cy-26),'#ffe0a2',2);
    if(p.delta<-.1 && cy<bottom-20) arrow(c,center+Math.min(22,divide/4),Math.max(top+2,cy-20),center+Math.min(22,divide/4),Math.min(bottom-2,cy+26),'#91dfff',2);
    dot(c,center-3,cy,r,p.delta>=0?'#ffc078':'#8bd2f6');c.beginPath();c.arc(center-3,cy,r,0,2*Math.PI);c.strokeStyle='#ffe9bf';c.lineWidth=1.5;c.stroke();
    text(c,'Air parcel',center,13,'#e5f4ff',11,'center',true);
    text(c,inverse?'Cool ground':'Solar heating',center,bottom+20,'#e0ecf5',10,'center');
    // Temperature sounding: height increases up; temperature increases right.
    c.fillStyle='#0b233b';c.fillRect(gx,top,gr-gx,H);
    if(inverse){c.fillStyle='#ba9cf62a';c.fillRect(gx,y(1),gr-gx,bottom-y(1));}
    for(let i=0;i<=5;i++){line(c,gx,y(i),gr,y(i),'#42637c',.7);text(c,i+' km',gx-4,y(i),'#cce0f4',10,'right');}
    for(let t=-40;t<=40;t+=20){line(c,x(t),top,x(t),bottom,'#315371',.7);text(c,t+'°',x(t),bottom+13,'#cce0f4',10,'center');}
    const env=[],parcel=[];
    for(let i=0;i<=50;i++){const k=i/10;env.push([x(E.environment(k,inverse)),y(k)]);parcel.push([x(E.parcel(k,heat,inverse).temp),y(k)]);}
    graphLine(c,env,'#85d9ff',2.5);graphLine(c,parcel,'#ffbb72',2.5);
    line(c,gx,y(z),gr,y(z),'#fae6a8',1.2,[4,3]);
    dot(c,x(p.ambient),y(z),4,'#85d9ff');dot(c,x(p.temp),y(z),4,'#ffbb72');
    text(c,'Temperature (°C)',(gx+gr)/2,13,'#e5f4ff',11,'center',true);
    text(c,'Dry model · height vs temperature',(gx+gr)/2,h-5,'#b8d5eb',10,'center');
  }
  function winds(c,w,h) {
    const left=19,right=w-19,top=34,bottom=h-53, span=right-left, x=lat=>left+(lat+90)/180*span;
    const yTop=top+24,yBottom=bottom-20;const lat=v('lat');
    const bg=c.createLinearGradient(left,0,right,0);bg.addColorStop(0,'#1c4566');bg.addColorStop(.5,'#815c39');bg.addColorStop(1,'#1c4566');c.fillStyle=bg;c.fillRect(left,top,span,bottom-top);
    text(c,'Less solar energy',left,15,'#b3d9ec',10);
    text(c,'More',x(0),15,'#ffe0a1',11,'center',true);
    text(c,'Less solar energy',right,15,'#b3d9ec',10,'right');
    for(let a=-90;a<=90;a+=30){
      const rising=a===0||Math.abs(a)===60, color=rising?'#ffcb77':'#7acfff';
      line(c,x(a),top,x(a),bottom,'#dee7ef80',1,[4,4]);
      const label=a===0?'0°':Math.abs(a)+'°'+(a>0?'N':'S');
      text(c,label,x(a),bottom+12,'#e5f4ff',10,'center');
      text(c,rising?'L':'H',x(a),bottom+28,color,11,'center',true);
      const mid=(yTop+yBottom)/2;
      arrow(c,x(a),rising?mid+15:mid-15,x(a),rising?mid-15:mid+15,color,2.2);
    }
    for(let a=-90;a<90;a+=30){
      const b=a+30, rise=(a===0||Math.abs(a)===60), r=x(rise?a:b), s=x(rise?b:a), direction=Math.sign(s-r);
      const gap=Math.min(7,Math.abs(s-r)/6), r0=r+direction*gap,s0=s-direction*gap;
      line(c,r0,yBottom,r0,yTop,'#ffcb77',1.5);arrow(c,r0,yTop,s0,yTop,'#f6ce89',2);
      line(c,s0,yTop,s0,yBottom,'#7acfff',1.5);arrow(c,s0,yBottom,r0,yBottom,'#7acfff',2);
      const cell=Math.abs((a+b)/2)<30?'Hadley':Math.abs((a+b)/2)<60?'Ferrel':'Polar';
      text(c,cell,(r+s)/2,(yTop+yBottom)/2,'#f3f8ff',w>420?11:9,'center',true);
    }
    const sx=x(lat);line(c,sx,top-3,sx,bottom+1,'#fff4c7',2,[4,3]);dot(c,sx,bottom,4,'#fff4c7');
    text(c,w>500?'L = low pressure • H = high pressure':'L / H = low / high pressure',w/2,h-7,'#bfd9ea',10,'center');
  }
  function rotation(c,w,h) {
    const lat=v('rotation-lat'), min=v('time'), rotate=v('rotating'), t=min*60,p=E.coriolis(lat,t,rotate);
    const scale=Math.min((w-50)/180,(h-52)/150), ox=w/2,oy=h-27, X=m=>ox+m/1000*scale,Y=m=>oy-m/1000*scale;
    const xMax=Math.floor((w/2-20)/scale/20)*20;
    for(let k=-xMax;k<=xMax;k+=20){
      line(c,ox+k*scale,17,ox+k*scale,oy,'#27455e',.8);
      if(k%40===0)text(c,k===0?'0':Math.abs(k)+(k<0?' W':' E'),ox+k*scale,oy+13,'#b3cde2',10,'center');
    }
    for(let k=0;k<=140;k+=20){
      const py=Y(k*1000);line(c,ox-xMax*scale,py,ox+xMax*scale,py,'#27455e',.8);
      if(k%40===0&&k>0)text(c,k+' km',ox-xMax*scale+4,py-7,'#b3cde2',10);
    }
    arrow(c,ox,oy,ox,15,'#9dbbd2',1.4);text(c,'N',ox,8,'#e7f7ff',12,'center',true);text(c,'Displacement · km',w-10,8,'#b3cde2',10,'right');
    line(c,ox,oy,ox,Y(20*t),'#8bc9fa',2.2,[6,4]);
    const points=[];
    for(let i=0;i<=60;i++){const q=E.coriolis(lat,t*i/60,rotate);points.push([X(q.x),Y(q.y)]);}
    graphLine(c,points,'#ffce7d',3);dot(c,X(p.x),Y(p.y),5,'#ffce7d');
    dot(c,ox,oy,3,'#fff');text(c,'Start',ox+8,oy-7,'#e5f4ff',10);
  }
  // SimKit handles DPR and resize even after Weather Watch reveals this workspace.
  function draw(c,w,h) {
    if(w<40||h<40)return;
    c.clearRect(0,0,w,h);c.fillStyle='#081b30';c.fillRect(0,0,w,h);
    ({layers,parcel,winds,rotation})[mode](c,w,h);
  }
  const surface=SimKit.canvas2d(canvas,{box:canvas.parentElement,onResize:draw});
  function update(){updateRead();draw(surface.ctx,surface.width,surface.height);}
  function setMode(next) {
    if(!modes[next])return;mode=next;
    lab.querySelectorAll('[data-atm-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.atmMode===mode)));
    lab.querySelectorAll('[data-atm-panel]').forEach(p=>p.hidden=p.dataset.atmPanel!==mode);
    update();
  }
  fields.forEach(key=>$(key).addEventListener('input',update));
  lab.querySelectorAll('[data-atm-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.atmMode)));
  lab.querySelectorAll('[data-atm-layer]').forEach(b=>b.addEventListener('click',()=>{$('alt').value=Number(b.dataset.atmLayer)*100+25;update();}));
  lab.querySelectorAll('[data-atm-lat]').forEach(b=>b.addEventListener('click',()=>{$('lat').value=b.dataset.atmLat;update();}));
  $('reset').addEventListener('click',()=>{
    const keys={layers:['alt'],parcel:['heat','lift','inversion'],winds:['lat'],rotation:['rotation-lat','time','rotating']}[mode];
    keys.forEach(key=>{$(key)[$(key).type==='checkbox'?'checked':'value']=defaults[key];});update();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='layers')return;
    const r=canvas.getBoundingClientRect(),p=(r.height-22-(e.clientY-r.top))/(r.height-35);
    $('alt').value=Math.round(Math.max(0,Math.min(1,p))*500);update();
  });
  window.addEventListener('ww:workspacechange',e=>{if(e.detail?.tool==='atmosphere-column'){surface.resize();update();}});
  update();
})();

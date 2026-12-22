// Reserve director's headquarters: the regional map (streamed terrain, zones,
// herds), the Finance / Land / Wildlife / Saves panels, saves and the
// performance readout. script.js hands over a small bridge in mount().
(function(){
'use strict'
const Core=window.RainwardCore
if(!Core)return
const {WORLD,CELL}=Core,{ask}=window.RainwardKit,Kit=window.RainwardKit
const $=s=>document.querySelector(s)
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
const money=n=>(n<0?'−$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US')
const SAVE_KEY='rainward.reserve.v1'
let api,S                       // bridge from script.js, reserve state
let visible=false,pane='camp',tool='inspect',zoneType='tourism',overlay='terrain',showRoute=false,showPerf=false
const cam={x:Core.CAMP.x,y:Core.CAMP.y,scale:220}
let canvas,ctx,drawing=null,pending=null,hover=null,tileVersion=0,needsFrame=true,lastSave='',routeCache=null
const herdTrail=new Map()
// Extension points used by director-ops.js (and later systems).
const extraPanes=[],extraTools=[],layers=[],pickers=[]
let hiddenLayers=new Set()
try{hiddenLayers=new Set(JSON.parse(localStorage.getItem('rainward.layers.hidden')||'[]'))}catch{}
const perf={fps:0,frames:0,since:performance.now(),tileMs:0,tiles:0,drawMs:0}

// ---------- Saves ----------
function loadSaved(){
  try{
    const text=localStorage.getItem(SAVE_KEY)
    if(!text)return null
    const data=JSON.parse(text)
    return {reserve:Core.deserialize(data.reserve),local:data.local||null}
  }catch(error){console.warn('Rainward save ignored',error);return null}
}
function save(reason){
  if(!api)return
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({savedAt:Date.now(),reserve:Core.serialize(S),local:api.localState()}))
    lastSave=(reason||'Saved')+' · '+api.dateLabel()
  }catch{lastSave='Browser storage unavailable or full. Export a save file instead.'}
  if(pane==='saves')renderPane()
}

// ---------- Terrain sampling ----------
let fields=null
function buildFields(){
  const R=S.region,n=Core.N
  fields={farm:new Float32Array(n),village:new Float32Array(n),wet:new Float32Array(n)}
  for(let i=0;i<n;i++){fields.farm[i]=R.landuse[i]===1;fields.village[i]=R.landuse[i]===2;fields.wet[i]=R.wetland[i]}
}
function bil(a,x,y){
  const C=WORLD.cols,Rn=WORLD.rows,fx=x/CELL-.5,fy=y/CELL-.5
  const c=Math.floor(fx),r=Math.floor(fy),tx=fx-c,ty=fy-r
  const c0=c<0?0:c>=C?C-1:c,c1=c+1>=C?C-1:c+1<0?0:c+1,r0=r<0?0:r>=Rn?Rn-1:r,r1=r+1>=Rn?Rn-1:r+1<0?0:r+1
  const a00=a[r0*C+c0],a10=a[r0*C+c1],a01=a[r1*C+c0],a11=a[r1*C+c1]
  return a00+(a10-a00)*tx+(a01-a00)*ty+(a00-a10-a01+a11)*tx*ty
}
const FIELD_COLORS=[[201,178,107],[167,162,79],[143,156,72],[214,192,138],[184,150,92]]
// One pixel of ground. Detail noise scales with zoom, so there is texture at every
// level and no visible cell edges.
function groundColor(x,y,pxPerKm,out){
  const v=Core.vnoise,rain=Core.RAIN[api.month()]
  const grass=bil(S.grass,x,y),wood=bil(S.wood,x,y),degr=bil(S.degr,x,y),inv=bil(S.invasive,x,y),burnt=bil(S.burnt,x,y)
  const e=bil(S.region.elev,x,y),gx=bil(S.region.elev,x+.12,y)-e,gy=bil(S.region.elev,x,y+.12)-e
  const jitter=(v(x*7,y*7,91)-.5)*.5
  const farm=bil(fields.farm,x,y)+jitter>.5,village=bil(fields.village,x,y)+jitter*.6>.5
  const wet=bil(fields.wet,x,y)+(v(x*9,y*9,92)-.5)*.6>.5
  const green=Math.min(1,grass*(.35+rain*.75))
  let r=205-60*green,g=168-8*green,b=95-40*green
  // Bare, trampled soil and invasive thicket.
  r+=(185-r)*degr*.55;g+=(140-g)*degr*.55;b+=(98-b)*degr*.55
  r+=(122-r)*inv*.45;g+=(128-g)*inv*.45;b+=(86-b)*inv*.45
  if(wet){
    const flecks=v(x*60,y*60,93)>.62
    r=flecks?78:70;g=flecks?150:128;b=flecks?150:96
  }
  if(farm){
    const k=Math.floor(x*5.5+y*1.3+v(x*2,y*2,94)*2)*31+Math.floor(y*6.5-x*.8)
    const c=FIELD_COLORS[(k>>>0)%FIELD_COLORS.length]
    r=c[0];g=c[1];b=c[2]
    if(pxPerKm>900&&Math.sin((x*.97+y*.24)*260)>.6){r*=.9;g*=.9;b*=.9}
  }
  // Tree canopies: blobs sized for ~25 m crowns once zoomed in.
  const f=Math.max(3,Math.min(30,pxPerKm/6))
  if(!farm&&!wet&&v(x*f,y*f,95)+(v(x*f*2.1,y*f*2.1,96)-.5)*.35<wood*.85){
    const shade=.65+.35*v(x*f*3,y*f*3,97)
    r=58*shade+20;g=82*shade+18;b=38*shade+10
  }
  if(village){
    const roof=pxPerKm>600&&v(x*90,y*90,98)>.7
    r=roof?(v(x*40,y*40,99)>.5?214:140):168;g=roof?(v(x*40,y*40,99)>.5?205:92):134;b=roof?192:98
  }
  if(burnt>.05){const k=Math.min(1,burnt*1.4);r+=(60-r)*k;g+=(52-g)*k;b+=(46-b)*k}
  // Hillshade (light from the north-west) brings out the escarpment.
  const light=Math.max(.72,Math.min(1.18,1+(-gx-gy)*2.2))+(v(x*f*.6,y*f*.6,100)-.5)*.1
  out[0]=r*light;out[1]=g*light;out[2]=b*light
}

// ---------- Tile streaming ----------
// Tiles are 256 backing pixels; level z covers 10/2^z km per tile. Missing tiles
// draw from a coarser cached level while they render, a few per frame.
const TILE=256,tiles=new Map(),MAX_TILES=220
const tileKm=z=>10/2**z
function tileKey(z,tx,ty){return z+'/'+tx+'/'+ty}
function renderTile(z,tx,ty){
  const t0=performance.now(),km=tileKm(z),pxPerKm=TILE/km/2
  const c=el('canvas',{width:TILE,height:TILE}),g=c.getContext('2d'),img=g.createImageData(TILE,TILE),d=img.data,out=[0,0,0]
  for(let py=0;py<TILE;py++)for(let px=0;px<TILE;px++){
    const x=(tx+(px+.5)/TILE)*km,y=(ty+(py+.5)/TILE)*km,o=(py*TILE+px)*4
    if(x<0||y<0||x>WORLD.w||y>WORLD.h){d[o]=226;d[o+1]=212;d[o+2]=174;d[o+3]=255;continue}
    groundColor(x,y,pxPerKm,out)
    d[o]=out[0];d[o+1]=out[1];d[o+2]=out[2];d[o+3]=255
  }
  g.putImageData(img,0,0)
  const key=tileKey(z,tx,ty)
  tiles.delete(key);tiles.set(key,{canvas:c,version:tileVersion})
  while(tiles.size>MAX_TILES)tiles.delete(tiles.keys().next().value)
  perf.tileMs=perf.tileMs*.8+(performance.now()-t0)*.2;perf.tiles++
}
function levelFor(scale){return Math.max(0,Math.min(9,Math.round(Math.log2(scale*2*10/TILE))))}
function drawTiles(){
  const z=levelFor(cam.scale),km=tileKm(z),view=viewBounds()
  const tx0=Math.floor(view.x0/km),tx1=Math.floor(view.x1/km),ty0=Math.floor(view.y0/km),ty1=Math.floor(view.y1/km)
  const queue=[]
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    if((tx+1)*km<0||(ty+1)*km<0||tx*km>WORLD.w||ty*km>WORLD.h)continue
    const t=tiles.get(tileKey(z,tx,ty))
    const p=toScreen({x:tx*km,y:ty*km}),size=km*cam.scale*2+.5
    if(t)ctx.drawImage(t.canvas,p.x*2,p.y*2,size,size)
    else drawFallback(z,tx,ty,p,size)
    if(!t||t.version!==tileVersion){
      const center=toScreen({x:(tx+.5)*km,y:(ty+.5)*km})
      queue.push({z,tx,ty,d:Math.hypot(center.x-480,center.y-300)+(t?2000:0)})
    }
  }
  queue.sort((a,b)=>a.d-b.d)
  const start=performance.now()
  for(const q of queue){
    if(performance.now()-start>9)break
    renderTile(q.z,q.tx,q.ty)
    const t=tiles.get(tileKey(q.z,q.tx,q.ty)),p=toScreen({x:q.tx*km,y:q.ty*km})
    ctx.drawImage(t.canvas,p.x*2,p.y*2,km*cam.scale*2+.5,km*cam.scale*2+.5)
  }
  if(queue.length)needsFrame=true
}
function drawFallback(z,tx,ty,p,size){
  for(let up=1;up<=z;up++){
    const pz=z-up,f=2**up,t=tiles.get(tileKey(pz,Math.floor(tx/f),Math.floor(ty/f)))
    if(!t)continue
    const sx=((tx%f+f)%f)/f*TILE,sy=((ty%f+f)%f)/f*TILE,sw=TILE/f
    ctx.drawImage(t.canvas,sx,sy,sw,sw,p.x*2,p.y*2,size,size)
    return
  }
  ctx.fillStyle='#b9ad78';ctx.fillRect(p.x*2,p.y*2,size,size)
}

// ---------- Camera ----------
const toScreen=p=>({x:480+(p.x-cam.x)*cam.scale,y:300+(p.y-cam.y)*cam.scale})
const toWorld=p=>({x:cam.x+(p.x-480)/cam.scale,y:cam.y+(p.y-300)/cam.scale})
function viewBounds(){const a=toWorld({x:0,y:0}),b=toWorld({x:960,y:600});return {x0:a.x,y0:a.y,x1:b.x,y1:b.y}}
function clampCam(){
  cam.scale=Math.max(20,Math.min(9000,cam.scale))
  cam.x=Math.max(-2,Math.min(WORLD.w+2,cam.x));cam.y=Math.max(-2,Math.min(WORLD.h+2,cam.y))
  needsFrame=true
}
function zoomAt(factor,pt={x:480,y:300}){
  const before=toWorld(pt)
  cam.scale*=factor;clampCam()
  const after=toWorld(pt)
  cam.x+=before.x-after.x;cam.y+=before.y-after.y;clampCam()
}
const clientPoint=e=>screenPoint({clientX:e.x,clientY:e.y})
const screenPoint=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*600/r.height}}

// ---------- Map drawing ----------
// The region is drawn as a folded survey sheet: paper margin, neatline, compass rose.
const PAPER='#e2d4ae',INK='#2b2416',STENCIL='"Kit Stencil",system-ui',PRINT='"Kit Print",Georgia,serif'
function path(points){
  ctx.beginPath()
  points.forEach((p,i)=>{const q=toScreen(p);i?ctx.lineTo(q.x*2,q.y*2):ctx.moveTo(q.x*2,q.y*2)})
}
let maskCanvas
function outlineUnion(polys,color,fill,width){
  maskCanvas??=el('canvas',{width:1920,height:1200})
  const m=maskCanvas.getContext('2d')
  m.clearRect(0,0,1920,1200)
  const trace=poly=>{m.beginPath();poly.forEach((p,i)=>{const q=toScreen(p);i?m.lineTo(q.x*2,q.y*2):m.moveTo(q.x*2,q.y*2)});m.closePath()}
  m.lineJoin='round';m.strokeStyle=color;m.lineWidth=width*2
  for(const poly of polys){trace(poly);m.stroke()}
  m.globalCompositeOperation='destination-out'
  for(const poly of polys){trace(poly);m.fill()}
  m.globalCompositeOperation='source-over'
  if(fill){m.fillStyle=fill;for(const poly of polys){trace(poly);m.fill()}}
  ctx.drawImage(maskCanvas,0,0)
}
let overlayCanvas,overlayKey=''
function drawOverlay(){
  if(overlay==='terrain')return
  const key=overlay+'/'+S.day
  if(key!==overlayKey){
    overlayCanvas??=el('canvas',{width:WORLD.cols,height:WORLD.rows})
    const g=overlayCanvas.getContext('2d'),img=g.createImageData(WORLD.cols,WORLD.rows)
    const water=Core.isDry(api.month())?S.dryWater:S.wetWater
    const density=new Float32Array(Core.N)
    if(overlay==='wildlife')for(const h of S.herds){
      const v=Core.Science?Core.Science.view(S,h):h
      if(!v||v.age>60)continue
      const c=Math.floor(v.x/CELL),r=Math.floor(v.y/CELL)
      for(let dr=-4;dr<=4;dr++)for(let dc=-4;dc<=4;dc++){
        const cc=c+dc,rr=r+dr
        if(cc<0||rr<0||cc>=WORLD.cols||rr>=WORLD.rows)continue
        density[rr*WORLD.cols+cc]+=Math.sqrt(v.count)*Math.exp(-(dc*dc+dr*dr)/6)
      }
    }
    for(let i=0;i<Core.N;i++){
      let t=0
      // Grass and condition are measurements: unsurveyed ground stays grey.
      const known=Core.Science&&(overlay==='grass'||overlay==='condition'||overlay==='survey')?Core.Science.vegAt(S,i):undefined
      if(known===null){const o=i*4;img.data[o]=70;img.data[o+1]=70;img.data[o+2]=70;img.data[o+3]=overlay==='survey'?170:110;continue}
      if(overlay==='survey')t=Math.max(0,1-known.age/360)
      else if(overlay==='grass')t=known?known.grass:S.grass[i]
      else if(overlay==='condition')t=known?known.cond:1-Math.min(1,S.degr[i]*.8+S.invasive[i]*.5)
      else if(overlay==='water')t=1-Math.min(1,water[i]/4)
      else if(overlay==='wildlife')t=Math.min(1,density[i]/60)
      const o=i*4
      // Amber (low) to teal (high); readable on the terrain under it.
      img.data[o]=230-190*t;img.data[o+1]=120+60*t;img.data[o+2]=40+120*t;img.data[o+3]=overlay==='wildlife'?Math.round(200*t):150
    }
    g.putImageData(img,0,0);overlayKey=key
  }
  const a=toScreen({x:0,y:0})
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.75
  ctx.drawImage(overlayCanvas,a.x*2,a.y*2,WORLD.w*cam.scale*2,WORLD.h*cam.scale*2)
  ctx.restore()
}
function label(text,p,{size=13,color=INK,bg='rgba(246,237,212,.86)',bold=true}={}){
  const q=toScreen(p)
  if(q.x<-80||q.y<-20||q.x>1040||q.y>620)return
  size*=Kit.lettering(canvas)
  ctx.font=bold?'600 '+size*2.2+'px '+STENCIL:'italic '+size*2.2+'px '+PRINT;ctx.textAlign='center'
  const w=ctx.measureText(text).width+14
  ctx.fillStyle=bg;ctx.fillRect(q.x*2-w/2,q.y*2-size*1.3,w,size*2.3)
  ctx.fillStyle=color;ctx.fillText(text,q.x*2,q.y*2+size*.55)
}
function render(){
  if(!visible||!S)return
  const t0=performance.now()
  ctx.setTransform(1,0,0,1,0,0)
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,1920,1200)
  drawTiles()
  drawOverlay()
  const px=cam.scale*2
  // Rivers and roads stay vectors, so they are crisp at every zoom.
  ctx.lineCap=ctx.lineJoin='round'
  for(const road of S.region.roads){
    path(road.points);ctx.strokeStyle='#8a6a43';ctx.lineWidth=Math.max(2,.012*px);ctx.setLineDash([10,7]);ctx.stroke();ctx.setLineDash([])
  }
  const dry=Core.isDry(api.month())
  for(const river of S.region.rivers){
    if(!river.perennial&&dry){path(river.points);ctx.strokeStyle='#b08a5a';ctx.lineWidth=Math.max(1.5,river.width*px*.6);ctx.setLineDash([6,6]);ctx.stroke();ctx.setLineDash([]);continue}
    path(river.points);ctx.strokeStyle='#2f6f73';ctx.lineWidth=Math.max(2.5,river.width*px+3);ctx.stroke()
    ctx.strokeStyle='#5fb6b4';ctx.lineWidth=Math.max(1.5,river.width*px);ctx.stroke()
  }
  // Zones: translucent fill and a crisp outline per designation.
  for(const d of Core.DESIGNATIONS){
    const polys=S.zones.filter(z=>z.type===d.id).map(z=>z.poly)
    if(polys.length)outlineUnion(polys,d.color,d.color+'40',2.5)
  }
  outlineUnion(S.reserve.map(r=>r.poly),'#fff1b8','rgba(255,241,184,.07)',3)
  if(showRoute){
    routeCache??=Core.corridorReport(S)
    path(routeCache.path);ctx.strokeStyle='#ffe066';ctx.lineWidth=4;ctx.setLineDash([12,9]);ctx.stroke();ctx.setLineDash([])
  }
  for(const w of S.waterPoints){
    const q=toScreen(w)
    ctx.fillStyle='#1d5f8f';ctx.beginPath();ctx.arc(q.x*2,q.y*2,9,0,7);ctx.fill()
    ctx.fillStyle='#bfe9ff';ctx.beginPath();ctx.arc(q.x*2,q.y*2,4,0,7);ctx.fill()
  }
  drawNeatline()
  drawHerds()
  // Camp and the live study patch.
  const camp=toScreen(Core.CAMP),pw=Core.PATCH.w*px,ph=Core.PATCH.h*px
  if(pw>18){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(camp.x*2-pw/2,camp.y*2-ph/2,pw,ph);ctx.setLineDash([])}
  ctx.fillStyle='#ffca71';ctx.beginPath();ctx.moveTo(camp.x*2,camp.y*2-14);ctx.lineTo(camp.x*2+10,camp.y*2+6);ctx.lineTo(camp.x*2-10,camp.y*2+6);ctx.fill()
  label(pw<=18?'CAMP':Kit.lettering(canvas)>1.3?'Camp · double-tap to enter':'Live study patch · 95 × 60 m · double-click to enter',{x:Core.CAMP.x,y:Core.CAMP.y+Math.max(Core.PATCH.h/2,14/cam.scale)+12/cam.scale},{size:pw>18?12:11})
  if(cam.scale<900){
    for(const v of S.region.villages)label(v.name+' village',{x:v.x,y:v.y},{size:11,color:'#fff4d8',bg:'rgba(106,62,33,.88)'})
    label(Core.RANGES.wet.name,Core.RANGES.wet,{size:12,bold:false})
    label('Kito Escarpment',{x:Core.escarpX(14),y:14},{size:12,bold:false})
    label('Seronge Swamp',{x:21.6,y:8.6},{size:11,bold:false})
    label('Rainward River',{x:Core.mainRiverX(4),y:4},{size:11,bold:false,color:'#1c4a57'})
  }
  for(const layer of layers)if(!hiddenLayers.has(layer.id))layer.fn(ctx,px)
  if(drawing?.points){
    path(drawing.points)
    if(drawing.kind==='poly'){ctx.closePath();ctx.fillStyle='rgba(255,255,255,.15)';ctx.fill()}
    ctx.strokeStyle='#fff';ctx.lineWidth=drawing.kind==='brush'?Math.max(4,drawing.radius*px*2):3;ctx.globalAlpha=drawing.kind==='brush'?.45:1;ctx.stroke();ctx.globalAlpha=1
  }
  if(pending?.point){const q=toScreen(pending.point);ctx.strokeStyle='#ffe066';ctx.lineWidth=3;ctx.beginPath();ctx.arc(q.x*2,q.y*2,14,0,7);ctx.stroke()}
  if(pending?.points){path(pending.points);if(pending.kind==='poly')ctx.closePath();ctx.strokeStyle='#ffe066';ctx.lineWidth=pending.kind==='brush'?Math.max(4,pending.radius*px*2):3;ctx.globalAlpha=pending.kind==='brush'?.5:1;ctx.stroke();ctx.globalAlpha=1}
  if(hover&&(tool==='burn'||tool==='clear')){const q=toScreen(hover);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x*2,q.y*2,Math.max(6,brushRadius()*px),0,7);ctx.stroke()}
  drawScale()
  perf.drawMs=perf.drawMs*.8+(performance.now()-t0)*.2
}
function drawHerds(){
  const f=api.elapsed(),px=cam.scale*2
  const Sci=Core.Science
  for(const h of S.herds){
    // With monitoring (Phase 10), herds show where they were last seen, fading with age.
    const seen=Sci?Sci.view(S,h):{live:true,count:h.count,age:0}
    if(!seen||seen.age>120)continue
    let x,y
    if(seen.live){const trail=herdTrail.get(h.id)||{x0:h.x,y0:h.y,x1:h.x,y1:h.y};x=trail.x0+(trail.x1-trail.x0)*f;y=trail.y0+(trail.y1-trail.y0)*f}
    else{x=seen.x;y=seen.y}
    ctx.globalAlpha=seen.live?1:Math.max(.2,.75-seen.age/160)
    const sp=Core.SPECIES[h.k],n=Math.max(2,Math.min(28,Math.round(Math.sqrt(seen.count)/2)))
    const spread=Math.max(.06+Math.sqrt(seen.count)*.004,7/cam.scale),dot=Math.max(3.4,Math.min(7,.006*px))
    for(let j=0;j<n;j++){
      const a=j*2.39996+h.id,r=spread*Math.sqrt((j+.5)/n)
      const q=toScreen({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r*.7})
      if(q.x<-10||q.y<-10||q.x>970||q.y>610)continue
      ctx.fillStyle='rgba(20,16,12,.55)';ctx.beginPath();ctx.arc(q.x*2+1.5,q.y*2+1.5,dot,0,7);ctx.fill()
      ctx.fillStyle=sp.color;ctx.beginPath();ctx.arc(q.x*2,q.y*2,dot,0,7);ctx.fill()
    }
    if(!seen.live&&seen.age>=3&&cam.scale>50){const q=toScreen({x,y});ctx.fillStyle=PAPER;ctx.font='700 20px '+STENCIL;ctx.textAlign='center';ctx.fillText('?',q.x*2,q.y*2-spread*cam.scale*2-6)}
    ctx.globalAlpha=1
  }
}
function drawScale(){
  const target=120/cam.scale,steps=[.01,.025,.05,.1,.25,.5,1,2,5,10]
  const km=steps.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a)
  const w=km*cam.scale*2
  // Printed at the foot of the map, clear of the controls; a phone shows the whole sheet.
  const foot=sheetFoot(),x=foot.x-w/2-50,y=foot.y
  const k=Kit.lettering(canvas)
  ctx.font='600 '+26*k+'px '+STENCIL;ctx.textAlign='left'
  const text=km<1?km*1000+' m':km+' km',wide=w+ctx.measureText(text).width+48
  ctx.fillStyle='rgba(246,237,212,.9)';ctx.fillRect(x-16,y-8-22*k,wide,14+30*k-8*(k>1))
  ctx.fillStyle=INK;ctx.fillRect(x,y-12,w,8);ctx.fillStyle=PAPER;ctx.fillRect(x+w/4,y-10,w/4,4);ctx.fillRect(x+w*3/4,y-10,w/4-2,4)
  ctx.fillStyle=INK;ctx.fillText(text,x+w+14,y)
}
// The lowest clear spot on the sheet, in backing pixels: above the note that lies over the
// map on a wide screen, or at the sheet's own foot where the map stands alone.
function sheetFoot(){
  const r=canvas.getBoundingClientRect(),shown=canvas.parentElement.getBoundingClientRect(),px=1920/(r.width||1920)
  const note=[$('#regionConfirm'),$('#hint')].map(el=>el.getBoundingClientRect()).find(b=>b.height&&b.top>shown.top&&b.top<shown.bottom-1)
  return {x:((note?note.left+note.width/2:(shown.left+shown.right)/2)-r.left)*px,y:((note?note.top:shown.bottom)-r.top)*px-30}
}
function drawNeatline(){
  const a=toScreen({x:0,y:0}),w=WORLD.w*cam.scale*2,h=WORLD.h*cam.scale*2
  ctx.strokeStyle=INK;ctx.lineWidth=5;ctx.strokeRect(a.x*2-12,a.y*2-12,w+24,h+24)
  ctx.lineWidth=1.5;ctx.strokeRect(a.x*2-3,a.y*2-3,w+6,h+6)
  ctx.font='italic 30px '+PRINT;ctx.textAlign='center';ctx.fillStyle=INK
  ctx.fillText('Rainward and its neighbours · north at the top',a.x*2+w/2,a.y*2-28)
}

// ---------- Map interaction ----------
const brushRadius=()=>Math.max(.06,10/cam.scale)
function onDown(e){
  canvas.setPointerCapture(e.pointerId)
  const pt=screenPoint(e),world=toWorld(pt)
  pending=null;hideConfirm()
  if(tool==='inspect'||e.button===2||e.shiftKey){drawing={kind:'pan',from:pt,start:pt,moved:false};return}
  if(tool==='water'){quote({kind:'water',point:world});return}
  const custom=extraTools.find(t=>t.id===tool)
  if(custom?.kind==='point'){quote({kind:'point',point:world});return}
  drawing={kind:custom?custom.kind:tool==='burn'||tool==='clear'?'brush':'poly',points:[world],radius:brushRadius()}
  needsFrame=true
}
function onMove(e){
  const pt=screenPoint(e)
  hover=toWorld(pt)
  if(drawing?.kind==='pan'){
    if(Math.hypot(pt.x-drawing.start.x,pt.y-drawing.start.y)>4)drawing.moved=true
    cam.x-=(pt.x-drawing.from.x)/cam.scale;cam.y-=(pt.y-drawing.from.y)/cam.scale;drawing.from=pt;clampCam()
  }else if(drawing){
    const last=drawing.points.at(-1),p=toWorld(pt)
    if(Math.hypot(p.x-last.x,p.y-last.y)*cam.scale>4)drawing.points.push(p)
  }
  if(drawing||tool==='burn'||tool==='clear')needsFrame=true
}
function tapMap(w){if(!pickers.some(p=>(!p.layerId||!hiddenLayers.has(p.layerId))&&p.fn(w,cam.scale)))inspect(w)}
// Keyboard: Enter works the current tool at the crosshair, one point at a time.
function dropPoint(){
  const at={x:cam.x,y:cam.y},custom=extraTools.find(t=>t.id===tool)
  if(tool==='inspect'){tapMap(at);return}
  if(tool==='water'||custom?.kind==='point'){pending=null;hideConfirm();quote({kind:custom?'point':'water',point:at});$('#regionConfirm button:not([hidden])').focus();return}
  if(!drawing?.byKey){pending=null;hideConfirm();drawing={kind:custom?custom.kind:tool==='burn'||tool==='clear'?'brush':'poly',points:[],radius:brushRadius(),byKey:true}}
  drawing.points.push(at);needsFrame=true;Kit.play('pencil')
  say('Point '+drawing.points.length+' marked. Move with the arrow keys, Enter for the next point, F to finish.')
}
function onUp(e){
  if(drawing?.kind!=='pan'){finishDrawing();return}
  const moved=drawing.moved
  drawing=null
  if(!moved)tapMap(toWorld(screenPoint(e)))
}
function finishDrawing(){
  const d=drawing;drawing=null
  if(!d)return
  const pts=Core.simplify(d.points,2/cam.scale)
  if(d.kind==='line'){
    if(pts.length<2)return say('Hold and drag to draw a route.')
    quote({kind:'line',points:pts});return
  }
  if(d.kind==='poly'){
    if(pts.length<3||Core.polygonArea(pts)<.002)return say('Draw a closed shape: hold and trace around the area.')
    quote({kind:'poly',points:pts})
  }else quote({kind:'brush',points:pts,radius:d.radius})
  if(d.byKey&&pending)$('#regionConfirm button:not([hidden])').focus()
}
function inspect(p){
  if(p.x<0||p.y<0||p.x>WORLD.w||p.y>WORLD.h)return
  const i=Core.cellOf(p),R=S.region
  const water=(Core.isDry(api.month())?S.dryWater:S.wetWater)[i]
  const zones=Core.DESIGNATIONS.filter(d=>S.zoneCov[d.id][i]>.2).map(d=>d.name)
  const Sci=Core.Science
  const near=S.herds.map(h=>[h,Sci?Sci.view(S,h):{x:h.x,y:h.y,count:h.count,age:0}]).filter(([h,v])=>v&&v.age<=120&&Math.hypot(v.x-p.x,v.y-p.y)<.8)
    .map(([h,v])=>Core.SPECIES[h.k].name+' (~'+v.count+(v.age>=1?', seen '+Math.round(v.age)+' d ago':'')+')')
  const veg=Sci?Sci.vegAt(S,i):{grass:S.grass[i],cond:1-S.degr[i],inv:S.invasive[i],age:0}
  say([Core.ECO_REGIONS[R.eco[i]],S.reserveCov[i]>.3?'Inside reserve':'Outside reserve',...zones,
    ...(veg?['Grass '+Math.round(veg.grass*100)+'%','Condition '+Math.round(veg.cond*100)+'%',veg.inv>.15?'Invasive '+Math.round(veg.inv*100)+'%':'',Sci?'surveyed '+dayLabel(veg.day):'']:['Grass and condition not surveyed']),water<.2?'Water here':'Water '+water.toFixed(1)+' km',
    near.length?'Herds: '+near.join(', '):''].filter(Boolean).join(' · '))
}
function quote(job){
  pending=job
  let text,ok=true
  const m=api.month()
  const custom=extraTools.find(t=>t.id===tool)
  if(custom){({text,ok}=custom.quote(job));showConfirm(text,ok);needsFrame=true;return}
  if(job.kind==='water'){
    const k=Core.DIFFICULTY[S.difficulty].cost
    const cost=Math.round(Core.PRICES.waterPoint*k),upkeep=Math.round(Core.PRICES.waterUpkeep*k)
    text='Borehole and trough here: '+money(cost)+' now, '+money(upkeep)+' a month. Herds will gather and graze hard around it in the dry season.'
  }else if(tool==='lease'){
    const q=Core.leaseQuote(S,job.points)
    ok=q.ok
    text=q.ok?'Lease '+q.km2.toFixed(2)+' km²'+(q.farm>.02?' (incl. '+q.farm.toFixed(2)+' km² of farmland)':'')+': '+money(q.upfront)+' survey & legal now, then '+money(q.monthly)+' a month.'+(q.farm>.02?' Leasing farms upsets neighbours.':''):q.reason
  }else if(tool==='zone'){
    const q=Core.zoneQuote(S,job.points,zoneType),d=Core.designation(zoneType)
    ok=q.ok
    text=q.ok?d.name+' · '+q.km2.toFixed(2)+' km²: '+money(q.setup)+' setup, '+money(q.monthly)+' a month. '+d.purpose+'.':q.reason
  }else{
    const q=Core.brushQuote(S,tool==='burn'?'burn':'clear',job.points,job.radius)
    ok=q.km2>=.005
    text=!ok?'Crews work inside the reserve only.':(tool==='burn'?'Controlled burn':'Invasive removal')+' · '+q.km2.toFixed(2)+' km²: '+money(q.cost)+'.'+
      (tool==='burn'?(Core.RAIN[m]>.3?' Too wet to burn this month.':' Dry fuel burns well, but the fire may escape the line.'):' Disturbed ground needs time to recover.')
    if(tool==='burn'&&Core.RAIN[m]>.3)ok=false
  }
  showConfirm(text,ok)
  needsFrame=true
}
function apply(){
  const job=pending
  if(!job)return
  let result
  const custom=extraTools.find(t=>t.id===tool)
  if(job.kind==='action')result=job.run()
  else if(custom)result=custom.apply(job)
  else if(job.kind==='water')result=Core.addWaterPoint(S,job.point)
  else if(tool==='lease')result=Core.lease(S,job.points)
  else if(tool==='zone')result=Core.addZone(S,job.points,zoneType)
  else if(tool==='burn')result=Core.burn(S,job.points,job.radius,api.month())
  else result=Core.clearInvasives(S,job.points,job.radius)
  pending=null;hideConfirm()
  say(result.message);Kit.result(result.ok)
  if(result.ok){tileVersion++;overlayKey='';routeCache=null;api.changed();save('Autosaved')}
  refresh()
}
function showConfirm(text,ok){
  const box=$('#regionConfirm')
  box.hidden=false
  box.querySelector('p').textContent=text
  box.querySelector('[data-yes]').hidden=!ok
}
function hideConfirm(){
  const box=$('#regionConfirm')
  if(!box)return
  // Hand the keyboard back to the map rather than losing it with the hidden button.
  if(box.contains(document.activeElement))canvas.focus({preventScroll:true})
  box.hidden=true
}
function say(text){api.hint(text)}

// ---------- Panels ----------
const TABS=[['camp','Camp'],['finance','Finance'],['land','Land'],['wildlife','Wildlife'],['saves','Saves']]
function addPane(id,name,render,before='land'){
  extraPanes.push({id,render})
  const at=TABS.findIndex(t=>t[0]===before)
  TABS.splice(at<0?TABS.length:at,0,[id,name])
}
// Phase 12: the headquarters is organised by department, each with its own
// pages. A pane nobody has placed lands in Reports.
const DEPTS=[
  {id:'reserve',name:'Reserve',icon:'reserve',does:'Live world and direct interaction',panes:['camp','alerts']},
  {id:'wildlife',name:'Wildlife',icon:'follow',does:'Populations, health and tracking',panes:['wildlife','families']},
  {id:'conservation',name:'Conservation',icon:'leaf',does:'Land policy and restoration',panes:['land']},
  {id:'operations',name:'Operations',icon:'spanner',does:'Employees and logistics',panes:['staff','build']},
  {id:'finance',name:'Finance',icon:'coin',does:'Budgets, expenses and forecasts',panes:['finance']},
  {id:'contracts',name:'Contracts',icon:'quill',does:'Grants and assignments',panes:['contracts']},
  {id:'tourism',name:'Tourism',icon:'camp',does:'Visitors and accommodations',panes:['tourism']},
  {id:'research',name:'Research',icon:'lens',does:'Scientific observations',panes:['research']},
  {id:'region',name:'Regional Map',icon:'region',does:'Expansion and neighbouring land',panes:['neighbours'],map:true},
  {id:'reports',name:'Reports',icon:'chart',does:'Historical performance',panes:['reports','saves']}]
const badges=new Map()                      // pane id → fn(S) → {n, urgent}
// Headquarters is a pop-up drawer over the map; it starts closed so the landscape gets the screen.
let collapsed=true
try{collapsed=localStorage.getItem('rainward.hq.open')!=='1'}catch{}
const paneName=id=>TABS.find(t=>t[0]===id)?.[1]||id
function deptOf(id){return DEPTS.find(d=>d.panes.includes(id))||DEPTS.at(-1)}
function deptPanes(d){
  const known=new Set(TABS.map(t=>t[0]))
  const list=d.panes.filter(p=>known.has(p))
  if(d.id==='reports')for(const [id] of TABS)if(!DEPTS.some(x=>x.panes.includes(id)))list.splice(list.length-1,0,id)
  return list
}
function badgeFor(ids){
  let n=0,urgent=false
  for(const id of ids){const b=badges.get(id)?.(S);if(b?.n){n+=b.n;urgent||=!!b.urgent}}
  return {n,urgent}
}
function buildPanels(){
  const aside=$('#operations')
  const camp=el('div',{className:'hq-pane',id:'pane-camp'})
  camp.append(...[...aside.childNodes])
  const depts=el('nav',{id:'hq-depts',ariaLabel:'Departments'})
  const tabs=el('nav',{id:'hq',ariaLabel:'Department pages'})
  tabs.setAttribute('role','tablist')
  const fold=button('',()=>setCollapsed(true),{id:'hq-fold'})
  aside.setAttribute('aria-label','Headquarters')
  aside.append(el('div',{id:'hq-head'},depts,fold),el('p',{id:'hq-title'}),tabs,camp,el('div',{className:'hq-pane',id:'pane-other'}))
  const open=button('',()=>setCollapsed(!collapsed),{id:'hqOpen'})
  open.setAttribute('aria-controls','operations')
  if(window.RainwardIcons)RainwardIcons.dress(open,'hq','Headquarters',{key:'H',tag:'0'})
  else open.textContent='Headquarters'
  $('#views').append(open)
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea'))return
    if(e.key==='Escape'&&!collapsed&&!drawing&&!pending){setCollapsed(true);return}
    if((e.key==='h'||e.key==='H')&&!document.body.classList.contains('filming'))setCollapsed(!collapsed)
  })
  setCollapsed(collapsed,true)
}
function setCollapsed(on,quiet){
  collapsed=on
  document.body.classList.toggle('hq-collapsed',on)
  const fold=$('#hq-fold')
  fold.textContent='×';fold.title='Close headquarters (Esc)'
  fold.setAttribute('aria-label',fold.title)
  $('#hqOpen')?.setAttribute('aria-expanded',String(!on));$('#hqOpen')?.setAttribute('aria-pressed',String(!on))
  try{localStorage.setItem('rainward.hq.open',on?'0':'1')}catch{}
  if(!quiet)Kit.play('paper')
  if(!quiet){renderPane();needsFrame=true}
}
function renderTabs(){
  const dept=deptOf(pane)
  const depts=$('#hq-depts')
  depts.replaceChildren(...DEPTS.filter(d=>deptPanes(d).length).map(d=>{
    const b=badgeFor(deptPanes(d))
    const btn=el('button',{type:'button',className:'hq-dept'+(b.urgent?' hq-urgent-dot':b.n?' hq-dot-on':''),title:d.name+' · '+d.does+(b.n?' · '+b.n+' need attention':'')},
      el('span',{className:'hq-icon',innerHTML:RainwardIcons.icon(d.icon)}),el('span',{className:'hq-name',textContent:d.name}))
    btn.dataset.dept=d.id
    btn.setAttribute('aria-label',d.name+(b.n?', '+b.n+' need attention':''))
    btn.setAttribute('aria-current',String(d===dept))
    btn.onclick=()=>{
      if(d===dept&&!collapsed&&(!d.map||visible))return
      pane=deptPanes(d)[0];Kit.play('page')
      if(collapsed)setCollapsed(false,true)
      if(d.map&&!visible)setVisible(true)
      renderPane()
    }
    return btn
  }))
  const all=badgeFor(TABS.map(t=>t[0])),hq=$('#hqOpen')
  if(hq){
    const tag=hq.querySelector('.tag')
    if(tag){tag.textContent=all.n>9?'9+':all.n||'';tag.hidden=!all.n;tag.classList.toggle('urgent',all.urgent)}
    hq.setAttribute('aria-label','Headquarters'+(all.n?', '+all.n+' need attention':''))
  }
  const pages=deptPanes(dept)
  const tabs=$('#hq')
  tabs.hidden=pages.length<2||collapsed
  tabs.replaceChildren(...pages.map(id=>{
    const b=badgeFor([id])
    const btn=el('button',{type:'button',textContent:paneName(id)+(b.n?' ('+b.n+')':''),className:b.urgent?'hq-alert':''})
    btn.dataset.pane=id;btn.setAttribute('role','tab');btn.setAttribute('aria-selected',String(id===pane))
    btn.onclick=()=>{pane=id;Kit.play('page');renderPane()}
    return btn
  }))
  const title=$('#hq-title')
  title.replaceChildren(el('b',{textContent:dept.name}),' · '+dept.does)
  title.hidden=collapsed
}
function stat(name,value,note){
  const row=el('div',{className:'hq-row'},el('span',{textContent:name}),el('b',{textContent:value}))
  if(note)row.title=note
  return row
}
function button(text,onclick,props={}){return el('button',{type:'button',textContent:text,onclick,...props})}
function lines(obj){
  const box=el('div',{className:'hq-lines'})
  const entries=Object.entries(obj).sort((a,b)=>b[1]-a[1])
  if(!entries.length)box.append(el('i',{textContent:'Nothing yet this month.'}))
  for(const [k,v] of entries)box.append(stat(k,money(v)))
  return box
}
function sparkline(values,current){
  const c=el('canvas',{width:540,height:150,className:'hq-spark'})
  c.setAttribute('role','img')
  const g=c.getContext('2d'),all=[current,...values],lo=Math.min(0,...all),hi=Math.max(1,...all)
  const y=v=>140-(v-lo)/(hi-lo||1)*130
  g.strokeStyle='#49360d55';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();g.moveTo(0,y(0));g.lineTo(540,y(0));g.stroke();g.setLineDash([])
  g.strokeStyle=values.at(-1)<0?'#a63d19':'#1f6149';g.lineWidth=4;g.beginPath()
  all.forEach((v,i)=>{const x=i/(all.length-1)*530+5;i?g.lineTo(x,y(v)):g.moveTo(x,y(v))});g.stroke()
  c.setAttribute('aria-label','Projected cash over the next 12 months: from '+money(current)+' to '+money(values.at(-1)))
  return c
}
function dayLabel(day){
  if(day<0)return 'never'
  const m=Math.floor(day/30)%12
  return 'Y'+(1+Math.floor(day/360))+' '+Core.MONTHS[m].slice(0,3)+' '+(day%30+1)
}
function renderPane(){
  if(!S)return
  renderTabs()
  $('#pane-camp').hidden=pane!=='camp'||collapsed
  const box=$('#pane-other')
  box.hidden=pane==='camp'||collapsed
  if(pane==='camp'||collapsed)return
  const scrollTop=box.scrollTop
  const render={finance:financePane,land:landPane,wildlife:wildlifePane,saves:savesPane}[pane]||extraPanes.find(p=>p.id===pane)?.render
  box.replaceChildren(...render())
  box.scrollTop=scrollTop
}
function financePane(){
  const f=S.finance,rec=Core.recurring(S),monthly=Object.values(rec).reduce((a,b)=>a+b,0)
  const proj=Core.projection(S),last=f.statements[0],diff=Core.DIFFICULTY[S.difficulty]
  const out=[el('small',{textContent:'OPERATING CAPITAL · '+diff.label.toUpperCase()}),el('h2',{textContent:money(f.cash),className:f.cash<0?'hq-bad':''})]
  if(f.insolvent)out.push(el('p',{className:'hq-bad',textContent:'Insolvent for '+f.insolvent+' month'+(f.insolvent>1?'s':'')+'. Release the emergency reserve, open tourism or cut costs.'}))
  out.push(stat('Emergency reserve',money(f.emergency)))
  if(f.emergency)out.push(button('Release emergency reserve',()=>{Core.releaseEmergency(S);refresh()}))
  for(const g of f.restricted)out.push(stat(g.name,money(g.amount),'Restricted: only spent on '+g.use))
  out.push(stat('Government allocation',money(f.allocation*diff.income)+' / yr'),
    stat('Rangers · vehicles',f.rangers+' · '+f.vehicles),
    stat('Fuel',Math.round(f.fuel)+' L · '+Math.floor(f.fuel/Math.max(1,S.fuelUse??f.vehicles*9))+' days'),
    button('Buy 400 L fuel · '+money(400*Core.PRICES.fuelPerL*diff.cost),()=>{if(!Core.buyFuel(S,400))say('Not enough capital for fuel.');refresh()}))
  out.push(el('small',{textContent:'NEXT 12 MONTHS'}),sparkline(proj,f.cash),
    el('p',{className:'hq-note',textContent:'Projected '+money(proj.at(-1))+' in a year at today’s costs and tourism. '+(proj.some(v=>v<0)?'Cash runs out in month '+(proj.findIndex(v=>v<0)+1)+'.':'')}))
  out.push(el('small',{textContent:'RECURRING COSTS · '+money(monthly)+' / MONTH'}),lines(rec))
  out.push(el('small',{textContent:'THIS MONTH SO FAR'}),el('b',{textContent:'Income'}),lines(f.month.income),el('b',{textContent:'Spending'}),lines(f.month.expense))
  if(last){
    out.push(el('small',{textContent:'STATEMENT · '+last.month.toUpperCase()+' Y'+last.year}),
      el('b',{textContent:'Income'}),lines(last.income),el('b',{textContent:'Expenses'}),lines(last.expense),
      stat('Net',money(last.net)),stat('Visitors',String(last.visitors||0)))
  }
  return out
}
function landPane(){
  const area=Core.reserveArea(S),tier=Core.tierFor(area),next=Core.nextTier(area)
  const out=[el('small',{textContent:'RESERVE'}),el('h2',{textContent:area.toFixed(area<10?2:1)+' km²'}),el('p',{className:'hq-note',textContent:tier.name+(next?' · '+(next.km2-area).toFixed(1)+' km² to '+next.name:'')})]
  if(next){const bar=el('progress',{max:next.km2,value:area});bar.setAttribute('aria-label','Progress to '+next.name);out.push(bar)}
  const leases=S.reserve.filter(r=>r.leased),k=Core.DIFFICULTY[S.difficulty].cost
  out.push(stat('Leased parcels',leases.length+' · '+money(leases.reduce((t,r)=>t+Math.round(r.monthly*k),0))+'/mo'),stat('Water points',String(S.waterPoints.length)),
    stat('Community trust',Math.round(S.trust)+'%'))
  out.push(el('small',{textContent:'LIVESTOCK GRAZING IN THE RESERVE'}))
  const allowed=S.policy.grazing==='allowed'
  out.push(el('div',{className:'hq-pair'},
    button('Allowed',()=>{Core.setGrazing(S,'allowed');refresh()},{ariaPressed:String(allowed)}),
    button('Restricted',()=>{Core.setGrazing(S,'restricted');refresh()},{ariaPressed:String(!allowed)})),
    el('p',{className:'hq-note',textContent:allowed?'Herders keep goodwill, but cattle compete with wildlife for grass.':'Grass recovers faster, but neighbours lose pasture and trust falls.'}))
  out.push(el('small',{textContent:'DESIGNATIONS'}))
  for(const d of Core.DESIGNATIONS){
    const zones=S.zones.filter(z=>z.type===d.id)
    const head=el('div',{className:'hq-zone'},el('i',{style:'background:'+d.color}),el('span',{textContent:d.name}),el('b',{textContent:zones.reduce((t,z)=>t+z.km2,0).toFixed(2)+' km²'}))
    head.title=d.purpose
    out.push(head)
    for(const z of zones){
      const lease=z.lease!=null&&Core.Politics?S.politics.agreements.find(a=>a.status==='active'&&(a.id===z.lease||a.zone===z.id)):null
      out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:z.km2.toFixed(2)+' km² · '+money(z.km2*d.monthly*Core.DIFFICULTY[S.difficulty].cost)+'/mo'}),
        button('Remove',()=>{
          const msg=lease?'End the corridor lease with '+lease.village+' and remove this corridor? They will lose trust in you.':'Remove this '+d.name.toLowerCase()+'? Its setup fee is not refunded.'
          ask(msg,()=>{if(lease)Core.Politics.endAgreement(S,lease.id);else Core.removeZone(S,z.id);routeCache=null;api.changed();refresh()},{yes:'Remove'})
        })))
    }
  }
  out.push(el('small',{textContent:'FIELD LOG'}))
  const log=el('div',{className:'hq-log'})
  for(const e of S.events.slice(0,8))log.append(el('p',{textContent:dayLabel(e.day)+' · '+e.text}))
  if(!S.events.length)log.textContent='Quiet so far.'
  out.push(log)
  return out
}
function wildlifePane(){
  const sc=Core.scores(S)
  routeCache??=Core.corridorReport(S)
  const r=routeCache
  const out=[el('small',{textContent:'POPULATION ESTIMATES'}),el('p',{className:'hq-note',textContent:Core.Science?'Counts come only from what your monitoring has seen. Old or patchy data widens the error: the Research tab shows how to get better numbers.':'Rangers only count what they see inside the reserve. Research zones narrow the error.'})]
  const table=el('table',{className:'hq-table'})
  table.append(el('tr',{},el('th',{textContent:'Species'}),el('th',{textContent:'Estimate'}),el('th',{textContent:'Last seen'})))
  for(const sp of Core.SPECIES){
    const e=S.estimates[sp.k]
    table.append(el('tr',{},el('td',{},el('i',{className:'hq-dot',style:'background:'+sp.color}),sp.name),
      el('td',{textContent:e.estimate==null?'No data':'~'+e.estimate.toLocaleString('en-US')+' ±'+Math.round(e.error*100)+'%'}),el('td',{textContent:e.last<0?'Never':dayLabel(e.last)})))
  }
  out.push(table)
  out.push(el('small',{textContent:'MIGRATION CORRIDOR'}),el('h2',{textContent:r.status,className:r.status==='Connected'?'':'hq-bad'}),
    el('p',{className:'hq-note',textContent:'Cheapest route from the '+Core.RANGES.wet.name+' to the '+Core.RANGES.dry.name+': '+r.length.toFixed(1)+' km, '+r.protectedKm.toFixed(1)+' km protected, '+r.exposed.toFixed(1)+' km of unprotected wild land'+(r.farm>0?', '+r.farm.toFixed(2)+' km through farms':'')+'. Farms spread into unprotected land every year.'}),
    button(showRoute?'Hide route on map':'Show route on map',()=>{showRoute=!showRoute;if(showRoute&&!visible)setVisible(true);needsFrame=true;renderPane()}))
  out.push(el('small',{textContent:'RESERVE HEALTH'}),stat('Habitat integrity',sc.habitat+'%'),stat('Biodiversity (evenness)',sc.biodiversity+'%'),stat('Community trust',sc.trust+'%'),stat('Financial stability',sc.finance+'%'))
  return out
}
function savesPane(){
  const out=[el('small',{textContent:'SAVES'}),el('p',{className:'hq-note',textContent:lastSave||'The reserve saves itself in this browser every month and after each land decision.'}),
    button('Save now',()=>save('Saved')),
    button('Export save file',()=>{
      const blob=new Blob([JSON.stringify({savedAt:Date.now(),reserve:Core.serialize(S),local:api.localState()})],{type:'application/json'})
      const a=el('a',{href:URL.createObjectURL(blob),download:'rainward-reserve-'+api.dateLabel().replace(/\W+/g,'-')+'.json'});a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    })]
  const input=el('input',{type:'file',accept:'application/json,.json',hidden:true})
  input.onchange=async()=>{
    try{
      const data=JSON.parse(await input.files[0].text())
      const loaded={reserve:Core.deserialize(data.reserve),local:data.local||null}
      api.load(loaded);say('Reserve loaded from file.')
    }catch(error){say('That file is not a Rainward save.')}
  }
  out.push(button('Import save file',()=>input.click()),input)
  out.push(el('small',{textContent:'NEW RESERVE'}))
  const pick=el('div',{className:'hq-pair'})
  for(const [id,d] of Object.entries(Core.DIFFICULTY))pick.append(button(d.label,()=>{
    ask('Start a new '+d.label.toLowerCase()+' reserve? The current one will be replaced.',()=>{api.newGame(id);say('New '+d.label.toLowerCase()+' reserve. '+money(Core.START.cash)+' to start.')},{yes:'Start a new reserve'})
  },{ariaPressed:String(S.difficulty===id)}))
  out.push(pick,el('p',{className:'hq-note',textContent:'Relaxed: more funding, cheaper work, fewer surprises. Hard: tighter budgets, faster farm spread, riskier fires.'+(Core.Campaign?' These start a free reserve with no goals; campaigns start from the Reports page.':'')}))
  const perfBox=el('label',{className:'hq-check'},el('input',{type:'checkbox',checked:showPerf,onchange:e=>{showPerf=e.target.checked;$('#perf').hidden=!showPerf;if(showPerf)perfLoop()}}),' Show performance monitor')
  out.push(el('small',{textContent:'PERFORMANCE'}),perfBox)
  const modes=el('select',{ariaLabel:'Map notifications'})
  for(const [id,name] of [['all','All news'],['important','Warnings only'],['off','Off']])modes.append(el('option',{value:id,textContent:name,selected:noticeMode===id}))
  modes.onchange=()=>kit.setNoticeMode(modes.value)
  out.push(el('small',{textContent:'NOTIFICATIONS OVER THE MAP'}),modes)
  return out
}

// ---------- Region view shell ----------
function buildMap(){
  const board=$('.board')
  canvas=el('canvas',{id:'regionMap',width:1920,height:1200,tabIndex:0,hidden:true})
  canvas.setAttribute('aria-label','Regional map of the greater ecosystem. Drag to pan, scroll or plus and minus to zoom, double-click camp to enter the live view.')
  canvas.dataset.present='off'
  ctx=canvas.getContext('2d')
  canvas.onpointerdown=onDown;canvas.onpointermove=onMove;canvas.onpointerup=onUp
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{drawing=null}
  canvas.onpointerleave=()=>{hover=null;needsFrame=true}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onwheel=e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),screenPoint(e))}
  canvas.ondblclick=e=>{
    const p=toWorld(screenPoint(e))
    if(Math.hypot(p.x-Core.CAMP.x,p.y-Core.CAMP.y)<Math.max(.15,20/cam.scale))setVisible(false)
  }
  canvas.onkeydown=e=>{
    const step=60/cam.scale
    const dir={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key]
    if(dir){e.preventDefault();cam.x+=dir[0];cam.y+=dir[1];clampCam()}
    if(e.key==='+'||e.key==='=')zoomAt(1.4)
    if(e.key==='-')zoomAt(1/1.4)
    if(e.key==='Escape'){drawing=null;pending=null;hideConfirm();needsFrame=true}
    if(e.key==='Enter'){e.preventDefault();e.stopPropagation();dropPoint()}
    if(drawing?.byKey&&e.key==='Backspace'){e.preventDefault();drawing.points.pop();if(!drawing.points.length)drawing=null;needsFrame=true}
    if(drawing?.byKey&&(e.key==='f'||e.key==='F'))finishDrawing()
  }
  Kit.pinch(canvas,{allowed:()=>true,start:()=>{drawing=null;pending=null;hideConfirm()},zoom:(factor,centre)=>zoomAt(factor,clientPoint(centre))})
  const bar=el('div',{id:'regionTools',hidden:true})
  const tools=[['inspect','Pan · inspect'],['lease','Lease land'],['zone','Zone'],['water','Water point'],['burn','Burn'],['clear','Clear invasives'],...extraTools.map(t=>[t.id,t.name])]
  for(const t of extraTools)toolHints[t.id]=t.hint
  for(const [id,name] of tools){
    const b=button(name,()=>{Kit.play('stud');tool=id;pending=null;hideConfirm();syncTools();say(toolHints[id])})
    b.dataset.tool=id;bar.append(b)
  }
  const zoneSelect=el('select',{id:'zoneType',ariaLabel:'Designation to draw'})
  zoneSelect.dataset.forTool='zone'
  for(const d of Core.DESIGNATIONS)zoneSelect.append(el('option',{value:d.id,textContent:d.name,selected:d.id===zoneType}))
  zoneSelect.onchange=()=>{zoneType=zoneSelect.value;kit.setTool('zone')}
  const overlaySelect=el('select',{id:'overlay',ariaLabel:'Map overlay'})
  for(const [id,name] of [['terrain','Terrain'],['grass','Grass'],['condition','Condition'],['water','Water access'],['wildlife','Wildlife density'],...(Core.Science?[['survey','Survey age']]:[])])overlaySelect.append(el('option',{value:id,textContent:name}))
  overlaySelect.onchange=()=>{overlay=overlaySelect.value;overlayKey='';needsFrame=true}
  bar.append(zoneSelect)
  for(const t of extraTools)if(t.control){const c=t.control();c.dataset.forTool=t.id;bar.append(c)}
  bar.append(overlaySelect)
  // Optional map layers (Phase 12): each system's drawings can be hidden.
  let layerMenu=null
  const named=layers.filter(l=>l.name)
  if(named.length){
    const menu=el('details',{id:'regionLayers'},el('summary',{textContent:'Layers'}))
    const pop=el('div',{className:'rw-layers-pop'})
    for(const l of named){
      const box=el('input',{type:'checkbox',checked:!hiddenLayers.has(l.id)})
      box.onchange=()=>{box.checked?hiddenLayers.delete(l.id):hiddenLayers.add(l.id);try{localStorage.setItem('rainward.layers.hidden',JSON.stringify([...hiddenLayers]))}catch{};needsFrame=true}
      pop.append(el('label',{},box,' '+l.name))
    }
    menu.append(pop)
    layerMenu=menu
  }
  const zoomBox=el('div',{id:'regionZoom',hidden:true},
    button('+',()=>zoomAt(1.5),{ariaLabel:'Zoom in'}),button('−',()=>zoomAt(1/1.5),{ariaLabel:'Zoom out'}),
    button('Reserve',()=>frameReserve()),button('Whole region',()=>{cam.x=WORLD.w/2;cam.y=WORLD.h/2;cam.scale=22;clampCam()}))
  if(layerMenu)zoomBox.prepend(layerMenu)
  const confirmBox=el('div',{id:'regionConfirm',hidden:true},el('p'),
    button('Confirm',apply),button('Cancel',()=>{pending=null;hideConfirm();needsFrame=true}))
  confirmBox.children[1].dataset.yes=''
  const perfBox=el('pre',{id:'perf',hidden:true,ariaHidden:'true'})
  const notices=el('div',{id:'notices',role:'log',ariaLive:'polite'})
  board.append(canvas,perfBox,notices)
  board.after(bar,zoomBox,confirmBox)
  // Header toggle between camp and region.
  const toggle=button('Region map',()=>setVisible(!visible),{id:'regionToggle'})
  if(window.RainwardIcons)RainwardIcons.dress(toggle,'region','Region map',{key:'R'})
  $('#film').before(toggle)
}
const toolHints={
  inspect:'Drag to pan. Tap the land to inspect it. Double-click camp to return to the live view.',
  lease:'Trace around neighbouring land to lease it into the reserve. Farmland costs more; villages cannot be leased.',
  zone:'Trace a designation. Most must sit inside the reserve; corridors, buffers and community land can reach outside it.',
  water:'Tap inside the reserve to drill a borehole. It holds herds in the dry season, so the ground around it takes a beating.',
  burn:'Paint a controlled burn inside the reserve during the dry season. It clears old grass and invasive seedlings.',
  clear:'Paint over invasive thicket to send a clearing crew.'}
function syncTools(){
  document.querySelectorAll('#regionTools [data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool))
  document.querySelectorAll('#regionTools [data-for-tool]').forEach(el=>{el.hidden=el.dataset.forTool!==tool})
  needsFrame=true
}
function frameReserve(){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const r of S.reserve){const b=Core.bounds(r.poly);x0=Math.min(x0,b.x0);y0=Math.min(y0,b.y0);x1=Math.max(x1,b.x1);y1=Math.max(y1,b.y1)}
  cam.x=(x0+x1)/2;cam.y=(y0+y1)/2;cam.scale=Math.min(860/(x1-x0),520/(y1-y0));clampCam()
}
let looping=false,perfLooping=false
function setVisible(on){
  if(on)api.exitCamera?.()
  visible=on
  canvas.hidden=!on;$('#regionTools').hidden=!on;$('#regionZoom').hidden=!on
  if(!on){drawing=null;pending=null;hideConfirm()}
  document.body.classList.toggle('regional',on)
  const toggle=$('#regionToggle')
  if(window.RainwardIcons){RainwardIcons.setLabel(toggle,on?'Camp view':'Region map');const svg=toggle.querySelector('svg');if(svg)svg.outerHTML=RainwardIcons.icon(on?'camp':'region')}
  else toggle.textContent=on?'Camp view':'Region map'
  $('#regionToggle').setAttribute('aria-pressed',on)
  api.covered(on);Kit.play('paper')
  if(on){syncTools();say(toolHints[tool]);canvas.focus({preventScroll:true});if(!looping)loop()}
  else api.restoreHint?.()
}
function loop(){
  if(!visible){looping=false;return}
  looping=true
  requestAnimationFrame(loop)
  if(document.hidden)return
  // Herds glide between daily positions, so redraw while the clock runs.
  if(needsFrame||api.running()){needsFrame=false;render()}
}
function perfLoop(){
  if(!showPerf){perfLooping=false;return}
  perfLooping=true
  requestAnimationFrame(perfLoop)
  perf.frames++
  const now=performance.now()
  if(now-perf.since>=500){
    perf.fps=Math.round(perf.frames*1000/(now-perf.since));perf.frames=0;perf.since=now
    const sim=api.perf()
    $('#perf').textContent='FPS '+perf.fps+'\nSim step '+sim.step.toFixed(1)+' ms\nDay tick '+sim.day.toFixed(1)+' ms\nMap draw '+perf.drawMs.toFixed(1)+' ms\nTile render '+perf.tileMs.toFixed(1)+' ms\nTiles cached '+tiles.size+' (z'+levelFor(cam.scale)+')\nHerds '+S.herds.length+' · Live animals '+sim.animals
  }
}
function refresh(){renderPane();needsFrame=true}

// ---------- Bridge hooks ----------
function mount(bridge){
  api=bridge
  S=api.reserve()
  buildFields()
  buildPanels();buildMap()
  for(const h of S.herds)herdTrail.set(h.id,{x0:h.x,y0:h.y,x1:h.x,y1:h.y})
  frameReserve()
  lastEvent=eventKey(S.events[0])
  renderPane()
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save('Autosaved')})
  document.fonts?.ready.then(()=>{needsFrame=true})
}
function reset(){
  S=api.reserve()
  buildFields();tiles.clear();tileVersion++;overlayKey='';routeCache=null;pending=null;hideConfirm()
  herdTrail.clear()
  for(const h of S.herds)herdTrail.set(h.id,{x0:h.x,y0:h.y,x1:h.x,y1:h.y})
  lastEvent=eventKey(S.events[0]);$('#notices')?.replaceChildren()
  frameReserve();refresh()
}
// Subtle notifications (Phase 12): new journal lines slide in over the map
// and fade; warnings stay a little longer and open the department that handles them.
let lastEvent=null,noticeMode='all'
try{noticeMode=localStorage.getItem('rainward.notices')||'all'}catch{}
const eventKey=e=>e?e.day+'|'+e.text:''
function notify(){
  const list=S.events,box=$('#notices')
  if(!box)return
  const fresh=[]
  for(const e of list){if(eventKey(e)===lastEvent)break;fresh.push(e)}
  lastEvent=eventKey(list[0])
  if(noticeMode==='off')return
  for(const e of fresh.slice(0,3).reverse()){
    const urgent=/⚠|died|killed|stolen|goal failed|board closed/i.test(e.text)
    if(noticeMode==='important'&&!urgent)continue
    const n=el('button',{type:'button',className:'notice'+(urgent?' notice-urgent':''),textContent:e.text})
    n.onclick=()=>{n.remove();if(urgent){pane=/⚠/.test(e.text)?'alerts':/goal failed|board closed/i.test(e.text)?'reports':pane;if(collapsed)setCollapsed(false,true);renderPane()}}
    box.prepend(n);if(urgent)Kit.play('alert')
    while(box.children.length>3)box.lastChild.remove()
    setTimeout(()=>{n.classList.add('notice-out');setTimeout(()=>n.remove(),600)},urgent?14000:6000)
  }
}
let dayCount=0
function day(){
  notify()
  for(const h of S.herds){
    const t=herdTrail.get(h.id)
    if(t){t.x0=t.x1;t.y0=t.y1;t.x1=h.x;t.y1=h.y}
    else herdTrail.set(h.id,{x0:h.x,y0:h.y,x1:h.x,y1:h.y})
  }
  if(!document.activeElement?.closest?.('#hq-head,#hq'))renderTabs()
  if(++dayCount%5===0){overlayKey='';if(pane!=='camp'&&!document.activeElement?.closest?.('#pane-other'))renderPane()}
  needsFrame=true
}
function month(){
  // Farms may have spread and grass changed: rebuild the terrain progressively.
  buildFields();tileVersion++;overlayKey='';routeCache=null
  if(!document.activeElement?.closest?.('#hq-head,#hq'))renderTabs()
  if(pane!=='camp'&&!document.activeElement?.closest?.('#pane-other'))renderPane()
  save('Autosaved')
}
const kit={el,button,stat,lines,money,dayLabel,sparkline,say,refresh,toScreen,path,label,
  get S(){return S},get api(){return api},get cam(){return cam},get pane(){return pane},
  setTool(id){tool=id;pending=null;hideConfirm();syncTools();say(toolHints[id]||'')},
  redraw(){needsFrame=true},changed(){routeCache=null;overlayKey='';tileVersion++;api.changed();refresh()},
  ask,addPane,addTool:t=>extraTools.push(t),addLayer:(fn,meta={})=>layers.push({fn,id:meta.id||'layer'+layers.length,name:meta.name}),addPicker:(fn,layerId)=>pickers.push({fn,layerId}),
  addBadge:(id,fn)=>badges.set(id,fn),setVisible:on=>setVisible(on),get visible(){return visible},
  get noticeMode(){return noticeMode},setNoticeMode(m){noticeMode=m;try{localStorage.setItem('rainward.notices',m)}catch{}},
  showPane(id){pane=id;if(collapsed)setCollapsed(false,true);renderPane()},save,
  confirm(text,ok,run){pending={kind:'action',run};showConfirm(text,ok);needsFrame=true}}
window.RainwardDirector={loadSaved,mount,reset,day,month,save,kit,get visible(){return visible}}
})()

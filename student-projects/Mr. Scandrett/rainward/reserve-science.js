// Phase 10 · Scientific monitoring and uncertainty. The director no longer sees
// the true ecosystem. Every herd position, head count and grass reading comes
// from an observation that has a source, a date and an error: camp staff,
// ranger field reports, towers, guides, camera traps, GPS collars, rain gauges,
// aerial surveys, ground censuses, vegetation surveys and water testing. Better
// information costs money that could be spent acting. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const Build=Core.Build||(typeof require==='function'?require('./reserve-build.js'):null)
const X=Core.Crises||(typeof require==='function'?require('./reserve-crises.js'):null)
const {N,CAMP,clamp}=Core
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const k=s=>Core.DIFFICULTY[s.difficulty].cost
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const log=(s,text)=>s.events.unshift({day:s.day,text})
const gauss=random=>{let t=0;for(let n=0;n<4;n++)t+=random();return (t-2)*1.7}

// Where each kind of observation comes from, and how good its numbers are.
const SOURCES={
  camp:{name:'Camp staff',err:.3},patrol:{name:'Ranger field report',err:.35},tower:{name:'Observation tower',err:.25},
  guides:{name:'Safari guides',err:.4},camera:{name:'Camera trap',err:.3},collar:{name:'GPS collar',err:.15},
  aerial:{name:'Aerial survey',err:.1},census:{name:'Ground census',err:.05},survey:{name:'Field survey',err:.15}}
const DEVICES={
  camera:{name:'Camera trap',cost:450,monthly:25,range:.6,does:'Photographs animals passing within 600 m, day and night. Best for shy animals: rhino, lion, hyena. Can be stolen or trampled.'},
  gauge:{name:'Rain gauge',cost:300,monthly:5,range:0,does:'Measures rainfall. More gauges, spread out, warn sooner of drought and floods and show how the climate is changing.'}}
const COLLAR={cost:3500,monthly:60,battery:720,does:'A vet darts one animal and fits a satellite collar: you see that herd every day, wherever it goes, for about two years.'}
const SURVEYS={
  aerial:{name:'Aerial survey',cost:6000,does:'A chartered plane flies transects over the reserve and 4 km around it in one day. Counts most herds in the open (±10%), fewer under trees, and maps grass and invasive cover.'},
  census:{name:'Ground census',cost:1800,roles:['ecologist'],work:8,kind:'census',does:'An ecologist leads teams on foot through the whole reserve. Slow, but the most accurate counts (±5%), and it records who is old, young and pregnant.'},
  vegetation:{name:'Vegetation survey',cost:900,roles:['ecologist'],work:5,kind:'vegsurvey',does:'Plots across the reserve and 1 km around it: grass, bush, invasive cover and soil. Without one, grass and condition maps are guesses.'},
  genetics:{name:'DNA sampling',cost:2500,roles:['vet','ecologist'],work:4,kind:'genetics',does:'Dung and dart samples for one species, sent to a laboratory. Measures genetic diversity. A research lab on site halves the cost.'}}
const WATER_TESTING={monthly:250,does:'Monthly samples from every borehole and the river near camp. Catches pollution before animals sicken.'}

// ---------- Knowledge ----------
function record(s,h,err,src,random=Math.random){
  const Sc=s.science
  if(!Sc)return
  const r=Sc.herds[h.id],count=Math.max(1,Math.round(h.count*(1+gauss(random)*err/2)))
  // A worse source does not overwrite a fresh, better count, but it still updates the position.
  if(r&&r.day===s.day&&r.err<=err){r.x=+h.x.toFixed(3);r.y=+h.y.toFixed(3);return}
  const keep=r&&s.day-r.countDay<20&&r.err<err
  Sc.herds[h.id]={k:h.k,x:+h.x.toFixed(3),y:+h.y.toFixed(3),count:keep?r.count:count,err:keep?r.err:err,countDay:keep?r.countDay:s.day,day:s.day,src}
  for(const p of hooks)p(s,h,src)
}
const hooks=[]                      // other modules (lineages) learn things when a herd is seen
function knowCell(s,i,err,random){
  const V=s.science.veg,n=()=>gauss(random)*err/2
  V.grass[i]=Math.round(clamp(s.grass[i]+n(),0,1)*255)
  V.cond[i]=Math.round(clamp(1-Math.min(1,s.degr[i]*.8+s.invasive[i]*.5)+n(),0,1)*255)
  V.inv[i]=Math.round(clamp(s.invasive[i]+n(),0,1)*255)
  V.wood[i]=Math.round(clamp(s.wood[i]+n(),0,1)*255)
  V.soil[i]=Math.round(clamp((s.soil?s.soil[i]:1)+n(),0,1)*255)
  V.day[i]=s.day
}
// What the director believes about one herd: null if nobody has seen it.
function view(s,h){
  if(s.campaign?.rules?.omniscient)return {x:h.x,y:h.y,count:h.count,age:0,countAge:0,err:0,src:'census',live:true}
  const r=s.science?.herds[h.id]
  if(!r)return null
  return {x:r.x,y:r.y,count:r.count,age:s.day-r.day,countAge:s.day-r.countDay,err:r.err,src:r.src,live:s.day-r.day<1}
}
// Known vegetation at a cell, or null if never surveyed.
function vegAt(s,i){
  if(s.campaign?.rules?.omniscient)return {grass:s.grass[i],cond:1-Math.min(1,s.degr[i]*.8+s.invasive[i]*.5),inv:s.invasive[i],wood:s.wood[i],soil:s.soil?s.soil[i]:1,day:s.day,age:0}
  const V=s.science?.veg
  if(!V||V.day[i]<0)return null
  return {grass:V.grass[i]/255,cond:V.cond[i]/255,inv:V.inv[i]/255,wood:V.wood[i]/255,soil:V.soil[i]/255,day:V.day[i],age:s.day-V.day[i]}
}
const cams=s=>s.science.devices.filter(d=>d.type==='camera'&&!d.lost)
const gauges=s=>s.science.devices.filter(d=>d.type==='gauge'&&!d.lost)
const lab=s=>Build.working(s,'lab').length>0

// ---------- Estimates ----------
// Counts recorded in the past year, corrected for the share of groups the
// reserve has data on, with an error that grows as the data ages.
function estimate(s,k){
  const herds=s.herds.filter(h=>h.k===k),truth=herds.reduce((t,h)=>t+h.count,0)
  if(s.campaign?.rules?.omniscient)return herds.length?{estimate:truth,error:0,last:s.day,truth,groups:herds.length,sources:{census:herds.length},oldest:0}:{estimate:null,error:null,last:-999,truth:0,groups:0,sources:{}}
  if(!herds.length)return {estimate:null,error:null,last:-999,truth:0,groups:0,sources:{}}
  const recs=herds.map(h=>s.science.herds[h.id]).filter(r=>r&&s.day-r.countDay<360)
  const last=herds.reduce((a,h)=>Math.max(a,s.science.herds[h.id]?.day??-999),-999)
  if(!recs.length)return {estimate:null,error:null,last,truth,groups:0,sources:{}}
  const sum=recs.reduce((t,r)=>t+r.count,0),cover=recs.length/herds.length
  const varSum=recs.reduce((t,r)=>t+(r.count*(r.err/2+.02*(s.day-r.countDay)/30))**2,0)
  const sources={}
  for(const r of recs)sources[r.src]=(sources[r.src]||0)+1
  return {estimate:Math.round(sum/Math.max(cover,.25)),error:clamp(Math.sqrt(varSum)/sum*2+(1-cover)*.6,.03,1.5),last,truth,groups:recs.length,sources,
    oldest:Math.max(...recs.map(r=>s.day-r.countDay))}
}

// ---------- Surveys ----------
function aerial(s,random){
  let n=0
  for(const h of s.herds){
    const i=Core.cellOf(h)
    if(!inSurvey(s,i,4))continue
    const p=.95-s.wood[i]*.5
    if(random()<p){record(s,h,SOURCES.aerial.err,'aerial',random);n++}
  }
  for(let i=0;i<N;i++)if(inSurvey(s,i,4))knowCell(s,i,.12,random)
  return n
}
// Inside the reserve, or within `km` of it.
let distCache={key:'',d:null}
function reserveDistance(s){
  const key=s.reserve.length+'/'+Core.reserveArea(s).toFixed(3)
  if(distCache.key!==key){
    const inside=new Float32Array(N)
    for(let i=0;i<N;i++)inside[i]=s.reserveCov[i]>.3?0:1e9
    distCache={key,d:Core.chamfer?Core.chamfer(inside):inside}
  }
  return distCache.d
}
function inSurvey(s,i,km){return s.reserveCov[i]>.3||reserveDistance(s)[i]<=km}
function census(s,random){
  let n=0
  for(const h of s.herds){const i=Core.cellOf(h);if(s.reserveCov[i]>.3&&random()<.97-s.wood[i]*.25){record(s,h,SOURCES.census.err,'census',random);n++}}
  s.science.lastCensus=s.day
  return n
}
function vegSurvey(s,random){
  let n=0
  for(let i=0;i<N;i++)if(inSurvey(s,i,1)){knowCell(s,i,.05,random);n++}
  s.science.lastVeg=s.day
  return n
}
function genetics(s,k){
  s.science.genetics[k]=s.day
  return Core.Lineage?.measure?.(s,k)
}

// ---------- Plugin ----------
let campCells=null
const plugin={
  init(s){
    const blank=fill=>{const a=new Uint8Array(N);if(fill)a.fill(fill);return a}
    s.science={nextId:1,herds:{},devices:[],collars:[],waterTesting:false,genetics:{},lastCensus:-999,lastVeg:-999,rain:[],seasonRain:0,
      veg:{grass:blank(),cond:blank(),inv:blank(),wood:blank(),soil:blank(),day:new Int32Array(N).fill(-1)}}
    // The camp has always had one rain gauge.
    s.science.devices.push({id:s.science.nextId++,type:'gauge',x:CAMP.x+.15,y:CAMP.y-.1,day:0,condition:100,free:true})
  },
  recurring(s,lines){
    if(!s.science)return
    const dev=s.science.devices.filter(d=>!d.lost&&!d.free).reduce((t,d)=>t+DEVICES[d.type].monthly,0)
    const col=s.science.collars.filter(c=>c.battery>0).length*COLLAR.monthly
    const water=s.science.waterTesting?(lab(s)?100:WATER_TESTING.monthly):0
    const total=Math.round(dev+col+water)
    if(total)lines['Monitoring & research']=total
  },
  observe(s,random){
    if(!s.science)return false
    for(const sp of Core.SPECIES)s.estimates[sp.k]=estimate(s,sp.k)
    return true
  },
  day(s,random){
    const Sc=s.science
    if(!campCells){campCells=[];for(let i=0;i<N;i++)if(near(Core.cellCenter(i),CAMP)<1.5)campCells.push(i)}
    const towers=Build.working(s,'tower'),cameras=cams(s),routes=s.tourism?.routes||[]
    const ecologist=Ops.roleCount(s,'ecologist')>0
    const collared=new Set(Sc.collars.filter(c=>c.battery>0).map(c=>c.herd))
    for(const h of s.herds){
      const i=Core.cellOf(h)
      let best=null
      const see=(src,p,err=SOURCES[src].err)=>{if((!best||err<best.err)&&random()<p)best={src,err}}
      if(collared.has(h.id))see('collar',1)
      if(near(h,CAMP)<1.5)see('camp',.9)
      const pc=s.patrolCov?.[i]||0
      if(pc>0)see('patrol',pc*.7,ecologist?.25:.35)
      if(towers.some(t=>near(h,t)<3))see('tower',.75)
      // Cameras identify small groups one by one.
      const cam=cameras.find(c=>near(h,c)<DEVICES.camera.range)
      if(cam){see('camera',.6,h.count<40?.05:.3);if(best?.src==='camera')cam.hits=(cam.hits||0)+1}
      if(routes.some(r=>Ops.lineDist(h,r.points)<1.5))see('guides',.3)
      if(best)record(s,h,best.err,best.src,random)
    }
    // Vegetation: camp staff know the ground near camp; patrols note grass weekly.
    if(s.day%7===0){
      for(const i of campCells)knowCell(s,i,.1,random)
      if(s.patrolCov)for(let i=0;i<N;i+=1)if(s.patrolCov[i]>.4&&random()<.5)knowCell(s,i,.15,random)
    }
    // Collar batteries run down.
    for(const c of Sc.collars)if(c.battery>0){c.battery--;if(!c.battery)log(s,'The GPS collar on the '+herdLabel(s,c.herd)+' has gone silent: battery flat.')}
    // Gauges add up the rain.
    const working=gauges(s).length
    if(working)Sc.seasonRain+=Core.RAIN[Core.season(s)]*(s.rainMod??1)*4*(1+gauss(random)*.05)
  },
  month(s,random,m){
    const Sc=s.science
    if(gauges(s).length){Sc.rain.push({day:s.day,mm:Math.round(Sc.seasonRain),n:gauges(s).length});if(Sc.rain.length>480)Sc.rain.shift()}
    Sc.seasonRain=0
    // Cameras go missing outside patrolled ground; elephants knock them over.
    for(const d of Sc.devices){
      if(d.lost||d.type!=='camera')continue
      const i=Core.cellOf(d),guard=s.patrolCov?.[i]||0
      const v=Core.nearestVillage(s.region,d),theft=(s.reserveCov[i]>.3?.01:.07)*(near(v,d)<4?2:1)*(1-guard)*Core.DIFFICULTY[s.difficulty].risk
      if(random()<theft){d.lost='stolen';log(s,'Camera trap '+d.id+' was stolen.')}
      else if(s.herds.some(h=>h.k===3&&near(h,d)<1)&&random()<.05){d.lost='trampled';log(s,'An elephant flattened camera trap '+d.id+'.')}
      d.monthHits=d.hits||0;d.hits=0
    }
    if(Sc.waterTesting)for(const c of s.crises?.list||[])if(c.type==='contamination'&&c.stage!=='over'&&!c.detected){c.detected=true;c.spotted=s.day;log(s,'⚠ Water testing: '+c.signs[0].text)}
  },
  serialize(s,out){
    const Sc=s.science,V=Sc.veg
    const pack=a=>{let b='';for(let i=0;i<a.length;i++)b+=String.fromCharCode(a[i]);return typeof btoa==='function'?btoa(b):Buffer.from(b,'binary').toString('base64')}
    const days=new Uint8Array(N*2)
    for(let i=0;i<N;i++){const d=V.day[i]<0?65535:Math.min(65534,V.day[i]);days[i*2]=d&255;days[i*2+1]=d>>8}
    out.science={nextId:Sc.nextId,herds:Sc.herds,devices:Sc.devices,collars:Sc.collars,waterTesting:Sc.waterTesting,genetics:Sc.genetics,
      lastCensus:Sc.lastCensus,lastVeg:Sc.lastVeg,rain:Sc.rain,seasonRain:Sc.seasonRain,
      veg:{grass:pack(V.grass),cond:pack(V.cond),inv:pack(V.inv),wood:pack(V.wood),soil:pack(V.soil),day:pack(days)}}
  },
  deserialize(s,data){
    const d=data.science
    if(!d)return
    const Sc=s.science,num=(v,x=0)=>Number.isFinite(+v)?+v:x
    Sc.nextId=Math.max(1,Math.floor(num(d.nextId,1)))
    Sc.waterTesting=!!d.waterTesting;Sc.lastCensus=num(d.lastCensus,-999);Sc.lastVeg=num(d.lastVeg,-999);Sc.seasonRain=num(d.seasonRain)
    Sc.herds={}
    const ids=new Set(s.herds.map(h=>h.id))
    for(const [id,r] of Object.entries(d.herds||{}))if(ids.has(+id)&&r&&SOURCES[r.src])
      Sc.herds[id]={k:Math.floor(num(r.k)),x:clamp(num(r.x),0,Core.WORLD.w),y:clamp(num(r.y),0,Core.WORLD.h),count:Math.max(1,Math.floor(num(r.count,1))),err:clamp(num(r.err,.3),.01,1),countDay:num(r.countDay,num(r.day)),day:num(r.day),src:r.src}
    Sc.devices=(d.devices||[]).filter(x=>DEVICES[x?.type]).slice(0,80).map(x=>({id:Math.floor(num(x.id)),type:x.type,x:clamp(num(x.x),0,Core.WORLD.w),y:clamp(num(x.y),0,Core.WORLD.h),day:num(x.day),condition:100,
      ...(x.free?{free:true}:{}),...(x.lost?{lost:x.lost==='stolen'?'stolen':'trampled'}:{}),monthHits:Math.floor(num(x.monthHits))}))
    Sc.collars=(d.collars||[]).filter(c=>ids.has(+c?.herd)).slice(0,30).map(c=>({id:Math.floor(num(c.id)),herd:+c.herd,fitted:num(c.fitted),battery:clamp(Math.floor(num(c.battery)),0,COLLAR.battery)}))
    Sc.genetics={};for(const [key,v] of Object.entries(d.genetics||{}))if(Core.SPECIES[+key])Sc.genetics[+key]=num(v)
    Sc.rain=(d.rain||[]).slice(-480).map(r=>({day:num(r.day),mm:Math.max(0,Math.round(num(r.mm))),n:Math.max(1,Math.floor(num(r.n,1)))}))
    const V=d.veg
    if(V){
      try{
        const unpack=t=>{const b=typeof atob==='function'?atob(t):Buffer.from(t,'base64').toString('binary');const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
        const f={};for(const key of ['grass','cond','inv','wood','soil']){f[key]=unpack(String(V[key]));if(f[key].length!==N)throw Error('size')}
        const days=unpack(String(V.day));if(days.length!==N*2)throw Error('size')
        const day=new Int32Array(N);for(let i=0;i<N;i++){const v=days[i*2]|days[i*2+1]<<8;day[i]=v===65535?-1:v}
        Object.assign(Sc.veg,f,{day})
      }catch{}
    }
  }}
Core.extend(plugin)

// Monitoring makes the crisis system's early warnings far more likely.
X.watchers.push((s,c)=>{
  if(!s.science)return 0
  let p=0
  const g=gauges(s)
  if(c.type==='drought')p+=Math.min(.45,g.length*.15)
  if(c.type==='flood'&&g.some(x=>near(x,c)<8&&x.x<c.x+1))p+=.4          // gauges upstream, toward the escarpment
  if(c.type==='poaching'&&cams(s).some(x=>near(x,c)<2.5))p+=.4
  if(c.type==='fire'&&cams(s).some(x=>near(x,c)<1.5))p+=.2
  if(c.type==='disease'){const col=new Set(s.science.collars.filter(x=>x.battery>0).map(x=>x.herd));if(c.data.infected?.some(id=>col.has(id)))p+=.5}
  if(c.type==='contamination'&&s.science.waterTesting)p+=.6
  if(c.type==='invasive'&&s.day-s.science.lastVeg<120)p+=.4
  return p
})

// ---------- Actions ----------
function herdLabel(s,id){const h=s.herds.find(x=>x.id===id);return Core.Lineage?.herdName?.(s,id)||(h?Core.SPECIES[h.k].name.toLowerCase()+' herd':'herd')}
function placeDevice(s,type,p){
  const D=DEVICES[type]
  if(!D)return {ok:false,message:'Unknown device.'}
  if(s.science.devices.filter(d=>!d.lost).length>=60)return {ok:false,message:'Your team cannot service more than 60 devices.'}
  if(s.science.devices.some(d=>!d.lost&&d.type===type&&near(d,p)<(type==='gauge'?2:.4)))return {ok:false,message:type==='gauge'?'Another rain gauge is within 2 km. Spread them out.':'Too close to another camera trap.'}
  const cost=Math.round(D.cost*k(s))
  if(!Core.spend(s,cost,'Monitoring & research'))return {ok:false,message:D.name+' costs '+money(cost)+'.'}
  s.science.devices.push({id:s.science.nextId++,type,x:+p.x.toFixed(3),y:+p.y.toFixed(3),day:s.day,condition:100})
  return {ok:true,message:D.name+' set up.'+(type==='camera'&&s.reserveCov[Core.cellOf(p)]<=.3?' It is outside the reserve, where cameras get stolen.':'')}
}
function quoteDevice(s,type,p){
  const D=DEVICES[type],i=Core.cellOf(p)
  return {ok:true,text:D.name+': '+money(D.cost*k(s))+' plus '+money(D.monthly*k(s))+' a month. '+D.does+(type==='camera'&&s.reserveCov[i]<=.3?' Outside the reserve: likely to be stolen.':'')}
}
function removeDevice(s,id){s.science.devices=s.science.devices.filter(d=>d.id!==id||d.free);return {ok:true,message:'Removed.'}}
// Collaring needs a herd someone can see now, and a vet or ecologist to dart it.
function collarable(s,p){
  const visible=s.herds.filter(h=>{const v=view(s,h);return v&&v.age<=2&&near(v,p)<1})
  return visible.sort((a,b)=>near(view(s,a),p)-near(view(s,b),p))[0]||null
}
function quoteCollar(s,p){
  const h=collarable(s,p)
  if(!h)return {ok:false,text:'Collar a herd you can see: tap a herd seen in the last two days.'}
  if(s.science.collars.some(c=>c.herd===h.id&&c.battery>0))return {ok:false,text:'That herd already wears a working collar.'}
  if(s.ops.staff.some(x=>x.task?.kind==='collar'&&+x.task.ref===h.id))return {ok:false,text:'A team is already out to collar that herd.'}
  return {ok:true,herd:h,text:'Collar the '+herdLabel(s,h.id)+': '+money(COLLAR.cost*k(s))+' plus '+money(COLLAR.monthly*k(s))+' a month. '+COLLAR.does}
}
function fitCollar(s,p){
  const q=quoteCollar(s,p)
  if(!q.ok)return {ok:false,message:q.text}
  const cost=Math.round(COLLAR.cost*k(s))
  if(Core.available(s)<cost)return {ok:false,message:'A collar costs '+money(cost)+'.'}
  const v=view(s,q.herd)
  const res=Ops.assignTask(s,{roles:['vet','ecologist'],kind:'collar',to:{x:v.x,y:v.y},work:1,ref:String(q.herd.id)})
  if(!res.ok)return res
  Core.spend(s,cost,'Monitoring & research')
  return res
}
function runSurvey(s,type,k2){
  const S=SURVEYS[type]
  if(!S)return {ok:false,message:'Unknown survey.'}
  let cost=Math.round(S.cost*k(s)*(type==='genetics'&&lab(s)?.5:1))
  if(type==='aerial'&&Core.RAIN[Core.season(s)]*(s.rainMod??1)>.85)return {ok:false,message:'Too much cloud in the heavy rains for a survey flight.'}
  if(type==='genetics'&&!s.herds.some(h=>h.k===k2))return {ok:false,message:'None of that species to sample.'}
  if(Core.available(s)<cost)return {ok:false,message:S.name+' costs '+money(cost)+'.'}
  if(S.roles){
    if(s.ops.staff.some(p=>p.task?.kind===S.kind))return {ok:false,message:'A '+S.name.toLowerCase()+' is already under way.'}
    const res=Ops.assignTask(s,{roles:S.roles,kind:S.kind,to:{x:CAMP.x,y:CAMP.y},work:S.work,ref:type==='genetics'?String(k2):type})
    if(!res.ok)return res
    Core.spend(s,cost,'Monitoring & research')
    return res
  }
  Core.spend(s,cost,'Monitoring & research')
  const n=aerial(s,Math.random)
  Core.observe(s)
  log(s,'Aerial survey: '+n+' herds counted from the air.')
  return {ok:true,message:'The plane counted '+n+' herds and mapped the grass.'}
}
function setWaterTesting(s,on){s.science.waterTesting=!!on;return {ok:true,message:on?'Monthly water testing started.':'Water testing stopped.'}}

Ops.onTask('collar',(s,p,t,random)=>{
  const h=s.herds.find(x=>x.id===+t.ref)
  if(!h)return
  if(near(h,t.to)>2.5||random()>t.chance+.2){log(s,p.name+' could not find the '+herdLabel(s,h.id)+' to dart. The collar is back in the store.');Core.earn(s,Math.round(COLLAR.cost*k(s)*.9),'Monitoring & research');return}
  s.science.collars=s.science.collars.filter(c=>c.herd!==h.id)
  s.science.collars.push({id:s.science.nextId++,herd:h.id,fitted:s.day,battery:COLLAR.battery})
  record(s,h,SOURCES.collar.err,'collar',random)
  log(s,p.name+' fitted a GPS collar to the '+herdLabel(s,h.id)+'.')
})
Ops.onTask('census',(s,p,t,random)=>{const n=census(s,random);Core.observe(s);log(s,p.name+' finished the ground census: '+n+' herds counted.')})
Ops.onTask('vegsurvey',(s,p,t,random)=>{vegSurvey(s,random);log(s,p.name+' finished the vegetation survey.')})
Ops.onTask('genetics',(s,p,t)=>{const k2=+t.ref,r=genetics(s,k2);log(s,'DNA results for '+Core.SPECIES[k2].name.toLowerCase()+(r?': genetic diversity '+Math.round(r.H*100)+'%.':'.'))})

// Rainfall by year (Nov–Oct) from the gauge record.
function rainfallYears(s){
  const years={}
  for(const r of s.science.rain){const y=Math.floor((r.day-1)/360);(years[y]??={mm:0,months:0});years[y].mm+=r.mm;years[y].months++}
  return Object.entries(years).map(([y,v])=>({year:+y+1,mm:v.mm,months:v.months}))
}

const api={SOURCES,DEVICES,COLLAR,SURVEYS,WATER_TESTING,hooks,record,view,vegAt,estimate,placeDevice,quoteDevice,removeDevice,quoteCollar,fitCollar,
  runSurvey,setWaterTesting,aerial,census,vegSurvey,rainfallYears,gauges,cams,herdLabel,inSurvey}
Core.Science=api
root.RainwardScience=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

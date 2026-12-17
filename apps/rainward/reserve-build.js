// Phase 7 · Infrastructure and construction. Every project needs materials
// (bought and trucked in: the farther from a road, the dearer), a labour crew,
// days of work (slower in the rains) and upkeep for as long as it stands. Roads
// speed every journey but drain badly on slopes, carry invasive seeds and cut
// habitat in two unless wildlife crossings are built. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const Tour=Core.Tourism||(typeof require==='function'?require('./reserve-tourism.js'):null)
const {WORLD,CELL,N,CAMP,clamp}=Core

// cost = materials ($), days = crew-days of labour, power = units drawn (negative supplies).
const STRUCTURES={
  station:{name:'Ranger station',cost:14000,days:20,upkeep:220,power:1,where:'reserve',does:'Staff and vehicles based here answer nearby calls sooner.'},
  clinic:{name:'Veterinary clinic',cost:26000,days:35,upkeep:600,power:2,where:'reserve',does:'Better odds and shorter treatment for injured and sick animals.'},
  tower:{name:'Observation tower',cost:6000,days:10,upkeep:50,power:0,where:'reserve',does:'Rangers watch 2.5 km around it: patrol cover, and early sight of smoke and poachers.'},
  solar:{name:'Solar installation',cost:9000,days:8,upkeep:40,power:-4,where:'reserve',does:'Powers four units of buildings. Without it, generators burn diesel.'},
  tank:{name:'Water storage',cost:7000,days:10,upkeep:60,power:0,where:'reserve',does:'Keeps boreholes within 6 km pumping through a drought.'},
  lab:{name:'Research laboratory',cost:32000,days:40,upkeep:700,power:3,where:'reserve',does:'Sharper population counts, faster diagnosis, bench fees from visiting scientists.'},
  visitor:{name:'Visitor centre',cost:18000,days:25,upkeep:350,power:1,where:'tourism',does:'Teaches visitors and keeps them safe: schools and families rate the reserve higher.'},
  lodge:{name:'Safari lodge',cost:45000,days:60,upkeep:0,power:2,where:'tourism',does:'Twenty beds for luxury visitors (lodge staffing is billed with tourism).'},
  crossing:{name:'Wildlife crossing',cost:8000,days:12,upkeep:30,power:0,where:'road',does:'An underpass that lets herds cross a road. Removes most of the road’s barrier within 1 km.'}}
const ROAD={perKm:6000,daysPerKm:4,upkeepPerKm:40,bridge:12000,bridgeDays:10}
const CREW={wage:90,retainer:1400,max:3}
const log=(s,text)=>s.events.unshift({day:s.day,text})
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const k=s=>Core.DIFFICULTY[s.difficulty].cost

// ---------- Geometry ----------
function segCross(a,b,c,d){
  const den=(b.x-a.x)*(d.y-c.y)-(b.y-a.y)*(d.x-c.x)
  if(!den)return null
  const t=((c.x-a.x)*(d.y-c.y)-(c.y-a.y)*(d.x-c.x))/den,u=((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))/den
  return t>=0&&t<=1&&u>=0&&u<=1?{x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)}:null
}
function bridgesFor(s,pts,dry){
  const out=[]
  for(const river of s.region.rivers){
    for(let i=1;i<pts.length;i++)for(let j=1;j<river.points.length;j++){
      const x=segCross(pts[i-1],pts[i],river.points[j-1],river.points[j])
      if(x&&!out.some(b=>Math.hypot(b.x-x.x,b.y-x.y)<.3))out.push({x:+x.x.toFixed(3),y:+x.y.toFixed(3),river:river.name,perennial:river.perennial,condition:100})
    }
  }
  return out
}
// Steepness 0–1 from the elevation field.
let slopeCache=null
function slope(s){
  if(slopeCache?.seed===s.region.seed)return slopeCache.v
  const e=s.region.elev,C=WORLD.cols,v=new Float32Array(N)
  for(let r=1;r<WORLD.rows-1;r++)for(let c=1;c<C-1;c++){
    const i=r*C+c
    v[i]=clamp(Math.hypot(e[i+1]-e[i-1],e[i+C]-e[i-C])*9,0,1)
  }
  slopeCache={seed:s.region.seed,v}
  return v
}
function roadNetwork(s){return s.region.roads.map(r=>r.points).concat(s.build.roads.map(r=>r.points))}
// Distance from the nearest road (or camp) that trucks can use.
function haulKm(s,p){
  let d=Math.hypot(p.x-CAMP.x,p.y-CAMP.y)
  for(const pts of roadNetwork(s))d=Math.min(d,Ops.lineDist(p,pts))
  return d
}
const transport=(s,materials,p)=>Math.round(materials*(.05+.035*haulKm(s,p)))

// ---------- Plugin ----------
const plugin={
  init(s){s.build={nextId:1,projects:[],structures:[],roads:[],crews:1,power:{demand:0,supply:0}}},
  recompute(s){
    const B=s.build
    if(!B)return
    const road=new Float32Array(N),barrier=new Float32Array(N),erosion=new Float32Array(N),sl=slope(s)
    for(const r of B.roads){
      r.km=Ops.lineLength(r.points)
      if(r.condition<30||r.bridges.some(b=>b.condition<30))continue
      const cov=Ops.lineCoverage(r.points,.3)
      for(let i=0;i<N;i++)if(cov[i])road[i]=Math.max(road[i],cov[i])
    }
    const crossings=working(s,'crossing')
    for(let i=0;i<N;i++){
      if(!road[i])continue
      let b=road[i]*.55
      if(crossings.length){const p=Core.cellCenter(i);for(const c of crossings)if(Math.hypot(c.x-p.x,c.y-p.y)<1){b*=.15;break}}
      barrier[i]=b
      erosion[i]=road[i]*sl[i]
    }
    s.roadCov=road;s.barrier=barrier;s.roadErosion=erosion
    towerCover(s)
    let research=0
    for(const st of working(s,'lab'))research+=.1
    s.researchBonus=Math.min(.15,research)
  },
  recurring(s,lines){
    const B=s.build
    let upkeep=0
    for(const st of B.structures)upkeep+=STRUCTURES[st.type].upkeep
    for(const r of B.roads)upkeep+=(r.km||0)*ROAD.upkeepPerKm+r.bridges.length*100
    if(upkeep)lines['Infrastructure upkeep']=upkeep
    if(B.crews>1)lines['Construction crews']=(B.crews-1)*CREW.retainer
  },
  day(s,random){dayTick(s,random)},
  month(s){
    const labs=working(s,'lab').length
    if(labs)Core.earn(s,900*labs,'Laboratory bench fees')
  },
  serialize(s,out){
    const B=s.build
    out.build={nextId:B.nextId,crews:B.crews,projects:B.projects,structures:B.structures,roads:B.roads.map(({id,points,bridges,condition,built})=>({id,points,bridges,condition,built}))}
  },
  deserialize(s,data){
    const d=data.build
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x,B=s.build
    const pt=p=>({x:clamp(num(p?.x,CAMP.x),0,WORLD.w),y:clamp(num(p?.y,CAMP.y),0,WORLD.h)})
    B.nextId=Math.max(1,Math.floor(num(d.nextId,1)));B.crews=clamp(Math.floor(num(d.crews,1)),1,CREW.max)
    B.structures=(d.structures||[]).filter(x=>STRUCTURES[x?.type]).map(x=>({id:num(x.id),type:x.type,...pt(x),condition:clamp(num(x.condition,100),0,100),built:num(x.built)}))
    const bridge=b=>({...pt(b),river:String(b.river||'river').slice(0,40),perennial:!!b.perennial,condition:clamp(num(b.condition,100),0,100)})
    B.roads=(d.roads||[]).map(r=>({id:num(r.id),points:Ops.cleanLine(r.points),bridges:(r.bridges||[]).slice(0,20).map(bridge),condition:clamp(num(r.condition,100),0,100),built:num(r.built)})).filter(r=>r.points.length>1)
    B.projects=(d.projects||[]).filter(p=>p&&(STRUCTURES[p.type]||p.type==='road')).slice(0,20).map(p=>({id:num(p.id),type:p.type,...pt(p),
      points:p.type==='road'?Ops.cleanLine(p.points):undefined,bridges:p.type==='road'?(p.bridges||[]).slice(0,20).map(bridge):undefined,
      days:Math.max(1,num(p.days,1)),done:clamp(num(p.done),0,1e6),started:num(p.started),cost:Math.max(0,num(p.cost))}))
  }}
Core.extend(plugin)

function working(s,type){return (s.build?.structures||[]).filter(x=>x.type===type&&x.condition>=30)}
function towerCover(s){
  if(!s.patrolCov)s.patrolCov=new Float32Array(N)
  for(const t of working(s,'tower'))for(const [i,f] of Core.brushCells([t],2.5))s.patrolCov[i]=Math.min(1,s.patrolCov[i]+.35*f)
}
Ops.coverageHooks.push(towerCover)
function power(s){
  let demand=0,supply=0
  for(const st of s.build.structures){
    if(st.condition<30)continue
    const p=STRUCTURES[st.type].power
    if(p>0)demand+=p;else supply-=p
  }
  return {demand,supply,deficit:Math.max(0,demand-supply)}
}
function dayTick(s,random){
  const B=s.build,m=Core.season(s),rain=Core.RAIN[m]*(s.rainMod??1)
  // Crews work on projects in order; mud halves the pace.
  let crews=B.crews
  for(const p of B.projects){
    if(!crews)break
    crews--
    const pace=rain>.8?.5:1
    p.done+=pace
    const bill=Math.round(CREW.wage*k(s))
    s.finance.cash-=bill;Core.book(s,'expense','Construction labour',bill)
    if(p.done>=p.days)finish(s,p)
  }
  B.projects=B.projects.filter(p=>p.done<p.days)
  // Wear: slow with upkeep paid, fast when the reserve cannot pay its bills.
  const decay=s.finance.insolvent?.2:.012
  let disabled=false
  for(const st of B.structures){const was=st.condition>=30;st.condition=Math.max(0,st.condition-decay);if(was&&st.condition<30)disabled=true}
  for(const r of B.roads){const was=r.condition>=30;r.condition=Math.max(0,r.condition-decay*(rain>.6?2:1));if(was&&r.condition<30)disabled=true}
  if(disabled)Core.recompute(s)
  // Generators cover any power the solar panels cannot.
  B.power=power(s)
  s.fuelUse=(s.fuelUse??0)+B.power.deficit*2.5
  // Roads drain onto steep ground and carry invasive seed along their verges.
  if(s.roadCov){
    for(let i=0;i<N;i++){
      if(!s.roadCov[i])continue
      if(rain>.5&&s.roadErosion[i]>.05)s.degr[i]=Math.min(1,s.degr[i]+s.roadErosion[i]*.004*rain)
      if(!s.region.landuse[i])s.invasive[i]=Math.min(1,s.invasive[i]+s.roadCov[i]*.00035)
    }
  }
}
function finish(s,p){
  const B=s.build
  if(p.type==='road'){
    B.roads.push({id:p.id,points:p.points,bridges:p.bridges,condition:100,built:s.day})
    log(s,'Road finished: '+Ops.lineLength(p.points).toFixed(1)+' km'+(p.bridges.length?' with '+p.bridges.length+' bridge'+(p.bridges.length>1?'s':''):'')+'.')
  }else{
    const st={id:p.id,type:p.type,x:p.x,y:p.y,condition:100,built:s.day}
    B.structures.push(st)
    if(p.type==='station')Ops.buildOutpost(s,p,{free:true,station:true,name:'Ranger station '+working(s,'station').length})
    if(p.type==='lodge')Tour.build(s,'lodge',p,{free:true})
    log(s,STRUCTURES[p.type].name+' finished.')
  }
  Core.recompute(s)
}

// ---------- Planning ----------
function siteCheck(s,type,p){
  const def=STRUCTURES[type],i=Core.cellOf(p)
  if(def.where==='reserve'&&!(s.reserveCov[i]>0))return def.name+'s are built inside the reserve.'
  if(def.where==='tourism'&&!(s.zoneCov.tourism[i]>.2))return def.name+'s go inside a tourism zone.'
  if(def.where==='road'){
    const d=Math.min(Infinity,...s.build.roads.map(r=>Ops.lineDist(p,r.points)))
    if(!(d<.3))return 'Wildlife crossings go on one of your roads.'
  }
  if(s.region.wetland[i]&&type!=='crossing')return 'Too wet to build here.'
  if(s.build.structures.concat(s.build.projects.filter(x=>x.type!=='road')).some(x=>Math.hypot(x.x-p.x,x.y-p.y)<.15))return 'Too close to another building.'
  if(type==='lodge'&&s.tourism?.facilities?.some(x=>Math.hypot(x.x-p.x,x.y-p.y)<.25))return 'Too close to another tourism facility.'
  if(type==='station'&&s.ops.outposts.concat(s.build.projects.filter(x=>x.type==='station')).some(o=>Math.hypot(o.x-p.x,o.y-p.y)<2))return 'Too close to camp or another outpost.'
  return ''
}
function quoteStructure(s,type,p){
  const def=STRUCTURES[type],problem=siteCheck(s,type,p)
  const materials=Math.round(def.cost*k(s)),haul=transport(s,materials,p)
  const days=def.days,crewWait=s.build.projects.length>=s.build.crews
  return {ok:!problem,reason:problem,materials,haul,total:materials+haul,days,labour:Math.round(days*CREW.wage*k(s)),wait:crewWait,
    text:problem||def.name+': '+money(materials)+' materials + '+money(haul)+' trucking ('+haulKm(s,p).toFixed(1)+' km from a road), about '+days+' crew-days ('+money(days*CREW.wage*k(s))+' wages)'+(crewWait?', after the projects ahead of it':'')+'. Upkeep '+money(def.upkeep)+'/mo.'+(def.power>0?' Draws '+def.power+' power.':'')}
}
function quoteRoad(s,points){
  const pts=Ops.cleanLine(points),km=Ops.lineLength(pts)
  if(pts.length<2||km<.2)return {ok:false,reason:'Draw a longer road.',text:'Draw a longer road.'}
  const bridges=bridgesFor(s,pts)
  const sl=slope(s)
  let steep=0,cells=0
  for(let t=0;t<=1;t+=.05){const i=Core.cellOf(Ops.pointAlong(pts,t));steep+=sl[i];cells++}
  steep/=cells
  let inside=0
  for(let t=0;t<=1;t+=.1)if(s.reserveCov[Core.cellOf(Ops.pointAlong(pts,t))]>0)inside++
  const materials=Math.round((km*ROAD.perKm*(1+steep)+bridges.length*ROAD.bridge)*k(s))
  const haul=transport(s,materials,pts[0])
  const days=Math.ceil(km*ROAD.daysPerKm*(1+steep)+bridges.length*ROAD.bridgeDays)
  const warn=[steep>.25?'Steep ground: expect gullies and washed-out sections in the rains.':'',
    bridges.length?bridges.length+' bridge'+(bridges.length>1?'s':'')+' needed.':'',
    'Roads split habitat: add a wildlife crossing where herds move.'].filter(Boolean).join(' ')
  const ok=inside>=4
  return {ok,reason:ok?'':'Roads run mostly inside the reserve.',points:pts,km,bridges,steep,materials,haul,days,total:materials+haul,
    text:ok?'Dirt road · '+km.toFixed(1)+' km: '+money(materials)+' materials + '+money(haul)+' trucking, about '+days+' crew-days. '+warn:'Roads run mostly inside the reserve.'}
}
function start(s,proj,q){
  if(!Core.spend(s,q.total,'Construction materials'))return {ok:false,message:'Materials and trucking cost '+money(q.total)+'.'}
  s.build.projects.push({...proj,id:s.build.nextId++,days:q.days,done:0,started:s.day,cost:q.total})
  return {ok:true,message:'Materials ordered. '+(s.build.projects.length>s.build.crews?'Queued behind '+(s.build.projects.length-s.build.crews)+' project(s).':'The crew starts tomorrow.')}
}
function commission(s,type,p){
  if(!STRUCTURES[type])return {ok:false,message:'Unknown building.'}
  const q=quoteStructure(s,type,p)
  if(!q.ok)return {ok:false,message:q.reason}
  return start(s,{type,x:+p.x.toFixed(3),y:+p.y.toFixed(3)},q)
}
function buildRoad(s,points){
  const q=quoteRoad(s,points)
  if(!q.ok)return {ok:false,message:q.reason}
  const p=q.points[0]
  return start(s,{type:'road',x:p.x,y:p.y,points:q.points,bridges:q.bridges},q)
}
function cancel(s,id){
  const p=s.build.projects.find(x=>x.id===id)
  if(!p)return {ok:false,message:'No such project.'}
  s.build.projects=s.build.projects.filter(x=>x!==p)
  const refund=Math.round(p.cost*.4*(1-p.done/p.days))
  if(refund)Core.earn(s,refund,'Materials resold')
  return {ok:true,message:'Project cancelled; '+money(refund)+' of materials resold.'}
}
function setCrews(s,n){s.build.crews=clamp(Math.round(n),1,CREW.max)}
function repairCost(s,thing,type){
  const base=type==='road'?(thing.km||Ops.lineLength(thing.points))*ROAD.perKm:STRUCTURES[thing.type].cost
  const road=Math.round(base*.3*(100-thing.condition)/100*k(s))
  const bridges=type==='road'?(thing.bridges||[]).reduce((t,b)=>t+Math.round(ROAD.bridge*.3*(100-b.condition)/100*k(s)),0):0
  return road+bridges
}
function repair(s,kind,id){
  const list=kind==='road'?s.build.roads:s.build.structures,thing=list.find(x=>x.id===id)
  if(!thing)return {ok:false,message:'Nothing to repair.'}
  const cost=repairCost(s,thing,kind)
  if(!cost)return {ok:false,message:'Already in good repair.'}
  if(!Core.spend(s,cost,'Infrastructure repairs'))return {ok:false,message:'Repairs cost '+money(cost)+'.'}
  thing.condition=100
  if(kind==='road')for(const b of thing.bridges)b.condition=100
  Core.recompute(s)
  return {ok:true,message:'Repaired for '+money(cost)+'.'}
}
function demolish(s,id){
  const st=s.build.structures.find(x=>x.id===id)
  s.build.structures=s.build.structures.filter(x=>x.id!==id)
  if(st?.type==='station'){
    const out=s.ops.outposts.find(o=>o.id!==0&&Math.hypot(o.x-st.x,o.y-st.y)<.05)
    if(out){
      s.ops.outposts=s.ops.outposts.filter(o=>o!==out)
      for(const p of s.ops.staff)if(p.base===out.id)p.base=0
      for(const v of s.ops.vehicles)if(v.base===out.id)v.base=0
    }
  }
  if(st?.type==='lodge'&&s.tourism?.facilities){
    s.tourism.facilities=s.tourism.facilities.filter(f=>!(f.type==='lodge'&&Math.hypot(f.x-st.x,f.y-st.y)<.05))
  }
  Core.recompute(s)
}
function removeRoad(s,id){s.build.roads=s.build.roads.filter(x=>x.id!==id);Core.recompute(s)}
// Share of a straight journey that runs along a working road.
function roadShare(s,a,b){
  if(!s.roadCov)return 0
  let on=0
  for(let t=0;t<=1;t+=.1){
    const i=Core.cellOf({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
    if(s.roadCov[i]>.4)on++
  }
  return on/11
}
const near=(s,type,p,km)=>working(s,type).some(x=>Math.hypot(x.x-p.x,x.y-p.y)<km)

// Roads speed up drivers; a clinic helps vets.
Ops.modifiers.push((s,ctx)=>{
  const out={speed:1}
  if(ctx.driving&&ctx.from&&ctx.to)out.speed=1+roadShare(s,ctx.from,ctx.to)*1.5
  if((ctx.type==='injury'||ctx.type==='disease')&&working(s,'clinic').length){out.chance=.15;out.work=-1}
  return out
})
// The visitor centre teaches and reassures.
Tour.modifiers.push(s=>working(s,'visitor').length?{education:.25,safety:.1,perVisitor:4}:null)

const api={STRUCTURES,ROAD,CREW,quoteStructure,quoteRoad,commission,buildRoad,cancel,setCrews,repair,repairCost,demolish,removeRoad,
  working,near,power,haulKm,bridgesFor,roadShare,slope}
Core.Build=api
root.RainwardBuild=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

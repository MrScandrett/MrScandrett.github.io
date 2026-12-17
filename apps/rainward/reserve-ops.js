// Phase 4 · Rangers, employees and logistics. Individual staff with experience,
// salary, stamina, specialisation and availability; vehicles that wear out and
// break; outposts; patrol routes with day and night shifts; incidents that need
// the right person, a working vehicle and time to get there. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const {WORLD,CELL,N,CAMP,clamp}=Core

const ROLES={
  ranger:{name:'Ranger',salary:1450,specs:['Tracking','Anti-poaching','Night patrol','Driving']},
  vet:{name:'Wildlife veterinarian',salary:3200,specs:['Large mammals','Rhino care','Field surgery']},
  ecologist:{name:'Ecologist',salary:2600,specs:['Botany','Population surveys','Hydrology']},
  guide:{name:'Tour guide',salary:1250,specs:['Birding','Photography','Education','Hospitality']},
  mechanic:{name:'Mechanic',salary:1500,specs:['Diesel engines','Electrics']},
  officer:{name:'Conservation officer',salary:2100,specs:['Investigation','Anti-poaching','Mediation']},
  coordinator:{name:'Community coordinator',salary:1700,specs:['Livestock','Schools','Mediation']}}
const INCIDENTS={
  snare:{name:'Snare line',roles:['ranger','officer'],work:1,deadline:6,spec:'Tracking'},
  poaching:{name:'Poachers’ camp',roles:['officer','ranger'],work:2,deadline:3,spec:'Anti-poaching'},
  injury:{name:'Injured animal',roles:['vet'],work:2,deadline:4,spec:'Large mammals'},
  conflict:{name:'Crop-raid complaint',roles:['coordinator','officer','ranger'],work:2,deadline:8,spec:'Mediation'},
  invasive:{name:'Invasive outbreak',roles:['ecologist','ranger'],work:3,deadline:14,spec:'Botany'}}
const FIRST='Amani Neema Baraka Zawadi Juma Wanjiru Otieno Nyokabi Saitoti Halima Omondi Akinyi Lekishon Imani Rehema Kiprono Naserian Tumaini Faraji Atieno Musa Nasimiyu Kamau Waithera'.split(' ')
const LAST='Mwangi Ole Sankale Achieng Kiplagat Njeri Mutua Wekesa Lemayian Chebet Odhiambo Kariuki Nkoitoi Wambui Barasa Nyambura Langat Ruto Koech Njoroge'.split(' ')
const PRICES={recruit:500,vehicle:38000,service:350,outpost:9000,outpostUpkeep:150,repair:900,fuelPerKm:.2}
const SPEED={vehicle:30,foot:7}      // km a day, rough terrain at game scale

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function segDist(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/len,0,1)
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
}
function lineDist(p,pts){let d=Infinity;for(let i=1;i<pts.length;i++)d=Math.min(d,segDist(p,pts[i-1],pts[i]));return d}
function lineLength(pts){let l=0;for(let i=1;i<pts.length;i++)l+=dist(pts[i-1],pts[i]);return l}
function pointAlong(pts,t){
  const total=lineLength(pts)*clamp(t,0,1)
  let run=0
  for(let i=1;i<pts.length;i++){
    const seg=dist(pts[i-1],pts[i])
    if(run+seg>=total){const f=seg?(total-run)/seg:0;return {x:pts[i-1].x+(pts[i].x-pts[i-1].x)*f,y:pts[i-1].y+(pts[i].y-pts[i-1].y)*f}}
    run+=seg
  }
  return {...pts.at(-1)}
}
// 1 on the line, fading to 0 at `radius` km.
function lineCoverage(pts,radius){
  const out=new Float32Array(N),b=Core.bounds(pts)
  const c0=Math.max(0,Math.floor((b.x0-radius)/CELL)),c1=Math.min(WORLD.cols-1,Math.floor((b.x1+radius)/CELL))
  const r0=Math.max(0,Math.floor((b.y0-radius)/CELL)),r1=Math.min(WORLD.rows-1,Math.floor((b.y1+radius)/CELL))
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const i=r*WORLD.cols+c,d=lineDist(Core.cellCenter(i),pts)
    if(d<radius)out[i]=1-d/radius*.6
  }
  return out
}
const cleanLine=pts=>Array.isArray(pts)?pts.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).map(p=>({x:clamp(+p.x,0,WORLD.w),y:clamp(+p.y,0,WORLD.h)})):[]

function makePerson(s,role,random,exp){
  const R=ROLES[role],e=exp??(.2+random()*.65),pick=a=>a[Math.floor(random()*a.length)]
  return {id:s.ops.nextId++,name:pick(FIRST)+' '+pick(LAST),role,spec:pick(R.specs),exp:+e.toFixed(2),
    salary:Math.round(R.salary*(.8+e*.4)/10)*10,stamina:100,status:'available',base:0,task:null,leave:0}
}
function makeVehicle(s,condition){
  const n=s.ops.vehicles.length+1
  return {id:s.ops.nextId++,name:'Land Cruiser '+n,condition,status:'ready',repair:0,base:0,km:0}
}
function refreshCandidates(s,random){
  const roles=Object.keys(ROLES)
  s.ops.candidates=Array.from({length:4},(_,i)=>makePerson(s,i===0?'ranger':roles[Math.floor(random()*roles.length)],random))
}
const outpost=(s,id)=>s.ops.outposts.find(o=>o.id===id)||s.ops.outposts[0]
const home=(s,thing)=>outpost(s,thing.base)
const person=(s,id)=>s.ops.staff.find(p=>p.id===id)
const vehicle=(s,id)=>s.ops.vehicles.find(v=>v.id===id)
const log=(s,text)=>s.events.unshift({day:s.day,text})
const fee=(s,n)=>Math.round(n*Core.DIFFICULTY[s.difficulty].cost)

// ---------- Plugin ----------
const plugin={
  init(s,random){
    s.ops={nextId:1,staff:[],vehicles:[],outposts:[{id:0,name:'Camp',x:CAMP.x,y:CAMP.y}],patrols:[],incidents:[],candidates:[],
      resolved:{snare:0,poaching:0,injury:0,conflict:0,invasive:0},failed:{snare:0,poaching:0,injury:0,conflict:0,invasive:0},
      lastConflicts:0,deterrence:0,welfare:0,auto:true}
    for(let i=0;i<Core.START.rangers;i++)s.ops.staff.push(makePerson(s,'ranger',random,.35+i*.1))
    s.ops.vehicles.push(makeVehicle(s,88))
    s.ops.vehicles.push(makeVehicle(s,71))
    refreshCandidates(s,random)
    sync(s)
  },
  recompute(s){
    if(!s.ops)return
    for(const p of s.ops.patrols){p.cov=lineCoverage(p.points,.9);p.km=lineLength(p.points)}
    updateCoverage(s)
  },
  recurring(s,lines){
    lines['Salaries']=s.ops.staff.reduce((t,p)=>t+p.salary,0)
    lines['Vehicle maintenance']=s.ops.vehicles.length*Core.PRICES.vehicle
    const posts=s.ops.outposts.filter(o=>o.id&&!o.station).length
    if(posts)lines['Outpost upkeep']=posts*PRICES.outpostUpkeep
  },
  day(s,random){dayTick(s,random)},
  month(s,random){
    s.ops.lastConflicts=0
    refreshCandidates(s,random)
    // One person a month may take a few days' leave.
    const free=s.ops.staff.filter(p=>p.status==='available')
    if(free.length>2&&random()<.35){const p=free[Math.floor(random()*free.length)];p.status='leave';p.leave=3}
  },
  serialize(s,out){
    const o=s.ops
    out.ops={nextId:o.nextId,staff:o.staff,vehicles:o.vehicles,outposts:o.outposts,
      patrols:o.patrols.map(({id,points,staff,vehicle,shift,activity})=>({id,points,staff,vehicle,shift,activity})),
      incidents:o.incidents.slice(0,30),candidates:o.candidates,resolved:o.resolved,failed:o.failed,lastConflicts:o.lastConflicts,deterrence:o.deterrence,welfare:o.welfare,auto:o.auto!==false}
  },
  deserialize(s,data){
    const o=data.ops
    if(!o)return                     // version 1 saves keep the starting crew
    const num=(v,d=0)=>Number.isFinite(+v)?+v:d
    const cleanPerson=p=>ROLES[p?.role]&&{id:num(p.id),name:String(p.name||'Staff').slice(0,40),role:p.role,
      spec:ROLES[p.role].specs.includes(p.spec)?p.spec:ROLES[p.role].specs[0],exp:clamp(num(p.exp,.4),0,1),salary:Math.max(0,num(p.salary,ROLES[p.role].salary)),
      stamina:clamp(num(p.stamina,100),0,100),status:['available','travel','working','returning','resting','leave','night'].includes(p.status)?p.status:'available',
      base:num(p.base),leave:num(p.leave),task:p.task&&typeof p.task==='object'?cleanTask(p.task):null}
    const cleanTask=t=>({kind:String(t.kind),phase:['out','work','back'].includes(t.phase)?t.phase:'back',left:num(t.left),total:Math.max(.01,num(t.total,1)),
      work:num(t.work),from:{x:num(t.from?.x,CAMP.x),y:num(t.from?.y,CAMP.y)},to:{x:num(t.to?.x,CAMP.x),y:num(t.to?.y,CAMP.y)},
      incident:t.incident==null?null:num(t.incident),vehicle:t.vehicle==null?null:num(t.vehicle),chance:clamp(num(t.chance,.5),0,1),ref:t.ref==null?null:String(t.ref).slice(0,40)})
    s.ops.nextId=Math.max(1,Math.floor(num(o.nextId,1)))
    if(Array.isArray(o.staff))s.ops.staff=o.staff.map(cleanPerson).filter(Boolean)
    if(Array.isArray(o.candidates))s.ops.candidates=o.candidates.map(cleanPerson).filter(Boolean).slice(0,6)
    if(Array.isArray(o.vehicles))s.ops.vehicles=o.vehicles.map(v=>({id:num(v.id),name:String(v.name||'Vehicle').slice(0,40),condition:clamp(num(v.condition,80),0,100),
      status:['ready','out','repair'].includes(v.status)?v.status:'ready',repair:num(v.repair),base:num(v.base),km:num(v.km)}))
    if(Array.isArray(o.outposts)&&o.outposts.length)s.ops.outposts=o.outposts.map(p=>({id:num(p.id),name:String(p.name||'Outpost').slice(0,40),x:clamp(num(p.x,CAMP.x),0,WORLD.w),y:clamp(num(p.y,CAMP.y),0,WORLD.h),...(p.station?{station:true}:{})}))
    if(Array.isArray(o.patrols))s.ops.patrols=o.patrols.map(p=>({id:num(p.id),points:cleanLine(p.points),staff:p.staff==null?null:num(p.staff),vehicle:p.vehicle==null?null:num(p.vehicle),
      shift:p.shift==='night'?'night':'day',activity:clamp(num(p.activity),0,1)})).filter(p=>p.points.length>1)
    if(Array.isArray(o.incidents))s.ops.incidents=o.incidents.filter(i=>INCIDENTS[i?.type]).map(i=>({id:num(i.id),type:i.type,x:num(i.x),y:num(i.y),day:num(i.day),deadline:num(i.deadline),
      status:['open','assigned','resolved','failed'].includes(i.status)?i.status:'open',herd:i.herd==null?null:num(i.herd),staff:i.staff==null?null:num(i.staff),village:i.village?String(i.village).slice(0,40):''}))
    for(const key of ['resolved','failed'])if(o[key])for(const k in s.ops[key])s.ops[key][k]=Math.max(0,Math.floor(num(o[key][k])))
    s.ops.auto=o.auto!==false
    s.ops.lastConflicts=num(o.lastConflicts);s.ops.deterrence=num(o.deterrence);s.ops.welfare=num(o.welfare)
    sync(s)
  }}
Core.extend(plugin)

function sync(s){
  s.finance.rangers=s.ops.staff.filter(p=>p.role==='ranger'&&p.status!=='leave').length
  s.finance.vehicles=s.ops.vehicles.length
}
const coverageHooks=[]
function updateCoverage(s){
  const cov=s.patrolCov||(s.patrolCov=new Float32Array(N))
  cov.fill(0)
  for(const p of s.ops.patrols){
    if(!p.cov)continue
    const w=p.activity*(p.shift==='night'?1.15:1)
    if(w<.02)continue
    for(let i=0;i<N;i++)if(p.cov[i])cov[i]=Math.min(1,cov[i]+p.cov[i]*w)
  }
  for(const fn of coverageHooks)fn(s)
}
// Share of the reserve that patrols reach (0–1).
function patrolShare(s){
  let a=0,c=0
  for(let i=0;i<N;i++)if(s.reserveCov[i]>0){a+=s.reserveCov[i];c+=s.reserveCov[i]*Math.min(1,s.patrolCov?.[i]||0)}
  return a?c/a:0
}

// ---------- Daily logistics ----------
function dayTick(s,random){
  const o=s.ops,risk=Core.DIFFICULTY[s.difficulty].risk
  let fuel=4                                    // generators and camp runs
  const busy=new Set()
  // Tasks in progress: travel out, work, travel back.
  for(const p of o.staff){
    const t=p.task
    if(!t)continue
    busy.add(p.id)
    if(t.phase==='out'){
      t.left-=1
      if(t.left<=0){t.phase='work';p.status='working'}
    }else if(t.phase==='work'){
      t.work-=1;p.stamina=Math.max(0,p.stamina-9)
      if(t.work<=0){
        finishTask(s,p,t,random)
        t.phase='back';t.left=t.total;p.status='returning'
      }
    }else{
      t.left-=1
      if(t.left<=0){
        const v=vehicle(s,t.vehicle)
        if(v&&v.status==='out'){v.status='ready';wear(s,v,t.total*SPEED.vehicle*2,random)}
        p.task=null;p.status=p.stamina<25?'resting':'available'
      }
    }
  }
  // Patrols.
  const usedCars=new Set()
  for(const pat of o.patrols){
    const r=person(s,pat.staff)
    let ran=0
    if(r&&!r.task&&!busy.has(r.id)&&r.stamina>=30&&(r.status==='available'||r.status==='night')){
      const v=vehicle(s,pat.vehicle),driving=v&&v.status==='ready'&&!usedCars.has(v.id)
      ran=driving?1:Math.min(1,8/Math.max(1,pat.km))
      r.stamina=Math.max(0,r.stamina-(pat.shift==='night'?9:5)-(driving?0:4))
      r.status=pat.shift==='night'?'night':'available'
      busy.add(r.id)
      if(driving){
        usedCars.add(v.id)
        fuel+=pat.km*2*PRICES.fuelPerKm
        wear(s,v,pat.km*2,random)
      }
      for(const h of s.herds)if(lineDist(h,pat.points)<.9)h.seen=s.day
    }
    pat.activity=pat.activity*.85+ran*.15
  }
  updateCoverage(s)
  // Rest and recovery.
  for(const p of o.staff){
    if(p.status==='leave'){if(--p.leave<=0)p.status='available';continue}
    if(busy.has(p.id))continue
    p.stamina=Math.min(100,p.stamina+12)
    if(p.status==='resting'&&p.stamina>=70)p.status='available'
    if(p.status==='night'&&!o.patrols.some(x=>x.staff===p.id&&x.shift==='night'))p.status='available'
  }
  // Workshop.
  const mechanic=o.staff.some(p=>p.role==='mechanic'&&p.status!=='leave')
  for(const v of o.vehicles)if(v.status==='repair'){
    v.repair-=mechanic?2:1
    if(v.repair<=0){v.status='ready';v.condition=Math.max(v.condition,92);log(s,v.name+' is back from the workshop.')}
  }
  if(o.deterrence>0)o.deterrence--
  s.fuelUse=fuel
  // Crop raids reported by the region model become complaints to answer.
  if(s.conflicts>o.lastConflicts){
    const v=s.events.find(e=>e.day===s.day&&/raided crops near/.test(e.text))
    const village=v?s.region.villages.find(x=>v.text.includes(x.name)):null
    if(village&&!o.incidents.some(i=>i.status!=='resolved'&&i.status!=='failed'&&i.type==='conflict'&&i.village===village.name))
      spawn(s,'conflict',{x:village.x+.3,y:village.y+.3},null,village.name)
  }
  o.lastConflicts=s.conflicts
  generate(s,random,risk)
  // Standing order: send the best available team to each new call.
  if(o.auto)for(const inc of o.incidents)if(inc.status==='open'&&plan(s,inc).ok)dispatch(s,inc.id)
  // Deadlines for incidents nobody reached.
  for(const inc of o.incidents)if(inc.status==='open'&&s.day>inc.deadline)fail(s,inc,random)
  o.incidents=o.incidents.filter(i=>i.status==='open'||i.status==='assigned'||s.day-i.day<45).slice(0,40)
  sync(s)
}
function wear(s,v,km,random){
  v.km+=km
  v.condition=Math.max(0,v.condition-km*.035)
  if(v.status!=='repair'&&v.condition<40&&random()<(40-v.condition)/160){
    v.status='repair';v.repair=8
    const bill=fee(s,PRICES.repair*(1+(40-v.condition)/40))
    s.finance.cash-=bill;Core.book(s,'expense','Vehicle repairs',bill)
    log(s,v.name+' broke down: $'+bill.toLocaleString('en-US')+' in parts and a week or more in the workshop.')
    // Anyone driving it walks the rest of the way.
    for(const p of s.ops.staff)if(p.task?.vehicle===v.id&&p.task.phase!=='work'){p.task.left*=SPEED.vehicle/SPEED.foot;p.task.total*=SPEED.vehicle/SPEED.foot;p.task.vehicle=null}
  }
}
function generate(s,random,risk){
  const area=Core.reserveArea(s),open=s.ops.incidents.filter(i=>i.status==='open'||i.status==='assigned').length
  if(open>=6||random()>.022*risk*Math.sqrt(1+area/2))return
  const roll=random()
  const type=roll<.32?'snare':roll<.5?'poaching':roll<.78?'injury':'invasive'
  let herd=null,spot
  if(type==='invasive'){
    const cells=[]
    for(let i=0;i<N;i+=7)if(s.reserveCov[i]>.5&&s.invasive[i]>.2)cells.push(i)
    if(!cells.length)return
    spot=Core.cellCenter(cells[Math.floor(random()*cells.length)])
  }else{
    const pool=s.herds.filter(h=>Core.SPECIES[h.k].diet!=='predator'&&(type!=='poaching'||h.k===3||h.k===4||h.k===6))
    if(!pool.length)return
    herd=pool[Math.floor(random()*pool.length)]
    spot={x:clamp(herd.x+(random()-.5)*.8,.2,WORLD.w-.2),y:clamp(herd.y+(random()-.5)*.8,.2,WORLD.h-.2)}
    // Patrols and recent arrests deter snaring and poaching.
    const guard=s.patrolCov?.[Core.cellOf(spot)]||0
    if((type==='snare'||type==='poaching')&&random()<guard*.7+(s.ops.deterrence>0?.4:0))return
  }
  spawn(s,type,spot,herd?.id??null)
}
function spawn(s,type,spot,herd,village=''){
  const kind=INCIDENTS[type]
  const inc={id:s.ops.nextId++,type,x:+spot.x.toFixed(3),y:+spot.y.toFixed(3),day:s.day,deadline:s.day+kind.deadline,status:'open',herd,staff:null,village}
  s.ops.incidents.unshift(inc)
  log(s,kind.name+' reported near '+placeName(s,spot)+'. Respond within '+kind.deadline+' days.')
  return inc
}
function placeName(s,p){
  const v=Core.nearestVillage(s.region,p),d=dist(v,p)
  return d<3?v.name:Core.ECO_REGIONS[s.region.eco[Core.cellOf(p)]].toLowerCase()+' '+(p.y<WORLD.h/2?'north':'south')+' of camp'
}

// ---------- Dispatch ----------
// The best available person for a job, the vehicle they would take, and how
// long it would all take. Used both to quote and to act.
function plan(s,inc,{staff:staffId,vehicle:vehicleId}={}){
  const kind=INCIDENTS[inc.type]
  const pool=s.ops.staff.filter(p=>kind.roles.includes(p.role)&&p.status==='available'&&!p.task&&p.stamina>=25&&(staffId==null||p.id===staffId))
  if(!pool.length){
    const anyone=s.ops.staff.some(p=>kind.roles.includes(p.role))
    return {ok:false,reason:anyone?'Every '+kind.roles.map(r=>ROLES[r].name.toLowerCase()).join(' or ')+' is busy, resting or on leave.':'Nobody on staff can handle this. Hire a '+ROLES[kind.roles[0]].name.toLowerCase()+'.'}
  }
  const score=p=>p.exp+(p.spec===kind.spec?.15:0)+(kind.roles.indexOf(p.role)===0?.1:0)-dist(home(s,p),inc)*.02+p.stamina/500
  const who=pool.reduce((a,b)=>score(a)>score(b)?a:b)
  const start=home(s,who),d=dist(start,inc)
  const ready=s.ops.vehicles.filter(v=>v.status==='ready'&&(vehicleId==null||v.id===vehicleId))
  let car=ready.length?ready.reduce((a,b)=>dist(home(s,a),start)<dist(home(s,b),start)?a:b):null
  const litres=d*2*PRICES.fuelPerKm
  if(car&&s.finance.fuel<litres)car=null
  // Roads, clinics and other infrastructure adjust speed, odds and time on site.
  const mod=modify(s,{type:inc.type,from:start,to:inc,driving:!!car})
  const travel=Math.max(.2,d/((car?SPEED.vehicle:SPEED.foot)*mod.speed))
  const arrive=s.day+travel,late=arrive>inc.deadline
  const chance=clamp(.5+who.exp*.35+(who.spec===kind.spec?.1:0)+(who.stamina-50)/400-(late?.35:0)+(kind.roles.indexOf(who.role)===0?.05:0)+mod.chance,.1,.97)
  const note=car?'':s.ops.vehicles.some(v=>v.status==='repair')?'No vehicle free: one is in the workshop, so this team walks.':'No vehicle free, so this team walks.'
  return {ok:true,staff:who,vehicle:car,distance:d,travel,work:Math.max(1,kind.work+mod.work),litres:car?litres:0,chance,late,note}
}
function dispatch(s,incId,choice){
  const inc=s.ops.incidents.find(i=>i.id===incId)
  if(!inc||inc.status!=='open')return {ok:false,message:'That call is already handled.'}
  const p=plan(s,inc,choice)
  if(!p.ok)return {ok:false,message:p.reason}
  const from=home(s,p.staff)
  p.staff.task={kind:'incident',phase:'out',left:p.travel,total:p.travel,work:p.work,from:{x:from.x,y:from.y},to:{x:inc.x,y:inc.y},incident:inc.id,vehicle:p.vehicle?.id??null,chance:p.chance,ref:null}
  p.staff.status='travel'
  if(p.vehicle){p.vehicle.status='out';s.finance.fuel-=p.litres}
  inc.status='assigned';inc.staff=p.staff.id
  return {ok:true,message:p.staff.name+' ('+ROLES[p.staff.role].name.toLowerCase()+') '+(p.vehicle?'drives':'walks')+' to the '+INCIDENTS[inc.type].name.toLowerCase()+': '+p.travel.toFixed(1)+' days out, '+p.work+' on site.'+(p.late?' They will arrive after the deadline.':'')}
}
// Other systems register modifiers: fn(s,{type,from,to,driving}) → {speed,chance,work}.
const modifiers=[]
function modify(s,ctx){
  const out={speed:1,chance:0,work:0}
  for(const fn of modifiers){const m=fn(s,ctx)||{};out.speed*=m.speed??1;out.chance+=m.chance||0;out.work+=m.work||0}
  return out
}
// Non-incident jobs (surveys, reports) other systems can hand out.
const taskHandlers={}
function onTask(kind,fn){taskHandlers[kind]=fn}
function assignTask(s,{roles,kind,to,work,ref}){
  const pool=s.ops.staff.filter(p=>roles.includes(p.role)&&p.status==='available'&&!p.task&&p.stamina>=25)
  if(!pool.length)return {ok:false,message:'No '+roles.map(r=>ROLES[r].name.toLowerCase()).join(' or ')+' is free for this.'}
  const who=pool.reduce((a,b)=>a.exp>b.exp?a:b),from=home(s,who),target=to||from
  const car=s.ops.vehicles.find(v=>v.status==='ready')
  const mod=modify(s,{type:kind,from,to:target,driving:!!car})
  const travel=Math.max(.1,dist(from,target)/((car?SPEED.vehicle:SPEED.foot)*mod.speed))
  who.task={kind,phase:'out',left:travel,total:travel,work,from:{x:from.x,y:from.y},to:{x:target.x,y:target.y},incident:null,vehicle:car&&dist(from,target)>.5?car.id:null,chance:clamp(.55+who.exp*.4,.1,.97),ref}
  if(who.task.vehicle)car.status='out'
  who.status='travel'
  return {ok:true,message:who.name+' takes the job: about '+Math.ceil(travel*2+work)+' days.',staff:who}
}
function finishTask(s,p,t,random){
  if(t.kind!=='incident'){taskHandlers[t.kind]?.(s,p,t,random);return}
  const inc=s.ops.incidents.find(i=>i.id===t.incident)
  if(!inc||inc.status!=='assigned')return
  const exp=Math.min(1,p.exp+.01)
  p.exp=+exp.toFixed(2)
  if(random()<t.chance)succeed(s,inc,p);else fail(s,inc,random,p)
}
function herdOf(s,inc){return s.herds.find(h=>h.id===inc.herd)}
function succeed(s,inc,p){
  inc.status='resolved';s.ops.resolved[inc.type]++
  const h=herdOf(s,inc),name=h?Core.SPECIES[h.k].name.toLowerCase():'wildlife'
  const text={snare:p.name+' cleared a snare line before it caught any '+name+'.',
    poaching:p.name+' broke up a poachers’ camp. Poaching will be quieter for a month.',
    injury:p.name+' treated an injured '+name+'. It rejoined its herd.',
    conflict:p.name+' met the farmers at '+inc.village+' and agreed on new watch rotations.',
    invasive:p.name+' cleared an invasive outbreak before it seeded.'}[inc.type]
  if(inc.type==='poaching')s.ops.deterrence=30
  if(inc.type==='injury')s.ops.welfare++
  if(inc.type==='conflict')s.trust=clamp(s.trust+3,0,100)
  if(inc.type==='invasive')for(const [i,f] of Core.brushCells([inc],.6))s.invasive[i]=Math.max(0,s.invasive[i]-.3*f)
  log(s,text)
}
function fail(s,inc,random,p){
  inc.status='failed';s.ops.failed[inc.type]++
  const h=herdOf(s,inc),sp=h?Core.SPECIES[h.k]:null
  let text
  if(inc.type==='snare'){if(h){const loss=Math.max(1,Math.round(h.count*.01));h.count=Math.max(1,h.count-loss);text='A snare line killed '+loss+' '+sp.name.toLowerCase()+'.'}else text='A snare line went uncleared.'}
  else if(inc.type==='poaching'){if(h){const loss=h.k===4?1:2;h.count=Math.max(1,h.count-loss);(s.poachedKills??={})[h.id]=(s.poachedKills[h.id]||0)+loss;text='Poachers killed '+loss+' '+sp.name.toLowerCase()+'.';s.trust=clamp(s.trust-2,0,100)}else{text='Poachers escaped before rangers reached the camp.';s.trust=clamp(s.trust-2,0,100)}}
  else if(inc.type==='injury'){if(h){h.count=Math.max(1,h.count-1);text='An injured '+sp.name.toLowerCase()+' died before a vet could reach it.'}else text='An injured animal could not be reached in time.'}
  else if(inc.type==='conflict'){
    const bill=fee(s,1200);s.finance.cash-=bill;Core.book(s,'expense','Compensation',bill)
    s.trust=clamp(s.trust-6,0,100);text='Farmers at '+inc.village+' were not heard. $'+bill.toLocaleString('en-US')+' compensation, and trust fell.'
  }else{for(const [i,f] of Core.brushCells([inc],1))s.invasive[i]=Math.min(1,s.invasive[i]+.25*f);text='An invasive outbreak spread unchecked.'}
  log(s,(p?p.name+' could not resolve it. ':'')+text)
}

// ---------- Management actions ----------
function hire(s,id){
  const c=s.ops.candidates.find(p=>p.id===id)
  if(!c)return {ok:false,message:'That candidate has taken another job.'}
  if(!Core.spend(s,fee(s,PRICES.recruit),'Recruitment'))return {ok:false,message:'Not enough capital to recruit.'}
  s.ops.candidates=s.ops.candidates.filter(p=>p!==c)
  s.ops.staff.push(c);sync(s)
  return {ok:true,message:c.name+' joins as '+ROLES[c.role].name.toLowerCase()+' · $'+c.salary.toLocaleString('en-US')+' a month.'}
}
function fire(s,id){
  const p=person(s,id)
  if(!p)return {ok:false,message:'No such employee.'}
  if(p.task)return {ok:false,message:p.name+' is out on a job. Wait until they are back.'}
  s.finance.cash-=p.salary;Core.book(s,'expense','Severance',p.salary)
  s.ops.staff=s.ops.staff.filter(x=>x!==p)
  for(const pat of s.ops.patrols)if(pat.staff===id)pat.staff=null
  s.trust=clamp(s.trust-1,0,100);sync(s)
  return {ok:true,message:p.name+' leaves with a month’s severance.'}
}
function buyVehicle(s){
  if(!Core.spend(s,fee(s,PRICES.vehicle),'Vehicles'))return {ok:false,message:'A vehicle costs $'+fee(s,PRICES.vehicle).toLocaleString('en-US')+'.'}
  const v=makeVehicle(s,100);s.ops.vehicles.push(v);sync(s)
  return {ok:true,message:v.name+' bought. It adds $'+Core.PRICES.vehicle+' a month in maintenance.'}
}
function service(s,id){
  const v=vehicle(s,id)
  if(!v||v.status!=='ready')return {ok:false,message:'Only a vehicle at base can go to the workshop.'}
  if(!Core.spend(s,fee(s,PRICES.service),'Vehicle repairs'))return {ok:false,message:'Not enough capital for a service.'}
  v.status='repair';v.repair=3;v.condition=Math.max(v.condition,60)
  return {ok:true,message:v.name+' is in for a service: about '+(s.ops.staff.some(p=>p.role==='mechanic')?2:3)+' days.'}
}
function buildOutpost(s,p,{free=false,name,station=false}={}){
  if(!(s.reserveCov[Core.cellOf(p)]>0))return {ok:false,message:'Outposts go inside the reserve.'}
  if(s.ops.outposts.some(o=>dist(o,p)<2))return {ok:false,message:'Too close to camp or another outpost.'}
  if(!free&&!Core.spend(s,fee(s,PRICES.outpost),'Outposts'))return {ok:false,message:'An outpost costs $'+fee(s,PRICES.outpost).toLocaleString('en-US')+'.'}
  const o={id:s.ops.nextId++,name:name||'Outpost '+s.ops.outposts.length,x:+p.x.toFixed(3),y:+p.y.toFixed(3),...(station?{station:true}:{})}
  s.ops.outposts.push(o)
  return {ok:true,message:o.name+' built. Station staff and vehicles there to answer calls faster.'}
}
function setBase(s,kind,id,base){
  const thing=kind==='vehicle'?vehicle(s,id):person(s,id)
  if(thing&&s.ops.outposts.some(o=>o.id===base))thing.base=base
}
function addPatrol(s,points){
  const pts=cleanLine(points)
  if(pts.length<2||lineLength(pts)<.3)return {ok:false,message:'Draw a longer patrol route.'}
  let inside=0
  for(const p of pts)if(s.reserveCov[Core.cellOf(p)]>0)inside++
  if(inside<pts.length*.5)return {ok:false,message:'Patrol routes should run mostly inside the reserve.'}
  const used=new Set(s.ops.patrols.map(p=>p.staff))
  const r=s.ops.staff.find(p=>p.role==='ranger'&&!used.has(p.id))
  const usedV=new Set(s.ops.patrols.map(p=>p.vehicle))
  const v=s.ops.vehicles.find(x=>!usedV.has(x.id))
  const pat={id:s.ops.nextId++,points:pts,staff:r?.id??null,vehicle:v?.id??null,shift:'day',activity:0}
  s.ops.patrols.push(pat);Core.recompute(s)
  return {ok:true,message:'Patrol route '+lineLength(pts).toFixed(1)+' km'+(r?' · '+r.name:' · no ranger free: assign one in Operations')+(v?' · '+v.name:' · on foot')+'.'}
}
function updatePatrol(s,id,changes){
  const p=s.ops.patrols.find(x=>x.id===id)
  if(!p)return
  if('staff' in changes)p.staff=changes.staff==null||changes.staff===''?null:+changes.staff
  if('vehicle' in changes)p.vehicle=changes.vehicle==null||changes.vehicle===''?null:+changes.vehicle
  if('shift' in changes)p.shift=changes.shift==='night'?'night':'day'
  const r=person(s,p.staff)
  if(r&&r.status==='night'&&p.shift==='day')r.status='available'
  updateCoverage(s)
}
function removePatrol(s,id){s.ops.patrols=s.ops.patrols.filter(p=>p.id!==id);updateCoverage(s)}
// Where someone is right now, for the map.
function position(s,p){
  const t=p.task,base=home(s,p)
  if(!t)return {x:base.x,y:base.y}
  if(t.phase==='work')return t.to
  const f=clamp(1-t.left/t.total,0,1)
  return t.phase==='out'?{x:t.from.x+(t.to.x-t.from.x)*f,y:t.from.y+(t.to.y-t.from.y)*f}:{x:t.to.x+(t.from.x-t.to.x)*f,y:t.to.y+(t.from.y-t.to.y)*f}
}
const roleCount=(s,role)=>s.ops.staff.filter(p=>p.role===role).length

const api={modifiers,modify,coverageHooks,ROLES,INCIDENTS,PRICES,SPEED,lineDist,lineLength,lineCoverage,pointAlong,cleanLine,
  plan,dispatch,assignTask,onTask,hire,fire,buyVehicle,service,buildOutpost,setBase,addPatrol,updatePatrol,removePatrol,
  patrolShare,position,roleCount,person,vehicle,outpost,spawn}
Core.Ops=api
root.RainwardOps=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

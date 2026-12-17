// Phase 6 · Tourism. Six kinds of visitor want different things; they drive the
// safari routes you draw, see (or miss) the animals near them, stay in camps and
// lodges, and leave reviews that shape next month's bookings. Every visitor also
// adds noise, wear and waste along the routes. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const {clamp,N}=Core

const FACILITIES={
  camp:{name:'Campsite',cost:6000,upkeep:250,beds:24,rate:18},
  lodge:{name:'Safari lodge',cost:45000,upkeep:3600,beds:20,rate:180},
  hide:{name:'Observation hide',cost:3500,upkeep:60,beds:0,rate:0}}
const SEGMENTS={
  photographer:{name:'Wildlife photographer',base:18,elastic:120,wants:'Rare encounters and visibility'},
  family:{name:'Family',base:55,elastic:60,wants:'Safety, comfort and variety'},
  researcher:{name:'Researcher',base:6,elastic:100,wants:'Biodiversity and access'},
  school:{name:'School group',base:35,elastic:28,wants:'Education and affordability'},
  luxury:{name:'Luxury tourist',base:8,elastic:260,wants:'Accommodation and service'},
  birder:{name:'Birdwatcher',base:14,elastic:80,wants:'Undisturbed specialist habitats'}}
const RARE=new Set([3,4,7])
const BUS={lease:950,seats:14}
const seasonFactor=m=>Core.isDry(m)?1.35:Core.RAIN[m]>.8?.6:1
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const log=(s,text)=>s.events.unshift({day:s.day,text})
const fee=(s,n)=>Math.round(n*Core.DIFFICULTY[s.difficulty].cost)

const plugin={
  init(s){
    s.tourism={fee:30,capacity:80,guidedPrice:35,photoPrice:150,buses:0,routes:[],facilities:[],nextId:1,
      reputation:50,reviews:[],satisfaction:{},last:null,rareTotal:0,waste:0,expected:0,trips:0,acc:{days:0,sight:0,rare:0,variety:0},history:[]}
  },
  recompute(s){
    const T=s.tourism
    if(!T)return
    for(const r of T.routes){r.km=Ops.lineLength(r.points);r.cov=Ops.lineCoverage(r.points,.5)}
  },
  recurring(s,lines){
    const T=s.tourism
    const upkeep=T.facilities.reduce((t,f)=>t+FACILITIES[f.type].upkeep,0)
    if(upkeep)lines['Tourism facilities']=upkeep
    if(T.buses)lines['Visitor transport']=T.buses*BUS.lease
  },
  day(s,random){dayTick(s,random)},
  tourism(s,m,random){return monthTick(s,m,random)},
  estimate(s,m){
    const T=s.tourism
    if(!T.last)return 0
    const lastM=(Core.season(s)+11)%12
    return T.last.revenue*seasonFactor(m)/seasonFactor(lastM)-T.last.operations
  },
  serialize(s,out){
    const T=s.tourism
    out.tourism={fee:T.fee,capacity:T.capacity,guidedPrice:T.guidedPrice,photoPrice:T.photoPrice,buses:T.buses,nextId:T.nextId,
      routes:T.routes.map(({id,points})=>({id,points})),facilities:T.facilities,reputation:T.reputation,reviews:T.reviews.slice(0,9),
      satisfaction:T.satisfaction,last:T.last,rareTotal:T.rareTotal,waste:T.waste,expected:T.expected,history:T.history.slice(-24)}
  },
  deserialize(s,data){
    const d=data.tourism
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x,T=s.tourism
    Object.assign(T,{fee:clamp(num(d.fee,40),0,150),capacity:clamp(num(d.capacity,80),0,1000),guidedPrice:clamp(num(d.guidedPrice,35),0,200),
      photoPrice:clamp(num(d.photoPrice,150),0,500),buses:clamp(Math.floor(num(d.buses)),0,10),nextId:Math.max(1,Math.floor(num(d.nextId,1))),
      reputation:clamp(num(d.reputation,50),0,100),rareTotal:Math.max(0,num(d.rareTotal)),waste:Math.max(0,num(d.waste)),expected:Math.max(0,num(d.expected))})
    T.routes=(d.routes||[]).map(r=>({id:num(r.id),points:Ops.cleanLine(r.points)})).filter(r=>r.points.length>1)
    T.facilities=(d.facilities||[]).filter(f=>FACILITIES[f?.type]).map(f=>({id:num(f.id),type:f.type,x:clamp(num(f.x),0,Core.WORLD.w),y:clamp(num(f.y),0,Core.WORLD.h)}))
    T.reviews=(d.reviews||[]).filter(r=>r&&SEGMENTS[r.segment]).slice(0,9).map(r=>({segment:r.segment,stars:clamp(Math.round(num(r.stars,3)),1,5),text:String(r.text).slice(0,240),day:num(r.day)}))
    T.satisfaction={};for(const k in SEGMENTS)if(Number.isFinite(+d.satisfaction?.[k]))T.satisfaction[k]=clamp(+d.satisfaction[k],0,1)
    T.last=d.last&&typeof d.last==='object'?cleanLast(d.last,num):null
    T.history=(d.history||[]).filter(h=>h&&Number.isFinite(+h.visitors)).slice(-24).map(h=>({day:num(h.day),visitors:num(h.visitors),revenue:num(h.revenue),rating:num(h.rating)}))
  }}
function cleanLast(l,num){
  const segs={}
  for(const k in SEGMENTS){const v=l.segments?.[k];if(v)segs[k]={visitors:num(v.visitors),satisfaction:clamp(num(v.satisfaction),0,1)}}
  return {visitors:num(l.visitors),revenue:num(l.revenue),operations:num(l.operations),crowd:num(l.crowd),erosion:num(l.erosion),rating:num(l.rating,3),segments:segs,lines:{...(l.lines||{})},limits:Array.isArray(l.limits)?l.limits.map(String).slice(0,6):[]}
}
Core.extend(plugin)

const tourismKm2=s=>s.zones.filter(z=>z.type==='tourism').reduce((t,z)=>t+z.km2,0)
function routeKm(s){
  const T=s.tourism,km=T.routes.reduce((t,r)=>t+(r.km||0),0)
  if(km)return {km,selfDrive:false}
  const area=tourismKm2(s)
  return {km:area>.005?Math.sqrt(area)*.8:0,selfDrive:true}
}
// What a visitor on the routes would see today.
function sample(s){
  const T=s.tourism,zones=s.zones.filter(z=>z.type==='tourism')
  if(!T.routes.length&&!zones.length)return {sight:0,rare:0,variety:0}
  let sight=0,rare=0
  const seen=new Set()
  for(const h of s.herds){
    let d=Infinity
    if(T.routes.length)for(const r of T.routes)d=Math.min(d,Ops.lineDist(h,r.points))
    else for(const z of zones){
      if(Core.inPolygon(h,z.poly)){d=0;break}
      if(z.poly.length)d=Math.min(d,Ops.lineDist(h,[...z.poly,z.poly[0]]))
    }
    if(d>1.5)continue
    const w=1-d/1.5
    sight+=w*Math.sqrt(h.count)
    if(RARE.has(h.k))rare+=w
    seen.add(h.k)
  }
  return {sight:Math.min(1,sight/60),rare:Math.min(1,rare/2.5),variety:seen.size/Core.SPECIES.length}
}
function dayTick(s,random){
  const T=s.tourism,a=T.acc,snap=sample(s)
  a.days++;a.sight+=snap.sight;a.rare+=snap.rare;a.variety+=snap.variety
  const daily=T.expected
  const photographers=(T.last?.segments?.photographer?.visitors||0)/30
  T.rareTotal+=photographers*snap.rare*1.5
  T.trips=Math.min(16,Math.ceil(daily/6))
  // Noise, wear and waste along busy routes; herds start to avoid them.
  const {km}=routeKm(s)
  const crowd=km?daily/(km*8):0
  if(!s.disturb)s.disturb=new Float32Array(N)
  s.disturb.fill(0)
  if(daily>0)for(const r of T.routes){
    if(!r.cov)continue
    for(let i=0;i<N;i++)if(r.cov[i]){
      s.disturb[i]=Math.min(1.5,s.disturb[i]+r.cov[i]*Math.min(1.5,crowd)*.6)
      s.degr[i]=Math.min(1,s.degr[i]+r.cov[i]*daily*.0000012/Math.max(.5,km))
    }
  }
  const hasBeds=T.facilities.some(f=>f.type!=='hide')
  T.waste=Math.max(0,T.waste+daily*.02-(hasBeds?daily*.018+.5:daily*.008+.15))
}
function monthTick(s,m,random){
  const T=s.tourism,a=T.acc,days=Math.max(1,a.days)
  const metrics={sight:a.sight/days,rare:a.rare/days,variety:a.variety/days}
  T.acc={days:0,sight:0,rare:0,variety:0}
  const area=tourismKm2(s),{km,selfDrive}=routeKm(s)
  if(area<.005||!km){T.expected=0;T.last=null;return {visitors:0,revenue:0}}
  const guides=s.ops.staff.filter(p=>p.role==='guide'&&p.status!=='leave')
  const beds={camp:0,lodge:0}
  for(const f of T.facilities)if(f.type!=='hide')beds[f.type]+=FACILITIES[f.type].beds
  const hides=T.facilities.filter(f=>f.type==='hide')
  const quietHide=hides.some(h=>{
    for(const [i] of Core.brushCells([h],1))if(s.region.wetland[i]||s.zoneCov.strict[i]>.3)return true
    return false
  })
  const openNearby=s.ops.incidents.filter(i=>i.status==='open'||i.status==='assigned').length
  const crowdBefore=T.expected/(km*8)
  // Visitor centres, closures after floods and similar come from other systems.
  const mod={education:0,safety:0,service:0,perVisitor:0,demand:1}
  for(const fn of modifiers){const m=fn(s)||{};for(const k in m)mod[k]=k==='demand'?mod[k]*m[k]:mod[k]+m[k]}
  const safety=clamp(1-openNearby*.08-(guides.length?0:.2)-Math.max(0,crowdBefore-1)*.3+mod.safety,0,1)
  const education=Math.min(1,(guides.some(g=>g.spec==='Education')?.95:guides.length?.6:.2)+mod.education)
  const service=Math.min(1,(guides.length?guides.reduce((t,g)=>t+g.exp,0)/guides.length:0)+mod.service)
  const biodiversity=Core.scores(s).biodiversity/100
  const access=s.zones.some(z=>z.type==='research')?1:.3
  const priceFactor=T.fee/60
  const quality=selfDrive?.6:1
  const crowdPenalty=x=>Math.max(0,crowdBefore-x)
  const want={
    photographer:.45*metrics.sight+.45*metrics.rare+.2*Math.min(1,hides.length)-.35*crowdPenalty(.5),
    family:.3*(beds.camp||beds.lodge?1:.2)+.3*safety+.3*metrics.variety+.15*metrics.sight-.15*priceFactor,
    researcher:.55*biodiversity+.35*access+.1*metrics.sight,
    school:.5*education+.3*metrics.variety+.2*safety-.35*priceFactor,
    luxury:.5*(beds.lodge?1:0)+.3*service+.2*metrics.rare-.35*crowdPenalty(.3),
    birder:.5*(quietHide?1:.25)+.25*Math.min(1,hides.length)+.25*(1-Math.min(1,crowdBefore))-.2*crowdPenalty(.6)}
  const segments={},limits=[]
  let total=0
  for(const [k,seg] of Object.entries(SEGMENTS)){
    const sat=clamp(want[k]*quality,0,1)
    const word=T.satisfaction[k]??.5
    let v=seg.base*seasonFactor(m)*(.35+T.reputation/70)*Math.exp(-T.fee/seg.elastic)*(.4+word*.9)*Math.min(1.4,.3+area*.25)*quality*mod.demand
    segments[k]={visitors:v,satisfaction:sat}
    total+=v
  }
  // Physical limits: the gate, beds, guides and buses.
  const gate=T.capacity*30
  if(total>gate){for(const k in segments)segments[k].visitors*=gate/total;limits.push('Daily capacity is full')}
  const lodgeCap=beds.lodge*30/2.5
  if(segments.luxury.visitors>lodgeCap){segments.luxury.visitors=lodgeCap;limits.push(beds.lodge?'The lodge is fully booked':'Luxury visitors need a lodge')}
  const transport=(T.buses+guides.length)*BUS.seats*30*.3
  if(segments.school.visitors>transport){segments.school.visitors=transport;limits.push(transport?'Not enough buses and guides for school groups':'School groups need a bus or a guide')}
  let visitors=0
  for(const k in segments){segments[k].visitors=Math.round(segments[k].visitors);visitors+=segments[k].visitors}
  // Money.
  const lines={}
  const add=(k,v)=>{v=Math.round(v);if(v>0)lines[k]=(lines[k]||0)+v}
  add('Entrance fees',(visitors-segments.school.visitors)*T.fee+segments.school.visitors*T.fee*.5)
  const campNights=Math.min(beds.camp*30,(segments.family.visitors+segments.photographer.visitors+segments.birder.visitors)*1.5)
  add('Accommodation',campNights*FACILITIES.camp.rate+segments.luxury.visitors*2.5*FACILITIES.lodge.rate)
  const guided=Math.min(guides.length*BUS.seats*30+T.buses*BUS.seats*30,visitors*.4)
  add('Visitor centre',visitors*mod.perVisitor)
  add('Guided excursions',guided*T.guidedPrice)
  const photoShare=hides.length||guides.some(g=>g.spec==='Photography')?.7:.25
  add('Photography expeditions',segments.photographer.visitors*photoShare*T.photoPrice*Math.exp(-T.photoPrice/400))
  let revenue=0
  for(const [k,v] of Object.entries(lines)){Core.earn(s,v,k);revenue+=v}
  const operations=Math.round(visitors*9*Core.DIFFICULTY[s.difficulty].cost+T.waste*4)
  if(operations){s.finance.cash-=operations;Core.book(s,'expense','Visitor operations & waste',operations)}
  T.waste=Math.max(0,T.waste*(T.facilities.some(f=>f.type!=='hide')?.15:.35))
  // Crowding without guides is what the crisis system watches for accidents.
  const crowd=visitors/30/(km*8)
  // Reviews.
  const reviews=[]
  const weighted=Object.entries(segments).filter(([,v])=>v.visitors>0)
  for(let n=0;n<Math.min(3,weighted.length);n++){
    let r=random()*weighted.reduce((t,[,v])=>t+v.visitors,0),pick=weighted[0]
    for(const w of weighted){r-=w[1].visitors;if(r<=0){pick=w;break}}
    const [k,v]=pick
    reviews.push(review(s,k,v.satisfaction,{metrics,crowd,beds,hides,guides,safety,education}))
  }
  const rating=weighted.length?weighted.reduce((t,[,v])=>t+v.visitors*(1+v.satisfaction*4),0)/Math.max(1,visitors):3
  T.reputation=clamp(T.reputation+(rating-3)*3.2+(50-T.reputation)*.02,0,100)
  for(const k in segments)T.satisfaction[k]=segments[k].visitors?(T.satisfaction[k]??.5)*.4+segments[k].satisfaction*.6:(T.satisfaction[k]??.5)
  T.reviews=reviews.concat(T.reviews).slice(0,9)
  T.expected=visitors/30
  let erosion=0,cells=0
  for(const r of T.routes)if(r.cov)for(let i=0;i<N;i++)if(r.cov[i]>.5){erosion+=s.degr[i];cells++}
  T.last={visitors,revenue,operations,crowd,erosion:cells?erosion/cells:0,rating,segments,lines,limits}
  T.history.push({day:s.day,visitors,revenue,rating:+rating.toFixed(2)})
  if(T.history.length>24)T.history.shift()
  return {visitors,revenue}
}
function review(s,k,sat,c){
  const stars=clamp(Math.round(1+sat*4),1,5)
  const good={photographer:c.metrics.rare>.4?'Lions at first light, close enough to fill the frame.':'Plenty of plains game in good light.',
    family:c.beds.camp||c.beds.lodge?'The kids loved camping out and hearing hyenas at night.':'A good day out with lots to see.',
    researcher:'Wide range of species and good access to the research plots.',
    school:c.education>.8?'Our guide made the food web come alive for the students.':'Affordable and the students saw zebras up close.',
    luxury:c.beds.lodge?'Superb lodge and a guide who knew every animal by name.':'Beautiful landscape.',
    birder:c.hides.length?'Sat in the hide for hours: herons, kingfishers and a fish eagle.':'Some good birds along the river.'}[k]
  const bad={photographer:c.crowd>.6?'Every sighting had six vans around it.':c.metrics.rare<.15?'Never saw a single big cat or rhino.':c.hides.length?'Long waits between big-cat sightings.':'Wanted a hide for low-angle shots.',
    family:c.safety<.6?'We didn’t feel safe without a guide.':!(c.beds.camp||c.beds.lodge)?'Nowhere to stay overnight with children.':'Long drives between animals.',
    researcher:'Access to monitoring sites was limited.',
    school:c.education<.5?'No guide to explain what we were seeing.':'Entrance fees are steep for a school budget.',
    luxury:!c.beds.lodge?'No proper lodge: we had to stay in town.':'The roads were crowded with day visitors.',
    birder:c.crowd>.4?'Too much traffic and noise for shy birds.':'No quiet spot near the wetland.'}[k]
  return {segment:k,stars,day:s.day,text:stars>=4?good:stars<=2?bad:good+' '+bad}
}

// ---------- Actions ----------
function inTourismZone(s,p){return s.zoneCov.tourism[Core.cellOf(p)]>.2}
function addRoute(s,points){
  const pts=Ops.cleanLine(points)
  if(pts.length<2||Ops.lineLength(pts)<.3)return {ok:false,message:'Draw a longer safari route.'}
  const inside=pts.filter(p=>inTourismZone(s,p)).length
  if(inside<pts.length*.6)return {ok:false,message:'Safari routes run inside tourism zones. Draw a tourism zone first.'}
  const cost=fee(s,Ops.lineLength(pts)*1200)
  if(!Core.spend(s,cost,'Safari tracks'))return {ok:false,message:'Grading this track costs '+money(cost)+'.'}
  const T=s.tourism
  T.routes.push({id:T.nextId++,points:pts});Core.recompute(s)
  return {ok:true,message:'Safari route '+Ops.lineLength(pts).toFixed(1)+' km graded for '+money(cost)+'.'}
}
const routeQuote=(s,points)=>fee(s,Ops.lineLength(points)*1200)
function removeRoute(s,id){s.tourism.routes=s.tourism.routes.filter(r=>r.id!==id)}
function build(s,type,p,{free=false}={}){
  const f=FACILITIES[type]
  if(!f)return {ok:false,message:'Unknown facility.'}
  if(!inTourismZone(s,p))return {ok:false,message:f.name+'s go inside a tourism zone.'}
  if(s.tourism.facilities.some(x=>Math.hypot(x.x-p.x,x.y-p.y)<.25))return {ok:false,message:'Too close to another facility.'}
  if(!free&&!Core.spend(s,fee(s,f.cost),'Tourism facilities'))return {ok:false,message:'A '+f.name.toLowerCase()+' costs '+money(fee(s,f.cost))+'.'}
  s.tourism.facilities.push({id:s.tourism.nextId++,type,x:+p.x.toFixed(3),y:+p.y.toFixed(3)})
  return {ok:true,message:f.name+' built. Upkeep '+money(f.upkeep)+' a month.'}
}
function demolish(s,id){
  const f=s.tourism.facilities.find(x=>x.id===id)
  s.tourism.facilities=s.tourism.facilities.filter(x=>x.id!==id)
  if(f?.type==='lodge'&&s.build?.structures){
    s.build.structures=s.build.structures.filter(st=>!(st.type==='lodge'&&Math.hypot(st.x-f.x,st.y-f.y)<.05))
    Core.recompute(s)
  }
}
function set(s,key,value){
  const limits={fee:[0,150],capacity:[0,1000],guidedPrice:[0,200],photoPrice:[0,500],buses:[0,10]}
  if(!limits[key])return
  s.tourism[key]=clamp(Math.round(+value||0),...limits[key])
}
function busy(s){const {km}=routeKm(s);return km?s.tourism.expected/(km*8):0}

const modifiers=[]
const api={modifiers,FACILITIES,SEGMENTS,BUS,addRoute,routeQuote,removeRoute,build,demolish,set,sample,routeKm,busy,tourismKm2}
Core.Tourism=api
root.RainwardTourism=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

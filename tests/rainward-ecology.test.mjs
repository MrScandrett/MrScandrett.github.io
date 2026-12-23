// Rainward's ecological depth: scientific monitoring and uncertainty (Phase 10)
// and the generational simulation (Phase 11).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const dir='../student-projects/Mr. Scandrett/rainward/'
const Core=require(dir+'reserve-core.js')
const Ops=require(dir+'reserve-ops.js')
require(dir+'reserve-contracts.js')
require(dir+'reserve-tourism.js')
require(dir+'reserve-build.js')
require(dir+'reserve-politics.js')
const X=require(dir+'reserve-crises.js')
const Sc=require(dir+'reserve-science.js')
const L=require(dir+'reserve-lineage.js')
const seeded=(x=1)=>()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
const square=(x,y,half)=>[{x:x-half,y:y-half},{x:x+half,y:y-half},{x:x+half,y:y+half},{x:x-half,y:y+half}]
const {x:cx,y:cy}=Core.CAMP
const calm=s=>{s.crises.list=[];s.rainMod=1;s.crises.climate.mod=1}
const days=(s,n,random)=>{for(let d=0;d<n;d++){calm(s);Core.stepDay(s,random);if(s.day%30===0)Core.closeMonth(s,random)}}
const hire=(s,role)=>s.ops.staff.push({id:900+s.ops.staff.length,name:'Test '+role,role,spec:'',exp:.9,salary:2000,stamina:100,status:'available',base:0,task:null,leave:0})

test('a new director knows only what camp staff have seen',()=>{
  const s=Core.newReserve()
  const seen=s.herds.filter(h=>Sc.view(s,h))
  assert.equal(seen.length,0,'nothing has been observed on day 0')
  for(const sp of Core.SPECIES.slice(0,9))assert.equal(s.estimates[sp.k].estimate,null,sp.name)
  days(s,30,seeded(1))
  const known=s.herds.filter(h=>Sc.view(s,h))
  assert(known.length>0&&known.length<s.herds.length,'camp staff see some herds, not all')
  for(const h of known)assert(Sc.view(s,h).src)
})

test('estimates carry an error and a date, and better data narrows the error',()=>{
  const s=Core.newReserve(),random=seeded(2)
  Core.lease(s,square(cx,cy,3))
  days(s,30,random)
  const before=Core.SPECIES.slice(0,9).map(sp=>s.estimates[sp.k])
  const known=before.filter(e=>e.estimate!=null)
  for(const e of known){assert(e.error>0);assert(e.last>=0)}
  assert(Sc.runSurvey(s,'aerial').ok)
  Core.observe(s)
  const after=Core.SPECIES.slice(0,9).map(sp=>s.estimates[sp.k])
  assert(after.filter(e=>e.estimate!=null).length>=known.length,'the survey adds species')
  const wider=before.filter((e,k)=>e.estimate!=null&&after[k].error<e.error)
  assert(wider.length>0,'aerial counts are tighter than camp guesses')
  assert(s.finance.month.expense['Monitoring & research']>0)
})

test('information goes stale: errors grow as observations age',()=>{
  const s=Core.newReserve(),random=seeded(3)
  const h=s.herds[0]
  Sc.record(s,h,.1,'aerial',random)
  const fresh=Sc.estimate(s,h.k).error
  s.day+=240
  assert(Sc.estimate(s,h.k).error>fresh)
  s.day+=200
  assert.equal(Sc.estimate(s,h.k).estimate,null,'counts older than a year are not used')
})

test('a ground census needs an ecologist and gives the best counts',()=>{
  const s=Core.newReserve(),random=seeded(4)
  Core.lease(s,square(cx,cy,2.5))
  const res=Sc.runSurvey(s,'census')
  assert.equal(res.ok,Ops.roleCount(s,'ecologist')>0)
  if(!res.ok)hire(s,'ecologist')
  assert(Sc.runSurvey(s,'census').ok)
  days(s,15,random)
  const counted=Object.values(s.science.herds).filter(r=>r.src==='census')
  assert(counted.length>0)
  for(const r of counted)assert.equal(r.err,Sc.SOURCES.census.err)
})

test('vegetation maps are unknown until surveyed',()=>{
  const s=Core.newReserve(),random=seeded(5)
  Core.lease(s,square(cx,cy,2))
  const far=Core.cellOf({x:cx+1.8,y:cy+1.8})
  assert.equal(Sc.vegAt(s,far),null)
  hire(s,'ecologist')
  assert(Sc.runSurvey(s,'vegetation').ok)
  days(s,10,random)
  const v=Sc.vegAt(s,far)
  assert(v,'surveyed')
  assert(Math.abs(v.grass-s.grass[far])<.2)
})

test('camera traps watch one spot; rain gauges build a rainfall record',()=>{
  const s=Core.newReserve(),random=seeded(6)
  Core.lease(s,square(cx,cy,2.5))
  const h=s.herds.find(h=>h.k===4)
  h.x=cx+2;h.y=cy+2
  const cam={x:h.x+.2,y:h.y}
  assert(Sc.placeDevice(s,'camera',cam).ok)
  assert.equal(Sc.placeDevice(s,'camera',{x:cam.x+.1,y:cam.y}).ok,false,'too close to the first')
  for(let d=0;d<10;d++){h.x=cam.x;h.y=cam.y;Sc.TYPES;Core.stepDay(s,random);h.x=cam.x;h.y=cam.y}
  const r=s.science.herds[h.id]
  assert(r,'the camera saw the rhinos')
  assert.equal(r.err,.05,'cameras identify small groups one by one')
  days(s,360,random)
  assert(s.science.rain.length>=11,'the camp gauge logs every month')
  assert(Sc.rainfallYears(s).length>=1)
})

test('GPS collars need a herd you can see and a vet or ecologist',()=>{
  const s=Core.newReserve(),random=seeded(7)
  const h=s.herds.find(h=>h.k===3)
  assert.equal(Sc.quoteCollar(s,h).ok,false,'an unseen herd cannot be collared')
  Sc.record(s,h,.2,'aerial',random)
  hire(s,'vet')
  const res=Sc.fitCollar(s,{x:h.x,y:h.y})
  assert(res.ok,res.message)
  for(let d=0;d<10&&!s.science.collars.length;d++){Core.stepDay(s,()=>.01)}
  assert.equal(s.science.collars.length,1)
  h.x=3;h.y=3
  Core.stepDay(s,random)
  assert.equal(Sc.view(s,h).live,true,'a collared herd is seen wherever it goes')
})

test('monitoring makes early warnings more likely',()=>{
  const s=Core.newReserve()
  const c=X.create(s,'poaching',{x:cx+3,y:cy+3},{village:s.politics.villages[0].name,target:4},'Snares.')
  const blind=X.watch(s,c)
  Sc.placeDevice(s,'camera',{x:cx+3,y:cy+2.5})
  assert(X.watch(s,c)>blind+.3)
  const w=X.create(s,'contamination',{x:cx,y:cy+1},{cause:'runoff'},'Fish.')
  const before=X.watch(s,w)
  Sc.setWaterTesting(s,true)
  assert(X.watch(s,w)>before+.5)
})

test('every rhino and lion has an ID file that matches the head count',()=>{
  const s=Core.newReserve(),random=seeded(8)
  for(const h of s.herds.filter(h=>L.LIFE[h.k].full))assert.equal(L.alive(s,h.id).length,h.count)
  days(s,360*3,random)
  for(const h of s.herds.filter(h=>L.LIFE[h.k].full))assert.equal(L.alive(s,h.id).length,h.count,'pride/herd '+h.id)
  const lions=s.lineage.animals.filter(a=>a.k===7)
  assert(lions.some(a=>a.mother!=null),'cubs are born to known mothers')
})

test('herds have leaders who age, die and are succeeded',()=>{
  const s=Core.newReserve(),random=seeded(9)
  const fam=s.herds.find(h=>h.k===3)
  const first=L.alive(s,fam.id).find(a=>a.role)
  assert(first&&first.sex==='F','elephant families are led by a matriarch')
  const name=L.herdName(s,fam.id)
  first.born=s.day-62*360                           // very old: she will die soon
  days(s,360*2,random)
  assert.equal(first.alive,false)
  const next=L.alive(s,fam.id).find(a=>a.role)
  assert(next&&next.id!==first.id,'a new matriarch takes over')
  assert.equal(L.herdName(s,fam.id),name,'the family keeps its founder’s name')
})

test('news about animals arrives only when their herd is seen',()=>{
  const s=Core.newReserve(),random=seeded(10)
  const h=s.herds.find(h=>h.k===3)
  h.x=2;h.y=2
  const a=L.alive(s,h.id).find(a=>!a.role)
  a.born=s.day-70*360
  for(let m=0;m<6&&a.alive;m++){Core.closeMonth(s,random);h.x=2;h.y=2}
  assert.equal(a.alive,false)
  assert(!s.events.some(e=>e.text.includes(a.name)),'nobody has seen the family yet')
  Sc.record(s,h,.2,'aerial',random)
  assert(s.events.some(e=>e.text.includes(a.name)),'the death is reported once they are seen')
})

test('a photo links to an animal who can be followed for years',()=>{
  const s=Core.newReserve(),random=seeded(11)
  const id=L.identify(s,3,5)
  assert(id&&id.name)
  const start=id.age
  days(s,360*6,random)
  const now=L.describe(s,id.id)
  assert(now.alive?now.age>=start+5:now.cause,'six years on, the ID file still knows this animal')
  assert.equal(now.firstPhoto,0)
})

test('small isolated populations lose genetic diversity; new animals restore it',()=>{
  const s=Core.newReserve(),random=seeded(12)
  const H0=s.lineage.genes[4].H
  days(s,360*10,random)
  const H1=s.lineage.genes[4].H
  assert(H1<H0,'ten years of a tiny rhino population lose diversity')
  assert.equal(s.lineage.measured[4],undefined,'unknown until sampled')
  assert.equal(L.translocate(s,4).ok,false,'a 1 km² reserve is too small for new rhinos')
  s.finance.cash=200000
  assert(Core.lease(s,square(cx,cy,2)).ok)
  assert(L.translocate(s,4).ok)
  assert(s.lineage.genes[4].H>H1)
  hire(s,'vet')
  assert(Sc.runSurvey(s,'genetics',4).ok)
  days(s,10,random)
  assert(Math.abs(s.lineage.measured[4].H-s.lineage.genes[4].H)<.05)
})

test('bush thickens without fire, and bare ground loses topsoil',()=>{
  const s=Core.newReserve(),random=seeded(13)
  const i=Core.cellOf({x:cx+5,y:cy+5})
  s.region.landuse[i]=0
  s.fireAge[i]=10;s.grass[i]=.2;s.burnt[i]=0
  const wood=s.woodTarget[i]
  s.degr[i]=.9
  const soil=s.soil[i]
  for(let m=0;m<24;m++){s.day=m*30+150;s.rainMod=1;s.grass[i]=.2;s.degr[i]=.9;s.burnt[i]=0;Core.closeMonth(s,random)}
  assert(s.woodTarget[i]>wood,'no fire: bush encroaches')
  assert(s.soil[i]<soil,'bare ground erodes')
  const lost=s.soil[i]
  s.burnt[i]=1
  Core.closeMonth(s,random)
  assert.equal(s.fireAge[i],0)
  assert(lost>.1)
})

test('the climate drifts drier over decades',()=>{
  const s=Core.newReserve({difficulty:'hard'}),random=seeded(14)
  const t0=s.longClimate.trend
  days(s,360*25,random)
  assert.equal(s.longClimate.years,25)
  assert(s.longClimate.dry>1,'droughts become more likely')
  assert(s.lineage.history.length===25)
  assert(s.lineage.history.every(y=>'truth' in y&&'est' in y))
  assert.notEqual(s.longClimate.trend,t0)
})

test('wild dogs can return through a connected corridor, or be reintroduced',()=>{
  const s=Core.newReserve(),random=seeded(15)
  assert(!s.herds.some(h=>h.k===9))
  assert.equal(L.translocationCheck(s,9).ok,false)
  s.finance.cash=300000
  Core.lease(s,square(cx,cy,3));Core.lease(s,square(cx-5,cy,2.5))
  assert(L.translocate(s,9).ok)
  const pack=s.herds.find(h=>h.k===9)
  assert(pack)
  assert.equal(L.alive(s,pack.id).length,pack.count)
  const back=Core.deserialize(JSON.parse(JSON.stringify(Core.serialize(s))))
  assert(back.herds.some(h=>h.k===9),'new species survive a save')
})

test('phases 10–11 survive a save, and old saves gain both systems',()=>{
  const s=Core.newReserve(),random=seeded(16)
  Sc.placeDevice(s,'gauge',{x:cx-3,y:cy})
  Sc.runSurvey(s,'aerial')
  days(s,400,random)
  const data=JSON.parse(JSON.stringify(Core.serialize(s)))
  const back=Core.deserialize(data)
  assert.deepEqual(Object.keys(back.science.herds).sort(),Object.keys(s.science.herds).sort())
  assert.equal(back.science.devices.length,s.science.devices.length)
  assert.equal(back.lineage.animals.length,s.lineage.animals.length)
  const i=s.science.veg.day.findIndex(d=>d>=0)
  assert.equal(back.science.veg.day[i],s.science.veg.day[i])
  assert.equal(back.lineage.history.length,s.lineage.history.length)
  for(const h of back.herds.filter(h=>L.LIFE[h.k].full))assert.equal(L.alive(back,h.id).length,h.count)
  data.science.devices.push({type:'laser'});data.lineage.animals.push({k:99})
  const safe=Core.deserialize(data)
  assert.equal(safe.science.devices.length,s.science.devices.length)
  delete data.science;delete data.lineage
  const old=Core.deserialize(data)
  assert(old.lineage.animals.length>100,'an old save gets ID files')
  assert.equal(Object.keys(old.science.herds).length,0)
})

test('regression: Science.record refreshes counts, no double scaling, dead stop aging, photos & collars clean',()=>{
  const s=Core.newReserve({difficulty:'hard'})
  const d=Sc.placeDevice(s,'camera',{x:cx,y:cy})
  assert(d.ok)
  assert.equal(Core.recurring(s)['Monitoring & research'],Math.round(25*1.15))

  // record() refreshes countDay after 20 days even when lower-accuracy camp staff see the herd daily.
  const h=s.herds[0]
  h.x=cx;h.y=cy
  Sc.record(s,h,.05,'census',()=>.5)
  const firstCountDay=s.science.herds[h.id].countDay
  s.day+=25
  Sc.record(s,h,.3,'camp',()=>.5)
  assert.equal(s.science.herds[h.id].countDay,s.day,'countDay advances past 20 days')
  assert(s.science.herds[h.id].countDay>firstCountDay)

  // Dead animals stop aging; photos included in describe(); extinct herd drops GPS collar.
  const a=L.alive(s,h.id)[0]
  a.alive=false;a.died=s.day
  const ageAtDeath=L.age(s,a)
  s.day+=720
  assert.equal(L.age(s,a),ageAtDeath)
  const pic=L.identify(s,h.k,0)
  assert.equal(pic.photos,1)
  s.science.collars.push({id:999,herd:h.id,fitted:0,battery:500})
  h.count=0
  for(const x of L.alive(s,h.id)){x.alive=false;x.died=s.day}
  const full=s.herds.find(x=>L.LIFE[x.k].full)
  if(full){
    s.science.collars.push({id:1000,herd:full.id,fitted:0,battery:500})
    for(const m of L.alive(s,full.id)){m.alive=false;m.died=s.day}
    full.count=0
    Core.closeMonth(s,seeded(99))
    assert(!s.science.collars.some(c=>c.herd===full.id),'collar cleaned when herd goes extinct')
  }
})

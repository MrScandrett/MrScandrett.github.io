// Rainward's development layer: construction (Phase 7), land deals and
// regional politics (Phase 8), and ecological crises (Phase 9).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const dir='../student-projects/Mr. Scandrett/rainward/'
const Core=require(dir+'reserve-core.js')
const Ops=require(dir+'reserve-ops.js')
require(dir+'reserve-contracts.js')
const Tour=require(dir+'reserve-tourism.js')
const B=require(dir+'reserve-build.js')
const P=require(dir+'reserve-politics.js')
const X=require(dir+'reserve-crises.js')
const seeded=(x=1)=>()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
const square=(x,y,half)=>[{x:x-half,y:y-half},{x:x+half,y:y-half},{x:x+half,y:y+half},{x:x-half,y:y+half}]
const run=(s,days,random)=>{for(let d=0;d<days;d++){Core.stepDay(s,random);if(s.day%30===0)Core.closeMonth(s,random)}}
const {x:cx,y:cy}=Core.CAMP
const big=()=>{const s=Core.newReserve();Core.lease(s,square(cx,cy,2.5));return s}
// Keep random crises out of tests that are about something else.
const calm=s=>{s.crises.list=[];s.rainMod=1;s.crises.climate.mod=1}

test('buildings take materials, trucking, crew time and upkeep',()=>{
  const s=big(),random=seeded(2)
  const near=B.quoteStructure(s,'tower',{x:cx+.3,y:cy+.3}),far=B.quoteStructure(s,'tower',{x:cx+2.2,y:cy+2.2})
  assert(near.ok&&far.ok)
  assert(far.haul>near.haul,'sites far from a road cost more to supply')
  assert.equal(B.quoteStructure(s,'tower',{x:3,y:3}).ok,false,'towers go inside the reserve')
  assert.equal(B.quoteStructure(s,'visitor',{x:cx+1,y:cy}).ok,false,'visitor centres need a tourism zone')
  const cash=s.finance.cash
  assert(B.commission(s,'tower',{x:cx+1,y:cy+1}).ok)
  assert(B.commission(s,'solar',{x:cx-1,y:cy-1}).ok)
  assert(s.finance.cash<cash)
  calm(s);Core.stepDay(s,random)
  assert.equal(s.build.projects.length,2)
  assert.equal(s.build.projects[1].done,0,'one crew builds one project at a time')
  for(let d=0;d<25;d++){calm(s);Core.stepDay(s,random)}
  assert.deepEqual(s.build.structures.map(x=>x.type).sort(),['solar','tower'])
  assert(Core.recurring(s)['Infrastructure upkeep']>0)
  assert(s.finance.month.expense['Construction labour']>0)
})

test('a ranger station becomes an outpost and a lodge becomes a tourism facility',()=>{
  const s=big(),random=seeded(3)
  Core.addZone(s,square(cx-1.5,cy,.9),'tourism')
  assert(B.commission(s,'station',{x:cx+2,y:cy+2}).ok)
  assert(B.commission(s,'lodge',{x:cx-1.5,y:cy}).ok)
  B.setCrews(s,2)
  for(let d=0;d<70;d++){calm(s);Core.stepDay(s,random)}
  assert(s.ops.outposts.some(o=>/Ranger station/.test(o.name)))
  assert(s.tourism.facilities.some(f=>f.type==='lodge'))
})

test('roads need bridges over rivers, speed up drivers and split habitat',()=>{
  const s=big(),random=seeded(4)
  const line=[{x:cx-2.3,y:cy},{x:cx+2.3,y:cy}]
  const q=B.quoteRoad(s,line)
  assert(q.ok)
  assert(q.bridges.length>=1,'the Rainward River runs just east of camp')
  const inc=Ops.spawn(s,'snare',{x:cx+2.2,y:cy+.05},s.herds[0].id)
  const before=Ops.plan(s,inc).travel
  assert(B.buildRoad(s,line).ok)
  B.setCrews(s,3)
  for(let d=0;d<60&&s.build.projects.length;d++){calm(s);Core.stepDay(s,random)}
  assert.equal(s.build.roads.length,1)
  assert(Ops.plan(s,inc).travel<=before)
  const i=Core.cellOf({x:cx-1.5,y:cy})
  assert(s.barrier[i]>.3,'roads are a barrier to herds')
  assert(Core.resistanceAt(s,i)>0)
  assert(B.commission(s,'crossing',{x:cx-1.5,y:cy}).ok)
  for(let d=0;d<20;d++){calm(s);Core.stepDay(s,random)}
  assert(s.barrier[i]<.1,'a wildlife crossing removes most of the barrier')
})

test('solar power saves generator diesel',()=>{
  const s=big(),random=seeded(5)
  B.setCrews(s,3)
  B.commission(s,'lab',{x:cx-1,y:cy-1})
  for(let d=0;d<45;d++){calm(s);Core.stepDay(s,random)}
  assert.equal(B.power(s).deficit,3)
  const withGenerator=s.fuelUse
  B.commission(s,'solar',{x:cx+1,y:cy-1})
  for(let d=0;d<12;d++){calm(s);Core.stepDay(s,random)}
  assert.equal(B.power(s).deficit,0)
  assert(s.fuelUse<withGenerator)
  assert(s.researchBonus>0,'the lab sharpens population estimates')
})

test('villages have their own needs, and deals depend on trust and the offer',()=>{
  const s=Core.newReserve()
  assert.equal(s.politics.villages.length,6)
  for(const v of s.politics.villages){
    assert(P.LIVELIHOODS[v.livelihood]&&v.needs.length===3&&v.pop>0)
  }
  const gap=square(15.7,11,.7)
  const low=P.dealQuote(s,'easement',gap,'low'),generous=P.dealQuote(s,'easement',gap,'generous')
  assert(low.ok)
  assert(generous.chance>low.chance)
  assert(generous.monthly>low.monthly)
  const v=P.villageOf(s,low.owner)
  v.trust=10
  assert(P.dealQuote(s,'easement',gap,'fair').chance<low.chance+.2)
  const town=s.region.villages[0]
  assert.equal(P.dealQuote(s,'purchase',square(town.x,town.y,.3)).ok,false,'villages are not for sale')
})

test('an accepted corridor lease protects the gap from farms',()=>{
  const s=Core.newReserve({difficulty:'hard'}),random=seeded(6)
  const gap=square(15.7,11,.8)
  const v=P.villageOf(s,P.dealQuote(s,'corridor',gap).owner)
  v.trust=100;v.tolerance=100
  assert(P.propose(s,'corridor',gap,'generous').ok)
  assert.equal(P.propose(s,'easement',gap).ok,false,'one negotiation per village at a time')
  for(let d=0;d<15;d++){calm(s);Core.stepDay(s,random)}
  const a=s.politics.agreements[0]
  assert.equal(a.status,'active')
  assert(s.zones.some(z=>z.type==='corridor'))
  assert(Core.recurring(s)['Easements & corridor leases']>0)
  for(let y=0;y<6;y++)Core.encroach(s,random)
  assert.equal(Core.corridorReport(s).status,'Connected')
})

test('purchases join the reserve; easements stop clearing',()=>{
  const s=Core.newReserve(),random=seeded(7)
  for(const v of s.politics.villages){v.trust=100;v.tolerance=100}
  const area=Core.reserveArea(s)
  assert(P.propose(s,'purchase',square(cx+1.4,cy,.5),'generous').ok)
  for(let d=0;d<22;d++){calm(s);Core.stepDay(s,random)}
  assert(Core.reserveArea(s)>area+.5)
  const field=square(14.9,15,.6)
  assert(P.propose(s,'easement',field,'generous').ok)
  for(let d=0;d<16;d++){calm(s);Core.stepDay(s,random)}
  const i=Core.cellOf({x:14.9,y:15})
  assert.equal(s.encroachMod[i],0)
})

test('compensation pays for raids and builds tolerance; partnerships need staff',()=>{
  const s=Core.newReserve()
  const v=s.politics.villages[0],h=s.herds.find(h=>h.k===3)
  const tol=v.tolerance
  P.setCompensation(s,'full')
  const cash=s.finance.cash
  for(const p of Core.plugins)p.raid?.(s,h,v)
  assert(s.finance.cash<cash)
  assert(v.tolerance>tol)
  assert.equal(P.startProgram(s,v.name,'scouts').ok,false,'scouts need a community coordinator')
  const trust=v.trust
  assert(P.startProgram(s,v.name,'school').ok)
  assert(v.trust>trust)
  assert(Core.recurring(s)['Community partnerships']>0)
})

test('government protection needs a big, trusted reserve and raises the allocation',()=>{
  const s=Core.newReserve(),random=seeded(8)
  assert.equal(P.lobby(s).ok,false)
  Core.lease(s,square(cx,cy,1.4))
  Core.lease(s,square(cx,cy+2.6,1.2))
  s.trust=70;for(const v of s.politics.villages)v.trust=75
  const check=P.lobbyCheck(s)
  assert(check.ok,check.reason)
  const allocation=s.finance.allocation
  assert(P.lobby(s).ok)
  for(let d=0;d<95;d++){calm(s);s.trust=70;Core.stepDay(s,random)}
  assert.equal(s.politics.protection.level,1)
  assert(s.finance.allocation>allocation)
})

test('a failed rainy season gives warning signs before the drought sets in',()=>{
  const s=Core.newReserve()
  s.day=0
  Core.stepDay(s,()=>.01)                               // a low draw fails the short rains
  const c=s.crises.list.find(c=>c.type==='drought')
  assert(c,'a drought warning should open')
  assert.equal(c.stage,'warning')
  assert(s.rainMod<.6)
  const steady=seeded(9)
  run(s,80,steady)
  assert(c.signs.length>=3,'signs build up through the season')
  assert(c.detected,'the camp rain gauge notices')
  assert.equal(c.stage,'active','by January the failed short rains are a drought')
})

test('boreholes fail in a drought unless tanks or trucks keep them going',()=>{
  const s=big(),random=seeded(10)
  Core.addWaterPoint(s,{x:cx+1.5,y:cy+1.5})
  const c=X.create(s,'drought',Core.CAMP,{mod:.3},'Test drought.')
  c.stage='active';c.detected=true
  s.day=8*30+3                                          // July
  Core.stepDay(s,random)
  assert.equal(s.waterPoints[0].off,'drought')
  assert(X.respond(s,c.id,'truck').ok)
  Core.stepDay(s,random)
  assert(!s.waterPoints[0].off,'trucked water keeps the borehole on')
})

test('wildfire spreads through dry grass; crews and aircraft fight it',()=>{
  const s=big(),random=seeded(11)
  s.day=8*30+5                                          // July, the dry season
  for(let i=0;i<Core.N;i++){s.grass[i]=.8;s.burnt[i]=0}
  const start=Core.cellOf({x:cx+1.5,y:cy-1.5})
  const c=X.create(s,'fire',Core.cellCenter(start),{burning:[start],burnt:0,wind:0},'Smoke.')
  for(let d=0;d<6;d++){X.TYPES.fire.step(s,c,random)}
  assert(c.data.burnt>3,'fire should spread in dry grass')
  assert.equal(c.stage,'active')
  const burning=c.data.burning.length
  assert(X.respond(s,c.id,'aerial').ok)
  assert(c.data.burning.length<burning)
  const res=X.respond(s,c.id,'crew')
  assert(res.ok,res.message)
  assert(s.grass[start]<.1&&s.burnt[start]===1,'burned ground loses its grass')
})

test('disease spreads between close herds; diagnosis comes before vaccination',()=>{
  const s=Core.newReserve(),random=seeded(12)
  const grazers=s.herds.filter(h=>Core.SPECIES[h.k].diet==='graze').slice(0,4)
  grazers.forEach((h,i)=>{h.x=cx+.2*i;h.y=cy})
  const c=X.create(s,'disease',grazers[0],{infected:[grazers[0].id],immune:[]},'Dead zebra.')
  for(let d=0;d<40;d++)X.TYPES.disease.step(s,c,random)
  assert(c.data.infected.length+c.data.immune.length>1,'disease should reach neighbouring herds')
  assert.equal(X.respond(s,c.id,'vaccinate').ok,false,'vaccination needs a diagnosis')
  s.ops.staff.push({id:901,name:'Test Vet',role:'vet',spec:'Large mammals',exp:.8,salary:3200,stamina:100,status:'available',base:0,task:null,leave:0})
  assert(X.respond(s,c.id,'diagnose').ok)
  run(s,6,random)
  assert.equal(c.done.diagnose,'done')
})

test('contamination needs testing before clean-up, and a lab tests instantly',()=>{
  const s=big(),random=seeded(13)
  const c=X.create(s,'contamination',{x:cx+.1,y:cy+1},{cause:'runoff'},'Dead fish.')
  assert.equal(X.respond(s,c.id,'cleanup').ok,false)
  s.build.structures.push({id:99,type:'lab',x:cx-1,y:cy-1,condition:100,built:0})
  assert(X.respond(s,c.id,'test').ok)
  assert.equal(c.done.test,'done')
  assert(X.respond(s,c.id,'cleanup').ok)
})

test('monitoring spots warnings sooner',()=>{
  const s=big()
  const c=X.create(s,'poaching',{x:cx+2,y:cy+2},{village:s.politics.villages[0].name,target:4},'Snares.')
  const blind=X.watch(s,c)
  s.build.structures.push({id:98,type:'tower',x:cx+2,y:cy+1.5,condition:100,built:0})
  Core.recompute(s)
  assert(X.watch(s,c)>blind+.3)
})

test('development state survives a save and old saves still load',()=>{
  const s=big(),random=seeded(14)
  B.commission(s,'tower',{x:cx+1,y:cy+1})
  B.buildRoad(s,[{x:cx-2,y:cy-1},{x:cx+2,y:cy-1}])
  P.setCompensation(s,'partial')
  P.startProgram(s,s.politics.villages[1].name,'school')
  P.propose(s,'easement',square(15.7,11,.6))
  X.create(s,'invasive',Core.CAMP,{},'Seedlings.')
  run(s,40,random)
  const data=JSON.parse(JSON.stringify(Core.serialize(s)))
  const back=Core.deserialize(data)
  assert.equal(back.build.structures.length,s.build.structures.length)
  assert.equal(back.build.roads.length,s.build.roads.length)
  assert.equal(back.politics.compensation,'partial')
  assert.deepEqual(back.politics.villages[1].programs,['school'])
  assert.equal(back.crises.list.length,s.crises.list.length)
  data.build.structures.push({type:'castle'});data.politics.compensation='everything';data.crises.list.push({type:'meteor'})
  const safe=Core.deserialize(data)
  assert.equal(safe.build.structures.length,s.build.structures.length)
  assert.equal(safe.politics.compensation,'none')
  assert.equal(safe.crises.list.length,s.crises.list.length)
  delete data.build;delete data.politics;delete data.crises
  const old=Core.deserialize(data)
  assert.equal(old.build.structures.length,0)
  assert.equal(old.politics.villages.length,6)
})

test('regression: no double cost scaling, tower cover preserved, linked demolish & bridge repair cost, crisis fixes',()=>{
  // No double cost scaling on leases or easements on Hard.
  const sh=Core.newReserve({difficulty:'hard'})
  const poly=square(cx-3,cy,1)
  const lq=Core.leaseQuote(sh,poly)
  assert(Core.lease(sh,poly).ok)
  assert.equal(Core.recurring(sh)['Land leases'],lq.monthly)

  // Demolishing station/lodge removes linked outpost/facility; repairCost includes bridges.
  const s=big(),random=seeded(22)
  s.finance.cash=400000
  s.build.crews=3
  assert(B.commission(s,'tower',{x:cx+1,y:cy+1}).ok)
  assert(B.commission(s,'station',{x:cx+2,y:cy+2}).ok)
  assert(Core.addZone(s,square(cx-1.5,cy,.8),'tourism').ok)
  assert(B.commission(s,'lodge',{x:cx-1.5,y:cy}).ok)
  const riverX=Core.mainRiverX(cy)
  assert(B.buildRoad(s,[{x:riverX-.8,y:cy},{x:riverX+.8,y:cy}]).ok)
  run(s,90,random)
  const towerCell=Core.cellOf({x:cx+1,y:cy+1})
  assert(s.patrolCov[towerCell]>0,'tower cover stays intact after Ops.dayTick')
  const road=s.build.roads[0]
  assert(road.bridges.length>=1)
  road.bridges[0].condition=40
  assert(B.repairCost(s,road,'road')>0,'bridge damage appears in repairCost')
  const station=s.build.structures.find(x=>x.type==='station')
  B.demolish(s,station.id)
  assert.equal(s.ops.outposts.length,1,'station outpost removed on demolish')
  const lodge=s.build.structures.find(x=>x.type==='lodge')
  B.demolish(s,lodge.id)
  assert.equal(s.tourism.facilities.filter(f=>f.type==='lodge').length,0,'lodge facility removed on demolish')

  // Contamination fence prevents herd culling; fractional cull can kill on medium herds.
  const h=s.herds.find(x=>x.k===6)
  h.x=cx;h.y=cy;const before=h.count
  const cont=X.create(s,'contamination',{x:cx+.8,y:cy},{cause:'runoff'},'Runoff.')
  cont.stage='active';cont.data.fenced=true
  X.TYPES.contamination.step(s,cont,()=>0)
  assert.equal(h.count,before,'fenced contamination does not kill herds')
})

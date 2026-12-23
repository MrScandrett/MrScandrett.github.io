// Rainward's management layer: individual staff and logistics (Phase 4),
// conservation contracts (Phase 5) and the tourism economy (Phase 6).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const dir='../student-projects/Mr. Scandrett/rainward/'
const Core=require(dir+'reserve-core.js')
const Ops=require(dir+'reserve-ops.js')
const Con=require(dir+'reserve-contracts.js')
const Tour=require(dir+'reserve-tourism.js')
const seeded=(x=1)=>()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
const square=(x,y,half)=>[{x:x-half,y:y-half},{x:x+half,y:y-half},{x:x+half,y:y+half},{x:x-half,y:y+half}]
const run=(s,days,random)=>{for(let d=0;d<days;d++){Core.stepDay(s,random);if(s.day%30===0)Core.closeMonth(s,random)}}
const {x:cx,y:cy}=Core.CAMP

test('staff are individuals, and payroll comes from the staff list',()=>{
  const s=Core.newReserve()
  assert.equal(s.ops.staff.length,Core.START.rangers)
  for(const p of s.ops.staff){
    assert.equal(p.role,'ranger')
    assert(Ops.ROLES.ranger.specs.includes(p.spec))
    assert(p.exp>0&&p.exp<1&&p.salary>0&&p.stamina===100)
  }
  assert.equal(Core.recurring(s).Salaries,s.ops.staff.reduce((t,p)=>t+p.salary,0))
  const vet=s.ops.candidates[0]
  const cash=s.finance.cash
  assert(Ops.hire(s,vet.id).ok)
  assert.equal(s.ops.staff.length,5)
  assert(s.finance.cash<cash,'recruiting costs money')
  assert(Ops.fire(s,vet.id).ok)
  assert.equal(s.ops.staff.length,4)
})

test('patrols cover ground, tire rangers and burn fuel',()=>{
  const s=Core.newReserve(),random=seeded(3)
  const r=Ops.addPatrol(s,[{x:cx-.6,y:cy-.3},{x:cx+.4,y:cy-.3},{x:cx+.4,y:cy+.4}])
  assert(r.ok,r.message)
  const pat=s.ops.patrols[0]
  assert(pat.staff!=null&&pat.vehicle!=null)
  run(s,10,random)
  assert(pat.activity>.5)
  assert(Ops.patrolShare(s)>.2,'patrols should reach part of the reserve')
  assert(s.fuelUse>4)
  assert(Ops.person(s,pat.staff).stamina<100)
  assert.equal(Ops.addPatrol(s,[{x:2,y:2},{x:3,y:2}]).ok,false,'patrols run inside the reserve')
})

test('incidents need the right person, and a broken vehicle means walking',()=>{
  const s=Core.newReserve()
  s.ops.auto=false
  const injury=Ops.spawn(s,'injury',{x:cx+2,y:cy},s.herds[0].id)
  const noVet=Ops.plan(s,injury)
  assert.equal(noVet.ok,false)
  assert.match(noVet.reason,/veterinarian/)
  const snare=Ops.spawn(s,'snare',{x:cx+6,y:cy},s.herds[0].id)
  snare.deadline=s.day+.5
  const driving=Ops.plan(s,snare)
  assert(driving.ok&&driving.vehicle)
  for(const v of s.ops.vehicles){v.status='repair';v.repair=8}
  const walking=Ops.plan(s,snare)
  assert(walking.ok&&!walking.vehicle)
  assert(walking.travel>driving.travel*3,'on foot is much slower')
  assert(walking.chance<driving.chance,'arriving late lowers the odds')
  assert.match(walking.note,/workshop/)
  assert(Ops.dispatch(s,snare.id).ok)
  assert.equal(snare.status,'assigned')
  assert.equal(Ops.dispatch(s,snare.id).ok,false)
  const random=seeded(9)
  run(s,30,random)
  assert(['resolved','failed'].includes(snare.status))
  assert.equal(injury.status,'failed','nobody could treat the injured animal')
})

test('vehicles wear out and break down; mechanics shorten repairs',()=>{
  const s=Core.newReserve(),random=seeded(4)
  const v=s.ops.vehicles[0]
  v.condition=5
  Ops.addPatrol(s,[{x:cx-.6,y:cy},{x:cx+.6,y:cy}])
  s.ops.patrols[0].vehicle=v.id
  let broke=false
  for(let d=0;d<40&&!broke;d++){Core.stepDay(s,random);broke=v.status==='repair'}
  assert(broke,'a worn-out vehicle should break down')
  assert(s.finance.month.expense['Vehicle repairs']>0)
})

test('outposts must be inside the reserve and cost money',()=>{
  const s=Core.newReserve()
  assert.equal(Ops.buildOutpost(s,{x:3,y:3}).ok,false)
  assert.equal(Ops.buildOutpost(s,{x:cx+.2,y:cy}).ok,false,'too close to camp')
  Core.lease(s,square(cx+4,cy,1))
  const r=Ops.buildOutpost(s,{x:cx+4,y:cy})
  assert(r.ok,r.message)
  assert(Core.recurring(s)['Outpost upkeep']>0)
})

test('the Southern Migration contract matches its brief and pays in stages',()=>{
  const s=Core.newReserve()
  const c=s.contracts.list.find(x=>x.template==='migration')
  assert(c,'the first board always offers the Southern Migration')
  assert.equal(Con.SPONSORS[c.sponsor],'Regional Wildlife Conservation Trust')
  assert.equal(c.days,180)
  assert.equal(c.upfront,10000)
  assert(Math.abs(c.award-32000)<=4000)
  assert.deepEqual(c.objectives.map(o=>o.kind),['restoreHa','corridor','crossings','restrictVehicles'])
  const restricted=s.finance.restricted.reduce((t,g)=>t+g.amount,0)
  assert(Con.accept(s,c.id).ok)
  assert.equal(s.finance.restricted.reduce((t,g)=>t+g.amount,0),restricted+10000,'the advance is restricted to restoration')
  assert.equal(Con.submitReport(s,c.id).ok,false,'cannot report before the objectives are met')
})

test('competing contracts conflict, and failure costs money and goodwill',()=>{
  const s=Core.newReserve(),random=seeded(5)
  s.contracts.list=[]
  const mk=id=>{const t=Con.TEMPLATES.find(x=>x.id===id);const c={id:s.contracts.nextId++,template:id,sponsor:t.sponsor,title:t.title,category:t.category,award:t.award,upfront:2000,days:t.days,offered:0,expires:99,status:'offer',objectives:t.objectives(),track:{}};s.contracts.list.push(c);return c}
  const rhino=mk('rhino'),photo=mk('photo')
  assert(Con.accept(s,rhino.id).ok)
  assert.equal(Con.accept(s,photo.id).ok,false)
  const relation=s.contracts.relations.rhino,cash=s.finance.cash
  rhino.track.deadline=s.day+1
  run(s,3,random)
  assert(['failed','partial'].includes(rhino.status))
  assert(s.contracts.relations.rhino<relation)
  if(rhino.status==='failed')assert(s.finance.cash<cash)
})

test('completed contracts need a written report, then verification, then payment',()=>{
  const s=Core.newReserve(),random=seeded(6)
  s.contracts.list=[]
  const t=Con.TEMPLATES.find(x=>x.id==='rangers')
  const c={id:99,template:'rangers',sponsor:t.sponsor,title:t.title,category:t.category,award:18000,upfront:5000,days:120,offered:0,expires:60,status:'offer',objectives:t.objectives(),track:{}}
  s.contracts.list.push(c)
  assert(Con.accept(s,c.id).ok)
  for(const cand of s.ops.candidates.filter(p=>p.role==='ranger'))Ops.hire(s,cand.id)
  while(Ops.roleCount(s,'ranger')<5)s.ops.staff.push({...s.ops.staff[0],id:500+s.ops.staff.length,task:null})
  Ops.addPatrol(s,square(cx,cy,.45).concat([{x:cx-.45,y:cy-.45}]))
  run(s,5,random)
  assert(Con.complete(s,c),JSON.stringify(Con.progress(s,c)))
  assert.equal(Con.submitReport(s,c.id).ok,false,'rangers cannot write the final report')
  s.ops.staff.push({id:900,name:'Test Officer',role:'officer',spec:'Investigation',exp:.6,salary:2100,stamina:100,status:'available',base:0,task:null,leave:0})
  assert(Con.submitReport(s,c.id).ok)
  const cash=s.finance.cash
  run(s,25,random)
  assert.equal(c.status,'paid')
  assert(s.finance.month.income['Contract awards']>0||s.finance.statements[0].income['Contract awards']>0)
  assert(s.contracts.relations.govt>50)
  assert(s.finance.cash>cash-20000)
})

test('tourism needs zones and routes, and visitors respond to what they get',()=>{
  const s=Core.newReserve(),random=seeded(7)
  Core.lease(s,square(cx-1.6,cy,1.4))
  assert.equal(Tour.addRoute(s,[{x:cx-2.4,y:cy},{x:cx-.8,y:cy}]).ok,false,'routes need a tourism zone')
  assert(Core.addZone(s,square(cx-1.6,cy,1.3),'tourism').ok)
  assert(Tour.addRoute(s,[{x:cx-2.6,y:cy-.6},{x:cx-1.6,y:cy},{x:cx-.6,y:cy+.6}]).ok)
  assert(Tour.build(s,'camp',{x:cx-1.6,y:cy+.2}).ok)
  assert.equal(Tour.build(s,'lodge',{x:cx+5,y:cy}).ok,false,'facilities go inside tourism zones')
  run(s,60,random)
  const last=s.tourism.last
  assert(last.visitors>0)
  assert(last.lines['Entrance fees']>0&&last.lines['Accommodation']>0)
  assert.equal(last.segments.luxury.visitors,0,'no lodge, no luxury visitors')
  assert(last.limits.some(l=>/lodge/.test(l)))
  assert(s.tourism.reviews.length>0)
  for(const r of s.tourism.reviews)assert(r.stars>=1&&r.stars<=5&&r.text.length>10)
  // Doubling the fee drives most visitors away.
  const before=last.visitors
  Tour.set(s,'fee',140)
  run(s,30,random)
  assert(s.tourism.last.visitors<before*.7)
})

test('crowds wear the routes and push wildlife away',()=>{
  const s=Core.newReserve(),random=seeded(8)
  Core.lease(s,square(cx-1.6,cy,1.4))
  Core.addZone(s,square(cx-1.6,cy,1.3),'tourism')
  Tour.addRoute(s,[{x:cx-2.6,y:cy},{x:cx-.7,y:cy}])
  const i=Core.cellOf({x:cx-1.6,y:cy}),degr=s.degr[i]
  s.tourism.expected=400
  Core.stepDay(s,random)
  assert(s.disturb[i]>0,'busy routes disturb wildlife')
  assert(Core.resistanceAt(s,i)>0)
  assert(s.degr[i]>degr,'traffic wears the ground')
})

test('the standing order answers calls, and can be switched off',()=>{
  const s=Core.newReserve(),random=seeded(12)
  const inc=Ops.spawn(s,'snare',{x:cx+1,y:cy},s.herds[0].id)
  Core.stepDay(s,random)
  assert.equal(inc.status,'assigned')
  s.ops.auto=false
  const other=Ops.spawn(s,'snare',{x:cx-1,y:cy},s.herds[0].id)
  Core.stepDay(s,random)
  assert.equal(other.status,'open')
})

test('management state survives a save, and old saves still load',()=>{
  const s=Core.newReserve(),random=seeded(10)
  Core.lease(s,square(cx-1.6,cy,1.4))
  Core.addZone(s,square(cx-1.6,cy,1.3),'tourism')
  Tour.addRoute(s,[{x:cx-2.6,y:cy},{x:cx-.7,y:cy}])
  Tour.build(s,'hide',{x:cx-1.2,y:cy+.3})
  Ops.addPatrol(s,[{x:cx-.6,y:cy},{x:cx+.6,y:cy}])
  Con.accept(s,s.contracts.list[0].id)
  run(s,45,random)
  const data=JSON.parse(JSON.stringify(Core.serialize(s)))
  assert.equal(data.version,2)
  const back=Core.deserialize(data)
  assert.equal(back.ops.staff.length,s.ops.staff.length)
  assert.equal(back.ops.patrols.length,1)
  assert(back.patrolCov.some(v=>v>0))
  assert.equal(back.tourism.routes.length,1)
  assert.equal(back.tourism.facilities[0].type,'hide')
  assert.deepEqual(back.contracts.list.map(c=>c.status),s.contracts.list.map(c=>c.status))
  // Hostile values are clamped or dropped.
  data.tourism.fee=1e9;data.ops.staff.push({role:'wizard'});data.contracts.list.push({template:'nope'})
  const safe=Core.deserialize(data)
  assert.equal(safe.tourism.fee,150)
  assert.equal(safe.ops.staff.length,s.ops.staff.length)
  // A version-1 save (from before staff, contracts and tourism) starts with the default crew.
  delete data.ops;delete data.contracts;delete data.tourism;data.version=1
  const old=Core.deserialize(data)
  assert.equal(old.ops.staff.length,Core.START.rangers)
  assert(old.contracts.list.length>0)
})

test('regression: patrol dedup, extinct herd fail, crossing corridor segments, and tourism waste cleanup',()=>{
  const s=Core.newReserve(),random=seeded(21)
  // One ranger / one vehicle cannot run two patrol routes simultaneously.
  const pts=[{x:cx-.6,y:cy},{x:cx+.6,y:cy}]
  Ops.addPatrol(s,pts);Ops.addPatrol(s,pts)
  s.ops.patrols[1].staff=s.ops.patrols[0].staff
  s.ops.patrols[1].vehicle=s.ops.patrols[0].vehicle
  run(s,5,random)
  assert.equal(s.ops.patrols[1].activity,0)

  // Failing an incident whose herd went extinct must not spread invasive weeds.
  const i=Core.cellOf({x:cx,y:cy}),inv0=s.invasive[i]
  const inc=Ops.spawn(s,'injury',{x:cx,y:cy},99999)
  inc.deadline=s.day-1
  s.ops.auto=false
  Core.stepDay(s,random)
  assert.equal(inc.status,'failed')
  assert(s.invasive[i]<inv0+.05,'must not spread +0.25 invasive outbreak')
  assert(!s.events.some(e=>/invasive outbreak spread unchecked/i.test(e.text)))

  // vehiclesOnCorridor detects straight segments crossing a corridor without vertices inside it.
  const z=Core.addZone(s,square(cx,cy,.35),'corridor')
  assert(z.ok)
  const mig=s.contracts.list.find(x=>x.template==='migration')
  assert(Con.accept(s,mig.id).ok)
  s.ops.patrols=[{id:99,points:[{x:cx-2,y:cy},{x:cx+2,y:cy}],staff:s.ops.staff[0].id,vehicle:s.ops.vehicles[0].id,shift:'day',activity:.8}]
  s.day=0
  Core.stepDay(s,random)
  assert(mig.track.violations>0,'crossing segment triggers restrictVehicles violation')

  // Tourism waste stays bounded after monthly collection.
  Core.lease(s,square(cx-1.6,cy,1.4))
  Core.addZone(s,square(cx-1.6,cy,1.3),'tourism')
  Tour.addRoute(s,[{x:cx-2.6,y:cy},{x:cx-.6,y:cy}])
  Tour.build(s,'camp',{x:cx-1.6,y:cy+.2})
  run(s,180,random)
  assert(s.tourism.waste<25,'managed tourism waste should not grow without bound: '+s.tourism.waste)
})

// Rainward's greater-reserve model: region generation, money, land designations,
// migration connectivity and saves. The live 95 × 60 m patch is covered by
// scripts/check-rainward.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const Core=require('../student-projects/Mr. Scandrett/rainward/reserve-core.js')
const seeded=(x=1)=>()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
const square=(x,y,half)=>[{x:x-half,y:y-half},{x:x+half,y:y-half},{x:x+half,y:y+half},{x:x-half,y:y+half}]
const run=(s,days,random)=>{for(let d=0;d<days;d++){Core.stepDay(s,random);if(s.day%30===0)Core.closeMonth(s,random)}}

test('the region is a 1,000 km² ecosystem with water, farms, villages and wetlands',()=>{
  const s=Core.newReserve()
  assert.equal(Core.WORLD.w*Core.WORLD.h,1000)
  const R=s.region,count=v=>R.landuse.reduce((t,x)=>t+(x===v),0)
  assert(count(1)*Core.CELL_KM2>50,'farmland')
  assert(count(2)>0,'villages')
  assert(R.wetland.some(Boolean),'wetland')
  assert(R.rivers.filter(r=>r.perennial).length===1&&R.rivers.length>=4,'river and tributaries')
  // Camp sits just west of the perennial river, like the live patch.
  const x=Core.mainRiverX(Core.CAMP.y)
  assert(x>Core.CAMP.x&&x-Core.CAMP.x<.2)
  assert.equal(R.landuse[Core.cellOf(Core.CAMP)],0)
  // Seasonal streams dry up: dry-season water is never closer than wet-season water.
  for(let i=0;i<Core.N;i+=97)assert(s.dryWater[i]+1e-6>=s.wetWater[i])
})

test('the reserve starts at about 1 km² and tiers follow the expansion table',()=>{
  const s=Core.newReserve()
  const area=Core.reserveArea(s)
  assert(area>.8&&area<1.25,'area '+area)
  assert.equal(Core.tierFor(area).name,'Initial reserve')
  assert.equal(Core.tierFor(12).name,'Established sanctuary')
  assert.equal(Core.tierFor(1000).name,'Greater ecosystem')
  assert.equal(Core.nextTier(area).km2,10)
})

test('starting money matches the scenario and the books balance',()=>{
  const s=Core.newReserve(),f=s.finance
  assert.equal(f.cash,125000);assert.equal(f.allocation,80000);assert.equal(f.emergency,15000)
  assert.equal(f.rangers,4);assert.equal(f.vehicles,2);assert.equal(f.fuel,800)
  const before=f.cash
  run(s,30,seeded())
  const st=f.statements[0]
  const income=Object.values(st.income).reduce((a,b)=>a+b,0),expense=Object.values(st.expense).reduce((a,b)=>a+b,0)
  assert.equal(st.net,income-expense)
  assert.equal(Math.round(f.cash),Math.round(before+st.net))
  assert.equal(st.month,'November')
  for(const line of ['Salaries','Vehicle maintenance','Veterinary supplies','Infrastructure repairs','Research equipment','Insurance & administration'])assert(st.expense[line]>0,line)
  assert(st.net<0,'without visitors the reserve runs a deficit')
})

test('restricted grants only pay for their purpose, and spending never overdraws',()=>{
  const s=Core.newReserve()
  s.finance.cash=100
  assert.equal(Core.spend(s,5000,'Fuel'),false)
  assert.equal(s.finance.cash,100)
  assert.equal(Core.spend(s,5000,'Restoration','restoration'),true)
  assert.equal(s.finance.cash,100)
  assert.equal(s.finance.restricted[0].amount,15000)
})

test('designations need the right land and cost money every month',()=>{
  const s=Core.newReserve()
  const far=square(5,20,.5)
  assert.equal(Core.addZone(s,far,'tourism').ok,false,'tourism outside the reserve')
  assert.equal(Core.addZone(s,far,'community').ok,true,'community land can sit outside')
  const r=Core.addZone(s,square(Core.CAMP.x,Core.CAMP.y,.3),'tourism')
  assert(r.ok,r.message)
  assert(Core.recurring(s)['Zone management']>0)
  assert(Core.tourism(s,9).revenue>0)
})

test('leasing grows the reserve, charges rent and refuses villages',()=>{
  const s=Core.newReserve()
  const v=s.region.villages[0]
  assert.equal(Core.lease(s,square(v.x,v.y,.6)).ok,false)
  const before=Core.reserveArea(s)
  const r=Core.lease(s,square(Core.CAMP.x-1.6,Core.CAMP.y,1))
  assert(r.ok,r.message)
  assert(Core.reserveArea(s)>before+3)
  assert(Core.recurring(s)['Land leases']>0)
})

test('interventions have consequences',()=>{
  const s=Core.newReserve()
  assert.equal(Core.burn(s,[Core.CAMP],.3,5).ok,false,'no burning in the long rains')
  const i=Core.cellOf(Core.CAMP),grass=s.grass[i]
  assert(Core.burn(s,[Core.CAMP],.3,9,()=>1).ok)
  assert(s.grass[i]<grass*.5)
  const p={x:Core.CAMP.x-.3,y:Core.CAMP.y}
  assert(Core.addWaterPoint(s,p).ok)
  assert.equal(s.dryWater[Core.cellOf(p)],0)
  const trust=s.trust
  Core.setGrazing(s,'restricted')
  assert(s.trust<trust)
})

test('farms close the last wild migration gap unless it is protected',()=>{
  const open=Core.newReserve({difficulty:'hard'})
  assert.equal(Core.corridorReport(open).status,'Connected')
  const kept=Core.newReserve({difficulty:'hard'})
  const gap=Core.corridorReport(kept).path.filter(p=>p.x>13.5&&p.x<17.5)
  assert(gap.length>4,'route crosses the farm belt')
  const b=Core.bounds(gap)
  assert(Core.addZone(kept,[{x:b.x0-.4,y:b.y0-.7},{x:b.x1+.4,y:b.y0-.7},{x:b.x1+.4,y:b.y1+.7},{x:b.x0-.4,y:b.y1+.7}],'corridor').ok)
  // Eight Octobers of farm spread (the yearly step closeMonth runs).
  const ra=seeded(3),rb=seeded(3)
  for(let y=0;y<8;y++){Core.encroach(open,ra);Core.encroach(kept,rb)}
  assert.notEqual(Core.corridorReport(open).status,'Connected')
  assert.equal(Core.corridorReport(kept).status,'Connected')
})

test('saves round-trip and reject tampering',()=>{
  const s=Core.newReserve({difficulty:'relaxed'})
  Core.addZone(s,square(Core.CAMP.x,Core.CAMP.y,.3),'research')
  run(s,95,seeded(9))
  const text=JSON.stringify(Core.serialize(s))
  const back=Core.deserialize(JSON.parse(text))
  assert.equal(back.day,s.day);assert.equal(back.difficulty,'relaxed');assert.equal(back.finance.cash,s.finance.cash)
  assert.equal(back.zones.length,1);assert.deepEqual(back.herds.map(h=>h.count),s.herds.map(h=>h.count))
  assert(Math.abs(back.grass[500]-s.grass[500])<.01)
  const bad=JSON.parse(text);bad.zones.push({type:'casino',poly:square(1,1,1)});bad.finance.cash='lots'
  const safe=Core.deserialize(bad)
  assert.equal(safe.zones.length,1);assert.equal(safe.finance.cash,Core.START.cash)
  assert.throws(()=>Core.deserialize({version:9}))
})

test('zero trust survives save/load and camp cells are not tagged Farmland',()=>{
  const s=Core.newReserve()
  for(let i=0;i<Core.N;i++)if(Math.hypot(Core.cellCenter(i).x-Core.CAMP.x,Core.cellCenter(i).y-Core.CAMP.y)<3.2&&s.region.landuse[i]===0)assert.notEqual(s.region.eco[i],5)
  s.trust=0
  const back=Core.deserialize(JSON.parse(JSON.stringify(Core.serialize(s))))
  assert.equal(back.trust,0)
})

// Rainward's campaigns and long-term progression (Phase 13): seven starting
// scenarios, their goals and deadlines, and the five-part scorecard.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require=createRequire(import.meta.url)
const dir='../student-projects/Mr. Scandrett/rainward/'
const Core=require(dir+'reserve-core.js')
for(const m of ['ops','contracts','tourism','build','politics','crises','science','lineage'])require(dir+'reserve-'+m+'.js')
const G=require(dir+'reserve-campaign.js')
const seeded=(x=1)=>()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
const days=(s,n,random,each)=>{for(let d=0;d<n;d++){each?.(s);Core.stepDay(s,random);if(s.day%30===0)Core.closeMonth(s,random)}}
const total=(s,k)=>s.herds.filter(h=>h.k===k).reduce((t,h)=>t+h.count,0)
const roundTrip=s=>Core.deserialize(JSON.parse(JSON.stringify(Core.serialize(s))))

test('there are seven scenarios, each a different reserve',()=>{
  const ids=Object.keys(G.SCENARIOS)
  assert.deepEqual(ids,['inheritance','drought','corridor','rhino','community','tourism','sandbox'])
  const starts=ids.map(id=>G.create({scenario:id}))
  for(const [i,s] of starts.entries()){
    const sc=G.SCENARIOS[ids[i]]
    assert.equal(s.campaign.id,ids[i])
    assert(s.events.some(e=>e.text.startsWith(sc.name)),'the story opens the journal')
    assert(Core.reserveArea(s)>3,'every campaign starts with land')
    assert(sc.brief&&sc.story)
    if(ids[i]!=='sandbox')assert(sc.years>0&&sc.objectives.length>=3,'a real campaign has a deadline and goals')
  }
  const cash=starts.map(s=>s.finance.cash)
  assert(new Set(cash).size>=5,'starting money differs between scenarios')
})

test('scenarios set up the situation they describe',()=>{
  const free=Core.newReserve(),inh=G.create({scenario:'inheritance'})
  assert(Core.scores(inh).habitat<Core.scores(free).habitat-15,'the inheritance starts degraded')
  assert(inh.trust<free.trust)
  const dr=G.create({scenario:'drought'})
  assert(dr.longClimate.dry>2&&dr.crises.list.some(c=>c.type==='drought'&&c.stage==='active'),'the drought is already on')
  const co=G.create({scenario:'corridor'})
  assert.notEqual(Core.corridorReport(co).status,'Connected','the corridor starts cut')
  const rh=G.create({scenario:'rhino'})
  assert.equal(total(rh,4),7,'seven rhinos')
  assert.equal(rh.lineage.animals.filter(a=>a.k===4&&a.alive).length,7,'and each one is a named animal')
  assert(rh.lineage.genes[4].H<.45,'closely related')
  assert(rh.crises.list.some(c=>c.type==='poaching'&&c.detected&&c.stage==='warning'),'a poaching gang is watching, and the rangers know it')
  const cm=G.create({scenario:'community'})
  assert(cm.zones.filter(z=>z.type==='community').length>=2)
  const tb=G.create({scenario:'tourism'})
  assert(tb.tourism.facilities.length>=3&&tb.tourism.routes.length>=1,'the boom starts with a running tourism business')
  assert(Core.Tourism.modifiers.some(m=>m(tb)?.demand>2),'and more visitors than the reserve was built for')
})

test('the setup is free: no scenario starts with a setup bill on its books',()=>{
  for(const id of Object.keys(G.SCENARIOS)){
    const s=G.create({scenario:id})
    assert.equal(Object.keys(s.finance.month.expense).length,0,id)
    assert(s.finance.cash>0&&s.finance.cash<1e8,id)
  }
})

test('the scorecard has five parts between 0 and 100',()=>{
  const s=G.create({scenario:'inheritance'}),card=G.scorecard(s)
  assert.deepEqual(Object.keys(card).sort(),['biodiversity','finance','habitat','trust','welfare'])
  for(const v of Object.values(card))assert(v>=0&&v<=100&&Number.isInteger(v))
  assert.equal(G.overall({biodiversity:100,finance:0,welfare:0,trust:0,habitat:0},{biodiversity:4}),50,'weights shift the overall score')
  assert.equal(G.grade(90),'A');assert.equal(G.grade(30),'E')
  // Starving, thirsty animals score low on welfare.
  const fed=G.scorecard(s).welfare
  for(const h of s.herds){h.fed=.1;h.thirst=.9}
  assert(G.scorecard(s).welfare<fed-40)
})

test('a goal reached before the deadline stays met',()=>{
  const s=G.create({scenario:'community'}),random=seeded(3)
  s.politics.protection.level=1
  days(s,30,random)
  assert.equal(s.campaign.objectives.registered.status,'met')
  assert(s.events.some(e=>/Campaign goal met/.test(e.text)))
  s.politics.protection.level=0
  days(s,30,random)
  assert.equal(s.campaign.objectives.registered.status,'met')
})

test('a must-never goal fails the moment it is broken',()=>{
  const s=G.create({scenario:'rhino'}),random=seeded(4)
  const victim=s.lineage.animals.find(a=>a.k===4&&a.alive)
  Object.assign(victim,{alive:false,died:s.day,cause:'poached'})
  days(s,30,random)
  assert.equal(s.campaign.objectives.poached.status,'failed')
})

test('animal numbers are judged on the truth, but you only see your estimate',()=>{
  const s=G.create({scenario:'drought'}),random=seeded(5)
  days(s,30,random)
  const st=G.status(s),o=st.objectives.find(o=>o.id==='elephants')
  assert(Number.isFinite(o.progress.truth))
  const est=s.estimates[3].estimate
  if(est==null)assert.match(o.progress.text,/Unknown/)
  else assert.equal(o.progress.value,Math.round(est/s.campaign.base.elephants*100))
})

test('holding the corridor open for two years meets the goal; losing it resets the clock',()=>{
  const s=G.create({scenario:'corridor'}),random=seeded(6)
  const real=Core.corridorReport
  let open=true
  Core.corridorReport=x=>open?{...real(x),status:'Connected'}:real(x)
  try{
    days(s,360,random,x=>{x.finance.cash=Math.max(x.finance.cash,50000)})
    assert.equal(s.campaign.objectives.connected.status,'open')
    open=false;days(s,30,random,x=>{x.finance.cash=Math.max(x.finance.cash,50000)})
    assert.equal(s.campaign.objectives.connected.since,null)
    open=true;days(s,750,random,x=>{x.finance.cash=Math.max(x.finance.cash,50000)})
    assert.equal(s.campaign.objectives.connected.status,'met')
  }finally{Core.corridorReport=real}
})

test('the campaign ends at its deadline with a grade and stars, and the reserve keeps running',()=>{
  const s=G.create({scenario:'drought'}),random=seeded(7)
  days(s,5*360,random,x=>{x.finance.cash=Math.max(x.finance.cash,50000)})
  const r=s.campaign.result
  assert(r,'finished after five years')
  assert(r.day<=5*360+30)
  assert('ABCDE'.includes(r.grade)&&r.stars>=0&&r.stars<=3)
  assert.equal(r.of,4)
  for(const o of G.status(s).objectives)assert.notEqual(o.status,'open')
  assert(s.events.some(e=>e.text.startsWith('🏁')))
  days(s,30,random)
  assert.equal(s.campaign.result,r,'the verdict does not change afterwards')
})

test('a year in debt ends a campaign early',()=>{
  const s=G.create({scenario:'inheritance'}),random=seeded(8)
  days(s,30*14,random,x=>{x.finance.cash=-50000})
  assert(s.campaign.result?.why,'the board closed it')
  assert.equal(s.campaign.result.stars,0)
})

test('the sandbox can switch emergencies off and see everything',()=>{
  const s=G.create({scenario:'sandbox'})
  assert(s.finance.cash>=4e6)
  assert.equal(G.setRule(G.create({scenario:'drought'}),'noCrises',true).ok,false,'only in the sandbox')
  G.setRule(s,'noCrises',true)
  assert.equal(Core.Crises.create(s,'fire',Core.CAMP,{}),null)
  const h=s.herds[0]
  assert.equal(Core.Science.view(s,h).count,h.count,'every herd is visible with its true count')
  G.setRule(s,'omniscient',false)
  Core.observe(s)
  assert.notEqual(Core.Science.view(s,h)?.err,0)
})

test('the monthly record keeps the scores for the Reports department',()=>{
  const s=Core.newReserve(),random=seeded(9)
  assert.equal(s.campaign.id,'free','a plain reserve has a free campaign with no goals')
  assert.equal(G.status(s),null)
  days(s,90,random)
  assert.equal(s.campaign.history.length,3)
  for(const h of s.campaign.history)for(const k of ['biodiversity','finance','welfare','trust','habitat','overall'])assert(Number.isFinite(h[k]),k)
})

test('campaign progress survives a save, and old saves load as free reserves',()=>{
  const s=G.create({scenario:'rhino'}),random=seeded(10)
  days(s,60,random)
  const t=roundTrip(s)
  assert.equal(t.campaign.id,'rhino')
  assert.deepEqual(t.campaign.objectives,s.campaign.objectives)
  assert.equal(t.campaign.history.length,s.campaign.history.length)
  assert.deepEqual(t.campaign.base,s.campaign.base)
  const data=JSON.parse(JSON.stringify(Core.serialize(s)))
  delete data.campaign
  assert.equal(Core.deserialize(data).campaign.id,'free')
  data.campaign={id:'<script>',objectives:{grow:{status:'won'}},history:[{day:'x'}],result:{grade:'AAA',stars:99}}
  const bad=Core.deserialize(data)
  assert.equal(bad.campaign.id,'free')
  assert.equal(bad.campaign.result.grade,'E');assert.equal(bad.campaign.result.stars,3)
})

test('regression: Month 1 history net/visitors match statement, prevented accident warnings are not counted, Great Drought keeps climate on Day 1',()=>{
  const s=G.create({scenario:'inheritance'}),random=seeded(11)
  days(s,30,random)
  assert.equal(s.campaign.history[0].net,Math.round(s.finance.statements[0].net))
  assert.equal(s.campaign.history[0].visitors,s.finance.statements[0].visitors)

  // Prevented accident warning must not increment accidents.
  const t=G.create({scenario:'tourism'}),r2=seeded(12)
  const warn=Core.Crises.create(t,'accident',Core.CAMP,{},'Crowded.')
  assert(warn)
  assert(Core.Crises.respond(t,warn.id,'cap').ok)
  days(t,30,r2)
  assert.equal(t.campaign.accidents,0)

  // Great Drought retains its active drought and dry rainMod on Day 1 even with a high random roll.
  const dr=G.create({scenario:'drought'})
  Core.stepDay(dr,()=>.99)
  assert.equal(dr.crises.list.find(c=>c.type==='drought')?.stage,'active')
  assert(dr.rainMod<.6)
})

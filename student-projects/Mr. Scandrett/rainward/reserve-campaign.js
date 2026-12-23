// Phase 13 · Campaigns and long-term progression. Seven starting scenarios,
// each a different reserve with its own goals and deadline, judged on the five
// things a reserve director answers for: biodiversity, financial stability,
// animal welfare, community trust and habitat integrity. Also the monthly
// record behind the Reports department (Phase 12). No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const req=n=>typeof require==='function'?require(n):null
const Ops=Core.Ops||req('./reserve-ops.js')
const Tour=Core.Tourism||req('./reserve-tourism.js')
const Build=Core.Build||req('./reserve-build.js')
const Pol=Core.Politics||req('./reserve-politics.js')
const X=Core.Crises||req('./reserve-crises.js')
const Sci=Core.Science||req('./reserve-science.js')
const L=Core.Lineage||req('./reserve-lineage.js')
const {N,CAMP,clamp}=Core
const log=(s,text)=>s.events.unshift({day:s.day,text})
const sq=(x,y,h,w=h)=>[{x:x-w,y:y-h},{x:x+w,y:y-h},{x:x+w,y:y+h},{x:x-w,y:y+h}]
const total=(s,ks)=>s.herds.filter(h=>ks.includes(h.k)).reduce((t,h)=>t+h.count,0)
const money=n=>'$'+Math.round(n).toLocaleString('en-US')

// ---------- The scorecard ----------
const SCORES=[
  {id:'biodiversity',name:'Biodiversity',does:'How many species live here, and how evenly'},
  {id:'finance',name:'Financial stability',does:'Cash, the year ahead, and never running out'},
  {id:'welfare',name:'Animal welfare',does:'Fed, watered, healthy animals; injured ones treated'},
  {id:'trust',name:'Community trust',does:'What the neighbouring villages think of the reserve'},
  {id:'habitat',name:'Habitat integrity',does:'Grass, soil and native plants inside the reserve'}]
function scorecard(s){
  const sc=Core.scores(s)
  const present=Core.SPECIES.filter(sp=>s.herds.some(h=>h.k===sp.k)).length
  const biodiversity=clamp(Math.round(.65*sc.biodiversity+35*present/9),0,100)
  const ahead=Core.projection(s,12).at(-1)
  const finance=clamp(Math.round(50+s.finance.cash/5000+(ahead>s.finance.cash?10:ahead<0?-20:0)-s.finance.insolvent*12),0,100)
  let fed=0,thirst=0,w=0
  for(const h of s.herds){const k=Math.sqrt(h.count);fed+=h.fed*k;thirst+=h.thirst*k;w+=k}
  const injuries=(s.ops?.incidents||[]).filter(i=>i.status==='open'&&i.type==='injury').length
  const sick=(s.crises?.list||[]).filter(c=>c.type==='disease'&&c.stage!=='over').reduce((t,c)=>t+(c.data.infected?.length||0),0)
  const poaching=(s.crises?.list||[]).some(c=>c.type==='poaching'&&c.stage==='active')
  const baseWelfare=w>0?100*(.55*fed/w+.45*(1-thirst/w)):0
  const welfare=clamp(Math.round(baseWelfare-Math.min(30,6*injuries+4*sick+(poaching?10:0))),0,100)
  return {biodiversity,finance,welfare,trust:Math.round(s.trust),habitat:sc.habitat}
}
function overall(card,weights={}){
  let t=0,wt=0
  for(const {id} of SCORES){const w=weights[id]??1;t+=card[id]*w;wt+=w}
  return Math.round(t/wt)
}
const grade=v=>v>=85?'A':v>=70?'B':v>=55?'C':v>=40?'D':'E'
const GRADE_WORDS={A:'Exemplary',B:'Strong',C:'Sound',D:'Struggling',E:'Failing'}

// ---------- Objectives ----------
// type 'by': reach it before the deadline. 'end': true at the deadline.
// 'hold': true for `hold` years in a row before the deadline. 'never': fails at once if broken.
const METRICS={
  habitat:{read:s=>Core.scores(s).habitat,fmt:v=>v+'%'},
  invasive:{read:s=>Math.round(X.invasiveMean(s)*100),fmt:v=>v+'% cover'},
  // Averaged over the last year, so the season the deadline falls in doesn't decide it.
  welfare:{read:s=>{const h=s.campaign.history.slice(-11).map(r=>r.welfare);h.push(scorecard(s).welfare);return Math.round(h.reduce((t,v)=>t+v,0)/h.length)},fmt:v=>v+'% (12-month average)'},
  trust:{read:s=>Math.round(s.trust),fmt:v=>v+'%'},
  insolvent:{read:s=>s.finance.insolvent,fmt:v=>v+' months in debt'},
  corridor:{read:s=>Core.corridorReport(s).status==='Connected'?1:0,fmt:v=>v?'Connected':'Not connected'},
  protection:{read:s=>s.politics.protection.level,fmt:v=>Pol.PROTECTION[v].name},
  pressure:{read:s=>Math.round(s.politics.villages.reduce((t,v)=>t+v.pressure,0)/s.politics.villages.length*100),fmt:v=>v+'%'},
  reputation:{read:s=>Math.round(s.tourism.reputation),fmt:v=>v+'%'},
  tourismYear:{read:s=>Math.round(s.tourism.history.slice(-12).reduce((t,h)=>t+h.revenue,0)),fmt:v=>money(v)+' in 12 months'},
  accidents:{read:s=>s.campaign.accidents,fmt:v=>v+' accidents'},
  poachedRhino:{read:s=>s.lineage.animals.filter(a=>a.k===4&&a.cause==='poached'&&a.died>=s.campaign.started).length,fmt:v=>v+' rhinos poached'},
  rhinoH:{read:s=>Math.round(s.lineage.genes[4].H*100),fmt:v=>v+'% diversity',unknown:'Unknown: run a DNA survey (Research)',known:s=>s.lineage.measured[4]?Math.round(s.lineage.measured[4].H*100):null},
  // Animal numbers are judged on the truth at the deadline; until then you see your estimate.
  share:{read:(s,o)=>Math.round(total(s,o.species)/Math.max(1,o.base)*100),fmt:v=>v+'% of the starting number',
    known:(s,o)=>{let t=0;for(const k of o.species){const e=s.estimates[k];if(e?.estimate==null)return null;t+=e.estimate}return Math.round(t/Math.max(1,o.base)*100)}},
  count:{read:(s,o)=>total(s,o.species),fmt:v=>v+' animals',
    known:(s,o)=>{let t=0;for(const k of o.species){const e=s.estimates[k];if(e?.estimate==null)return null;t+=e.estimate}return t}}}

// ---------- Scenarios ----------
function degradeInside(s,amount){
  for(let i=0;i<N;i++)if(s.reserveCov[i]>.3&&!s.region.landuse[i]){
    s.degr[i]=clamp(s.degr[i]+amount,0,1);s.invasive[i]=clamp(s.invasive[i]+amount*.8,0,1)
    s.grass[i]*=1-amount;if(s.soil)s.soil[i]*=1-amount*.6
  }
}
function placeStructure(s,type,p,condition=100){
  const st={id:s.build.nextId++,type,x:p.x,y:p.y,condition,built:0}
  s.build.structures.push(st)
  if(type==='station')Ops.buildOutpost(s,p,{free:true,station:true,name:'Ranger station 1'})
  if(type==='lodge')Tour.build(s,'lodge',p,{free:true})
  return st
}
const SCENARIOS={
  inheritance:{name:'The Inheritance',years:8,brief:'Restore a neglected reserve.',
    story:'Your predecessor left 14 km² of overgrazed, weed-choked land, a ranger station falling down, little money and neighbours who stopped trusting the reserve years ago. Bring it back.',
    weights:{habitat:2,trust:1.2},
    setup(s){
      Core.lease(s,sq(CAMP.x,CAMP.y,1.8,2.2))
      degradeInside(s,.35)
      placeStructure(s,'station',{x:CAMP.x+1.6,y:CAMP.y+1.2},35)
      s.finance.cash=90000;s.trust=42
      for(const v of s.politics.villages){v.trust=38;v.tolerance=40}
    },
    objectives:[
      {id:'habitat',metric:'habitat',cmp:'>=',target:70,type:'by',text:'Raise habitat integrity to 70%'},
      {id:'weeds',metric:'invasive',cmp:'<=',target:15,type:'end',text:'Bring invasive cover below 15% by the end'},
      {id:'trust',metric:'trust',cmp:'>=',target:60,type:'end',text:'Win community trust back to 60%'},
      {id:'solvent',metric:'insolvent',cmp:'<',target:4,type:'never',text:'Never stay in debt four months running'}]},
  drought:{name:'The Great Drought',years:5,brief:'Preserve wildlife through severe water shortages.',
    story:'The rains have failed and the climate record says they will keep failing. Seasonal pools are dust. Keep the elephants, buffalo and zebra alive until the rains return.',
    weights:{welfare:2,biodiversity:1.5},
    setup(s){
      Core.lease(s,sq(CAMP.x,CAMP.y,1.6,2))
      Core.addWaterPoint(s,{x:CAMP.x+1.2,y:CAMP.y+1});Core.addWaterPoint(s,{x:CAMP.x-1.3,y:CAMP.y-.6})
      s.longClimate.trend=.55;s.longClimate.dry=2.4
      s.crises.climate.mod=.3;s.rainMod=.4
      for(let i=0;i<N;i++)s.grass[i]*=.55
      const c=X.create(s,'drought',CAMP,{mod:.3},'The short rains have failed for the second year.')
      if(c){c.stage='active';c.detected=true;c.data.active=0}
      s.finance.cash=90000
    },
    objectives:[
      {id:'elephants',metric:'share',species:[3],cmp:'>=',target:75,type:'end',text:'Keep at least 75% of the elephants'},
      {id:'grazers',metric:'share',species:[0,6],cmp:'>=',target:60,type:'end',text:'Keep at least 60% of the zebra and buffalo'},
      {id:'welfare',metric:'welfare',cmp:'>=',target:60,type:'end',text:'Average animal welfare of 60% or more over the final year'},
      {id:'solvent',metric:'insolvent',cmp:'<',target:4,type:'never',text:'Never stay in debt four months running'}]},
  corridor:{name:'The Last Corridor',years:6,brief:'Reconnect two isolated ecosystems.',
    story:'Farms have closed the last gap between the western plains and the river. The reserve is two islands, and the migration has nowhere to go. Reopen the way, then keep it open.',
    weights:{habitat:1.3,trust:1.5,biodiversity:1.2},
    setup(s){
      Core.lease(s,sq(CAMP.x,CAMP.y,1.6,1.8))
      Core.lease(s,sq(10.5,7.5,1.6,1.8))
      const R=s.region
      for(let i=0;i<N;i++){
        const p=Core.cellCenter(i)
        if(p.x>13.6&&p.x<16.6&&!R.landuse[i]&&!R.wetland[i]&&s.reserveCov[i]<.3){R.landuse[i]=1;R.eco[i]=5;s.grass[i]=Math.min(s.grass[i],.3);s.wood[i]*=.2;s.farmed.push(i)}
      }
      Core.recompute(s)
      s.finance.cash=110000
    },
    objectives:[
      {id:'connected',metric:'corridor',cmp:'>=',target:1,type:'hold',hold:2,text:'Reconnect the migration route and keep it open for two years'},
      {id:'migrants',metric:'share',species:[0,1],cmp:'>=',target:90,type:'end',text:'Keep at least 90% of the zebra and wildebeest'},
      {id:'trust',metric:'trust',cmp:'>=',target:55,type:'end',text:'Keep community trust at 55% or more'}]},
  rhino:{name:'The Rhino Sanctuary',years:10,brief:'Protect a vulnerable breeding population.',
    story:'Seven black rhinos are all that is left, closely related and watched by a poaching gang. Grow the population, keep the bloodlines healthy, and lose none to poachers.',
    weights:{welfare:1.5,biodiversity:1.2},
    setup(s,random){
      Core.lease(s,sq(CAMP.x,CAMP.y,1.5,1.9))
      Core.addZone(s,sq(CAMP.x+.4,CAMP.y+.3,.9,1.1),'strict')
      const rhinos=s.herds.filter(h=>h.k===4),Lg=s.lineage
      const spots=[{x:CAMP.x+.9,y:CAMP.y+.8},{x:CAMP.x-.8,y:CAMP.y-.6}]
      rhinos.forEach((h,n)=>{
        const members=L.alive(s,h.id)
        if(n>=2){s.herds=s.herds.filter(x=>x!==h);Lg.animals=Lg.animals.filter(a=>a.herd!==h.id);return}
        const keep=n?3:4
        const adults=members.filter(a=>L.age(s,a)>=6)
        const pick=[adults.find(a=>a.sex==='F'),adults.find(a=>a.sex==='M'),...members].filter(Boolean)
        const chosen=[...new Set(pick)].slice(0,keep)
        Lg.animals=Lg.animals.filter(a=>a.herd!==h.id||chosen.includes(a))
        Object.assign(h,spots[n]);h.count=chosen.length;Lg.prev[h.id]=h.count
      })
      Lg.genes[4].H=.42
      // Rangers already found the snare, so the warning is on the Alerts page from day one, with 45 days to act.
      const gang=X.create(s,'poaching',{x:CAMP.x+1.4,y:CAMP.y+1.6},{village:s.politics.villages[0].name,target:4},'Rangers found a rhino snare and boot prints near the sanctuary fence.')
      if(gang){gang.detected=true;gang.day+=25}
      s.finance.cash=140000
    },
    objectives:[
      {id:'grow',metric:'count',species:[4],cmp:'>=',target:12,type:'end',text:'Grow the rhinos to 12 or more'},
      {id:'genes',metric:'rhinoH',cmp:'>=',target:48,type:'end',text:'Raise their genetic diversity to 48%'},
      {id:'poached',metric:'poachedRhino',cmp:'<',target:1,type:'never',text:'Lose no rhino to poachers'}]},
  community:{name:'The Community Conservancy',years:8,brief:'Balance livelihoods and wildlife.',
    story:'The land belongs to the villages, who agreed to share it with wildlife and are already doubting the deal. Crops are raided, prices are low and patience is short. Make conservation worth it to them.',
    weights:{trust:2.5,welfare:1},
    setup(s){
      Core.lease(s,sq(CAMP.x,CAMP.y,1.2,1.5))
      Core.addZone(s,sq(CAMP.x-3.2,CAMP.y+1,1.6,1.6),'community')
      Core.addZone(s,sq(CAMP.x+3.3,CAMP.y-1.2,1.4,1.6),'community')
      s.trust=40
      for(const v of s.politics.villages){v.trust=36;v.tolerance=34;v.pressure=.65}
      s.politics.market=.8
      s.finance.cash=85000
    },
    objectives:[
      {id:'registered',metric:'protection',cmp:'>=',target:1,type:'by',text:'Register the conservancy with the government'},
      {id:'trust',metric:'trust',cmp:'>=',target:70,type:'end',text:'Reach 70% community trust'},
      {id:'pressure',metric:'pressure',cmp:'<=',target:45,type:'end',text:'Ease village hardship to 45% or less'},
      {id:'elephants',metric:'share',species:[3],cmp:'>=',target:80,type:'end',text:'Keep 80% of the elephants'}]},
  tourism:{name:'The Tourism Boom',years:6,brief:'Manage rapidly increasing visitation.',
    story:'A television series made Rainward famous. Bookings double every year, the lodge is full, and the game drives are wearing the grass to dust. Earn from it without letting it ruin the place.',
    weights:{finance:1.5,habitat:1.5,welfare:1},
    setup(s){
      Core.lease(s,sq(CAMP.x,CAMP.y,2,2.3))
      Core.addZone(s,sq(CAMP.x-1,CAMP.y+.4,1.1,1.2),'tourism')
      Tour.build(s,'camp',{x:CAMP.x-1.4,y:CAMP.y+.2},{free:true})
      Tour.build(s,'camp',{x:CAMP.x-.6,y:CAMP.y+1.1},{free:true})
      placeStructure(s,'lodge',{x:CAMP.x-1.2,y:CAMP.y+.9})
      Tour.addRoute(s,[{x:CAMP.x-1.9,y:CAMP.y-.5},{x:CAMP.x-1.1,y:CAMP.y},{x:CAMP.x-.3,y:CAMP.y+.6},{x:CAMP.x-.8,y:CAMP.y+1.4}])
      s.tourism.reputation=72
      s.finance.cash=100000
    },
    objectives:[
      {id:'revenue',metric:'tourismYear',cmp:'>=',target:900000,type:'by',text:'Earn $900,000 from visitors in a year'},
      {id:'reputation',metric:'reputation',cmp:'>=',target:72,type:'end',text:'Finish with visitor ratings of 72% or more'},
      {id:'habitat',metric:'habitat',cmp:'>=',target:75,type:'end',text:'Finish with habitat integrity of 75% or more'},
      {id:'safe',metric:'accidents',cmp:'<',target:2,type:'never',text:'No more than one tourism accident'}]},
  sandbox:{name:'Wilderness Sandbox',years:0,brief:'Unrestricted ecosystem experimentation.',
    story:'Five million dollars, no deadline, no goals. Switch emergencies off, see every animal, and find out what the ecosystem does.',
    weights:{},
    setup(s){
      s.finance.cash=5000000
      Core.lease(s,sq(CAMP.x,CAMP.y,2.5,3))
      s.campaign.rules={noCrises:false,omniscient:true}
    },
    objectives:[]}}
// Visitors keep coming faster in the boom.
Tour.modifiers.push(s=>s.campaign?.id==='tourism'?{demand:2.5+.5*Math.floor((s.day-s.campaign.started)/360)}:null)

// ---------- Lifecycle ----------
function blank(id){return {id,started:0,objectives:{},history:[],result:null,rules:{noCrises:false,omniscient:false},accidents:0,seen:[],base:{}}}
function create({difficulty='standard',scenario='free',seed}={}){
  const s=Core.newReserve({difficulty,seed})
  const S2=SCENARIOS[scenario]
  if(!S2)return s
  s.campaign=blank(scenario)
  const cash=s.finance.cash
  s.finance.cash=1e9                                  // setup is not charged
  S2.setup(s,Core.rng(s.seed*11+3))
  if(s.finance.cash>1e8)s.finance.cash=cash
  s.finance.month={income:{},expense:{}}
  Core.recompute(s);Core.observe(s)
  for(const o of S2.objectives)if(o.species)s.campaign.base[o.id]=total(s,o.species)
  for(const o of S2.objectives)s.campaign.objectives[o.id]={status:'open',since:null,day:null}
  s.events.unshift({day:0,text:S2.name+': '+S2.story})
  return s
}
const def=s=>SCENARIOS[s.campaign?.id]
const objective=(s,o)=>({...o,base:s.campaign.base[o.id]})
function compare(v,cmp,t){return cmp==='>='?v>=t:cmp==='<='?v<=t:cmp==='<'?v<t:v>t}
// Progress as the director can see it (estimates for animal counts).
function progress(s,o){
  const M=METRICS[o.metric],ob=objective(s,o)
  const truth=M.read(s,ob),seen=M.known?M.known(s,ob):truth
  return {value:seen,text:seen==null?(M.unknown||'Unknown: count them to find out (Research)'):M.fmt(seen),ok:seen!=null&&compare(seen,o.cmp,o.target),truth}
}
function months(s){return Math.floor((s.day-s.campaign.started)/30)}
function evaluate(s){
  const C=s.campaign,S2=def(s)
  if(!S2||C.result)return
  const end=S2.years&&months(s)>=S2.years*12
  for(const o of S2.objectives){
    const st=C.objectives[o.id],M=METRICS[o.metric],ok=compare(M.read(s,objective(s,o)),o.cmp,o.target)
    if(st.status==='failed'||st.status==='met'&&o.type!=='end'&&o.type!=='hold')continue
    if(o.type==='never'){if(!ok){st.status='failed';st.day=s.day;log(s,'Campaign goal failed: '+o.text+'.')}else if(end)st.status='met';continue}
    if(o.type==='by'){if(ok){st.status='met';st.day=s.day;log(s,'Campaign goal met: '+o.text+'.')}else if(end)st.status='failed';continue}
    if(o.type==='hold'){
      if(ok){st.since??=s.day;if(s.day-st.since>=o.hold*360&&st.status!=='met'){st.status='met';st.day=s.day;log(s,'Campaign goal met: '+o.text+'.')}}
      else if(st.status!=='met')st.since=null
      if(end&&st.status!=='met')st.status='failed'
      continue
    }
    if(o.type==='end'&&end)st.status=ok?'met':'failed'
  }
  // Going broke for a year ends any campaign.
  if(S2.years&&s.finance.insolvent>=12)return finish(s,'The board closed the reserve after a year in debt.')
  if(end)finish(s)
}
function finish(s,why){
  const C=s.campaign,S2=def(s)
  for(const o of S2.objectives)if(C.objectives[o.id].status==='open')C.objectives[o.id].status=why?'failed':'met'
  const card=scorecard(s),score=overall(card,S2.weights)
  const met=S2.objectives.filter(o=>C.objectives[o.id].status==='met').length
  const stars=why?0:met===S2.objectives.length?3:met>=S2.objectives.length/2?2:met?1:0
  C.result={day:s.day,score,grade:grade(score),stars,met,of:S2.objectives.length,card,why:why||null}
  log(s,'🏁 '+S2.name+' '+(why?'ended: '+why:'complete: '+met+' of '+S2.objectives.length+' goals, '+'★'.repeat(stars)+'☆'.repeat(3-stars)+', grade '+C.result.grade+' ('+GRADE_WORDS[C.result.grade]+')')+'. You can keep running the reserve.')
}

const plugin={
  init(s){s.campaign??=blank('free')},
  afterMonth(s,statement){
    const C=s.campaign
    if(!C)return
    for(const c of s.crises?.list||[])if(c.type==='accident'&&c.data?.active!=null&&!C.seen.includes(c.id)){C.seen.push(c.id);C.accidents++}
    if(C.seen.length>60)C.seen=C.seen.slice(-60)
    const card=scorecard(s),last=statement||s.finance.statements[0]
    C.history.push({day:s.day,...card,overall:overall(card,def(s)?.weights),cash:Math.round(s.finance.cash),net:last?Math.round(last.net):0,visitors:last?.visitors||0})
    if(C.history.length>600)C.history.shift()
    evaluate(s)
  },
  serialize(s,out){out.campaign=s.campaign},
  deserialize(s,data){
    const d=data.campaign
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x
    const id=SCENARIOS[d.id]?d.id:'free',C=blank(id)
    C.started=num(d.started);C.accidents=Math.max(0,Math.floor(num(d.accidents)))
    C.seen=(Array.isArray(d.seen)?d.seen:[]).slice(-60).map(v=>Math.floor(num(v)))
    C.rules={noCrises:!!d.rules?.noCrises,omniscient:!!d.rules?.omniscient}
    for(const [k,v] of Object.entries(d.base||{}))C.base[k]=Math.max(0,num(v))
    for(const o of SCENARIOS[id]?.objectives||[]){const v=d.objectives?.[o.id];C.objectives[o.id]={status:['open','met','failed'].includes(v?.status)?v.status:'open',since:v?.since==null?null:num(v.since),day:v?.day==null?null:num(v.day)}}
    const keys=['biodiversity','finance','welfare','trust','habitat','overall','cash','net','visitors']
    C.history=(Array.isArray(d.history)?d.history:[]).slice(-600).map(h=>{const r={day:num(h?.day)};for(const k of keys)r[k]=num(h?.[k]);return r})
    if(d.result&&typeof d.result==='object'){
      const r=d.result
      C.result={day:num(r.day),score:clamp(num(r.score),0,100),grade:'ABCDE'.includes(r.grade)&&r.grade.length===1?r.grade:'E',stars:clamp(Math.floor(num(r.stars)),0,3),met:Math.floor(num(r.met)),of:Math.floor(num(r.of)),why:r.why?String(r.why).slice(0,120):null,
        card:Object.fromEntries(SCORES.map(x=>[x.id,clamp(num(r.card?.[x.id]),0,100)]))}
    }
    s.campaign=C
  }}
Core.extend(plugin)

function setRule(s,key,on){
  if(s.campaign?.id!=='sandbox')return {ok:false,message:'Only the sandbox can change the rules.'}
  s.campaign.rules[key]=!!on
  if(key==='noCrises'&&on)for(const c of s.crises.list)if(c.stage!=='over')X.end(s,c,'Called off.')
  Core.observe(s)
  return {ok:true,message:key==='noCrises'?(on?'Emergencies switched off.':'Emergencies switched on.'):(on?'You now see every animal and every blade of grass.':'Back to what your monitoring can see.')}
}
function status(s){
  const S2=def(s),C=s.campaign
  if(!S2)return null
  return {id:C.id,name:S2.name,brief:S2.brief,story:S2.story,years:S2.years,monthsLeft:S2.years?Math.max(0,S2.years*12-months(s)):null,result:C.result,rules:C.rules,
    objectives:S2.objectives.map(o=>({...o,...C.objectives[o.id],progress:progress(s,o)}))}
}

const api={SCENARIOS,SCORES,METRICS,GRADE_WORDS,scorecard,overall,grade,create,status,evaluate,setRule}
Core.Campaign=api
root.RainwardCampaign=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

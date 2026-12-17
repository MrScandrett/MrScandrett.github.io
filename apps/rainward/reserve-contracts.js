// Phase 5 · Conservation contracts. Sponsors offer work that fits what the
// reserve actually looks like: an advance on signing, the rest after a report is
// verified, partial pay for a near miss, a penalty for failure. Sponsors remember.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const {clamp}=Core

const SPONSORS={
  trust:'Regional Wildlife Conservation Trust',
  govt:'County Wildlife Service',
  uni:'Highland University Ecology Lab',
  rhino:'Rhino Futures Fund',
  photo:'Wild Lens Photographic',
  community:'Shared Lands Partnership',
  relief:'Drought Response Coalition',
  intl:'Global Habitat Fund'}
const MIGRATION_MONTHS=[0,1,7,8]          // November, December, June, July
const beltX=y=>15.6+1.2*Math.sin(y/3.1)    // the farm belt the migrants cross

const totalOf=(s,k)=>s.herds.filter(h=>h.k===k).reduce((t,h)=>t+h.count,0)
const zoneKm2=(s,type)=>s.zones.filter(z=>z.type===type).reduce((t,z)=>t+z.km2,0)
// Each objective: words for the contract card and a 0–1 progress check.
const OBJECTIVES={
  restoreHa:{text:o=>'Restore '+o.n+' hectares of degraded grassland (restoration zone, condition 60%+).',
    progress(s){
      let area=0,cond=0
      for(let i=0;i<Core.N;i++){const f=s.zoneCov.restoration[i];if(f>0){area+=f;cond+=f*(1-s.degr[i])}}
      const ha=area*Core.CELL_KM2*100,avg=area?cond/area:0
      return Math.min(1,ha/this.n)*Math.min(1,avg/.6)
    }},
  corridor:{text:()=>'Establish a continuous, protected migration corridor.',
    progress(s){const r=Core.corridorReport(s);return (r.status==='Connected'?1:r.status==='Pinched'?.4:0)*Math.min(1,r.protectedKm/(r.length*.35))}},
  crossings:{text:o=>'Document '+o.n+' successful herd crossings of the farm belt.',progress(s,c){return Math.min(1,(s.contracts.documented-c.track.documented)/this.n)}},
  restrictVehicles:{text:()=>'Keep vehicles off corridor land during migration months.',progress(s,c){return c.track.violations?0:1},standing:true},
  rangers:{text:o=>'Employ at least '+o.n+' rangers.',progress(s){return Math.min(1,Ops.roleCount(s,'ranger')/this.n)}},
  patrolShare:{text:o=>'Patrol '+Math.round(o.n*100)+'% of the reserve.',progress(s){return Math.min(1,Ops.patrolShare(s)/this.n)}},
  solvent:{text:()=>'Stay solvent every month.',progress(s,c){return c.track.insolvent?0:1},standing:true},
  hasRole:{text:o=>{const role=Ops.ROLES[o.role].name.toLowerCase();return 'Have '+(/^[aeiou]/.test(role)?'an ':'a ')+role+' on staff.'},progress(s){return Ops.roleCount(s,this.role)?1:0}},
  researchZone:{text:o=>'Designate '+o.n+' km² of research zone.',progress(s){return Math.min(1,zoneKm2(s,'research')/this.n)}},
  surveys:{text:o=>'Complete '+o.n+' ecologist field surveys.',progress(s,c){return Math.min(1,c.track.surveys/this.n)}},
  rhinoKept:{text:()=>'Lose no black rhinos.',progress(s,c){return Math.min(1,totalOf(s,4)/c.track.rhinos)},standing:true},
  rhinoGuard:{text:o=>'Keep rhinos inside patrol cover '+Math.round(o.n*100)+'% of days.',progress(s,c){return c.track.days?Math.min(1,c.track.guarded/c.track.days/this.n):0}},
  hide:{text:()=>'Build an observation hide.',progress(s){return (s.tourism?.facilities||[]).some(f=>f.type==='hide')?1:0}},
  rareSightings:{text:o=>'Give visiting photographers '+o.n+' sightings of lions, elephants or rhinos.',progress(s,c){return Math.min(1,((s.tourism?.rareTotal||0)-c.track.rare)/this.n)}},
  communityKm2:{text:o=>'Agree '+o.n+' km² of community land.',progress(s){return Math.min(1,zoneKm2(s,'community')/this.n)}},
  conflicts:{text:o=>'Resolve '+o.n+' crop-raid complaints.',progress(s,c){return Math.min(1,(s.ops.resolved.conflict-c.track.conflicts)/this.n)}},
  trust:{text:o=>'Reach '+o.n+'% community trust.',progress(s){return Math.min(1,s.trust/this.n)}},
  waterPoints:{text:o=>'Run '+o.n+' boreholes inside the reserve.',progress(s){return Math.min(1,s.waterPoints.length/this.n)}},
  noThirst:{text:()=>'Keep herds from dangerous thirst.',progress(s,c){return c.track.days?clamp(1-c.track.thirsty/c.track.days/.25,0,1):1},standing:true},
  reserveKm2:{text:o=>'Grow the reserve to '+o.n+' km².',progress(s){return Math.min(1,Core.reserveArea(s)/this.n)}},
  integrity:{text:o=>'Reach '+o.n+'% habitat integrity.',progress(s){return Math.min(1,Core.scores(s).habitat/this.n)}},
  biodiversity:{text:o=>'Reach '+o.n+'% biodiversity evenness.',progress(s){return Math.min(1,Core.scores(s).biodiversity/this.n)}}}
const objective=(kind,extra={})=>({kind,...extra})
const TEMPLATES=[
  {id:'migration',sponsor:'trust',category:'Habitat rehabilitation',title:'The Southern Migration',award:32000,upfront:10000,days:180,restricted:'restoration',
    brief:'The Trust will fund the reconnection of the plains and the river if you can show herds crossing safely.',
    objectives:()=>[objective('restoreHa',{n:40}),objective('corridor'),objective('crossings',{n:3}),objective('restrictVehicles')]},
  {id:'rangers',sponsor:'govt',category:'Government conservation agreement',title:'Ranger Coverage Agreement',award:18000,upfront:.3,days:120,monthlyReport:true,
    brief:'The County will co-fund protection if patrols cover the reserve and monthly patrol logs arrive on time.',
    objectives:()=>[objective('rangers',{n:5}),objective('patrolShare',{n:.4}),objective('solvent')]},
  {id:'expedition',sponsor:'uni',category:'University research expedition',title:'Grassland Census Expedition',award:14000,upfront:.25,days:90,
    brief:'A university team needs a research zone and an ecologist to run repeat grassland surveys.',
    objectives:()=>[objective('hasRole',{role:'ecologist'}),objective('researchZone',{n:.3}),objective('surveys',{n:2})]},
  {id:'rhino',sponsor:'rhino',category:'Endangered species protection',title:'Black Rhino Guardianship',award:26000,upfront:.25,days:240,conflicts:['photo'],
    brief:'Protect the reserve’s few black rhinos around the clock. Their locations must stay confidential.',
    objectives:()=>[objective('rhinoKept'),objective('rhinoGuard',{n:.6}),objective('hasRole',{role:'vet'})]},
  {id:'photo',sponsor:'photo',category:'Wildlife photography commission',title:'Predators at First Light',award:9000,upfront:.2,days:75,conflicts:['rhino'],
    brief:'A photography company wants guided dawn drives and a hide. Their clients publish exact locations.',
    objectives:()=>[objective('hide'),objective('rareSightings',{n:40}),objective('hasRole',{role:'guide'})]},
  {id:'community',sponsor:'community',category:'Community development agreement',title:'Shared Grazing Pact',award:15000,upfront:.3,days:180,
    brief:'Agree shared land with herders and answer their complaints in person.',
    objectives:()=>[objective('communityKm2',{n:1}),objective('hasRole',{role:'coordinator'}),objective('conflicts',{n:2}),objective('trust',{n:65})]},
  {id:'drought',sponsor:'relief',category:'Emergency drought relief',title:'Water Through the Drought',award:12000,upfront:.5,days:60,when:s=>[6,7,8,9,10].includes(Core.season(s)),
    brief:'Relief money for boreholes, on condition that no herd is left to die of thirst.',
    objectives:()=>[objective('waterPoints',{n:2}),objective('noThirst')]},
  {id:'global',sponsor:'intl',category:'International conservation grant',title:'Landscape Integrity Grant',award:60000,upfront:.2,days:360,when:s=>s.day>150||Core.reserveArea(s)>3,
    brief:'A large international grant for reserves that grow while keeping their habitat whole.',
    objectives:()=>[objective('reserveKm2',{n:10}),objective('integrity',{n:80}),objective('biodiversity',{n:70})]}]
const template=id=>TEMPLATES.find(t=>t.id===id)
const progressOf=(s,c,o)=>{const def=OBJECTIVES[o.kind];return def?def.progress.call(o,s,c):0}
const describe=o=>OBJECTIVES[o.kind]?.text(o)||o.kind
const log=(s,text)=>s.events.unshift({day:s.day,text})
const money=n=>'$'+Math.round(n).toLocaleString('en-US')

function makeOffer(s,t,random){
  const relation=s.contracts.relations[t.sponsor]
  const award=Math.round(t.award*(.8+relation/250)*(.92+random()*.16)/500)*500
  const upfront=t.upfront<1?Math.round(award*t.upfront/500)*500:Math.min(award,t.upfront)
  return {id:s.contracts.nextId++,template:t.id,sponsor:t.sponsor,title:t.title,category:t.category,award,upfront,days:t.days,
    offered:s.day,expires:s.day+45,status:'offer',objectives:t.objectives(),track:{}}
}
function refreshOffers(s,random){
  const C=s.contracts
  C.list=C.list.filter(c=>c.status!=='offer'||c.expires>s.day)
  const busy=new Set(C.list.filter(c=>['offer','active','reporting','verifying'].includes(c.status)).map(c=>c.template))
  const pool=TEMPLATES.filter(t=>!busy.has(t.id)&&(!t.when||t.when(s))&&C.relations[t.sponsor]>15)
  while(C.list.filter(c=>c.status==='offer').length<4&&pool.length){
    const t=pool.splice(Math.floor(random()*pool.length),1)[0]
    C.list.push(makeOffer(s,t,random))
  }
}

const plugin={
  init(s,random){
    s.contracts={nextId:1,list:[],relations:Object.fromEntries(Object.keys(SPONSORS).map(k=>[k,50])),crossings:0,documented:0,history:[],last:{}}
    // The Trust's migration contract is always on the first board.
    s.contracts.list.push(makeOffer(s,template('migration'),random))
    refreshOffers(s,random)
  },
  day(s,random){
    const C=s.contracts,m=Core.season(s)
    // Herd crossings of the farm belt; documented when patrols or protected
    // corridor land are there to witness them.
    for(const h of s.herds){
      if(!Core.SPECIES[h.k].migr)continue
      const side=Math.sign(h.x-beltX(h.y)),last=C.last[h.id]
      if(last&&side&&side!==last){
        C.crossings++
        const i=Core.cellOf({x:beltX(h.y),y:h.y})
        if((s.patrolCov?.[i]||0)>.15||s.zoneCov.corridor[i]>.3||s.zoneCov.research[i]>.3){C.documented++;log(s,Core.SPECIES[h.k].name+' herd crossed the farm belt and rangers documented it.')}
      }
      if(side)C.last[h.id]=side
    }
    const migration=MIGRATION_MONTHS.includes(m)
    for(const c of C.list){
      if(c.status!=='active')continue
      c.track.days++
      if(c.objectives.some(o=>o.kind==='rhinoGuard')){
        const rhinos=s.herds.filter(h=>h.k===4)
        if(rhinos.every(h=>(s.patrolCov?.[Core.cellOf(h)]||0)>.3))c.track.guarded++
      }
      if(c.objectives.some(o=>o.kind==='noThirst')&&s.herds.filter(h=>h.thirst>=.75).length>s.herds.length*.15)c.track.thirsty++
      if(migration&&c.objectives.some(o=>o.kind==='restrictVehicles')&&vehiclesOnCorridor(s)){
        if(!c.track.violations)log(s,'Vehicles used corridor land during the migration. '+SPONSORS[c.sponsor]+' noticed.')
        c.track.violations++
      }
      if(s.day>c.track.deadline)expire(s,c)
    }
    for(const c of C.list)if(c.status==='verifying'&&s.day>=c.track.verifyUntil)pay(s,c)
  },
  month(s,random){
    const C=s.contracts
    for(const c of C.list){
      if(c.status!=='active')continue
      if(s.finance.insolvent)c.track.insolvent++
      if(template(c.template)?.monthlyReport){
        if(Ops.patrolShare(s)<.1){C.relations[c.sponsor]=clamp(C.relations[c.sponsor]-4,0,100);log(s,'No patrol log to send the '+SPONSORS[c.sponsor]+' this month.')}
        else C.relations[c.sponsor]=clamp(C.relations[c.sponsor]+1,0,100)
      }
    }
    refreshOffers(s,random)
  },
  serialize(s,out){out.contracts={...s.contracts,list:s.contracts.list.slice(-30)}},
  deserialize(s,data){
    const d=data.contracts
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x
    const C=s.contracts
    C.nextId=Math.max(1,Math.floor(num(d.nextId,1)));C.crossings=num(d.crossings);C.documented=num(d.documented)
    for(const k in C.relations)C.relations[k]=clamp(num(d.relations?.[k],50),0,100)
    C.last={};for(const k in d.last||{})C.last[k]=Math.sign(num(d.last[k]))
    C.history=(d.history||[]).filter(h=>h&&typeof h.title==='string').slice(-20).map(h=>({title:h.title.slice(0,80),outcome:String(h.outcome).slice(0,20),day:num(h.day),amount:num(h.amount)}))
    C.list=(d.list||[]).filter(c=>template(c?.template)).map(c=>{
      const t=template(c.template),track={}
      for(const k in c.track||{})track[k]=num(c.track[k])
      return {id:num(c.id),template:t.id,sponsor:t.sponsor,title:t.title,category:t.category,award:Math.max(0,num(c.award,t.award)),upfront:Math.max(0,num(c.upfront)),
        days:t.days,offered:num(c.offered),expires:num(c.expires),status:['offer','active','reporting','verifying','paid','partial','failed'].includes(c.status)?c.status:'offer',
        objectives:t.objectives(),track}
    })
  }}
Core.extend(plugin)

function vehiclesOnCorridor(s){
  const lines=s.ops.patrols.filter(p=>p.vehicle!=null&&p.activity>.2).map(p=>p.points).concat((s.tourism?.routes||[]).map(r=>r.points))
  for(const pts of lines){
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.15))
      for(let k=0;k<=steps;k++){
        const p={x:a.x+(b.x-a.x)*k/steps,y:a.y+(b.y-a.y)*k/steps}
        if(s.zoneCov.corridor[Core.cellOf(p)]>.3)return true
      }
    }
  }
  return false
}
function progress(s,c){return c.objectives.map(o=>({text:describe(o),value:progressOf(s,c,o),standing:!!OBJECTIVES[o.kind]?.standing}))}
function complete(s,c){return progress(s,c).every(p=>p.value>=.999)}
function accept(s,id){
  const C=s.contracts,c=C.list.find(x=>x.id===id&&x.status==='offer')
  if(!c)return {ok:false,message:'That offer is no longer open.'}
  const active=C.list.filter(x=>['active','reporting','verifying'].includes(x.status))
  if(active.filter(x=>x.status==='active').length>=3)return {ok:false,message:'You can run three contracts at once. Finish or wait out one first.'}
  const clash=active.find(x=>template(c.template).conflicts?.includes(x.template))
  if(clash)return {ok:false,message:c.title+' conflicts with '+clash.title+': the sponsors’ terms cannot both be met.'}
  const t=template(c.template)
  c.status='active'
  c.track={accepted:s.day,deadline:s.day+c.days,days:0,documented:C.documented,violations:0,insolvent:0,surveys:0,guarded:0,thirsty:0,
    rhinos:Math.max(1,totalOf(s,4)),rare:s.tourism?.rareTotal||0,conflicts:s.ops.resolved.conflict}
  if(c.upfront){
    if(t.restricted){s.finance.restricted.push({name:c.title+' advance',amount:c.upfront,use:t.restricted});Core.book(s,'income','Contract advances',c.upfront)}
    else Core.earn(s,c.upfront,'Contract advances')
  }
  // Competing offers for the same sponsor work are withdrawn.
  C.list=C.list.filter(x=>!(x.status==='offer'&&t.conflicts?.includes(x.template)))
  log(s,'Signed '+c.title+' with the '+SPONSORS[c.sponsor]+'. '+money(c.upfront)+' advance'+(t.restricted?' (restricted to '+t.restricted+')':'')+'.')
  return {ok:true,message:'Signed: '+money(c.upfront)+' now, '+money(c.award-c.upfront)+' after verification. '+c.days+' days.'}
}
function decline(s,id){
  const C=s.contracts,c=C.list.find(x=>x.id===id&&x.status==='offer')
  if(c){C.list=C.list.filter(x=>x!==c);C.relations[c.sponsor]=clamp(C.relations[c.sponsor]-1,0,100)}
}
function submitReport(s,id){
  const c=s.contracts.list.find(x=>x.id===id&&x.status==='active')
  if(!c)return {ok:false,message:'Nothing to report.'}
  if(!complete(s,c))return {ok:false,message:'Not every objective is met yet.'}
  const r=Ops.assignTask(s,{roles:['ecologist','officer'],kind:'report',work:3,ref:String(c.id)})
  if(!r.ok)return {ok:false,message:'Reports are written by an ecologist or conservation officer. '+r.message}
  c.status='reporting'
  return {ok:true,message:r.staff.name+' is writing the final report for '+c.title+'.'}
}
function runSurvey(s,id){
  const c=s.contracts.list.find(x=>x.id===id&&x.status==='active')
  if(!c)return {ok:false,message:'No active survey contract.'}
  const zone=s.zones.find(z=>z.type==='research')
  const to=zone?{x:zone.poly.reduce((t,p)=>t+p.x,0)/zone.poly.length,y:zone.poly.reduce((t,p)=>t+p.y,0)/zone.poly.length}:null
  if(!to)return {ok:false,message:'Draw a research zone first: surveys happen there.'}
  return Ops.assignTask(s,{roles:['ecologist'],kind:'survey',to,work:4,ref:String(c.id)})
}
Ops.onTask('survey',(s,p,t,random)=>{
  const c=s.contracts.list.find(x=>String(x.id)===t.ref)
  if(!c||c.status!=='active')return
  if(random()<t.chance){c.track.surveys++;log(s,p.name+' completed a grassland survey for '+c.title+'.')}
  else log(s,p.name+'’s survey was rained out. Try again.')
  for(const h of s.herds)if(Math.hypot(h.x-t.to.x,h.y-t.to.y)<3){h.seen=s.day;Core.Science?.record(s,h,.15,'survey')}
})
Ops.onTask('report',(s,p,t)=>{
  const c=s.contracts.list.find(x=>String(x.id)===t.ref)
  if(!c||c.status!=='reporting')return
  c.status='verifying';c.track.verifyUntil=s.day+15
  log(s,p.name+' filed the '+c.title+' report. The sponsor will verify it within 15 days.')
})
function pay(s,c){
  const rest=c.award-c.upfront
  Core.earn(s,rest,'Contract awards')
  c.status='paid';s.contracts.relations[c.sponsor]=clamp(s.contracts.relations[c.sponsor]+15,0,100)
  s.contracts.history.push({title:c.title,outcome:'Paid',day:s.day,amount:c.award})
  log(s,SPONSORS[c.sponsor]+' verified '+c.title+' and paid '+money(rest)+'.')
}
function expire(s,c){
  const p=progress(s,c),avg=p.reduce((t,x)=>t+x.value,0)/p.length,C=s.contracts
  if(avg>=.75){
    const part=Math.round((c.award-c.upfront)*.4)
    Core.earn(s,part,'Contract awards')
    c.status='partial';C.relations[c.sponsor]=clamp(C.relations[c.sponsor]-5,0,100)
    C.history.push({title:c.title,outcome:'Partial',day:s.day,amount:c.upfront+part})
    log(s,c.title+' ran out of time at '+Math.round(avg*100)+'%. The sponsor paid '+money(part)+' for the work done.')
  }else{
    const penalty=Math.round(c.upfront*.5)
    s.finance.cash-=penalty;Core.book(s,'expense','Contract penalties',penalty)
    c.status='failed';C.relations[c.sponsor]=clamp(C.relations[c.sponsor]-15,0,100)
    C.history.push({title:c.title,outcome:'Failed',day:s.day,amount:c.upfront-penalty})
    log(s,c.title+' failed at '+Math.round(avg*100)+'%. Half the advance ('+money(penalty)+') must be repaid.')
  }
}

const api={SPONSORS,TEMPLATES,OBJECTIVES,progress,complete,accept,decline,submitReport,runSurvey,describe,beltX,MIGRATION_MONTHS}
Core.Contracts=api
root.RainwardContracts=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

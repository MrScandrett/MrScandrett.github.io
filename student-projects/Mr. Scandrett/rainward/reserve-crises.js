// Phase 9 · Ecological crises and emergency management. Emergencies grow out of
// the simulation (failed rains, dry grass, crowded waterholes, hard-up villages,
// busy safari routes) and build over days. Each starts as a warning that good
// monitoring (patrols, towers, scouts, scientists) spots early, then turns into
// an emergency if nobody acts. One crisis can set off another. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const Tour=Core.Tourism||(typeof require==='function'?require('./reserve-tourism.js'):null)
const Build=Core.Build||(typeof require==='function'?require('./reserve-build.js'):null)
const Pol=Core.Politics||(typeof require==='function'?require('./reserve-politics.js'):null)
const {WORLD,N,CAMP,clamp}=Core
const C=WORLD.cols
const RAINY=[0,1,4,5,6]                       // Nov–Dec short rains, Mar–May long rains
const log=(s,text)=>s.events.unshift({day:s.day,text})
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const k=s=>Core.DIFFICULTY[s.difficulty].cost
const risk=s=>Core.DIFFICULTY[s.difficulty].risk
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const place=(s,p)=>{const v=Core.nearestVillage(s.region,p);return near(v,p)<3?'near '+v.name:near(p,CAMP).toFixed(1)+' km '+(p.y<CAMP.y?'north':'south')+(p.x<CAMP.x?'west':'east')+' of camp'}
const herdName=h=>Core.SPECIES[h.k].name.toLowerCase()
function cull(h,share,min,random=Math.random){
  const exact=h.count*share
  const loss=Math.max(min??0,Math.floor(exact)+(random()<(exact%1)?1:0))
  h.count=Math.max(h.k===4?1:2,h.count-loss)
  return loss
}

// ---------- Crisis types ----------
// start: may create a crisis; step: daily development; responses: what the director can do.
const TYPES={
  drought:{name:'Prolonged drought',icon:'☀',
    step(s,c,random){
      const m=Core.season(s)
      if(c.stage==='warning'){
        if(s.day-c.day===10)sign(s,c,'Rain gauges at camp have caught '+Math.round(c.data.mod*100)+'% of a normal season.')
        if(s.day-c.day===25)sign(s,c,'Seasonal pools are not filling and the grass has not greened.')
        if(!RAINY.includes(m))activate(s,c,'The rains have failed. Seasonal water is gone and the grass will not recover until the next rains.')
        return
      }
      // Boreholes run dry unless storage tanks or water trucks keep them going.
      let changed=false
      for(const w of s.waterPoints){
        const kept=c.done.truck==='done'||Build.near(s,'tank',w,6)
        const off=kept?(w.off==='drought'?null:w.off):(w.off||'drought')
        if(off!==w.off){off?w.off=off:delete w.off;changed=true}
      }
      if(changed)Core.recompute(s)
      if(c.done.truck==='done'){const bill=Math.round(220*k(s));s.finance.cash-=bill;Core.book(s,'expense','Water trucking',bill)}
      for(const h of s.herds)if(h.thirst>=.75&&Core.SPECIES[h.k].diet!=='predator')cull(h,.0008,0,random)
      // Only the start of a good rainy season breaks it.
      if((m===0||m===4)&&s.day%30===1&&s.crises.climate.mod>=.8)end(s,c,'Good rains have broken the drought.')
    },
    responses:{
      truck:{name:'Truck water to the boreholes',cost:0,does:'$220 a day keeps every borehole pumping while the drought lasts.',run:s=>({ok:true,message:'Water trucks booked for as long as the drought lasts.'})},
      graze:{name:'Ask herders to keep cattle out',cost:0,does:'Restricts livestock grazing: grass lasts longer, but neighbours lose pasture.',run:s=>{Core.setGrazing(s,'restricted');return {ok:true,message:'Grazing restricted for the drought.'}}},
      relief:{name:'Appeal for drought relief',cost:0,does:'A one-off grant from relief agencies, if your neighbours back the appeal.',
        need:(s,c)=>c.stage!=='active'?'Agencies only respond once the drought has set in.':s.trust<45?'Relief agencies want the villages to back the appeal (trust 45%+).':'',
        run:s=>{const grant=Math.round(9000*Core.DIFFICULTY[s.difficulty].income);Core.earn(s,grant,'Drought relief');return {ok:true,message:'Relief agencies sent '+money(grant)+'.'}}}}},

  flood:{name:'Flash flood',icon:'≋',
    step(s,c,random){
      if(c.stage==='warning'){
        if(s.day-c.day>=2)activate(s,c,'Flash flood on the '+c.data.river+' '+place(s,c)+'.',()=>floodHits(s,c,random))
        return
      }
      if(s.day-c.data.hit>=3)end(s,c,'The flood has gone down. Mud and debris remain.')
    },
    responses:{
      secure:{name:'Sandbag and secure buildings',cost:1500,stage:'warning',does:'Halves damage to buildings, roads and bridges in the flood zone.',run:()=>({ok:true,message:'Crews are sandbagging and moving gear to high ground.'})},
      evacuate:{name:'Close riverside camps',cost:0,stage:'warning',does:'Moves visitors away from the river. Loses a few bookings, avoids casualties.',run:()=>({ok:true,message:'Riverside camps closed until the water drops.'})}}},

  fire:{name:'Wildfire',icon:'🔥',
    step(s,c,random){spreadFire(s,c,random)},
    responses:{
      crew:{name:'Send a fire crew',roles:['ranger','officer'],work:3,does:'Rangers beat out the fire’s edge where they stand and slow its spread.',kind:'fire'},
      firebreak:{name:'Cut firebreaks ahead of it',cost:2500,does:'A grader clears breaks downwind: the fire spreads much more slowly.',run:()=>({ok:true,message:'Firebreaks graded downwind.'})},
      aerial:{name:'Call aerial firefighting',cost:9000,does:'Water bombers put out most of the burning front at once.',
        run:(s,c)=>{c.data.burning=c.data.burning.filter((_,i)=>i%10<3);return {ok:true,message:'Water bombers knocked down most of the fire.'}}}}},

  disease:{name:'Wildlife disease outbreak',icon:'☣',
    step(s,c,random){stepDisease(s,c,random)},
    responses:{
      diagnose:{name:'Diagnose the cause',roles:['vet','ecologist'],work:2,kind:'diagnose',does:'Samples to find what is killing them. A laboratory makes it instant. Needed before vaccinating.',
        instant:s=>Build.working(s,'lab').length>0},
      vaccinate:{name:'Vaccinate the herds',roles:['vet'],work:3,cost:0,kind:'vaccinate',does:'Vets treat the sick herds and protect the ones around them. $350 a herd.',
        need:(s,c)=>c.done.diagnose!=='done'?'Diagnose the outbreak first.':''},
      carcasses:{name:'Burn the carcasses',roles:['ranger','officer'],work:2,cost:1200,kind:'carcasses',does:'Removes the source of infection: spread slows by two thirds.'}}},

  poaching:{name:'Organised poaching',icon:'⌖',
    step(s,c){
      const i=Core.cellOf(c),guard=s.patrolCov?.[i]||0
      if(c.stage==='warning'){
        if(s.day-c.day===8)sign(s,c,'Gunshots heard at night '+place(s,c)+'.')
        if(s.day-c.day>=20)activate(s,c,'A poaching gang is working '+place(s,c)+', after '+(c.data.target===4?'rhino horn':'ivory')+'.')
        return
      }
      const v=Pol.villageOf(s,c.data.village)
      if(v?.programs.includes('scouts')){end(s,c,'Community scouts from '+c.data.village+' turned the gang in.');return}
      if((s.day-c.data.active)%5===0){
        if(guard>.4){if(!c.data.held)sign(s,c,'Night patrols around the hotspot are keeping the gang away.');c.data.held=true;return}
        const h=s.herds.filter(x=>x.k===c.data.target||x.k===3).sort((a,b)=>near(a,c)-near(b,c))[0]
        if(h){const n=cull(h,0,h.k===4?1:2);(s.poachedKills??={})[h.id]=(s.poachedKills[h.id]||0)+n;log(s,'Poachers killed '+n+' '+herdName(h)+' '+place(s,c)+'.')}
        c.data.held=false
      }
      if(s.day-c.data.active>120)end(s,c,'The gang has moved on, for now.')
    },
    responses:{
      investigate:{name:'Investigate and arrest',roles:['officer'],work:6,kind:'investigate',does:'A conservation officer follows the trail to the buyers. Breaks the gang if it succeeds.'},
      scouts:{name:'Start community scouts',cost:0,does:'Paid scouts in the village the gang works from. Needs a community coordinator.',
        run:(s,c)=>Pol.startProgram(s,c.data.village,'scouts')}}},

  invasive:{name:'Invasive plant spread',icon:'✿',
    step(s,c){
      const mean=invasiveMean(s)
      if(c.stage==='warning'&&mean>.3&&s.day-c.day>=20)activate(s,c,'Invasive thicket is taking over the reserve’s grassland.')
      if(c.stage==='active')for(let i=0;i<N;i++)if(s.reserveCov[i]>0&&s.invasive[i]>.1)s.invasive[i]=Math.min(1,s.invasive[i]+.0006)
      if(mean<.15)end(s,c,'Invasive plants are back under control.')
    },
    responses:{
      campaign:{name:'Clearing campaign',roles:['ecologist','ranger'],work:6,kind:'clearing',does:'Crews pull and spray across the reserve: invasive cover falls by a third. Costs $2,500 per km² (up to $15,000).'},
      biocontrol:{name:'Release biological control',cost:12000,does:'Host-specific insects that feed on the weed. Slow, but permanent. Needs a laboratory.',
        need:s=>Build.working(s,'lab').length?'':'Needs a research laboratory to rear and test the insects.',
        run:s=>{s.crises.biocontrol=true;return {ok:true,message:'Biocontrol insects released. Expect results over months.'}}}}},

  contamination:{name:'Water contamination',icon:'⚗',
    step(s,c,random){
      if(c.stage==='warning'){
        if(s.day-c.day>=5)activate(s,c,'The water '+place(s,c)+' is contaminated. Animals drinking it are falling sick.')
        return
      }
      if(c.done.cleanup==='done'&&s.day>=c.data.clean){end(s,c,'The water '+place(s,c)+' is clean again.');return}
      for(const h of s.herds)if(!c.data.fenced&&near(h,c)<1.2)cull(h,.0025,0,random)
      if(s.day-c.data.active>60)end(s,c,'The contamination has washed through, leaving dead animals behind.')
    },
    responses:{
      test:{name:'Test the water',roles:['ecologist'],work:2,kind:'test',does:'Finds the cause. A laboratory makes it instant. Needed before a clean-up.',instant:s=>Build.working(s,'lab').length>0},
      fence:{name:'Fence off the source',cost:800,does:'Keeps animals from drinking at the source (the borehole stops serving herds).',
        run:(s,c)=>{c.data.fenced=true;const w=s.waterPoints.find(w=>near(w,c)<.3);if(w){w.off='contaminated';Core.recompute(s)}return {ok:true,message:'Source fenced off.'}}},
      cleanup:{name:'Clean up the source',cost:6000,does:'Removes the pollution. Clean water in about a week.',need:(s,c)=>c.done.test!=='done'?'Test the water first: you need to know what you are cleaning up.':'',
        run:(s,c)=>{c.data.clean=s.day+7;return {ok:true,message:'Clean-up under way: about a week.'}}},
      negotiate:{name:'Agree a runoff plan with farmers',roles:['coordinator'],work:3,kind:'runoff',does:'Farmers upstream change how they spray. Stops farm runoff happening again.',
        need:(s,c)=>c.done.test!=='done'?'Test the water first.':c.data.cause!=='runoff'?'This contamination is not from farms.':''}}},

  conflict:{name:'Human–wildlife conflict',icon:'☹',
    step(s,c){
      const v=Pol.villageOf(s,c.data.village)
      if(c.stage==='warning'){
        if(s.day-c.day===7)sign(s,c,'Young men in '+c.data.village+' are buying cattle poison.')
        if(s.day-c.day>=15)activate(s,c,c.data.village+' has turned on the wildlife.',()=>{
          for(const h of s.herds)if(Core.SPECIES[h.k].diet==='predator'&&near(h,v)<7){const n=cull(h,.15,1);log(s,n+' '+herdName(h)+' were poisoned near '+v.name+'.')}
          v.trust=clamp(v.trust-10,0,100)
        })
        return
      }
      if(s.day-c.data.active>30)end(s,c,'Tempers have cooled in '+c.data.village+'.')
    },
    responses:{
      meeting:{name:'Hold a village meeting',roles:['coordinator','officer'],work:2,kind:'meeting',does:'Listen and agree on action. Calms the village if it goes well.'},
      compensate:{name:'Pay outstanding losses',cost:0,does:'Pays everything the village has lost to wildlife and not been paid for.',
        run:(s,c)=>{const v=Pol.villageOf(s,c.data.village),owed=Math.max(0,v.losses-v.paid);if(!Core.spend(s,owed,'Wildlife damage compensation'))return {ok:false,message:'You owe '+money(owed)+'.'};v.paid=v.losses;v.tolerance=clamp(v.tolerance+10,0,100);return {ok:true,message:'Paid '+money(owed)+' to '+v.name+'.'}}},
      bomas:{name:'Build predator-proof bomas',cost:0,does:'Fenced enclosures: far fewer raids from here on.',run:(s,c)=>Pol.startProgram(s,c.data.village,'boma')}}},

  accident:{name:'Tourism safety',icon:'⚠',
    step(s,c,random){
      if(c.stage==='warning'){
        if(s.day-c.day>=20){
          const T=s.tourism
          if(Tour.busy(s)>.8&&Ops.roleCount(s,'guide')<Math.ceil(T.expected/15)){
            activate(s,c,'A safari vehicle was charged by an elephant on a crowded sighting. Two visitors were hurt.',()=>{
              const bill=Math.round(8000*k(s));s.finance.cash-=bill;Core.book(s,'expense','Incident & insurance',bill)
              T.reputation=clamp(T.reputation-15,0,100);c.data.until=s.day+60
            })
          }else end(s,c,'The crowding on the safari routes has eased.')
        }
        return
      }
      if(s.day>=c.data.until)end(s,c,'Bookings have recovered after the accident.')
    },
    responses:{
      rules:{name:'Enforce viewing rules',cost:0,stage:'warning',does:'Guides limit vehicles at each sighting. Needs at least one guide; cuts capacity by a fifth.',
        need:s=>Ops.roleCount(s,'guide')?'':'You need a tour guide to enforce the rules.',
        run:(s,c)=>{Tour.set(s,'capacity',Math.round(s.tourism.capacity*.8));end(s,c,'Viewing rules in force: no more crowded sightings.');return {ok:true,message:'Viewing rules in force.'}}},
      cap:{name:'Halve daily capacity',cost:0,stage:'warning',does:'Fewer visitors, no crowding.',
        run:(s,c)=>{Tour.set(s,'capacity',Math.round(s.tourism.capacity*.5));end(s,c,'Capacity halved; the routes are quiet again.');return {ok:true,message:'Daily capacity halved.'}}}}}}

// ---------- Lifecycle ----------
function create(s,type,p,data={},text){
  if(s.campaign?.rules?.noCrises)return null                          // sandbox switch (Phase 13)
  if(s.crises.list.some(c=>c.type===type&&c.stage!=='over'&&(type!=='fire'&&type!=='contamination'||near(c,p)<3)))return null
  const c={id:s.crises.nextId++,type,stage:'warning',detected:false,day:s.day,x:+p.x.toFixed(3),y:+p.y.toFixed(3),signs:[],done:{},data}
  s.crises.list.unshift(c)
  c.signs.push({day:s.day,text})
  return c
}
function sign(s,c,text){c.signs.push({day:s.day,text});if(c.detected)log(s,text)}
function activate(s,c,text,effect){
  c.stage='active';c.data.active=s.day
  if(!c.detected)c.missed=true
  c.detected=true
  log(s,'⚠ '+text)
  c.signs.push({day:s.day,text})
  effect?.()
}
function end(s,c,text){
  if(c.stage==='over')return
  c.stage='over';c.ended=s.day
  c.signs.push({day:s.day,text})
  if(c.detected)log(s,text)
  if(c.type==='drought'||c.type==='contamination'){
    let changed=false
    for(const w of s.waterPoints)if(w.off&&(c.type==='drought'?w.off==='drought':near(w,c)<.3)){delete w.off;changed=true}
    if(changed)Core.recompute(s)
  }
}
const watchers=[]
// How likely monitoring is to notice a warning today.
function watch(s,c){
  const i=Core.cellOf(c)
  let p=.04+(s.patrolCov?.[i]||0)*.35+(s.researchBonus||0)*1.5
  if(Build.near(s,'tower',c,4))p+=.35
  const v=Core.nearestVillage(s.region,c),pv=Pol.villageOf(s,v.name)
  if(pv?.programs.includes('scouts')&&near(v,c)<8)p+=.3
  if(c.type==='drought'&&!Core.Science)p+=.25                          // the camp rain gauge
  for(const w of watchers)p+=w(s,c)||0                                 // monitoring equipment (Phase 10)
  if((c.type==='invasive'||c.type==='contamination')&&Ops.roleCount(s,'ecologist'))p+=.2
  if(c.type==='disease'&&Ops.roleCount(s,'vet'))p+=.2
  if(c.type==='conflict'&&Ops.roleCount(s,'coordinator'))p+=.4
  if(c.type==='accident')p+=.3                                         // reviews are public
  return Math.min(.95,p)
}

// ---------- Climate ----------
function climate(s,random){
  const m=Core.season(s),day=s.day%30
  const W=s.crises.climate
  if(day!==1)return
  if(m===0||m===4){
    if(s.day===1&&s.crises.list.some(c=>c.type==='drought'&&c.stage==='active')){s.rainMod=W.mod;return}
    // Long-term climate (Phase 11) shifts the odds and the average season.
    const L=s.longClimate||{trend:1,dry:1}
    const r=random(),drought=.14*risk(s)*L.dry,wet=.16/L.dry
    W.mod=(r<drought?.3+random()*.25:r<drought+wet?1.35+random()*.4:.8+random()*.4)*L.trend
    W.season=m===0?'short rains':'long rains'
    if(W.mod<.6){
      const c=create(s,'drought',CAMP,{mod:W.mod},'The '+W.season+' are late.')
      if(c)c.data.mod=W.mod
    }
  }
  s.rainMod=RAINY.includes(m)?W.mod:1
  // A failed season keeps the land dry into the next dry months as well.
  if(!RAINY.includes(m)&&s.crises.list.some(c=>c.type==='drought'&&c.stage!=='over'))s.rainMod=.4
}

// ---------- Fire ----------
function fuel(s,i){return s.region.landuse[i]===2||s.region.wetland[i]?0:s.grass[i]*(1-s.burnt[i])}
function ignite(s,random){
  const dry=Core.isDry(Core.season(s))||(s.rainMod??1)<.5
  if(!dry||random()>.008*risk(s))return
  let best=-1,score=0
  for(let n=0;n<40;n++){
    const p={x:clamp(CAMP.x+(random()-.5)*16,.5,WORLD.w-.5),y:clamp(CAMP.y+(random()-.5)*12,.5,WORLD.h-.5)},i=Core.cellOf(p)
    const v=fuel(s,i)*(.5+random())
    if(v>score){score=v;best=i}
  }
  if(best<0||fuel(s,best)<.35)return
  const p=Core.cellCenter(best)
  const farm=s.region.landuse[best]===1||Core.nearestVillage(s.region,p)&&near(Core.nearestVillage(s.region,p),p)<4
  const c=create(s,'fire',p,{burning:[best],burnt:0,wind:random()*Math.PI*2},farm?'Smoke rising '+place(s,p)+': a farm burn may have got away.':'Smoke rising '+place(s,p)+' after a dry lightning storm.')
  if(c)c.data.burning=[best]
}
function spreadFire(s,c,random){
  const d=c.data
  if(!d.burning.length){end(s,c,'The fire is out. '+(d.burnt*Core.CELL_KM2).toFixed(1)+' km² burned.');return}
  if(c.stage==='warning'&&d.burning.length+d.burnt>6)activate(s,c,'Wildfire '+place(s,c)+' is spreading.')
  const activeCrews=s.ops.staff.filter(p=>p.task?.kind==='fire'&&p.task.phase==='work'&&p.task.ref===String(c.id))
  for(const p of activeCrews){
    const target=d.burning.map(i=>Core.cellCenter(i)).sort((a,b)=>near(a,p.task.to)-near(b,p.task.to))[0]
    if(target)p.task.to={x:target.x,y:target.y}
  }
  const crews=activeCrews.map(p=>p.task.to)
  const wet=Core.RAIN[Core.season(s)]*(s.rainMod??1)
  const suppress=(c.done.firebreak==='done'?.45:1)*(wet>.3?.3:1)
  const next=new Set(),wx=Math.cos(d.wind),wy=Math.sin(d.wind)
  let damaged=false
  for(const i of d.burning){
    const cc=i%C,r=(i/C)|0,p=Core.cellCenter(i)
    // Crews put out the fire near where they stand.
    if(crews.some(q=>near(q,p)<1.2))continue
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=cc+dc,y=r+dr
      if(x<0||y<0||x>=C||y>=WORLD.rows)continue
      const j=y*C+x
      if(next.has(j)||d.burning.includes(j))continue
      const f=fuel(s,j)
      if(f<.2)continue
      const wind=1+.8*(dc*wx+dr*wy)
      if(random()<f*.62*wind*suppress)next.add(j)
    }
    // Burned ground: grass gone, scrub scorched, a green flush follows the rain.
    s.grass[i]=.03;s.wood[i]*=.7;s.burnt[i]=1;s.invasive[i]*=.6;s.degr[i]=Math.min(1,s.degr[i]+.02)
    d.burnt++
    if(s.region.landuse[i]===1){
      const v=Pol.villageOf(s,Core.nearestVillage(s.region,p).name),bill=Math.round(300*k(s))
      s.finance.cash-=bill;Core.book(s,'expense','Fire damage compensation',bill)
      if(v){v.trust=clamp(v.trust-1.5,0,100);v.tolerance=clamp(v.tolerance-.5,0,100)}
    }
    for(const st of s.build.structures)if(near(st,p)<.2){const was=st.condition>=30;st.condition=Math.max(0,st.condition-50);if(was&&st.condition<30)damaged=true}
    for(const f2 of s.tourism.facilities)if(near(f2,p)<.2&&!f2.damaged){f2.damaged=true;const bill=Math.round(3000*k(s));s.finance.cash-=bill;Core.book(s,'expense','Fire damage',bill);log(s,'Fire damaged a '+Tour.FACILITIES[f2.type].name.toLowerCase()+'.')}
    for(const h of s.herds)if(near(h,p)<.25){cull(h,.01,0,random);if(random()<.08)Ops.spawn(s,'injury',{x:h.x,y:h.y},h.id)}
  }
  if(damaged)Core.recompute(s)
  d.burning=[...next].slice(0,400)
  if(d.burning.length){
    let sx=0,sy=0
    for(const i of d.burning){const p=Core.cellCenter(i);sx+=p.x;sy+=p.y}
    c.x=+(sx/d.burning.length).toFixed(3);c.y=+(sy/d.burning.length).toFixed(3)
  }
  if(random()<.1)d.wind+=(random()-.5)
}

// ---------- Disease ----------
function seedDisease(s,random){
  const dry=Core.isDry(Core.season(s))||(s.rainMod??1)<.6
  if(!dry)return
  const grazers=s.herds.filter(h=>Core.SPECIES[h.k].diet!=='predator')
  // Herds packed round the last water are where an outbreak starts.
  const crowded=grazers.filter(h=>s.dryWater[Core.cellOf(h)]<1&&grazers.filter(x=>near(x,h)<1).length>=3)
  if(!crowded.length||random()>.12*risk(s)*Math.min(2,crowded.length/3))return
  const h=crowded[Math.floor(random()*crowded.length)]
  const c=create(s,'disease',h,{infected:[h.id],immune:[]},'A ranger found dead '+herdName(h)+' '+place(s,h)+'. No wounds.')
  if(c)c.data.infected=[h.id]
}
function stepDisease(s,c,random){
  const d=c.data,infected=s.herds.filter(h=>d.infected.includes(h.id))
  if(c.stage==='warning'&&(infected.length>=3||s.day-c.day>=10))activate(s,c,'An anthrax outbreak is spreading among herds '+place(s,c)+'.')
  const slow=c.done.carcasses==='done'?.3:1
  for(const h of infected){
    cull(h,.0018,0,random)
    if(random()<.02){d.infected=d.infected.filter(id=>id!==h.id);d.immune.push(h.id)}
    for(const o of s.herds)if(Core.SPECIES[o.k].diet!=='predator'&&!d.infected.includes(o.id)&&!d.immune.includes(o.id)&&near(o,h)<1.2&&random()<.04*slow){
      d.infected.push(o.id)
      if(c.detected)sign(s,c,'The outbreak has reached a '+herdName(o)+' herd.')
    }
  }
  if(infected.length){const lead=infected[0];c.x=+lead.x.toFixed(3);c.y=+lead.y.toFixed(3)}
  if(!d.infected.length)end(s,c,'The outbreak is over. '+d.immune.length+' herds came through it.')
}

// ---------- Monthly triggers ----------
function invasiveMean(s){let a=0,t=0;for(let i=0;i<N;i++)if(s.reserveCov[i]>0){a+=s.reserveCov[i];t+=s.reserveCov[i]*s.invasive[i]}return a?t/a:0}
function monthly(s,random){
  const P=s.politics,T=s.tourism
  // Poaching gangs come from villages under pressure when patrols are thin.
  for(const v of P.villages){
    if(v.pressure>.55&&v.tolerance<45&&Ops.patrolShare(s)<.35&&random()<.3*risk(s)){
      let best=null,d=Infinity
      for(let i=0;i<N;i+=3)if(s.reserveCov[i]>.3){const p=Core.cellCenter(i),dv=near(p,v);if(dv<d){d=dv;best=p}}
      if(best)create(s,'poaching',best,{village:v.name,target:random()<.5?4:3},'More snares than usual are turning up '+place(s,best)+'.')
      break
    }
  }
  const mean=invasiveMean(s)
  if(mean>.22)create(s,'invasive',CAMP,{},'Invasive seedlings are spreading along roads and disturbed ground ('+Math.round(mean*100)+'% cover).')
  for(const v of P.villages)if(v.tolerance<32&&v.losses-v.paid>2000)create(s,'conflict',v,{village:v.name},'Angry meeting in '+v.name+': elders say the elephants must go.')
  if(T.last&&T.last.crowd>.9&&Ops.roleCount(s,'guide')<Math.ceil(T.expected/15))
    create(s,'accident',T.routes[0]?.points[0]||CAMP,{},'Reviewers mention vehicles crowding round elephants.')
  // Farm sprays wash into the river in the rains when crop prices are high.
  const m=Core.season(s)
  if(RAINY.includes(m)&&P.market>1.2&&!s.crises.runoffDeal&&random()<.25){
    const v=P.villages.filter(v=>v.livelihood==='farming')[0]
    if(v){const p=nearestRiver(s,v);create(s,'contamination',p,{cause:'runoff'},'Dead fish washing up '+place(s,p)+'.')}
  }
}
function nearestRiver(s,p){
  let best=null,d=Infinity
  for(const r of s.region.rivers)for(const q of r.points){const dq=near(q,p);if(dq<d){d=dq;best=q}}
  return {x:best.x,y:best.y}
}
function floodHits(s,c,random){
  const d=c.data,half=c.done.secure==='done'?.5:1
  d.hit=s.day
  const inZone=p=>near(p,c)<5&&Ops.lineDist(p,d.points)<.7
  let damaged=false
  for(const st of s.build.structures)if(inZone(st)){const was=st.condition>=30;st.condition=Math.max(0,st.condition-45*half);if(was&&st.condition<30)damaged=true}
  for(const r of s.build.roads){
    for(const b of r.bridges)if(near(b,c)<5){const was=b.condition>=30;b.condition=Math.max(0,b.condition-60*half);if(was&&b.condition<30)damaged=true;if(b.condition<30)log(s,'The flood damaged the bridge over the '+b.river+'.')}
    if(r.points.some(inZone)){const was=r.condition>=30;r.condition=Math.max(0,r.condition-25*half);if(was&&r.condition<30)damaged=true}
  }
  if(damaged)Core.recompute(s)
  for(const f of s.tourism.facilities)if(inZone(f)){
    if(c.done.evacuate!=='done'){s.tourism.reputation=clamp(s.tourism.reputation-10,0,100);log(s,'Visitors at a riverside '+Tour.FACILITIES[f.type].name.toLowerCase()+' had to be rescued.')}
    if(!f.damaged){f.damaged=true;const bill=Math.round(2000*k(s));s.finance.cash-=bill;Core.book(s,'expense','Flood damage',bill)}
  }
  for(const h of s.herds)if(inZone(h)){cull(h,.02,0,random);if(random()<.3)Ops.spawn(s,'injury',{x:h.x,y:h.y},h.id)}
  for(let i=0;i<N;i++){const p=Core.cellCenter(i);if(near(p,c)<5&&s.dryWater[i]<.7)s.degr[i]=Math.min(1,s.degr[i]+.05)}
  if(random()<.5){
    const p=Ops.pointAlong(d.points,Math.min(1,.6+random()*.3))
    create(s,'contamination',p,{cause:'flood'},'Floodwater has washed latrines and fuel into the river '+place(s,p)+'.')
  }
}
function maybeFlood(s,random){
  const m=Core.season(s)
  if(!RAINY.includes(m)||(s.rainMod??1)<1.25||random()>.03)return
  const main=s.region.rivers[0],pts=main.points.filter(p=>near(p,CAMP)<9)
  if(!pts.length)return
  const at=pts[Math.floor(random()*pts.length)]
  const seg=main.points.filter(p=>near(p,at)<5.5)
  create(s,'flood',at,{river:main.name,points:seg},'Thunderheads are stacking over the Kito Escarpment. The '+main.name+' is rising.')
}

const plugin={
  init(s){s.crises={nextId:1,list:[],climate:{mod:1,season:'short rains'},biocontrol:false,runoffDeal:false};s.rainMod=1},
  day(s,random){
    climate(s,random)
    ignite(s,random)
    maybeFlood(s,random)
    if(s.tourism.waste>60&&random()<.01){
      const f=s.tourism.facilities[0]
      if(f)create(s,'contamination',nearestRiver(s,f),{cause:'waste'},'A green scum is spreading in the water below the visitor camps.')
    }
    if(s.crises.biocontrol)for(let i=0;i<N;i++)if(s.invasive[i]>0)s.invasive[i]*=.9993
    for(const c of s.crises.list){
      if(c.stage==='over')continue
      if(c.stage==='warning'&&!c.detected&&random()<watch(s,c)){
        c.detected=true;c.spotted=s.day
        log(s,'⚠ Warning: '+c.signs.map(x=>x.text).join(' '))
      }
      TYPES[c.type].step(s,c,random)
    }
    s.crises.list=s.crises.list.filter(c=>c.stage!=='over'||s.day-c.ended<90).slice(0,30)
  },
  month(s,random){seedDisease(s,random);monthly(s,random)},
  serialize(s,out){out.crises=s.crises;out.rainMod=s.rainMod},
  deserialize(s,data){
    const d=data.crises
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x,X=s.crises
    X.nextId=Math.max(1,Math.floor(num(d.nextId,1)))
    X.climate={mod:clamp(num(d.climate?.mod,1),.2,2),season:d.climate?.season==='long rains'?'long rains':'short rains'}
    X.biocontrol=!!d.biocontrol;X.runoffDeal=!!d.runoffDeal
    s.rainMod=clamp(num(data.rainMod,1),.2,2)
    const ids=a=>Array.isArray(a)?a.map(x=>Math.floor(num(x))).slice(0,400):[]
    X.list=(d.list||[]).filter(c=>TYPES[c?.type]).slice(0,30).map(c=>{
      const data={}
      for(const [key,v] of Object.entries(c.data||{})){
        if(key==='burning'||key==='infected'||key==='immune')data[key]=ids(v)
        else if(key==='points')data[key]=Ops.cleanLine(v)
        else if(typeof v==='number'||typeof v==='boolean')data[key]=v
        else if(typeof v==='string')data[key]=v.slice(0,40)
      }
      const done={}
      for(const key in c.done||{})if(TYPES[c.type].responses[key])done[key]=c.done[key]==='done'?'done':'pending'
      return {id:num(c.id),type:c.type,stage:['warning','active','over'].includes(c.stage)?c.stage:'over',detected:!!c.detected,missed:!!c.missed,day:num(c.day),
        ended:c.ended==null?undefined:num(c.ended),spotted:c.spotted==null?undefined:num(c.spotted),x:clamp(num(c.x),0,WORLD.w),y:clamp(num(c.y),0,WORLD.h),
        signs:(c.signs||[]).slice(-12).map(x=>({day:num(x?.day),text:String(x?.text||'').slice(0,200)})),done,data}
    })
  }}
Core.extend(plugin)

// Closures and bad press keep visitors away for a while.
Tour.modifiers.push(s=>{
  let demand=1
  for(const c of s.crises?.list||[]){
    if(c.type==='flood'&&c.stage!=='warning'&&s.day-c.data.hit<20)demand*=.6
    if(c.type==='conflict'&&c.stage==='active')demand*=.7
    if(c.type==='accident'&&c.stage==='active')demand*=.6
    if(c.type==='fire'&&c.stage==='active')demand*=.8
  }
  return demand<1?{demand}:null
})

// ---------- Responses ----------
function options(s,c){
  return Object.entries(TYPES[c.type].responses).map(([key,r])=>{
    const cost=Math.round((r.cost||0)*k(s))
    const reason=c.stage==='over'?'Over.':c.done[key]?(c.done[key]==='done'?'Done.':'Under way.'):(r.stage&&r.stage!==c.stage)?'Too late for this.':r.need?.(s,c)||''
    return {key,name:r.name,does:r.does,cost,roles:r.roles,ok:!reason,reason}
  })
}
function respond(s,id,key){
  const c=s.crises.list.find(x=>x.id===id),r=c&&TYPES[c.type].responses[key]
  if(!r)return {ok:false,message:'Nothing to do.'}
  const opt=options(s,c).find(o=>o.key===key)
  if(!opt.ok)return {ok:false,message:opt.reason}
  if(opt.cost&&Core.available(s)<opt.cost)return {ok:false,message:r.name+' costs '+money(opt.cost)+'.'}
  if(r.roles&&!(r.instant?.(s))){
    const res=Ops.assignTask(s,{roles:r.roles,kind:r.kind,to:{x:c.x,y:c.y},work:r.work,ref:String(c.id)})
    if(!res.ok)return res
    if(opt.cost)Core.spend(s,opt.cost,'Emergency response')
    c.done[key]='pending'
    return res
  }
  if(opt.cost&&!Core.spend(s,opt.cost,'Emergency response'))return {ok:false,message:r.name+' costs '+money(opt.cost)+'.'}
  if(r.roles){c.done[key]='pending';taskDone(s,null,{kind:r.kind,ref:String(c.id),chance:1},()=>0);return {ok:true,message:r.name+': the laboratory had the answer within hours.'}}
  const res=r.run?r.run(s,c):{ok:true,message:r.name+'.'}
  if(res.ok)c.done[key]='done'
  return res
}
const KINDS={diagnose:'diagnose',vaccinate:'vaccinate',carcasses:'carcasses',investigate:'investigate',clearing:'campaign',test:'test',runoff:'negotiate',meeting:'meeting',fire:'crew'}
function taskDone(s,p,t,random){
  const c=s.crises.list.find(x=>String(x.id)===t.ref)
  if(!c)return
  const key=KINDS[t.kind],who=p?p.name:'The team'
  if(!c.done[key])c.done[key]='pending'
  const ok=random()<t.chance
  if(c.stage==='over'&&t.kind!=='clearing'){c.done[key]='done';return}
  switch(t.kind){
    case 'fire':c.done[key]=undefined;sign(s,c,who+'’s crew is back from the fire line.');return
    case 'diagnose':c.done[key]='done';sign(s,c,'Lab results: anthrax. It spreads through carcasses and contaminated soil at waterholes.');return
    case 'vaccinate':{
      const d=c.data,n=d.infected.length+s.herds.filter(h=>!d.infected.includes(h.id)&&d.infected.some(id=>{const x=s.herds.find(y=>y.id===id);return x&&near(x,h)<2})).length
      const bill=Math.round(350*n*k(s));s.finance.cash-=bill;Core.book(s,'expense','Emergency response',bill)
      for(const h of s.herds)if(d.infected.includes(h.id)||d.infected.some(id=>{const x=s.herds.find(y=>y.id===id);return x&&near(x,h)<2}))d.immune.push(h.id)
      d.infected=[];c.done[key]='done'
      sign(s,c,who+' vaccinated '+n+' herds.');return}
    case 'carcasses':c.done[key]='done';sign(s,c,who+' burned the carcasses.');return
    case 'investigate':
      if(ok){c.done[key]='done';s.ops.deterrence=60;end(s,c,who+' traced the gang to its buyer. Arrests made.')}
      else{c.done[key]=undefined;sign(s,c,who+' lost the trail. Try again.')}
      return
    case 'clearing':{
      const km2=Core.reserveArea(s),bill=Math.min(Math.round(15000*k(s)),Math.round(2500*km2*k(s)))
      s.finance.cash-=bill;Core.book(s,'expense','Invasive clearing',bill)
      for(let i=0;i<N;i++)if(s.reserveCov[i]>0)s.invasive[i]*=.65
      c.done[key]=undefined;sign(s,c,who+'’s campaign cleared a third of the invasive cover ('+money(bill)+').');return}
    case 'test':c.done[key]='done';sign(s,c,'Test results: '+(c.data.cause==='runoff'?'pesticide runoff from farms upstream':c.data.cause==='waste'?'sewage from the visitor camps':'fuel and latrine waste washed in by the flood')+'.');return
    case 'runoff':
      if(ok){c.done[key]='done';s.crises.runoffDeal=true;sign(s,c,who+' agreed a spraying plan with the farmers upstream.')}
      else{c.done[key]=undefined;sign(s,c,'The farmers would not agree yet.')}
      return
    case 'meeting':{
      const v=Pol.villageOf(s,c.data.village)
      if(ok){c.done[key]='done';v.tolerance=clamp(v.tolerance+15,0,100);v.trust=clamp(v.trust+8,0,100);end(s,c,who+' met the elders of '+v.name+'. They agreed to give the reserve another chance.')}
      else{c.done[key]=undefined;sign(s,c,'The meeting in '+v.name+' broke up in anger.')}
      return}
  }
}
for(const kind of Object.keys(KINDS))Ops.onTask(kind,taskDone)

function visible(s){return s.crises.list.filter(c=>c.detected)}
const api={TYPES,RAINY,watchers,options,respond,visible,watch,invasiveMean,create,end}
Core.Crises=api
root.RainwardCrises=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

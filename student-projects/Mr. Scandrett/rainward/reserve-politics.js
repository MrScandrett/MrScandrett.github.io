// Phase 8 · Land acquisition and regional politics. The six villages each have
// people, a livelihood, money worries, a view of wildlife and needs of their
// own. Land is bought, protected by easement or leased for a corridor only by
// negotiating with the village that uses it; partnerships, compensation and
// government recognition change what neighbours will agree to. No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const {WORLD,N,clamp}=Core

const LIVELIHOODS={farming:'Farming',pastoral:'Herding',mixed:'Farming and herding'}
const NEEDS={
  water:{name:'Clean water',program:'borehole'},school:{name:'School fees',program:'school'},
  jobs:{name:'Jobs',program:'scouts'},crops:{name:'Safe crops and cattle',program:'boma'},grazing:{name:'Dry-season grazing',program:'grazing'}}
const PROGRAMS={
  borehole:{name:'Village borehole',upfront:8000,monthly:100,need:'water',does:'Water close to home: less pressure in droughts and fewer cattle in the reserve.'},
  school:{name:'School bursaries',upfront:0,monthly:600,need:'school',does:'Pays school fees. Builds goodwill and, over years, tolerance of wildlife.'},
  scouts:{name:'Community scouts',upfront:1500,monthly:900,need:'jobs',does:'Paid local scouts: fewer snares set from this village, early word of trouble.'},
  boma:{name:'Predator-proof bomas',upfront:5000,monthly:60,need:'crops',does:'Fenced enclosures and chilli fences: far fewer crop raids and livestock losses.'},
  grazing:{name:'Shared grazing plan',upfront:0,monthly:300,need:'grazing',does:'Agreed dry-season grazing in buffer land: herders stop cutting fences.'}}
const DEALS={
  purchase:{name:'Buy land',days:20,wild:9000,farm:30000,legal:2500,does:'The land joins the reserve for good. No rent, but farmland costs a village its fields.'},
  easement:{name:'Conservation easement',days:15,wild:35,farm:220,legal:1500,does:'Owners keep and use the land but agree never to clear it. Paid monthly.'},
  corridor:{name:'Corridor lease',days:12,wild:60,farm:380,legal:1000,years:5,does:'Five-year lease: the land becomes migration corridor (fences down, no clearing).'}}
const OFFERS={low:{name:'Low offer',k:.8},fair:{name:'Fair offer',k:1},generous:{name:'Generous offer',k:1.3}}
const PROTECTION=[
  {name:'Private reserve',allocation:0},
  {name:'Registered conservancy',allocation:30000,km2:5,trust:55,fee:5000,days:90,habitat:0},
  {name:'Gazetted national reserve',allocation:80000,km2:25,trust:60,fee:15000,days:180,habitat:70}]
const COMPENSATION={none:{name:'No compensation',share:0},partial:{name:'Half of losses',share:.5},full:{name:'Full losses',share:1}}
const log=(s,text)=>s.events.unshift({day:s.day,text})
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const k=s=>Core.DIFFICULTY[s.difficulty].cost
const villageOf=(s,name)=>s.politics.villages.find(v=>v.name===name)

const plugin={
  init(s,random){
    const beltX=y=>15.6+1.2*Math.sin(y/3.1)
    s.politics={nextId:1,market:1,compensation:'none',protection:{level:0,lobby:null},agreements:[],
      villages:s.region.villages.map((v,i)=>{
        const livelihood=Math.abs(v.x-beltX(v.y))<3?'farming':v.x<Core.escarpX(v.y)?'pastoral':'mixed'
        const needs=Object.keys(NEEDS).sort(()=>random()-.5)
        if(livelihood==='farming')needs.sort((a,b)=>(b==='crops')-(a==='crops'))
        if(livelihood==='pastoral')needs.sort((a,b)=>(b==='grazing')-(a==='grazing'))
        return {name:v.name,x:v.x,y:v.y,pop:Math.round(600+random()*2400),livelihood,trust:Math.round(50+random()*20),
          tolerance:Math.round(35+random()*30),pressure:+(.25+random()*.3).toFixed(2),needs:needs.slice(0,3),programs:[],raids:0,losses:0,paid:0}
      })}
    updateEncroach(s)
  },
  recompute(s){if(s.politics)updateEncroach(s)},
  recurring(s,lines){
    const P=s.politics
    let programs=0,deals=0
    for(const v of P.villages)for(const id of v.programs)programs+=PROGRAMS[id].monthly
    for(const a of P.agreements)if(a.status==='active')deals+=a.baseMonthly??Math.round(a.monthly/k(s))
    if(programs)lines['Community partnerships']=programs
    if(deals)lines['Easements & corridor leases']=deals
  },
  preventRaid(s,h,i,random){
    const v=Core.nearestVillage(s.region,h),pv=villageOf(s,v.name)
    return pv?.programs.includes('boma')&&random()<.65
  },
  raid(s,h,village){
    const v=villageOf(s,village.name)
    if(!v)return
    const loss=Math.round((Core.SPECIES[h.k].k===3?900:Core.SPECIES[h.k].k===6?500:250)*(.6+v.pressure))
    v.raids++;v.losses+=loss
    const share=COMPENSATION[s.politics.compensation].share
    if(share){
      const pay=Math.round(loss*share)
      s.finance.cash-=pay;Core.book(s,'expense','Wildlife damage compensation',pay)
      v.paid+=pay
      v.tolerance=clamp(v.tolerance+share*1.5,0,100)
    }else v.tolerance=clamp(v.tolerance-1.5,0,100)
  },
  day(s){
    for(const a of s.politics.agreements)if(a.status==='negotiating'&&s.day>=a.decideDay)decide(s,a)
    const lob=s.politics.protection.lobby
    if(lob&&s.day>=lob.until)concludeLobby(s)
  },
  month(s,random,m){monthTick(s,random,m)},
  serialize(s,out){out.politics={...s.politics,agreements:s.politics.agreements.map(({cov,...a})=>a)}},
  deserialize(s,data){
    const d=data.politics
    if(!d)return
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x,P=s.politics
    P.nextId=Math.max(1,Math.floor(num(d.nextId,1)));P.market=clamp(num(d.market,1),.5,1.8)
    P.compensation=COMPENSATION[d.compensation]?d.compensation:'none'
    const lvl=clamp(Math.floor(num(d.protection?.level)),0,2),lob=d.protection?.lobby
    P.protection={level:lvl,lobby:lob&&lob.target===lvl+1?{target:lvl+1,until:num(lob.until),started:num(lob.started)}:null}
    for(const v of P.villages){
      const o=(d.villages||[]).find(x=>x?.name===v.name)
      if(!o)continue
      v.trust=clamp(num(o.trust,v.trust),0,100);v.tolerance=clamp(num(o.tolerance,v.tolerance),0,100);v.pressure=clamp(num(o.pressure,v.pressure),0,1)
      v.programs=(o.programs||[]).filter(id=>PROGRAMS[id]).filter((id,i,a)=>a.indexOf(id)===i)
      v.raids=num(o.raids);v.losses=num(o.losses);v.paid=num(o.paid)
    }
    P.agreements=(d.agreements||[]).filter(a=>DEALS[a?.type]&&villageOf(s,a.village)).slice(0,40).map(a=>({id:num(a.id),type:a.type,village:a.village,
      poly:Ops.cleanLine(a.poly),km2:Math.max(0,num(a.km2)),farm:Math.max(0,num(a.farm)),price:Math.max(0,num(a.price)),monthly:Math.max(0,num(a.monthly)),
      ...(a.baseMonthly!=null?{baseMonthly:Math.max(0,num(a.baseMonthly))}:{}),offer:OFFERS[a.offer]?a.offer:'fair',
      status:['negotiating','active','refused','expired'].includes(a.status)?a.status:'refused',decideDay:num(a.decideDay),start:num(a.start),until:a.until==null?null:num(a.until),zone:a.zone==null?null:num(a.zone)})).filter(a=>a.poly.length>2)
  }}
Core.extend(plugin)

// ---------- Monthly politics ----------
function monthTick(s,random,m){
  const P=s.politics,drought=(s.rainMod??1)<.6
  // Crop prices wander; poor harvests and droughts squeeze every household.
  P.market=clamp(P.market+(random()-.5)*.12+(1-P.market)*.08,.6,1.6)
  for(const v of P.villages){
    const lossShare=Math.min(.4,(v.losses-v.paid)/(v.pop*8))
    const target=clamp(.35+(v.livelihood==='farming'?(1-P.market)*.6:0)+(drought?.25:0)+lossShare-(v.programs.includes('borehole')&&drought?.15:0)-(v.programs.includes('scouts')?.08:0),0,1)
    v.pressure=+(v.pressure+(target-v.pressure)*.3).toFixed(3)
    const matched=v.programs.filter(id=>v.needs.includes(PROGRAMS[id].need)).length
    const settle=55+v.programs.length*5+matched*6+(P.compensation==='full'?6:P.compensation==='partial'?3:-2)+(v.tolerance-50)*.2-v.pressure*20-Math.min(15,v.raids*2.5)
    v.trust=clamp(v.trust+(settle-v.trust)*.2,0,100)
    if(v.programs.includes('school'))v.tolerance=clamp(v.tolerance+.4,0,100)
    if(v.programs.includes('boma'))v.tolerance=clamp(v.tolerance+.3,0,100)
    v.raids=0
    if(m===11){v.losses=0;v.paid=0}
    // Hard times push some households to set snares in the reserve.
    if(v.pressure>.55&&v.tolerance<45&&!v.programs.includes('scouts')&&random()<(v.pressure-.4)*.6){
      const h=s.herds.filter(h=>Core.SPECIES[h.k].diet!=='predator').sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y))[0]
      if(h)Ops.spawn(s,'snare',{x:clamp(h.x+.2,.2,WORLD.w-.2),y:clamp(h.y+.2,.2,WORLD.h-.2)},h.id)
    }
  }
  // The reserve's overall standing blends with the villages' own.
  const avg=P.villages.reduce((t,v)=>t+v.trust,0)/P.villages.length
  s.trust=clamp(s.trust*.5+avg*.5,0,100)
  // Corridor leases run out.
  for(const a of P.agreements)if(a.status==='active'&&a.until!=null&&s.day>=a.until){
    a.status='expired'
    s.zones=s.zones.filter(z=>z.id!==a.zone)
    log(s,'The corridor lease with '+a.village+' has ended. Renew it, or the land can be cleared again.')
    Core.recompute(s)
  }
  updateEncroach(s)
}
// Farms spread fastest beside struggling villages; easements, leases and
// government protection stop them.
function updateEncroach(s){
  const P=s.politics,mod=s.encroachMod||(s.encroachMod=new Float32Array(N))
  const level=P.protection.level,near=level===2?.15:level===1?.5:1
  const nearest=s.region.villages.map(v=>villageOf(s,v.name))
  for(let i=0;i<N;i++){
    const p=Core.cellCenter(i)
    let best=null,d=Infinity
    for(const v of nearest){const dv=Math.hypot(v.x-p.x,v.y-p.y);if(dv<d){d=dv;best=v}}
    mod[i]=.5+best.pressure*1.5
  }
  if(level){
    // Distance from the reserve edge, so protection covers its surroundings.
    const d=new Float32Array(N)
    for(let i=0;i<N;i++)d[i]=s.reserveCov[i]>.3?0:1e9
    Core.chamfer(d)
    for(let i=0;i<N;i++)if(d[i]<3||s.zoneCov.buffer[i]>0)mod[i]*=near
  }
  for(const a of P.agreements)if(a.status==='active'&&a.type!=='purchase'){
    a.cov??=Core.coverage(a.poly)
    for(const [i,f] of a.cov)if(f>.3)mod[i]=0
  }
}

// ---------- Deals ----------
function dealQuote(s,type,poly,offer='fair'){
  const D=DEALS[type],cov=Core.coverage(poly),R=s.region
  let wild=0,farm=0,village=0
  const owners=new Map()
  for(const [i,f0] of cov){
    const f=type==='purchase'?Math.max(0,f0-s.reserveCov[i]):f0*(1-Math.min(1,s.reserveCov[i]))
    if(R.landuse[i]===2)village+=f
    else if(R.landuse[i]===1)farm+=f
    else wild+=f
    const v=Core.nearestVillage(R,Core.cellCenter(i))
    owners.set(v.name,(owners.get(v.name)||0)+f)
  }
  wild*=Core.CELL_KM2;farm*=Core.CELL_KM2;village*=Core.CELL_KM2
  const owner=[...owners.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]
  const v=owner&&villageOf(s,owner),km2=wild+farm,o=OFFERS[offer]||OFFERS.fair
  const busy=s.politics.agreements.some(a=>a.status==='negotiating'&&a.village===owner)
  const value=type==='purchase'?(wild*D.wild+farm*D.farm):(wild*D.wild+farm*D.farm)
  const price=Math.round((type==='purchase'?value*o.k:D.legal)*k(s))
  const baseMonthly=type==='purchase'?0:Math.round(value*o.k)
  const monthly=Math.round(baseMonthly*k(s))
  const legal=Math.round((type==='purchase'?D.legal:0)*k(s))
  const reason=village>.02?'Village land is not for sale or lease.':km2<.05?'Too small: at least 5 hectares.':busy?'Already negotiating with '+owner+'. Wait for their answer.':
    type==='purchase'&&km2>6?'Too much land in one sale: buy at most 6 km² at a time.':''
  return {ok:!reason,reason,type,offer,km2,wild,farm,village,owner,price:price+legal,baseMonthly,monthly,days:D.days,
    chance:v?acceptChance(s,v,type,o.k,farm/(km2||1)):0}
}
function acceptChance(s,v,type,offerK,farmShare){
  const P=s.politics
  let c=.15+v.trust/100*.55+v.tolerance/300+(offerK-1)*1.2+P.protection.level*.05
  if(type==='purchase')c-=farmShare*.35          // selling fields is a big step
  if(type==='easement')c+=.05
  c+=v.pressure*(offerK>=1?.2:-.2)                 // hard-up villages want money now
  return clamp(c,.03,.95)
}
function propose(s,type,poly,offer='fair'){
  const q=dealQuote(s,type,poly,offer)
  if(!q.ok)return {ok:false,message:q.reason}
  if(Core.available(s)<q.price)return {ok:false,message:'You need '+money(q.price)+' on hand to make this offer.'}
  const a={id:s.politics.nextId++,type,village:q.owner,poly:Ops.cleanLine(poly),km2:+q.km2.toFixed(3),farm:+q.farm.toFixed(3),price:q.price,baseMonthly:q.baseMonthly,monthly:q.monthly,offer,
    status:'negotiating',decideDay:s.day+q.days,start:null,until:null,zone:null}
  s.politics.agreements.push(a)
  return {ok:true,message:'Offer made to the elders of '+q.owner+'. They will answer within '+q.days+' days.'}
}
function decide(s,a){
  const v=villageOf(s,a.village),q=dealQuote(s,a.type,a.poly,a.offer)
  const chance=acceptChance(s,v,a.type,OFFERS[a.offer].k,a.farm/(a.km2||1))
  // A seeded draw from the deal itself, so a reload cannot reroll the answer.
  const roll=((a.id*2654435761+s.seed*97)>>>0)%1000/1000
  if(roll>=chance){
    a.status='refused'
    v.trust=clamp(v.trust-(a.offer==='low'?5:2),0,100)
    log(s,a.village+' turned down the '+DEALS[a.type].name.toLowerCase()+'.'+(a.offer==='low'?' The low offer gave offence.':''))
    return
  }
  if(!Core.spend(s,a.price,a.type==='purchase'?'Land purchases':'Legal & survey fees')){
    a.status='refused';log(s,a.village+' agreed, but there was no money to sign. The deal lapsed.');v.trust=clamp(v.trust-4,0,100);return
  }
  a.status='active';a.start=s.day
  if(a.offer==='generous')v.trust=clamp(v.trust+4,0,100)
  if(a.type==='purchase'){
    s.reserve.push({poly:a.poly,leased:false,purchased:true,km2:a.km2,monthly:0})
    if(a.farm>.05){v.trust=clamp(v.trust-a.farm*6,0,100);v.pressure=clamp(v.pressure+a.farm*.05,0,1)}
    log(s,a.village+' sold '+a.km2.toFixed(2)+' km² to the reserve for '+money(a.price)+'.')
  }else if(a.type==='corridor'){
    a.until=s.day+DEALS.corridor.years*360
    const id=Math.max(0,...s.zones.map(z=>z.id||0))+1
    s.zones.push({id,type:'corridor',poly:a.poly,day:s.day,lease:a.id})
    a.zone=id
    log(s,a.village+' leased '+a.km2.toFixed(2)+' km² as migration corridor for five years ('+money(a.monthly)+'/mo).')
  }else log(s,a.village+' signed a conservation easement over '+a.km2.toFixed(2)+' km² ('+money(a.monthly)+'/mo).')
  Core.recompute(s)
}
function endAgreement(s,id){
  const a=s.politics.agreements.find(x=>x.id===id&&x.status==='active'&&x.type!=='purchase')
  if(!a)return {ok:false,message:'No such agreement.'}
  a.status='expired'
  if(a.zone!=null)s.zones=s.zones.filter(z=>z.id!==a.zone)
  const v=villageOf(s,a.village);v.trust=clamp(v.trust-8,0,100)
  Core.recompute(s)
  return {ok:true,message:'Agreement with '+a.village+' ended. They will remember.'}
}
// ---------- Partnerships, compensation, protection ----------
function startProgram(s,name,id){
  const v=villageOf(s,name),p=PROGRAMS[id]
  if(!v||!p)return {ok:false,message:'Unknown programme.'}
  if(v.programs.includes(id))return {ok:false,message:'Already running in '+name+'.'}
  if(id==='scouts'&&!s.ops.staff.some(x=>x.role==='coordinator'))return {ok:false,message:'Community scouts need a community coordinator on staff to run them.'}
  if(p.upfront&&!Core.spend(s,Math.round(p.upfront*k(s)),'Community partnerships'))return {ok:false,message:p.name+' costs '+money(p.upfront*k(s))+' to start.'}
  v.programs.push(id)
  v.trust=clamp(v.trust+(v.needs.includes(p.need)?8:3),0,100)
  return {ok:true,message:p.name+' started in '+name+'.'+(v.needs.includes(p.need)?' It is what they asked for.':'')}
}
function stopProgram(s,name,id){
  const v=villageOf(s,name),p=PROGRAMS[id]
  if(!v?.programs.includes(id))return
  v.programs=v.programs.filter(x=>x!==id)
  v.trust=clamp(v.trust-(p&&v.needs.includes(p.need)?9:6),0,100)
}
function setCompensation(s,level){if(COMPENSATION[level])s.politics.compensation=level}
function lobbyCheck(s){
  const P=s.politics,next=PROTECTION[P.protection.level+1]
  if(!next)return {ok:false,reason:'The reserve already has the strongest protection.'}
  const area=Core.reserveArea(s),habitat=Core.scores(s).habitat
  const missing=[area<next.km2?'a reserve of at least '+next.km2+' km² (now '+area.toFixed(1)+')':'',
    s.trust<next.trust?'community trust of '+next.trust+'% (now '+Math.round(s.trust)+'%)':'',
    habitat<next.habitat?'habitat integrity of '+next.habitat+'% (now '+Math.round(habitat)+'%)':''].filter(Boolean)
  return {ok:!missing.length&&!P.protection.lobby,next,missing,reason:P.protection.lobby?'Already lobbying.':missing.length?'The government will want '+missing.join(', ')+'.':''}
}
function lobby(s){
  const c=lobbyCheck(s)
  if(!c.ok)return {ok:false,message:c.reason}
  const fee=Math.round(c.next.fee*k(s))
  if(!Core.spend(s,fee,'Legal & survey fees'))return {ok:false,message:'The application costs '+money(fee)+'.'}
  s.politics.protection.lobby={target:s.politics.protection.level+1,started:s.day,until:s.day+c.next.days}
  return {ok:true,message:'Application for '+c.next.name+' lodged. A decision is due in '+c.next.days+' days; keep the community on side.'}
}
function concludeLobby(s){
  const P=s.politics,lob=P.protection.lobby,next=PROTECTION[lob.target]
  P.protection.lobby=null
  if(s.trust<next.trust-5){log(s,'The application for '+next.name+' was rejected: local opposition was too strong.');return}
  P.protection.level=lob.target
  s.finance.allocation+=next.allocation-PROTECTION[lob.target-1].allocation
  log(s,'The reserve is now a '+next.name+'. The government allocation rises by '+money(next.allocation-PROTECTION[lob.target-1].allocation)+' a year and farms near it may no longer clear wild land.')
  updateEncroach(s)
}
// Separate pieces of the reserve (fragments that do not touch).
function fragments(s){
  const C=WORLD.cols,seen=new Uint8Array(N),parts=[]
  for(let i=0;i<N;i++){
    if(seen[i]||!(s.reserveCov[i]>.3))continue
    let size=0
    const stack=[i];seen[i]=1
    while(stack.length){
      const j=stack.pop();size++
      const c=j%C,r=(j/C)|0
      for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const cc=c+dc,rr=r+dr
        if(cc<0||rr<0||cc>=C||rr>=WORLD.rows)continue
        const n=rr*C+cc
        if(!seen[n]&&(s.reserveCov[n]>.3||s.zoneCov.corridor[n]>.3)){seen[n]=1;stack.push(n)}
      }
    }
    parts.push(size*Core.CELL_KM2)
  }
  return parts.sort((a,b)=>b-a)
}

const api={LIVELIHOODS,NEEDS,PROGRAMS,DEALS,OFFERS,PROTECTION,COMPENSATION,dealQuote,propose,endAgreement,startProgram,stopProgram,
  setCompensation,lobbyCheck,lobby,fragments,villageOf,acceptChance}
Core.Politics=api
root.RainwardPolitics=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

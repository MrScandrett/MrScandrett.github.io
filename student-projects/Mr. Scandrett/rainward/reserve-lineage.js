// Phase 11 · Generational ecosystem simulation. Decades, not seasons:
// - Known animals: every rhino, lion, wild dog and cheetah by name, plus each
//   herd's leader and a few of its members, who age, breed, lead and die.
//   Families keep the name of the animal who led them when the reserve began.
// - Genetic diversity drains away in small, cut-off populations.
// - Bush thickens where fire is kept out; elephants open it up again.
// - Topsoil washes off bare ground and takes decades to come back.
// - The climate drifts: the average season gets drier and droughts more common.
// - Wild dogs and cheetahs can find their way back through connected land.
// News about an animal reaches the director only when someone sees its herd.
// No DOM.
(function(root){
'use strict'
const Core=root.RainwardCore||(typeof require==='function'?require('./reserve-core.js'):null)
const Ops=Core.Ops||(typeof require==='function'?require('./reserve-ops.js'):null)
const Build=Core.Build||(typeof require==='function'?require('./reserve-build.js'):null)
const Sci=Core.Science||(typeof require==='function'?require('./reserve-science.js'):null)
const {N,WORLD,CAMP,clamp}=Core
const money=n=>'$'+Math.round(n).toLocaleString('en-US')
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const log=(s,text)=>s.events.unshift({day:s.day,text})

// Two predators that are absent at the start and can come back.
if(!Core.SPECIES[9]){
  Core.SPECIES.push({k:9,name:'African wild dog',diet:'predator',count:0,herds:0,color:'#b8863b',growth:.2})
  Core.SPECIES.push({k:10,name:'Cheetah',diet:'predator',count:0,herds:0,color:'#e6c25a',growth:.12})
}
// Life history in years. lead: who leads the group. full: every animal is known.
const LIFE={
  0:{life:22,mature:3,gap:1.4,lead:'F',cap:3,word:'herd',role:'lead mare'},
  1:{life:18,mature:2,gap:1.1,lead:'F',cap:3,word:'herd',role:'lead cow'},
  2:{life:24,mature:5,gap:1.9,lead:null,cap:3,word:'herd'},
  3:{life:62,mature:12,gap:4.5,lead:'F',cap:6,word:'family',role:'matriarch'},
  4:{life:38,mature:6,gap:3,lead:null,full:true,word:'rhinos',litter:1,cub:.08,cap:9},
  5:{life:11,mature:1,gap:.6,lead:'F',cap:3,word:'herd',role:'lead doe'},
  6:{life:20,mature:4,gap:1.6,lead:'F',cap:3,word:'herd',role:'lead cow'},
  7:{life:15,mature:3.5,gap:2,lead:'M',full:true,word:'pride',role:'pride male',litter:2.6,cub:.5,cap:16},
  8:{life:20,mature:3,gap:1.5,lead:'F',cap:5,word:'clan',role:'clan matriarch'},
  9:{life:10,mature:2,gap:1,lead:'F',full:true,word:'pack',role:'alpha female',litter:6,cub:.55,cap:22,breeders:1},
  10:{life:12,mature:2.5,gap:1.6,lead:null,full:true,word:'cheetahs',litter:3,cub:.65,cap:7}}
const START_H={0:.75,1:.78,2:.7,3:.7,4:.52,5:.76,6:.72,7:.62,8:.72,9:.6,10:.45}
const GENE_FLOW=new Set([0,1,3,6,7,8,9,10])      // wide-ranging: they reach other populations if land connects
const TRANSLOCATE={
  4:{name:'Two black rhinos',n:2,cost:40000,km2:8,does:'Two rhinos from another sanctuary: new bloodlines for a small, inbred population. Poachers will notice.'},
  7:{name:'A pair of young male lions',n:2,cost:12000,km2:10,does:'Two males from another park take over a pride. New genes, but they will kill any small cubs.'},
  9:{name:'A wild dog pack',n:6,cost:25000,km2:25,does:'Six dogs released from a holding boma. They range widely and need a big, connected reserve.'},
  10:{name:'Three cheetahs',n:3,cost:18000,km2:20,does:'Three cheetahs from a breeding programme. Lions and hyenas kill many young cheetahs.'}}
const NAMES=('Naserian Sianoi Nashipae Lemayan Saruni Nalangu Nkoitiko Senteu Lekishon Imani Baraka Zawadi Neema Jabari Amani Tumaini Kesi Malaika Pendo Shujaa '+
  'Rafiki Upendo Sikio Kibo Moyo Furaha Nyota Jua Mvua Kito Ngare Olare Sopia Naipanoi Kisemei Lenana Mbaruk Nasieku Resiato Siyabei Tipilit Kakenya Lekuton '+
  'Melita Nkirote Wanjiru Akinyi Achieng Kamau Otieno Muthoni Njeri Wairimu Kioko Mwangi Atieno Nafula Barasa Chebet Kipchoge Jelagat Kiprono Saitoti Parsaloi '+
  'Ntiyani Kasaine Naini Seleyian Simel Lesuuda Nolari Ewaso Loita Moru Simba Duma Kifaru Ndovu Twiga Nyati Pundamilia Swala Fisi Mbwa Tembo Ngoma Dhahabu '+
  'Kimya Hodari Bahati Shani Tamu Sauti Mwezi Upepo Radi Theluji Mawingu Ngao Mkuki Kijana Mzee Bibi Mama Rehema').split(' ')

// ---------- Helpers ----------
const age=(s,a)=>((a.alive?s.day:(a.died??s.day))-a.born)/360
const alive=(s,herdId)=>s.lineage.animals.filter(a=>a.alive&&a.herd===herdId)
const roman=n=>{let out='';for(const [v,r] of [[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){out+=r;n-=v}return out}
const herdOf=(s,id)=>s.herds.find(h=>h.id===id)
function newName(s,random){
  const L=s.lineage
  for(let n=0;n<8;n++){const name=NAMES[Math.floor(random()*NAMES.length)];if(!L.used.includes(name)){L.used.push(name);return name}}
  const base=NAMES[Math.floor(random()*NAMES.length)]
  let n=2;while(L.used.includes(base+' '+roman(n)))n++
  const name=base+' '+roman(n);L.used.push(name);return name
}
function born(s,h,{sex,years,mother=null,immigrant=false},random){
  const L=s.lineage
  const a={id:L.nextId++,k:h.k,herd:h.id,name:newName(s,random),sex,born:Math.round(s.day-years*360),mother,alive:true,calves:0,seen:-999,photos:0,...(immigrant?{immigrant:true}:{})}
  L.animals.push(a)
  if(mother!=null){const m=L.animals.find(x=>x.id===mother);if(m){m.calves++;m.lastCalf=s.day}}
  return a
}
function die(s,a,cause){
  a.alive=false;a.died=s.day;a.cause=cause
  if(a.role){news(s,a.herd,a.name+', '+(LIFE[a.k].role||'leader')+' of '+herdName(s,a.herd)+', '+causeText(cause)+' aged '+Math.floor(age(s,a))+'.');a.role=''}
  else if(age(s,a)>=1)news(s,a.herd,a.name+' ('+Core.SPECIES[a.k].name.toLowerCase()+', '+Math.floor(age(s,a))+') '+causeText(cause)+'.')
}
const causeText=c=>({'old age':'died of old age',drought:'died in the drought',poached:'was killed by poachers',disease:'died of disease',predators:'was killed by predators',
  'driven out':'was driven from the pride by new males',infanticide:'was killed by the new males',unknown:'has died'}[c]||'has died')
// News waits until someone sees the herd.
function news(s,herdId,text){
  const L=s.lineage
  if(!Sci){log(s,text);return}
  const q=(L.news[herdId]??=[])
  q.push({day:s.day,text})
  if(q.length>12)q.shift()
}
function herdName(s,id){
  const L=s.lineage,n=L?.names?.[id],h=herdOf(s,id)
  if(!h)return 'a lost group'
  return n?n+'’s '+LIFE[h.k].word:Core.SPECIES[h.k].name.toLowerCase()+' '+LIFE[h.k].word
}

// ---------- Founding ----------
// An age drawn from a stable population: many young, few old.
function startAge(L2,random){
  for(;;){const a=random()*L2.life;if(random()<Math.exp(-a/(L2.life*.45)))return a}
}
function found(s,h,random,{immigrant=false,n}={}){
  const L2=LIFE[h.k],L=s.lineage
  const members=[]
  if(L2.full){
    const count=n??h.count
    for(let j=0;j<count;j++){
      let sex=random()<.5?'F':'M',years=startAge(L2,random)
      if(h.k===7){sex=j<Math.max(1,Math.round(count*.2))?'M':'F';if(sex==='M')years=4.5+random()*4}
      members.push(born(s,h,{sex,years,immigrant},random))
    }
  }else{
    // The leader, then members, some of them the leader's daughters.
    const lead=born(s,h,{sex:L2.lead==='M'?'M':'F',years:L2.life*(.5+random()*.25),immigrant},random)
    members.push(lead)
    for(let j=1;j<L2.cap;j++){
      const daughter=j<=2&&random()<.7
      const years=daughter?Math.min(age(s,lead)-L2.mature-.5,L2.mature+random()*L2.life*.4):startAge(L2,random)
      members.push(born(s,h,{sex:daughter||random()<.7?'F':'M',years:Math.max(.3,years),mother:daughter?lead.id:null,immigrant},random))
    }
  }
  const leader=chooseLeader(s,h)
  if(leader){leader.role='lead';L.names[h.id]??=leader.name}
  else L.names[h.id]??=members[0]?.name
  return members
}
function chooseLeader(s,h){
  const L2=LIFE[h.k]
  if(!L2.lead)return null
  const adults=alive(s,h.id).filter(a=>age(s,a)>=L2.mature&&(L2.lead==='M'?a.sex==='M':a.sex==='F'))
  if(!adults.length)return null
  // Matriarchs are the oldest female; pride males the prime adult male.
  return L2.lead==='M'?adults.reduce((a,b)=>age(s,a)<age(s,b)?a:b):adults.reduce((a,b)=>a.born<b.born?a:b)
}

// ---------- Monthly life ----------
function hazard(L2,years,juvenile=.15){
  let q=years<1?juvenile:.03
  q+=.03*Math.exp((years-.72*L2.life)/(.08*L2.life))
  return 1-Math.pow(1-Math.min(.9,q),1/12)
}
function context(s,h){
  const list=s.crises?.list||[]
  if(list.some(c=>c.type==='disease'&&c.stage!=='over'&&c.data.infected?.includes(h.id)))return 'disease'
  if(list.some(c=>c.type==='drought'&&c.stage==='active'))return 'drought'
  return null
}
function monthTick(s,random,m){
  const L=s.lineage
  const dry=Core.isDry(m)||(s.rainMod??1)<.5
  for(const h of [...s.herds]){
    const L2=LIFE[h.k],members=alive(s,h.id)
    if(!members.length&&!L2.full){found(s,h,random);continue}
    const ctx=context(s,h)
    // Age and illness.
    for(const a of members){
      const y=age(s,a)
      if(random()<hazard(L2,y,L2.full?.05:ctx==='drought'?.3:.15))die(s,a,y>.72*L2.life?'old age':ctx||(y<1?'predators':'unknown'))
    }
    if(L2.full){
      // Every animal is known. Losses the rest of the model caused since last
      // month (poachers, disease, conflict) take named animals; births come from
      // the mothers here, so the head count always equals the named animals.
      let live=alive(s,h.id)
      const lost=Math.max(0,(L.prev[h.id]??live.length)-h.count)
      let poached=s.poachedKills?.[h.id]||0
      if(s.poachedKills)delete s.poachedKills[h.id]
      const pool=live.map(a=>({a,w:age(s,a)<1?3:age(s,a)>.8*L2.life?4:1}))
      for(let n=0;n<lost&&pool.length;n++){
        const total=pool.reduce((t,p)=>t+p.w,0);let r=random()*total,j=0
        while(r>pool[j].w){r-=pool[j].w;j++}
        const cause=poached>0?(poached--,'poached'):(ctx||'unknown')
        die(s,pool[j].a,cause);pool.splice(j,1)
      }
      live=alive(s,h.id)
      const room=clamp(1.5-live.length/L2.cap,0,1)*clamp(h.fed*1.3,0,1)
      let mums=live.filter(a=>a.sex==='F'&&age(s,a)>=L2.mature&&(a.lastCalf==null||s.day-a.lastCalf>L2.gap*360))
      if(L2.breeders)mums=mums.filter(a=>a.role).concat(mums.filter(a=>!a.role)).slice(0,L2.breeders)
      for(const mum of mums){
        if(random()>room/(L2.gap*6))continue
        const n=Math.max(1,Math.round(L2.litter*(.7+random()*.6)))
        const young=[]
        for(let j=0;j<n;j++)young.push(born(s,h,{sex:random()<.5?'F':'M',years:0,mother:mum.id},random))
        // Most young never reach their first birthday; the toll is taken at once.
        const Hk=L.genes[h.k]?.H??.6,inbred=Hk<.45?(.45-Hk)*.8:0
        for(const c of young)if(random()<L2.cub+inbred){c.alive=false;c.died=s.day;c.cause='predators';c.quiet=true}
        const kept=young.filter(c=>c.alive)
        news(s,h.id,mum.name+' has '+(n>1?n+' '+(h.k===7||h.k===10?'cubs':'pups'):'a calf')+(kept.length<n?' ('+(kept.length?kept.length+' survived':'none survived')+')':'')+(kept.length?': '+kept.map(c=>c.name).join(', '):'')+'.')
      }
      live=alive(s,h.id)
      h.count=live.length
      L.prev[h.id]=h.count
      if(!h.count){removeHerd(s,h,'The last of '+herdName(s,h.id)+' is gone.');continue}
    }else{
      // A herd that shrinks loses some of its known animals too.
      const prev=L.prev[h.id]??h.count,drop=clamp((prev-h.count)/Math.max(1,prev),0,.5)
      for(const a of alive(s,h.id))if(random()<drop*.8)die(s,a,ctx||(age(s,a)<1?'predators':'unknown'))
      L.prev[h.id]=h.count
      // Known mothers have calves; a daughter joins the known animals if there is room.
      for(const a of alive(s,h.id)){
        if(a.sex!=='F'||age(s,a)<L2.mature||(a.lastCalf!=null&&s.day-a.lastCalf<L2.gap*360))continue
        if(random()>h.fed/(L2.gap*12)*1.3)continue
        const room=alive(s,h.id).length<L2.cap
        if(room){const calf=born(s,h,{sex:random()<.6?'F':'M',years:0,mother:a.id},random);news(s,h.id,a.name+' of '+herdName(s,h.id)+' has a calf, '+calf.name+'.')}
        else{a.calves++;a.lastCalf=s.day}
      }
    }
    // Leadership passes when a leader dies, or to an older female.
    const lead=alive(s,h.id).find(a=>a.role),next=chooseLeader(s,h)
    if(next&&lead!==next&&(!lead||L2.lead==='F')){
      if(lead)lead.role=''
      next.role='lead'
      if(lead||L.led[h.id])news(s,h.id,next.name+', aged '+Math.floor(age(s,next))+', now leads '+herdName(s,h.id)+'.')
      L.led[h.id]=next.id
    }
    // A young matriarch does not know where the old water is.
    if(h.k===3&&dry&&next&&age(s,next)<30)h.count=Math.max(2,Math.round(h.count*.996))
    // Inbreeding: fewer young survive.
    const H=L.genes[h.k]?.H??.7
    if(H<.45&&!L2.full)h.count=Math.max(2,Math.round(h.count*(1-.004*(.45-H)/.45*3)))
  }
  // Young that died at birth are counted on their mother, not kept as records.
  L.animals=L.animals.filter(a=>!a.quiet)
}
function removeHerd(s,h,text){
  s.herds=s.herds.filter(x=>x!==h)
  if(s.science){
    delete s.science.herds[h.id]
    s.science.collars=s.science.collars.filter(c=>c.herd!==h.id)
  }
  log(s,text)
}

// ---------- Yearly change ----------
function lionTakeovers(s,random){
  for(const h of s.herds.filter(h=>h.k===7)){
    const males=alive(s,h.id).filter(a=>a.sex==='M'&&age(s,a)>=3)
    const old=!males.length||Math.min(...males.map(a=>age(s,a)))>9
    if(!(old||random()<.1))continue
    takeover(s,h,2,random,false)
  }
}
function takeover(s,h,n,random,translocated){
  for(const a of alive(s,h.id)){
    if(a.sex==='M'&&age(s,a)>=2.5)die(s,a,'driven out')
    else if(age(s,a)<1)die(s,a,'infanticide')
  }
  const males=[]
  for(let j=0;j<n;j++){const m=born(s,h,{sex:'M',years:4.5+random()*1.5,immigrant:true},random);males.push(m)}
  news(s,h.id,(translocated?'The translocated males ':'Two nomadic males, ')+males.map(m=>m.name).join(' and ')+(translocated?', ':', ')+'took over '+herdName(s,h.id)+'.')
  h.count=alive(s,h.id).length
  s.lineage.prev[h.id]=h.count
  const lead=chooseLeader(s,h);for(const a of alive(s,h.id))a.role=a===lead?'lead':''
}
function effective(s,k){
  const herds=s.herds.filter(h=>h.k===k),total=herds.reduce((t,h)=>t+h.count,0)
  return LIFE[k].full?Math.max(1,alive2(s,k).filter(a=>age(s,a)>=LIFE[k].mature).length*.7):Math.min(800,total*.3)
}
const alive2=(s,k)=>s.lineage.animals.filter(a=>a.alive&&a.k===k)
function genetics(s,connected){
  const L=s.lineage
  for(const sp of Core.SPECIES){
    const g=L.genes[sp.k]
    if(!g||!s.herds.some(h=>h.k===sp.k))continue
    const Ne=effective(s,sp.k),gen=LIFE[sp.k].mature+LIFE[sp.k].gap*2
    g.H=g.H*(1-1/(2*Ne*gen))
    if(connected&&GENE_FLOW.has(sp.k))g.H+=.02*(START_H[sp.k]+.08-g.H)
    g.H=clamp(g.H,.05,.9)
  }
}
function climateYear(s,random){
  const C=s.longClimate
  C.years++
  const risk=Core.DIFFICULTY[s.difficulty].risk
  // Slow drying with decade-long swings either side.
  C.trend=clamp(C.trend-.004*risk+(random()-.5)*.05,.6,1.2)
  C.dry=clamp(1+(1-C.trend)*2.5+C.years*.006,.6,2.6)
}
function succession(s,random,yearly){
  const R=s.region,slope=Build.slope?Build.slope(s):null,m=Core.season(s),rain=Core.RAIN[m]*(s.rainMod??1)
  const browse=new Float32Array(N),C=WORLD.cols
  for(const h of s.herds)if(h.k===3||h.k===2){
    const c0=Math.floor(h.x/Core.CELL),r0=Math.floor(h.y/Core.CELL)
    for(let dr=-5;dr<=5;dr++)for(let dc=-5;dc<=5;dc++){
      const c=c0+dc,r=r0+dr
      if(c<0||r<0||c>=C||r>=WORLD.rows||dc*dc+dr*dr>25)continue
      browse[r*C+c]+=h.count*(h.k===3?1:.15)/80
    }
  }
  for(let i=0;i<N;i++){
    if(s.burnt[i]>.75)s.fireAge[i]=0
    if(yearly&&s.fireAge[i]<255)s.fireAge[i]++
    if(R.landuse[i])continue
    // Bush thickens on overgrazed ground that has not burned for years; elephants knock it back.
    let t=s.woodTarget[i]
    if(s.fireAge[i]>=3&&s.grass[i]<.45)t+=.0025*(1-t)
    if(s.fireAge[i]===0)t-=.01*t
    t-=Math.min(.004,browse[i]*.0012)
    t+=(R.baseWood[i]-t)*.0015
    s.woodTarget[i]=clamp(t,.02,1)
    // Topsoil washes off bare ground in the rains and builds back slowly under grass.
    let soil=s.soil[i]
    if(rain>.4&&s.degr[i]>.5)soil-=.006*(s.degr[i]-.5)*rain*(1+(slope?slope[i]*2:0))
    if(s.degr[i]<.3&&s.grass[i]>.4)soil+=.0004
    s.soil[i]=clamp(soil,.1,1)
  }
}
function recolonize(s,random,connected){
  const area=Core.reserveArea(s),prey=s.herds.filter(h=>Core.SPECIES[h.k].diet==='graze').reduce((t,h)=>t+h.count,0)
  for(const k of [9,10]){
    if(s.herds.some(h=>h.k===k))continue
    if(!connected||area<(k===9?25:15)||prey<3000||random()>(k===9?.12:.1))continue
    const at={x:1.5+random()*2,y:4+random()*6}
    const h=addHerd(s,k,at,k===9?4+Math.floor(random()*4):2+Math.floor(random()*2),random,true)
    log(s,(k===9?'A wild dog pack':'Cheetahs')+' crossed the corridor from the west: '+herdName(s,h.id)+'. The first in Rainward for decades.')
  }
}
function addHerd(s,k,at,n,random,immigrant){
  const id=Math.max(...s.herds.map(h=>h.id),...Object.keys(s.lineage.names).map(Number),99)+1
  const h={id,k,x:clamp(at.x,.5,WORLD.w-.5),y:clamp(at.y,.5,WORLD.h-.5),count:n,fed:.7,thirst:0,seen:-999,heading:0}
  s.herds.push(h)
  const members=found(s,h,random,{immigrant,n})
  if(k===9){const f=members.filter(a=>a.sex==='F'&&age(s,a)>=2);if(f[0]){f[0].role='lead'}}
  return h
}
function yearTick(s,random){
  const L=s.lineage
  const connected=Core.corridorReport(s).status==='Connected'
  lionTakeovers(s,random)
  genetics(s,connected)
  climateYear(s,random)
  recolonize(s,random,connected)
  // A yearly record: what the director measured, and (hidden) what was true.
  const est={},truth={}
  for(const sp of Core.SPECIES){const e=s.estimates[sp.k];est[sp.k]=e?.estimate??null;truth[sp.k]=s.herds.filter(h=>h.k===sp.k).reduce((t,h)=>t+h.count,0)}
  let soil=0,wood=0,area=0,kSoil=0,kWood=0,kArea=0
  for(let i=0;i<N;i++)if(s.reserveCov[i]>.3){
    soil+=s.soil[i];wood+=s.wood[i];area++
    const v=Sci?.vegAt(s,i)
    if(v&&v.age<360){kSoil+=v.soil;kWood+=v.wood;kArea++}
  }
  const rain=Sci?Sci.rainfallYears(s).at(-1):null
  L.history.push({year:L.history.length+1,est,truth,rain:rain&&rain.months>=10?rain.mm:null,
    soil:kArea>20?+(kSoil/kArea).toFixed(3):null,wood:kArea>20?+(kWood/kArea).toFixed(3):null,
    trueSoil:+(soil/Math.max(1,area)).toFixed(3),trueWood:+(wood/Math.max(1,area)).toFixed(3),climate:+s.longClimate.trend.toFixed(3)})
  if(L.history.length>100)L.history.shift()
}

// ---------- Plugin ----------
const plugin={
  init(s,random){
    s.lineage={nextId:1,animals:[],names:{},led:{},news:{},prev:{},used:[],history:[],genes:{},measured:{}}
    for(const sp of Core.SPECIES)s.lineage.genes[sp.k]={H:START_H[sp.k]}
    s.longClimate={trend:1,dry:1,years:0}
    s.soil=new Float32Array(N);s.woodTarget=new Float32Array(N);s.fireAge=new Uint8Array(N)
    for(let i=0;i<N;i++){
      s.soil[i]=s.region.landuse[i]?.55:clamp(1-s.degr[i]*.45,.3,1)
      s.woodTarget[i]=s.region.baseWood[i]
      s.fireAge[i]=1+Math.floor(random()*6)
    }
    for(const h of s.herds)found(s,h,random)
    for(const h of s.herds)s.lineage.prev[h.id]=h.count
  },
  month(s,random,m){
    if(!s.lineage)return
    monthTick(s,random,m)
    succession(s,random,m===11)
    if(m===11)yearTick(s,random)
    // Keep the record of the dead from growing without end.
    const L=s.lineage
    if(L.animals.length>900){
      const dead=L.animals.filter(a=>!a.alive&&!a.photos&&!L.animals.some(b=>b.alive&&b.mother===a.id)).sort((a,b)=>a.died-b.died)
      const drop=new Set(dead.slice(0,L.animals.length-900).map(a=>a.id))
      L.animals=L.animals.filter(a=>!drop.has(a.id))
    }
  },
  serialize(s,out){
    const L=s.lineage
    out.lineage={nextId:L.nextId,animals:L.animals,names:L.names,led:L.led,news:L.news,prev:L.prev,used:L.used.slice(-400),history:L.history,genes:L.genes,measured:L.measured}
    out.longClimate=s.longClimate
    out.soil=Core.packField(s.soil);out.woodTarget=Core.packField(s.woodTarget)
    let b='';for(let i=0;i<N;i++)b+=String.fromCharCode(s.fireAge[i])
    out.fireAge=typeof btoa==='function'?btoa(b):Buffer.from(b,'binary').toString('base64')
  },
  deserialize(s,data){
    const num=(v,x=0)=>Number.isFinite(+v)?+v:x,str=(v,n=40)=>String(v??'').slice(0,n)
    const C=data.longClimate
    if(C)s.longClimate={trend:clamp(num(C.trend,1),.5,1.2),dry:clamp(num(C.dry,1),.6,2.6),years:Math.max(0,Math.floor(num(C.years)))}
    try{if(typeof data.soil==='string')s.soil=Core.unpackField(data.soil)}catch{}
    try{if(typeof data.woodTarget==='string')s.woodTarget=Core.unpackField(data.woodTarget)}catch{}
    try{
      if(typeof data.fireAge==='string'){
        const b=typeof atob==='function'?atob(data.fireAge):Buffer.from(data.fireAge,'base64').toString('binary')
        if(b.length===N)for(let i=0;i<N;i++)s.fireAge[i]=b.charCodeAt(i)
      }
    }catch{}
    const d=data.lineage
    if(!d)return
    const L=s.lineage,herdIds=new Set(s.herds.map(h=>h.id))
    L.nextId=Math.max(1,Math.floor(num(d.nextId,1)))
    L.animals=(Array.isArray(d.animals)?d.animals:[]).slice(0,1200).filter(a=>LIFE[a?.k]).map(a=>{
      const x={id:Math.floor(num(a.id)),k:a.k,herd:Math.floor(num(a.herd)),name:str(a.name),sex:a.sex==='M'?'M':'F',born:Math.floor(num(a.born)),
        mother:a.mother==null?null:Math.floor(num(a.mother)),alive:!!a.alive&&herdIds.has(Math.floor(num(a.herd))),calves:Math.max(0,Math.floor(num(a.calves))),
        seen:num(a.seen,-999),photos:Math.max(0,Math.floor(num(a.photos)))}
      if(a.role)x.role='lead'
      if(a.immigrant)x.immigrant=true
      if(a.lastCalf!=null)x.lastCalf=num(a.lastCalf)
      if(!x.alive){x.died=num(a.died,s.day);x.cause=str(a.cause,20)||'unknown'}
      if(a.firstPhoto!=null)x.firstPhoto=num(a.firstPhoto)
      return x
    })
    const map=(o,f)=>{const r={};for(const [key,v] of Object.entries(o||{}))if(herdIds.has(+key))r[key]=f(v);return r}
    L.names=map(d.names,v=>str(v));L.led=map(d.led,v=>Math.floor(num(v)));L.prev=map(d.prev,v=>Math.floor(num(v)))
    L.news=map(d.news,v=>(Array.isArray(v)?v:[]).slice(-12).map(n=>({day:num(n?.day),text:str(n?.text,200)})))
    L.used=(Array.isArray(d.used)?d.used:[]).slice(-400).map(v=>str(v))
    L.history=(Array.isArray(d.history)?d.history:[]).slice(-100).map(y=>({year:Math.floor(num(y.year)),est:y.est&&typeof y.est==='object'?Object.fromEntries(Object.entries(y.est).map(([key,v])=>[key,v==null?null:num(v)])):{},
      truth:y.truth&&typeof y.truth==='object'?Object.fromEntries(Object.entries(y.truth).map(([key,v])=>[key,num(v)])):{},rain:y.rain==null?null:num(y.rain),
      soil:y.soil==null?null:num(y.soil),wood:y.wood==null?null:num(y.wood),trueSoil:num(y.trueSoil),trueWood:num(y.trueWood),climate:num(y.climate,1)}))
    for(const sp of Core.SPECIES){const g=d.genes?.[sp.k];if(g)L.genes[sp.k]={H:clamp(num(g.H,START_H[sp.k]),.05,.9)}}
    L.measured={};for(const [key,v] of Object.entries(d.measured||{}))if(LIFE[+key])L.measured[key]={H:clamp(num(v?.H),0,1),day:num(v?.day)}
    // Herds with no known animals yet (older saves) get founded now.
    const rand=Core.rng(s.seed*7+s.day)
    for(const h of s.herds)if(!L.animals.some(a=>a.alive&&a.herd===h.id))found(s,h,rand)
  }}
Core.extend(plugin)

// When a herd is seen, its news comes in and its known animals are seen.
Sci?.hooks.push((s,h)=>{
  const L=s.lineage
  if(!L)return
  for(const a of L.animals)if(a.herd===h.id&&a.alive)a.seen=s.day
  const q=L.news[h.id]
  if(q?.length){for(const n of q)log(s,'Field notes: '+n.text);delete L.news[h.id]}
})

// ---------- Actions ----------
function measure(s,k){
  const g=s.lineage.genes[k]
  if(!g)return null
  const r={H:clamp(g.H+(Math.random()-.5)*.04,0,1),day:s.day}
  s.lineage.measured[k]=r
  return r
}
function translocationCheck(s,k){
  const T=TRANSLOCATE[k]
  if(!T)return {ok:false,reason:'Not available.'}
  if(Core.reserveArea(s)<T.km2)return {ok:false,reason:'Needs a reserve of at least '+T.km2+' km².'}
  if(k===7&&!s.herds.some(h=>h.k===7))return {ok:false,reason:'There is no pride for them to join.'}
  return {ok:true,cost:Math.round(T.cost*Core.DIFFICULTY[s.difficulty].cost)}
}
function translocate(s,k,random=Math.random){
  const T=TRANSLOCATE[k],q=translocationCheck(s,k)
  if(!q.ok)return {ok:false,message:q.reason}
  if(!Core.spend(s,q.cost,'Translocation'))return {ok:false,message:T.name+' cost '+money(q.cost)+'.'}
  const g=s.lineage.genes[k],Ne=s.herds.some(h=>h.k===k)?effective(s,k):0
  g.H=Ne?(g.H*Ne+.82*T.n*1.5)/(Ne+T.n*1.5):START_H[k]
  if(k===7){
    const pride=s.herds.filter(h=>h.k===7).sort((a,b)=>near(a,CAMP)-near(b,CAMP))[0]
    takeover(s,pride,2,random,true)
    return {ok:true,message:'The new males have taken over '+herdName(s,pride.id)+'.'}
  }
  const host=k===4?s.herds.filter(h=>h.k===4&&s.reserveCov[Core.cellOf(h)]>.3).sort((a,b)=>near(a,CAMP)-near(b,CAMP))[0]:null
  if(host){
    for(let j=0;j<T.n;j++)born(s,host,{sex:j%2?'M':'F',years:6+random()*6,immigrant:true},random)
    host.count=alive(s,host.id).length
    s.lineage.prev[host.id]=host.count
    return {ok:true,message:'Two rhinos released to join '+herdName(s,host.id)+'.'}
  }
  const h=addHerd(s,k,{x:CAMP.x+1,y:CAMP.y+.8},T.n,random,true)
  log(s,T.name+' released near camp: '+herdName(s,h.id)+'.')
  return {ok:true,message:T.name+' released: '+herdName(s,h.id)+'.'}
}
// A photo from the camp patch is matched to a known animal of that species.
function identify(s,k,patchId){
  const L=s.lineage
  if(!L||!LIFE[k])return null
  const pool=L.animals.filter(a=>a.alive&&a.k===k)
  if(!pool.length)return null
  pool.sort((a,b)=>near(herdOf(s,a.herd)||CAMP,CAMP)-near(herdOf(s,b.herd)||CAMP,CAMP)||a.id-b.id)
  const a=pool[Math.abs(patchId)%Math.min(pool.length,6)]
  a.photos++
  a.firstPhoto??=s.day
  return describe(s,a.id)
}
function describe(s,id){
  const L=s.lineage,a=L?.animals.find(x=>x.id===id)
  if(!a)return null
  const L2=LIFE[a.k],y=age(s,a),mother=a.mother!=null?L.animals.find(x=>x.id===a.mother):null
  const stage=y<1?(a.k===7||a.k>=9?'cub':'calf'):y<L2.mature?'young':y>.75*L2.life?'elder':'adult'
  return {id:a.id,k:a.k,name:a.name,sex:a.sex==='F'?'female':'male',age:Math.floor(y),stage,alive:a.alive,
    leader:!!a.role,role:a.role?L2.role||'leader':'',herd:herdName(s,a.herd),mother:mother?.name||null,calves:a.calves,
    seen:a.seen,died:a.died,cause:a.cause?causeText(a.cause):null,immigrant:!!a.immigrant,firstPhoto:a.firstPhoto,photos:a.photos||0}
}
function family(s,id){
  const L=s.lineage,a=L.animals.find(x=>x.id===id)
  if(!a)return []
  const kids=L.animals.filter(x=>x.mother===id)
  return kids.map(x=>({...describe(s,x.id),grandchildren:L.animals.filter(y=>y.mother===x.id).length}))
}
// What the director knows: animals seen in the past year, and when.
function known(s,k){
  const L=s.lineage
  return L.animals.filter(a=>a.k===k&&(a.photos||s.day-a.seen<360||!a.alive&&a.seen>=0)).map(a=>({...describe(s,a.id),lastSeen:a.seen}))
}

const api={LIFE,TRANSLOCATE,START_H,identify,describe,family,known,translocate,translocationCheck,measure,herdName,age,alive,effective}
Core.Lineage=api
root.RainwardLineage=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

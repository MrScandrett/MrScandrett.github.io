const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d')
c.scale(2,2)
let safari,flat=false,skyTime=9,lighting=0
const months='November December January February March April May June July August September October'.split(' ')
const rain=[.7,.8,.34,.27,.77,1,.85,.46,.1,.04,.08,.19]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
// Ground coordinates use twelve map units per meter. The HUD remains 960 × 600.
const units=12,W=95*units,H=60*units
const cols=Math.ceil(W/64),rows=Math.ceil(H/64)
const mapScale=Math.min(960/W,600/H),margin=(960-W*mapScale)/2
const river=y=>W-122+42*Math.sin(y/119)+18*Math.sin(y/52)
const pools=[{x:335,y:155,r:45},{x:516,y:460,r:55},{x:655,y:634,r:40,spring:true}]
const hasWater=p=>p?.spring||rain[month]>.2
const base={x:W-255,y:294}
const permanent=p=>river(p.y)-p.x-32
function bank(p){
  let q={x:river(p.y)-38,y:p.y}
  for(const pool of pools)if(hasWater(pool)){
    const d=distance(p,pool)||1
    if(d-pool.r<distance(p,q))q={x:pool.x+(p.x-pool.x)*(pool.r+6)/d,y:pool.y+(p.y-pool.y)*(pool.r+6)/d}
  }
  return q
}
// Irregular vegetation samples measure local forage. They impose no movement boundaries.
let rng=339
const rand01=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296)
const plots=[]
while(plots.length<215){
  const x=20+rand01()*(W-160),y=22+rand01()*(H-44),p={x,y}
  if(permanent(p)<14||pools.some(q=>distance(p,q)<q.r+10)||distance(p,base)<43||plots.some(q=>distance(p,q)<32))continue
  plots.push({x,y,i:plots.length,type:rand01()<.24?'Woodland':'Grassland'})
}
// Leave open floodplain approaches between the groves, including in the dry season.
const passage=p=>Math.abs(p.y-105)<41||Math.abs(p.y-377)<41||Math.abs(p.y-540)<41||permanent(p)<74
for(const p of plots)if(passage(p))p.type='Grassland'
const trees=plots.filter(p=>p.type==='Woodland')
const nearest=(point,list)=>list.reduce((a,b)=>distance(a,point)<distance(b,point)?a:b)
let month,tool,grid,selected,animals,progress,trail,following,drag
// The greater reserve (region, money, zones, herds) lives in reserve-core.js;
// the director's headquarters in director.js. Both are optional to this file.
const Core=window.RainwardCore,Director=window.RainwardDirector,Kit=window.RainwardKit
let reserve,covered=false
const fee=n=>Math.round(n*Core.DIFFICULTY[reserve.difficulty].cost)
const dollars=n=>'$'+Math.round(n).toLocaleString('en-US')
const pay=(n,category)=>Core.spend(reserve,fee(n),category)
const species=['Plains zebra','Blue wildebeest','Giraffe','African savanna elephant','Black rhinoceros','Thomson’s gazelle','African buffalo','Lion','Spotted hyena','Hippopotamus','White-backed vulture','Red-billed oxpecker','Termite colony']
const fieldNotes=[
  'Watch for single hoofprints and mixed groups of grazers.',
  'Look for cloven prints and warnings shared with zebras.',
  'A high browser that can reach foliage above the grass.',
  'Eats grass and browse. A feeding elephant can open up a tree canopy.',
  'A solitary browser. Look for its pointed upper lip and two horns.',
  'This small grazer favors short pasture, including regrowth after grazing.',
  'A bulk grazer that removes more grass per bite than a gazelle.',
  'A stalking predator. Notice how a close approach displaces grazers.',
  'A hunter and scavenger. Watch it switch between tracking and carrion.',
  'Hippos carry nutrients from land to water. This view models their river activity.',
  'This scavenger circles over carrion and descends to feed.',
  'Watch the bird ride a buffalo and pick ticks from its hide.',
  'Decomposers recycle plant litter. Nearby grass receives a local growth bonus.'
]
const isBrowser=a=>a.k===2||a.k===4
const isGrazer=a=>[0,1,5,6].includes(a.k)
const moundSite={x:201,y:369,r:14}
let visitors=[],carrion
function census(){return animals.concat(visitors)}
function populateVisitors(){
  visitors=[]
  for(const [k,x,y,r] of [[7,88,455,18],[8,232,75,14],[9,river(370),370,19],[10,120,360,0],[11,570,90,0],[12,moundSite.x,moundSite.y,14]]){
    const a={id:animals.length+visitors.length,k,x,y,r,heading:0,vx:0,vy:0,mode:['Patrolling','Tracking','Wallowing','Circling','Picking ticks','Recycling litter'][k-7],think:0}
    if(k<9)settle(a)
    visitors.push(a)
  }
  for(const b of animals)if(b.k===6)b.ticks=18
  carrion={x:170,y:100,food:1}
  updateVisitors(0)
}
function updateVisitors(dt){
  const t=traces.time
  for(const a of visitors){
    if(a.k===12)continue
    if(a.k===11){
      const hosts=animals.filter(b=>b.k===6)
      if(!a.host||a.host.ticks<1)a.host=hosts.reduce((l,r)=>l.ticks>r.ticks?l:r)
      const b=a.host
      b.ticks=Math.max(0,b.ticks-dt*1.4)
      a.x=b.x;a.y=b.y;a.heading=b.heading
      a.mode=b.ticks>1?'Picking ticks':'Perched'
      continue
    }
    if(a.k===10){
      const angle=t*.65,feeding=carrion.food>0
      const radius=feeding?Math.min(100,Math.max(3,100-(t%24)*14)):128
      const tx=carrion.x+Math.cos(angle)*radius,ty=carrion.y+Math.sin(angle)*radius*.55
      const fraction=Math.min(1,dt*128/(Math.hypot(tx-a.x,ty-a.y)||1))
      a.x+=(tx-a.x)*fraction;a.y+=(ty-a.y)*fraction
      a.height=.09+radius*.008;a.heading=-angle-Math.PI/2
      a.mode=radius<8&&distance(a,carrion)<12?'Scavenging':'Circling'
      if(a.mode==='Scavenging')carrion.food=Math.max(0,carrion.food-dt*.088)
      continue
    }
    if(a.k===9){
      const y=H/2+H*.39*Math.sin(t*.068+.34)
      a.heading=Math.atan2(a.y-y,river(y)-a.x)
      a.y=y;a.x=river(y)
      a.mode=Math.sin(t*.62)>.6?'Surfacing':'Wallowing'
      if(dt&&Math.floor(t/4)>Math.floor((t-dt)/4)){
        traces.rings[traces.ringIndex++%ringLimit]={x:a.x,y:a.y,time:t,heading:a.heading}
      }
      continue
    }
    const hunting=(t+a.id*2)%35<11
    const scavenging=a.k===8&&carrion.food>0
    a.think-=dt
    if(a.think<=0||!a.goal){
      a.think=1.5
      a.goal=scavenging?carrion:hunting?nearest(a,animals.filter(isGrazer)):
        plots[(Math.floor(t/12)*19+a.id*7)%plots.length]
    }
    const d=distance(a,a.goal)
    const eats=scavenging&&d<30
    if(eats)carrion.food=Math.max(0,carrion.food-dt*.19)
    a.mode=eats?'Scavenging':scavenging?'Seeking carrion':hunting?'Stalking':d<32?'Resting':'Patrolling'
    const lastX=a.x,lastY=a.y,old=a.heading
    if(d>30&&!eats&&dt){
      const angle=Math.atan2(a.y-a.goal.y,a.goal.x-a.x)
      for(const offset of [0,.65,-.65,1.3,-1.3,1.75,-1.75]){
        const yaw=angle+offset
        const x=a.x+Math.cos(yaw)*dt*(hunting?22:13),y=a.y-Math.sin(yaw)*dt*(hunting?22:13)
        if(!clearAt(a,x,y))continue
        a.x=x;a.y=y;a.heading=yaw;break
      }
    }
    if(dt){
      a.vx=(a.x-lastX)/dt;a.vy=(a.y-lastY)/dt
      locomotion(a,dt,a.x-lastX,a.y-lastY,a.heading-old)
    }
  }
}

function survey(){
  const reserve=protectedLand()
  quality=Math.floor(reserve.reduce((s,p)=>s+p.health,0)/reserve.length)
  const open=reserve.filter(p=>p.health>=50&&p.food>=35&&!p.rest)
  progress=[trail.some(p=>p.x<75),open.filter(p=>p.type==='Grassland'&&distance(p,bank(p))<235).length,open.filter(p=>p.type==='Woodland').length]
}
let herds
function formHerds(){
  herds=[]
  for(const key of new Set(animals.map(a=>a.herd))){
    const members=animals.filter(a=>a.herd===key)
    if(members.length===1)continue
    const mother=members.find(a=>!a.young&&!a.male),young=members.find(a=>a.young)
    const herd={members,mother,young,leader:mother,home:members[0].x,lane:members[0].y}
    mother.offspring=young
    young.mother=mother
    for(const a of members)Object.assign(a,{group:herd,alert:0,signal:null,alarmCooldown:0})
    herds.push(herd)
  }
  seasonalMovement()
}
function seasonalMovement(){
  for(const h of herds){
    const browsers=h.mother.k===2,dry=rain[month]<=.2
    h.destination=browsers?'Local woodland':dry?'River grassland':'Rain-fed plains'
    const x=browsers?h.home:dry?W-250:Math.min(480,h.home*.73)
    // Choose a feeding area, leaving the final approach to individual navigation.
    const sites=plots.filter(p=>!p.rest&&(p.type==='Woodland')===browsers)
    const value=p=>p.food*.64-Math.abs(p.x-x)*.42-Math.abs(p.y-h.lane)*.23
    h.goal=sites.length?sites.reduce((a,b)=>value(a)>value(b)?a:b):h.mother
    const score=a=>a.energy-.6*a.fear-.35*a.thirst-.22*distance(a,h.goal)+.6*a.memory.size
    h.leader=h.members.filter(a=>!a.young).reduce((a,b)=>score(a)>score(b)?a:b)
  }
}
// Only direct witnesses give a warning. A startled neighbor cannot relay it forever.
function warnNeighbors(witness,danger){
  if(witness.alarmCooldown>0)return
  witness.alarmCooldown=4
  for(const b of animals){
    if(b===witness||b.alert>0)continue
    const mixed=witness.k!==b.k&&isGrazer(witness)&&isGrazer(b)
    if(!witness.group||b.group!==witness.group&&!mixed)continue
    if(distance(witness,b)>(mixed?118:155))continue
    b.alert=mixed?1.3:2
    b.fear=Math.max(b.fear,mixed?26:40)
    b.signal=witness
    b.threat={x:danger.x,y:danger.y}
  }
}
function socialChoice(a){
  const h=a.group
  if(a.alert>0&&a.fear>12&&a.energy>30){
    a.mode='On watch'
    a.p={x:a.x,y:a.y}
    return true
  }
  if(!h)return false
  if(a.energy<43||a.fear>30)return false
  const partner=a.mother||a.offspring
  if(partner&&distance(a,partner)>(a.young?86:145)){
    a.mode=a.young?'Following mother':'Returning to young'
    a.p={x:partner.x,y:partner.y}
    return true
  }
  if(a.energy<56||a.k===2||a.thirst>48)return false
  if(a===h.leader&&distance(a,h.goal)>135){
    a.mode='Leading herd'
    a.p={x:h.goal.x,y:h.goal.y}
    return true
  }
  if(a!==h.leader&&distance(a,h.leader)>140&&!a.young){
    a.mode='Following leader'
    a.p={x:h.leader.x,y:h.leader.y}
    return true
  }
  return false
}
function populate(){
  visitors=[];animals=[]
  for(const [k,x,y,count] of [[0,450,250,6],[1,610,409,7],[2,290,340,4],[0,155,190,5],[1,510,111,5],[3,372,482,2],[4,126,270,1],[5,184,498,4],[6,552,208,3]]){
    for(let j=0;j<count;j++){
      const a={x:x+34*Math.cos(j*2.4),y:y+34*Math.sin(j*2.4),k,herd:x,id:animals.length,vx:0,vy:0,heading:0,thirst:15+j*11,energy:44+j*4,think:0,mode:'Exploring'}
      a.wet=0;a.mud=0
      a.young=count>1&&j===count-1
      a.male=count>2&&j%3===0
      Object.assign(a,{r:(k===2?31:28)*sizeOf(a),heat:12+j*4,fear:0,curious:j,
        memory:new Map(),blocked:0,side:j%2?1:-1,last:{x:a.x,y:a.y}})
      settle(a)
      animals.push(a)
    }
  }
}
const rocks=plots.filter(p=>p.type==='Grassland'&&p.i%6===0&&!passage(p))
const barriers=[moundSite,
  ...trees.map(p=>({x:p.x,y:p.y,r:10})),
  ...rocks.map(p=>({x:p.x,y:p.y+3,r:18})),
  {x:base.x,y:base.y,r:32},{x:base.x-45,y:base.y+4,r:25},
  {x:base.x+25,y:base.y+19,r:10}
]
const overlaps=(x,y,b,r)=>(x-b.x)**2+(y-b.y)**2<(b.r+r)**2
const nearby=Array.from({length:cols*rows},(_,i)=>{
  const x=(i%cols)*64+32,y=Math.floor(i/cols)*64+32
  return barriers.filter(b=>Math.abs(b.x-x)<b.r+65&&Math.abs(b.y-y)<b.r+65)
})
function clearAt(a,x,y){
  const r=a.r
  if(x<r||y<r||y>H-r||x>river(y)-32-r*1.22)return false
  for(const p of pools)if(hasWater(p)&&overlaps(x,y,p,r))return false
  for(const b of nearby[(x>>6)+cols*(y>>6)])if(overlaps(x,y,b,r))return false
  for(const b of animals)if(a!==b&&Math.abs(x-b.x)<r+b.r&&overlaps(x,y,b,r))return false
  for(const b of visitors)if(b!==a&&b.k<9&&overlaps(x,y,b,r))return false
  for(const b of teams)if(b.target&&!b.onFoot&&overlaps(x,y,b,r))return false
  return true
}
// Spawn and seasonal flood recovery use the same footprint as movement.
function settle(a){
  if(clearAt(a,a.x,a.y))return
  for(let i=1;i<18000;i++){
    const angle=i*2.39996323+a.id,range=5*Math.sqrt(i)
    const x=a.x+range*Math.cos(angle),y=a.y+range*Math.sin(angle)
    if(clearAt(a,x,y)){
      Object.assign(a,{x,y,vx:0,vy:0,motion:null,think:0})
      return
    }
  }
  throw Error('No open ground for animal '+a.id)
}
// Search clear passages only when direct steering is obstructed. Navigation samples
// are invisible and never constrain positions, boundaries or user input.
function lineOpen(a,from,to){
  const n=Math.ceil(distance(from,to)/5)
  for(let j=1;j<=n;j++)if(!clearAt(a,from.x+(to.x-from.x)*j/n,from.y+(to.y-from.y)*j/n))return false
  return true
}
function route(a){
  const water=a.mode==='Seeking water'
  const goal=a.p
  const range=water?a.r+11:a.mode==='Seeking shade'?46:a.k===2?45:38
  const cost=p=>water?distance(p,bank(p)):distance(p,goal)
  if(cost(a)<=range)return null
  const length=distance(a,goal)||1
  const approach={x:goal.x+(a.x-goal.x)*range/length,y:goal.y+(a.y-goal.y)*range/length}
  if(cost(approach)<=range+1&&lineOpen(a,a,approach))return null
  const origin={x:a.x,y:a.y,ix:0,iy:0}
  let best=origin,minimum=cost(a)
  const queue=[origin],seen=new Set([0])
  for(let k=0;k<queue.length&&k<1500;k++){
    const p=queue[k]
    const score=cost(p)
    if(score<minimum){best=p;minimum=score}
    if(score<=range)break
    for(const [dx,dy] of directions){
      const ix=p.ix+dx,iy=p.iy+dy,key=ix*256+iy
      if(seen.has(key))continue
      const x=a.x+ix*10,y=a.y+iy*10
      if(!clearAt(a,x,y)){seen.add(key);continue}
      if(!clearAt(a,(p.x+x)/2,(p.y+y)/2))continue
      seen.add(key);queue.push({ix,iy,x,y,prev:p})
    }
  }
  if(best===origin)return null
  // Keep bends across decisions instead of rediscovering a different detour each time.
  const path=[]
  for(let node=best;node!==origin;node=node.prev)path.push(node)
  a.route=path
  return nextBend(a)
}
function nextBend(a){
  while(a.route.length&&distance(a,a.route.at(-1))<6)a.route.pop()
  for(let i=0;i<a.route.length;i++)if(lineOpen(a,a,a.route[i])){
    const bend=a.route[i]
    a.route.length=i
    return bend
  }
  a.route=[]
  return null
}
const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
function perceptions(a,dt){
  const shelter=trees.some(p=>(p.x-a.x)**2+(p.y-a.y)**2<47**2)
  const dry=rain[month]<.25
  a.heat=clamp(a.heat+dt*(shelter?-8:(dry?1.55:.52)+Math.hypot(a.vx,a.vy)*.019),0,100)
  a.fear=Math.max(0,a.fear-16*dt)
  let danger
  for(const team of teams)if(team.target&&!team.onFoot&&distance(a,team)<(a.young?108:90)){
    if(!danger||distance(a,team)<distance(a,danger))danger=team
  }
  if(isGrazer(a))for(const predator of visitors){
    if(predator.k<9&&predator.mode==='Stalking'&&distance(a,predator)<83)danger=predator
  }
  a.alarmCooldown=Math.max(0,a.alarmCooldown-dt)
  a.alert=Math.max(0,a.alert-dt)
  if(a.mode==='On watch'&&!a.alert)a.think=0
  if(danger){
    warnNeighbors(a,danger)
    a.alert=0
    const d=distance(a,danger)||1
    a.fear=Math.min(100,a.fear+80*dt)
    a.mode='Fleeing'
    a.p={x:a.x+96*(a.x-danger.x)/d,y:a.y+96*(a.y-danger.y)/d}
    a.think=.45
  }
  a.curious-=dt
  if(a.mode==='Seeking shade'&&shelter){a.mode='Cooling';a.think=1}
  if(a.mode==='Cooling'&&(!shelter||a.heat<32))a.think=0
  if(a.mode==='Seeking water'&&a.source!==-1&&!hasWater(pools[a.source]))a.think=0
}
function decide(a){
  if(a.thirst>Math.max(36,69-distance(a,bank(a))*.085)||a.mode==='Seeking water'&&a.thirst>10){
    a.mode='Seeking water'
    a.p=bank(a)
    a.source=-1
    // Recall a previously used section of bank when it is still close and wet.
    if(a.waterMemory&&(a.waterMemory.source===-1||hasWater(pools[a.waterMemory.source]))&&
      distance(a,a.waterMemory)<distance(a,a.p)+10)a.p=a.waterMemory
    a.source=pools.findIndex(p=>distance(p,a.p)<p.r+14)
    return
  }
  if(a.mode==='Drinking'){
    const shore=bank(a),len=distance(a,shore)||1
    a.mode='Leaving water'
    a.p={x:a.x+78*(a.x-shore.x)/len,y:a.y+78*(a.y-shore.y)/len}
    return
  }
  if(a.energy>32&&(a.heat>74||a.mode==='Cooling'&&a.heat>32)){
    a.p=nearest(a,trees)
    a.mode=distance(a,a.p)<47?'Cooling':'Seeking shade'
    return
  }
  if(socialChoice(a))return
  if(a.energy>84||a.mode==='Resting'&&a.energy>73){a.mode='Resting';a.p={x:a.x,y:a.y};return}
  const group=a.group?.members||[a]
  const center={x:0,y:0}
  for(const b of group){center.x+=b.x/group.length;center.y+=b.y/group.length}
  if(distance(a,center)>210&&a.energy>40&&a.fear<20){
    a.p=center;a.mode='Rejoining herd';return
  }
  let best=-Infinity,explore=null,interest=-Infinity
  for(const p of plots){
    if(p.rest||(a.k!==3&&(p.type==='Woodland')!==isBrowser(a)))continue
    const d=distance(a,p),memory=a.memory.get(p)
    if(d<105)a.memory.set(p,{food:p.food,day:days})
    const value=d<105?p.food:memory?memory.food:51
    const familiarity=memory?Math.max(0,13-(days-memory.day)*.6):0
    const crowd=animals.filter(b=>b.p===p).length
    const score=value*.88-(rain[month]<=.2?Math.abs(permanent(p)-145)*.12:0)+p.health*.12+familiarity-d*(a.energy<35?.53:.23)-distance(center,p)*.09-crowd*11+(a.p===p?13:0)-(a.avoid===p?60:0)
    const kin=a.mother||a.offspring
    const family=kin?Math.max(0,130-distance(p,kin))*.13:0
    const migration=!a.group?0:Math.max(0,250-distance(p,a.group.goal))*(a.k===2?.02:.08)
    const mixed=a.k!==2&&animals.some(b=>b.k===1-a.k&&b.p?.type&&distance(p,b)<85)
    const niche=a.k===5?Math.max(0,22-Math.abs(p.food-50)*.6):a.k===3&&p.type==='Woodland'&&rain[month]<.25?18:0
    const preference=score+niche+family+migration+(mixed?4:0)
    if(preference>best){a.p=p;best=preference}
    if(!memory&&d<160&&d>55&&score>interest){explore=p;interest=score}
  }
  a.avoid=null
  if(explore&&a.energy>48&&a.thirst<55&&a.fear<10&&a.curious<=0){
    a.mode='Investigating';a.p=explore;a.curious=18+a.id%9
  }else a.mode='Foraging'
}
// Footfall offsets ordered left hind, left fore, right hind, right fore.
// The calendar is accelerated, so stride lengths are in scene units.
const rhythms={
  Walk:{beat:[0,.25,.5,.75],contact:.64,stride:.235},
  'Lateral walk':{beat:[0,.14,.5,.64],contact:.67,stride:.37},
  Trot:{beat:[0,.5,.5,0],contact:.46,stride:.32},
  Gallop:{beat:[0,.42,.14,.56],contact:.30,stride:.43}
}
const sizeOf=a=>a.k>=3?[.94,.79,.43,.74,.6,.53,.79,.42,.26,.44][a.k-3]*(a.young?.66:1):.66*(a.young?.68:a.male?(a.k===2?1.11:a.k===1?1.08:1.025):1)*(a.k===1?.93:1)
// All secondary motion uses simulated time so camera changes and pause freeze the pose.
function mannerisms(a,t){
  const id=a.id+1,clock=reduced?0:t,seed=id*2.39996
  const rest=a.motion?.rest??Number(a.mode==='Resting')
  const bite=a.motion?.bite??Number(a.mode==='Grazing'||a.mode==='Browsing')
  const effort=a.motion?.strength||0
  // Vary intervals within a repeating window so herd members do not move in unison.
  function pulse(key,interval,duration){
    if(reduced)return 0
    const time=clock+seed*key
    const window=Math.floor(time/interval)
    const start=(interval-duration)*(.5+.48*Math.sin(window*17.31+key*seed))
    const f=clamp((time-window*interval-start)/duration,0,1)
    return Math.sin(Math.PI*f)**2
  }
  const breath=Math.sin(clock*(1.95+.21*Math.cos(seed))+seed)
  const blink=pulse(1.2,3.7+.7*Math.sin(seed),.24)
  const flickL=pulse(2.3,2.84,.43),flickR=pulse(3.5,3.22,.37)
  const swat=pulse(4.6,3.8+.8*Math.cos(seed),.86)-pulse(5.3,5.71,.77)
  const chewPhase=clock*(a.k===0?7.9:6.2)+seed
  const chewing=Math.min(1,bite+(a.k!==0?rest*.76:0))
  const chew=chewing*(.5-.5*Math.cos(chewPhase))
  const grind=Math.sin(chewPhase)*chewing
  let look=(pulse(6.1,6.5,2.5)-pulse(8.4,8.3,3.1))*.5
  if(a.alert&&a.threat){
    const bearing=Math.atan2(a.y-a.threat.y,a.threat.x-a.x)-a.heading
    look=clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing)),-.65,.65)
  }
  for(const ranger of teams)if(ranger.target&&!ranger.onFoot){
    const d=distance(a,ranger)
    if(d<115){
      const angle=Math.atan2(a.y-ranger.y,ranger.x-a.x)-a.heading
      const turn=clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-.66,.66)
      look+=(turn-look)*clamp((115-d)/56,0,1)
    }
  }
  const still=1-effort
  return {rest,breath,blink,flickL,flickR,swat,chew,grind,
    look:look*still*(1-bite),nod:(breath*.009+chew*.009)*still}
}
// Event times come from the movement integrator, independent of camera and frame rate.
const trackLimit=1024,ringLimit=48
const traces={time:0,steps:[],rings:[],stepIndex:0,ringIndex:0}
const tufts=plots.filter(p=>p.type==='Grassland').flatMap(p=>
  Array.from({length:14},(_,i)=>{
    const angle=i*2.39996+p.i,rad=10*Math.sqrt(i+.2)
    return {p,x:p.x+rad*Math.cos(angle),y:p.y+rad*Math.sin(angle),
      angle,pressed:-Infinity,lean:0,height:.055+.048*Math.sin(angle)**2}
  }).filter(b=>permanent(b)>4&&!pools.some(p=>distance(p,b)<p.r+4)))
const grassBins=Array.from({length:cols*rows},(_,i)=>tufts.filter(b=>
  Math.abs(b.x-(i%cols*64+32))<46&&Math.abs(b.y-(Math.floor(i/cols)*64+32))<46))
function resetTraces(){
  traces.time=traces.stepIndex=traces.ringIndex=0
  traces.steps.length=traces.rings.length=0
  for(const b of tufts)b.pressed=-Infinity
}
function waterContact(a){
  const edge=bank(a)
  const d=distance(a,edge)||1
  // Move a little beyond the dry approach point so wavelets start inside water.
  const x=edge.x+(edge.x-a.x)*16/d,y=edge.y+(edge.y-a.y)*16/d
  traces.rings[traces.ringIndex++%ringLimit]={x,y,time:traces.time,heading:a.heading}
  a.wet=1
  a.mud=Math.min(1,a.mud+.22)
}
function hoofStrike(a,foot,gait){
  const x=foot.x*78,y=foot.z*78
  const shore=distance({x,y},bank({x,y}))
  const damp=shore<18||rain[month]>.64
  const size=sizeOf(a)
  if(damp)a.mud=Math.min(1,a.mud+(shore<18?.08:.012))
  if(shore<12)a.wet=Math.min(1,a.wet+.15)
  const dust=!damp&&rain[month]<.25&&gait!=='Standing'&&gait!=='Walk'&&gait!=='Lateral walk'
  const mark={x,y,size,split:[1,2,5,6].includes(a.k),heading:a.heading,time:traces.time,
    duration:damp?8:4,damp,dust,force:gait==='Gallop'?1:.6}
  traces.steps[traces.stepIndex++%trackLimit]=mark
  for(const b of grassBins[(x>>6)+cols*(y>>6)]||[]){
    if((b.x-x)**2+(b.y-y)**2<144){b.pressed=traces.time;b.lean=a.heading}
  }
}
function growth(b){
  const release=clamp((traces.time-b.pressed)/2.5,0,1)
  return (.12+.88*b.p.food/100)*(.17+.83*release)
}
function fieldMap(){
  for(const b of tufts){
    const h=growth(b)*b.height*72
    const bend=Math.max(0,1-(traces.time-b.pressed)/2.5)
    const dx=Math.cos(b.angle)*2+Math.cos(b.lean)*bend*5
    line(b.p.food>45?'#59742699':'#9a722e88',1,b.x,b.y,b.x+dx,b.y-h)
  }
  c.save()
  for(const m of traces.steps){
    const age=traces.time-m.time
    if(age>=m.duration)continue
    c.globalAlpha=.66*(1-age/m.duration)
    for(const side of m.split?[-1,1]:[0]){
      oval(m.x+Math.sin(m.heading)*side*.83,m.y+Math.cos(m.heading)*side*.83,
        2.7*m.size,(m.split?.92:2.1)*m.size,m.damp?'#502d1a':'#88602e',-m.heading)
    }
    if(m.dust&&!reduced&&age<.69){
      c.globalAlpha=.4*(1-age/.69)
      oval(m.x+age*6,m.y-age*10,3+age*10,2+age*6,'#ffda99')
    }
  }
  if(!reduced)for(const r of traces.rings){
    const age=traces.time-r.time
    if(age>=1.2)continue
    c.globalAlpha=1-age/1.2;c.strokeStyle='#c9fcf6';c.lineWidth=1.4
    c.beginPath();c.ellipse(r.x,r.y,1+age*9,1+age*7,0,0,Math.PI*2);c.stroke()
  }
  c.restore()
}
function locomotion(a,dt,dx,dy,turn){
  const scale=sizeOf(a),g=a.k===2
  const travel=Math.hypot(dx/78,dy/78)/scale
  const rate=travel/dt
  const m=a.motion??={phase:a.id*.381%1,feet:[],strength:0,dip:0,lean:0,gait:'Standing'}
  const soften=1-Math.exp(-dt*8)
  const lowering=a.mode==='Grazing'||a.mode==='Drinking'
  const resting=a.mode==='Resting'&&rate<.05
  const eating=a.mode==='Grazing'||a.mode==='Browsing'
  m.rest=(m.rest||0)+(Number(resting)-(m.rest||0))*(1-Math.exp(-dt*3))
  m.bite=(m.bite||0)+(Number(eating)-(m.bite||0))*soften
  m.dip+=((lowering?1:0)-m.dip)*soften
  m.lean+=(clamp(turn/dt,-2,2)*.008-m.lean)*soften
  // Separate entry/exit speeds keep a herd from switching gait at every small correction.
  const runAt=(g?.39:a.k===1?.43:.45)-(m.gait==='Gallop'?.04:0)
  const gait=rate>runAt?'Gallop':g?'Lateral walk':rate>(m.gait==='Trot'?.225:.26)?'Trot':'Walk'
  const rhythm=rhythms[gait]
  const stride=rhythm.stride*(g&&gait==='Gallop'?1.48:a.k===1?.91:1)
  const distance=travel+Math.abs(turn)*.09
  m.gait=distance/dt>.03?gait:'Standing'
  m.strength+=(clamp(distance/dt*9,0,1)-m.strength)*soften
  m.phase=(m.phase+distance/stride)%1
  const co=Math.cos(a.heading),si=Math.sin(a.heading)
  for(let j=0;j<4;j++){
    const fore=j%2,side=j<2?-1:1
    const spread=g&&fore?m.dip:0
    const u=(fore?.116:-.116)+spread*.095,w=side*(.05+spread*.194)
    const centerX=a.x/78+scale*(co*u+si*w),centerZ=a.y/78+scale*(co*w-si*u)
    const foot=m.feet[j]??={x:centerX,z:centerZ,lift:0}
    const phase=(m.phase+1-rhythm.beat[j])%1
    const swing=phase>=rhythm.contact&&m.gait!=='Standing'
    if(swing){
      if(!foot.air){foot.startX=foot.x;foot.startZ=foot.z;foot.air=true}
      const f=(phase-rhythm.contact)/(1-rhythm.contact),ease=f*f*(3-2*f)
      const lead=stride*rhythm.contact*.5*scale
      foot.x=foot.startX+(centerX+co*lead-foot.startX)*ease
      foot.z=foot.startZ+(centerZ-si*lead-foot.startZ)*ease
      foot.lift=Math.sin(Math.PI*f)*(gait==='Gallop'?.066:g?.049:.039)
    }else{
      // World-space contact anchors stay fixed until lift-off or a corrective step.
      if(foot.air)hoofStrike(a,foot,gait)
      foot.air=false
      foot.lift*=Math.max(0,1-dt*24)
      const error=Math.hypot(centerX-foot.x,centerZ-foot.z)/scale
      if(error>(g?.149:.105)||m.gait==='Standing'||spread>.01){
        foot.x+=(centerX-foot.x)*soften
        foot.z+=(centerZ-foot.z)*soften
      }
    }
    const x=(foot.x-a.x/78)/scale,z=(foot.z-a.y/78)/scale
    foot.u=x*co-z*si;foot.w=z*co+x*si
  }
}
function move(dt){
  // Bound motion even if fast-forward or a delayed frame supplies a large interval.
  if(dt>.05){for(let left=dt;left>1e-8;left-=.05)move(Math.min(left,.05));return}
  traces.time+=dt
  updateVisitors(dt)
  for(const team of teams)if(team.target&&team.travel){
    const d=distance(team,team.target),step=Math.min(1,60*dt/(d||1))
    const x=team.x+(team.target.x-team.x)*step,y=team.y+(team.target.y-team.y)*step
    if(!animals.concat(visitors.slice(0,2)).some(a=>overlaps(x,y,a,team.r))){
      team.x=x;team.y=y
      team.travel=Math.ceil(distance(team,team.target)/60)
      team.wait=0
    }else{
      team.wait+=dt
      if(team.wait>=.8){
        team.onFoot=true
        team.work+=team.travel
        team.travel=0
      }
    }
  }
  for(const a of animals){
    a.wet=Math.max(0,a.wet-dt*(rain[month]<.25?.32:.16))
    a.mud=Math.max(0,a.mud-dt*(rain[month]>.8?.15:.036))
    a.thirst=Math.min(100,a.thirst+dt*(a.k===2?.64:1.22)*(rain[month]<.2?1.4:1)*(1+a.heat*.003))
    a.energy=Math.max(0,a.energy-dt*(a.mode==='Fleeing'?2.5:.94))
    a.think-=dt
    perceptions(a,dt)
    if(a.mode==='Seeking water'&&a.waypoint&&a.think<=0&&rain[month]<=.2&&(a.source===-1||hasWater(pools[a.source]))&&lineOpen(a,a,a.waypoint))a.think=.55
    if(a.think<=0||a.p?.rest){
      decide(a);a.think=1.4+(a.id%7)*.13
      a.waypoint=null;a.route=[]
      if(a.mode==='Seeking water'||a.mode==='Seeking shade'||a.detour){
        a.waypoint=route(a)
        a.detour=false
      }
    }
    if(a.mode==='Fleeing'||a.mode==='Cooling')a.waypoint=null
    if(a.waypoint&&distance(a,a.waypoint)<5){
      a.waypoint=nextBend(a)
      if(!a.waypoint)a.think=0
    }
    if(a.blockCount>=2&&!a.waypoint){
      a.blockCount=0
      a.waypoint={x:a.x+65*Math.cos(a.id+days),y:a.y+65*Math.sin(a.id+days)}
    }
    const d=distance(a,a.p)||.001
    const drinking=a.mode==='Seeking water'&&distance(a,bank(a))<a.r+12
    const feeding=d<(a.k===2?46:39)&&a.p.food>1&&a.mode!=='Seeking shade'&&a.mode!=='Cooling'
    if(drinking){
      waterContact(a)
      a.waterMemory={...bank(a),source:pools.findIndex(p=>distance(a,p)<p.r+a.r+16)}
      a.thirst=0;a.think=.75;a.mode='Drinking';a.p={x:a.x,y:a.y}
    }
    if(feeding){
      a.mode=a.p.type==='Woodland'?'Browsing':'Grazing'
      const bite=Math.min(a.p.food,dt*([.94,.94,.94,1.8,1.18,.55,1.35][a.k]))
      a.p.food-=bite;a.energy=Math.min(100,a.energy+bite*6)
    }
    const stop=a.mode==='On watch'||feeding||drinking||a.mode==='Resting'||a.mode==='Cooling'||a.mode==='Drinking'
    const target=a.waypoint||a.p
    const gap=distance(a,target)||.001
    const pace=stop?0:Math.min(gap*4,a.mode==='Fleeing'?48:a.mode==='Seeking water'?38:a.k===2?22:32)
    let vx=(target.x-a.x)/gap*pace,vy=(target.y-a.y)/gap*pace
    for(const b of animals)if(a!==b){
      const yieldBank=b.mode==='Seeking water'&&a.mode!=='Seeking water'&&a.mode!=='Drinking'
      const dx=a.x-b.x,dy=a.y-b.y,near=a.r+b.r+(yieldBank?36:9)
      if(dx*dx+dy*dy>=near*near)continue
      const len=Math.hypot(dx,dy)||1
      const push=(near-len)*(yieldBank?1.1:.73)/len
      vx+=dx*push;vy+=dy*push
    }
    const blend=1-Math.exp(-dt*5)
    a.vx+=(vx-a.vx)*blend;a.vy+=(vy-a.vy)*blend
    const speed=Math.min(48,Math.hypot(a.vx,a.vy))
    const lastX=a.x,lastY=a.y,lastHeading=a.heading
    const desired=Math.atan2(a.vy,a.vx)
    let moved=false
    // Try both tangents around an obstruction. Never commit an occupied position.
    for(const offset of [0,.55,-.55,1.15,-1.15,1.62,-1.62,2.1,-2.1]){
      const angle=desired+offset*a.side
      const x=a.x+Math.cos(angle)*speed*dt,y=a.y+Math.sin(angle)*speed*dt
      if(!clearAt(a,x,y))continue
      a.x=x;a.y=y;moved=true
      if(offset<0)a.side*=-1
      break
    }
    if(!moved){a.vx=0;a.vy=0}
    if(!stop&&pace>4){
      a.blocked+=dt
      if(a.blocked>2.5){
        if(distance(a,a.last)<10){
          a.avoid=a.p;a.waypoint=null;a.detour=true;a.think=0;a.side*=-1
          a.blockCount=(a.blockCount||0)+1
        }else a.blockCount=0
        a.last={x:a.x,y:a.y};a.blocked=0
      }
    }
    if(speed>2&&moved){
      const delta=Math.atan2(lastY-a.y,a.x-lastX)-a.heading
      a.heading+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta))*blend,-dt*3.6,dt*3.6)
      a.flip=a.x<lastX
    }
    locomotion(a,dt,a.x-lastX,a.y-lastY,a.heading-lastHeading)
  }
}
// An order that could not be carried out: say why, and knock back.
function refuse(message){update(message);Kit?.refuse()}
let days,speed,teams,quality,review,elapsed,previous,notice
const coord=p=>(p.y<H/3?'North':p.y>H*2/3?'South':'Central')+(p.x<W/3?' plains':p.x>W*2/3?' bank':' valley')
const assigned=p=>teams.find(team=>team.target===p)
const protectedLand=()=>plots.filter(p=>p.safe)
function start(saved,difficulty,scenario){
  if(documentary)setCamera(false)
  // Phase 13: a campaign sets up its own reserve.
  reserve=saved?.reserve||(Core.Campaign?Core.Campaign.create({difficulty:difficulty||reserve?.difficulty,scenario}):Core.newReserve({difficulty:difficulty||reserve?.difficulty}))
  Kit?.newLedger()
  skyTime=9;lighting=0;month=days=elapsed=previous=0;tool=0;grid=false;speed=1
  following=drag=null;trail=[base];selected=nearest(base,plots)
  teams=['A','B'].map(name=>({name,r:26,x:base.x,y:base.y,target:null}))
  review='';notice='Drag from camp to protect a corridor west. Select an animal with Follow.'
  for(const p of plots)Object.assign(p,{food:52+p.i*17%43,rest:0,safe:distance(p,base)<86,health:92,issue:''})
  Object.assign(selected,{issue:'Erosion',health:64})
  if(saved){
    days=reserve.day;month=Core.season(reserve)
    const local=saved.local
    if(local&&Array.isArray(local.plots)&&local.plots.length===plots.length)local.plots.forEach((q,i)=>{
      const p=plots[i]
      p.food=clamp(+q.food||0,0,100);p.health=clamp(+q.health||0,0,100);p.rest=Math.max(0,Math.floor(+q.rest||0))
      p.safe=!!q.safe;p.issue=['Erosion','Invasive plants'].includes(q.issue)?q.issue:''
    })
    if(local&&Array.isArray(local.trail))trail=[base,...local.trail.filter(q=>Number.isFinite(q?.x)&&Number.isFinite(q?.y)).map(q=>({x:clamp(q.x,0,W),y:clamp(q.y,0,H)}))]
    notice='Welcome back, director. Your reserve was restored from this browser.'
  }
  resetTraces();paintedMonth=-1;populate();formHerds();populateVisitors();survey();safari?.reset?.();safari?.home()
  update(saved?'Reserve restored · '+dollars(reserve.finance.cash)+' operating capital':'Draw from camp toward the western trail. Each 42 units costs '+dollars(fee(Core.PRICES.corridorSegment))+'.')
}
function dispatch(p){
  selected=p
  if(!p.safe)return refuse('Choose a protected site.')
  if(assigned(p))return refuse('A team is already assigned here.')
  if(!p.issue&&p.health>=95)return refuse('This plot is in excellent condition.')
  const team=teams.filter(t=>!t.target).sort((a,b)=>distance(a,p)-distance(b,p))[0]
  if(!team)return refuse('Both teams are busy. Check their return times.')
  if(reserve.finance.fuel<12)return refuse('No fuel for the vehicles. Buy fuel in Finance.')
  if(!pay(Core.PRICES.dispatch,'Field operations'))return refuse('Not enough operating capital for a dispatch ('+dollars(fee(Core.PRICES.dispatch))+').')
  reserve.finance.fuel-=12
  if(animals.concat(visitors.slice(0,2)).some(a=>overlaps(team.x,team.y,a,team.r))){team.x=base.x;team.y=base.y}
  const travel=Math.ceil(distance(team,p)/60)
  Object.assign(team,{target:p,travel,wait:0,onFoot:false,work:p.issue?6:4})
  update('Team '+team.name+' → '+coord(p)+' · '+(travel+team.work)+' days to completion.')
  Kit?.play('radio')
}
function advance(){
  days++
  if(days%24===0){
    const site=plots.filter(p=>p.x>150&&p.x<620&&p.y>115&&p.y<475)
    const p=site[(days/24*29)%site.length]
    carrion={x:p.x,y:p.y,food:1}
  }
  const hippo=visitors.find(a=>a.k===9)
  hippo.load=(hippo.load||0)*.94+(days%3===0?1:0)
  for(const a of animals)if(a.k===6)a.ticks=Math.min(30,a.ticks+.58)
  const t0=performance.now()
  Core.stepDay(reserve)
  stats.day=stats.day*.8+(performance.now()-t0)*.2
  for(const team of teams){
    const p=team.target
    if(!p)continue
    if(!team.travel&&--team.work===0){
      p.health=Math.min(100,p.health+45);p.issue='';team.target=null
      notice='Team '+team.name+' completed work at '+coord(p)+'.'
    }
  }
  for(const p of plots){
    const feeding=!p.rest&&animals.some(a=>a.p===p&&distance(a,p)<40)
    if(p.safe)p.health=Math.max(0,Math.min(100,p.health+(p.rest?.14:-.055)-(feeding?.14:0)-(p.issue?.85:0)))
    const wood=p.type==='Woodland'
    const growth=rain[month]*(wood?15:31)*(.5+p.health/200)-(wood?3:10)
    p.food=Math.max(0,Math.min(100,p.food+growth/30+(distance(p,moundSite)<76?.11:0)))
    if(p.rest)p.rest--
  }
  if(days%18===0){
    const sites=protectedLand().filter(p=>!p.issue&&!assigned(p))
    if(sites.length){
      const p=sites[(days/18*17)%sites.length]
      p.issue=rain[month]>.5?'Erosion':'Invasive plants'
      p.health=Math.max(0,p.health-12)
    }
  }
  survey()
  if(days%360===0){
    const [route,g,w]=progress
    review='Year '+days/360+' · '+([!route&&'route incomplete',g<4&&'low grass',w<2&&'low browse',quality<75&&'poor condition'].filter(Boolean).join(', ')||'All objectives met')
  }
  if(days%30===0){
    month=days/30%12
    if(month===0)for(const a of animals.concat(visitors.slice(0,2)))settle(a)
    survey()
    const statement=Core.closeMonth(reserve)
    notice=(month===8?'Seasonal pools dried up. Check the river and southern spring. ':'')+statement.month+' statement · net '+(statement.net<0?'−':'+')+dollars(Math.abs(statement.net))+' · '+dollars(reserve.finance.cash)+' on hand.'
    if(reserve.finance.insolvent)notice='Insolvent: salaries are going unpaid. Open Finance and act. '+notice
    Director?.month()
  }
  Director?.day()
  
  if(days%10===0){paintedMonth=-1;seasonalMovement()}
}

const names=['Protect','Roam','Follow','Rest','Dispatch','Habitat']
// Prices depend on the difficulty, so the tags are filled in by update().
const toolPrice=i=>i===3?Core.PRICES.restPasture:i===4?Core.PRICES.dispatch:0
const hints=['Drag from inside the reserve to expand it.','Drag to explore. Tap terrain to inspect forage.','Select an animal to track its needs.','Tap protected grass to rest nearby pasture for 45 days.','Send rangers to a protected area.','Food % · Teal supports feeding. Amber lacks food, water access or condition.']
const Icons=window.RainwardIcons
const toolIcons=['protect','roam','follow','rest','dispatch','habitat']
function pickTool(i){Kit?.play('stud');if(i===5)grid=!grid;else {tool=i;following=null}
  update(hints[i])}
names.forEach((name,i)=>{
  const b=document.createElement('button');b.type='button'
  if(Icons)Icons.dress(b,toolIcons[i],name,{key:i+1,tag:toolPrice(i)?'':undefined})
  else b.textContent=name
  b.onclick=()=>pickTool(i)
  $('#tools').append(b)
})
// Number keys pick a tool, like the hotbar in a game.
document.addEventListener('keydown',e=>{
  const i=Number(e.key)-1
  if(!(i>=0&&i<6)||e.repeat||e.metaKey||e.ctrlKey||e.altKey||documentary||$('dialog[open]')||document.body.classList.contains('regional')||e.target.closest?.('input,select,textarea'))return
  pickTool(i)
})
function describe(p){
  return [coord(p),p.type,p.safe?Math.floor(p.health)+'% condition':'Outside reserve',p.issue,p.type==='Grassland'&&distance(p,bank(p))>=235?'Far from water':'',Math.round(p.food)+'% food',p.rest?p.rest+' days resting':''].filter(Boolean).join(' · ')
}
function protect(pt){
  if(Core.available(reserve)<fee(Core.PRICES.corridorSegment))return refuse('Not enough operating capital to protect more corridor.')
  if(pt.x<0||pt.y<0||pt.y>H||pt.x>W||permanent(pt)<0)return
  let from=nearest(pt,trail)
  let d=distance(from,pt)
  if(d>110)return refuse('Start your stroke inside the existing reserve.')
  while(d>=42&&pay(Core.PRICES.corridorSegment,'Corridor protection')){
    from={x:from.x+(pt.x-from.x)*42/d,y:from.y+(pt.y-from.y)*42/d}
    trail.push(from);d=distance(from,pt)
    for(const p of plots)if(distance(p,from)<69)p.safe=true
  }
  survey();update('Corridor extended · '+dollars(reserve.finance.cash)+' operating capital')
}
function act(pt){
  selected=nearest(pt,plots)
  if(tool===0)return protect(pt)
  if(tool===2){
    following=nearest(pt,census())
    Kit?.play('compass')
    safari?.track(following)
    return update()
  }
  if(tool===4)return dispatch(selected)
  if(tool===3){
    const pasture=plots.filter(p=>distance(p,pt)<58&&p.safe&&p.type==='Grassland'&&!p.rest)
    if(!pasture.length)return refuse('Choose open protected grassland.')
    if(!pay(Core.PRICES.restPasture,'Habitat rest'))return refuse('Resting pasture costs '+dollars(fee(Core.PRICES.restPasture))+'.')
    for(const p of pasture)p.rest=45
    selected=pasture[0];survey()
  }
  update(describe(selected))
}
const scientific=['Equus quagga','Connochaetes taurinus','Giraffa tippelskirchi','Loxodonta africana','Diceros bicornis','Eudorcas thomsonii','Syncerus caffer','Panthera leo','Crocuta crocuta','Hippopotamus amphibius','Gyps africanus','Buphagus erythrorhynchus','Macrotermes sp.']
const clues=['Single hooves and stripes that curve over the rump.','High shoulders, a beard and curved horns.','Long neck, patchwork coat and two ossicones.','Look for a trunk, broad ears and tusks.','A pointed lip and two horns along the nose.','A slim build with a dark stripe along the flank.','Heavy dark body with horns spreading out from the forehead.','A long tufted tail and a mane on this adult male.','Spots and a back that slopes down from the shoulders.','High-set eyes and nostrils above a broad muzzle.','Broad wings and a pale neck above a dark body.','Small bird with a red bill perched on a large mammal.','Look for the earthen mound and the insects around it.']
let documentary=false,lens=85,bearing=.85,raise=0,quiz=null,score=0,attempts=0
const journalKey='rainward.observations.v1'
let entries=[]
try{
  const saved=JSON.parse(localStorage.getItem(journalKey)||'[]')
  if(Array.isArray(saved))entries=saved.filter(e=>e&&species[e.k]&&typeof e.photo==='string'&&e.photo.startsWith('data:image/jpeg;base64,'))
}catch{}
function saveBook(){
  journalCount()
  try{localStorage.setItem(journalKey,JSON.stringify(entries));$('#storage').textContent='Saved in this browser. Export a copy before changing devices.'}
  catch{$('#storage').textContent='Browser storage unavailable or full. Export before closing this page.'}
}
function setText(b,label){window.RainwardIcons?Icons.setLabel(b,label):b.textContent=label}
function journalCount(){
  setText($('#journal'),'Journal')
  $('#journal').setAttribute('aria-label','Journal, '+entries.length+(entries.length===1?' photo':' photos'))
  const tag=$('#journal .tag');if(tag){tag.textContent=entries.length;tag.hidden=!entries.length}
}
if(window.RainwardIcons){
  Icons.dress($('#film'),'camera','Safari camera',{key:'C'});Icons.dress($('#journal'),'journal','Journal',{key:'J',tag:'0'});Icons.dress($('#guide'),'guide','Field guide',{key:'G'})
  Icons.dress($('#menuBtn'),'menu','Menu')
}
journalCount()
function openBook(){
  const list=$('#pages')
  list.replaceChildren()
  if(!entries.length)list.textContent='Open Safari camera and take your first photograph.'
  for(const e of entries){
    const card=document.createElement('article')
    const title=document.createElement('h3'),photo=document.createElement('img'),info=document.createElement('p')
    const note=document.createElement('textarea'),download=document.createElement('a'),remove=document.createElement('button')
    title.textContent=species[e.k]+' · #'+e.id
    photo.src=e.photo;photo.alt=species[e.k]+' — '+e.mode
    info.textContent=scientific[e.k]+' · '+e.date+' · '+e.mode+' · '+e.view
    if(e.ind!=null&&e.seed===reserve.seed){
      const now=Core.Lineage?.describe(reserve,e.ind),who=document.createElement('p')
      who.className='known-animal'
      who.textContent=now?(now.alive?'ID file: '+now.name+', '+now.sex+', aged '+e.indAge+' in this photo, now '+now.age+(now.stage==='elder'?' (an elder)':'')+'. '+(now.role?now.role[0].toUpperCase()+now.role.slice(1)+' of '+now.herd+'. ':'Lives in '+now.herd+'. ')+(now.calves?now.calves+' young so far.':'')
        :'ID file: '+now.name+' '+now.cause+' aged '+now.age+'.'):'ID file: '+e.indName+'.'
      card.known=who
    }
    note.value=e.note;note.maxLength=1200;note.rows=3;note.placeholder='What did you observe? What evidence supports your explanation?'
    note.setAttribute('aria-label','Observation for '+title.textContent)
    note.oninput=()=>{e.note=note.value;saveBook()}
    download.href=e.photo;download.download='Rainward-'+e.id+'-'+e.time+'.jpg';download.textContent='Save JPEG'
    remove.textContent='Remove'
    remove.onclick=()=>Kit.ask('Remove this photo and its notes?',()=>{entries.splice(entries.indexOf(e),1);saveBook();openBook()},{yes:'Remove photo'})
    card.append(photo,title,info,...(card.known?[card.known]:[]),note,download,remove);list.append(card)
  }
  $('#export').disabled=!entries.length
  if(!$('#book').open){$('#book').showModal();Kit.play('paper')}
  previous=0
}
$('#journal').onclick=openBook
$('#book').onclose=()=>{previous=0}
$('#export').onclick=()=>{
  const doc=document.implementation.createHTMLDocument('Rainward field journal')
  const style=doc.createElement('style')
  style.textContent='body{max-width:760px;margin:2em auto;font:16px/1.5 system-ui;color:#183c32}article{break-inside:avoid;border-bottom:1px solid #886;padding:1em}img{width:100%}p{white-space:pre-wrap;overflow-wrap:anywhere}'
  doc.head.append(style)
  const title=doc.createElement('h1');title.textContent='Rainward • simulated wildlife observations';doc.body.append(title)
  for(const card of $('#pages').children){
    const copy=card.cloneNode(true),note=doc.createElement('p')
    note.textContent=card.querySelector('textarea').value
    copy.querySelector('textarea').replaceWith(note)
    copy.querySelectorAll('a,button').forEach(el=>el.remove())
    doc.body.append(copy)
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['<!doctype html>'+doc.documentElement.outerHTML],{type:'text/html'}))
  link.download='Rainward-field-journal.html';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function setCamera(on){
  if(on&&Director?.visible)Director.kit.setVisible(false)
  documentary=on;quiz=null;drag=null;raise=0
  document.body.classList.toggle('filming',on)
  $('#film').setAttribute('aria-pressed',on)
  setText($('#film'),on?'Exit camera':'Safari camera')
  $('#operations').hidden=on;$('#studio').hidden=!on
  $('#view').disabled=on;$('#home').disabled=on
  if(on){
    if(safari){flat=false;$('.world').hidden=false;$('#view').textContent='2D map'
      $('#out').hidden=$('#home').hidden=$('#zoom').hidden=$('#rotate').hidden=false}
    following=following||animals[0];tool=2
    frameSubject()
  }else{
    stopFollowing();tool=1
    safari?.home()
  }
  update(hints[tool])
}
function frameSubject(){
  bearing=following.heading+Math.PI*.08
  raise=0
  setLens(following.k===11?200:following.k===2||following.k===3?55:90)
}
function setLens(value){
  lens=Math.round(clamp(value,35,300))
  $('#lens').value=lens;$('#focal').textContent=safari?lens+' mm':(lens/35).toFixed(1)+'× map'
  $('#lens').setAttribute('aria-valuetext',$('#focal').textContent)
  Kit?.framing({lens,taken:entries.length})
  paint()
}
function subjectInfo(){
  const a=following,hidden=quiz&&!quiz.done
  $('#social').hidden=true
  $('#subject').textContent=hidden?'Mystery animal':species[a.k]
  $('#latin').textContent=hidden?'Observe the silhouette and markings.':scientific[a.k]
  $('#context').textContent=hidden?'Which animal is in the center?':fieldNotes[a.k]
  $('#hint').textContent=(safari?'Drag to orbit · Scroll to zoom':'2D field camera · WebGL required for ground view')+' · '+(hidden?'Identify the subject':a.mode)
  $('#snap').disabled=!!hidden
  $('#answers').hidden=!hidden
  if(!quiz?.done)$('#verdict').hidden=true
  $('#challenge').textContent=quiz?'Next animal':'Identify wildlife'
  $('#result').textContent=quiz?.message||''
  $('#tally').textContent=attempts?score+' of '+attempts+' correct':''
}
function identify(){
  const options=species.map((_,k)=>k).filter(k=>k!==following.k)
  const k=options[Math.floor(Math.random()*options.length)]
  following=census().find(a=>a.k===k)
  quiz={done:false}
  const choices=[k]
  while(choices.length<4){
    const n=Math.floor(Math.random()*species.length)
    if(!choices.includes(n))choices.push(n)
  }
  $('#answers').replaceChildren()
  for(const n of choices.sort((a,b)=>a-b)){
    const button=document.createElement('button');button.textContent=species[n]
    button.onclick=()=>{
      if(!quiz||quiz.done)return
      quiz.done=true;attempts++;if(n===k)score++
      quiz.message=(n===k?'Correct. ':'You chose '+species[n]+'. ')+clues[k]
      subjectInfo();Kit?.verdict(n===k)
    }
    $('#answers').append(button)
  }
  frameSubject();subjectInfo()
}
$('#challenge').onclick=identify
$('#film').onclick=()=>setCamera(!documentary)
$('#lens').oninput=e=>{setLens(+e.target.value);Kit?.play('lens')}
$('#reframe').onclick=frameSubject
$('#snap').onclick=()=>{
  if(!following||quiz&&!quiz.done)return
  const image=document.createElement('canvas')
  image.width=960;image.height=600
  paint()
  image.getContext('2d').drawImage(safari?$('.world'):canvas,0,0,960,600)
  Kit?.shutter()
  // The reserve's ID files match the photo to a known animal (Phase 11), so
  // a calf photographed now can be followed as it grows old.
  const known=following.k<9?Core.Lineage?.identify(reserve,following.k,following.id):null
  entries.unshift({id:following.id+1,k:following.k,date:$('#date').textContent,mode:following.mode,
    time:Date.now(),view:$('#focal').textContent,note:'',photo:image.toDataURL('image/jpeg',.84),
    ...(known?{ind:known.id,indName:known.name,indAge:known.age,seed:reserve.seed}:{})})
  saveBook();Kit?.framing({lens,taken:entries.length});openBook();$('#pages textarea').focus({preventScroll:true})
}
function stopFollowing(){
  if(!following)return
  following=null
  $('#social').hidden=true
  $('#hint').textContent=hints[tool]
}
// The pocket along the bottom: one ID card per species. Until its portrait is taken
// (or where there is no WebGL to take one) a card shows the emoji.
const shortNames=['Zebra','Wildebeest','Giraffe','Elephant','Rhino','Gazelle','Buffalo','Lion','Hyena','Hippo','Vulture','Oxpecker','Termites']
const speciesMarks=['🦓','🐃','🦒','🐘','🦏','🦌','🐂','🦁','🐕','🦛','🦅','🐦','🐜']
species.forEach((name,k)=>{
  const option=document.createElement('option')
  option.value=k;option.textContent=name
  $('#species').append(option)
  const chip=document.createElement('button');chip.type='button';chip.className='chip'
  chip.title='Find '+name+' (press again for the next one)';chip.setAttribute('aria-label','Find '+name)
  chip.innerHTML='<span class="portrait" data-k="'+k+'" aria-hidden="true">'+speciesMarks[k]+'</span><span class="chip-name" aria-hidden="true">'+shortNames[k]+'</span>'
  chip.onclick=()=>{Kit?.play('paper');$('#species').value=k;$('#species').onchange();canvas.focus({preventScroll:true})}
  chip.dataset.k=k
  $('#tray').append(chip)
})
$('#species').onchange=()=>{
  const k=Number($('#species').value)
  const matches=census().filter(a=>a.k===k)
  tool=2;followMember(matches[(matches.indexOf(following)+1)%matches.length])
  $('#species').value=''
}
function followMember(a){
  following=a
  if(documentary){quiz=null;frameSubject()}else safari?.track()
  update(documentary?undefined:'Tracking. Press an ID card again to find the next one.')
}
$('#kin').onclick=()=>followMember(following.mother||following.group.young)
$('#leader').onclick=()=>followMember(following.group.leader)
function tracking(){
  if(documentary){subjectInfo();return}
  $('#social').hidden=!following
  if(!following)return
  const h=following.group
  $('#kin').hidden=$('#leader').hidden=!h
  if(!h){
    $('#behavior').textContent=fieldNotes[following.k]
    const lone=following.thirst!==undefined
    Kit?.animalCard({k:following.k,name:species[following.k]+(lone?' #'+(following.id+1):''),mode:following.mode,needs:lone&&following,
      facts:following.k===9?'Nutrient index '+(following.load||0).toFixed(1):following.host?'On buffalo #'+(following.host.id+1)+' · Tick index '+Math.ceil(following.host.ticks):lone?'Lives alone':'Wild visitor'})
    return
  }
  const kin=following.mother||h.young
  const setLabel=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value}
  setLabel('#kin',(following.mother?'Mother':following.k===0?'Foal':'Calf')+' #'+(kin.id+1))
  setLabel('#leader','Guide #'+(h.leader.id+1))
  $('#leader').disabled=following===h.leader
  const gathering=isGrazer(following)&&animals.some(b=>isGrazer(b)&&b.k!==following.k&&distance(b,following)<105)
  setLabel('#behavior',h.destination+' · '+(following.alert?'Warning from #'+(following.signal.id+1):gathering?'Mixed grazers':distance(h.mother,h.young)<86?'Family together':'Family separated'))
  Kit?.animalCard({k:following.k,name:species[following.k]+' #'+(following.id+1),facts:following.young?'Juvenile':following.male?'Adult male':'Adult female',
    mode:following.mode+' · '+(following.motion?.gait||'Standing')+(following.wet>.2?' · Wet':following.mud>.2?' · Muddy':''),needs:following})
}
function update(msg){
  const [route,g,w]=progress
  $('#date').textContent='Y'+(1+Math.floor(days/360))+' · '+months[month]+' '+(days%30+1)+' · '+(rain[month]<=.2?'Dry':month<2?'Short rains':month<4?'Rain lull':'Long rains')
  $('#quality').textContent=quality+'% condition'
  $('#cash').textContent=dollars(reserve.finance.cash);$('#fuel').textContent=Math.round(reserve.finance.fuel)+' L'
  $('#ratingPct').textContent=quality+'%'
  Kit?.sync({days,months,rain,cash:reserve.finance.cash,fuel:reserve.finance.fuel,quality})
  for(const chip of $('#tray').children)chip.setAttribute('aria-pressed',String(following?.k===Number(chip.dataset.k)))
  $('progress').value=quality
  const net=Object.values(reserve.finance.month.income).reduce((a,b)=>a+b,0)-Object.values(reserve.finance.month.expense).reduce((a,b)=>a+b,0)
  $('#stats').innerHTML=[['Operating capital',dollars(reserve.finance.cash)],['Fuel',Math.round(reserve.finance.fuel)+' L'],['Western route',route?'Linked':'Open gap'],['Grass sites',g+' / 4'],['Browse sites',w+' / 2']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')
  $('#teams').innerHTML=teams.map(t=>'<div><b>Team '+t.name+'</b> · '+(t.target?(t.travel?'Travel to ':t.onFoot?'On foot to ':'Work at ')+coord(t.target)+' · '+(t.travel+t.work)+'d left':'Available')+'</div>').join('')
  const alerts=$('#alerts'),issues=protectedLand().filter(p=>(p.issue||p.health<60)&&!assigned(p)).sort((a,b)=>a.health-b.health)
  // Preserve focus and pointer targets while the clock runs.
  for(const b of [...alerts.children])if(!issues.includes(b.plot))b.remove()
  for(const p of issues){
    let b=[...alerts.children].find(b=>b.plot===p)
    if(!b){b=document.createElement('button');b.plot=p;b.onclick=()=>dispatch(p);alerts.append(b)}
    b.textContent=coord(p)+' · '+(p.issue||'Wear')+' '+Math.floor(p.health)+'% → Send · '+dollars(fee(Core.PRICES.dispatch))
  }
  $('#report').textContent=notice
  $('#review').textContent=review
  if(msg)$('#hint').textContent=msg
  tracking()
  Array.from(document.querySelectorAll('#tools button')).forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===5?grid:i===tool)
    const price=toolPrice(i)&&dollars(fee(toolPrice(i))),tag=b.querySelector('.tag')
    if(tag&&tag.textContent!==price){tag.textContent=price;b.setAttribute('aria-label',names[i]+', '+price)}
  })
  Array.from($('#speed').children).forEach(b=>b.setAttribute('aria-pressed',Number(b.value)===speed))
  paint()
}
const screenPoint=e=>{
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*600/r.height}
}
const toWorld=pt=>safari&&!flat?safari.pick(pt):{x:(pt.x-margin)/mapScale,y:pt.y/mapScale}
canvas.onpointerdown=e=>{
  if(documentary){
    canvas.setPointerCapture(e.pointerId)
    drag={pt:screenPoint(e),orbit:true}
    return
  }
  const pt=screenPoint(e),world=toWorld(pt)
  if(world.alert){dispatch(world.p);return}
  canvas.setPointerCapture(e.pointerId)
  drag={pt,pan:tool===1||e.shiftKey||e.button===2,moved:false}
  if(drag.pan)stopFollowing()
  if(!drag.pan)act(world)
}
canvas.onpointermove=e=>{
  if(!drag)return
  const pt=screenPoint(e)
  if(drag.orbit){
    bearing+=(drag.pt.x-pt.x)*.009
    raise=clamp(raise+(pt.y-drag.pt.y)*.002,-.08,.85)
    drag.pt=pt;paint();return
  }
  if(distance(pt,drag.pt)<3)return
  drag.moved=true
  if(drag.pan&&safari&&!flat)safari.pan(drag.pt,pt)
  else if(tool===0){const p=toWorld(pt);if(!p.alert)protect(p)}
  drag.pt=pt
}
canvas.onpointerup=e=>{
  if(drag?.pan&&!drag.moved&&tool===1)act(toWorld(screenPoint(e)))
  drag=null
}
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{if(documentary){e.preventDefault();setLens(lens*Math.exp(-e.deltaY*.001));return}if(safari&&!flat){e.preventDefault();safari.zoom(Math.exp(-e.deltaY*.001))}}
canvas.onkeydown=e=>{
  const dir={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]}[e.key]
  if(documentary){
    if(dir){e.preventDefault();bearing+=dir[0]*.005;raise=clamp(raise+dir[1]*.002,-.08,.85);paint()}
    if(e.key==='Enter')$('#snap').click()
    return
  }
  if(dir&&safari&&!flat){e.preventDefault();stopFollowing();safari.pan({x:0,y:0},{x:dir[0],y:dir[1]})}
  if(e.key==='Enter')act(toWorld({x:480,y:300}))
}
let resume=1
function changeSpeed(rate){
  if(rate)resume=rate
  speed=rate;previous=0
  Kit?.play('compass')
  update(rate?'Running at '+rate+'×':'Paused · Give orders, then choose a speed.')
}
for(const rate of [0,.25,1,2,5,10]){
  const b=document.createElement('button')
  b.value=rate;b.type='button';b.textContent=rate?(rate===.25?'¼':rate)+'×':'❚❚'
  b.setAttribute('aria-label',rate?'Speed '+rate+'×':'Pause');b.title=rate?rate+'× speed':'Pause (Space)'
  b.onclick=()=>{changeSpeed(rate);(Director?.visible?$('#regionMap'):canvas).focus({preventScroll:true})}
  $('#speed').append(b)
}
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.repeat&&!$('dialog[open]')&&!e.target.closest('button,input,select,textarea')){
    e.preventDefault();changeSpeed(speed?0:resume)
  }
})
document.addEventListener('visibilitychange',()=>{previous=0})
$('#guide').onclick=()=>{$('#handbook').showModal();Kit.play('paper');previous=0}
// The game menu (top left): field guide, restart, leave.
function setMenu(open){if(open)Kit?.play('stud');$('#gameMenu').hidden=!open;$('#menuBtn').setAttribute('aria-expanded',String(open))}
$('#menuBtn').onclick=()=>setMenu($('#gameMenu').hidden)
$('#menuGuide').onclick=()=>{setMenu(false);$('#guide').click()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#gameMenu,#menuBtn'))setMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#gameMenu').hidden)setMenu(false)})
function startOver(done){
  Kit.ask('Clear the reserve and start a new one? Your saved reserve will be replaced.',()=>{resume=1;start(null);Director?.reset();Director?.save('New reserve saved');done?.()},{yes:'Start a new reserve'})
}
$('#reset').onclick=()=>{setMenu(false);startOver()}
// Seeded brushwork keeps the landscape stable while forage changes.
let seed, paintedMonth = -1
const ground=document.createElement('canvas')
ground.width=1920;ground.height=1200

function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function oval(x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
}
function line(color,width,...coords){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath()
  for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.stroke()
}
function tree(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  oval(10,3,29,7,'#502e1645')
  line('#523728',5,0,0,-3,-19,3,-34)
  line('#b27940',1.6,-1,0,-5,-19,2,-34)
  for(const dx of [-23,-12,15,24])line('#50331e',2.6,-2,-12,dx*.65,-22,dx,-34)
  for(let j=0;j<4;j++)for(let n=0;n<24;n++){
    const a=random()*64-32
    oval(a,-30-j*3+Math.abs(a)*.17-random()*6,4+random()*8,2+random()*4,['#343d1c','#536125','#85902d','#b3b443'][j])
  }
  c.restore()
}
function faunaMap(a,t){
  const k=a.k,s=sizeOf(a),color=['#979391','#77736e','#e4af64','#504438','#e6a24e','#ae824e','#855e64','#3a2d27','#7c633b','#c6743c'][k-3]
  c.save();c.translate(a.x,a.y);c.rotate(-a.heading);c.scale(s,s)
  if(k===12){
    oval(0,0,26,22,'#903e25');oval(-3,-4,18,15,color)
    for(let j=0;j<9;j++)oval(26*Math.cos(t+j),23*Math.sin(t+j),2,1,'#482814')
  }else{
    if(k===7)oval(11,0,11,13,'#853516')
    oval(0,0,16,9,color);oval(15,0,8,7,color)
    if(k===3){
      for(const side of [-1,1])oval(10,side*9,6,8,'#696363')
      line(color,4,19,0,27,Math.sin(t*2)*4)
    }
    if(k===4)line('#fff3cb',3,19,0,28,0)
    if(k===5||k===6)for(const side of [-1,1])line('#221d18',3,15,side*3,9,side*13)
    if(k===8)for(let i=0;i<7;i++)oval(9-i*3,4*Math.sin(i*4),1.7,1.7,'#44362b')
    if(k===10)for(const side of [-1,1])oval(0,side*18,9,25,color,side*.24)
    if(k===11)line('#eb4528',5,17,0,28,0)
    oval(17,-4,1.5,1.5,'#191514')
  }
  c.restore()
}
function animal(a,t){
  const {x,y,k,flip}=a,g=k===2,z=k===0
  c.save();c.translate(x,y);const size=sizeOf(a);c.scale(size,size);c.scale((flip?-1:1)*(g?1:.86),g?1:.86)
  const life=mannerisms(a,t)
  const pattern=Math.sin(a.id*3.71)
  const dark=a.young&&z?'#664834':'#302319',coat=g?'#ffcf75':z?'#fffbea':a.young?'#c6945d':'#826f62'
  oval(3,0,17,3.5,'#43271555')
  for(const dx of [-10,-6,5,10]){
    line(dark,2.6,dx,-14,dx-1,-6,dx+1,0)
    line(coat,1.3,dx,-14,dx-1,-6,dx+1,-2)
    if(a.mud>.1)line(a.wet>.25?'#523420':'#96653b',1.7,dx+1,-1,dx,-1-a.mud*5)
  }
  line(dark,1.6,-11,-16,-16,-12,-18+life.swat*7,-6-5*Math.abs(life.swat))
  oval(0,-14,14,7,dark);oval(-.4,-15,13,5.8+life.breath*.42,coat)
  if(z)for(let i=-10;i<11;i+=4)line(dark,1.9,i,-20,i+pattern*1.8,-15,i+.23*i,-10)
  if(g)for(let i=-10;i<11;i+=5)oval(i,-15+Math.sin(i+a.id)*2,2.1,2.4,'#984610')
  c.translate(9,-16);c.rotate((g?.06:.28)+life.rest*.25+life.nod*3+(a.motion?.dip||0)*(g?2.12:1.1))
  const h=g?-29:-9
  line(dark,8,0,1,6,h);line(coat,5.4,0,1,6,h)
  if(g||z)for(let i=-3;i>h;i-=4)line(g?'#994412':dark,2,6*i/h-2,i,6*i/h+1,i+1)
  if(k===1){
    oval(-2,-1,7,8,'#503b2e')
    line(dark,2,0,h-6,1,h-2,7,h,14,h-3,14,h-7)
  }else line(dark,2,2,h-6,6,h,8,h-6)
  oval(9,h,7,4,dark,.29);oval(8,h,5.3,3,coat,.29);oval(9,h-1,1,1-.9*life.blink,'#111')
  line(dark,1.4,9,h+2,14,h+3+life.chew)
  line(dark,1.6,6,h-2,3-life.flickL*3,h-6+life.flickL*4)
  c.restore()
}

function landscape(){
  seed=23;c.lineCap='round';c.fillStyle='#d7ab59';c.fillRect(0,0,W,H)
  for(const p of plots){
    const hue=37+p.food*.32
    const grad=c.createRadialGradient(p.x,p.y,5,p.x,p.y,81)
    grad.addColorStop(0,'hsl('+hue+',52%,55%)');grad.addColorStop(1,'hsla('+hue+',52%,55%,0)')
    c.fillStyle=grad;c.fillRect(p.x-81,p.y-81,162,162)
  }
  for(let i=0;i<6400;i++){
    const x=random()*W,y=random()*H
    oval(x,y,random()*13,random()*4,i%2?'#75442313':'#ffe59429')
    if(i%3===0)line(i%2?'#59471a66':'#fff6a4a1',1,x-2,y-3,x,y,x+2,y-4)
  }
  const path=Array.from({length:H/5+7},(_,i)=>[river(i*5-15),i*5-15]).flat()
  for(const [width,color] of [[85,'#89733366'],[70,'#eac075'],[57,'#997349'],[53,'#8fc4a3'],[44,'#469e99'],[34,'#358589']])line(color,width,...path)
  for(let i=0;i<path.length;i+=2)oval(path[i]+random()*36-18,path[i+1],random()*9,1,'#c1e6cd77')
  for(const p of plots){
    if(p.type==='Woodland'){
      tree(p.x,p.y,.92)
    }else if(rocks.includes(p))for(let n=0;n<7;n++){
      const x=p.x+random()*30-15,y=p.y+random()*10
      oval(x+3,y+2,9,5,'#705338');oval(x,y,7,5,'#b3976d');oval(x-2,y-2,5,2,'#e5ca93')
    }
  }
  for(const p of pools)oval(p.x,p.y,p.r,p.r,hasWater(p)?'#499894':'#bd8a52')
  ground.getContext('2d').drawImage(canvas,0,0)
  paintedMonth=month
}
// A trouble spot: a red survey pennant on a pin, its middle where the finger lands.
// Lettering drawn on the map grows as the map shrinks, so a phone can still read it.
const lettering=()=>Kit?.lettering(canvas)||1
function flag(px,py){
  const x=0,y=0,k=lettering()
  c.save();c.translate(px,py);c.scale(k,k)
  c.strokeStyle='#2b2416';c.lineWidth=2;c.beginPath();c.moveTo(x-9,y-14);c.lineTo(x-9,y+15);c.stroke()
  c.fillStyle='#b23a1c';c.strokeStyle='#fff3d6';c.lineWidth=1.5
  c.beginPath();c.moveTo(x-8,y-13);c.lineTo(x+15,y-4);c.lineTo(x-8,y+6);c.closePath();c.fill();c.stroke()
  c.fillStyle='white';c.fillText('!',x-1,y+1.5)
  c.restore()
}
function overlay(project){
  if(grid||tool===0){
    c.save()
    const corners=[{x:0,y:0},{x:W,y:0},{x:W,y:H},{x:0,y:H}].map(p=>project(p))
    c.beginPath()
    for(const p of corners)c.lineTo(p.x,p.y)
    c.closePath();c.lineWidth=2;c.strokeStyle='#ffe7a7bb';c.stroke()
    c.restore()
  }
  c.textAlign='center';c.font='700 14px "Kit Stencil",system-ui'
  if(grid||tool===0){
    // Trace only the outside contour of the overlapping protection brush strokes.
    c.beginPath()
    for(const p of trail){
      const radius=p===base?86:69
      let pen=false
      for(let i=0;i<=60;i++){
        const q={x:p.x+radius*Math.cos(i*Math.PI/30),y:p.y+radius*Math.sin(i*Math.PI/30)}
        if(trail.some(b=>b!==p&&distance(q,b)<(b===base?86:69))){pen=false;continue}
        const v=project(q)
        if(pen)c.lineTo(v.x,v.y);else c.moveTo(v.x,v.y)
        pen=true
      }
    }
    c.strokeStyle='#fff7c5';c.lineWidth=2;c.setLineDash([6,5]);c.stroke();c.setLineDash([])
    for(const [p,label] of [[base,'CAMP'],[{x:55,y:300},'WEST'],[pools[2],'SPRING']]){
      const at=project(p),v={x:0,y:0},w=c.measureText(label).width/2+8,k=lettering()
      c.save();c.translate(at.x,at.y);c.scale(k,k)
      c.fillStyle='#2b241655';c.fillRect(v.x-w+1.5,v.y-9.5,w*2,21);c.fillStyle='#f4ead0';c.fillRect(v.x-w,v.y-11,w*2,21)
      c.strokeStyle='#8a7448';c.lineWidth=1;c.strokeRect(v.x-w+2,v.y-9,w*2-4,17);c.fillStyle='#2b2416';c.fillText(label,v.x,v.y+5)
      c.restore()
    }
  }
  for(const p of plots)if(p.rest||grid&&p.safe){
    const v=project(p)
    const suitable=p.food>=35&&p.health>=50&&(p.type==='Woodland'||distance(p,bank(p))<235)
    c.fillStyle=p.rest?'#423628':suitable?'#11554a':'#a54816';c.fillRect(v.x-17,v.y-9,34,17)
    c.fillStyle='white';c.fillText(p.rest?p.rest+'d':Math.floor(p.food)+'%',v.x,v.y+4)
  }
  if(following){
    const v=project(following,following.height||0)
    for(const b of animals){
      if(b.alert>0){
        const u=project(b,.45)
        oval(u.x,u.y-12,6,6,'#ffac38')
      }
      if(!following.group||b===following||b.group!==following.group)continue
      const u=project(b)
      c.strokeStyle=b===following.group.leader?'#ffc352':'#e6ffdb'
      c.lineWidth=2;c.beginPath();c.ellipse(u.x,u.y,16,8,0,0,Math.PI*2);c.stroke()
    }
    c.strokeStyle='white';c.lineWidth=2;c.beginPath();c.ellipse(v.x,v.y,26,13,0,0,Math.PI*2);c.stroke()
  }
}
function paint(){if(!covered)draw(days+elapsed)}
function draw(t){
  if(safari&&!flat)return safari.render(t)
  c.save()
  c.clearRect(0,0,960,600)
  c.translate(margin,0);c.scale(mapScale,mapScale)
  if(paintedMonth!==month)landscape()
  c.setTransform(2,0,0,2,0,0)
  if(documentary){
    const factor=lens/35*1.5
    c.fillStyle='#c99f58';c.fillRect(0,0,960,600)
    c.translate(480,300);c.scale(factor,factor)
    c.translate(-margin-following.x*mapScale,-following.y*mapScale)
  }
  c.drawImage(ground,0,0,960,600)
  c.translate(margin,0);c.scale(mapScale,mapScale)
  fieldMap()
  for(const a of census())a.k<3?animal(a,reduced?0:t):faunaMap(a,reduced?0:t)
  if(documentary){c.restore();return}
  overlay(p=>p)
  for(const p of plots)if(p.issue&&!assigned(p))oval(p.x,p.y,8,8,'#c32e13')
  for(const team of teams)if(team.target&&!team.onFoot)oval(team.x,team.y,9,9,'#133c2f')
  c.restore()
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const stats={step:0,day:0}
const restored=Director?.loadSaved()
start(restored)
function frame(t){
  requestAnimationFrame(frame)
  if(!speed||document.hidden||$('dialog[open]')){previous=0;return}
  if(!previous){previous=t;return}
  if(t-previous<(reduced?200:50))return
  let dt=Math.min(1,(t-previous)/1000)*speed
  if(!reduced&&!lighting)skyTime+=dt*.2/Math.sqrt(speed)
  previous=t
  const before=days,t0=performance.now()
  while(dt>0){
    const step=Math.min(1-elapsed,dt)
    for(let left=step;left>1e-8;left-=.05)move(Math.min(.05,left))
    dt-=step;elapsed+=step
    if(elapsed>=1){elapsed=0;advance()}
  }
  stats.step=stats.step*.9+(performance.now()-t0)*.1
  if(following&&!documentary&&before===days)tracking()
  if(before!==days)update()
  else if(!reduced)paint()
}
requestAnimationFrame(frame)
Director?.mount({
  reserve:()=>reserve,
  month:()=>Core.season(reserve),
  elapsed:()=>elapsed,
  running:()=>!!speed&&!document.hidden&&!$('dialog[open]'),
  dateLabel:()=>$('#date').textContent,
  hint:text=>{$('#hint').textContent=text},
  restoreHint:()=>update(hints[tool]),
  exitCamera:()=>{if(documentary)setCamera(false)},
  changed:()=>update(),
  covered:on=>{covered=on;if(!on){paintedMonth=-1;paint()}},
  perf:()=>({step:stats.step,day:stats.day,animals:census().length}),
  localState:()=>({plots:plots.map(p=>({food:+p.food.toFixed(1),health:+p.health.toFixed(1),rest:p.rest,safe:p.safe,issue:p.issue})),trail:trail.slice(1).map(p=>({x:+p.x.toFixed(1),y:+p.y.toFixed(1)}))}),
  load:saved=>{start(saved);Director.reset();Director.save('Loaded from file')},
  newGame:(difficulty,scenario)=>{start(null,difficulty,scenario);Director.reset();Director.save('New reserve saved')}
})

Kit?.pinch(canvas,{
  // Protect and Rest spend money at the first touch, so only the looking tools zoom.
  allowed:()=>documentary||safari&&!flat&&(tool===1||tool===2),
  start:()=>{drag=null},
  zoom:factor=>documentary?setLens(lens*factor):safari.zoom(factor)
})
Kit?.openCover({saved:!!restored,startNew:startOver,
  entry:$('#date').textContent+' · '+dollars(reserve.finance.cash)+' in hand'})
document.fonts?.ready.then(paint)

// The source and generated showcase live one directory level apart.
const depth=location.pathname.includes('/student-projects/')?'../../../':'../../'
if(window.WebGL2RenderingContext){
  const bundle=new URL(depth+'assets/vendor/three-bundle.min.js',document.currentScript.src)
  import(bundle.href).then(({THREE})=>{
    safari=createSavanna(THREE)
    if(documentary){flat=false;subjectInfo()}
    $('#camera').hidden=false
    Kit?.photograph(species.length,k=>safari?.portrait(k),paint)
    $('#view').onclick=()=>{
      flat=!flat
      $('#view').textContent=flat?'3D view':'2D map'
      $('#out').hidden=$('#home').hidden=$('#zoom').hidden=$('#rotate').hidden=flat
      $('.world').hidden=flat
      paintedMonth=-1;paint()
    }
    paint()
  }).catch(error=>{safari=null;$('#camera').hidden=true;paint();console.warn('Using overhead map',error)})
}

function createSavanna(T){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(1536,960,false)
  renderer.domElement.className='world'
  canvas.before(renderer.domElement)
  const scene=new T.Scene(),filmCam=new T.PerspectiveCamera(30,1.6,.015,65),cam=new T.OrthographicCamera(-8,8,5,-5,.1,80)
  scene.add(new T.HemisphereLight(0xfff7e5,0xe3b395,1.72))
  const sun=new T.DirectionalLight(0xfff1d1,2.1)
  sun.position.set(-5,9,3);scene.add(sun)
  const box=new T.BoxGeometry()
  const material=new T.MeshStandardMaterial({roughness:1,flatShading:true})
  const temp=new T.Object3D(),color=new T.Color()
  function batch(shape,max){
    const mesh=new T.InstancedMesh(shape,material,max)
    mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)
    return mesh
  }
  const props=batch(box,3000),actors=batch(box,1200),ripples=batch(box,200)
  const foliage=batch(new T.DodecahedronGeometry(1),310+plots.length*4+trees.length*6)
  const branch=batch(new T.CylinderGeometry(.6,1,1,7),plots.length*6)
  const body=batch(new T.IcosahedronGeometry(1,1),animals.length*66)
  for(const m of [foliage,branch,body])m.castShadow=m.receiveShadow=true
  function put(mesh,x,y,z,w,h,d,tint,angle=0,tilt=0){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(0,angle,tilt,"YXZ");temp.updateMatrix()
    mesh.setMatrixAt(mesh.count,temp.matrix)
    mesh.setColorAt(mesh.count++,color.set(tint))
  }
  function upload(...meshes){
    for(const m of meshes){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
  const X=p=>(p.x-W/2)/78,Z=p=>(p.y-H/2)/78
  let angle=.58,scale=.89,center={x:W/2,y:H/2}
  const horizon=new T.Color()
  const haze=new T.FogExp2(0xffe1b7,.084)
  function filmPosition(){
    const a=following,k=a.k,s=sizeOf(a),x=X(a),z=Z(a)
    const centerHeight=k===10?a.height+.04:k===11?sizeOf(a.host)*.394+.03:
      k===9?.04:elevation(x,z)+s*(k===2?.48:k===3?.26:k===12?.23:.194)
    const radius=k===11?.77:k===2?2.45:k===10?2.35:k===3?2.25:k===12?1.25:1.85
    const eyeX=x+radius*Math.sin(bearing),eyeZ=z+radius*Math.cos(bearing)
    const eyeY=Math.max(elevation(eyeX,eyeZ)+.055,.175+raise)
    filmCam.position.set(eyeX,eyeY,eyeZ)
    filmCam.lookAt(x,centerHeight,z)
    filmCam.fov=2*Math.atan(36/1.6/(2*lens))*180/Math.PI
    filmCam.updateProjectionMatrix();filmCam.updateMatrixWorld()
    if(!sitting)Kit?.heading(-bearing)
    horizon.copy(sky.color).multiplyScalar(sky.intensity*.57)
    haze.color.copy(horizon)
    scene.background=horizon;scene.fog=haze
  }
  function position(){
    if(following)center={x:following.x,y:following.y}
    const x=X(center),z=Z(center)
    const focus=following?.height??(following?sizeOf(following)*(following.k===2?.44:.19):0)
    const height=following?14-8*clamp((scale-3)/4,0,1):14
    cam.position.set(x+20*Math.sin(angle),height+focus,z+20*Math.cos(angle))
    cam.lookAt(x,focus,z);cam.zoom=scale
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    if(!documentary)Kit?.heading(-angle)
  }
  function home(){stopFollowing();scale=.89;center={x:W/2,y:H/2};position();paint()}
  function track(){scale=Math.max(scale,5);position();paint()}
  function zoom(factor){if(documentary){setLens(lens*factor);return}scale=clamp(scale*factor,.86,9);position();paint()}
  function pan(from,to){
    const a=pick(from,true),b=pick(to,true)
    center={x:clamp(center.x+a.x-b.x,0,W),y:clamp(center.y+a.y-b.y,0,H)}
    position();paint()
  }
  const presets=[9,7.5,12,17,23]
  $('#sky').onclick=()=>{
    lighting=(lighting+1)%presets.length
    skyTime=presets[lighting]
    paint()
  }
  $('#rotate').onclick=()=>{Kit?.play('compass');if(documentary){bearing+=Math.PI/4;paint();return}angle+=Math.PI/2;position();paint()}
  $('#zoom').onclick=()=>zoom(1.4)
  $('#out').onclick=()=>zoom(.72)
  $('#home').onclick=home
  position()
  const vec=new T.Vector3()
  function project(p,height=0){
    vec.set(X(p),height,Z(p)).project(cam)
    return {x:480*(1+vec.x),y:300*(1-vec.y)}
  }
  const groundPlane=new T.Plane(new T.Vector3(0,1,0),0),ray=new T.Raycaster()
  let pins=[]
  function pick(pt,ignore=false){
    if(!ignore)for(const pin of pins)if(distance(pt,pin)<14)return pin
    ray.setFromCamera({x:pt.x/480-1,y:1-pt.y/300},cam)
    ray.ray.intersectPlane(groundPlane,vec)
    const plane={x:vec.x*78+W/2,y:vec.z*78+H/2}
    return plane
  }
  // One continuous surface, with eroded banks and low ridges beyond the reserve.
  const surface=new T.PlaneGeometry(44,44,280,280)
  surface.rotateX(-Math.PI/2)
  const coords=surface.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(coords.count*3),3)
  surface.setAttribute('color',colors)
  const terrainMesh=new T.Mesh(surface,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
  terrainMesh.receiveShadow=true;scene.add(terrainMesh)
  const waterMesh=new T.Mesh(new T.PlaneGeometry(44,44),new T.MeshStandardMaterial({color:0x289ea9,roughness:.39}))
  waterMesh.rotation.x=-Math.PI/2;waterMesh.position.y=-.065;waterMesh.receiveShadow=true;scene.add(waterMesh)
  // Blend grazing pressure into the actual terrain vertices, with no visible site boundaries.
  const patches=[]
  for(const p of plots)if(p.type==='Grassland'){
    const col=Math.round((X(p)+22)*280/44),row=Math.round((Z(p)+22)*280/44)
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
      const i=(row+j)*281+col+k
      const distance=Math.hypot(coords.getX(i)-X(p),coords.getZ(i)-Z(p))
      if(distance<.5)patches.push({p,i,weight:1-distance*2})
    }
  }
  const soil=new T.Color(0xac7440),green=new T.Color(0x7fa246)
  let lastCover=-1
  function updateCover(){
    if(lastCover===days)return
    lastCover=days
    for(const b of patches){
      const f=b.p.food/100
      color.copy(soil).lerp(green,f)
      const k=b.weight*.84
      colors.setXYZ(b.i,b.r+(color.r-b.r)*k,b.g+(color.g-b.g)*k,b.b+(color.b-b.b)*k)
    }
    colors.needsUpdate=true
  }
  function landscape3D(){
    for(let i=0;i<coords.count;i++){
      const u=coords.getX(i),v=coords.getZ(i),x=u*78+W/2,y=v*78+H/2
      const edge=Math.max(0,Math.abs(u)-W/156-.6,Math.abs(v)-H/156-.6)
      const noise=.5+.19*Math.sin(3*u+Math.sin(4*v))+.15*Math.cos(2*v-u)+.11*Math.sin(8*u+3*v)
      let shore=Math.abs(x-river(y))-32
      for(const pool of pools)if(hasWater(pool))shore=Math.min(shore,Math.hypot(x-pool.x,y-pool.y)-pool.r)
      const hill=Math.min(3,edge*.42)*noise
      coords.setY(i,shore<0?Math.max(-.3,shore*.016):hill+noise*.019)
      color.set(0xc38b3a).lerp(daylight,noise*.25)
      if(shore<12)color.set(0xe2b66a)
      else color.lerp(green,clamp(rain[month]*.53+noise*.36+edge*.07,0,.93))
      colors.setXYZ(i,color.r,color.g,color.b)
    }
    for(const b of patches){
      b.r=colors.getX(b.i);b.g=colors.getY(b.i);b.b=colors.getZ(b.i)
    }
    lastCover=-1
    coords.needsUpdate=colors.needsUpdate=true;surface.computeVertexNormals()
  }
  function build(){
    landscape3D()
    foliage.count=branch.count=props.count=0
    let state=91
    const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
    for(let i=0;i<310;i++){
      const y=rand()*2050-700,x=rand()*2300-700
      if((x>-20&&x<W+20&&y>-20&&y<H+20)||Math.abs(x-river(y))<45)continue
      const u=X({x}),v=Z({y}),h=Math.max(0,Math.abs(u)-W/156-.6,Math.abs(v)-H/156-.6)*.42
      put(foliage,u,h*.45,v,.4+rand()*.5,.45+h*.25,.54,0x58723c)
    }
    for(const p of plots){
      const x=X(p),z=Z(p)
      for(let i=0;i<10;i++){
        const dx=rand()*.68-.34,dz=rand()*.68-.34
        const cover=rand()
        if(p.type==='Woodland')put(props,x+dx,.019,z+dz,.025+cover*.075,.014,.039,0x95a343)
      }
      if(p.type==='Woodland'){
        const s=.83+rand()*.46
        const trunk=0x784128
        put(branch,x,.27*s,z,.078*s,.56*s,.072*s,trunk,0,-.12)
        for(let j=0;j<5;j++){
          const a=j*2.4+p.i,r=(j===4?.045:.26+rand()*.07)*s
          const u=x+Math.cos(a)*r,v=z-Math.sin(a)*r,h=(j===4?.9:.69+rand()*.1)*s
          put(branch,(u+x)/2,(h+.4*s)/2,(z+v)/2,.037*s,Math.hypot(r,h-.4*s),.037*s,trunk,a,-Math.atan2(r,h-.4*s))
          const leaf=p.food<40?0x939637:[0x386649,0x567e35,0x588641,0x789638,0x93a938][j]
          const canopy=s*(.54+.46*p.food/100)
          put(foliage,u,h,v,.33*canopy,.155*canopy,.28*canopy,leaf,a)
          put(foliage,u-.045,h+.078*s,v,.235*canopy,.104*canopy,.21*canopy,p.food<40?0xc4ad42:0x97b438,a)
        }
      }else if(rocks.includes(p)){
        for(let j=0;j<4;j++)put(foliage,x+j*.067-.1,.04,z+rand()*.065,.065+rand()*.047,.08+rand()*.12,.095,j%2?0xac8166:0xc49976,rand())
      }else if(p!==base){
        for(let j=0;j<5;j++)put(branch,x+.19+j*.03,.048,z-.2,.013,.1+rand()*.12,.015,j%2?0xb69234:0x89943a,0,(2-j)*.33)
        if(permanent(p)<65||p.i%7===3)for(let j=0;j<3;j++)put(foliage,x-.26+j*.08,.066,z+.21,.12,.09+rand()*.09,.105,j%2?0x8ca13b:0x568344)
      }
    }
    const u=X(base),v=Z(base)
    put(props,u,.16,v,.5,.32,.38,0xffe3aa)
    put(props,u,.37,v,.59,.12,.49,0xb5482b)
    put(props,u,.46,v,.46,.09,.32,0xe66e36)
    put(props,u,.13,v+.195,.12,.26,.02,0x563a2a)
    put(props,u-.31,.47,v,.03,.94,.03,0x654522)
    put(props,u-.19,.84,v,.24,.16,.04,0xfffaf0)
    // Canvas field tent and supply crates beside the station.
    for(const side of [-1,1])put(props,u-.57+side*.11,.145,v+.05,.34,.034,.44,0xeaa74a,0,-side*.86)
    put(props,u-.57,.094,v+.14,.17,.185,.21,0x543a29)
    put(props,u+.32,.069,v+.25,.17,.14,.14,0xa7602b)
    upload(props,branch,foliage)
  }
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:45})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00018
  sun.shadow.normalBias=.012
  props.receiveShadow=actors.receiveShadow=true
  props.castShadow=actors.castShadow=true
  const sky=scene.children[0],daylight=new T.Color(0xfff8dc),twilight=new T.Color(0xff9a53)
  const backdrop=$('.board')
  function illuminate(){
    const hour=skyTime%24,phase=(hour-6)*Math.PI/12
    const height=Math.sin(phase),elevation=Math.abs(height)
    const light=T.MathUtils.smoothstep(height,-.24,.4)
    const moon=height<0
    sun.position.set((moon?-1:1)*16*Math.cos(phase),5+15*elevation,3)
    sun.color.copy(moon?color.set(0x98baff):twilight).lerp(daylight,moon?0:elevation)
    sun.intensity=(moon?1.05:2.3)*Math.min(1,elevation*5)
    sky.color.set(0x879fff).lerp(daylight,light)
    sky.groundColor.set(0x786b9c).lerp(twilight,light)
    sky.intensity=1.05+.59*light
    backdrop.style.background='radial-gradient(ellipse at center,hsl('+(218-light*58)+' 24% '+(19+light*22)+'%),#0d2022)'
    const clock=(lighting?'◆ ':moon?'☾ ':'☀ ')+String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0')
    if($('#sky').textContent!==clock)$('#sky').textContent=clock
  }
  // Local axes point forward, up and across. Segment endpoints are joint centers.
  const bones=batch(new T.CylinderGeometry(.72,1,1,7),animals.length*60)
  bones.castShadow=bones.receiveShadow=true
  const vertical=new T.Vector3(0,1,0),axis=new T.Vector3()
  // One mipmapped atlas for the herd. Each animal keeps its tile for its lifetime.
  const tile=256,columns=6,atlasWidth=tile*columns,atlasHeight=tile*Math.ceil(animals.length/columns)
  const pixels=new Uint8Array(atlasWidth*atlasHeight*4)
  const noise=n=>{
    n=Math.imul(n^(n>>>16),0x7feb352d)
    n=Math.imul(n^(n>>>15),0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  function paintHide(a){
    const seed=(a.id+1)*12731,phase=noise(seed)*6.28,variation=noise(seed+2)
    const zebra=a.k===0,giraffe=a.k===2
    const pale=zebra?[251,245,225]:giraffe?[255,220,145]:a.young?[200,144,87]:[133,118,108]
    const dark=zebra?(a.young?[91,62,42]:[33,30,32]):giraffe?[150+variation*34,65+variation*25,24]:[65,55,54]
    const left=a.id%columns*tile,top=Math.floor(a.id/columns)*tile
    for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
      // The lower half covers the trunk and limbs. The upper half unwraps the neck.
      const neck=j>=144
      const x=neck?(j-149)/96:(i-128)/480
      const y=neck?(i-128)/480:(j-86)/380
      const grain=noise(seed+j*tile+i)
      let mark=0
      if(zebra){
        const rump=Math.max(0,-x-.044)
        const bend=neck?.019*Math.sin(29*y+phase):rump*y*5.7+.052*y*Math.sin(22*x+phase)
        const stripe=neck?x*(5.6+variation)+y*2.1:y<-.098?y*35+x*2:(x+bend)*(24+variation*4)
        const wave=Math.sin(stripe*6.283+phase+.48*Math.sin(39*y+phase+19*x)+.21*Math.sin(x*131+y*17))
        mark=clamp(.5+2.8*(wave-.08+.18*Math.sin(57*x+phase)),0,1)
      }else if(giraffe){
        // Warped Voronoi cells leave a branching network of pale seams.
        const u=(neck?x*.42:x)*17+phase+.10*Math.sin(y*63+phase)
        const v=y*18+.11*Math.sin(u*3.4+y*26)+variation
        let first=10,second=10,shade=0
        for(let m=Math.floor(u)-1;m<=Math.floor(u)+1;m++)for(let n=Math.floor(v)-1;n<=Math.floor(v)+1;n++){
          const key=seed+m*109+n*3011
          const dx=m+.14+.72*noise(key)-u,dy=n+.14+.72*noise(key+1)-v
          const d=dx*dx+dy*dy
          if(d<first){second=first;first=d;shade=noise(key+2)}
          else second=Math.min(second,d)
        }
        mark=clamp((Math.sqrt(second)-Math.sqrt(first)-.061)*15,0,1)*(.82+.18*shade)
      }else{
        const brindle=Math.sin(x*196+phase+Math.sin(y*26+x*13)+grain*.22)
        mark=neck?.32:clamp((x+.09)*6,0,1)*(.18+.52*Math.max(0,brindle))
        if(!neck&&y<-.11)mark=.82
      }
      const shade=(.92+.10*variation+.075*(grain-.5))*(neck?1:1+.13*clamp(y*10,-1,1))
      const offset=((j+top)*atlasWidth+i+left)*4
      for(let channel=0;channel<3;channel++)pixels[offset+channel]=clamp((pale[channel]+(dark[channel]-pale[channel])*mark)*shade,0,255)
      pixels[offset+3]=255
    }
  }
  animals.filter(a=>a.k<3).forEach(paintHide)
  const hides=new T.DataTexture(pixels,atlasWidth,atlasHeight)
  hides.colorSpace=T.SRGBColorSpace
  hides.generateMipmaps=true
  hides.minFilter=T.LinearMipmapLinearFilter
  hides.magFilter=T.LinearFilter
  hides.needsUpdate=true
  const hideMaterial=new T.MeshStandardMaterial({roughness:.94,flatShading:true})
  const dust={value:0}
  hideMaterial.onBeforeCompile=shader=>{
    shader.uniforms.dryDust=dust
    shader.uniforms.hideAtlas={value:hides}
    shader.vertexShader='attribute float dampness; varying float wetFur; attribute vec4 hideU, hideV; varying vec3 coatUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wetFur=dampness;
      vec4 localVertex=vec4(position,1.);
      coatUV=vec3(dot(hideU,localVertex),dot(hideV,localVertex),step(.00001,hideV.w));
    `)
    shader.fragmentShader='varying float wetFur; uniform float dryDust; uniform sampler2D hideAtlas; varying vec3 coatUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pigment=texture2D(hideAtlas,coatUV.xy).rgb;
      float lowerLeg=1.-smoothstep(.035,.254,fract(coatUV.y*${atlasHeight/tile}.0));
      pigment=mix(pigment,vec3(.43,.244,.11),dryDust*lowerLeg);
      diffuseColor.rgb=mix(diffuseColor.rgb,pigment,coatUV.z)*(1.-.34*wetFur);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.39,wetFur);
    `)
  }
  for(const mesh of [body,bones]){
    mesh.material=hideMaterial
    mesh.geometry.setAttribute("dampness",new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1))
    for(const key of ['hideU','hideV'])mesh.geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4))
  }
  function mapHide(mesh,a,u,v,co,si,scale,neck){
    const index=mesh.count-1,{hideU,hideV}=mesh.geometry.attributes
    const mat=temp.matrix.elements
    const left=a.id%columns*tile,top=Math.floor(a.id/columns)*tile
    if(neck){
      // Project across the neck in the animal’s own frame, independent of heading.
      const du=co*mat[4]-si*mat[6],dv=mat[5]
      const factor=560/(scale*atlasWidth*Math.hypot(du,dv))
      const transverse=i=>((co*mat[i]-si*mat[i+2])*dv-mat[i+1]*du)*factor
      hideU.setXYZW(index,transverse(0),0,transverse(8),(left+128)/atlasWidth)
      hideV.setXYZW(index,0,96/atlasHeight,0,(top+197)/atlasHeight)
    }else{
      const sx=480/(scale*atlasWidth),sy=380/(scale*atlasHeight)
      hideU.setXYZW(index,(co*mat[0]-si*mat[2])*sx,(co*mat[4]-si*mat[6])*sx,(co*mat[8]-si*mat[10])*sx,(left+128+480*u)/atlasWidth)
      hideV.setXYZW(index,mat[1]*sy,mat[5]*sy,mat[9]*sy,(top+86+380*v)/atlasHeight)
    }
  }
  // Interpolate the same two triangles used by the terrain mesh.
  function elevation(x,z){
    const col=(x+22)*280/44,row=(z+22)*280/44
    const i=Math.floor(col)+281*Math.floor(row),f=col%1,h=row%1
    const b=coords.getY(i+1),c=coords.getY(i+281)
    return f+h<=1?coords.getY(i)*(1-f-h)+b*f+c*h:
      coords.getY(i+282)*(f+h-1)+b*(1-h)+c*(1-f)
  }
  function fauna(a,t){
    const k=a.k,s=sizeOf(a),x=X(a),z=Z(a),angle=a.heading
    const co=Math.cos(angle),si=Math.sin(angle)
    const floor=k===9?-.105+.038*Math.sin(t*.62):k===10?a.height:
      elevation(x,z)+(k===11?sizeOf(a.host)*.394:0)
    const pos=(u,v,w)=>[x+s*(u*co+w*si),floor+s*v,z+s*(w*co-u*si)]
    function part(u,v,w,l,h,d,col,pitch=0){
      put(body,...pos(u,v,w),s*l,s*h,s*d,col,angle,pitch)
    }
    function rod(u,v,w,U,V,W,r,col){
      const p=pos(u,v,w),q=pos(U,V,W)
      axis.set(q[0]-p[0],q[1]-p[1],q[2]-p[2])
      const length=axis.length()
      if(!length)return
      temp.position.set((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2)
      temp.quaternion.setFromUnitVectors(vertical,axis.normalize())
      temp.scale.set(r*s,length+.3*r*s,r*s);temp.updateMatrix()
      bones.setMatrixAt(bones.count,temp.matrix)
      bones.setColorAt(bones.count++,color.set(col))
    }
    const ink=0x26212a,ivory=0xffe7b3
    if(k===12){
      for(let i=0;i<7;i++){
        const u=Math.cos(i*2.4)*.18,w=Math.sin(i*2.4)*.18
        rod(u,.01,w,u*.51,.2+.13*Math.sin(i*3.6),w*.51,.14,i%2?0xb56637:0x97432a)
      }
      rod(0,0,0,.03,.51,0,.16,0xd68248)
      for(let i=0;i<12;i++)part(.27*Math.sin(t+i*4),.026,.29*Math.cos(t+i),.023,.018,.014,ink)
      return
    }
    if(k===10||k===11){
      const large=k===10,span=large?.67:.34
      const flap=large&&a.mode==='Circling'?.09*Math.sin(t*3):0
      part(0,.085,0,.19,.096,.087,large?0x473a31:0x776852)
      part(.149,.154,0,.078,.075,.067,large?ivory:0xb0a080)
      rod(.19,.15,0,.29,.136,0,.032,large?ink:0xe84226)
      rod(-.1,.09,0,-.325,.117,0,.05,ink)
      for(const side of [-1,1]){
        if(flap||large&&a.mode==='Circling'){
          rod(0,.11,0,.05,.14+flap,span*.63*side,.118,0x665449)
          for(let n=0;n<5;n++)rod(.113-n*.052,.14+flap,span*.52*side,-.035-n*.06,.17+flap*2,(span-n*.024)*side,.043,ink)
        }else part(-.034,.095,.065*side,.152,.058,.034,0x473b36)
        part(.17,.17,.063*side,.013,.013,.01,ink)
      }
      return
    }
    const elephant=k===3,rhino=k===4,gazelle=k===5,buffalo=k===6,lion=k===7,hyena=k===8,hippo=k===9
    const coat=[0x918b8a,0x827a70,0xd69a4d,0x443b36,0xd79543,0xae8657,0x816065][k-3]
    const dip=a.motion?.dip||0,breath=.005*Math.sin(2*t+a.id)
    const y=hippo?.065:elephant?.284:gazelle?.254:.199
    const h=elephant?.151:rhino||hippo?.132:gazelle?.069:.092
    const hx=elephant?.174:hippo?.202:.217
    const hy=hippo?.132:y+(gazelle?.129:rhino?-.052:hyena?.047:.035)-dip*(gazelle?.283:elephant?.048:rhino?.043:.13)
    part(0,y,0,.208,h+breath,h*.86,coat,hyena?.2:0)
    part(.097,y+.019,0,.118,h+.01,h*.87,coat)
    if(!hippo)for(const side of [-1,1])for(const end of [-1,1]){
      const foot=a.motion?.feet[(side>0?2:0)+Number(end>0)]
      const u=foot?.u??end*.116,w=foot?.w??side*.05,rise=foot?.lift||0
      const r=elephant?.047:rhino?.039:gazelle?.016:.028
      const joint=end*.102+(end>0?.017:-.034)+.36*(u-end*.116)
      part(end*.115,y-.038,side*.053,.064,.103,r+.015,coat)
      rod(end*.115,y-.02,side*.055,joint,y*.44+rise,w,r,coat)
      rod(joint,y*.44+rise,w,u,.027+rise,w,r*.79,coat)
      part(u+.009,.021+rise,w,r*1.05,.02,r,elephant||lion?coat:ink)
    }
    if(!hippo){
      const tail=-.242+.033*Math.sin(3*t+a.id)
      rod(-.18,y+.036,0,tail,y*.42,.042*Math.sin(2*t),.013,coat)
      part(tail,y*.42,.042*Math.sin(2*t),.018,.036,.018,ink)
    }
    rod(.125,y+.024,0,hx,hy,0,gazelle?.045:.082,coat)
    if(lion)part(.147,hy+.005,0,.098,.127,.118,0x824120)
    part(hx,hy,0,elephant?.107:.087,elephant?.114:.078,hippo?.114:.078,coat)
    if(!elephant)part(hx+.072,hy-.026,0,.065,hippo?.056:.042,hippo?.113:.055,lion?ivory:coat)
    for(const side of [-1,1]){
      if(elephant){
        part(hx-.033,hy+.01,.108*side,.084,.132,.043,0x756e70,.23)
        rod(hx+.061,hy-.045,.048*side,hx+.164,hy-.078,.069*side,.017,ivory)
      }else part(hx-.023,hy+.068,side*.065,.025,.034,.024,coat)
      part(hx+.04,hy+(hippo?.06:.019),side*(hippo?.081:.07),.012,.012,.011,ink)
      if(buffalo){
        rod(hx,hy+.062,side*.014,hx-.025,hy+.023,side*.16,.044,0xa8967e)
        rod(hx-.025,hy+.023,side*.16,hx+.017,hy+.111,side*.19,.017,ivory)
      }
      if(gazelle){
        rod(hx-.018,hy+.04,side*.022,hx-.069,hy+.184,side*.053,.012,ink)
        part(0,y-.021,side*.058,.155,.021,.012,ink)
        part(0,y-.049,side*.041,.13,.02,.016,ivory)
      }
      if(hyena)for(let j=0;j<8;j++)part(.105-j*.028,y+.037*Math.sin(j*4),side*.073,.013,.016,.009,0x422e23)
    }
    if(elephant){
      const tip=.295+.05*Math.sin(t*2)
      rod(.246,hy+.01,0,.29,.155,0,.051,coat)
      rod(.29,.155,0,tip,.044+.02*Math.sin(t*3),0,.034,coat)
    }
    if(rhino){
      rod(hx+.103,hy,0,hx+.146,hy+.115,0,.024,ivory)
      rod(hx+.064,hy+.03,0,hx+.075,hy+.087,0,.017,ivory)
    }
  }
  function wildlife(a,t){
    const g=a.k===2,zebra=a.k===0,gnu=a.k===1
    const {young,male}=a
    const scale=sizeOf(a)
    const coat=g?0xffce79:zebra?0xfff8e5:young?0xb67b45:0x78685c
    const ink=young&&zebra?0x604635:0x272328,spot=0x9c481d
    const x=X(a),z=Z(a),co=Math.cos(a.heading),si=Math.sin(a.heading)
    const px=(u,w)=>x+scale*(co*u+si*w),pz=(u,w)=>z+scale*(co*w-si*u)
    const ground=elevation(x,z)
    const life=mannerisms(a,t)
    let patterned=true,yaw=0
    function turnHead(u,w){
      return [hx+(u-hx)*Math.cos(yaw)+w*Math.sin(yaw),w*Math.cos(yaw)-(u-hx)*Math.sin(yaw)]
    }
    function form(u,v,w,l,h,d,tint,tilt=0){
      if(yaw)[u,w]=turnHead(u,w)
      put(body,px(u,w),ground+v*scale,pz(u,w),l*scale,h*scale,d*scale,tint,a.heading+yaw,tilt)
      if(v<.13)body.geometry.attributes.dampness.setX(body.count-1,a.wet)
      if(patterned&&tint===coat)mapHide(body,a,u,v-mid,co,si,scale,false)
    }
    function segment(u,v,w,U,V,W,r,tint,neckSurface=false){
      if(yaw){
        ;[u,w]=turnHead(u,w)
        ;[U,W]=turnHead(U,W)
      }
      const dx=U-u,dz=W-w
      axis.set(co*dx+si*dz,V-v,co*dz-si*dx)
      const length=axis.length()
      if(length<.00001)return
      temp.position.set(px((u+U)/2,(w+W)/2),ground+scale*(v+V)/2,pz((u+U)/2,(w+W)/2))
      temp.quaternion.setFromUnitVectors(vertical,axis.normalize())
      temp.scale.set(r*scale,(length+r*.44)*scale,r*scale)
      temp.updateMatrix()
      bones.setMatrixAt(bones.count,temp.matrix)
      bones.setColorAt(bones.count++,color.set(tint))
      if((v+V)*.5<.13)bones.geometry.attributes.dampness.setX(bones.count-1,a.wet)
      if((patterned&&tint===coat)||neckSurface)mapHide(bones,a,(u+U)/2,(v+V)/2-mid,co,si,scale,neckSurface)
    }
    const down=a.mode==='Grazing'||a.mode==='Drinking'
    const motion=a.motion
    const dip=motion?.dip??Number(down),spread=g?dip:0
    const phase=(motion?.phase||0)*Math.PI*2
    const strength=motion?.strength||0
    const gallop=motion?.gait==='Gallop'
    const bounce=strength*(gallop?.016:.007)*Math.cos(phase*(gallop?1:2))
    const rock=strength*(gallop?.014:.005)*Math.sin(phase)
    const neutral=(g?.345:zebra?.229:.209)+(young?.026:0)
    const hip=neutral+bounce-rock-.007*life.rest
    const shoulder=neutral+bounce+rock+(g?.064:gnu?.042:.005)-spread*.08-.012*life.rest+.002*life.breath
    const mid=(hip+shoulder)/2
    const slope=Math.atan2(shoulder-hip,.232)
    const width=gnu&&male&&!young?.086:.074
    // Rib cage, rump, brisket and paired hindquarters.
    form(0,mid,0,g?.203:.174,(young?.073:.085)+life.breath*.003,width+life.breath*.004,coat,slope)
    form(-.118,hip+.01,0,.083,.078,width,coat)
    form(.106,shoulder,0,.085,gnu?.107:.084,width+.004,coat,.12)
    if(gnu)form(.079,shoulder+.063,0,.102,.053,width*.86,young?coat:0x514841,.23)
    for(const side of [-1,1])for(const end of [-1,1]){
      const fore=end===1,root=end*.116,w=side*.05
      const top=(fore?shoulder:hip)+side*(motion?.lean||0)*strength
      const anchor=motion?.feet[(side>0?2:0)+Number(fore)]
      const relaxed=zebra&&!fore&&side===(a.id%2?1:-1)?life.rest:0
      const foot=(anchor?.u??(root+(fore?spread*.095:0)))+.035*relaxed
      const outer=anchor?.w??(w+(fore?spread*.194:0))
      const floor=(elevation(px(foot,outer),pz(foot,outer))-ground)/scale
      const rise=(anchor?.lift||0)+.008*relaxed,lift=.022+floor+rise
      // Two-link IK from elbow/stifle to fetlock, with opposite carpal and hock bends.
      const elbow=root-end*(fore?.021:.026)+(foot-root)*.21
      const upper=top*.69+rise*.18
      const dx=foot-.009-elbow,dy=lift+.025-upper
      const reach=Math.max(.001,Math.hypot(dx,dy))
      const length=(neutral+(fore?(g?.064:gnu?.042:.005):0))*.69-.047
      const first=length*.49+.006,second=length*.51+.006
      const along=clamp((first*first-second*second+reach*reach)/(2*reach),0,reach)
      const bend=end*Math.sqrt(Math.max(0,first*first-along*along))
      const knee=elbow+(along*dx-bend*dy)/reach
      const joint=upper+(along*dy+bend*dx)/reach
      const lower=g?0xffe4a5:gnu?0x493e37:coat
      const dirt=a.wet>.25?0x4a3020:0x896043
      form(root,top-.018,w,fore?.046:.055,top*.31,.036,coat,-end*.26)
      segment(root,top,w,elbow,upper,w,.033,coat)
      segment(elbow,upper,w,knee,joint,(w+outer)*.5,.021,coat)
      form(knee,joint,(w+outer)*.5,.016,.019,.015,lower)
      segment(knee,joint,(w+outer)*.5,foot-.009,lift+.025,outer,.013,lower)
      segment(foot-.009,lift+.025,outer,foot,lift,outer,.012,lower)
      if(a.mud>.07){
        const amount=.045*a.mud
        segment(foot,lift,outer,foot-.009+(knee-foot+.009)*amount/(joint-lift),lift+.02+amount,outer,.015,dirt)
      }
      form(foot+.006,lift-.008,outer,.021,.014,.016,a.mud>.25?dirt:ink,-.1-.54*relaxed)
    }
    patterned=false
    const swish=life.swat*(1-strength*.6)
    const tail=-.23+strength*.023*Math.sin(phase-.6)-.039*Math.abs(swish)
    const tip=hip*(.43+.31*Math.abs(swish)),lateral=swish*(g?.19:.135)
    segment(-.18,hip+.03,0,-.207,hip*.77,lateral*.34,.012,zebra?coat:ink)
    segment(-.207,hip*.77,lateral*.34,tail,tip,lateral,.009,zebra?coat:ink)
    segment(tail,tip,lateral,tail-.013,tip-.049,lateral*1.22,.016,ink)
    form(tail-.013,tip-.047,lateral*1.22,.014,.024,.014,ink,-.2)
    // The poll pivots forward when feeding. Giraffes also widen their foreleg stance.
    const upright=g?.266:gnu?.236:.226
    const hx=upright+life.rest*(g?.092:.034)+((g?.44:.304)-upright)*dip+rock*.55+Math.sin(Math.PI*dip)*(g?.175:.065)
    const hy=life.nod-life.rest*(g?.053:.044)+.111*dip+(1-dip)*(shoulder+(g?(young?.342:.427):gnu?.048:.145)-bounce*.74-rock*.58)
    const nx=.111,ny=shoulder+.034
    const neck=g&&male&&!young?.077:g?.062:.071
    segment(nx,ny,0,hx,hy,0,neck,coat,true)
    segment(nx-.054,ny+.025,0,hx-.038,hy+.024,0,g?.013:.022,g?spot:ink)
    if(gnu&&!young){
      for(let i=0;i<8;i++){
        const f=i/8
        const u=.025+f*.126,v=shoulder+.105-.008*f
        segment(u,v,0,u-.024,v+.023+.006*Math.sin(i+a.id),0,.014,ink)
      }
    }
    yaw=life.look*(1-dip)
    const pitch=life.nod*2-life.rest*.18-1.02*dip+(1-dip)*(g?-.14:gnu?-.63:-.48)
    const jaw=g?.104:.094
    const mx=hx+jaw*Math.cos(pitch),my=hy+jaw*Math.sin(pitch)
    form(hx,hy,0,.06,.054,.049,coat,pitch)
    segment(hx,hy,0,mx,my,0,.044,coat)
    form(mx,my,0,.04,.03,.036,g?0xb87138:ink,pitch)
    // Move the mandible separately from the skull and upper muzzle.
    const open=.024+life.chew*.015
    const jawX=mx+Math.sin(pitch)*open,jawY=my-Math.cos(pitch)*open
    segment(hx,hy-.024,0,jawX,jawY,life.grind*.01,.022,coat)
    form(jawX,jawY,life.grind*.01,.03,.011,.026,g?0x995834:ink,pitch)
    for(const s of [-1,1]){
      if(zebra){
        for(let i=0;i<3;i++){
          const f=.21+i*.17
          segment(hx+(mx-hx)*f-.016,hy+(my-hy)*f+.021,s*(.044-.004*i),
            hx+(mx-hx)*f+.007,hy+(my-hy)*f-.019,s*(.043-.004*i),.005,ink)
        }
      }else if(g){
        form(hx-.016,hy-.008,s*.045,.014,.012,.006,spot)
        form(hx+.008,hy+.031,s*.033,.009,.008,.006,spot)
      }
      const eye=.0105*(1-life.blink*.93-life.rest*.06)
      form(hx+.017,hy+.005,s*.046,.012,eye,.007,ink)
      if(eye>.005)form(hx+.021,hy+.008,s*.052,.0028,.0028,.002,0xffefca)
      form(mx+.014,my+.006,s*.031,.008,.006,.006,0x160f10)
      const flick=s<0?life.flickL:life.flickR
      const earX=hx-.04-.038*flick+.016*s*yaw
      const earY=hy+(zebra?.084:.055)-.041*flick-.009*life.rest
      const earZ=s*((zebra?.055:.098)+.018*flick)
      segment(hx-.016,hy+.021,s*.03,earX,earY,earZ,.017,coat)
      segment(hx-.013,hy+.026,s*.036,earX+.006,earY,earZ,.009,gnu?ink:0xa56b49)
      if(g){
        const height=young?.057:.092
        segment(hx-.004,hy+.036,s*.02,hx-.012,hy+height,s*.027,male?.013:.009,spot)
        form(hx-.012,hy+height,s*.027,.013,.014,.013,male&&!young?spot:ink)
      }
      if(gnu){
        const reach=young?.062:male?.145:.11
        segment(hx,hy+.034,s*.024,hx-.014,hy+.01,s*reach,male?.022:.016,ink)
        segment(hx-.014,hy+.01,s*reach,hx+.008,hy+.061,s*reach,.012,ink)
        segment(hx+.008,hy+.061,s*reach,hx+.028,hy+.085,s*reach*.8,.007,ink)
      }
    }
    if(gnu&&!young)for(let i=-3;i<=3;i++){
      const len=(down?.049:.096)-Math.abs(i)*.009
      segment(hx+i*.007,hy-.027,i*.008,hx-.018+i*.008,hy-.027-len,i*.009,.013,ink)
    }
  }
  // Keep environmental geometry in fixed-size batches, even at 10× speed.
  const stems=batch(new T.ConeGeometry(1,1,4),tufts.length*2)
  const prints=batch(new T.CylinderGeometry(1,1,1,8),trackLimit*2)
  const clouds=batch(new T.IcosahedronGeometry(1,0),trackLimit*2)
  const drops=batch(new T.IcosahedronGeometry(1,0),ringLimit*6)
  const waveShape=new T.RingGeometry(.88,1,32)
  waveShape.rotateX(-Math.PI/2)
  const waves=batch(waveShape,ringLimit*2)
  clouds.material=new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false})
  waves.material=new T.MeshBasicMaterial({transparent:true,opacity:.62,depthWrite:false})
  prints.receiveShadow=stems.receiveShadow=true
  function field3D(){
    stems.count=prints.count=clouds.count=drops.count=waves.count=0
    for(const b of tufts){
      const x=X(b),z=Z(b),ground=elevation(x,z)
      const h=b.height*growth(b),bend=Math.max(0,1-(traces.time-b.pressed)/2.5)
      const angle=bend?b.lean:b.angle
      const tint=b.p.food<30?0xb58741:b.p.food<60?0xc6ae45:0x829333
      for(const side of [-1,1]){
        const tilt=side*.3-bend*1.08
        const offset=-Math.sin(tilt)*h*.5
        put(stems,x+offset*Math.cos(angle),ground+Math.cos(tilt)*h*.5,z-offset*Math.sin(angle),
          .014,h,.011,tint,angle,tilt)
      }
    }
    for(const m of traces.steps){
      const age=traces.time-m.time
      if(age>=m.duration)continue
      const x=X(m),z=Z(m),ground=elevation(x,z)
      if(ground<-.045)continue
      const radius=m.size*Math.min(1,(m.duration-age)*.6)
      for(const side of m.split?[-1,1]:[0]){
        const offset=side*.015*radius
        put(prints,x+Math.sin(m.heading)*offset,ground+.002,z+Math.cos(m.heading)*offset,
          .036*radius,.002,(m.split?.012:.024)*radius,m.damp?0x684128:0x927039,m.heading+side*.14)
      }
      if(!reduced&&m.dust&&age<.7){
        for(let i=0;i<2;i++){
          const size=(.025+age*.14)*m.force*(1-age/.7)
          put(clouds,x+age*.11+i*.033,ground+.02+age*(.14+i*.09),z+Math.sin(m.time*5+i)*age*.09,
            size*1.45,size,size*1.2,0xfad295)
        }
      }
    }
    if(!reduced)for(const r of traces.rings){
      const age=traces.time-r.time
      if(age>=1.2)continue
      const x=X(r),z=Z(r)
      for(const delay of [0,.25]){
        const f=(age-delay)/.95
        if(f<=0||f>=1)continue
        const radius=.02+f*.24
        put(waves,x,-.061,z,radius,1,radius,0xc4f8f3)
      }
      for(let i=0;i<6;i++){
        const a=r.heading+i*2.4,v=.67+.12*(i%3)
        const lift=age*(v-2.15*age)
        if(lift<=0)continue
        put(drops,x+Math.cos(a)*age*.29,-.058+lift,z+Math.sin(a)*age*.29,.009,.017,.009,0xb7f7fb)
      }
    }
    upload(stems,prints,clouds,waves,drops)
  }
  let built=-1
  function clearAnimals(){
    for(const mesh of [bones,body]){
      const {hideU,hideV,dampness}=mesh.geometry.attributes
      dampness.array.fill(0);hideV.array.fill(0)
      hideU.needsUpdate=hideV.needsUpdate=dampness.needsUpdate=true
    }
    bones.count=actors.count=body.count=0
  }
  function render(t){
    if(built!==Math.floor(days/10)){build();built=Math.floor(days/10)}
    clearAnimals();ripples.count=0
    updateCover()
    field3D()
    for(const a of census())a.k<3?wildlife(a,t):fauna(a,t)
    if(carrion.food>0){
      const u=X(carrion),v=Z(carrion)
      for(let j=0;j<3;j++)put(body,u+j*.049,elevation(u,v)+.02,v,.075,.055*carrion.food,.058,0x764632)
    }
    position()
    for(let j=0;j<39;j++)for(let i=0;i<4;i++){
      const p={x:river(j*25-100),y:j*25-100}
      put(ripples,X(p)+Math.sin(j+i*8+t*.7)*.2,-.06,Z(p)+i*.15-.3,.12+.06*Math.cos(t+i),.007,.028,0x93f8ff)
    }
    for(const team of teams)if(team.target&&!team.onFoot){
      const x=X(team),z=Z(team)
      const paint=team.name==='A'?0xd34927:0x158177
      put(actors,x,.13,z,.53,.125,.26,paint)
      put(actors,x+.174,.204,z,.17,.06,.254,paint)
      put(actors,x+.27,.135,z,.018,.09,.165,0x343033)
      for(const side of [-1,1]){
        put(actors,x+.27,.162,z+.105*side,.027,.044,.046,0xffe9a7)
        for(const axle of [-1,1]){
          put(body,x+.158*axle,.085,z+.132*side,.094,.094,.055,0x29232a)
          put(body,x+.158*axle,.085,z+.182*side,.042,.042,.012,0xc8ae87)
          put(actors,x-.057+.13*axle,.263,z+.115*side,.018,.18,.018,0x343033)
        }
      }
      put(actors,x-.058,.362,z,.337,.035,.287,0xffedb4)
      put(body,x,.252,z,.045,.055,.048,0x79472b)
      put(body,x,.303,z,.075,.021,.069,0xe1a942)
      put(actors,x+.068,.261,z,.013,.098,.216,0x80bbba)
    }
    dust.value=.28*Math.max(0,1-rain[month]*2)
    upload(actors,ripples,body,bones)
    illuminate()
    if(documentary)filmPosition()
    else{scene.background=null;scene.fog=null}
    renderer.render(scene,documentary?filmCam:cam)
    c.clearRect(0,0,960,600);pins=[]
    if(documentary)return
    c.textAlign='center';c.font='700 14px "Kit Stencil",system-ui'
    overlay(project)
    for(const p of plots)if(p.safe&&(p.issue||p.health<60)&&!assigned(p)){
      const {x,y}=project(p,.34)
      pins.push({x,y,p,alert:true})
      flag(x,y)
    }
    for(const team of teams)if(team.target){
      const {x,y}=project(team.onFoot?team.target:team,.48),goal=project(team.target)
      c.setLineDash([4,4]);line('#fff6b9',2,x,y,goal.x,goal.y);c.setLineDash([])
      oval(x,y,11,11,'#e9bd5c');oval(x,y,9,9,'#4d4a2c');c.fillStyle='#fff6dc';c.fillText(team.name,x,y+5)
    }
  }
  function reset(){built=-1;lastCover=-1}
  // An ID-card portrait: one animal alone, side on, cut out from its own transparent
  // frame. The next paint() puts the scene back.
  let sitting=false
  function portrait(k){
    const subject=animals.find(a=>a.k===k&&!a.young)||visitors.find(a=>a.k===k)
    if(!subject)return null
    const scenery=scene.children.filter(m=>m.isMesh&&m.visible&&![bones,actors,body].includes(m)),kept=[following,bearing,raise,lens]
    sitting=true;following=subject;bearing=subject.heading+.35;raise=.12;lens=k===2?50:k===10?70:80
    try{
      for(const mesh of scenery)mesh.visible=false
      clearAnimals()
      k<3?wildlife(subject,0):fauna(subject,0)
      upload(actors,body,bones)
      filmPosition();scene.background=null;scene.fog=null
      renderer.render(scene,filmCam)
      return cutOut(renderer.domElement)
    }finally{
      for(const mesh of scenery)mesh.visible=true;
      [following,bearing,raise,lens]=kept;sitting=false
    }
  }
  function cutOut(source){
    const w=384,h=240,shot=document.createElement('canvas');shot.width=w;shot.height=h
    const g=shot.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,w,h)
    const data=g.getImageData(0,0,w,h).data
    let x0=w,y0=h,x1=0,y1=0
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>40){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    if(x1<=x0||y1<=y0)return null
    // Fit the animal to the card, standing on its lower edge.
    const card=document.createElement('canvas');card.width=192;card.height=144
    const size=Math.min(176/(x1-x0),132/(y1-y0)),dw=(x1-x0)*size,dh=(y1-y0)*size
    card.getContext('2d').drawImage(source,x0*4,y0*4,(x1-x0)*4,(y1-y0)*4,(192-dw)/2,140-dh,dw,dh)
    return card
  }
  return {render,pick,pan,zoom,home,track,reset,portrait}
}

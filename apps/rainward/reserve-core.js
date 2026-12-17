// Rainward reserve model: the greater ecosystem around camp, the reserve's money,
// land designations, herd-level populations and saves. No DOM here, so the same
// file runs in the page (window.RainwardCore) and in Node tests (module.exports).
// Every number is a gameplay balancing value, not a field measurement.
(function(root){
'use strict'

// ---------- World ----------
// 40 km × 25 km = 1,000 km². Ecology runs on hidden 250 m cells; the map draws
// smooth terrain from them, so no cell edge is ever visible.
const WORLD={w:40,h:25,cols:160,rows:100}
const CELL=WORLD.w/WORLD.cols, CELL_KM2=CELL*CELL, N=WORLD.cols*WORLD.rows
const CAMP={x:20,y:12.5}
const PATCH={w:.095,h:.06}          // the live 95 × 60 m view, centred on camp
const MONTHS='November December January February March April May June July August September October'.split(' ')
const RAIN=[.7,.8,.34,.27,.77,1,.85,.46,.1,.04,.08,.19]
const isDry=m=>RAIN[m]<=.2
const TIERS=[
  {name:'Live study patch',km2:0},
  {name:'Initial reserve',km2:1},
  {name:'Established sanctuary',km2:10},
  {name:'Regional reserve',km2:50},
  {name:'National park',km2:250},
  {name:'Greater ecosystem',km2:1000}]
const DIFFICULTY={
  relaxed:{label:'Relaxed',income:1.3,cost:.85,risk:.6},
  standard:{label:'Standard',income:1,cost:1,risk:1},
  hard:{label:'Hard',income:.8,cost:1.15,risk:1.4}}
// Monthly management cost per km² covered, and a one-off setup fee per km².
const DESIGNATIONS=[
  {id:'strict',name:'Strict sanctuary',color:'#2f8a55',purpose:'Prohibits public access',monthly:30,setup:250,reserveOnly:true},
  {id:'corridor',name:'Migration corridor',color:'#e2a630',purpose:'Protects wildlife movement',monthly:14,setup:150,reserveOnly:false},
  {id:'restoration',name:'Restoration area',color:'#8ccf5a',purpose:'Recovers damaged habitat',monthly:420,setup:900,reserveOnly:true},
  {id:'research',name:'Research zone',color:'#4f8fd6',purpose:'Supports ecological monitoring',monthly:90,setup:600,reserveOnly:true},
  {id:'tourism',name:'Tourism zone',color:'#e0673a',purpose:'Permits controlled visitation',monthly:45,setup:500,reserveOnly:true},
  {id:'buffer',name:'Buffer zone',color:'#a982cf',purpose:'Reduces human–wildlife conflict',monthly:20,setup:200,reserveOnly:false},
  {id:'community',name:'Community land',color:'#c49562',purpose:'Supports negotiated shared use',monthly:6,setup:120,reserveOnly:false}]
const designation=id=>DESIGNATIONS.find(d=>d.id===id)
const SPECIES=[
  {k:0,name:'Plains zebra',diet:'graze',migr:true,count:1800,herds:6,color:'#f4f0e4',growth:.12},
  {k:1,name:'Blue wildebeest',diet:'graze',migr:true,count:4200,herds:9,color:'#5e564e',growth:.16},
  {k:2,name:'Giraffe',diet:'browse',count:140,herds:5,color:'#e9b25f',growth:.08},
  {k:3,name:'African savanna elephant',diet:'mixed',count:210,herds:4,color:'#9a9794',growth:.05},
  {k:4,name:'Black rhinoceros',diet:'browse',count:14,herds:3,color:'#3f3833',growth:.06},
  {k:5,name:'Thomson’s gazelle',diet:'graze',count:900,herds:5,color:'#d3a467',growth:.18},
  {k:6,name:'African buffalo',diet:'graze',count:650,herds:4,color:'#2e2522',growth:.09},
  {k:7,name:'Lion',diet:'predator',count:34,herds:4,color:'#d08f33',growth:.1},
  {k:8,name:'Spotted hyena',diet:'predator',count:70,herds:4,color:'#8c6f45',growth:.12}]
// Wet-season plains and the dry-season river refuge the migrants move between.
const RANGES={wet:{x:9.5,y:6,name:'Ngare short-grass plains'},dry:{x:23,y:15.5,name:'Rainward river flats'}}

const clamp=(n,l,h)=>Math.max(l,Math.min(h,n))
// Later systems (staff, contracts, tourism) plug in here. Each may define
// init, recompute, day, month, recurring, tourism, estimate, serialize, deserialize.
const plugins=[]
function extend(plugin){if(!plugins.includes(plugin))plugins.push(plugin);return plugin}
const idx=(c,r)=>r*WORLD.cols+c
const cellOf=p=>idx(clamp(Math.floor(p.x/CELL),0,WORLD.cols-1),clamp(Math.floor(p.y/CELL),0,WORLD.rows-1))
const cellCenter=i=>({x:(i%WORLD.cols+.5)*CELL,y:(Math.floor(i/WORLD.cols)+.5)*CELL})

// ---------- Noise (seeded, deterministic) ----------
function hash(x,y,s){
  let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041)
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
function vnoise(x,y,s){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf)
  const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s)
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
}
function fbm(x,y,s,octaves=5){
  let t=0,amp=.5,f=1,n=0
  for(let i=0;i<octaves;i++){t+=amp*vnoise(x*f,y*f,s+i*17);n+=amp;amp*=.5;f*=2.03}
  return t/n
}
function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}

// ---------- Geometry ----------
function polygonArea(poly){
  let a=0
  for(let i=0,j=poly.length-1;i<poly.length;j=i++)a+=(poly[j].x+poly[i].x)*(poly[j].y-poly[i].y)
  return Math.abs(a/2)
}
function inPolygon(p,poly){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j]
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside
  }
  return inside
}
function bounds(poly){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const p of poly){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)}
  return {x0,y0,x1,y1}
}
// Drop points closer than `gap` km so a freehand stroke stays light.
function simplify(points,gap){
  const out=[]
  for(const p of points)if(!out.length||Math.hypot(p.x-out.at(-1).x,p.y-out.at(-1).y)>=gap)out.push({x:+p.x.toFixed(4),y:+p.y.toFixed(4)})
  return out
}
// Fraction (0–1) of each cell inside a polygon, from 4 × 4 samples per cell.
function coverage(poly){
  const out=new Map(),b=bounds(poly)
  const c0=clamp(Math.floor(b.x0/CELL),0,WORLD.cols-1),c1=clamp(Math.floor(b.x1/CELL),0,WORLD.cols-1)
  const r0=clamp(Math.floor(b.y0/CELL),0,WORLD.rows-1),r1=clamp(Math.floor(b.y1/CELL),0,WORLD.rows-1)
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    let n=0
    for(let j=0;j<4;j++)for(let i=0;i<4;i++)if(inPolygon({x:(c+(i+.5)/4)*CELL,y:(r+(j+.5)/4)*CELL},poly))n++
    if(n)out.set(idx(c,r),n/16)
  }
  return out
}
function blob(cx,cy,radius,seed,points=28){
  return Array.from({length:points},(_,i)=>{
    const a=i/points*Math.PI*2,r=radius*(.82+.36*vnoise(Math.cos(a)*1.6+5,Math.sin(a)*1.6+5,seed))
    return {x:+(cx+Math.cos(a)*r).toFixed(4),y:+(cy+Math.sin(a)*r*.86).toFixed(4)}
  })
}

// ---------- Region generation ----------
// The main river passes just east of camp, matching the live view's riverbank.
const mainRiverX=y=>CAMP.x+.08+3.1*Math.sin((y-CAMP.y)/5.6)+1.1*Math.sin((y-CAMP.y)/2.1)*Math.min(1,Math.abs(y-CAMP.y)/3)
const escarpX=y=>8.6+2.2*Math.sin(y/4.3)+.9*Math.sin(y/1.7)

function generateRegion(seed=7){
  const R={seed,elev:new Float32Array(N),moist:new Float32Array(N),landuse:new Uint8Array(N),
    eco:new Uint8Array(N),wetland:new Uint8Array(N),baseWood:new Float32Array(N),rivers:[],villages:[],roads:[]}
  const rand=rng(seed*7919+13)
  // Main river polyline, north to south.
  const main=[]
  for(let y=-.5;y<=WORLD.h+.5;y+=.12)main.push({x:mainRiverX(y),y})
  R.rivers.push({name:'Rainward River',points:main,width:.07,perennial:true})
  // Seasonal tributaries rise below the escarpment and run east to the main river.
  for(const [y0,name] of [[3.2,'Lenkiri'],[8.4,'Olkeju'],[17.6,'Sinya'],[22.3,'Moru']]){
    const pts=[]
    let x=escarpX(y0)+.4,y=y0
    while(x<mainRiverX(y)){
      pts.push({x,y})
      x+=.12
      y+=.07*(vnoise(x*.8,y0,seed+3)-.5)*4+((CAMP.y-y)*.0035)
    }
    pts.push({x:mainRiverX(y),y})
    R.rivers.push({name:name+' stream',points:pts,width:.028,perennial:false})
  }
  // Villages: two sit on the old migration route between plains and river.
  const sites=[[14.8,8.4,'Enkare'],[24.6,20.5,'Olmoti'],[5.5,18.5,'Siana'],[31.5,5.2,'Kilele'],[33.8,19.8,'Naboisho'],[13.2,21.6,'Leshuta']]
  for(const [x,y,name] of sites)R.villages.push({x:x+(rand()-.5)*.4,y:y+(rand()-.5)*.4,name,radius:1.7+rand()*1.2})
  // A district road joins the villages and crosses the river by a ford.
  R.roads.push({name:'District road',points:[R.villages[2],R.villages[0],{x:20.5,y:5.4},R.villages[3]].map(p=>({x:p.x,y:p.y}))})
  R.roads.push({name:'Farm track',points:[R.villages[5],{x:17.5,y:19.2},R.villages[1],R.villages[4]].map(p=>({x:p.x,y:p.y}))})

  const mainDist=chamfer(markLines([R.rivers[0]]))
  const streamDist=chamfer(markLines(R.rivers.slice(1)))
  for(let i=0;i<N;i++){
    const p=cellCenter(i)
    const river=mainDist[i]
    const scarp=p.x-escarpX(p.y)
    // West of the escarpment is a plateau; the land falls east to the river.
    let e=.35+.32*clamp(1-scarp/1.1,0,1)*(scarp<0?1:clamp(1-scarp,0,1))+(scarp<0?.25:0)
    e+=.22*fbm(p.x*.18,p.y*.18,seed)-.12*Math.exp(-river*river/6)+.004*(WORLD.w-p.x)*.5
    R.elev[i]=e
    const near=Math.min(river,streamDist[i]+.15)
    const wet=Math.exp(-near/1.4)
    R.moist[i]=clamp(.25+.55*wet+.25*fbm(p.x*.3+9,p.y*.3,seed+5)-.2*(scarp<0?.3:0),0,1)
    // Wetland where a stream meets low ground near the main river.
    if(river>.2&&river<1.4&&e<.4&&fbm(p.x*.9,p.y*.9,seed+11)>.6&&Math.hypot(p.x-CAMP.x,p.y-CAMP.y)>1.6)R.wetland[i]=1
    if(Math.hypot(p.x-21.6,p.y-8.6)<1.3*(.7+.6*vnoise(p.x*2,p.y*2,seed+12)))R.wetland[i]=1
    let wood=clamp(.1+.6*Math.exp(-river/.5)+.35*clamp(1-Math.abs(scarp)/1.6,0,1)+.35*(fbm(p.x*.5,p.y*.5,seed+21)-.5),0,.95)
    if(Math.hypot(p.x-RANGES.wet.x,p.y-RANGES.wet.y)<4.5)wood*=.25   // open short-grass plains
    R.baseWood[i]=wood
    for(const v of R.villages){
      const d=Math.hypot(p.x-v.x,p.y-v.y)
      const reach=v.radius*(.75+.5*fbm(p.x*1.2,p.y*1.2,seed+31))
      if(d<.32)R.landuse[i]=2
      else if(d<reach&&R.landuse[i]!==2&&!R.wetland[i]&&river>.35)R.landuse[i]=1
    }
    // A belt of smallholder farms runs north–south between the plains and the river.
    // One rocky gap near y = 11 km is the last wild crossing.
    const beltX=15.6+1.2*Math.sin(p.y/3.1)
    if(Math.abs(p.x-beltX)<.75*(.8+.4*fbm(p.x,p.y,seed+33))&&Math.abs(p.y-11)>.45&&river>.35&&R.landuse[i]!==2){R.landuse[i]=1;R.wetland[i]=0}
    // Keep the camp itself wild and off the farmland before classifying eco regions.
    if(Math.hypot(p.x-CAMP.x,p.y-CAMP.y)<3.2&&R.landuse[i]===1)R.landuse[i]=0
    // Ecological regions, used for labels, forage and tourism appeal.
    R.eco[i]=R.landuse[i]===2?6:R.landuse[i]===1?5:R.wetland[i]?3:river<.55?2:Math.abs(scarp)<1.4?1:wood>.42?4:0
  }
  return R
}
const ECO_REGIONS=['Open plains','Escarpment woodland','Riverine forest','Wetland','Acacia bushland','Farmland','Village']

// Cells crossed by any of the polylines get distance 0; everything else 1e9.
function markLines(lines,d=new Float32Array(N).fill(1e9)){
  for(const r of lines){
    for(let i=1;i<r.points.length;i++){
      const a=r.points[i-1],b=r.points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(CELL/2))
      for(let s=0;s<=steps;s++){
        const p={x:a.x+(b.x-a.x)*s/steps,y:a.y+(b.y-a.y)*s/steps}
        if(p.x>=0&&p.y>=0&&p.x<WORLD.w&&p.y<WORLD.h)d[cellOf(p)]=0
      }
    }
  }
  return d
}
// Chamfer distance (km) to the nearest water source, for the wet or dry season.
function waterDistance(R,waterPoints,dry){
  const d=markLines(R.rivers.filter(r=>!dry||r.perennial))
  for(let i=0;i<N;i++)if(R.wetland[i]&&!dry)d[i]=0
  for(const w of waterPoints)if(!w.off)d[cellOf(w)]=0
  return chamfer(d)
}
// Two-pass chamfer distance transform, in km, over the hidden cell grid.
function chamfer(d){
  const s=CELL,dg=CELL*Math.SQRT2,C=WORLD.cols,Rw=WORLD.rows
  for(let r=0;r<Rw;r++)for(let c=0;c<C;c++){
    const i=idx(c,r)
    if(c>0)d[i]=Math.min(d[i],d[i-1]+s)
    if(r>0){d[i]=Math.min(d[i],d[i-C]+s);if(c>0)d[i]=Math.min(d[i],d[i-C-1]+dg);if(c<C-1)d[i]=Math.min(d[i],d[i-C+1]+dg)}
  }
  for(let r=Rw-1;r>=0;r--)for(let c=C-1;c>=0;c--){
    const i=idx(c,r)
    if(c<C-1)d[i]=Math.min(d[i],d[i+1]+s)
    if(r<Rw-1){d[i]=Math.min(d[i],d[i+C]+s);if(c<C-1)d[i]=Math.min(d[i],d[i+C+1]+dg);if(c>0)d[i]=Math.min(d[i],d[i+C-1]+dg)}
  }
  return d
}

// ---------- New game ----------
const START={cash:125000,allocation:80000,emergency:15000,rangers:4,vehicles:2,fuel:800}
const PRICES={salary:1450,vehicle:380,fuelPerL:1.45,vet:650,repairs:420,research:300,admin:1100,
  waterPoint:6500,waterUpkeep:120,burnPerKm2:900,clearPerKm2:3800,leaseWild:160,leaseFarm:950,
  leaseFee:2000,leaseFeePerKm2:400,corridorSegment:350,restPasture:800,dispatch:450,compensation:1800}
function newReserve({difficulty='standard',seed=7}={}){
  const diff=DIFFICULTY[difficulty]?difficulty:'standard'
  const region=generateRegion(seed)
  const s={version:1,seed,difficulty:diff,day:0,region,
    reserve:[{poly:blob(CAMP.x-.05,CAMP.y,.6,seed+2),leased:false,km2:0,monthly:0}],
    zones:[],waterPoints:[],burns:[],policy:{grazing:'allowed'},
    trust:60,conflicts:0,events:[],farmed:[],
    grass:new Float32Array(N),wood:new Float32Array(N),degr:new Float32Array(N),invasive:new Float32Array(N),burnt:new Float32Array(N),
    finance:{cash:START.cash,emergency:START.emergency,allocation:START.allocation,fuel:START.fuel,
      rangers:START.rangers,vehicles:START.vehicles,
      restricted:[{name:'Habitat Restoration Grant',amount:20000,use:'restoration'}],
      month:blankMonth(),statements:[],history:[START.cash],insolvent:0},
    herds:[],estimates:{}}
  for(let i=0;i<N;i++){
    const p=cellCenter(i)
    s.grass[i]=region.landuse[i]?.3:clamp(.45+.3*fbm(p.x*.4,p.y*.4,seed+41),0,1)
    s.wood[i]=region.baseWood[i]*(region.landuse[i]?.2:1)
    s.degr[i]=region.landuse[i]?.5:clamp(.15+.35*(fbm(p.x*.35,p.y*.35,seed+51)-.45),0,.6)
    s.invasive[i]=region.landuse[i]===1?.25:clamp((fbm(p.x*.6,p.y*.6,seed+61)-.62)*1.6,0,.6)
  }
  const rand=rng(seed*31+5)
  let id=0
  for(const sp of SPECIES){
    for(let h=0;h<sp.herds;h++){
      const home=sp.migr?(h%2?RANGES.wet:RANGES.dry):{x:CAMP.x+(rand()-.5)*22,y:CAMP.y+(rand()-.5)*14}
      const herd={id:id++,k:sp.k,x:clamp(home.x+(rand()-.5)*5,1,WORLD.w-1),y:clamp(home.y+(rand()-.5)*4,1,WORLD.h-1),
        count:Math.round(sp.count/sp.herds*(.7+rand()*.6)),fed:.7,thirst:0,seen:-999,heading:rand()*6.28}
      if(region.landuse[cellOf(herd)])Object.assign(herd,{x:CAMP.x+(rand()-.5)*6,y:CAMP.y+(rand()-.5)*4})
      s.herds.push(herd)
    }
  }
  recompute(s)
  for(const p of plugins)p.init?.(s,rng(seed*53+id))
  recompute(s)
  observe(s)
  return s
}
function blankMonth(){return {income:{},expense:{}}}
function costScale(s){return DIFFICULTY[s.difficulty].cost}

// Derived data rebuilt after any land change.
function recompute(s){
  const R=s.region
  s.reserveCov=new Float32Array(N)
  for(const part of s.reserve){
    part.cov=coverage(part.poly)
    for(const [i,f] of part.cov)s.reserveCov[i]=Math.min(1,s.reserveCov[i]+f)
  }
  s.zoneCov={}
  for(const d of DESIGNATIONS)s.zoneCov[d.id]=new Float32Array(N)
  for(const z of s.zones){
    const d=designation(z.type)
    z.cov=coverage(z.poly)
    let km2=0
    for(const [i,f0] of z.cov){
      const f=d.reserveOnly?Math.min(f0,s.reserveCov[i]):f0
      s.zoneCov[z.type][i]=Math.min(1,s.zoneCov[z.type][i]+f)
      km2+=f*CELL_KM2
    }
    z.km2=km2
  }
  s.wetWater=waterDistance(R,s.waterPoints,false)
  s.dryWater=waterDistance(R,s.waterPoints,true)
  for(const p of plugins)p.recompute?.(s)
}
function reserveArea(s){let a=0;for(let i=0;i<N;i++)a+=s.reserveCov[i];return a*CELL_KM2}
function tierFor(km2){let t=TIERS[1];for(const x of TIERS)if(km2+1e-6>=x.km2)t=x;return t}
function nextTier(km2){return TIERS.find(t=>t.km2>km2+1e-6)||null}

// ---------- Money ----------
function book(s,kind,cat,amount){
  const m=s.finance.month[kind]
  m[cat]=(m[cat]||0)+amount
}
function available(s,use){
  const f=s.finance
  return f.cash+f.restricted.filter(g=>g.use===use).reduce((t,g)=>t+g.amount,0)
}
// Discretionary spending never takes cash below zero. Restricted grants pay first
// when the purchase matches their use.
function spend(s,amount,cat,use){
  amount=Math.round(amount)
  if(amount<=0)return true
  if(available(s,use)<amount)return false
  let left=amount
  for(const g of s.finance.restricted)if(g.use===use&&left>0){
    const take=Math.min(g.amount,left);g.amount-=take;left-=take
  }
  s.finance.restricted=s.finance.restricted.filter(g=>g.amount>0)
  s.finance.cash-=left
  book(s,'expense',cat,amount)
  return true
}
function earn(s,amount,cat){
  amount=Math.round(amount)
  s.finance.cash+=amount
  book(s,'income',cat,amount)
}
function releaseEmergency(s){
  const f=s.finance
  if(!f.emergency)return 0
  const amount=f.emergency
  f.cash+=amount;f.emergency=0
  book(s,'income','Emergency reserve',amount)
  s.trust=clamp(s.trust-3,0,100)
  return amount
}
function buyFuel(s,litres){
  const cost=litres*PRICES.fuelPerL*costScale(s)
  if(!spend(s,cost,'Fuel'))return false
  s.finance.fuel+=litres
  return true
}
// What each month costs before anything goes wrong.
function recurring(s){
  const f=s.finance,k=costScale(s)
  const lines={
    'Salaries':f.rangers*PRICES.salary,
    'Vehicle maintenance':f.vehicles*PRICES.vehicle,
    'Veterinary supplies':PRICES.vet,
    'Infrastructure repairs':PRICES.repairs+s.waterPoints.length*PRICES.waterUpkeep,
    'Research equipment':PRICES.research,
    'Insurance & administration':PRICES.admin}
  let leases=0
  for(const part of s.reserve)leases+=part.monthly||0
  if(leases)lines['Land leases']=leases
  let zones=0
  for(const z of s.zones)zones+=z.km2*designation(z.type).monthly
  if(zones)lines['Zone management']=zones
  for(const p of plugins)p.recurring?.(s,lines)
  for(const key in lines)lines[key]=Math.round(lines[key]*k)
  return lines
}
const fuelPerDay=s=>s.fuelUse??s.finance.vehicles*9

// ---------- Land actions ----------
function leaseQuote(s,poly){
  const cov=coverage(poly),R=s.region
  let wild=0,farm=0,village=0
  for(const [i,f0] of cov){
    const f=Math.max(0,f0-s.reserveCov[i])
    if(R.landuse[i]===2)village+=f*CELL_KM2
    else if(R.landuse[i]===1)farm+=f*CELL_KM2
    else wild+=f*CELL_KM2
  }
  const k=costScale(s),km2=wild+farm
  const baseMonthly=Math.round(wild*PRICES.leaseWild+farm*PRICES.leaseFarm)
  return {km2,wild,farm,village,
    upfront:Math.round((PRICES.leaseFee+km2*PRICES.leaseFeePerKm2)*k),
    baseMonthly,monthly:Math.round(baseMonthly*k),
    ok:km2>=.05&&village<.02,
    reason:village>=.02?'Villages cannot be leased. Draw around them, or agree community land instead.':km2<.05?'Too small: draw at least 5 hectares of new land.':''}
}
function lease(s,poly){
  const q=leaseQuote(s,poly)
  if(!q.ok)return {ok:false,message:q.reason}
  if(!spend(s,q.upfront,'Land leases'))return {ok:false,message:'Not enough operating capital for the survey and legal fees.'}
  s.reserve.push({poly,leased:true,km2:q.km2,monthly:q.baseMonthly})
  if(q.farm>.05)s.trust=clamp(s.trust-q.farm*4,0,100)
  recompute(s)
  return {ok:true,message:'Leased '+q.km2.toFixed(2)+' km² · $'+q.monthly.toLocaleString('en-US')+' a month'}
}
function zoneQuote(s,poly,type){
  const d=designation(type),cov=coverage(poly)
  let km2=0
  for(const [i,f] of cov)km2+=(d.reserveOnly?Math.min(f,s.reserveCov[i]):f)*CELL_KM2
  const k=costScale(s)
  return {km2,setup:Math.round(Math.max(300,km2*d.setup)*k),monthly:Math.round(km2*d.monthly*k),
    ok:km2>=.01,reason:km2<.01?(d.reserveOnly?d.name+' must be drawn inside the reserve boundary.':'Too small to designate.'):''}
}
function addZone(s,poly,type){
  const q=zoneQuote(s,poly,type)
  if(!q.ok)return {ok:false,message:q.reason}
  if(!spend(s,q.setup,'Zone setup',type==='restoration'?'restoration':undefined))return {ok:false,message:'Not enough capital to set up this zone.'}
  s.zones.push({id:Date.now()%1e9+s.zones.length,type,poly,day:s.day})
  if(type==='community')s.trust=clamp(s.trust+Math.min(12,q.km2*6),0,100)
  if(type==='strict')s.trust=clamp(s.trust-Math.min(6,q.km2*2),0,100)
  recompute(s)
  return {ok:true,message:designation(type).name+' · '+q.km2.toFixed(2)+' km²'}
}
function removeZone(s,id){s.zones=s.zones.filter(z=>z.id!==id);recompute(s)}
function brushCells(points,radius){
  const hit=new Map()
  for(const p of points){
    const c0=Math.floor((p.x-radius)/CELL),c1=Math.floor((p.x+radius)/CELL),r0=Math.floor((p.y-radius)/CELL),r1=Math.floor((p.y+radius)/CELL)
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      if(c<0||r<0||c>=WORLD.cols||r>=WORLD.rows)continue
      const q={x:(c+.5)*CELL,y:(r+.5)*CELL},d=Math.hypot(q.x-p.x,q.y-p.y)
      const f=clamp(1-(d-radius)/CELL,0,1)
      if(f>0)hit.set(idx(c,r),Math.max(hit.get(idx(c,r))||0,f))
    }
  }
  return hit
}
function brushQuote(s,kind,points,radius){
  const hit=brushCells(points,radius)
  let km2=0
  for(const [i,f] of hit)km2+=Math.min(f,s.reserveCov[i])*CELL_KM2
  const per=kind==='burn'?PRICES.burnPerKm2:PRICES.clearPerKm2
  return {km2,cost:Math.round(km2*per*costScale(s)),hit}
}
// Controlled burns clear old grass and seedlings, then green up with the rains.
// In a dry, windy month a fire can escape the line.
function burn(s,points,radius,month,random=Math.random){
  if(!isDry(month)&&RAIN[month]>.3)return {ok:false,message:'Too wet to burn. Wait for the dry season (July–October).'}
  const q=brushQuote(s,'burn',points,radius)
  if(q.km2<.005)return {ok:false,message:'Burns are only allowed inside the reserve.'}
  if(!spend(s,q.cost,'Controlled burns','restoration'))return {ok:false,message:'Not enough capital for a burn crew.'}
  const burned=new Set()
  for(const [i,f] of q.hit)if(s.reserveCov[i]>0){
    s.grass[i]*=1-.9*f;s.invasive[i]*=1-.6*f;s.wood[i]*=1-.12*f;s.burnt[i]=1;burned.add(i)
  }
  let escaped=0,farm=0
  const risk=(isDry(month)?.22:.08)*DIFFICULTY[s.difficulty].risk
  if(random()<risk){
    const front=[...burned]
    for(let ring=0;ring<3;ring++){
      const next=[]
      for(const i of front){
        const c=i%WORLD.cols,r=Math.floor(i/WORLD.cols)
        for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const j=idx(c+dc,r+dr)
          if(c+dc<0||r+dr<0||c+dc>=WORLD.cols||r+dr>=WORLD.rows||burned.has(j)||s.region.wetland[j])continue
          if(random()<.55*s.grass[j]+.15){burned.add(j);next.push(j);escaped++;s.grass[j]*=.15;s.burnt[j]=1;if(s.region.landuse[j])farm++}
        }
      }
      front.splice(0,front.length,...next)
    }
  }
  let message='Burned '+q.km2.toFixed(2)+' km². Expect a green flush after the rains.'
  if(escaped){
    message='The fire jumped the line and burned '+(escaped*CELL_KM2).toFixed(2)+' km² more.'
    if(farm){
      const bill=Math.round(farm*PRICES.compensation*costScale(s))
      s.finance.cash-=bill;book(s,'expense','Compensation',bill)
      s.trust=clamp(s.trust-6-farm*2,0,100)
      message+=' It reached farms: $'+bill.toLocaleString('en-US')+' in compensation, and neighbours are angry.'
    }
  }
  s.events.unshift({day:s.day,text:message})
  return {ok:true,message,escaped}
}
function clearInvasives(s,points,radius){
  const q=brushQuote(s,'clear',points,radius)
  if(q.km2<.005)return {ok:false,message:'Clearing crews work inside the reserve.'}
  if(!spend(s,q.cost,'Invasive removal','restoration'))return {ok:false,message:'Not enough capital for a clearing crew.'}
  for(const [i,f] of q.hit)if(s.reserveCov[i]>0){s.invasive[i]*=1-.7*f;s.degr[i]=Math.min(1,s.degr[i]+.03*f)}
  return {ok:true,message:'Cleared invasive plants from '+q.km2.toFixed(2)+' km². Disturbed soil needs rest to recover.'}
}
function addWaterPoint(s,p){
  if(!(s.reserveCov[cellOf(p)]>0))return {ok:false,message:'Build water points inside the reserve.'}
  if(s.waterPoints.some(w=>Math.hypot(w.x-p.x,w.y-p.y)<1))return {ok:false,message:'Too close to another water point.'}
  if(!spend(s,PRICES.waterPoint*costScale(s),'Water infrastructure'))return {ok:false,message:'A borehole and trough costs $'+Math.round(PRICES.waterPoint*costScale(s)).toLocaleString('en-US')+'.'}
  s.waterPoints.push({x:+p.x.toFixed(3),y:+p.y.toFixed(3),day:s.day})
  recompute(s)
  return {ok:true,message:'Borehole built. Dry-season water draws herds here, and they will graze it hard.'}
}
function setGrazing(s,value){
  if(s.policy.grazing===value)return
  s.policy.grazing=value
  s.trust=clamp(s.trust+(value==='restricted'?-14:6),0,100)
}

// ---------- Ecology ----------
const resistanceAt=(s,i)=>{
  const R=s.region,corridor=s.zoneCov.corridor[i]+s.zoneCov.buffer[i]*.4
  let r=R.landuse[i]===2?6:R.landuse[i]===1?1.6:0
  r*=1-.8*Math.min(1,corridor)
  if(s.zoneCov.tourism[i]>0)r+=.25*s.zoneCov.tourism[i]
  if(s.disturb)r+=s.disturb[i]
  if(s.barrier)r+=s.barrier[i]
  return r
}
function forage(s,i,diet){
  if(diet==='browse')return s.wood[i]*(1-s.invasive[i]*.5)
  if(diet==='mixed')return .5*s.grass[i]+.5*s.wood[i]
  return s.grass[i]*(1-s.invasive[i]*.6)
}
function season(s){return Math.floor(s.day/30)%12}
// One model day: herds move and graze; vegetation grows a little.
function stepDay(s,random=Math.random){
  // A failed rainy season (rainMod well below 1) leaves only perennial water.
  const m=season(s),dry=isDry(m)||(s.rainMod??1)<.5,water=dry?s.dryWater:s.wetWater
  s.day++
  const preyNear=new Map()
  for(const h of s.herds){
    const sp=SPECIES[h.k]
    let target=null
    if(sp.migr)target=dry||m===7?RANGES.dry:RAIN[m]>.3?RANGES.wet:null
    if(sp.diet==='predator'){
      let best=null,score=-Infinity
      for(const p of s.herds)if(SPECIES[p.k].diet==='graze'){
        const d=Math.hypot(p.x-h.x,p.y-h.y),v=Math.sqrt(p.count)-d*4
        if(v>score){score=v;best=p}
      }
      target=best
    }
    const step=(sp.migr&&target?2.4:sp.diet==='predator'?1.4:.7)
    const here=cellOf(h)
    h.thirst=water[here]>(sp.k===2?3:1.6)?Math.min(1,h.thirst+.25):0
    let best={x:h.x,y:h.y},bestScore=-Infinity
    for(let a=0;a<12;a++){
      const ang=a/12*Math.PI*2+h.id,dist=step*(a%2?.55:1)
      const p={x:clamp(h.x+Math.cos(ang)*dist,.3,WORLD.w-.3),y:clamp(h.y+Math.sin(ang)*dist,.3,WORLD.h-.3)}
      const i=cellOf(p)
      let v=forage(s,i,sp.diet)*2-water[i]*(.2+h.thirst*1.2)-resistanceAt(s,i)*1.2
      if(target)v-=Math.hypot(p.x-target.x,p.y-target.y)*(sp.diet==='predator'?.8:.35)
      v-=s.zoneCov.tourism[i]*.15
      v+=random()*.25
      if(s.region.wetland[i]&&sp.k!==6&&sp.k!==3)v-=.4
      if(v>bestScore){bestScore=v;best=p}
    }
    const stay={x:h.x,y:h.y}
    const iStay=cellOf(stay)
    const stayScore=forage(s,iStay,sp.diet)*2-water[iStay]*(.2+h.thirst*1.2)-resistanceAt(s,iStay)*1.2-(target?Math.hypot(h.x-target.x,h.y-target.y)*(sp.diet==='predator'?.8:.35):0)
    if(bestScore>stayScore+.05){h.heading=Math.atan2(best.y-h.y,best.x-h.x);h.x=best.x;h.y=best.y}
    const i=cellOf(h)
    // Grazing pressure, spread over the cell and its neighbours.
    if(sp.diet!=='predator'){
      const weight=sp.k===3?8:sp.k===6?2.4:sp.k===2||sp.k===4?3:sp.k===5?.4:1
      const bite=h.count*weight*.0000045
      const food=forage(s,i,sp.diet)
      h.fed=h.fed*.9+.1*clamp(food*1.6,0,1)
      if(sp.diet==='browse'||sp.diet==='mixed')s.wood[i]=Math.max(.02,s.wood[i]-bite*.25)
      if(sp.diet!=='browse'){
        s.grass[i]=Math.max(0,s.grass[i]-bite)
        if(s.grass[i]<.12)s.degr[i]=Math.min(1,s.degr[i]+bite*.6)
      }
      preyNear.set(i,(preyNear.get(i)||0)+h.count)
      if(s.region.landuse[i]===1&&random()<.08*DIFFICULTY[s.difficulty].risk*(1-Math.min(1,s.zoneCov.buffer[i]+s.zoneCov.corridor[i]*.6))&&!plugins.some(p=>p.preventRaid?.(s,h,i,random))){
        s.conflicts++
        s.trust=clamp(s.trust-1.2,0,100)
        const village=nearestVillage(s.region,h)
        s.events.unshift({day:s.day,text:SPECIES[h.k].name+' herd raided crops near '+village.name+'.'})
        for(const p of plugins)p.raid?.(s,h,village,random)
      }
    }else h.fed=h.fed*.9+.1*clamp((preyNear.get(i)||0)/400+.3,0,1)
    if(s.reserveCov[i]>0)h.seen=s.day
  }
  // Daily vegetation change (a thirtieth of the monthly growth).
  const rain=RAIN[m]*(s.rainMod??1),R=s.region,livestock=s.policy.grazing==='allowed'
  for(let i=0;i<N;i++){
    const restore=s.zoneCov.restoration[i],strict=s.zoneCov.strict[i],community=s.zoneCov.community[i]
    const flush=s.burnt[i]>0&&rain>.3?1.7:1
    const growth=(rain*.034*flush*(1-s.degr[i]*.7)*(1-s.invasive[i]*.5)*(s.soil?.45+.55*s.soil[i]:1)-.006)*(1+restore*.4)
    s.grass[i]=clamp(s.grass[i]+growth,0,R.landuse[i]?.4:1)
    const graze=R.landuse[i]?0:((livestock?.0012*(1-s.reserveCov[i]*.5):0)+community*.0018)*(1-strict)
    s.grass[i]=Math.max(0,s.grass[i]-graze)
    s.degr[i]=clamp(s.degr[i]+graze*.35+s.zoneCov.tourism[i]*.00025-restore*.0035-(s.grass[i]>.5?.0004:0)-strict*.0004,0,1)
    if(!R.landuse[i]){
      const seeds=(R.landuse[i]===0&&s.invasive[i]>0?.0004:0)+s.degr[i]*.0003
      s.invasive[i]=clamp(s.invasive[i]+seeds*(1-restore)-restore*.002,0,1)
      s.wood[i]=clamp(s.wood[i]+((s.woodTarget?s.woodTarget[i]:R.baseWood[i])-s.wood[i])*.0008,0,1)
    }
    if(s.burnt[i]>0)s.burnt[i]=Math.max(0,s.burnt[i]-1/150)
  }
  s.finance.fuel=Math.max(0,s.finance.fuel-fuelPerDay(s))
  for(const p of plugins)p.day?.(s,random)
  if(s.events.length>40)s.events.length=40
}
const nearestVillage=(R,p)=>R.villages.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b)

// Monthly close: pay the bills, collect income, grow or shrink populations,
// write the statement and refresh the (uncertain) population estimates.
function closeMonth(s,random=Math.random){
  const f=s.finance,diff=DIFFICULTY[s.difficulty],m=Math.floor((s.day-1)/30)%12
  const lines=recurring(s)
  // Fuel: buy automatically when stocks run low, at the pump price.
  if(f.fuel<250){
    const litres=600,cost=Math.round(litres*PRICES.fuelPerL*diff.cost)
    f.cash-=cost;f.fuel+=litres;book(s,'expense','Fuel',cost)
  }
  for(const [cat,amount] of Object.entries(lines)){f.cash-=amount;book(s,'expense',cat,amount)}
  earn(s,f.allocation/12*diff.income,'Government allocation')
  let tour=null
  for(const p of plugins)if(p.tourism)tour=p.tourism(s,m,random)
  if(!tour){tour=tourism(s,m);if(tour.revenue)earn(s,tour.revenue,'Tourism')}
  // Populations: logistic growth on food, losses to poaching and conflict outside protection.
  for(const h of s.herds){
    const sp=SPECIES[h.k],i=cellOf(h),inside=s.reserveCov[i]
    let rate=sp.growth/12*(h.fed*1.6-.6)
    const guard=s.patrolCov?s.patrolCov[i]:0
    rate-=(1-inside)*.006*diff.risk*(1-s.zoneCov.buffer[i]*.5)*(1-guard*.6)
    rate-=inside*(1-Math.max(guard,Math.min(1,f.rangers/Math.max(1,reserveArea(s)*.4))))*.003
    if(s.region.landuse[i])rate-=.01
    h.count=Math.max(sp.k===4?1:2,Math.round(h.count*(1+rate)+(random()-.5)*.6))
  }
  if(m===11)encroach(s,random)
  if(f.cash<0){f.insolvent++;s.trust=clamp(s.trust-2,0,100)}else f.insolvent=0
  // Community trust drifts toward a level set by policy and partnership.
  const communityKm2=s.zones.filter(z=>z.type==='community').reduce((t,z)=>t+z.km2,0)
  const settle=50+(s.policy.grazing==='allowed'?8:-8)+Math.min(20,communityKm2*4)-Math.min(25,s.conflicts*1.5)
  s.trust=clamp(s.trust+(settle-s.trust)*.15,0,100)
  s.conflicts=0
  for(const p of plugins)p.month?.(s,random,m)
  const statement={day:s.day,month:MONTHS[m],year:1+Math.floor((s.day-1)/360),income:f.month.income,expense:f.month.expense,
    cash:Math.round(f.cash),visitors:tour.visitors}
  statement.net=Object.values(statement.income).reduce((a,b)=>a+b,0)-Object.values(statement.expense).reduce((a,b)=>a+b,0)
  f.statements.unshift(statement)
  if(f.statements.length>24)f.statements.length=24
  f.history.push(Math.round(f.cash))
  if(f.history.length>120)f.history.shift()
  f.month=blankMonth()
  observe(s,random)
  for(const p of plugins)p.afterMonth?.(s,statement)
  return statement
}
// Each October, farms creep into unprotected wild land next to them. Reserve,
// corridor and community land stop the spread.
function encroach(s,random){
  const R=s.region,C=WORLD.cols,grow=[]
  for(let i=0;i<N;i++){
    if(R.landuse[i]||R.wetland[i]||s.reserveCov[i]>.3||s.zoneCov.corridor[i]>.3||s.zoneCov.community[i]>.3)continue
    const c=i%C,r=Math.floor(i/C)
    let farms=0
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]])if(c+dc>=0&&r+dr>=0&&c+dc<C&&r+dr<WORLD.rows&&R.landuse[idx(c+dc,r+dr)]===1)farms++
    if(farms&&random()<.1*farms*DIFFICULTY[s.difficulty].risk*(s.encroachMod?s.encroachMod[i]:1))grow.push(i)
  }
  for(const i of grow){R.landuse[i]=1;R.eco[i]=5;s.farmed.push(i)}
  if(grow.length)s.events.unshift({day:s.day,text:'Farms cleared '+(grow.length*CELL_KM2).toFixed(1)+' km² of unprotected wild land this year.'})
  return grow.length
}
// Visitors come for wildlife they can actually see from tourism zones.
function tourism(s,m){
  const area=s.zones.filter(z=>z.type==='tourism').reduce((t,z)=>t+z.km2,0)
  if(area<.005)return {visitors:0,revenue:0,area:0}
  let sightings=0
  for(const h of s.herds){
    let best=0
    for(const z of s.zones)if(z.type==='tourism'){
      const b=bounds(z.poly),cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2
      best=Math.max(best,clamp(1-(Math.hypot(h.x-cx,h.y-cy)-Math.sqrt(z.km2))/3,0,1))
    }
    const rare=h.k===4||h.k===7||h.k===3?6:1
    sightings+=best*Math.sqrt(h.count)*rare
  }
  const seasonal=isDry(m)?1.35:RAIN[m]>.8?.6:1
  const visitors=Math.round(Math.min(area*220,sightings*3.2)*seasonal)
  return {visitors,revenue:visitors*42,area}
}
// Rangers only see what is inside the reserve; research zones sharpen counts.
function observe(s,random=Math.random){
  // Phase 10 replaces this with estimates built from real monitoring.
  for(const p of plugins)if(p.observe?.(s,random))return
  const research=s.zones.filter(z=>z.type==='research').reduce((t,z)=>t+z.km2,0)
  const area=Math.max(1,reserveArea(s))
  for(const sp of SPECIES){
    const herds=s.herds.filter(h=>h.k===sp.k)
    const truth=herds.reduce((t,h)=>t+h.count,0)
    if(!herds.length){s.estimates[sp.k]={estimate:0,error:0,last:-999,truth:0};continue}
    const seen=herds.filter(h=>s.day-h.seen<45)
    const coverage=seen.length/herds.length
    const error=clamp(.45-coverage*.2-Math.min(.2,research/area*.6)-(s.researchBonus||0),.05,.6)
    const estimate=Math.round(truth*(1+(random()-.5)*error))
    const last=herds.reduce((a,h)=>Math.max(a,h.seen),-999)
    s.estimates[sp.k]={estimate,error,last,truth}
  }
}

// ---------- Migration connectivity ----------
// Cheapest path from the wet-season plains to the dry-season river, counting
// how much farmland and village it must cross.
function corridorReport(s){
  const C=WORLD.cols,cost=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1)
  const start=cellOf(RANGES.wet),goal=cellOf(RANGES.dry)
  cost[start]=0
  // Binary heap of [cost, cell]; stale entries are skipped when popped.
  const heap=[[0,start]]
  const push=e=>{heap.push(e);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}heap[i]=e}
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;for(;;){let l=2*i+1,m=i;if(l<heap.length&&heap[l][0]<last[0])m=l;if(l+1<heap.length&&heap[l+1][0]<(m===i?last[0]:heap[m][0]))m=l+1;if(m===i)break;heap[i]=heap[m];i=m}heap[i]=last}return top}
  while(heap.length){
    const [d,i]=pop()
    if(d>cost[i])continue
    if(i===goal)break
    const c=i%C,r=Math.floor(i/C)
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(c+dc<0||r+dr<0||c+dc>=C||r+dr>=WORLD.rows)continue
      const j=idx(c+dc,r+dr),v=cost[i]+1+resistanceAt(s,j)*6
      if(v<cost[j]){cost[j]=v;prev[j]=i;push([v,j])}
    }
  }
  let farm=0,village=0,protectedKm=0,length=0,exposed=0
  const path=[]
  for(let i=goal;i!==-1;i=prev[i]){
    path.push(cellCenter(i));length+=CELL
    const corridor=s.zoneCov.corridor[i]+s.reserveCov[i]
    if(corridor>.3)protectedKm+=CELL
    else if(s.region.landuse[i]===1)farm+=CELL
    else if(s.region.landuse[i]===0)exposed+=CELL
    else if(s.region.landuse[i]===2)village+=CELL
  }
  const blocked=farm+village
  return {path:path.reverse(),length,farm,village,protectedKm,exposed,
    status:blocked<.3?'Connected':blocked<2?'Pinched':'Fragmented'}
}

// ---------- Scores ----------
function scores(s){
  let integrity=0,area=0
  for(let i=0;i<N;i++)if(s.reserveCov[i]>0){
    integrity+=s.reserveCov[i]*(1-s.degr[i]*.7-s.invasive[i]*.3)
    area+=s.reserveCov[i]
  }
  const totals=SPECIES.map(sp=>s.herds.filter(h=>h.k===sp.k).reduce((t,h)=>t+h.count,0))
  const shares=totals.map(t=>t/totals.reduce((a,b)=>a+b,0))
  const diversity=-shares.reduce((t,p)=>t+(p>0?p*Math.log(p):0),0)/Math.log(SPECIES.length)
  return {habitat:Math.round(100*integrity/Math.max(area,1e-6)),biodiversity:Math.round(diversity*100),
    trust:Math.round(s.trust),finance:clamp(Math.round(50+s.finance.cash/4000),0,100),totals}
}
function projection(s,months=12){
  const out=[],diff=DIFFICULTY[s.difficulty]
  let cash=s.finance.cash
  const monthly=Object.values(recurring(s)).reduce((a,b)=>a+b,0)
  const m0=season(s)
  let fuel=s.finance.fuel
  for(let n=1;n<=months;n++){
    const m=(m0+n)%12
    fuel-=fuelPerDay(s)*30
    let fuelCost=0
    if(fuel<250){fuel+=600;fuelCost=600*PRICES.fuelPerL*diff.cost}
    let tour=null
    for(const p of plugins)if(p.estimate)tour=p.estimate(s,m)
    cash+=s.finance.allocation/12*diff.income+(tour??tourism(s,m).revenue)-monthly-fuelCost
    out.push(Math.round(cash))
  }
  return out
}

// ---------- Saves ----------
const FIELDS=['grass','wood','degr','invasive','burnt']
function packField(a){
  let bin=''
  for(let i=0;i<a.length;i++)bin+=String.fromCharCode(Math.round(clamp(a[i],0,1)*255))
  return typeof btoa==='function'?btoa(bin):Buffer.from(bin,'binary').toString('base64')
}
function unpackField(text){
  const bin=typeof atob==='function'?atob(text):Buffer.from(text,'base64').toString('binary')
  if(bin.length!==N)throw Error('Field size mismatch')
  const a=new Float32Array(N)
  for(let i=0;i<N;i++)a[i]=bin.charCodeAt(i)/255
  return a
}
const cleanPoly=poly=>Array.isArray(poly)?poly.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)).map(p=>({x:clamp(+p.x,0,WORLD.w),y:clamp(+p.y,0,WORLD.h)})):[]
function serialize(s){
  const out={version:2,seed:s.seed,difficulty:s.difficulty,day:s.day,trust:s.trust,conflicts:s.conflicts,policy:s.policy,
    reserve:s.reserve.map(({poly,leased,km2,monthly})=>({poly,leased,km2,monthly})),
    zones:s.zones.map(({id,type,poly,day})=>({id,type,poly,day})),waterPoints:s.waterPoints,
    finance:{...s.finance,statements:s.finance.statements.slice(0,12)},
    farmed:s.farmed,
    herds:s.herds.map(h=>({id:h.id,k:h.k,x:+h.x.toFixed(3),y:+h.y.toFixed(3),count:h.count,fed:+h.fed.toFixed(3),seen:h.seen})),
    events:s.events.slice(0,12)}
  for(const f of FIELDS)out[f]=packField(s[f])
  for(const p of plugins)p.serialize?.(s,out)
  return out
}
// Saves are untrusted text: rebuild every field rather than trusting the file.
function deserialize(data){
  if(!data||(data.version!==1&&data.version!==2))throw Error('Not a Rainward reserve save')
  const s=newReserve({difficulty:data.difficulty,seed:Number.isInteger(data.seed)?data.seed:7})
  s.day=Math.max(0,Math.floor(+data.day||0))
  s.trust=clamp(Number.isFinite(+data.trust)?+data.trust:50,0,100)
  s.conflicts=Math.max(0,Math.floor(Number.isFinite(+data.conflicts)?+data.conflicts:0))
  s.policy={grazing:data.policy?.grazing==='restricted'?'restricted':'allowed'}
  const parts=(data.reserve||[]).map(p=>({poly:cleanPoly(p.poly),leased:!!p.leased,km2:+p.km2||0,monthly:Math.max(0,+p.monthly||0)})).filter(p=>p.poly.length>2)
  if(parts.length)s.reserve=parts
  s.zones=(data.zones||[]).filter(z=>designation(z.type)).map(z=>({id:+z.id||0,type:z.type,poly:cleanPoly(z.poly),day:+z.day||0})).filter(z=>z.poly.length>2)
  s.waterPoints=(data.waterPoints||[]).filter(w=>Number.isFinite(w?.x)&&Number.isFinite(w?.y)).map(w=>({x:+w.x,y:+w.y,day:+w.day||0,...(w.off?{off:String(w.off).slice(0,20)}:{})}))
  const f=data.finance||{},num=(v,d)=>Number.isFinite(+v)?+v:d
  Object.assign(s.finance,{cash:num(f.cash,START.cash),emergency:Math.max(0,num(f.emergency,0)),allocation:Math.max(0,num(f.allocation,START.allocation)),
    fuel:Math.max(0,num(f.fuel,0)),rangers:Math.max(0,Math.floor(num(f.rangers,START.rangers))),vehicles:Math.max(0,Math.floor(num(f.vehicles,START.vehicles))),
    insolvent:Math.max(0,Math.floor(num(f.insolvent,0))),
    restricted:(f.restricted||[]).filter(g=>g&&typeof g.name==='string').map(g=>({name:g.name.slice(0,80),amount:Math.max(0,num(g.amount,0)),use:String(g.use||'')})),
    history:(f.history||[]).map(Number).filter(Number.isFinite).slice(-120),
    statements:Array.isArray(f.statements)?f.statements.slice(0,12):[],
    month:{income:{...(f.month?.income||{})},expense:{...(f.month?.expense||{})}}})
  if(Array.isArray(data.herds)&&data.herds.length){
    // Herds that arrived or were founded later (Phase 11) are added by id.
    const ids=new Set(s.herds.map(h=>h.id))
    for(const h of data.herds.slice(0,200)){
      const id=Math.floor(num(h?.id,-1))
      if(!SPECIES[h?.k]||id<0||ids.has(id))continue
      ids.add(id);s.herds.push({id,k:h.k,x:0,y:0,count:1,fed:.7,thirst:0,seen:-999,heading:0})
    }
    // Herds that died out are left out of a save; match the rest by id.
    const byId=new Map(data.herds.map(h=>[Math.floor(num(h?.id,-1)),h]))
    s.herds=s.herds.filter(h=>byId.has(h.id))
    s.herds.forEach(herd=>{
      const h=byId.get(herd.id)
      if(h.k!==herd.k)return
      herd.x=clamp(num(h.x,herd.x),0,WORLD.w);herd.y=clamp(num(h.y,herd.y),0,WORLD.h)
      herd.count=Math.max(1,Math.floor(num(h.count,herd.count)));herd.fed=clamp(num(h.fed,.7),0,1);herd.seen=num(h.seen,-999)
    })
  }
  for(const i of Array.isArray(data.farmed)?data.farmed:[])if(Number.isInteger(i)&&i>=0&&i<N&&!s.region.landuse[i]){s.region.landuse[i]=1;s.region.eco[i]=5;s.farmed.push(i)}
  s.events=(data.events||[]).filter(e=>e&&typeof e.text==='string').map(e=>({day:+e.day||0,text:e.text.slice(0,200)}))
  for(const name of FIELDS)if(typeof data[name]==='string')s[name]=unpackField(data[name])
  for(const p of plugins)p.deserialize?.(s,data)
  recompute(s)
  observe(s)
  return s
}

const api={extend,plugins,clamp,rng,brushCells,resistanceAt,blankMonth,book,
  WORLD,CELL,CELL_KM2,N,CAMP,PATCH,MONTHS,RAIN,TIERS,DIFFICULTY,DESIGNATIONS,SPECIES,RANGES,PRICES,START,ECO_REGIONS,
  isDry,designation,fbm,vnoise,hash,cellOf,cellCenter,polygonArea,inPolygon,bounds,simplify,coverage,
  generateRegion,newReserve,recompute,reserveArea,tierFor,nextTier,spend,earn,available,releaseEmergency,buyFuel,recurring,
  leaseQuote,lease,zoneQuote,addZone,removeZone,brushQuote,burn,clearInvasives,addWaterPoint,setGrazing,
  stepDay,closeMonth,encroach,tourism,observe,corridorReport,scores,projection,serialize,deserialize,season,mainRiverX,escarpX,nearestVillage,chamfer,packField,unpackField}
root.RainwardCore=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)

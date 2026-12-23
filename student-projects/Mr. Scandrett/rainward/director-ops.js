// Region-map panels, tools and layers for staff (Phase 4), contracts (Phase 5)
// and tourism (Phase 6). Registers with director.js before the map is built.
(function(){
'use strict'
const D=window.RainwardDirector,Core=window.RainwardCore
if(!D?.kit||!Core?.Ops||!Core.Contracts||!Core.Tourism)return
const K=D.kit,Ops=Core.Ops,Con=Core.Contracts,Tour=Core.Tourism
const {el,button,stat,lines,money,dayLabel,refresh,say,toScreen,path,label}=K
const S=()=>K.S
const pct=v=>Math.round(v*100)+'%'
function bar(value,text){
  const b=el('progress',{max:1,value:Math.max(0,Math.min(1,value))})
  b.setAttribute('aria-label',text)
  return b
}
function select(options,value,onchange,label){
  const s=el('select',{ariaLabel:label})
  for(const [v,t] of options)s.append(el('option',{value:String(v),textContent:t,selected:String(v)===String(value)}))
  s.onchange=()=>onchange(s.value)
  return s
}
function done(result){
  if(result?.message){say(result.message);RainwardKit.result(result.ok)}
  if(result?.ok)K.save('Autosaved')
  K.changed()
}
const STATUS={available:'Available',travel:'Travelling',working:'On site',returning:'Returning',resting:'Resting',leave:'On leave',night:'Night shift'}
function place(p){
  const v=Core.nearestVillage(S().region,p),d=Math.hypot(v.x-p.x,v.y-p.y)
  return d<3?'near '+v.name:Math.hypot(p.x-Core.CAMP.x,p.y-Core.CAMP.y).toFixed(1)+' km from camp'
}

// ---------- Staff pane ----------
function staffPane(){
  const s=S(),o=s.ops,open=o.incidents.filter(i=>i.status==='open')
  const payroll=o.staff.reduce((t,p)=>t+p.salary,0)
  const out=[el('small',{textContent:'STAFF & LOGISTICS'}),el('h2',{textContent:o.staff.length+' staff · '+money(payroll)+'/mo'}),
    stat('Patrol coverage',pct(Ops.patrolShare(s)),'Share of the reserve that patrols reach. Poaching is lower where rangers patrol.'),
    stat('Vehicles ready',o.vehicles.filter(v=>v.status==='ready').length+' of '+o.vehicles.length),
    stat('Calls answered · missed',Object.values(o.resolved).reduce((a,b)=>a+b,0)+' · '+Object.values(o.failed).reduce((a,b)=>a+b,0))]
  const auto=el('input',{type:'checkbox',checked:o.auto})
  auto.onchange=()=>{o.auto=auto.checked;refresh()}
  out.push(el('label',{className:'hq-check'},auto,'Standing order: send the best available team to every call'))
  out.push(el('small',{textContent:'CALLS · '+(open.length?open.length+' WAITING':'NONE WAITING')}))
  for(const inc of o.incidents.filter(i=>i.status==='open'||i.status==='assigned')){
    const kind=Ops.INCIDENTS[inc.type],left=Math.max(0,inc.deadline-s.day)
    const row=el('div',{className:'hq-card'+(inc.status==='open'&&left<=1?' hq-urgent':'')})
    row.append(el('b',{textContent:kind.name+' · '+place(inc)}))
    if(inc.status==='assigned'){
      const p=Ops.person(s,inc.staff)
      row.append(el('p',{className:'hq-note',textContent:(p?p.name+' · '+STATUS[p.status]:'Team on the way')+(p?.task?' · '+Math.ceil(p.task.phase==='out'?p.task.left:p.task.work)+' days':'')}))
    }else{
      const plan=Ops.plan(s,inc)
      row.append(el('p',{className:'hq-note',textContent:left+' day'+(left===1?'':'s')+' to respond. '+(plan.ok?
        plan.staff.name+' ('+Ops.ROLES[plan.staff.role].name.toLowerCase()+(plan.staff.spec===kind.spec?', '+plan.staff.spec.toLowerCase():'')+') · '+(plan.vehicle?'drive':'walk')+' '+plan.travel.toFixed(1)+' days · '+pct(plan.chance)+' chance. '+plan.note:plan.reason)}))
      row.append(el('div',{className:'hq-pair'},button('Dispatch',()=>done(Ops.dispatch(s,inc.id)),{disabled:!plan.ok}),
        button('Show on map',()=>{K.cam.x=inc.x;K.cam.y=inc.y;K.cam.scale=Math.max(K.cam.scale,160);if(!K.visible)K.setVisible(true);K.redraw()})))
    }
    out.push(row)
  }
  out.push(el('small',{textContent:'TEAM'}))
  const posts=o.outposts.map(p=>[p.id,p.name])
  for(const p of o.staff){
    const card=el('div',{className:'hq-card'})
    card.append(el('div',{className:'hq-row'},el('span',{textContent:p.name}),el('b',{textContent:Ops.ROLES[p.role].name})),
      el('p',{className:'hq-note',textContent:p.spec+' · experience '+pct(p.exp)+' · '+money(p.salary)+'/mo · '+STATUS[p.status]}),
      bar(p.stamina/100,'Stamina '+Math.round(p.stamina)+'%'))
    const row=el('div',{className:'hq-pair'})
    if(posts.length>1)row.append(select(posts,p.base,v=>{Ops.setBase(s,'staff',p.id,+v);refresh()},'Base for '+p.name))
    row.append(button('Let go',()=>{K.ask('Let '+p.name+' go? Severance is one month’s salary ('+money(p.salary)+').',()=>done(Ops.fire(s,p.id)))}))
    card.append(row)
    out.push(card)
  }
  out.push(el('small',{textContent:'HIRING · '+cost(Ops.PRICES.recruit)+' RECRUITMENT'}))
  for(const c of o.candidates){
    out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:c.name+' · '+Ops.ROLES[c.role].name+' · '+c.spec+' · exp '+pct(c.exp)+' · '+money(c.salary)+'/mo'}),
      button('Hire',()=>done(Ops.hire(s,c.id)))))
  }
  out.push(el('p',{className:'hq-note',textContent:'New candidates each month. Vets treat injured animals, mechanics halve workshop time, coordinators settle crop-raid complaints, guides lift tourism.'}))
  out.push(el('small',{textContent:'VEHICLES'}))
  for(const v of o.vehicles){
    const row=el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:v.name}),
      el('b',{textContent:v.status==='repair'?'Workshop · '+Math.max(1,Math.ceil(v.repair/(Ops.roleCount(s,'mechanic')?2:1)))+' d':v.status==='out'?'Out':'Ready'})),
      bar(v.condition/100,'Condition '+Math.round(v.condition)+'%'))
    const pair=el('div',{className:'hq-pair'})
    if(posts.length>1)pair.append(select(posts,v.base,x=>{Ops.setBase(s,'vehicle',v.id,+x);refresh()},'Base for '+v.name))
    pair.append(button('Service · '+cost(Ops.PRICES.service),()=>done(Ops.service(s,v.id)),{disabled:v.status!=='ready'}))
    row.append(pair)
    out.push(row)
  }
  out.push(button('Buy a vehicle · '+money(Ops.PRICES.vehicle*Core.DIFFICULTY[s.difficulty].cost),()=>done(Ops.buyVehicle(s))))
  out.push(el('small',{textContent:'PATROL ROUTES'}))
  if(!o.patrols.length)out.push(el('p',{className:'hq-note',textContent:'No patrols yet. Choose Patrol route on the map and drag along the ground rangers should cover.'}))
  const rangers=[['','No ranger'],...o.staff.filter(p=>p.role==='ranger'||p.role==='officer').map(p=>[p.id,p.name])]
  const cars=[['','On foot'],...o.vehicles.map(v=>[v.id,v.name])]
  o.patrols.forEach((pat,n)=>{
    const card=el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:'Route '+(n+1)+' · '+(pat.km||0).toFixed(1)+' km'}),el('b',{textContent:'Active '+pct(pat.activity)})))
    card.append(el('div',{className:'hq-pair'},
      select(rangers,pat.staff??'',v=>{Ops.updatePatrol(s,pat.id,{staff:v});refresh()},'Ranger on route '+(n+1)),
      select(cars,pat.vehicle??'',v=>{Ops.updatePatrol(s,pat.id,{vehicle:v});refresh()},'Vehicle on route '+(n+1)),
      select([['day','Day'],['night','Night']],pat.shift,v=>{Ops.updatePatrol(s,pat.id,{shift:v});refresh()},'Shift on route '+(n+1)),
      button('Remove',()=>{Ops.removePatrol(s,pat.id);done({ok:true,message:'Patrol route removed.'})})))
    out.push(card)
  })
  out.push(el('p',{className:'hq-note',textContent:'Night patrols deter poachers more but tire rangers faster. A ranger below 30% stamina rests instead of patrolling, and walking a long route covers only part of it.'}))
  out.push(el('small',{textContent:'OUTPOSTS'}))
  for(const p of o.outposts)out.push(stat(p.name,p.id?place(p):'Headquarters'))
  out.push(el('p',{className:'hq-note',textContent:'Build ranger stations with the Build tool and station staff and vehicles there to reach remote calls sooner.'}))
  return out
}

// ---------- Contracts pane ----------
function contractsPane(){
  const s=S(),C=s.contracts
  const out=[el('small',{textContent:'CONSERVATION CONTRACTS'})]
  const live=C.list.filter(c=>['active','reporting','verifying'].includes(c.status)),offers=C.list.filter(c=>c.status==='offer')
  out.push(el('h2',{textContent:live.length+' active · '+offers.length+' offered'}))
  for(const c of live){
    const card=el('div',{className:'hq-card'})
    const left=c.track.deadline-s.day
    card.append(el('b',{textContent:c.title}),el('p',{className:'hq-note',textContent:Con.SPONSORS[c.sponsor]+' · '+money(c.award)+' ('+money(c.upfront)+' paid) · '+
      (c.status==='active'?left+' days left':c.status==='reporting'?'Final report being written':'Sponsor verifying until '+dayLabel(c.track.verifyUntil))}))
    for(const p of Con.progress(s,c)){
      card.append(el('div',{className:'hq-goal'},el('span',{textContent:(p.value>=.999?'✓ ':'')+p.text}),bar(p.value,p.text+' '+pct(p.value))))
    }
    if(c.status==='active'){
      const pair=el('div',{className:'hq-pair'})
      if(c.objectives.some(o=>o.kind==='surveys'))pair.append(button('Send an ecologist to survey',()=>done(Con.runSurvey(s,c.id))))
      pair.append(button('Submit final report',()=>done(Con.submitReport(s,c.id)),{disabled:!Con.complete(s,c)}))
      card.append(pair)
    }
    out.push(card)
  }
  out.push(el('small',{textContent:'OFFERS'}))
  if(!offers.length)out.push(el('p',{className:'hq-note',textContent:'No offers right now. Sponsors post new work each month.'}))
  for(const c of offers){
    const t=Con.TEMPLATES.find(x=>x.id===c.template)
    const card=el('div',{className:'hq-card'},el('b',{textContent:c.title}),
      el('p',{className:'hq-note',textContent:c.category+' · '+Con.SPONSORS[c.sponsor]+' (relationship '+Math.round(C.relations[c.sponsor])+')'}),
      el('p',{className:'hq-note',textContent:t.brief}),
      stat('Award',money(c.award)),stat('On signing',money(c.upfront)+(t.restricted?' · restricted to '+t.restricted:'')),stat('Time',c.days+' days'),
      el('ul',{className:'hq-list'},...c.objectives.map(o=>el('li',{textContent:Con.describe(o)}))),
      el('p',{className:'hq-note',textContent:'Offer closes '+dayLabel(c.expires)+'.'+(t.conflicts?' Conflicts with '+t.conflicts.map(id=>Con.TEMPLATES.find(x=>x.id===id).title).join(', ')+'.':'')+' Below 75% at the deadline, half the advance is repaid.'}),
      el('div',{className:'hq-pair'},button('Accept',()=>done(Con.accept(s,c.id))),button('Decline',()=>{Con.decline(s,c.id);refresh()})))
    out.push(card)
  }
  out.push(el('small',{textContent:'SPONSORS'}))
  for(const [k,name] of Object.entries(Con.SPONSORS)){
    const r=C.relations[k]
    out.push(el('div',{className:'hq-goal'},el('span',{textContent:name+' · '+Math.round(r)}),bar(r/100,name+' relationship '+Math.round(r))))
  }
  out.push(stat('Herd crossings seen · documented',C.crossings+' · '+C.documented,'A crossing is documented when it happens under patrol cover or on corridor or research land.'))
  if(C.history.length){
    out.push(el('small',{textContent:'HISTORY'}))
    for(const h of C.history.slice().reverse())out.push(stat(h.title+' · '+h.outcome,money(h.amount)))
  }
  return out
}

// ---------- Tourism pane ----------
function tourismPane(){
  const s=S(),T=s.tourism,last=T.last
  const out=[el('small',{textContent:'TOURISM'}),el('h2',{textContent:last?last.visitors+' visitors last month':'No visitors yet'})]
  if(!Tour.tourismKm2(s))out.push(el('p',{className:'hq-note',textContent:'Draw a tourism zone inside the reserve (Zone tool), then grade safari routes through it. Visitors only come where they can drive and see animals.'}))
  out.push(stat('Reputation',Math.round(T.reputation)+' / 100'),stat('Average rating',last?'★'.repeat(Math.round(last.rating))+' '+last.rating.toFixed(1):'—'),
    stat('Revenue · operations',last?money(last.revenue)+' · '+money(last.operations):'—'))
  if(last?.limits.length)out.push(el('p',{className:'hq-note hq-bad',textContent:last.limits.join('. ')+'.'}))
  out.push(el('small',{textContent:'PRICES & CAPACITY'}))
  for(const [key,name,step,unit] of [['fee','Entrance fee',5,'$'],['capacity','Daily visitor capacity',10,''],['guidedPrice','Guided excursion',5,'$'],['photoPrice','Photography expedition',10,'$'],['buses','Visitor buses ('+money(Tour.BUS.lease)+'/mo each)',1,'']]){
    const input=el('input',{type:'number',min:0,step,value:T[key],ariaLabel:name})
    input.onchange=()=>{Tour.set(s,key,input.value);input.value=s.tourism[key];K.redraw()}
    out.push(el('label',{className:'hq-row hq-input'},el('span',{textContent:name+(unit?' ('+unit+')':'')}),input))
  }
  out.push(el('small',{textContent:'WHO COMES'}))
  for(const [k,seg] of Object.entries(Tour.SEGMENTS)){
    const v=last?.segments[k]
    out.push(el('div',{className:'hq-goal'},el('span',{textContent:seg.name+' · '+(v?v.visitors:0)+' · wants '+seg.wants.toLowerCase()}),bar(v?v.satisfaction:0,seg.name+' satisfaction '+pct(v?v.satisfaction:0))))
  }
  if(last){out.push(el('small',{textContent:'LAST MONTH’S INCOME'}),lines(last.lines))}
  out.push(el('small',{textContent:'IMPACT'}),
    stat('Route crowding',last?pct(last.crowd):'—','Above 100% vehicles crowd sightings, animals avoid the routes and some visitors stop coming.'),
    stat('Ground condition on routes',last?pct(1-last.erosion):'—'),stat('Waste backlog',Math.round(T.waste)+' bags','Campsites and lodges handle waste better than day visits.'))
  out.push(el('small',{textContent:'FACILITIES & ROUTES'}))
  for(const f of T.facilities)out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:Tour.FACILITIES[f.type].name+' · '+money(Tour.FACILITIES[f.type].upkeep)+'/mo'}),
    button('Remove',()=>{K.ask('Remove this '+Tour.FACILITIES[f.type].name.toLowerCase()+'? Its building cost is not refunded.',()=>{Tour.demolish(s,f.id);done({ok:true,message:'Removed.'})})})))
  T.routes.forEach((r,n)=>out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:'Safari route '+(n+1)+' · '+(r.km||0).toFixed(1)+' km'}),
    button('Remove',()=>{Tour.removeRoute(s,r.id);done({ok:true,message:'Safari route closed.'})}))))
  if(!T.facilities.length&&!T.routes.length)out.push(el('p',{className:'hq-note',textContent:'Use Safari route and Facility on the map. Campsites suit families, lodges bring luxury visitors, and a hide by a wetland draws birdwatchers and photographers.'}))
  out.push(el('small',{textContent:'REVIEWS'}))
  if(!T.reviews.length)out.push(el('p',{className:'hq-note',textContent:'No reviews yet.'}))
  for(const r of T.reviews)out.push(el('p',{className:'hq-review'},el('b',{textContent:'★'.repeat(r.stars)+'☆'.repeat(5-r.stars)+' '+Tour.SEGMENTS[r.segment].name}),' '+r.text))
  return out
}
K.addPane('staff','Staff',staffPane)
K.addPane('contracts','Contracts',contractsPane)
K.addPane('tourism','Tourism',tourismPane)

// ---------- Map tools ----------
const cost=n=>money(n*Core.DIFFICULTY[S().difficulty].cost)
K.addTool({id:'patrol',name:'Patrol route',kind:'line',
  hint:'Drag along the ground a ranger should patrol. Each route needs a ranger; a vehicle lets them cover it all in a day.',
  quote(job){const km=Ops.lineLength(job.points);return {ok:km>=.3,text:km<.3?'Draw a longer patrol route.':'Patrol route · '+km.toFixed(1)+' km. Rangers and vehicles are assigned in the Staff tab.'}},
  apply:job=>Ops.addPatrol(S(),job.points)})
K.addTool({id:'safari',name:'Safari route',kind:'line',
  hint:'Drag a game-drive track through a tourism zone. Visitors see the animals within about 1.5 km of it, and wear the ground along it.',
  quote(job){const km=Ops.lineLength(job.points);return km<.3?{ok:false,text:'Draw a longer safari route (at least 0.3 km).'}:{ok:true,text:'Safari track · '+km.toFixed(1)+' km: '+money(Tour.routeQuote(S(),job.points))+' to grade.'}},
  apply:job=>Tour.addRoute(S(),job.points)})
let facility='camp'
K.addTool({id:'facility',name:'Facility',kind:'point',
  hint:'Tap inside a tourism zone to put up a campsite or hide. Lodges and visitor centres are built with the Build tool.',
  control(){
    const s=el('select',{ariaLabel:'Facility to build'})
    for(const [id,f] of Object.entries(Tour.FACILITIES))if(id!=='lodge')s.append(el('option',{value:id,textContent:f.name}))
    s.onchange=()=>{facility=s.value;K.setTool('facility')}
    return s
  },
  quote(){const f=Tour.FACILITIES[facility];return {ok:true,text:f.name+': '+cost(f.cost)+' to build, '+money(f.upkeep)+' a month.'+(f.beds?' '+f.beds+' beds.':' Quiet spots near wetlands suit birdwatchers.')}},
  apply:job=>Tour.build(S(),facility,job.point)})

// ---------- Map layers ----------
const ICON={snare:'⚠',poaching:'!',injury:'+',conflict:'☹',invasive:'✿'}
K.addLayer((ctx,px)=>{
  const s=S(),f=K.api.elapsed(),now=performance.now()
  ctx.lineCap=ctx.lineJoin='round'
  // Safari routes and tourist vehicles.
  for(const r of s.tourism.routes){
    path(r.points);ctx.strokeStyle='#5b3a1d';ctx.lineWidth=Math.max(5,.03*px);ctx.stroke()
    ctx.strokeStyle='#e9b46b';ctx.lineWidth=Math.max(2.5,.016*px);ctx.stroke()
  }
  const trips=s.tourism.trips||0,routes=s.tourism.routes
  if(routes.length)for(let i=0;i<trips;i++){
    const r=routes[i%routes.length],t=((s.day+f)*.9+i*.618)%2,u=t<1?t:2-t
    const q=toScreen(Ops.pointAlong(r.points,u))
    ctx.fillStyle='#fff';ctx.strokeStyle='#3a2a18';ctx.lineWidth=2;ctx.fillRect(q.x*2-6,q.y*2-4,12,8);ctx.strokeRect(q.x*2-6,q.y*2-4,12,8)
  }
  for(const fac of s.tourism.facilities){
    const q=toScreen(fac)
    ctx.fillStyle=fac.type==='lodge'?'#c9873d':fac.type==='hide'?'#6c8b4a':'#e8d39a'
    ctx.strokeStyle='#2c1e10';ctx.lineWidth=2
    ctx.beginPath()
    if(fac.type==='hide'){ctx.rect(q.x*2-9,q.y*2-7,18,14)}else{ctx.moveTo(q.x*2,q.y*2-13);ctx.lineTo(q.x*2+12,q.y*2+8);ctx.lineTo(q.x*2-12,q.y*2+8);ctx.closePath()}
    ctx.fill();ctx.stroke()
    if(K.cam.scale>120)label(Tour.FACILITIES[fac.type].name,{x:fac.x,y:fac.y+20/K.cam.scale},{size:10})
  }
  // Patrol routes: blue by day, violet by night; faint when nobody walks them.
  for(const pat of s.ops.patrols){
    path(pat.points);ctx.globalAlpha=.35+.65*pat.activity
    ctx.strokeStyle='#10283a';ctx.lineWidth=8;ctx.stroke()
    ctx.strokeStyle=pat.shift==='night'?'#b9a0ff':'#6fd2ff';ctx.lineWidth=5;ctx.setLineDash([14,10]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1
  }
  for(const o of s.ops.outposts.slice(1)){
    const q=toScreen(o)
    ctx.fillStyle='#ffca71';ctx.strokeStyle='#2a1c08';ctx.lineWidth=2
    ctx.beginPath();ctx.rect(q.x*2-9,q.y*2-6,18,13);ctx.fill();ctx.stroke()
    ctx.beginPath();ctx.moveTo(q.x*2-12,q.y*2-5);ctx.lineTo(q.x*2,q.y*2-15);ctx.lineTo(q.x*2+12,q.y*2-5);ctx.closePath();ctx.fill();ctx.stroke()
    label(o.name,{x:o.x,y:o.y+22/K.cam.scale},{size:10})
  }
  // Staff out on jobs glide along their task path.
  for(const p of s.ops.staff){
    const t=p.task
    if(!t)continue
    let pos=t.to
    if(t.phase!=='work'){
      const left=Math.max(0,t.left-f),g=Math.max(0,Math.min(1,1-left/t.total))
      pos=t.phase==='out'?{x:t.from.x+(t.to.x-t.from.x)*g,y:t.from.y+(t.to.y-t.from.y)*g}:{x:t.to.x+(t.from.x-t.to.x)*g,y:t.to.y+(t.from.y-t.to.y)*g}
    }
    const q=toScreen(pos)
    ctx.fillStyle=t.vehicle!=null?'#2f7d4f':'#c2e07a';ctx.strokeStyle='#fff';ctx.lineWidth=2.5
    ctx.beginPath();ctx.arc(q.x*2,q.y*2,7,0,7);ctx.fill();ctx.stroke()
  }
  // Incidents pulse until someone deals with them.
  for(const inc of s.ops.incidents){
    if(inc.status!=='open'&&inc.status!=='assigned')continue
    const q=toScreen(inc),pulse=inc.status==='open'?(Math.sin(now/220)+1)*4:0
    ctx.fillStyle=inc.status==='open'?'rgba(214,56,32,.25)':'rgba(255,202,113,.25)'
    ctx.beginPath();ctx.arc(q.x*2,q.y*2,18+pulse,0,7);ctx.fill()
    ctx.fillStyle=inc.status==='open'?'#d63820':'#e0a43b';ctx.strokeStyle='#fff';ctx.lineWidth=2.5
    ctx.beginPath();ctx.arc(q.x*2,q.y*2,12,0,7);ctx.fill();ctx.stroke()
    ctx.fillStyle='#fff';ctx.font='700 18px system-ui';ctx.textAlign='center';ctx.fillText(ICON[inc.type],q.x*2,q.y*2+6)
  }
},{id:'operations',name:'Staff, patrols, incidents & safari routes'})
K.addBadge('staff',s=>({n:s.ops.incidents.filter(i=>i.status==='open').length}))
K.addPicker((w,scale)=>{
  const s=S(),reach=16/scale
  const inc=s.ops.incidents.find(i=>i.status==='open'&&Math.hypot(i.x-w.x,i.y-w.y)<reach)
  if(inc){
    const kind=Ops.INCIDENTS[inc.type],plan=Ops.plan(s,inc)
    K.confirm(kind.name+' · '+Math.max(0,inc.deadline-s.day)+' days left. '+(plan.ok?'Send '+plan.staff.name+' ('+Ops.ROLES[plan.staff.role].name.toLowerCase()+'), '+
      (plan.vehicle?'driving '+plan.vehicle.name:'on foot')+': '+plan.travel.toFixed(1)+' days out, '+plan.work+' on site, '+pct(plan.chance)+' chance. '+plan.note:plan.reason),plan.ok,()=>Ops.dispatch(s,inc.id))
    return true
  }
  const busy=s.ops.incidents.find(i=>i.status==='assigned'&&Math.hypot(i.x-w.x,i.y-w.y)<reach)
  if(busy){const p=Ops.person(s,busy.staff);say(Ops.INCIDENTS[busy.type].name+': '+(p?p.name+' is '+STATUS[p.status].toLowerCase():'a team is on the way')+'.');return true}
  const fac=s.tourism.facilities.find(f=>Math.hypot(f.x-w.x,f.y-w.y)<reach)
  if(fac){const F=Tour.FACILITIES[fac.type];say(F.name+(F.beds?' · '+F.beds+' beds':'')+' · '+money(F.upkeep)+' a month.');return true}
  return false
},'operations')
})()

// Region-map panels for monitoring (Phase 10) and generations (Phase 11):
// the Research tab (what you know, how old it is, how to learn more), the
// Families tab (named animals, lineages, genetics, decades of records), the
// Monitor tool (camera traps, rain gauges, GPS collars) and their map layer.
(function(){
'use strict'
const D=window.RainwardDirector,Core=window.RainwardCore
if(!D?.kit||!Core?.Science||!Core.Lineage)return
const K=D.kit,Sc=Core.Science,L=Core.Lineage
const {el,button,stat,money,dayLabel,refresh,say,toScreen}=K
const S=()=>K.S
const pct=v=>Math.round(v*100)+'%'
const ago=(s,day)=>day<0?'never':s.day-day<1?'today':Math.round(s.day-day)+' days ago'
function done(result){if(result?.message){say(result.message);RainwardKit.result(result.ok)};if(result?.ok)K.save('Autosaved');K.changed()}
const goTo=(p,scale=160)=>{K.cam.x=p.x;K.cam.y=p.y;K.cam.scale=Math.max(K.cam.scale,scale);if(!K.visible)K.setVisible(true);K.redraw()}
const cost=n=>money(n*Core.DIFFICULTY[S().difficulty].cost)

// A small bar chart: one bar per value, nulls left as gaps.
function bars(values,{label,color='#1f6149',fmt=v=>String(v),height=110}={}){
  const c=el('canvas',{width:540,height,className:'hq-spark'})
  c.setAttribute('role','img');c.setAttribute('aria-label',label)
  const g=c.getContext('2d'),real=values.filter(v=>v!=null),hi=Math.max(1e-9,...real),n=Math.max(values.length,1),w=520/n
  g.font='600 18px system-ui';g.fillStyle='#49360d'
  if(!real.length){g.fillText('No measurements yet',12,height/2);return c}
  values.forEach((v,i)=>{if(v==null)return;const h=(v/hi)*(height-30);g.fillStyle=color;g.fillRect(10+i*w+w*.15,height-10-h,w*.7,h)})
  g.fillStyle='#49360d';g.fillText(fmt(real.at(-1)),10,20)
  return c
}

// ---------- Research ----------
let surveySpecies=4
function researchPane(){
  const s=S(),X=s.science
  const out=[el('small',{textContent:'RESEARCH & MONITORING'}),el('h2',{textContent:'What you actually know'}),
    el('p',{className:'hq-note',textContent:'Every number below comes from someone or something that saw it, on a date, with an error. The base map is satellite imagery: it shows greenness, not grass species, soil or invasive cover.'})]
  const table=el('table',{className:'hq-table'})
  table.append(el('tr',{},el('th',{textContent:'Species'}),el('th',{textContent:'Estimate'}),el('th',{textContent:'Counted'}),el('th',{textContent:'Best source'})))
  for(const sp of Core.SPECIES){
    const e=s.estimates[sp.k]
    if(e.estimate==null&&e.last<0&&sp.k>8)continue
    const best=Object.entries(e.sources||{}).map(([k])=>k).sort((a,b)=>Sc.SOURCES[a].err-Sc.SOURCES[b].err)[0]
    table.append(el('tr',{},el('td',{},el('i',{className:'hq-dot',style:'background:'+sp.color}),sp.name),
      el('td',{textContent:e.estimate==null?'No data':'~'+e.estimate.toLocaleString('en-US')+' ±'+Math.round(e.error*100)+'%',className:e.error>.5?'hq-bad':''}),
      el('td',{textContent:e.oldest==null?'—':e.groups+' group'+(e.groups>1?'s':'')+', '+(e.oldest<45?'all this month':'oldest '+Math.round(e.oldest/30)+' months ago')}),
      el('td',{textContent:best?Sc.SOURCES[best].name:'—'})))
  }
  out.push(table)
  out.push(el('small',{textContent:'SURVEYS'}))
  const hasLab=Core.Build?.working(s,'lab').length>0
  for(const [id,v] of Object.entries(Sc.SURVEYS)){
    const last=id==='census'?X.lastCensus:id==='vegetation'?X.lastVeg:-1
    const price=v.cost*(id==='genetics'&&hasLab?.5:1)
    const card=el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('b',{textContent:v.name}),el('span',{textContent:cost(price)+(v.roles?' · '+v.roles.map(r=>Core.Ops.ROLES[r].name.toLowerCase()).join(' or '):'')})),
      el('p',{className:'hq-note',textContent:v.does+(last>=0?' Last done '+dayLabel(last)+'.':'')}))
    if(id==='genetics'){
      const sel=el('select',{ariaLabel:'Species to sample'})
      for(const sp of Core.SPECIES)if(s.herds.some(h=>h.k===sp.k))sel.append(el('option',{value:sp.k,textContent:sp.name,selected:sp.k===surveySpecies}))
      sel.onchange=()=>surveySpecies=+sel.value
      card.append(el('div',{className:'hq-pair'},sel,button('Sample',()=>done(Sc.runSurvey(s,'genetics',+sel.value)))))
    }else card.append(button('Commission '+v.name.toLowerCase(),()=>done(Sc.runSurvey(s,id))))
    out.push(card)
  }
  out.push(el('label',{className:'hq-check'},el('input',{type:'checkbox',checked:X.waterTesting,onchange:e=>done(Sc.setWaterTesting(s,e.target.checked))}),
    ' Monthly water testing ('+cost(hasLab?100:Sc.WATER_TESTING.monthly)+'/mo'+(hasLab?' with lab':', less with a lab')+'). '+Sc.WATER_TESTING.does))
  out.push(el('small',{textContent:'MONITORING NETWORK'}),el('p',{className:'hq-note',textContent:'Place camera traps and rain gauges with the Monitor tool; tap a herd you can see to collar it.'}))
  for(const d of X.devices){
    const D2=Sc.DEVICES[d.type]
    out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:D2.name+' '+d.id+(d.lost?' · '+d.lost:d.type==='camera'?' · '+(d.monthHits||0)+' sightings last month':'')}),
      el('span',{className:'hq-pair'},button('Show',()=>goTo(d)),d.free?el('span'):button(d.lost?'Clear':'Remove',()=>done(Sc.removeDevice(s,d.id))))))
  }
  for(const c of X.collars){
    out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:'GPS collar · '+Sc.herdLabel(s,c.herd)}),el('b',{textContent:c.battery>0?Math.round(c.battery/30)+' months of battery':'Silent'})))
  }
  const years=Sc.rainfallYears(s).slice(-20)
  out.push(el('small',{textContent:'RAINFALL RECORD'}),
    bars(years.map(y=>y.months>=10?y.mm:null),{label:'Rainfall by year from the reserve’s gauges',color:'#3c7fbf',fmt:v=>v+' mm last full year'}),
    el('p',{className:'hq-note',textContent:years.length?'Years run November to October. A single gauge at camp misses storms elsewhere; a run of dry years is how a changing climate shows up.':'Gauges record rain month by month.'}))
  return out
}

// ---------- Families ----------
let familySpecies=3
function familiesPane(){
  const s=S(),Lg=s.lineage
  const present=Core.SPECIES.filter(sp=>s.herds.some(h=>h.k===sp.k)||Lg.animals.some(a=>a.k===sp.k&&a.seen>=0))
  if(!present.some(sp=>sp.k===familySpecies))familySpecies=present[0]?.k??3
  const sel=el('select',{ariaLabel:'Species'})
  for(const sp of present)sel.append(el('option',{value:sp.k,textContent:sp.name,selected:sp.k===familySpecies}))
  sel.onchange=()=>{familySpecies=+sel.value;refresh()}
  const sp=Core.SPECIES[familySpecies],life=L.LIFE[familySpecies]
  const out=[el('small',{textContent:'FAMILIES & GENERATIONS'}),el('h2',{textContent:'Known animals'}),sel,
    el('p',{className:'hq-note',textContent:life.full?'Every '+sp.name.toLowerCase()+' has an ID file. News about them arrives when someone sees their group.':'Each '+life.word+'’s leader and a few members have ID files. Families keep the name of the animal who led them when the reserve began.'})]
  // Genetics.
  const m=Lg.measured[familySpecies]
  out.push(stat('Genetic diversity',m?pct(m.H)+' (sampled '+dayLabel(m.day)+')':'Not measured',
    'Below about 45%, inbreeding means fewer young survive. Only DNA sampling (Research tab) measures it.'))
  if(m&&m.H<.5)out.push(el('p',{className:'hq-note hq-bad',textContent:'Diversity is low: this population is inbred. Connected land lets wide-ranging species mix with others; small ones need new animals brought in.'}))
  const T=L.TRANSLOCATE[familySpecies]
  if(T){
    const q=L.translocationCheck(s,familySpecies)
    out.push(el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('b',{textContent:'Bring in: '+T.name}),el('span',{textContent:cost(T.cost)})),
      el('p',{className:'hq-note',textContent:T.does+(q.ok?'':' '+q.reason)}),
      button('Translocate',()=>{K.ask('Bring in '+T.name.toLowerCase()+' for '+money(q.cost)+'?',()=>done(L.translocate(s,familySpecies)))},{disabled:!q.ok})))
  }
  // Animals the reserve knows about.
  const known=L.known(s,familySpecies).sort((a,b)=>(b.alive-a.alive)||(b.leader-a.leader)||(b.age-a.age)).slice(0,40)
  out.push(el('small',{textContent:'ID FILES'}))
  if(!known.length)out.push(el('p',{className:'hq-note',textContent:'Nobody has seen these animals closely enough to identify them yet.'}))
  for(const a of known){
    const card=el('div',{className:'hq-card'+(a.alive?'':' hq-faded')},el('div',{className:'hq-row'},el('b',{textContent:(a.photos?'★ ':'')+a.name}),el('span',{textContent:a.alive?a.sex+', '+a.age+(a.stage==='elder'?' · elder':''):'✝ '+a.age})),
      el('p',{className:'hq-note',textContent:[a.role?a.role[0].toUpperCase()+a.role.slice(1)+' of '+a.herd:a.herd[0].toUpperCase()+a.herd.slice(1),
        a.mother?'Mother: '+a.mother:a.immigrant?'Came from outside':'',a.calves?a.calves+' young':'',
        a.alive?'Last seen '+ago(s,a.lastSeen):a.cause,a.firstPhoto!=null?'First photographed '+dayLabel(a.firstPhoto):''].filter(Boolean).join(' · ')}))
    const kids=L.family(s,a.id)
    if(kids.length)card.append(el('p',{className:'hq-note',textContent:'Offspring on file: '+kids.map(k=>k.name+(k.alive?'':' ✝')+(k.grandchildren?' ('+k.grandchildren+')':'')).join(', ')}))
    out.push(card)
  }
  // Decades.
  const missing=[];for(const k of [9,10])if(!s.herds.some(h=>h.k===k)&&!present.some(p=>p.k===k)){
    const q=L.translocationCheck(s,k),T2=L.TRANSLOCATE[k]
    missing.push(el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('b',{textContent:'Missing: '+Core.SPECIES[k].name}),el('span',{textContent:cost(T2.cost)})),
      el('p',{className:'hq-note',textContent:'Gone from Rainward for decades. They may return by themselves through a connected migration corridor into a large reserve with plenty of prey, or you can reintroduce them. '+T2.does}),
      button('Reintroduce',()=>{K.ask('Reintroduce '+T2.name.toLowerCase()+' for '+money(q.cost)+'?',()=>done(L.translocate(s,k)))},{disabled:!q.ok,title:q.reason||''})))
  }
  const hist=Lg.history.slice(-30)
  out.push(el('small',{textContent:'THE LONG RECORD'}))
  if(!hist.length)out.push(el('p',{className:'hq-note',textContent:'A line is added every October. Come back in a few years.'}))
  else{
    out.push(el('p',{className:'hq-note',textContent:sp.name+': estimated numbers each October'}),
      bars(hist.map(y=>y.est[familySpecies]),{label:sp.name+' estimates by year',color:sp.color==='#f4f0e4'?'#8b8478':sp.color,fmt:v=>'~'+Math.round(v).toLocaleString('en-US')+' last year'}),
      el('p',{className:'hq-note',textContent:'Woodland and topsoil across the reserve (measured by vegetation surveys)'}),
      bars(hist.map(y=>y.wood),{label:'Woodland cover by year',color:'#56753a',fmt:v=>'Woodland '+pct(v)}),
      bars(hist.map(y=>y.soil),{label:'Topsoil health by year',color:'#8a5a2b',fmt:v=>'Topsoil '+pct(v)}),
      el('p',{className:'hq-note',textContent:'Bush thickens where fire is kept out and the grass is grazed short; elephants and fire open it up. Bare ground loses topsoil in the rains, and it takes decades to rebuild.'}))
  }
  if(missing.length)out.push(el('small',{textContent:'SPECIES THAT COULD RETURN'}),...missing)
  return out
}
K.addPane('research','Research',researchPane)
K.addPane('families','Families',familiesPane)

// ---------- Monitor tool ----------
let device='camera'
K.addTool({id:'monitor',name:'Monitor',kind:'point',
  hint:'Tap to place the chosen equipment. For a GPS collar, tap a herd you can see on the map.',
  control(){
    const s=el('select',{ariaLabel:'Monitoring equipment'})
    for(const [id,name] of [['camera','Camera trap'],['gauge','Rain gauge'],['collar','GPS collar']])s.append(el('option',{value:id,textContent:name,selected:id===device}))
    s.onchange=()=>{device=s.value;K.setTool('monitor')}
    return s
  },
  quote(job){const q=device==='collar'?Sc.quoteCollar(S(),job.point):Sc.quoteDevice(S(),device,job.point);return {ok:q.ok,text:q.text}},
  apply:job=>device==='collar'?Sc.fitCollar(S(),job.point):Sc.placeDevice(S(),device,job.point)})

// ---------- Layer ----------
K.addLayer((ctx,px)=>{
  const s=S()
  for(const d of s.science.devices){
    if(d.lost)continue
    const q=toScreen(d)
    if(q.x<-20||q.y<-20||q.x>980||q.y>620)continue
    ctx.fillStyle=d.type==='camera'?'#2b2b2b':'#2f6ea8';ctx.strokeStyle='#fff';ctx.lineWidth=2
    if(d.type==='camera'){ctx.fillRect(q.x*2-8,q.y*2-6,16,12);ctx.strokeRect(q.x*2-8,q.y*2-6,16,12);ctx.fillStyle='#9fd3ff';ctx.beginPath();ctx.arc(q.x*2,q.y*2,3,0,7);ctx.fill()
      if(K.cam.scale>120){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.setLineDash([4,6]);ctx.beginPath();ctx.arc(q.x*2,q.y*2,Sc.DEVICES.camera.range*px,0,7);ctx.stroke();ctx.setLineDash([])}}
    else{ctx.beginPath();ctx.moveTo(q.x*2,q.y*2-10);ctx.lineTo(q.x*2+7,q.y*2+8);ctx.lineTo(q.x*2-7,q.y*2+8);ctx.closePath();ctx.fill();ctx.stroke()}
  }
  // Collared herds get a ring.
  for(const c of s.science.collars){
    if(c.battery<=0)continue
    const h=s.herds.find(x=>x.id===c.herd),v=h&&Sc.view(s,h)
    if(!v)continue
    const q=toScreen(v)
    ctx.strokeStyle='#ff9f1c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(q.x*2,q.y*2,22,0,7);ctx.stroke()
  }
},{id:'monitoring',name:'Monitoring equipment & collars'})
K.addPicker((w,scale)=>{
  const s=S(),reach=16/scale
  const d=s.science.devices.find(d=>!d.lost&&Math.hypot(d.x-w.x,d.y-w.y)<reach)
  if(d){say(Sc.DEVICES[d.type].name+' '+d.id+(d.type==='camera'?' · '+(d.monthHits||0)+' sightings last month':'')+'. '+Sc.DEVICES[d.type].does);return true}
  // Herds: name the family and its leader if the reserve knows them.
  const seen=s.herds.map(h=>[h,Sc.view(s,h)]).filter(([h,v])=>v&&v.age<=120&&Math.hypot(v.x-w.x,v.y-w.y)<reach*1.6).sort((a,b)=>a[1].age-b[1].age)[0]
  if(seen){
    const [h,v]=seen,lead=L.alive(s,h.id).find(a=>a.role)
    say(Core.SPECIES[h.k].name+' · '+L.herdName(s,h.id)+' · ~'+v.count+' (±'+Math.round(v.err*100)+'%) · '+(v.live?'in view now':'seen '+Math.round(v.age)+' days ago')+' by '+Sc.SOURCES[v.src].name.toLowerCase()+
      (lead&&lead.seen>=0?' · led by '+lead.name+', '+Math.floor(L.age(s,lead)):''))
    return true
  }
  return false
},'monitoring')
})()

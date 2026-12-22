// Region-map panels, tools and layers for construction (Phase 7), neighbours
// and land deals (Phase 8) and crises (Phase 9). Registers with director.js
// before the map is built.
(function(){
'use strict'
const D=window.RainwardDirector,Core=window.RainwardCore
if(!D?.kit||!Core?.Build||!Core.Politics||!Core.Crises)return
const K=D.kit,B=Core.Build,P=Core.Politics,X=Core.Crises,Ops=Core.Ops
const {el,button,stat,money,dayLabel,refresh,say,toScreen,path,label}=K
const S=()=>K.S
const pct=v=>Math.round(v*100)+'%'
function bar(value,text){const b=el('progress',{max:1,value:Math.max(0,Math.min(1,value))});b.setAttribute('aria-label',text);return b}
function done(result){if(result?.message){say(result.message);RainwardKit.result(result.ok)};if(result?.ok)K.save('Autosaved');K.changed()}
function select(options,value,onchange,label){
  const s=el('select',{ariaLabel:label})
  for(const [v,t] of options)s.append(el('option',{value:String(v),textContent:t,selected:String(v)===String(value)}))
  s.onchange=()=>onchange(s.value)
  return s
}
const goTo=(p,scale=160)=>{K.cam.x=p.x;K.cam.y=p.y;K.cam.scale=Math.max(K.cam.scale,scale);if(!K.visible)K.setVisible(true);K.redraw()}

// ---------- Build pane ----------
function buildPane(){
  const s=S(),b=s.build,pw=B.power(s)
  const out=[el('small',{textContent:'INFRASTRUCTURE'}),el('h2',{textContent:b.structures.length+' buildings · '+b.roads.reduce((t,r)=>t+(r.km||0),0).toFixed(1)+' km of road'}),
    stat('Power',pw.supply+' supplied · '+pw.demand+' used',pw.deficit?'Generators burn diesel for the shortfall.':'Solar covers everything.'),
    pw.deficit?el('p',{className:'hq-note hq-bad',textContent:'Short of '+pw.deficit+' power: generators burn about '+Math.round(pw.deficit*2.5)+' L of diesel a day. Build a solar installation.'}):el('span')]
  out.push(el('small',{textContent:'CONSTRUCTION CREWS'}),
    el('div',{className:'hq-pair'},button('−',()=>{B.setCrews(s,b.crews-1);refresh()},{ariaLabel:'Fewer crews',disabled:b.crews<=1}),
      el('b',{textContent:b.crews+' crew'+(b.crews>1?'s':''),className:'hq-count'}),button('+',()=>{B.setCrews(s,b.crews+1);refresh()},{ariaLabel:'More crews',disabled:b.crews>=B.CREW.max})),
    el('p',{className:'hq-note',textContent:'Each crew works one project at a time for '+money(B.CREW.wage)+' a day. Extra crews cost '+money(B.CREW.retainer)+' a month to keep on. Work halves in the heavy rains.'}))
  out.push(el('small',{textContent:'UNDER CONSTRUCTION'}))
  if(!b.projects.length)out.push(el('p',{className:'hq-note',textContent:'Nothing being built. Use Build or Road on the map.'}))
  b.projects.forEach((p,n)=>{
    const name=p.type==='road'?'Road '+Ops.lineLength(p.points).toFixed(1)+' km':B.STRUCTURES[p.type].name
    const card=el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:name}),el('b',{textContent:n<b.crews?Math.ceil(p.days-p.done)+' days left':'Waiting for a crew'})),
      bar(p.done/p.days,name+' progress'),el('div',{className:'hq-pair'},button('Show',()=>goTo(p)),button('Cancel',()=>{K.ask('Cancel this project? Unused materials sell back at a loss.',()=>done(B.cancel(s,p.id)))})))
    out.push(card)
  })
  out.push(el('small',{textContent:'BUILDINGS'}))
  for(const st of b.structures){
    const def=B.STRUCTURES[st.type],repair=B.repairCost(s,st,'structure')
    out.push(el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:def.name}),el('b',{textContent:st.condition<30?'Out of action':money(def.upkeep)+'/mo'})),
      el('p',{className:'hq-note',textContent:def.does}),bar(st.condition/100,'Condition '+Math.round(st.condition)+'%'),
      el('div',{className:'hq-pair'},button('Show',()=>goTo(st)),button('Repair · '+money(repair),()=>done(B.repair(s,'structure',st.id)),{disabled:repair<50}),
        button('Demolish',()=>{K.ask('Demolish this '+def.name.toLowerCase()+'? Nothing is refunded.',()=>{B.demolish(s,st.id);done({ok:true,message:'Demolished.'})})}))))
  }
  if(!b.structures.length)out.push(el('p',{className:'hq-note',textContent:'No buildings yet.'}))
  out.push(el('small',{textContent:'ROADS'}))
  for(const r of b.roads){
    const weak=r.bridges.filter(x=>x.condition<30).length,repair=B.repairCost(s,r,'road')
    out.push(el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:(r.km||0).toFixed(1)+' km'+(r.bridges.length?' · '+r.bridges.length+' bridge'+(r.bridges.length>1?'s':''):'')}),el('b',{textContent:weak?'Bridge out':pct(r.condition/100)})),
      bar(r.condition/100,'Road condition'),el('div',{className:'hq-pair'},button('Show',()=>goTo(r.points[0])),button('Repair · '+money(repair),()=>done(B.repair(s,'road',r.id)),{disabled:repair<50&&!weak}),
        button('Abandon',()=>{K.ask('Abandon this road?',()=>{B.removeRoad(s,r.id);done({ok:true,message:'Road abandoned.'})})}))))
  }
  out.push(el('p',{className:'hq-note',textContent:'Roads speed every drive along them, but on slopes they gully in the rains, their verges spread invasive seed, and herds hesitate to cross them. A wildlife crossing removes most of that barrier within 1 km.'}))
  out.push(el('small',{textContent:'WHAT YOU CAN BUILD'}))
  for(const [id,def] of Object.entries(B.STRUCTURES))out.push(el('div',{className:'hq-row hq-sub'},el('span',{textContent:def.name+' · '+def.does}),el('b',{textContent:money(def.cost*Core.DIFFICULTY[s.difficulty].cost)})))
  return out
}

// ---------- Neighbours pane ----------
function neighboursPane(){
  const s=S(),Pp=s.politics,lv=Pp.protection.level
  const out=[el('small',{textContent:'NEIGHBOURS & LAND'}),el('h2',{textContent:P.PROTECTION[lv].name}),
    stat('Community trust',Math.round(s.trust)+'%'),stat('Crop prices',pct(Pp.market),'Low prices squeeze farming villages; hard-up villages clear land and set snares.')]
  const lob=Pp.protection.lobby,check=P.lobbyCheck(s)
  if(lob)out.push(el('p',{className:'hq-note',textContent:'Application for '+P.PROTECTION[lob.target].name+' under review until '+dayLabel(lob.until)+'. Keep trust above '+(P.PROTECTION[lob.target].trust-5)+'%.'}))
  else if(check.next){
    out.push(el('div',{className:'hq-card'},el('b',{textContent:'Apply to become a '+check.next.name}),
      el('p',{className:'hq-note',textContent:'Raises the government allocation by '+money(check.next.allocation-P.PROTECTION[lv].allocation)+' a year and slows farm clearing within 3 km of the reserve. Application '+money(check.next.fee)+', decided in '+check.next.days+' days.'}),
      check.missing.length?el('p',{className:'hq-note hq-bad',textContent:check.reason}):el('span'),
      button('Lodge application',()=>done(P.lobby(s)),{disabled:!check.ok})))
  }
  out.push(el('small',{textContent:'COMPENSATION FOR WILDLIFE DAMAGE'}),
    el('div',{className:'hq-pair'},...Object.entries(P.COMPENSATION).map(([id,c])=>button(c.name,()=>{P.setCompensation(s,id);refresh()},{ariaPressed:String(Pp.compensation===id)}))),
    el('p',{className:'hq-note',textContent:'Paying for raided crops costs money each time but builds tolerance. Paying nothing is cheaper until a village decides the wildlife must go.'}))
  out.push(el('small',{textContent:'VILLAGES'}))
  for(const v of Pp.villages){
    const card=el('div',{className:'hq-card'},el('div',{className:'hq-row'},el('span',{textContent:v.name+' · '+v.pop.toLocaleString('en-US')+' people'}),el('b',{textContent:P.LIVELIHOODS[v.livelihood]})))
    card.append(el('div',{className:'hq-goal'},el('span',{textContent:'Trust '+Math.round(v.trust)+'%'}),bar(v.trust/100,v.name+' trust')),
      el('div',{className:'hq-goal'},el('span',{textContent:'Tolerance of wildlife '+Math.round(v.tolerance)+'%'}),bar(v.tolerance/100,v.name+' tolerance')),
      el('div',{className:'hq-goal'},el('span',{textContent:'Economic pressure '+pct(v.pressure)}),bar(v.pressure,v.name+' pressure')),
      el('p',{className:'hq-note',textContent:'Needs: '+v.needs.map(n=>P.NEEDS[n].name.toLowerCase()).join(', ')+'. Wildlife losses this year '+money(v.losses)+(v.paid?' ('+money(v.paid)+' paid)':'')+'.'}))
    const row=el('div',{className:'hq-pair'})
    for(const [id,p] of Object.entries(P.PROGRAMS)){
      const on=v.programs.includes(id)
      const btn=button((on?'✓ ':'')+p.name,()=>{if(on){K.ask('Stop '+p.name.toLowerCase()+' in '+v.name+'? Trust will fall.',()=>{P.stopProgram(s,v.name,id);done({ok:true,message:p.name+' stopped.'})})}else done(P.startProgram(s,v.name,id))},{ariaPressed:String(on)})
      btn.title=p.does+' '+(p.upfront?money(p.upfront)+' to start, ':'')+money(p.monthly)+'/mo.'+(v.needs.includes(p.need)?' They asked for this.':'')
      row.append(btn)
    }
    card.append(row,button('Show on map',()=>goTo(v,90)))
    out.push(card)
  }
  out.push(el('small',{textContent:'LAND DEALS'}))
  const deals=Pp.agreements.filter(a=>a.status!=='refused'||s.day-a.decideDay<60)
  if(!deals.length)out.push(el('p',{className:'hq-note',textContent:'Use Negotiate on the map: trace land and choose to buy it, protect it with an easement, or lease it as corridor. The village that uses the land decides.'}))
  for(const a of deals.slice().reverse()){
    const D=P.DEALS[a.type]
    const text={negotiating:'Answer due '+dayLabel(a.decideDay),active:a.type==='purchase'?'Owned':money(a.monthly)+'/mo'+(a.until?' until '+dayLabel(a.until):''),refused:'Refused',expired:'Ended'}[a.status]
    const card=el('div',{className:'hq-row hq-sub'},el('span',{textContent:D.name+' · '+a.km2.toFixed(2)+' km² · '+a.village}),el('b',{textContent:text}))
    if(a.status==='active'&&a.type!=='purchase')card.append(button('End',()=>{K.ask('End this agreement? '+a.village+' will lose trust in you.',()=>done(P.endAgreement(s,a.id)))}))
    out.push(card)
  }
  const parts=P.fragments(s),corridor=Core.corridorReport(s)
  out.push(el('small',{textContent:'CONNECTED HABITAT'}),stat('Reserve pieces',parts.length+(parts.length>1?' (largest '+parts[0].toFixed(1)+' km²)':'')),
    stat('Migration route',corridor.status),el('p',{className:'hq-note',textContent:parts.length>1?'Separate pieces of reserve work as islands. Join them with corridor leases or purchases.':'Easements and corridor leases stop farms clearing the land that keeps the migration open.'}))
  return out
}

// ---------- Alerts pane ----------
const STAGE={warning:'Warning',active:'Emergency',over:'Over'}
function alertsPane(){
  const s=S(),list=X.visible(s),live=list.filter(c=>c.stage!=='over')
  const W=s.crises.climate
  const out=[el('small',{textContent:'EMERGENCIES'}),el('h2',{textContent:live.length?live.length+' to deal with':'All quiet'}),
    stat('This season',W.season+' at '+pct(W.mod)+' of normal'),
    el('p',{className:'hq-note',textContent:'Trouble builds before it breaks. Patrols, observation towers, community scouts and staff scientists spot warning signs earlier, while there is still time to act.'})]
  for(const c of list){
    const T=X.TYPES[c.type]
    const card=el('div',{className:'hq-card'+(c.stage==='active'?' hq-urgent':'')},el('div',{className:'hq-row'},el('span',{textContent:T.icon+' '+T.name}),el('b',{textContent:STAGE[c.stage]})))
    const signs=el('div',{className:'hq-log'})
    for(const x of c.signs.slice(-4))signs.append(el('p',{textContent:dayLabel(x.day)+' · '+x.text}))
    card.append(signs)
    if(c.missed&&c.stage!=='over')card.append(el('p',{className:'hq-note hq-bad',textContent:'Nobody spotted the warning signs in time.'}))
    if(c.type==='fire'&&c.stage!=='over')card.append(stat('Burning · burned',c.data.burning.length+' cells · '+(c.data.burnt*Core.CELL_KM2).toFixed(2)+' km²'))
    if(c.type==='disease'&&c.stage!=='over')card.append(stat('Herds infected',String(c.data.infected.length)))
    if(c.stage!=='over'){
      for(const o of X.options(s,c)){
        const b=button(o.name+(o.cost?' · '+money(o.cost):'')+(o.roles?' · '+o.roles.map(r=>Ops.ROLES[r].name.toLowerCase()).join('/'):''),()=>done(X.respond(s,c.id,o.key)),{disabled:!o.ok})
        b.title=o.does+(o.reason?' ('+o.reason+')':'')
        card.append(el('div',{className:'hq-goal'},b,el('span',{className:'hq-note',textContent:o.reason||o.does})))
      }
      card.append(button('Show on map',()=>goTo(c,c.type==='drought'?40:120)))
    }
    out.push(card)
  }
  return out
}
K.addPane('build','Build',buildPane)
K.addPane('neighbours','Neighbours',neighboursPane)
K.addPane('alerts','Alerts',alertsPane)

// ---------- Tools ----------
let structure='station',dealType='easement',offer='fair'
K.addTool({id:'build',name:'Build',kind:'point',
  hint:'Tap where the chosen building should go. Materials cost more the farther the site is from a road.',
  control(){
    const s=el('select',{ariaLabel:'Building to construct'})
    for(const [id,d] of Object.entries(B.STRUCTURES))s.append(el('option',{value:id,textContent:d.name}))
    s.onchange=()=>{structure=s.value;K.setTool('build')}
    return s
  },
  quote(job){const q=B.quoteStructure(S(),structure,job.point);return {ok:q.ok,text:q.text}},
  apply:job=>B.commission(S(),structure,job.point)})
K.addTool({id:'road',name:'Road',kind:'line',
  hint:'Drag a dirt road. Bridges are added where it crosses a river. Avoid steep ground and the routes herds use.',
  quote(job){const q=B.quoteRoad(S(),job.points);return {ok:q.ok,text:q.text}},
  apply:job=>B.buildRoad(S(),job.points)})
K.addTool({id:'negotiate',name:'Negotiate',kind:'poly',
  hint:'Trace land to make an offer to the village that uses it: buy it, protect it with an easement, or lease it as corridor.',
  control(){
    const box=el('span',{className:'hq-inline'})
    const t=el('select',{ariaLabel:'Kind of land deal'})
    for(const [id,d] of Object.entries(P.DEALS))t.append(el('option',{value:id,textContent:d.name,selected:id===dealType}))
    t.onchange=()=>{dealType=t.value;K.setTool('negotiate')}
    const o=el('select',{ariaLabel:'Offer'})
    for(const [id,d] of Object.entries(P.OFFERS))o.append(el('option',{value:id,textContent:d.name,selected:id===offer}))
    o.onchange=()=>{offer=o.value;K.setTool('negotiate')}
    box.append(t,o)
    return box
  },
  quote(job){
    const s=S(),q=P.dealQuote(s,dealType,job.points,offer),D=P.DEALS[dealType]
    if(!q.ok)return {ok:false,text:q.reason}
    return {ok:true,text:D.name+' · '+q.km2.toFixed(2)+' km²'+(q.farm>.02?' (incl. '+q.farm.toFixed(2)+' km² farmland)':'')+' with '+q.owner+': '+money(q.price)+(q.monthly?' + '+money(q.monthly)+'/mo':'')+'. '+D.does+' They answer in '+q.days+' days; about a '+pct(q.chance)+' chance they agree.'}
  },
  apply:job=>P.propose(S(),dealType,job.points,offer)})

// ---------- Layers ----------
const ICONS={station:'⌂',clinic:'✚',tower:'⟰',solar:'☼',tank:'◍',lab:'⚗',visitor:'i',lodge:'⌂',crossing:'⇅'}
K.addLayer((ctx,px)=>{
  const s=S(),now=performance.now()
  ctx.lineCap=ctx.lineJoin='round'
  // Land deals: easements hatched green, leases and purchases outlined.
  for(const a of s.politics.agreements){
    if(a.status!=='active'&&a.status!=='negotiating')continue
    path(a.poly);ctx.closePath()
    ctx.setLineDash(a.status==='negotiating'?[8,8]:[])
    ctx.strokeStyle=a.type==='purchase'?'#fff1b8':a.type==='corridor'?'#f2c14e':'#7bd389';ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([])
    if(a.type==='easement'){ctx.fillStyle='rgba(123,211,137,.16)';ctx.fill()}
  }
  // Roads and bridges.
  for(const r of s.build.roads){
    path(r.points);ctx.strokeStyle='#3b2a17';ctx.lineWidth=Math.max(6,.035*px);ctx.stroke()
    ctx.strokeStyle=r.condition<40?'#a8835a':'#d9b77e';ctx.lineWidth=Math.max(3.5,.022*px);ctx.stroke()
    for(const b of r.bridges){const q=toScreen(b);ctx.fillStyle=b.condition<30?'#c0392b':'#6e5a44';ctx.fillRect(q.x*2-9,q.y*2-9,18,18);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(q.x*2-9,q.y*2-9,18,18)}
  }
  for(const p of s.build.projects){
    if(p.type==='road'){path(p.points);ctx.strokeStyle='rgba(255,224,102,.8)';ctx.lineWidth=4;ctx.setLineDash([6,8]);ctx.stroke();ctx.setLineDash([]);continue}
    const q=toScreen(p),f=p.done/p.days
    ctx.strokeStyle='#ffe066';ctx.lineWidth=5;ctx.beginPath();ctx.arc(q.x*2,q.y*2,14,-Math.PI/2,-Math.PI/2+f*Math.PI*2);ctx.stroke()
    ctx.strokeStyle='rgba(255,224,102,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x*2,q.y*2,14,0,7);ctx.stroke()
  }
  for(const st of s.build.structures){
    const q=toScreen(st)
    ctx.fillStyle=st.condition<30?'#7a6d60':'#f4e6c2';ctx.strokeStyle='#2c1e10';ctx.lineWidth=2.5
    ctx.beginPath();ctx.arc(q.x*2,q.y*2,13,0,7);ctx.fill();ctx.stroke()
    ctx.fillStyle='#2c1e10';ctx.font='700 17px system-ui';ctx.textAlign='center';ctx.fillText(ICONS[st.type],q.x*2,q.y*2+6)
    if(K.cam.scale>140)label(B.STRUCTURES[st.type].name,{x:st.x,y:st.y+24/K.cam.scale},{size:10})
  }
  // Villages: a ring coloured by trust.
  for(const v of s.politics.villages){
    const q=toScreen(v),t=v.trust/100
    ctx.strokeStyle='hsl('+Math.round(t*120)+',70%,55%)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(q.x*2,q.y*2,22,0,7);ctx.stroke()
  }
  // Crises the reserve knows about.
  for(const c of X.visible(s)){
    if(c.stage==='over')continue
    if(c.type==='fire'){
      const pulse=.6+.4*Math.sin(now/180)
      for(const i of c.data.burning){const q=toScreen(Core.cellCenter(i)),r=Math.max(4,Core.CELL*px/2);ctx.fillStyle='rgba(255,'+Math.round(90+60*pulse)+',30,.85)';ctx.fillRect(q.x*2-r,q.y*2-r,r*2,r*2)}
    }
    if(c.type==='flood'&&c.data.points){path(c.data.points);ctx.strokeStyle=c.stage==='active'?'rgba(60,140,220,.45)':'rgba(60,140,220,.2)';ctx.lineWidth=Math.max(10,1.4*px);ctx.stroke()}
    if(c.type==='disease')for(const id of c.data.infected){const h=s.herds.find(x=>x.id===id),v=h&&(Core.Science?Core.Science.view(s,h):h);if(v){const q=toScreen(v);ctx.strokeStyle='#b43ddb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(q.x*2,q.y*2,16,0,7);ctx.stroke()}}
    if(c.type==='drought')continue
    const q=toScreen(c),warn=c.stage==='warning'
    ctx.fillStyle=warn?'#f2c14e':'#d63820';ctx.strokeStyle='#fff';ctx.lineWidth=2.5
    ctx.beginPath();ctx.moveTo(q.x*2,q.y*2-17);ctx.lineTo(q.x*2+15,q.y*2+10);ctx.lineTo(q.x*2-15,q.y*2+10);ctx.closePath();ctx.fill();ctx.stroke()
    ctx.fillStyle=warn?'#2c1e10':'#fff';ctx.font='700 15px system-ui';ctx.textAlign='center';ctx.fillText(X.TYPES[c.type].icon,q.x*2,q.y*2+7)
  }
},{id:'development',name:'Roads, buildings, land deals, villages & emergencies'})
K.addBadge('alerts',s=>{const live=X.visible(s).filter(c=>c.stage!=='over');return {n:live.length,urgent:live.some(c=>c.stage==='active')}})
K.addPicker((w,scale)=>{
  const s=S(),reach=18/scale
  const c=X.visible(s).find(c=>c.stage!=='over'&&c.type!=='drought'&&Math.hypot(c.x-w.x,c.y-w.y)<reach)
  if(c){say(X.TYPES[c.type].icon+' '+X.TYPES[c.type].name+': '+c.signs.at(-1).text+' Open Alerts to respond.');K.showPane('alerts');return true}
  const st=s.build.structures.find(x=>Math.hypot(x.x-w.x,x.y-w.y)<reach)
  if(st){const d=B.STRUCTURES[st.type];say(d.name+' · condition '+Math.round(st.condition)+'% · '+d.does);return true}
  const v=s.politics.villages.find(x=>Math.hypot(x.x-w.x,x.y-w.y)<reach*1.4)
  if(v){say(v.name+' · '+P.LIVELIHOODS[v.livelihood].toLowerCase()+' · trust '+Math.round(v.trust)+'% · tolerance '+Math.round(v.tolerance)+'% · needs '+v.needs.map(n=>P.NEEDS[n].name.toLowerCase()).join(', '));K.showPane('neighbours');return true}
  return false
},'development')
})()

// Region-map panels for Phase 12–13: the Reports department (the campaign,
// the five-part scorecard, historical performance) and the campaign picker.
(function(){
'use strict'
const D=window.RainwardDirector,Core=window.RainwardCore
if(!D?.kit||!Core?.Campaign)return
const K=D.kit,G=Core.Campaign
const {el,button,money,say}=K
const S=()=>K.S
const COLORS={biodiversity:'#2f7d5b',finance:'#b0812b',welfare:'#a6542c',trust:'#5a5aa0',habitat:'#4f7f2a',overall:'#183c32'}

// One line per score over the months on record.
function chart(history,keys,{height=150,label}={}){
  const c=el('canvas',{width:540,height,className:'hq-spark'})
  c.setAttribute('role','img');c.setAttribute('aria-label',label)
  const g=c.getContext('2d')
  g.font='600 16px system-ui'
  if(history.length<2){g.fillStyle='#49360d';g.fillText('The record starts at the end of your first month.',12,height/2);return c}
  const y=v=>height-12-v/100*(height-24),x=i=>8+i/(history.length-1)*524
  g.strokeStyle='#49360d22';g.lineWidth=1
  for(const v of [25,50,75]){g.beginPath();g.moveTo(0,y(v));g.lineTo(540,y(v));g.stroke()}
  for(const k of keys){
    g.strokeStyle=COLORS[k];g.lineWidth=k==='overall'?5:3;g.beginPath()
    history.forEach((h,i)=>i?g.lineTo(x(i),y(h[k])):g.moveTo(x(i),y(h[k])));g.stroke()
  }
  return c
}
function scoreRows(card){
  return G.SCORES.map(sc=>{
    const bar=el('progress',{max:100,value:card[sc.id]})
    bar.style.accentColor=COLORS[sc.id]
    const row=el('div',{className:'hq-score',title:sc.does},el('span',{textContent:sc.name}),bar,el('b',{textContent:card[sc.id]}))
    return row
  })
}
const ICON={met:'✓',failed:'✗',open:'○'}
function campaignCard(s,st){
  const out=[el('small',{textContent:'CAMPAIGN'}),el('h3',{textContent:st.name}),el('p',{className:'hq-note',textContent:st.story})]
  if(st.result){
    const r=st.result
    out.push(el('p',{},el('span',{className:'hq-grade',textContent:r.grade}),' ',el('b',{textContent:'★'.repeat(r.stars)+'☆'.repeat(3-r.stars)}),' ',
      el('span',{textContent:(r.why||G.GRADE_WORDS[r.grade]+': '+r.met+' of '+r.of+' goals met')+' · final score '+r.score+'. The reserve keeps running.'})))
  }else if(st.years)out.push(el('p',{},el('b',{textContent:Math.floor(st.monthsLeft/12)+' years '+st.monthsLeft%12+' months left'})))
  for(const o of st.objectives)out.push(el('div',{className:'hq-objective'},el('b',{textContent:ICON[o.status],ariaLabel:o.status}),
    el('span',{},o.text,el('br'),el('small',{textContent:(o.type==='never'?'Must never happen · ':o.type==='by'?'Any time before the deadline · ':o.type==='hold'?'Hold it for '+o.hold+' years · ':'Judged at the deadline · ')+'now: '+o.progress.text}))))
  if(st.id==='sandbox'){
    const rule=(key,text)=>{
      const box=el('input',{type:'checkbox',checked:!!st.rules[key]})
      box.onchange=()=>{const r=G.setRule(S(),key,box.checked);say(r.message);K.save('Autosaved');K.changed()}
      return el('label',{className:'hq-check'},box,' '+text)
    }
    out.push(el('small',{textContent:'SANDBOX RULES'}),rule('noCrises','Switch emergencies off'),rule('omniscient','See every animal and every patch of grass (no surveys needed)'))
  }
  return out
}
let chooseDifficulty=null,lastSeed=null
function picker(s){
  if(lastSeed!==s){chooseDifficulty=null;lastSeed=s}
  const diff=el('select',{ariaLabel:'Campaign difficulty'})
  for(const [id,d] of Object.entries(Core.DIFFICULTY))diff.append(el('option',{value:id,textContent:d.label,selected:(chooseDifficulty||s.difficulty)===id}))
  diff.onchange=()=>{chooseDifficulty=diff.value}
  const list=Object.entries(G.SCENARIOS).map(([id,sc])=>{
    const b=button('',()=>{
      K.ask('Start '+sc.name+'? The current reserve will be replaced.',()=>{K.api.newGame(diff.value,id);K.showPane('reports');say(sc.name+(sc.years?': '+sc.years+' years. ':': ')+sc.brief)},{yes:'Start campaign'})
    },{className:'hq-scenario'})
    b.append(el('b',{textContent:sc.name}),el('br'),el('span',{textContent:sc.brief+(sc.years?' · '+sc.years+' years':' · no deadline')}))
    return b
  })
  return [el('small',{textContent:'START A CAMPAIGN'}),el('label',{},'Difficulty ',diff),...list]
}
function reportsPane(){
  const s=S(),st=G.status(s),card=G.scorecard(s),C=s.campaign
  const weights=st?G.SCENARIOS[st.id].weights:{}
  const now=G.overall(card,weights)
  const out=[el('h2',{textContent:'Reports'})]
  if(st)out.push(...campaignCard(s,st))
  else out.push(el('p',{className:'hq-note',textContent:'A free reserve: no goals and no deadline. Start a campaign below for a story with something to win.'}))
  out.push(el('small',{textContent:'SCORECARD'}),el('p',{},el('span',{className:'hq-grade',textContent:G.grade(now)}),' ',el('b',{textContent:now+' / 100'}),' ',
    el('span',{className:'hq-note',textContent:st&&Object.keys(weights).length?'(weighted for this campaign)':''})),...scoreRows(card))
  const h=C.history
  const years=Math.max(1,Math.round(h.length/12))
  out.push(el('small',{textContent:'HISTORY · '+h.length+(h.length===1?' MONTH':' MONTHS')}),chart(h,['biodiversity','finance','welfare','trust','habitat','overall'],{label:'The five scores and the overall score, month by month'}),
    el('p',{className:'hq-note'},...Object.entries(COLORS).map(([k,c])=>{const sw=el('span',{textContent:'■ '+(G.SCORES.find(x=>x.id===k)?.name||'Overall')+'  '});sw.style.color=c;return sw})))
  if(h.length>=2){
    const year=h.slice(-12),first=year[0],last=year.at(-1)
    const net=year.reduce((t,r)=>t+r.net,0),visitors=year.reduce((t,r)=>t+r.visitors,0)
    out.push(el('small',{textContent:'LAST '+year.length+' MONTHS'}),K.stat('Net result',money(net),net<0?'a loss':'a surplus'),K.stat('Visitors',visitors.toLocaleString('en-US')),
      ...G.SCORES.map(sc=>{const d=last[sc.id]-first[sc.id];return K.stat(sc.name,last[sc.id]+'',(d>0?'▲ '+d:d<0?'▼ '+(-d):'no change'))}))
    if(years>1)out.push(el('p',{className:'hq-note',textContent:'Each point on the chart is one month. The record keeps 50 years.'}))
  }
  out.push(...picker(s))
  return out
}
K.addPane('reports','Reports',reportsPane,'saves')
// A goal failed in the last two months, or a campaign that just ended.
K.addBadge('reports',s=>{const st=G.status(s);if(!st)return {n:0};return {n:st.objectives.filter(o=>o.status==='failed'&&s.day-(o.day??-999)<60).length+(st.result&&s.day-st.result.day<60?1:0)}})
})()

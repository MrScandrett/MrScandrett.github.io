import {themes, connections, relationshipTypes, lessonThreads} from './bible-theme-data.mjs';

const pathway=window.BiblePathway;
const page=location.pathname.split('/').pop();
const hubPage='bible-foundations-pathway.html';
const main=document.querySelector('main, .cl-page');
const bookCache=new Map();
const defaults={
  covenant:['jeremiah','hebrews'],presence:['tabernacle','city'],kingdom:['throne','near'],
  redemption:['passover','passover-christ'],justice:['neighbor','samaritan'],mission:['light','antioch'],
  prayer:['psalm','lament'],creation:['good','city'],witness:['writing','teaching']
};
const make=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const button=(text,action,cls='bte-button')=>{const n=make('button',cls,text);n.type='button';n.addEventListener('click',action);return n;};
const link=(text,href,cls='')=>{const n=make('a',cls,text);n.href=href;return n;};
const titleCase=s=>s.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ');
export const formatReference=([book,ch,start,end])=>titleCase(book)+' '+ch+':'+start+(end===start?'':'–'+end);
function readerReference(passage){
  const ref=formatReference(passage);
  const n=link('Read '+ref+' ↗','../../bible.html#/go/'+encodeURIComponent(ref),'bte-reference');
  n.setAttribute('data-bible-ref','');return n;
}
function schoolLink(id){
  const lesson=pathway?.lessons.find(l=>l.id===id);
  return lesson?link('Lesson: '+lesson.title+' ↗',lesson.href,'bte-reference'):null;
}
function href(params){
  const search=new URLSearchParams(params);
  return hubPage+'?'+search.toString()+'#bfp-theme-explorer';
}
function chooser(label,choices,change){
  const wrap=make('label','bte-picker',label);
  const select=make('select');
  select.setAttribute('aria-label',label);
  const setOptions=items=>select.replaceChildren(...items.map(([id,title])=>new Option(title,id)));
  setOptions(choices);
  select.addEventListener('change',()=>change(select.value));
  wrap.append(select);return {wrap,select,setOptions};
}
const themeChoices=Object.entries(themes).map(([id,t])=>[id,t.title]);

async function loadPassage([slug,ch,start,end]){
  if(!bookCache.has(slug)){
    const pending=fetch(new URL('../data/bible/bsb/'+slug+'.json',import.meta.url)).then(r=>{
      if(!r.ok)throw new Error('Scripture unavailable');return r.json();
    }).catch(e=>{bookCache.delete(slug);throw e;});
    bookCache.set(slug,pending);
  }
  const text=await bookCache.get(slug);
  const verses=text[ch-1]?.slice(start-1,end);
  if(!verses||verses.length!==end-start+1||verses.some(v=>typeof v!=='string'||!v.trim()))throw new Error('Incomplete passage');
  return verses.map((text,i)=>({text,number:start+i}));
}
function passageCard({title,era,passage,context,notice,lesson},side){
  const card=make('article','bte-passage');
  card.append(make('p','bte-context-label',side+' · '+era),make('h3','',title),make('p','bte-ref-title',formatReference(passage)),make('p','bte-setting',context));
  const verses=make('div','bte-verses');verses.setAttribute('aria-busy','true');
  card.append(verses);
  let selected=new Set();
  const evidence=make('p','bte-verse-evidence','Select verse numbers to mark a detail.');
  evidence.setAttribute('aria-live','polite');
  const ids=()=>evidence.textContent=selected.size?'Marked verses: '+[...selected].sort((a,b)=>a-b).join(', '):'Select verse numbers to mark a detail.';
  async function render(){
    verses.replaceChildren(make('p','bte-load','Loading the local passage…'));verses.setAttribute('aria-busy','true');
    try{
      const rows=await loadPassage(passage);
      verses.replaceChildren(...rows.map(({number,text})=>{
        const row=make('div','bte-verse');
        const pick=button(String(number),()=>{
          if(selected.has(number))selected.delete(number);else selected.add(number);
          pick.setAttribute('aria-pressed',String(selected.has(number)));row.classList.toggle('is-marked',selected.has(number));ids();
        },'bte-verse-number');
        pick.setAttribute('aria-label','Mark '+formatReference([passage[0],passage[1],number,number])+' as evidence');
        pick.setAttribute('aria-pressed',String(selected.has(number)));row.classList.toggle('is-marked',selected.has(number));
        row.append(pick,make('span','',text));return row;
      }));
    }catch{
      verses.replaceChildren(make('p','bte-load','The local text could not load. Open the reader or try again.'),button('Retry passage',render));
    }finally{verses.setAttribute('aria-busy','false');}
  }
  render();
  card.append(evidence);
  if(notice){const n=make('p','bte-notice');n.append(make('strong','','Look for: '),document.createTextNode(notice));card.append(n);}
  const foot=make('div','bte-passage-links');foot.append(readerReference(passage));
  const lessonLink=lesson&&schoolLink(lesson);if(lessonLink)foot.append(lessonLink);
  card.append(foot);return card;
}
function pairFor(a,b){
  const overlaps=(x,y)=>x[0]===y[0]&&x[1]===y[1]&&x[2]<=y[3]&&y[2]<=x[3];
  return connections.find(c=>(overlaps(a,c.earlier)&&overlaps(b,c.later))||(overlaps(b,c.earlier)&&overlaps(a,c.later)));
}
function selectionLink(themeId,a,b){
  return href({theme:themeId,from:a,to:b});
}
function compareWith(themeId,nodeId){
  const t=themes[themeId];
  const preferred=defaults[themeId].find(x=>x!==nodeId);
  return preferred||t.stops.find(s=>s.id!==nodeId).id;
}
function shareControl(getHref){
  const host=make('div','bte-share');
  const result=make('span','bte-share-status');result.setAttribute('role','status');
  const input=make('input','bte-share-input');input.readOnly=true;input.hidden=true;input.setAttribute('aria-label','Shareable study URL');
  const copy=button('Copy study link',async ()=>{
    const address=new URL(getHref(),location.href).href;
    input.value=address;
    try{
      if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(address);input.hidden=true;result.textContent='Link copied.';
    }catch{
      input.hidden=false;input.focus();input.select();result.textContent='Copy the selected URL.';
    }
  });
  host.append(copy,result,input);
  return {host,reset(){result.textContent='';input.hidden=true;}};
}
function twoPassages(a,b){
  const grid=make('div','bte-passages');
  grid.append(passageCard(a,'A'),passageCard(b,'B'));
  return grid;
}
function covenantCompare(a,b){
  const table=make('div','bte-covenant-table');
  table.setAttribute('role','table');table.setAttribute('aria-label','Compare covenant recipients, promises, responses and signs');
  const row=(label,x,y,head=false)=>{
    const r=make('div','bte-covenant-row'+(head?' bte-covenant-head':''));
    r.setAttribute('role','row');
    for(const [i,value] of [label,x,y].entries()){
      const cell=make('div','bte-covenant-cell',value);
      cell.setAttribute('role',head?'columnheader':i===0?'rowheader':'cell');
      r.append(cell);
    }
    return r;
  };
  table.append(row('Covenant','A · '+a.title,'B · '+b.title,true));
  for(const [key,label] of [['recipient','Recipients'],['promise','Commitment'],['response','Response'],['sign','Sign / remembrance']]){
    table.append(row(label,a.covenant[key],b.covenant[key]));
  }
  return table;
}

function timelineView(root,params){
  let themeId=Object.hasOwn(themes,params.get('theme'))?params.get('theme'):'covenant';
  let aId,bId;
  const themePicker=chooser('Theme',themeChoices,changeTheme);
  const top=make('div','bte-toolbar');top.append(themePicker.wrap);
  const description=make('p','bte-description');top.append(description);
  const timeline=make('ol','bte-timeline');timeline.setAttribute('aria-label','Milestones in the biblical storyline');
  const note=make('p','bte-small','Story sequence, not a dated scale. Select a milestone to compare it with passage A.');
  const pairControls=make('div','bte-compare-controls');
  const first=chooser('Passage A',[],(id)=>choose(0,id));
  const second=chooser('Passage B',[],(id)=>choose(1,id));
  const swap=button('⇄ Swap',()=>{[aId,bId]=[bId,aId];renderComparison();});
  pairControls.append(first.wrap,second.wrap,swap);
  const summary=make('p','bte-comparison-status');summary.setAttribute('role','status');
  const output=make('div','bte-output');
  const share=shareControl(()=>selectionLink(themeId,aId,bId));
  root.append(top,note,timeline,pairControls,summary,output,share.host);
  function initialize(id,from,to){
    themeId=id;const t=themes[id];
    const valid=k=>t.stops.some(s=>s.id===k);
    aId=valid(from)?from:defaults[id][0];
    bId=valid(to)&&to!==aId?to:valid(defaults[id][1])&&defaults[id][1]!==aId?defaults[id][1]:compareWith(id,aId);
    if(bId===aId)bId=t.stops.find(s=>s.id!==aId).id;
    themePicker.select.value=id;description.textContent=t.description;
    const options=t.stops.map(s=>[s.id,s.title+' · '+formatReference(s.passage)]);
    first.setOptions(options);second.setOptions(options);
    timeline.replaceChildren(...t.stops.map(s=>{
      const item=make('li','bte-milestone');
      const b=button('',()=>choose(1,s.id),'bte-node');
      b.dataset.stop=s.id;
      b.append(make('span','bte-node-era',s.era),make('strong','',s.title),make('span','bte-node-ref',formatReference(s.passage)),make('span','bte-node-state',''));
      item.append(b);return item;
    }));
    renderComparison();
  }
  function changeTheme(id){initialize(id);}
  function choose(which,id){
    if(which===0){if(id===bId)[aId,bId]=[bId,aId];else aId=id;}
    else{if(id===aId)[aId,bId]=[bId,aId];else bId=id;}
    renderComparison();
  }
  function renderComparison(){
    first.select.value=aId;second.select.value=bId;
    const t=themes[themeId],a=t.stops.find(s=>s.id===aId),b=t.stops.find(s=>s.id===bId);
    for(const mark of timeline.querySelectorAll('.bte-node')){
      const side=mark.dataset.stop===aId?'A':mark.dataset.stop===bId?'B':'';
      mark.dataset.side=side;
      mark.setAttribute('aria-pressed',String(!!side));
      mark.querySelector('.bte-node-state').textContent=side?'Passage '+side:'';
      const s=t.stops.find(s=>s.id===mark.dataset.stop);
      mark.setAttribute('aria-label',s.title+', '+formatReference(s.passage)+(side?', passage '+side:'')+'. Select for comparison.');
    }
    summary.textContent='Comparing '+a.title+' with '+b.title+'.';
    const comparison=twoPassages(a,b);
    const prompt=make('section','bte-insight');
    const match=pairFor(a.passage,b.passage);
    prompt.append(make('h3','','Explain the connection'),make('p','',t.question));
    if(match){
      prompt.append(make('p','bte-relation',relationshipTypes[match.type].title),make('p','',match.limit),link('Investigate this specific connection ↗',href({pair:match.id}),'bte-reference'));
    }else{
      prompt.append(make('p','bte-small','Thematic comparison: related subject matter does not by itself establish a quotation, prediction or fulfillment.'));
    }
    output.replaceChildren(comparison);
    if(themeId==='covenant')output.append(covenantCompare(a,b));
    output.append(prompt);
    share.reset();
  }
  initialize(themeId,params.get('from'),params.get('to'));
}

function connectionView(root,params){
  const deep=connections.find(c=>c.id===params.get('pair'));
  let current=deep?.id||connections[0].id;
  let filter='all';
  let available=connections;
  const bar=make('div','bte-toolbar');
  const filterPicker=chooser('Connection type',[['all','All connection types'],...Object.entries(relationshipTypes).map(([id,r])=>[id,r.title])],changeFilter);
  const pairPicker=chooser('Study pair',[],id=>{current=id;render();});
  const prev=button('← Previous',()=>move(-1)),next=button('Next →',()=>move(1));
  const status=make('span','bte-count');status.setAttribute('aria-live','polite');
  bar.append(filterPicker.wrap,pairPicker.wrap,prev,next,status);
  const guide=make('details','bte-legend');
  guide.append(make('summary','','How to distinguish connections'));
  for(const r of Object.values(relationshipTypes)){
    const p=make('p');p.append(make('strong','',r.title+' · '),document.createTextNode(r.description));guide.append(p);
  }
  const output=make('div','bte-output');
  const share=shareControl(()=>href({pair:current}));
  root.append(bar,guide,output,share.host);
  function changeFilter(id){
    filter=id;available=filter==='all'?connections:connections.filter(c=>c.type===filter);
    if(!available.some(c=>c.id===current))current=available[0].id;
    rebuildPicker();render();
  }
  function rebuildPicker(){pairPicker.setOptions(available.map(c=>[c.id,c.title]));}
  function move(direction){const i=available.findIndex(c=>c.id===current);const n=Math.max(0,Math.min(available.length-1,i+direction));current=available[n].id;render();}
  function render(){
    const c=connections.find(c=>c.id===current);
    const i=available.indexOf(c);
    prev.disabled=i<=0;next.disabled=i===available.length-1;status.textContent=(i+1)+' / '+available.length;
    pairPicker.select.value=current;
    const passageGrid=twoPassages({
      title:'Earlier passage',era:'Original setting',passage:c.earlier,context:c.contextA
    },{
      title:'Later passage',era:'Later reading',passage:c.later,context:c.contextB
    });
    const study=make('section','bte-insight bte-connection-insight');
    study.append(make('h3','',c.title),make('p','bte-question',c.question));
    const field=make('fieldset','bte-classify');
    field.append(make('legend','','Which category most clearly describes this relationship?'));
    const answer=make('div','bte-answer');answer.setAttribute('aria-live','polite');
    const choiceButtons=[];
    function show(guess){
      for(const b of choiceButtons)b.setAttribute('aria-pressed',String(b.dataset.choice===guess));
      const type=relationshipTypes[c.type];
      answer.replaceChildren(make('strong','bte-answer-type',guess===c.type?'Strong reading · '+type.title:guess?'Consider '+type.title:type.title),make('p','',type.description),make('p','',c.model));
      const caution=make('p','bte-caution');caution.append(make('strong','','Context limit: '),document.createTextNode(c.limit));answer.append(caution);
      answer.append(make('p','bte-small','Connection categories can overlap; this is the clearest teaching category for this pair.'));
      answer.hidden=false;
    }
    for(const [id,r] of Object.entries(relationshipTypes)){
      const b=button(r.title,()=>show(id),'bte-button bte-classify-choice');
      b.dataset.choice=id;b.setAttribute('aria-pressed','false');choiceButtons.push(b);field.append(b);
    }
    const reveal=button('Read the model explanation',()=>show(null));
    field.append(reveal);answer.hidden=true;study.append(field,answer);
    const related=make('div','bte-passage-links');
    for(const id of c.lessons){const n=schoolLink(id);if(n)related.append(n);}
    study.append(related);
    output.replaceChildren(passageGrid,study);share.reset();
  }
  rebuildPicker();render();
}

function buildHub(){
  const section=document.getElementById('bfp-theme-explorer');
  if(!section)return;
  const params=new URLSearchParams(location.search);
  let mode=connections.some(c=>c.id===params.get('pair'))?'connections':'themes';
  const heading=make('h2','','Explore the Bible by theme');heading.id='bte-title';
  const header=make('div','bte-heading');header.append(heading,make('p','','Trace a thread through Scripture or investigate how later texts quote, echo and apply earlier passages.'));
  const modes=make('div','bte-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Bible study mode');
  const themeButton=button('Thematic timeline',()=>show('themes'));
  const connectionButton=button('Prophecy & connections',()=>show('connections'));
  modes.append(themeButton,connectionButton);
  const panel=make('div','bte-panel');
  section.replaceChildren(header,modes,panel,make('p','bte-credit','Scripture: Berean Standard Bible (public domain). Verse marks are temporary to the selected comparison.'));
  const containers=new Map();
  function show(next){
    mode=next;
    themeButton.setAttribute('aria-pressed',String(mode==='themes'));connectionButton.setAttribute('aria-pressed',String(mode==='connections'));
    if(!containers.has(mode)){
      const view=make('div','bte-view');
      containers.set(mode,view);
      if(mode==='themes')timelineView(view,params);
      else connectionView(view,params);
    }
    // Retain the selections and marked verses when switching modes.
    panel.replaceChildren(containers.get(mode));
  }
  const resource=section.closest('details');
  let started=false;
  const start=()=>{if(!started){started=true;show(mode);}};
  if(!resource||resource.open||location.hash==='#bfp-theme-explorer'||params.has('theme')||params.has('pair'))start();
  else resource.addEventListener('toggle',()=>{if(resource.open)start();});
  // The streamlined hub keeps study tools collapsed until needed. A shared
  // link must open the resource before trying to move to its comparison.
  if(location.hash==='#bfp-theme-explorer'||params.has('theme')||params.has('pair')){
    if(resource)resource.open=true;
    if(location.hash==='#bfp-theme-explorer')requestAnimationFrame(()=>section.scrollIntoView({block:'start'}));
  }
}

function buildLesson(id){
  const list=lessonThreads[id];
  if(!list||!main||document.getElementById('bible-theme-threads'))return;
  const section=make('section','bte bte-lesson bpl-card');
  section.id='bible-theme-threads';section.setAttribute('aria-labelledby','bte-lesson-title');
  const title=make('h2','','Follow the thread across Scripture');title.id='bte-lesson-title';
  section.append(title,make('p','bte-description','Continue this lesson by comparing its theme with another moment in the biblical story.'));
  const grid=make('div','bte-thread-grid');
  for(const [themeId,stopId,targetId] of list){
    const theme=themes[themeId],a=theme.stops.find(s=>s.id===stopId),b=theme.stops.find(s=>s.id===(targetId||compareWith(themeId,stopId)));
    const l=link('',selectionLink(themeId,a.id,b.id),'bte-thread');
    l.append(make('strong','',theme.title),make('span','',a.title+' ↔ '+b.title),make('small','',formatReference(a.passage)+' · '+formatReference(b.passage)),make('span','bte-thread-action','Compare passages →'));
    grid.append(l);
  }
  section.append(grid);
  const related=connections.filter(c=>c.lessons.includes(id));
  if(related.length){
    const list=make('div','bte-lesson-pairs');list.append(make('h3','','Related scriptural connections'));
    for(const c of related)list.append(link(c.title+' · '+formatReference(c.earlier)+' ↔ '+formatReference(c.later),href({pair:c.id}),'bte-related-link'));
    section.append(list);
  }
  const workshop=main.querySelector('#scripture-workshop');
  if(workshop)workshop.after(section);
  else{
    const nav=main.querySelector(':scope > .bpn, :scope > .bpl-nav');
    if(nav)nav.before(section);else main.append(section);
  }
  const flow=main.querySelector('.bpl-learning-flow, nav[data-bcp-sections]');
  if(flow)flow.append(link('Theme connections','#'+section.id));
}

if(pathway&&main&&(page===hubPage||pathway.lessons.some(l=>l.href===page&&lessonThreads[l.id]))){
  const css=make('link');css.rel='stylesheet';css.href=new URL('../css/components/bible-theme-explorer.css',import.meta.url).href;
  document.head.append(css);
  if(page===hubPage)buildHub();else buildLesson(pathway.lessons.find(l=>l.href===page).id);
}

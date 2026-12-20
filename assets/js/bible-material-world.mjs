import {objects, exhibits, scenes, sceneLessons} from './bible-material-world-data.mjs';

const main=document.querySelector('[data-bible-lesson]');
const id=main?.dataset.bibleLesson;
const flow=main?.querySelector('.bpl-learning-flow');
const make=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;};
const button=(txt,action)=>{const b=make('button','bmw-button',txt);b.type='button';b.addEventListener('click',action);return b;};
const link=(txt,href,cls)=>{const a=make('a',cls,txt);a.href=href;return a;};
const bibleLink=(reference,label=reference)=>{
  const a=link(label,'../../bible.html#/go/'+encodeURIComponent(reference),'bmw-reference');a.setAttribute('data-bible-ref','');return a;
};
const licenses={'Public domain':'https://creativecommons.org/publicdomain/mark/1.0/','CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/','CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/'};
function shell(title,subtitle,anchor){
  const section=make('section','bpl-card bmw-section');section.id=anchor;section.setAttribute('aria-labelledby',anchor+'-title');
  const heading=make('h2','',title);heading.id=anchor+'-title';section.append(heading,make('p','bmw-intro',subtitle));return section;
}
function choices(label,items,action){
  const wrap=make('label','bmw-picker',label);
  const select=make('select','');select.setAttribute('aria-label',label);
  items.forEach((s,i)=>select.append(new Option(s,String(i))));
  select.addEventListener('change',()=>action(Number(select.value)));
  wrap.append(select);return {wrap,select};
}

function exhibit(keys){
  const section=shell('Investigate the evidence','Inspect real material evidence, compare a related passage, and decide what the object can and cannot establish.','bible-artifact-lab');
  const controls=make('div','bmw-controls');
  let current=0;
  const previous=button('← Previous',()=>show(current-1));
  const next=button('Next →',()=>show(current+1));
  const picker=choices('Artifact',keys.map(k=>objects[k].title),show);
  const status=make('span','bmw-status');status.setAttribute('aria-live','polite');
  const progress=make('progress','bmw-progress');progress.max=keys.length;progress.setAttribute('aria-label','Artifact collection position');
  controls.append(picker.wrap,previous,next,status,progress);section.append(controls);
  const grid=make('div','bmw-exhibit-grid');
  const film=make('div','bmw-object-rail');film.setAttribute('role','group');film.setAttribute('aria-label','Choose artifact');
  const pills=keys.map((k,i)=>{const b=button(objects[k].title,()=>show(i));film.append(b);return b});
  section.append(film,grid);
  const visited=new Set();
  function show(i){
    current=Math.max(0,Math.min(keys.length-1,i));const v=objects[keys[current]];
    picker.select.value=String(current);previous.disabled=current===0;next.disabled=current===keys.length-1;
    status.textContent=(current+1)+' / '+keys.length;progress.value=current+1;
    pills.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===current)));
    const figure=make('figure','bmw-object');figure.setAttribute('data-zoomable','');
    const img=make('img','');img.src='../../assets/images/lessons/bible-pathway/'+v.photo.file;img.alt=v.photo.alt;img.loading='lazy';img.decoding='async';
    const cap=make('figcaption','');cap.append(make('strong','',v.title),make('span','bmw-photo-caption',v.notice));
    const credit=make('small','bmw-credit');credit.append(link(v.photo.credit,v.photo.url),document.createTextNode(' · '),link(v.photo.license,licenses[v.photo.license]));cap.append(credit);
    figure.append(img,cap);
    const work=make('div','bmw-observe');work.append(make('p','bmw-kind',v.kind+' · '+v.date),make('h3','',v.title),make('p','',v.context));
    const refs=make('p','bmw-refs');refs.append(bibleLink(v.ref,'Read '+v.ref+' ↗'));if(v.source)refs.append(link(v.source[0]+' ↗',v.source[1],'bmw-reference'));work.append(refs);
    const field=make('fieldset','bmw-question');field.append(make('legend','',v.question));
    let selected=-1;
    const result=make('div','bmw-feedback');result.setAttribute('role','status');
    const check=button('Check my interpretation',()=>{
      result.replaceChildren(make('strong','',selected===v.answer?'Evidence-supported interpretation':'Reconsider the evidence'),make('p','','Best-supported reading: '+v.options[v.answer]+'. '+v.limit));
      result.classList.toggle('is-checked',true);visited.add(keys[current]);updateCoverage();
    });check.disabled=true;
    v.options.forEach((p,j)=>{
      const label=make('label','bmw-choice');const radio=make('input','');radio.type='radio';radio.name='bmw-evidence-choice';radio.value=String(j);
      radio.addEventListener('change',()=>{selected=j;check.disabled=false;result.replaceChildren();result.classList.remove('is-checked')});
      label.append(radio,make('span','',p));field.append(label);
    });
    field.append(check,result);work.append(field);
    const limit=make('details','bmw-limit');limit.append(make('summary','','Evidence limit'),make('p','',v.limit));
    work.append(limit);grid.replaceChildren(figure,work);
  }
  const coverage=make('p','bmw-coverage');coverage.setAttribute('aria-live','polite');section.append(coverage);
  function updateCoverage(){coverage.textContent='Interpretations checked: '+visited.size+' of '+keys.length;}
  show(0);updateCoverage();return section;
}

function plan(config){
  const p=make('div','bmw-plan');p.setAttribute('role','img');
  if(config.sceneId==='temple'){
    p.classList.add('bmw-temple-plan');p.setAttribute('aria-label','Teaching floor plan: west inner sanctuary 20 by 20 cubits, main hall 40 by 20 cubits, east porch 10 cubits deep.');
    const rooms=make('div','bmw-plan-rooms');
    for(const [cls,title,note] of [['inner','Inner room','20 × 20'],['hall','Main hall','40 × 20'],['porch','Porch','10 × 20']]){
      const room=make('div','bmw-room '+cls);room.append(make('strong','',title),make('span','',note));rooms.append(room);
    }
    p.append(make('div','bmw-dimension','Main building: 60 × 20 cubits'),rooms,make('div','bmw-orientation','West ← · East entrance →'));
  }else{
    p.classList.add('bmw-house-plan');p.setAttribute('aria-label','Illustrative courtyard plan with two rear rooms, open courtyard, storage, cooking area, and street doorway.');
    const rooms=make('div','bmw-house-rooms');
    for(const [cls,title,note] of [['room-a','Living room','Sleeping mats · lamp'],['room-b','Storage room','Jars · baskets'],['court','Shared courtyard','Grinding · work · cooking'],['entry','Street entrance','Access to courtyard']]){
      const room=make('div','bmw-room '+cls);room.append(make('strong','',title),make('span','',note));rooms.append(room);
    }
    p.append(rooms,make('div','bmw-orientation','Illustrative plan · not a surveyed dwelling'));
  }
  return p;
}
function environment(config){
  const section=shell(config.title,config.description,'bible-material-world');
  let station=0,model=null,loading=false,failed=false,planMode=false,cut=config.stations[0].cutaway,evening=false;
  const layout=make('div','bmw-model-layout');
  const toolbar=make('div','bmw-controls bmw-model-toolbar');
  const picker=choices('Inspect',config.stations.map(s=>s.title),choose);
  const prev=button('← Previous',()=>choose(station-1));const next=button('Next →',()=>choose(station+1));
  const planButton=button('Floor plan',()=>{planMode=!planMode;update();if(!planMode)load()});
  toolbar.append(picker.wrap,prev,next,planButton);
  section.append(toolbar);
  const view=make('div','bmw-model-view');
  const canvas=make('canvas','bmw-canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',config.title+'. Select an inspection stop or use rotate, zoom and floor plan controls.');
  const fallback=plan(config);fallback.classList.add('bmw-model-fallback');
  const tools=make('div','bmw-tools');
  const cutButton=button('Open cutaway',()=>{cut=!cut;model?.setCutaway(cut);update()});
  const lightButton=button('Evening',()=>{evening=!evening;model?.setEvening(evening);update()});
  const left=button('↶ Rotate',()=>model?.rotate(-25));const right=button('Rotate ↷',()=>model?.rotate(25));
  const plus=button('Zoom +',()=>model?.zoom(.81));const minus=button('Zoom −',()=>model?.zoom(1.23));const reset=button('Reset view',()=>model?.resetView());
  tools.append(cutButton);if(config.sceneId==='courtyard')tools.append(lightButton);
  tools.append(left,right,plus,minus,reset);
  const status=make('p','bmw-model-status','Preparing the 3D teaching model…');status.setAttribute('role','status');
  view.append(canvas,fallback,tools,status);
  const detail=make('div','bmw-model-detail');detail.setAttribute('aria-live','polite');
  layout.append(view,detail);section.append(layout);
  const spots=make('div','bmw-object-rail');spots.setAttribute('role','group');spots.setAttribute('aria-label','Choose inspection point');
  const markers=config.stations.map((s,i)=>{const b=button(s.title,()=>choose(i));spots.append(b);return b;});
  section.append(spots);
  const note=make('p','bmw-model-note',config.note+' ');if(config.source)note.append(config.source[1].startsWith('http')?link(config.source[0]+' ↗',config.source[1],'bmw-reference'):bibleLink(config.source[1],config.source[0]+' ↗'));
  section.append(note);
  function choose(i){
    station=Math.max(0,Math.min(config.stations.length-1,i));cut=config.stations[station].cutaway;
    model?.station(station);update();detailContent();
  }
  function detailContent(){
    const s=config.stations[station];
    detail.replaceChildren(make('p','bmw-kind','Inspection '+(station+1)+' of '+config.stations.length),make('h3','',s.title),make('p','',s.detail),bibleLink(s.ref,'Read '+s.ref+' ↗'));
  }
  function update(){
    picker.select.value=String(station);prev.disabled=station===0;next.disabled=station===config.stations.length-1;
    markers.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===station)));
    const usePlan=planMode||failed;
    view.classList.toggle('bmw-show-plan',usePlan);
    canvas.hidden=usePlan;fallback.hidden=!usePlan;tools.hidden=usePlan;
    planButton.textContent=usePlan?'3D model':'Floor plan';planButton.setAttribute('aria-pressed',String(usePlan));planButton.disabled=failed;
    for(const b of tools.querySelectorAll('button'))b.disabled=!model;
    if(usePlan)status.textContent=failed?'3D is unavailable on this device. Use the teaching plan and inspection notes.':'Read the teaching plan while keeping the selected inspection notes in view.';
    else status.textContent=model?'Drag to orbit, pinch or use Zoom to inspect.':'Preparing the 3D teaching model…';
    cutButton.textContent=cut?'Close cutaway':'Open cutaway';cutButton.setAttribute('aria-pressed',String(cut));
    lightButton.textContent=evening?'Daylight':'Evening';lightButton.setAttribute('aria-pressed',String(evening));
    if(!usePlan)model?.render();
  }
  async function load(){
    if(model||failed||loading||planMode)return;
    loading=true;
    try {
      // Import the local, shared Three.js runtime only on pages with a model.
      const {createMaterialWorld}=await import('./bible-material-world-model.mjs');
      if(!section.isConnected)return;
      model=createMaterialWorld(canvas,config);model.station(station);model.setCutaway(cut);model.setEvening(evening);
      section.dataset.modelReady='true';
    }catch(e){failed=true;section.dataset.modelReady='false';console.warn('Material world 3D unavailable',e);}
    finally{loading=false;update();}
  }
  choose(0);
  // Never require WebGL in order to read the lesson. Load when approaching its viewport.
  if(typeof IntersectionObserver==='function'){
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:'320px'});
    observer.observe(section);
  }else queueMicrotask(load);
  window.addEventListener('pagehide',event=>{if(!event.persisted)model?.dispose();});
  canvas.addEventListener('webglcontextlost',()=>{failed=true;section.dataset.modelReady='false';update();});
  return section;
}

if(flow&&(exhibits[id]||sceneLessons[id])){
  let after=main.querySelector('#bible-signature-lab')||flow;
  const sections=[];
  if(sceneLessons[id])sections.push([environment(scenes[sceneLessons[id]]),'Historical model']);
  if(exhibits[id])sections.push([exhibit(exhibits[id]),'Artifact lab']);
  for(const [section,label] of sections){after.after(section);after=section;flow.append(link(label,'#'+section.id));}
}

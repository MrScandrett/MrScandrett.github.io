(() => {
  'use strict';
  if(!globalThis.RockSpecimens)return;
  const {specimens,get,compareHardness}=RockSpecimens;
  const by=id=>document.getElementById(id);
  const cabinet=by('rsCabinet'), select=by('rsSpecimenSelect');
  if(!cabinet||!select)return;
  const moduleURL=new URL('rock-specimen-viewer.mjs',document.currentScript?.src||new URL('../../assets/js/lessons/rock-specimens-ui.js',document.baseURI)).href;
  let viewer=null,pending=null,detail=false,current=get(select.value)||specimens[0];
  let failed=false;
  const status=by('rsSpecimenStatus');
  const preview=by('rsSpecimenPreview');
  const tools=cabinet.querySelectorAll('[data-specimen-view]');
  const detailBtn=cabinet.querySelector('[data-specimen-view="detail"]');
  function display(spec){
    current=spec;select.value=spec.id;detail=false;detailBtn.setAttribute('aria-pressed','false');
    by('rsSpecimenCount').textContent=(specimens.indexOf(spec)+1)+' / '+specimens.length;
    by('rsSpecimenFamily').textContent=spec.family==='Mineral'?'Mineral':spec.family+' rock';
    by('rsSpecimenName').textContent=spec.name;
    const formula=by('rsSpecimenFormula');formula.textContent=spec.formula||'';formula.hidden=!spec.formula;
    for(const [id,key] of [['Composition','composition'],['Texture','texture'],['Hardness','hardness'],['Pores','pores'],['Clue','clue'],['Weather','weather']])by('rsSpecimen'+id).textContent=spec[key];
    const lab=by('rsSpecimenExperiment');
    lab.hidden=!spec.lab;
    lab.textContent=spec.lab?'Test '+spec.name.toLowerCase()+' in the weathering lab →':'';
    preview.dataset.shape=spec.shape;
    preview.style.setProperty('--rs-spec-color',spec.palette[0]);
    // Local texture illustration only when an existing map represents this rock.
    preview.style.setProperty('--rs-spec-map',spec.map?'url("'+new URL('../../assets/images/lessons/rocks-and-soil/materials/'+spec.map+'.webp',document.baseURI).href+'")':'none');
    viewer?.select(spec);
  }
  function load(){
    if(viewer||failed)return Promise.resolve(viewer);
    if(pending)return pending;
    status.textContent='Loading 3D specimen…';
    pending=import(moduleURL).then(module=>{
      viewer=module.makeSpecimenViewer({canvas:by('rsSpecimenCanvas'),fallback:by('rsSpecimenFallbackCanvas'),status});
      preview.hidden=true;viewer.select(current);return viewer;
    }).catch(()=>{
      failed=true;status.textContent='3D unavailable · specimen properties remain available';
      preview.hidden=false;by('rsSpecimenCanvas').hidden=true;by('rsSpecimenFallbackCanvas').hidden=true;
      tools.forEach(b=>b.disabled=true);return null;
    });
    return pending;
  }
  select.addEventListener('change',()=>display(get(select.value)||specimens[0]));
  function step(dir){display(specimens[(specimens.indexOf(current)+dir+specimens.length)%specimens.length]);}
  by('rsSpecimenPrev').addEventListener('click',()=>step(-1));
  by('rsSpecimenNext').addEventListener('click',()=>step(1));
  tools.forEach(btn=>btn.addEventListener('click',async()=>{
    const action=btn.dataset.specimenView;
    const v=await load();if(!v)return;
    if(action==='left')v.orbit(-Math.PI/9,0);
    if(action==='right')v.orbit(Math.PI/9,0);
    if(action==='up')v.orbit(0,-Math.PI/12);
    if(action==='down')v.orbit(0,Math.PI/12);
    if(action==='in')v.zoom(.86);
    if(action==='out')v.zoom(1.16);
    if(action==='reset'){detail=false;detailBtn.setAttribute('aria-pressed','false');v.reset();}
    if(action==='detail'){detail=!detail;detailBtn.setAttribute('aria-pressed',String(detail));v.detail(detail);}
  }));
  by('rsSpecimenExperiment').addEventListener('click',()=>{
    if(!current.lab)return;
    const rock=by('rockSelect'),agent=by('agentSelect');
    if(rock&&agent){agent.value=current.agent;rock.value=current.lab;rock.dispatchEvent(new Event('change',{bubbles:true}));agent.dispatchEvent(new Event('change',{bubbles:true}));}
  });
  function scratch(){
    const a=get(by('rsScratchA').value),b=get(by('rsScratchB').value);
    by('rsScratchResult').textContent=compareHardness(a.id,b.id);
    by('rsMohsValues').textContent='A: '+a.name+' '+a.hardness+' · B: '+b.name+' '+b.hardness;
    for(const [key,s] of [['a',a],['b',b]]){
      const marker=document.querySelector('[data-mohs="'+key+'"]');
      const low=(s.mohs[0]-1)/9*100,high=(s.mohs[1]-1)/9*100;
      marker.style.setProperty('--value',((low+high)/2)+'%');
      marker.style.setProperty('--range',(high-low)+'%');
    }
  }
  by('rsScratchA').addEventListener('change',scratch);by('rsScratchB').addEventListener('change',scratch);
  display(current);scratch();
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:'160px'});
    observer.observe(cabinet);
  }else load();
  window.addEventListener('pagehide',event=>{if(!event.persisted)viewer?.dispose();});
})();

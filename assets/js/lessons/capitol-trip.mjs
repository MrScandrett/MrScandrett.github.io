const canvas=document.querySelector('#trip-view');
const eras=[...document.querySelectorAll('#capitol [data-era]')];
const views=[...document.querySelectorAll('#trip-views button')];
const link=document.querySelector('#trip-map');
const stories={
  1824:'A log cabin served the territorial government. Tallahassee lay between Pensacola and St. Augustine, shortening the journey for legislators from opposite ends of Florida.',
  1845:'Florida entered the Union. A two-story masonry capitol replaced the earlier quarters. Look at its roofline before jumping ahead 57 years.',
  1902:'North and south extensions gave lawmakers more room. Architect Frank Milburn added a dome and cupola. Look down from above to find the original core.'
};
let year=1845, view=1, display;
function update(){
  eras.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.era===year));
  views.forEach((b,i)=>b.setAttribute('aria-pressed',view===i));
  link.textContent='Find Florida in '+year+' →';
  document.querySelector('#trip-story').textContent=stories[year];
  display?.(year,view);
}
eras.forEach(b=>b.onclick=()=>{year=+b.dataset.era;update()});
views.forEach((b,i)=>b.onclick=()=>{view=i;update()});
link.onclick=()=>{
  document.querySelector('#at-state').value='FL';
  const slider=document.querySelector('#at-range');
  slider.value=year;
  slider.dispatchEvent(new Event('input'));
};
update();
const observer=new IntersectionObserver(async entries=>{
  if(!entries.some(e=>e.isIntersecting))return;
  observer.disconnect();
  try{
    const [{THREE:T,OrbitControls},{createScene},{buildGrounds}]=await Promise.all([
      import('../../vendor/three-bundle.min.js'),import('../sim-kit-three.mjs'),import('./capitol-grounds.mjs')
    ]);
    const {camera,scene,renderer,syncSize}=createScene(canvas,{THREE:T,far:180,maxDpr:1.5});
    const models=buildGrounds(T,scene);
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    const controls=new OrbitControls(camera,canvas);
    controls.enablePan=false;
    controls.maxPolarAngle=Math.PI*.495;
    controls.minDistance=6;
    controls.maxDistance=65;
    const draw=()=>renderer.render(scene,camera);
    controls.addEventListener('change',draw);
    display=(date,index)=>{
      syncSize();
      for(const [key,group] of Object.entries(models))group.visible=+key===date;
      const scale=date===1824 ? .58 : date===1845 ? .81 : 1;
      const fit=scale*Math.max(1,1.52/camera.aspect);
      controls.target.set(0,2.9*scale,0);
      const offset=[[0,0,25],[11,9,24],[0,24,3]][index];
      camera.position.fromArray(offset).multiplyScalar(fit).add(controls.target);
      if(index===0)camera.position.y=1.6;
      controls.update();
      draw();
    };
    new ResizeObserver(()=>display(year,view)).observe(canvas);
    update();
  }catch(error){
    console.warn('Capitol model unavailable',error);
    canvas.hidden=true;
    document.querySelector('#trip-views').textContent='3D unavailable here. Use the year buttons to compare the buildings.';
  }
},{rootMargin:'450px'});
observer.observe(canvas);

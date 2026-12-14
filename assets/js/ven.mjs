import {THREE,OrbitControls} from '../vendor/three-bundle.min.js';
import {createScene} from './sim-kit-three.mjs';
import {instrument,campus} from './ven-models.mjs';

const panel=document.querySelector('#ven');
const get=s=>panel.querySelector(s);
const tour=panel.dataset.view==='campus';
const views=tour?[
  ['Grounds','Follow the pale path from the east gate to the west gate. The second path links the household in the north to the printing office in the south.',0,0,9,198],
  ['Uraniborg','Look between the columns of the round towers. Observers needed open views of the sky, but the wind could shake their instruments. The house also held a library and a cellar laboratory.',0,9,0,46],
  ['Gardens','The geometric beds held herbs and flowers. Trees lined the enclosure. Why might an astronomer with a laboratory also want a garden?',19,1,11,36],
  ['East gate','The corners marked compass directions. Look through the eastern entrance toward the house and imagine tracing the same line west across the estate.',52,4,0,28],
  ['West gate','Look east from the opposite entrance. The two gateways and the center of the house lie on one straight line.',-52,4,0,28],
  ['North quarters','The people who kept the estate running lived here. Trace the route from their quarters to the central house.',0,4,-48,28],
  ['Print shop','At the south corner, observations became printed tables and books. Brahe also built a paper mill elsewhere on Ven, beyond this model.',0,4,48,28],
  ['Stjerneborg','These five roofs mark sunken observing rooms outside the enclosure. Setting instruments below ground sheltered them from wind. The spacing here is compressed.',0,1,68,40]
]:[
  ['Mural quadrant','Imagine looking back along the guide toward the upper pivot. The horizontal edge marks 0° and the vertical edge 90°. Move the guide to 45° to find halfway from horizon to zenith. The guide represents the sightline.'],
  ['Sextant','One observer sights a star along the lower edge. A second observer turns the other arm toward another star. The arc spans one sixth of a circle. How far apart can the stars be?'],
  ['Equatorial armillary','The tilted shaft parallels Earth’s axis. Rotate the inner ring about it and watch where it crosses the equatorial scale. The slider shows rotation from the starting position.']
];
const canvas=get('canvas'), slider=get('input'), note=get('.ven-note');
if(tour)get('label').remove();
function start(){
  const {scene,renderer,camera,syncSize}=createScene(canvas,{THREE,alpha:true,far:1500,maxDpr:1.6});
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.maxPolarAngle=tour?1.49:Math.PI;
  const sun=new THREE.DirectionalLight(0xffefd5,2.45);
  sun.position.set(5,9,6);
  scene.add(sun,new THREE.HemisphereLight(0xfffaff,0xb9a289,1.85));
  const cache=[];
  let active,model;
  const draw=()=>renderer.render(scene,camera);
  function adjust(){
    get('output').value=slider.value+'°';
    model.setAngle?.(+slider.value);
    draw();
  }
  function reset(){
    const [,,x=0,y=0,z=0,d=7.6]=views[active];
    const distance=d/Math.min(1,camera.aspect);
    controls.target.set(x,y,z);
    controls.minDistance=tour?5:2;
    controls.maxDistance=distance*2;
    const offset=tour?new THREE.Vector3(x===-52 ? -1 : x===52 ? 1 : .57, active ? .68 : 1.45, Math.abs(x)===52 ? .15 : 1):new THREE.Vector3(.24,.12,1);
    camera.position.copy(controls.target).add(offset.setLength(distance));
    controls.update();
    draw();
  }
  views.forEach(([title,description],i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=title;
    get('.ven-tools').append(button);
    button.onclick=()=>{
      active=i;
      if(model)scene.remove(model.root);
      model=cache[tour?0:i]??=(tour?campus():instrument(i));
      scene.add(model.root);
      note.textContent=description;
      for(const b of get('.ven-tools').children)b.setAttribute('aria-pressed',String(b===button));
      slider.max=[90,60,360][i]||60;
      slider.value=36;
      model.setAngle?.(36);
      reset();
      get("output").value="36°";
    };
  });
  syncSize();
  get('.ven-tools button').click();
  controls.addEventListener('change',draw);
  slider.oninput=adjust;
  get('[data-reset]').onclick=reset;
  new ResizeObserver(()=>{if(syncSize())reset()}).observe(canvas);
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[.12,0],ArrowLeft:[-.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12],'+':[0,0,.87],'-':[0,0,1.15]}[e.key];
    if(!delta)return;
    e.preventDefault();
    const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    s.theta+=delta[0];
    s.phi+=delta[1];
    s.radius*=delta[2]||1;
    camera.position.setFromSpherical(s.makeSafe()).add(controls.target);
    controls.update();
  };
}
try{start()}catch(error){
  console.error(error);
  canvas.hidden=true;
  canvas.style.display='none';
  get('.ven-controls').remove();
  note.textContent='3D requires WebGL 2. '+views.map(([title,text])=>title+' — '+text).join(' ');
}

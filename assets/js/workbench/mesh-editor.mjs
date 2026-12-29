import { THREE as T, OrbitControls } from '../../vendor/three-bundle.min.js';
import { topology, component, edit } from './mesh-tools.mjs';

export function openMesh(soup, color, units, apply) {
  let mesh = topology(soup), selected = [], down;
  const history = [soup];
  const dialog = document.createElement('dialog');
  dialog.className = 'ms-mesh';
  dialog.setAttribute('aria-label','Edit mesh');
  dialog.innerHTML = `
    <div><strong>Edit mesh</strong>
      <select aria-label="Selection"><option>Vertex</option><option>Edge</option><option selected>Face</option></select>
      <button id="me-back" disabled>Undo edit</button><button id="me-close">Cancel</button>
      <button id="me-save" disabled>Apply mesh</button>
    </div>
    <canvas aria-label="Drag to orbit, tap to select"></canvas>
    <div><label>Local axis <select id="me-axis"><option>X</option><option>Y</option><option>Z</option></select></label>
      <label>Distance (${units}) <input type="number" step="any"></label>
      <button>Move</button><button>Extrude</button><button>Bevel</button>
      <button>Loop cut</button><button>Subdivide</button>
    </div>
    <p role="status"></p>
    <small>Drag to orbit. Tap a triangle, edge or corner. Loop cut crosses the whole mesh at the chosen axis coordinate. Subdivide splits every triangle into four. Applying replaces shape parameters with a mesh.</small>`;
  const q = s=>dialog.querySelector(s);
  const canvas = q('canvas'), mode=q('select'), input=q('input');
  const renderer = new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(38,1,.01,1000);
  scene.background = new T.Color(0x172333);
  camera.up.set(0,0,1);
  const controls = new OrbitControls(camera,canvas);
  const surface = new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color, side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  const wire = new T.Mesh(surface.geometry,new T.MeshBasicMaterial({wireframe:true,color:0x152136}));
  const lamp = new T.DirectionalLight(0xffffff,2);
  lamp.position.set(3,4,6);
  camera.add(lamp);
  scene.add(camera,surface,wire,new T.HemisphereLight(0xffffff,0xa1b2cf,1.6));
  let highlight;
  function draw(){ renderer.render(scene,camera); }
  controls.addEventListener('change',draw);
  function mark(points) {
    selected = points;
    if (highlight) {
      scene.remove(highlight);
      highlight.geometry.dispose(); highlight.material.dispose(); highlight=null;
    }
    const opts={color:0x65fff0,depthTest:false,transparent:true};
    if (points.length) {
      const geometry=new T.BufferGeometry().setFromPoints(points);
      if (points.length===1) highlight=new T.Points(geometry,new T.PointsMaterial({...opts,size:12,sizeAttenuation:false}));
      if (points.length===2) {
        geometry.dispose();
        const [a,b]=points;
        highlight=new T.Mesh(new T.CylinderGeometry(radius*.009,radius*.009,a.distanceTo(b)),new T.MeshBasicMaterial(opts));
        highlight.position.copy(a).lerp(b,.5);
        highlight.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
      }
      if (points.length===3) highlight=new T.Mesh(geometry,new T.MeshBasicMaterial({...opts,side:T.DoubleSide,opacity:.85}));
      scene.add(highlight);
    }
    for (const btn of dialog.querySelectorAll('button:not([id])')) {
      btn.disabled = ({Move:!points.length,Extrude:points.length!==3,Bevel:points.length!==2})[btn.textContent] || false;
    }
    q('p').textContent = mesh.points.length+' vertices · '+mesh.faces.length+' triangles · '+(points.length ? mode.value+' selected' : 'Pick a '+mode.value.toLowerCase());
    draw();
  }
  const radius=mesh.bounds.getSize(new T.Vector3()).length()/2;
  camera.near=radius/1000; camera.far=radius*1000;
  controls.target.copy(mesh.bounds.getCenter(new T.Vector3()));
  camera.position.set(2,-3,2).multiplyScalar(radius).add(controls.target);
  controls.update();
  input.value=Number((radius*.08).toPrecision(3));
  function refresh() {
    mesh=topology(history.at(-1));
    surface.geometry.dispose();
    surface.geometry=wire.geometry=new T.BufferGeometry().setFromPoints(mesh.faces.flat());
    surface.geometry.computeVertexNormals();
    q('#me-back').disabled=q('#me-save').disabled=history.length===1;
    mark([]);
  }
  canvas.onpointerdown=e=>{down=[e.clientX,e.clientY];};
  canvas.onpointerup=e=>{
    if (!down || Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return;
    const r=canvas.getBoundingClientRect(), ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    const hit=ray.intersectObject(surface)[0];
    mark(hit ? component(mesh.faces[hit.faceIndex],hit.point,mode.value) : []);
  };
  mode.onchange=()=>mark([]);
  q('#me-back').onclick=()=>{history.pop();refresh();};
  for (const btn of dialog.querySelectorAll('button:not([id])')) btn.onclick=()=>{
    try {
      history.push(edit(mesh,selected,btn.textContent,input.valueAsNumber,q('#me-axis').selectedIndex));
      if(history.length>41) history.splice(1,1);
      refresh();
    } catch(error){q('p').textContent=error.message;}
  };
  q('#me-close').onclick=()=>dialog.close();
  q('#me-save').onclick=()=>{
    try {apply(history.at(-1));dialog.close();}
    catch(error){q('p').textContent=error.message;}
  };
  const observer=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    draw();
  });
  dialog.onclose=()=>{
    observer.disconnect(); controls.dispose();
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    renderer.dispose(); renderer.forceContextLoss(); dialog.remove();
  };
  document.querySelector('main.wb').append(dialog);
  dialog.showModal();
  refresh(); observer.observe(canvas);
}

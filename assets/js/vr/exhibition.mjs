import { finishes, torso, sectionAt, hoop } from './exhibition-craft.mjs';
import { THREE as T } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { createRig, createPointer, mountVRButton, createPanel } from '../xr-kit.mjs';
import { createSound } from './sphere-sound.mjs';

const byId = id => document.getElementById(id);
const canvas = byId('vr-canvas'), status = byId('vr-status');
const wing = byId('wing'), study = byId('study'), next = byId('next');
const stops = [...document.querySelectorAll('article')].map((article, i) => ({
  x: (i - 1) * 16, name: article.querySelector('h3').textContent.split(' · ')[1],
  question: article.children[1].textContent, answer: article.children[2].textContent,
  action: ['Separate plates', 'Disassemble wheel', 'Separate vessel'][i],
  color: ['#1e655f', '#924935', '#325481'][i], parts: [], open: false
}));
let view;
try {
  view = createScene(canvas, { THREE: T, fov: 65, far: 90 });
} catch {
  status.textContent = '3D is unavailable. Read the three investigations in the field guide below.';
}
if (view) exhibit(view);

function exhibit({ scene, camera, renderer, syncSize }) {
  const rig = createRig(T, scene, camera);
  const sound = createSound({mode:'off'});
  const audioButton = byId('scene-sound');
  audioButton.hidden = !(window.AudioContext || window.webkitAudioContext);
  function cue(obj) {
    if (sound.mode==='off' || renderer.xr.isPresenting) return;
    sound.listen(camera.getWorldPosition(vec()),camera.getWorldDirection(vec()),vec(0,1,0));
    sound.tick(obj.getWorldPosition(vec()));
  }
  audioButton.onclick = () => {
    const enabled = sound.mode==='off';
    sound.setMode(enabled?'clicks':'off');
    audioButton.textContent = enabled?'Sound on':'Sound off';
    audioButton.setAttribute('aria-pressed',String(enabled));
    sound.wake();
    cue(stops[current].forward);
  };
  const targets = [];
  const vec = (...xyz) => new T.Vector3(...xyz);
  const stone = '#dfc9a7', brass = '#bc8846', slate = '#172e35', ivory = '#fff1cc';
  const glow = new T.MeshBasicMaterial({ color: ivory });
  const glass = new T.MeshPhongMaterial({ color: '#8ce8ff', transparent: true, opacity: .085, depthWrite: false });
  const paints = new Map();
  const finish = finishes();
  paints.set(stone, finish(stone,'marble',.022,.46));
  paints.set('#b19878',finish('#b19878','marble',.012,.38));
  for (const color of ['#8f4726','#c18446']) paints.set(color,finish(color,'oak',.018));
  for (const color of ['#c66337','#341f20','#b64f2a','#e48c42']) {
    const ceramic = finish(color,'clay',.009,color==='#341f20'?.33:.61);
    ceramic.side=T.DoubleSide;
    paints.set(color,ceramic);
  }
  const skin = finish('#65846a','scales',.038);
  skin.vertexColors=true;
  const trunk = torso();
  const iron = new T.MeshStandardMaterial({color:'#59616a',metalness:.67,roughness:.42});
  function paint(color) {
    if (color.isMaterial) return color;
    if (!paints.has(color)) paints.set(color, new T.MeshStandardMaterial({
      color, roughness: color === brass ? .32 : .74, metalness: color === brass ? .48 : .05
    }));
    return paints.get(color);
  }
  function place(parent, obj, x, y, z) {
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  function mesh(parent, geo, color, ...pos) {
    return place(parent, new T.Mesh(geo, paint(color)), ...pos);
  }
  const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1, 24, 16);
  function box(parent, color, x, y, z, w, h, d) {
    const obj = mesh(parent, cube, color, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  function oval(parent, color, x, y, z, w, h, d) {
    const obj = mesh(parent, sphere, color, x, y, z);
    obj.scale.set(w, h, d);
    return obj;
  }
  function taper(parent, color, a, b, r, end) {
    const dir = b.clone().sub(a);
    const obj = mesh(parent, new T.CylinderGeometry(end, r, dir.length(), 24), color, ...a.clone().lerp(b,.5).toArray());
    obj.quaternion.setFromUnitVectors(vec(0,1,0), dir.normalize());
    return obj;
  }
  function movable(stop, obj, ...delta) {
    stop.parts.push({ obj, home: obj.position.clone(), offset: vec(...delta) });
    return obj;
  }
  function select(obj, fn) {
    targets.push(obj);
    obj.userData.action = fn;
    return obj;
  }

  scene.add(new T.HemisphereLight(0xfff6e7, 0xa5b7c8, 1.55));
  // Cache the shadow pass between changes. The long axis follows the three halls.
  const sun = place(scene,new T.DirectionalLight(0xffe4b4,2.25),-3,32,14);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-27,right:27,top:14,bottom:-14,near:1,far:60});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,1024);
  sun.shadow.normalBias=.013;
  sun.shadow.bias=-.00018;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  scene.fog = new T.FogExp2(0xc8bca8, .024);
  scene.background = new T.Color(0xd8edfa);
  box(scene, '#b19878', 0,-.13,1,48,.24,18).receiveShadow=true;
  for (const side of [-1,1]) box(scene, stone, side*24,5,1,.25,10,18);
  box(scene, slate, 0,5,10,48,10,.3);
  const aisle = box(scene, '#28373b',0,0,6.55,46,.02,2.5);
  aisle.userData.teleport = true;
  targets.push(aisle);
  for (const z of [5.32,7.78]) box(scene,brass,0,.014,z,46,.01,.06);

  function hall(stop, i) {
    const room = place(scene,new T.Group(),stop.x,0,0);
    // Limestone arch ribs, inset bronze mouldings and skylight mullions.
    const rib = new T.TorusGeometry(6.8,.23,10,48,Math.PI);
    const trim = new T.TorusGeometry(6.53,.045,8,48,Math.PI);
    for (const x of [-3,-1.5,0,1.5,3]) box(room,slate,x,9.29,1,.065,.09,16).castShadow=true;
    for (const y of [3.8,7.35]) box(room,brass,0,y,-7.76,14,.045,.05);
    for (const x of [-5.5,5.5]) box(room,brass,x,5.58,-7.76,.045,3.55,.05);
    box(room,stop.color,0,5,-8,16,10,.35);
    box(room,slate,0,1.3,-7.8,16,2.6,.16);
    box(room,brass,0,2.6,-7.68,16,.09,.15);
    box(room,stone,0,9.6,1,16,.25,18);
    box(room,new T.MeshBasicMaterial({color:'#e2f6ff'}),0,9.4,1,9,.1,16);
    for (let z=-7; z<=9; z+=4) {
      mesh(room,rib,stone,0,2.35,z).castShadow=true;
      mesh(room,trim,brass,0,2.35,z);
      box(room,stone,0,8.99,z,.59,.68,.67);
      box(room,slate,0,9.25,z,15,.16,.15);
      for (const side of [-1,1]) {
        const x = side*6.8;
        taper(room,stone,vec(x,0,z),vec(x,2.4,z),.42,.34).castShadow=true;
        for (const y of [.16,2.27]) box(room,brass,x,y,z,1,.28,1);
      }
    }
    for (const side of [-1,1]) {
      box(room,slate,side*7.94,4.6,-2, .12,9.2,11);
      box(room,brass,side*4.55,9.25,1,.12,.14,16);
      for (const z of [-5,-1,3]) {
        box(room,glow,side*7.84,4.5,z,.04,6,2.7);
        box(room,brass,side*7.79,4.5,z,.06,6,.08);
      }
    }
    const label = createPanel(T,{width:2.2,height:.35,title:wing.options[i].text,accent:ivory,background:slate});
    place(room,label,0,5.6,-7.5).scale.setScalar(4);
    const w = i ? 4.6 : 10;
    box(room,slate,0,.25,0,w,.5,3.5);
    box(room,brass,0,.42,0,w+.04,.07,3.54);
    box(room,glow,0,.495,0,w-.09,.035,3.42);
    box(room,stone,0,.515,0,w-.22,.03,3.28).receiveShadow=true;
    place(room,new T.PointLight(0xffda93, 9, 6),0,4.6,1.6);
    if (i) {
      box(room,glass,0,2.32,0,w,3.6,3.5);
      for (const x of [-w/2,w/2]) for (const z of [-1.75,1.75])
        box(room,brass,x,2.32,z,.035,3.6,.035);
      box(room,glass,0,4.12,0,w,.04,3.5);
    }
    const model = place(room,new T.Group(),0,.53,0);
    select(model,()=>inspect(i));
    if (!i) {
      dinosaur(stop,place(model,new T.Group(),-.65,0,-.45));
      const small = place(model,new T.Group(),2.9,0,.85);
      small.scale.setScalar(.39);
      small.rotation.y = Math.PI;
      dinosaur(stop,small);
    } else if (i===1) wheel(stop,model);
    else pottery(stop,model);
    model.traverse(obj=>{
      if (obj.isMesh) obj.castShadow=obj.receiveShadow=true;
    });

    const sign = place(room,createPanel(T,{width:2.1,height:.86,accent:'#efba6c',background:slate}),0,.66,3.53);
    sign.rotation.x = -.29;
    box(room,brass,0,.12,3.5,.12,.24,.12);
    stop.sign = select(sign,()=>inspect(i));
    stop.forward = select(place(room,createPanel(T,{width:1.22,height:.36,accent:'#efba6c'}),1.76,.66,3.53),()=>advance(i));
    stop.forward.rotation.y = -.36;
    stop.forward.rotation.x = -.24;
    box(room,brass,1.76,.24,3.53,.1,.48,.1);
  }

  function dinosaur(stop, parent) {
    const hide = '#578576', rust = '#b64f2a';
    mesh(parent,trunk,skin,0,0,0);
    oval(parent,hide,2.94,.88,0,.38,.23,.22);
    oval(parent,slate,3.21,.82,0,.17,.115,.16);
    for (const s of [-1,1]) {
      oval(parent,brass,3,.96,s*.205,.052,.052,.036);
      oval(parent,slate,3.01,.96,s*.235,.026,.031,.014);
      oval(parent,slate,3.19,.91,s*.136,.022,.016,.02);
      for (const x of [-.25,1.48]) {
        const foot = x + s*.13;
        oval(parent,hide,x,1,s*.45,x<0?.46:.31,.76,.3);
        taper(parent,hide,vec(foot,.08,s*.46),vec(x,.87,s*.45),.19,.26);
        oval(parent,hide,foot+.05,.12,s*.46,.26,.12,.22);
        for (let j=-1;j<=1;j++) oval(parent,stone,foot+.26,.07,s*.46+j*.104,.073,.064,.05);
      }
      for (const x of [-3.4,-3]) taper(parent,stone,vec(x,1.1,0),vec(x-.24,1.47,s*.52),.105,0);
    }
    const profile = new T.Shape();
    profile.moveTo(-.18,0); profile.lineTo(-.42,.62); profile.lineTo(-.12,1);
    profile.lineTo(.31,.71); profile.lineTo(.18,0); profile.closePath();
    const plate = new T.ExtrudeGeometry(profile,{depth:.065,bevelSize:.025,bevelThickness:.02,bevelSegments:2});
    for (let j=0; j<17; j++) {
      const x = -2.78+j*.31, s = j%2 ? 1 : -1;
      const [,axis,height,width] = sectionAt(x);
      const y = axis + .89*height;
      const p = movable(stop,mesh(parent,plate,j%2?rust:'#e48c42',x,y,s*width*.19),0,.44,s*.34);
      p.scale.setScalar(.22+.84*Math.exp(-.55*(x+.1)**2));
      p.rotation.x = s*.23;
      p.rotation.z = -x*.24;
    }
  }

  function wheel(stop,parent) {
    const wood = '#8f4726';
    const assembly = place(parent,new T.Group(),0,1.19,0);
    assembly.rotation.y = -.56;
    movable(stop,mesh(assembly,hoop(1.13,1.19,.18),iron,0,0,0),0,0,-.94);
    const rim = movable(stop,place(assembly,new T.Group(),0,0,0),0,0,-.53);
    const segment = hoop(.955,1.131,.17,Math.PI/3-.004);
    for (let j=0;j<6;j++) mesh(rim,segment,wood,0,0,0).rotation.z=j*Math.PI/3;
    for (let j=0;j<12;j++) {
      const a = j*Math.PI/6;
      box(assembly,'#c18446',.58*Math.cos(a),.58*Math.sin(a),0,.87,.075,.09).rotation.z = a;
    }
    const shaft = (r,len,color) => taper(assembly,color,vec(0,0,-len),vec(0,0,len),r,r);
    const hub=movable(stop,mesh(assembly,hoop(.096,.22,.48),wood,0,0,0),0,0,.51);
    for (const z of [-.2,.2]) mesh(hub,hoop(.218,.235,.065),iron,0,0,z);
    movable(stop,shaft(.095,.55,iron),0,0,1.38);
  }

  function pottery(stop,parent) {
    const clay = '#c66337', ink = '#341f20';
    const vessel = (points,color,x=-.55) => mesh(parent,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64),
      paint(color),x,0,0);
    vessel([[0,0],[.36,0],[.35,.1],[.18,.21]],ink);
    const body = place(parent,new T.Group(),0,0,0);
    // Follow the curve of the jar with a painted band, keeping the ornament flush.
    const shoulder = new T.SplineCurve([[.18,.21],[.43,.4],[.66,.89],[.73,1.28],
      [.69,1.57],[.56,1.73],[.29,1.85]].map(p=>new T.Vector2(...p)));
    const outline=shoulder.getPoints(64);
    const jar = new T.LatheGeometry(outline,192);
    const pos=jar.attributes.position, colors=[];
    const terracotta=new T.Color(clay), black=new T.Color(ink);
    for (let i=0;i<pos.count;i++) {
      const y=pos.getY(i), u=Math.floor(i/outline.length);
      const diamond=Math.abs(u%8-4)/4+Math.abs(y-1.23)/.18;
      const painted = (y>.97 && y<1.49 && (diamond>1 || diamond<.35)) ||
        Math.abs(y-.91)<.026 || Math.abs(y-1.55)<.022 || Math.abs(y-.52)<.024;
      (painted?black:terracotta).toArray(colors,3*i);
    }
    jar.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const slip=finish('#ffffff','clay',.009,.48);
    slip.side=T.DoubleSide;
    slip.vertexColors=true;
    mesh(body,jar,slip,-.55,0,0);
    movable(stop,body,0,.21,0);
    movable(stop,vessel([[.29,1.85],[.26,2.24],[.36,2.28],[.36,2.4],[.24,2.4],[.23,2.23],[.25,1.85]],ink),0,.59,0);
    for (const s of [-1,1]) {
      const handle = mesh(parent,new T.TorusGeometry(.31,.06,12,40),clay,-.55+s*.47,1.94,0);
      handle.scale.set(.75,1.09,1);
      movable(stop,handle,s*.46,.28,0);
    }
    vessel([[0,0],[.21,0],[.2,.12],[.45,.21],[.67,.48],[.65,.51],[.42,.26],[.18,.17],[0,.16]],clay,1.15);
    vessel([[.581,.36],[.66,.45]],ink,1.15);
  }

  let current = 0, touring = false;
  stops.forEach(hall);
  // Keep free exploration available without the HTML toolbar in immersive mode.
  stops.forEach((stop,i)=>{
    const dest = (i+1)%stops.length;
    const sign = createPanel(T,{width:1.4,height:.36,title:wing.options[dest].text,accent:'#8cf0df'});
    place(scene,sign,stop.x-1.85,.66,3.53);
    sign.rotation.set(-.24,.36,0);
    box(scene,brass,stop.x-1.85,.24,3.53,.1,.48,.1);
    select(sign,()=>{ touring=false; visit(dest); });
  });
  rig.position.set(stops[0].x,0,7.3);
  const pointer = createPointer(T,renderer,{
    rig,camera,canvas,sound,targets:()=>targets,
    onSelect: hit => hit.object.userData.action()
  });
  function update() {
    stops.forEach((s,i)=>{
      const action = s.open ? 'Reassemble' : s.action;
      const label = touring && current===i ? (i===2?'Finish tour':'Next stop →') : (i===0?'Start tour':'Start at 1');
      s.sign.userData.setText(s.name,[s.open?s.answer:s.question,action]);
      s.forward.userData.setText(label);
      if (i===current) {
        wing.selectedIndex=i;
        study.textContent=action;
        next.textContent=touring ? label : 'Start expedition';
        byId('guide').textContent=(touring ? 'Stop '+(i+1)+' of 3 · ':'')+s.name+' — '+(s.open?s.answer:s.question);
      }
    });
  }
  function inspect(i) {
    if (i!==current) touring=false;
    current=i;
    const s=stops[i];
    s.open=!s.open;
    sun.shadow.needsUpdate=true;
    for (const {obj,home,offset} of s.parts) obj.position.copy(home).addScaledVector(offset,s.open?1:0);
    cue(s.sign);
    update();
  }
  function visit(i) {
    current=i;
    const s=stops[i];
    pointer.teleportTo(vec(s.x,0,7.3));
    if (!renderer.xr.isPresenting) pointer.face(vec(s.x,1.8,0));
    if (s.open) inspect(i);
    else update();
    cue(s.forward);
  }
  function advance(i) {
    if (!touring || i!==current) {
      touring=true;
      visit(0);
    } else if (i<2) visit(i+1);
    else {
      touring=false;
      visit(0);
      byId('guide').textContent='Expedition complete. Which parts protect, support or carry something?';
    }
  }
  wing.onchange=()=>{ touring=false; visit(wing.selectedIndex); };
  study.onclick=()=>inspect(current);
  next.onclick=()=>advance(current);
  wing.disabled=study.disabled=next.disabled=false;
  mountVRButton(renderer,{button:byId('vr-enter'),status,rig});
  visit(0);
  let visible=true;
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(canvas);
  renderer.setAnimationLoop(()=>{
    if (!renderer.xr.isPresenting) {
      if (!visible || document.hidden) return;
      // The shared arrow keys move freely. Keep preview visitors in the aisle.
      rig.position.z = T.MathUtils.clamp(rig.position.z,4.65,9.2);
      rig.position.x = T.MathUtils.clamp(rig.position.x,-23,23);
      syncSize();
      const fov=Math.max(65,T.MathUtils.radToDeg(2*Math.atan(.82/camera.aspect)));
      if (camera.fov!==fov) { camera.fov=fov; camera.updateProjectionMatrix(); }
    }
    pointer.update();
    renderer.render(scene,camera);
  });
}

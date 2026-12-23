import { THREE as T, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const get = id => document.getElementById(id);
const word = get('word'), next = get('next'), canvas = get('model');
const steps = [
  ['Set the type', 'Come, apprentice. Set Lux, the Latin word for light, or choose a word of your own. One metal letter at a time.'],
  ['Ink the type', 'See how the letters face backwards? Take the leather ink ball and dab the raised faces evenly.'],
  ['Lay the sheet', 'Mind those inky fingers! Take a clean sheet by its edges and lay it squarely over the type.'],
  ['Run the bed in', 'Send the bed along the rails until the sheet rests beneath the platen, our heavy pressing board.'],
  ['Pull the bar', 'A steady pull now. Watch the great screw turn and drive the platen down upon the sheet.'],
  ['Release and roll out', 'Ease the bar back. When the platen lifts clear, draw the bed out towards you.'],
  ['Lift the proof', 'Take up the sheet by a corner. Which way will the letters face when you turn it over?'],
  ['Pull another copy', 'Read your proof aloud. Is every letter sound? Leave the type locked in place. We shall ink it afresh.']
];
// Keep a plain transcription in the input beside the blackletter impression.
const typeset = value => value.slice(0,1) + value.slice(1).toLowerCase();
const job = get('job'), leaf = get('leaf'), finish = get('finish');
const isPage = () => job.value === 'page';
const pageSteps = [
  ['Lock the forme', 'Two columns for our Latin Bible, apprentice. Lock the lines of type in the frame. Leave gaps for the painted initials.'],
  ['Ink both columns', 'Dab the leather ink ball down each column. Only the raised faces should take the black ink.'],
  ['Lay the sheet', 'Set the sheet squarely over the type. Keep the wide lower margin clean.'],
  ...steps.slice(3,6),
  ['Lift the proof', 'Lift the sheet by its edges. Look for the spaces we left for the rubricator.'],
  ['Print another sheet', 'Enlarge the proof. Where will the red headings and large initials go? The rubricator adds them by hand once the ink dries.']
];
let finished = false;
const imagePath = colored => '../../assets/images/lessons/bible-pathway/mainz-' + (colored ? 'finished' : 'proof') + '.png';
let stage = 0, copies = 0, frame;
const flat = get('flat');
let model;
try {
  model = buildPress();
} catch (error) {
  console.warn('Press running in text mode', error);
  flat.hidden = false;
  document.querySelector('.views').style.display = 'none';
}
function update() {
  const page = isPage();
  const [action, hint] = (page ? pageSteps : steps)[stage];
  get('practice').hidden = page;
  word.disabled = page || stage !== 0;
  leaf.hidden = finish.hidden = !page || stage !== 7;
  if (!leaf.hidden) {
    const img = leaf.querySelector('img');
    img.src = imagePath(finished);
    img.alt = finished ? 'Latin Bible leaf with red headings and red and blue initials' : 'Black impression with gaps for the rubricator';
    leaf.querySelector('figcaption').textContent = (finished ? 'Hand-finished leaf' : 'Press proof') + ' · Enlarge';
    finish.textContent = finished ? 'Compare black proof' : 'Add color by hand';
  }
  get('proof').classList.toggle('page', page);
  get('reset').textContent = page ? 'Start over' : 'New word';
  next.disabled = !page && !word.value;
  next.textContent = action;
  get('step').textContent = stage === 7 ? 'PROOF READY' : 'STEP ' + (stage + 1) + ' / 7';
  get('hint').textContent = finished ? 'The rubricator has filled the gaps. Compare the blue initial and red headings with the bare proof.' : hint;
  get('count').textContent = copies + (copies === 1 ? ' copy' : ' copies');
  for (const label of [get('proof'), flat.querySelector('strong')]) {
    label.textContent = page ? (finished ? 'Hand-finished leaf' : 'Biblia Latina · Mainz') : typeset(word.value) || '…';
    label.style.transform = !page && stage > 0 && stage < 7 ? 'scaleX(-1)' : '';
  }
  flat.querySelector('span').textContent = ['Empty frame','Locked type','Inked type','Sheet aligned','Bed under platen','Platen down','Bed returned','Printed sheet'][stage];
  model?.draw(stage);
}
word.oninput = () => {
  word.value = word.value.toUpperCase().replace(/[^A-Z]/g,'');
  update();
};
get('reset').onclick = () => {
  cancelAnimationFrame(frame);
  finished = false;
  stage = copies = 0;
  model?.view(0);
  update();
  if (!isPage()) word.select();
};
job.onchange = () => get('reset').click();
finish.onclick = () => {
  finished = !finished;
  update();
};
next.onclick = () => {
  if (next.disabled) return;
  next.disabled = word.disabled = true;
  finished = false;
  leaf.hidden = finish.hidden = true;
  model?.setWord(isPage() ? null : typeset(word.value));
  if (isPage() && stage === 0) model?.view(1);
  if (stage === 3 || stage === 6) model?.view(0);
  const start = performance.now();
  const duration = !model || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : [950,1700,800,1000,1000,1450,900,500][stage];
  function tick(now) {
    const t = duration ? Math.min(1, Math.max(0,(now-start)/duration)) : 1;
    if (t < 1) {
      model.draw(stage + t*t*(3-2*t));
      frame = requestAnimationFrame(tick);
    } else {
      stage = stage === 7 ? 1 : stage + 1;
      if (stage === 7) { copies++; if (isPage()) model?.view(3); }
      update();
    }
  }
  tick(start);
};
update();

function buildPress() {
  const {scene, camera, renderer, syncSize} = createScene(canvas,{THREE:T,alpha:true,fov:36});
  const controls = new OrbitControls(camera,canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI*.49;
  controls.minDistance = 2;
  controls.maxDistance = 16;
  // Keep the eye inside the room. Widen the lens for distant or narrow views.
  const eye = camera.clone();
  const offset = new T.Vector3();
  const render = () => {
    const target = controls.target;
    offset.subVectors(camera.position,target);
    const ratio = Math.max(1, Math.abs(offset.x)/9,
      offset.y/(7.1-target.y), offset.z/(8-target.z), -offset.z/(target.z+3.5));
    eye.copy(camera);
    eye.position.copy(offset).divideScalar(ratio).add(target);
    eye.fov = Math.min(104, 2*Math.atan(Math.tan(camera.fov*Math.PI/360)*ratio)*180/Math.PI);
    eye.updateProjectionMatrix();
    renderer.render(scene,eye);
  };
  controls.addEventListener('change',render);
  let currentView = 0;
  function view(i) {
    currentView = i;
    syncSize();
    const [x,y,z,ty,tz] = [[5,4,10,2.35,1.25],[0,5,1.6,1.6,2.8],[3,1.5,5,3.5,0],[0,1.95,2.48,2.96,2.8],[2,1.5,15,2.7,0]][i];
    controls.target.set(0,ty,tz);
    camera.position.set(x,y,z).multiplyScalar(Math.max(1,.97/camera.aspect)).add(controls.target);
    controls.update();
    render();
  }
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => view(+b.dataset.view));
  new ResizeObserver(() => view(currentView)).observe(canvas);
  scene.add(new T.HemisphereLight(0xfff4de,0xbc9b80,1.32));
  const sun = new T.DirectionalLight(0xffeccb,2.05);
  sun.position.set(-4,7,-5);
  if (renderer.shadowMap) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:24});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .018;
  }
  scene.add(sun);
  const fill = new T.DirectionalLight(0xfff2df,.82);
  fill.position.set(4,5,6);
  scene.add(fill);
  const mat = color => new T.MeshStandardMaterial({color});
  const oak = mat(0x96502a), dark = mat(0x542815), iron = mat(0x353331);
  const brass = mat(0xc79247), steel = mat(0x858986), ink = mat(0x181312);
  const group = (parent,x=0,y=0,z=0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x,y,z);
    return g;
  };
  function mesh(parent,geometry,material,x,y,z) {
    const m = new T.Mesh(geometry,material);
    parent.add(m);
    m.position.set(x,y,z);
    return m;
  }
  const cube = new T.BoxGeometry();
  function box(parent,m,x,y,z,w,h,d) {
    const b = mesh(parent,cube,m,x,y,z);
    b.scale.set(w,h,d);
    return b;
  }
  const rod = (p,m,x,y,z,r,h) => mesh(p,new T.CylinderGeometry(r,r,h,32),m,x,y,z);
  for (const s of [-1,1]) {
    box(scene,dark,s*1.43,.15,.45,.56,.3,3.2);
    box(scene,oak,s*1.43,2.45,0,.44,4.7,.55);
    box(scene,dark,s*.94,1.12,1.35,.32,.35,5.1);
    box(scene,brass,s*.94,1.31,1.35,.18,.04,5.1);
    box(scene,oak,s*.94,.55,3.52,.3,1.1,.35);
    for (const y of [.5,1.14,4.13,4.54]) {
      box(scene,iron,s*1.43,y,0,.47,.09,.58);
      rod(scene,brass,s*1.43,y,.3,.06,.06).rotation.x = Math.PI/2;
    }
  }
  box(scene,oak,0,4.34,0,3.65,.64,.7);
  box(scene,dark,0,.92,0,3.5,.32,.68);
  box(scene,oak,0,.86,3.52,2.26,.2,.34);
  rod(scene,brass,0,4.34,0,.35,.78);
  const screw = group(scene);
  rod(screw,dark,0,4.47,0,.19,2.15);
  const thread = Array.from({length:361},(_,i) => new T.Vector3(.2*Math.cos(i*.2),3.48+i/180,.2*Math.sin(i*.2)));
  mesh(screw,new T.TubeGeometry(new T.CatmullRomCurve3(thread),360,.036,6),oak,0,0,0);
  rod(screw,iron,0,3.31,0,.32,.39);
  rod(screw,oak,0,3.31,1.07,.075,2.6).rotation.x = Math.PI/2;
  rod(screw,brass,0,3.31,2.24,.1,.28).rotation.x = Math.PI/2;
  const platen = group(scene);
  rod(platen,iron,0,2.93,0,.16,.52);
  box(platen,dark,0,2.54,0,2.14,.32,1.67);
  box(platen,brass,0,2.39,0,2.16,.045,1.69);
  const bed = group(scene,0,1.33,2.8);
  box(bed,oak,0,.12,0,2.3,.24,1.93);
  box(bed,iron,0,.27,0,2.15,.06,1.55);
  const rails = [-1,1].map(s => box(bed,brass,0,.36,s*.27,2.07,.12,.08));
  const ball = group(bed);
  mesh(ball,new T.SphereGeometry(.27,32,20),ink,0,.17,0).scale.y=.65;
  rod(ball,oak,0,.39,0,.12,.28);
  rod(ball,dark,0,.55,0,.16,.08);
  const sheet = group(bed);
  box(sheet,mat(0xffefca),0,0,0,2.08,.018,1.39);
  const blocks = group(bed);
  // The same letter texture faces up on the type and down on the sheet.
  const glyphs = new Map();
  function glyph(letter) {
    if (!glyphs.has(letter)) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      ctx.font = '100px PressBlack, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'white';
      ctx.fillText(letter,64,94,116);
      glyphs.set(letter,new T.CanvasTexture(c));
    }
    return glyphs.get(letter);
  }
  // Refresh textures if the first word was set before the local font loaded.
  document.fonts?.load('100px PressBlack').then(() => {
    for (const [letter, texture] of glyphs) {
      const ctx = texture.image.getContext('2d');
      ctx.clearRect(0,0,128,128);
      ctx.fillText(letter,64,94,116);
      texture.needsUpdate = true;
    }
    render();
  }).catch(() => {}); // Georgia remains available offline.
  const plane = new T.PlaneGeometry();
  const printed = group(sheet);
  const faces = [];
  const loader = new T.TextureLoader();
  const pages = [false,true].map(color => {
    const map = loader.load(imagePath(color),render);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  });
  const pageInk = new T.MeshBasicMaterial({map:pages[0],transparent:true});
  const impression = mesh(printed,plane,pageInk,0,-.011,0);
  impression.rotation.x = Math.PI/2;
  impression.scale.set(-1.04,-1.5,1);
  // Each row maps to a strip of the photographed leaf, preserving its line breaks.
  const rows = Array.from({length:42},(_,i) => {
    const g = new T.PlaneGeometry();
    const uv = g.attributes.uv;
    for (let j=0;j<4;j++) uv.setY(j,1-(i+1-uv.getY(j))/42);
    const row = new T.Group();
    row.position.z = (i-20.5)*1.5/42;
    box(row,steel,0,.39,0,1.04,.18,1.5/42-.001);
    const face = mesh(row,g,new T.MeshBasicMaterial({map:pages[0],transparent:true}),0,.482,0);
    face.rotation.x = -Math.PI/2;
    face.scale.set(-1.04,1.5/42,1);
    return {row,face};
  });
  const wordMarks = group(printed);
  function setWord(value) {
    if (blocks.name === value) return;
    blocks.name = value;
    faces.splice(0).forEach(face => { if (face.geometry === plane) face.material.dispose(); });
    blocks.clear();
    wordMarks.clear();
    if (value === null) {
      rows.forEach(({row,face}) => { blocks.add(row); faces.push(face); });
      return;
    }
    const width = Math.min(.4,1.9/value.length);
    [...value].forEach((letter,i) => {
      const x = ((value.length-1)/2-i)*width;
      const block = group(blocks,x);
      box(block,steel,0,.39,0,width-.009,.18,.44);
      const material = new T.MeshBasicMaterial({map:glyph(letter),transparent:true});
      const face = mesh(block,plane,material,0,.482,0);
      face.rotation.x = -Math.PI/2;
      face.scale.set(-width,.38,1);
      faces.push(face);
      const mark = mesh(wordMarks,plane,material, x,-.011,0);
      mark.rotation.x = Math.PI/2;
      mark.scale.set(-width,-.38,1);
    });
  }
  function draw(t) {
    const ramp = (a,b) => T.MathUtils.clamp((t-a)/(b-a),0,1);
    const page = isPage();
    impression.visible = page;
    wordMarks.visible = !page;
    pageInk.map = pages[finished ? 1 : 0];
    sheet.children[0].scale.set(page ? 1.04 : 2.08,.018,page ? 1.5 : 1.39);
    rails.forEach((rail,i) => rail.position.z = (i ? 1 : -1)*(page ? .8 : .27));
    const pressure = ramp(4,5)-ramp(5,5.36);
    bed.position.z = 2.8*(1-ramp(3,4)+ramp(5.36,6));
    screw.rotation.y = -1.05+pressure*2.1;
    screw.position.y = platen.position.y = -.537*pressure;
    blocks.visible = t>0;
    blocks.children.forEach((b,i) => {
      b.position.y = (1-ramp(i*(page ? .017 : .07),(page ? .27 : .5)+i*(page ? .017 : .07)))*.95;
      faces[i].material.color.set(t>(page ? 1.04+i*.011 : 1.5+b.position.x*.42) ? 0x161411 : 0xffffff);
    });
    ball.visible = t>1 && t<2;
    ball.position.set(-.95+1.9*ramp(1.1,1.9),.48+.24*Math.abs(Math.cos((t-1)*Math.PI*5))+.55*(1-ramp(1,1.16)+ramp(1.84,2)),0);
    if (page) {
      const pass = ramp(1,2);
      ball.position.x = -.19+.42*ramp(1.44,1.56);
      ball.position.z = -.59+1.18*Math.sin(Math.PI*pass)**2;
    }
    sheet.visible = t>2;
    sheet.position.y = .54+.85*(1-ramp(2,3))-.049*pressure+1.09*ramp(6,7)+2*ramp(7,8);
    sheet.rotation.y = -Math.PI*ramp(6,7);
    sheet.rotation.x = -2.25*ramp(6,7);
    printed.visible = t>=5;
    render();
  }
  scene.traverse(obj => {
    if (obj.isMesh && !obj.material.transparent) obj.castShadow = obj.receiveShadow = true;
  });
  furnishShop(scene, render, cube, oak, dark);
  view(0);
  return {draw,view,setWord};
}

// Keep archive citations usable on school networks that block remote images.
for (const img of document.querySelectorAll('.plates img[src^="https:"]')) {
  const figure = img.closest('figure');
  const link = document.createElement('a');
  link.href = img.src;
  link.textContent = 'Open original scan ↗';
  figure.querySelector('.photo-credit').append(' · ',link);
  function unavailable() {
    const notice = document.createElement('p');
    notice.className = 'archive-fail';
    notice.textContent = 'Image unavailable here. Use the collection link below.';
    figure.removeAttribute('data-zoomable');
    img.replaceWith(notice);
  }
  img.addEventListener('error',unavailable,{once:true});
  if (img.complete && !img.naturalWidth) unavailable();
}

// A plausible Mainz workshop, not a measured reconstruction of Gutenberg's shop.
// Batch repeated joinery, floorboards and case dividers by material.
function furnishShop(scene, render, cube, oak, dark) {
  const load = new T.TextureLoader();
  const wood = load.load('../../assets/images/lessons/design3d-visuals/wood-base-color.webp', render);
  wood.colorSpace = T.SRGBColorSpace;
  oak.map = dark.map = wood;
  oak.color.set(0xe6a56d);
  dark.color.set(0x986038);
  let seed = 1455;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const plaster = new Uint8Array(256*256*4);
  for (let i=0;i<256*256;i++) {
    const x=i%256, y=i>>8;
    const v=221+random()*23+6*Math.sin(x*.074)*Math.sin(y*.098)+4*Math.cos((x+y)*.049);
    plaster.set([v,v-6,v-17,255],i*4);
  }
  const lime = new T.DataTexture(plaster,256,256);
  lime.wrapS = lime.wrapT = T.RepeatWrapping;
  lime.repeat.set(4,2);
  lime.magFilter = T.LinearFilter;
  lime.needsUpdate = true;
  const materials = {
    oak:new T.MeshStandardMaterial({map:wood,roughness:.92}),
    wall:new T.MeshStandardMaterial({map:lime}),
    plain:new T.MeshStandardMaterial(),
    glass:new T.MeshBasicMaterial()
  };
  const batches = new Map();
  const part = new T.Object3D();
  function add(kind,color,x,y,z,w,h,d,rz=0,ry=0,rx=0) {
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(rx,ry,rz,'YXZ');
    part.updateMatrix();
    if (!batches.has(kind)) batches.set(kind,[]);
    batches.get(kind).push([part.matrix.clone(),new T.Color(color)]);
  }
  const timber = (color,...args) => add('oak',color,...args);
  const beam=0x805437, trim=0x573a2b, honey=0xc1915e;
  const plain=(color,...args)=>add('plain',color,...args);
  scene.background = new T.Color(0xb49a76);
  add('wall',0xd4ba90,0,4,-7.1,20,8,.2);
  add('wall',0xbfaa89,0,4,11.1,20,8,.2);
  for (const sign of [-1,1]) {
    add('wall',0xcbb18b,sign*10.1,4,2,.2,8,18);
    for (let z=-7;z<=11;z+=3) timber(beam,sign*9.86,4,z,.32,8,.34);
    for (const y of [.35,2.1,7.3]) timber(trim,sign*9.85,y,2,.34,.28,18);
  }
  for (const z of [-6.88,10.88]) {
    for (const x of [-9.8,-6,-2,2,6,9.8]) timber(beam,x,4,z,.34,8,.34);
    for (const y of [.35,2.1,7.3]) timber(beam,0,y,z,20,.29,.33);
    for (const x of [-8,0,8]) timber(beam,x,5.3,z,4.8,.26,.23,x>0?-.87:.87);
  }
  for (let i=0;i<32;i++) {
    const x=-10+(i+.5)*.625, joint=-4+random()*12;
    for (const [a,b] of [[-7,joint],[joint,11]]) {
      const tint = new T.Color(0x996b47).multiplyScalar(.67+random()*.43);
      timber(tint,x,-.064,(a+b)/2,b-a-.014,.12,.615,0,Math.PI/2);
    }
  }
  plain(0x31221a,0,-.15,2,20,.1,18);
  timber(trim,0,8.1,2,20,.24,18);
  for(let z=-6;z<11;z+=3) timber(beam,0,7.67,z,20,.62,.38);
  // Leaded lights, deep sills and narrow mullions.
  for (const [x,z] of [[-4,-6.76],[4,-6.76],[4,10.76]]) {
    const front = z<0 ? 1 : -1;
    for(let i=0;i<6;i++) for(let j=0;j<8;j++) {
      const tint = new T.Color(j<2?0xb6b59a:0xfff2cc).multiplyScalar(.76+.24*random());
      add('glass',tint,x+(i-2.5)*.49,4.67+(j-3.5)*.49,z,.464,.468,.055);
    }
    for(const dx of [-1.53,0,1.53]) timber(beam,x+dx,4.67,z+front*.07,.15,4.21,.19);
    for(const y of [2.64,4.67,6.7]) timber(beam,x,y,z+front*.08,3.2,.14,.22);
    timber(honey,x,2.54,z+front*.16,3.6,.16,.62);
    const light = new T.PointLight(0xffe5b0,15,10,1.65);
    light.position.set(x,4.6,z+front*1.2);
    scene.add(light);
  }
  // Inclined type case on a trestle, stock of paper and a bench for gathering sheets.
  for (const [x,z] of [[-4.35,-4.75],[4.45,-4.75],[-4,9.35]]) {
    timber(honey,x,1.86,z,5.4,.19,1.86);
    for(const s of [-1,1]) {
      for(const side of [-1,1]) add('oak',beam,x+s*2,.93,z+side*.55,.22,1.96,.22,0,0,-side*.23);
      timber(beam,x+s*2,1.66,z,.31,.2,1.82);
    }
    timber(beam,x,.67,z,4.3,.19,.18);
    for(let i=0;i<9;i++) add('plain',i%2?0xe1c99d:0xffedc7,x+1.76,1.98+i*.046,z,.95,.044,1.39,0,random()*.09);
    if (x<0 && z<0) {
      const cx=x-.66;
      add('oak',trim,cx,2.19,z,3.12,.13,1.58,0,0,.25);
      for(let i=-6;i<=6;i++) add('oak',honey,cx+i*.25,2.31,z,.04,.16,1.58,0,0,.25);
      for(let i=-3;i<=3;i++) timber(honey,cx,2.31-i*.063,z+i*.248,3.08,.16,.036);
      for(let i=0;i<72;i++) {
        const row=Math.floor(i/12)-2.5;
        plain(0x625e51,cx+(i%12-5.5)*.25,2.29-row*.063,z+row*.248,.175,.09,.09+random()*.1);
      }
    } else {
      for(let i=0;i<5;i++) timber(i%2?0x77402a:0x543025,x-.94,2.04+i*.18,z,1.15,.17,1.42,0,i*.05);
    }
  }
  for(let i=0;i<9;i++) timber(beam,-4+(i-4)*.36,2.75,10.59,.35,5.5,.16);
  for(const y of [1,4.4]) plain(0x34312a,-4,y,10.46,3.2,.12,.12);
  for(const [kind,items] of batches) {
    const batch = new T.InstancedMesh(cube,materials[kind],items.length);
    items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color);});
    batch.receiveShadow = kind!=='glass';
    scene.add(batch);
  }
  // Soft contact shadows stay visible even on devices without shadow maps.
  const alpha = new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const r=((i%64-31.5)/32)**2+(((i>>6)-31.5)/32)**2;
    alpha[i*4+3]=Math.round(174*Math.max(0,1-r)**2);
  }
  const shade = new T.DataTexture(alpha,64,64);
  shade.magFilter=T.LinearFilter;
  shade.needsUpdate=true;
  const shadow = new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  const plane = new T.PlaneGeometry();
  for(const [x,z,w,d] of [[0,1,7,8],[-4.35,-4.75,8,4],[4.45,-4.75,8,4],[-4,9.35,8,4],[-1.43,.45,1.6,5],[1.43,.45,1.6,5]]) {
    const patch = new T.Mesh(plane,shadow);
    patch.rotation.x=-Math.PI/2;
    patch.scale.set(w,d,1);
    patch.position.set(x,.002,z);
    scene.add(patch);
  }
}

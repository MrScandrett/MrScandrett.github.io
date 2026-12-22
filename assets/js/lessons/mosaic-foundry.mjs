import { THREE } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const {Foundry,WIDTH,HEIGHT,WORLDS,MATERIALS}=window.MosaicFoundry;
const game=new Foundry(), $=s=>document.querySelector(s);
const canvas=$('#mf-canvas'), primary=$('#mf-primary'), fallback=$('#mf-fallback'), workshop=primary.closest('[data-creation-app]');
const worldIds=['emerald','oceanic','sakura','topaz','cosmos','cathedral'];
const looks=[
 {bg:0x071f21,light:0x8bffd0,stone:0x1d6252,motif:'crystal'},
 {bg:0x061f35,light:0x61dbe9,stone:0x135c77,motif:'bubble'},
 {bg:0x302036,light:0xffb2ca,stone:0x794b68,motif:'petal'},
 {bg:0x2b1b0e,light:0xffc26f,stone:0x86552d,motif:'honey'},
 {bg:0x10142e,light:0x9bbfff,stone:0x344374,motif:'planet'},
 {bg:0x251f37,light:0xefd59a,stone:0x52496e,motif:'glass'}
];
const colors=[null,0x94e6b2,0xffc77e,0x9fc8ff], signs=['','◆','⬡','●'];
let rig,board,ornaments,tiles=[],materials=[],gemGeos,stoneMat,keyLight,fillLight,activeGroup,activePiece,activeCells,ghostGroup,ghostGeo,ghostMat,linksGeo,linksMat,clearGroup,clearGeo,clearMat;
let seenClear=null,clearTime=0;
const target=new THREE.Vector3();
let world=-1,dirty=true,lastStep=-1,groundedAt=-1,groundedMoves=0,clockMode=$('#mf-pace').value,inTransition=false,mode='ready',lastTime=0;
const LOCK_MS=420, MAX_GROUND_MOVES=6;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function motionAllowed(){
 if(reduced.matches||document.documentElement.hasAttribute('data-classroom-presentation')||document.documentElement.hasAttribute('data-classroom-board'))return false;
 try{return localStorage.getItem('classroomos-reduced-motion')!=='on';}catch{return true;}
}
const controls=[...document.querySelectorAll('[data-mf-action]')];
const displayCells=Array.from({length:WIDTH*HEIGHT},()=>{const node=document.createElement('span');fallback.appendChild(node);return node;});
const previewCells=Array.from({length:25},()=>{const cell=document.createElement('span');$('#mf-next').append(cell);return cell;});
const xyz=(x,y,z=0)=>[x-(WIDTH-1)/2,(HEIGHT-1)/2-y,z];
function initialize3D(){
 rig=createScene(canvas,{THREE,fov:38,near:.1,far:90,maxDpr:1.65,alpha:true,clearColor:0x000000,clearAlpha:0});
 const {scene,camera,renderer}=rig;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 scene.add(new THREE.HemisphereLight(0xf4ffff,0x26313f,2.4));
 keyLight=new THREE.DirectionalLight(0xffffff,3.4);keyLight.position.set(-5,8,9);scene.add(keyLight);
 fillLight=new THREE.PointLight(0xffffff,80,30,2);fillLight.position.set(6,2,3);scene.add(fillLight);
 board=new THREE.Group();scene.add(board);
 stoneMat=new THREE.MeshStandardMaterial({color:0x17564b,roughness:.45,metalness:.25,transparent:true,opacity:.62,depthWrite:false});
 const slab=new THREE.Mesh(new THREE.BoxGeometry(WIDTH+.4,HEIGHT+.4,.28),stoneMat);slab.position.z=-.32;board.add(slab);
 const rimMat=new THREE.MeshStandardMaterial({color:0xc3dbd5,roughness:.25,metalness:.55});
 for(const [x,y,w,h] of [[0,HEIGHT/2+.2,WIDTH+.44,.075],[0,-HEIGHT/2-.2,WIDTH+.44,.075],[-WIDTH/2-.2,0,.075,HEIGHT+.44],[WIDTH/2+.2,0,.075,HEIGHT+.44]]){
  const rim=new THREE.Mesh(new THREE.BoxGeometry(w,h,.18),rimMat);rim.position.z=-.06;rim.position.x=x;rim.position.y=y;board.add(rim);
 }
 const wellMat=new THREE.MeshStandardMaterial({color:0x102329,roughness:.86,transparent:true,opacity:.68,depthWrite:false});
 const wellGeo=new THREE.CylinderGeometry(.415,.39,.13,6);
 gemGeos=[null,new THREE.OctahedronGeometry(.45),new THREE.CylinderGeometry(.40,.43,.32,6),new THREE.SphereGeometry(.39,20,14)];
 materials=colors.map((color,i)=>i===0?null:new THREE.MeshStandardMaterial({color,roughness:.24,metalness:.22,emissive:color,emissiveIntensity:.15}));
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const well=new THREE.Mesh(wellGeo,wellMat);well.rotation.x=Math.PI/2;well.position.set(...xyz(x,y,-.06));board.add(well);
  const group=new THREE.Group();group.position.set(...xyz(x,y,.23));board.add(group);
  const shapes=[null,...gemGeos.slice(1).map((geo,i)=>{const mesh=new THREE.Mesh(geo,materials[i+1]);if(i===1)mesh.rotation.x=Math.PI/2;group.add(mesh);mesh.visible=false;return mesh;})];
  tiles.push(shapes);
 }
 activeGroup=new THREE.Group();scene.add(activeGroup);
 ghostGroup=new THREE.Group();scene.add(ghostGroup);
 ghostGeo=new THREE.RingGeometry(.34,.40,6);
 ghostMat=new THREE.MeshBasicMaterial({color:0xd4ffed,transparent:true,opacity:.58,side:THREE.DoubleSide,depthWrite:false});
 linksGeo=new THREE.BoxGeometry(.73,.16,.11);
 linksMat=new THREE.MeshStandardMaterial({color:0x9dd8c5,metalness:.38,roughness:.4,transparent:true,opacity:.75});
 clearGroup=new THREE.Group();scene.add(clearGroup);
 clearGeo=new THREE.PlaneGeometry(WIDTH+.18,.7);
 clearMat=new THREE.MeshBasicMaterial({color:0xb9ffee,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
 clearGroup.visible=false;
 ornaments=new THREE.Group();scene.add(ornaments);
 camera.position.set(0,.3,20);camera.lookAt(0,0,0);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showFallback();});
 canvas.addEventListener('webglcontextrestored',()=>{canvas.hidden=false;fallback.hidden=true;dirty=true;});
}
function showFallback(){canvas.hidden=true;fallback.hidden=false;}
function fitCamera(){
 if(!rig)return;
 rig.syncSize();
 // Fit actual board geometry in both axes, with a modest safe margin.
 const aspect=Math.max(.1,rig.camera.aspect), tan=Math.tan(THREE.MathUtils.degToRad(rig.camera.fov*.5));
 const z=Math.max((HEIGHT+.88)/(2*tan),(WIDTH+1.0)/(2*tan*aspect));
 rig.camera.position.set(0,.25,z);rig.camera.lookAt(0,0,0);
}
function disposeOrnaments(){
 if(!ornaments)return;
 for(const mesh of [...ornaments.children]){ornaments.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
}
function buildWorld(index){
 const look=looks[index],theme=window.ClassroomOSThemeRegistry?.get(worldIds[index]);
 primary.style.setProperty('--world','#'+look.bg.toString(16).padStart(6,'0'));
 primary.style.setProperty('--world-accent','#'+look.light.toString(16).padStart(6,'0'));
 primary.dataset.world=worldIds[index];
 window.ClassroomOSThemeLighting?.setTemporaryTheme(worldIds[index],{transition:false});
 $('#mf-world-name').textContent=theme?.label||WORLDS[index];
 $('#mf-world-index').textContent=String(index+1).padStart(2,'0');
 if(!rig)return;
 rig.scene.background=null;rig.scene.fog=new THREE.FogExp2(look.bg,.013);
 stoneMat.color.setHex(look.stone);keyLight.color.setHex(look.light);fillLight.color.setHex(look.light);ghostMat.color.setHex(look.light);clearMat.color.setHex(look.light);clearGroup.visible=false;
 disposeOrnaments();
 // A handful of translucent accents, rather than an opaque second background.
 for(let i=0;i<12;i++){
  const dir=i%2?1:-1,x=dir*(WIDTH/2+1.1+((i*13)%20)/7),y=-HEIGHT/2+((i*23)%100)/100*HEIGHT,z=-2-((i*11)%20)/5;
  let geo;
  if(look.motif==='crystal')geo=new THREE.OctahedronGeometry(.3+(i%3)*.15);
  else if(look.motif==='bubble')geo=new THREE.SphereGeometry(.12+(i%5)*.085,12,8);
  else if(look.motif==='petal')geo=new THREE.SphereGeometry(.25,12,8);
  else if(look.motif==='honey')geo=new THREE.TorusGeometry(.36,.05,6,6);
  else if(look.motif==='planet')geo=i%7===0?new THREE.SphereGeometry(.55,20,12):new THREE.OctahedronGeometry(.07+(i%3)*.04);
  else geo=new THREE.BoxGeometry(.18,.65,.06);
  const mat=new THREE.MeshStandardMaterial({color:look.light,roughness:.42,metalness:.2,emissive:look.light,emissiveIntensity:.17,transparent:true,opacity:.38,depthWrite:false});
  const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.rotation.set(i*.31,i*.17,i*.12);
  if(look.motif==='petal')mesh.scale.set(1,.45,.24);
  ornaments.add(mesh);
 }
}
function syncActive(){
 if(!rig)return;
 const p=game.piece,visible=game.state==='playing'&&mode!=='ready'&&p;
 activeGroup.visible=!!visible;
 if(!visible){activePiece=null;ghostGroup.visible=false;return;}
 const newPiece=activePiece!==p;
 if(newPiece||activeCells!==p.cells){
  for(const child of activeGroup.children){if(child.userData.plate){child.geometry.dispose();child.material.dispose();}}
  activeGroup.clear();ghostGroup.clear();activePiece=p;activeCells=p.cells;
  for(const [dx,dy] of p.cells){
   const mesh=new THREE.Mesh(gemGeos[p.material],materials[p.material]);if(p.material===2)mesh.rotation.x=Math.PI/2;
   mesh.position.set(dx,-dy,0);activeGroup.add(mesh);
   // A small luminous mounting plate distinguishes the live mold from settled gems.
   const plate=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.055,6),new THREE.MeshBasicMaterial({color:colors[p.material],transparent:true,opacity:.36,depthWrite:false}));
   plate.userData.plate=true;plate.rotation.x=Math.PI/2;plate.position.set(dx,-dy,-.18);activeGroup.add(plate);
   const marker=new THREE.Mesh(ghostGeo,ghostMat);marker.position.set(dx,-dy,0);ghostGroup.add(marker);
   for(const [offX,offY] of [[1,0],[0,1]]){
    if(!p.cells.some(([x,y])=>x===dx+offX&&y===dy+offY))continue;
    const link=new THREE.Mesh(linksGeo,linksMat);link.position.set(dx+offX*.5,-dy-offY*.5,-.16);if(offY)link.rotation.z=Math.PI/2;activeGroup.add(link);
   }
  }
 }
 const distance=game.dropDistance();
 ghostGroup.visible=distance>0&&mode==='playing';
 ghostGroup.position.set(...xyz(p.x,p.y+distance,.13));
 linksMat.color.setHex(colors[p.material]);
 target.set(...xyz(p.x,p.y,.27));
 if(newPiece||!motionAllowed()||inTransition)activeGroup.position.copy(target);
}
function display(){
 if(world!==game.level){world=game.level;buildWorld(world);lastStep=-1;groundedAt=-1;groundedMoves=0;}
 const fixed=game.board.flat(),values=fixed.slice(),active=new Set(),ghost=new Set();
 if(game.state==='playing'&&game.piece&&mode==='playing'&&game.dropDistance()>0){
  const distance=game.dropDistance();
  for(const [dx,dy] of game.piece.cells)ghost.add((game.piece.y+dy+distance)*WIDTH+game.piece.x+dx);
 }
 if(rig&&game.lastClear!==seenClear){
  seenClear=game.lastClear;clearGroup.clear();clearGroup.visible=!!seenClear&&motionAllowed();
  if(clearGroup.visible){for(const y of seenClear.rows){const band=new THREE.Mesh(clearGeo,clearMat);band.position.set(0,(HEIGHT-1)/2-y,.65);clearGroup.add(band);}clearTime=performance.now();clearMat.opacity=.25;}
 }
 if(game.state==='playing'&&game.piece&&mode!=='ready')game.piece.cells.forEach(([dx,dy])=>{
  const i=(game.piece.y+dy)*WIDTH+game.piece.x+dx;values[i]=game.piece.material;active.add(i);
 });
 values.forEach((value,i)=>{
  if(rig)tiles[i].slice(1).forEach((m,j)=>{m.visible=fixed[i]===j+1;});
  displayCells[i].className=(value?'m'+value:'')+(active.has(i)?' active':'')+(ghost.has(i)&&!value?' ghost':'');displayCells[i].textContent=signs[value];
 });
 syncActive();
 fallback.setAttribute('aria-label',values.reduce((rows,m,i)=>{if(i%WIDTH===0)rows.push([]);rows.at(-1).push((active.has(i)?'active ':'')+(m?MATERIALS[m]:'empty'));return rows;},[]).map(r=>r.join(', ')).join('; '));
 $('#mf-level').textContent=(game.level+1)+' / '+WORLDS.length;$('#mf-score').textContent=game.score;
 $('#mf-lines').textContent=game.lines+' / '+game.target;$('#mf-turns').textContent=game.turns;
 $('#mf-progress').max=game.target;$('#mf-progress').value=game.lines;
 $('#mf-event').textContent=mode==='ready'?'Fill a complete row to score.':game.event;
 $('#mf-material').textContent=game.state==='playing'&&game.piece?'Active: '+game.piece.name:'Workshop complete';
 $('#mf-material').dataset.material=game.state==='playing'&&game.piece?game.piece.material:0;
 const next=game.nextMold,preview=new Set(next?.cells.map(([x,y])=>y*5+x)||[]),previewGrid=$('#mf-next');
 const width=next?Math.max(...next.cells.map(c=>c[0]))+1:1;
 const height=next?Math.max(...next.cells.map(c=>c[1]))+1:1;
 previewGrid.style.setProperty('--preview-cols',width);
 previewGrid.style.setProperty('--preview-rows',height);previewGrid.toggleAttribute('data-wide',width>3);
 previewCells.forEach((cell,i)=>{
  const value=preview.has(i)?next.material:0;
  cell.className=value?'m'+value:'';cell.hidden=!value;cell.textContent='';
  cell.style.gridArea=(Math.floor(i/5)+1)+' / '+(i%5+1);
 });
 $('#mf-next-material').textContent=next?next.name:'—';
 $('#mf-next-material').dataset.material=next?.material||0;
 $('#mf-next').setAttribute('aria-label',next?'Incoming '+MATERIALS[next.material]+' '+next.name+' mold with '+next.cells.length+' gems':'No incoming mold');
 [...$('#mf-worlds').children].forEach((el,i)=>{el.toggleAttribute('data-done',i<game.level||game.state==='won');if(i===game.level)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
 controls.forEach(b=>{if(b.dataset.mfAction!=='reset'&&b.dataset.mfAction!=='pause')b.disabled=mode!=='playing'||game.state!=='playing';});
 dirty=true;
 if(rig&&!canvas.hidden){fitCamera();rig.renderer.render(rig.scene,rig.camera);}
}
function setMode(next){
 mode=next;primary.dataset.state=next;lastStep=-1;groundedAt=-1;groundedMoves=0;
 $('#mf-state-label').textContent=({ready:'Ready to play',playing:'In play',paused:'Paused',lost:'Journey ended',won:'Journey complete'})[next]||next;
 const splash=$('#mf-splash'),start=$('#mf-start'),title=$('#mf-splash-title'),copy=$('#mf-splash-copy');
 splash.hidden=next==='playing';
 if(next==='ready'){title.replaceChildren(document.createTextNode('Mosaic'),document.createElement('br'),document.createTextNode(' Foundry'));copy.textContent='Complete rows of gems. Journey through six living worlds.';start.textContent='[ Press Start ]';}
 if(next==='paused'){title.textContent='Paused';copy.textContent='Take a breath. Your workshop is waiting.';start.textContent='[ Resume ]';}
 if(next==='lost'||next==='won'){title.textContent=next==='won'?'Journey complete':'Workshop closed';copy.textContent=game.event+' · Score '+game.score;start.textContent='[ Play again ]';}
 const pause=$('[data-mf-action="pause"]');pause.textContent=next==='paused'?'▶':'Ⅱ';pause.setAttribute('aria-label',next==='paused'?'Resume game':'Pause game');pause.disabled=next!=='playing'&&next!=='paused';pause.title=next==='paused'?'Resume (P)':'Pause (P)';
}
function focusBoard(){(canvas.hidden?fallback:canvas).focus({preventScroll:true});}
function startPlay(){
 if(inTransition)return;
 if(mode==='lost'||mode==='won'){game.reset();}
 setMode('playing');updateDisplay();focusBoard();
}
function updateDisplay(){
 if(game.state!=='playing'&&mode==='playing'){setMode(game.state);$('#mf-start').focus({preventScroll:true});}
 if(world<0||world===game.level||!motionAllowed()||typeof document.startViewTransition!=='function'){display();return;}
 inTransition=true;document.documentElement.classList.add('mf-crossfade');
 try{
  const transition=document.startViewTransition(()=>display());
  transition.ready.catch(()=>{});
  transition.finished.catch(()=>{}).finally(()=>{inTransition=false;lastStep=-1;groundedAt=-1;document.documentElement.classList.remove('mf-crossfade');});
 }catch{display();inTransition=false;document.documentElement.classList.remove('mf-crossfade');}
}
function action(name){
 if(inTransition)return;
 if(name==='reset'){game.reset();setMode('ready');updateDisplay();$('#mf-start').focus({preventScroll:true});return;}
 if(name==='pause'){
  if(mode==='playing'){setMode('paused');display();$('#mf-start').focus({preventScroll:true});}
  else if(mode==='paused')startPlay();return;
 }
 if(mode!=='playing'||game.state!=='playing')return;
 const before=game.piece;let moved=false;
 if(name==='left')moved=game.move(-1);
 else if(name==='right')moved=game.move(1);
 else if(name==='rotate')moved=game.rotate();
 else if(name==='step'){
  if(clockMode==='manual'||game.canDescend()){game.step();lastStep=-1;moved=true;}
 }else if(name==='fire'){game.fire();lastStep=-1;moved=true;}
 if(game.piece!==before){groundedAt=-1;groundedMoves=0;}
 else if(moved&&groundedAt>=0&&groundedMoves<MAX_GROUND_MOVES){groundedAt=-1;groundedMoves++;}
 if(!game.canDescend()&&groundedAt<0&&game.state==='playing')groundedAt=lastTime;
 updateDisplay();
}
$('#mf-start').addEventListener('click',startPlay);
controls.forEach(b=>b.addEventListener('click',()=>{action(b.dataset.mfAction);if(mode==='playing')focusBoard();}));
$('#mf-pace').addEventListener('change',e=>{clockMode=e.target.value;lastStep=-1;groundedAt=-1;});
const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'rotate',w:'rotate',ArrowDown:'step',s:'step',' ':'fire',p:'pause',Escape:'pause'};
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;
 const focus=document.activeElement;
 if(focus?.matches('select,input,textarea,[contenteditable=true]'))return;
 const key=e.key.length===1?e.key.toLowerCase():e.key;
 // Do not capture keyboard shortcuts while the student is reading below the game.
 const within=primary.contains(focus)||workshop.contains(focus)&&focus?.matches('.creation-app-fullscreen')||focus===document.body&&primary.getBoundingClientRect().bottom>0&&primary.getBoundingClientRect().top<innerHeight;
 if(!within)return;
 if((key==='Enter'||key===' ')&&focus?.matches('button,[role=button]')&&focus!==$('#mf-start'))return;
 if(mode!=='playing'&&(key==='Enter'||key===' ')&&!e.repeat){e.preventDefault();startPlay();return;}
 const name=keyMap[key];if(!name)return;
 if(mode!=='playing'&&name!=='pause')return;
 e.preventDefault();
 if(e.repeat&&['rotate','fire','pause'].includes(name))return;
 action(name);
});
// Touch controls repeat while held. Ordinary click remains a single action.
let holdTimer,holdInterval,heldButton;
function clearHold(){clearTimeout(holdTimer);clearInterval(holdInterval);heldButton=null;}
for(const b of controls.filter(b=>['left','right','step'].includes(b.dataset.mfAction))){
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;clearHold();heldButton=b;holdTimer=setTimeout(()=>{if(heldButton===b){action(b.dataset.mfAction);holdInterval=setInterval(()=>action(b.dataset.mfAction),95);}},260);});
 for(const event of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(event,clearHold);
}
window.addEventListener('pointerup',clearHold);
// Direct touch gestures remain optional; large buttons work without gestures.
for(const surface of [canvas,fallback]){
 let gesture=null;
 surface.addEventListener('pointerdown',e=>{
  if(mode!=='playing'||e.pointerType==='mouse'||!e.isPrimary)return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,used:false,mold:game.piece};
  surface.setPointerCapture?.(e.pointerId);e.preventDefault();
 });
 surface.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId||mode!=='playing')return;
  if(gesture.mold!==game.piece){gesture=null;return;}
  const threshold=Math.max(15,Math.min(32,surface.getBoundingClientRect().height/(HEIGHT+2)*.75));
  let dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.abs(dx)>=threshold&&Math.abs(dx)>=Math.abs(dy)){
   const shift=Math.min(5,Math.floor(Math.abs(dx)/threshold)),sign=Math.sign(dx);
   for(let i=0;i<shift;i++)action(sign<0?'left':'right');
   gesture.x+=sign*shift*threshold;gesture.y=e.clientY;gesture.used=true;
  }else if(dy>=threshold){
   const steps=Math.min(5,Math.floor(dy/threshold));
   for(let i=0;i<steps&&gesture.mold===game.piece;i++)action('step');
   gesture.y+=steps*threshold;gesture.x=e.clientX;gesture.used=true;
  }else if(dy<=-threshold){gesture.used=true;gesture.y=e.clientY;}
 });
 surface.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  if(!gesture.used&&gesture.mold===game.piece&&mode==='playing')action('rotate');
  gesture=null;focusBoard();
 });
 for(const event of ['pointercancel','lostpointercapture'])surface.addEventListener(event,()=>{gesture=null;});
}

document.addEventListener('visibilitychange',()=>{clearHold();lastStep=-1;if(document.hidden&&mode==='playing'){setMode('paused');display();}});
// Standard gamepad mapping: d-pad/stick, A to rotate, B to drop, Start to pause/start.
let padId=null,padEdges={},padRepeat={};
function pollPad(t){
 if(!navigator.getGamepads)return;
 let pad;
 try{pad=Array.from(navigator.getGamepads()).find(p=>p&&p.connected);}catch{return;}
 if(!pad){if(padId!==null){padId=null;padEdges={};padRepeat={};$('#mf-gamepad').hidden=true;}return;}
 if(pad.index!==padId){padId=pad.index;padEdges={};padRepeat={};$('#mf-gamepad').hidden=false;}
 const btn=i=>!!pad.buttons[i]?.pressed,axis=i=>pad.axes[i]||0;
 const level={left:btn(14)||axis(0)<-.55,right:btn(15)||axis(0)>.55,step:btn(13)||axis(1)>.55,rotate:btn(0)||btn(12)||axis(1)<-.65,fire:btn(1)||btn(2),pause:btn(9)};
 for(const [name,pressed] of Object.entries(level)){
  if(pressed&&!padEdges[name]){
   if(mode!=='playing'&&(name==='pause'||name==='rotate'))startPlay();else action(name);
   padRepeat[name]=t+260;
  }else if(pressed&&['left','right','step'].includes(name)&&t>=padRepeat[name]){action(name);padRepeat[name]=t+95;}
  padEdges[name]=pressed;
 }
}
window.addEventListener('gamepaddisconnected',()=>{$('#mf-gamepad').hidden=true;});
// Native fullscreen normally hides the page's canvas. Bring the original live
// ClassroomOS background into the workspace, then restore it on exit.
let bgHome=null,bgNext=null,movedBg=null;
function syncBackground(){
 const expanded=document.fullscreenElement===workshop||workshop.classList.contains('creation-app-expanded');
 const bg=document.getElementById('site-canvas-bg')||document.getElementById('hero-canvas');
 if(expanded&&bg&&!workshop.contains(bg)){movedBg=bg;bgHome=bg.parentNode;bgNext=bg.nextSibling;workshop.prepend(bg);}
 else if(!expanded&&movedBg){if(bgHome?.isConnected)bgHome.insertBefore(movedBg,bgNext?.parentNode===bgHome?bgNext:null);movedBg=null;}
 dirty=true;
}
document.addEventListener('fullscreenchange',syncBackground);
window.addEventListener('classroomos:canvasready',syncBackground);
new MutationObserver(syncBackground).observe(workshop,{attributes:true,attributeFilter:['class']});
try{initialize3D();}catch(error){console.warn('Mosaic Foundry uses 2D fallback:',error);rig=null;showFallback();}
setMode('ready');display();
const raf=window.SimKit.raf(primary);
function frame(t){
 const dt=Math.min(60,Math.max(0,t-lastTime));lastTime=t;
 pollPad(t);
 if(!inTransition&&mode==='playing'&&clockMode!=='manual'&&game.state==='playing'){
  if(lastStep<0)lastStep=t;
  if(game.canDescend()){
   groundedAt=-1;groundedMoves=0;
   const interval=Math.max(220,Number(clockMode)*Math.pow(.84,game.level));
   if(t-lastStep>=interval){lastStep=t;game.step();updateDisplay();}
  }else{
   if(groundedAt<0)groundedAt=t;
   if(t-groundedAt>=LOCK_MS){game.lock();groundedAt=-1;groundedMoves=0;lastStep=t;updateDisplay();}
  }
 }
 if(rig&&!canvas.hidden){
  if(clearGroup.visible){const elapsed=performance.now()-clearTime;clearMat.opacity=.25*Math.max(0,1-elapsed/330);if(elapsed>=330)clearGroup.visible=false;dirty=true;}
  const resized=rig.syncSize();if(resized)fitCamera();
  if(activeGroup.visible&&activeGroup.position.distanceToSquared(target)>.00004){
   if(motionAllowed())activeGroup.position.lerp(target,1-Math.exp(-dt/42));else activeGroup.position.copy(target);
   dirty=true;
  }
  if(motionAllowed()&&ornaments){ornaments.rotation.z=Math.sin(t*.0001)*.012;dirty=true;}
  if(resized||dirty){rig.renderer.render(rig.scene,rig.camera);dirty=false;}
 }
 raf(frame);
}
raf(frame);

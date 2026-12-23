import { buildDesign, disposeDesign, snapshotDesign, toPrintSpace } from './geometry.mjs';
import { humanoidLayout } from './humanoid.mjs';
import { writeBinaryStl } from '../fab-io.mjs';

const HEAD_PARTS = new Set([
 'Head','Sculpted mascot head','Block head','Sculpted block nose','Eye','Iris','Pupil','Catchlight',
 'Upper eyelid rim','Expressive brow','Mouth','Smile','Sculpted ear','Inset ear cartilage',
 'Angular ear','Layered hair cap','Angular fringe','Head shell seam','Head hinge','Dynamic hair lock'
]);
const SKINNED_PARTS = new Set([
 'Humanoid template','Continuous mascot body','Continuous bushy tail','Tailored jacket silhouette',
 'Block torso','Stick torso','Upper arm','Forearm','Contoured upper arm','Tapered forearm',
 'Thigh','Shin','Shaped thigh','Calf and ankle','Exposed torso cable'
]);
const CHEST_PARTS = new Set([
 'Contoured breastplate','Raised back collar','Chest badge','Badge inset','Collar',
 'Jacket fastener','Chest control module','Module indicator','Backpack','Backpack flap',
 'Harness strap','Folded lapel','Raised jacket pocket','Pocket flap','Neck'
]);
const SPINE_PARTS = new Set(['Overlapping abdominal armor']);
const HIPS_PARTS = new Set(['Belt buckle','Waistband','Hip','Hip socket']);
// Explicit mesh userData.bind takes precedence; name rules keep legacy/unnamed meshes sane.
export function classifyCharacterMesh(mesh) {
 const explicit = mesh.userData?.bind;
 if (explicit && (explicit.mode === 'skin' || explicit.mode === 'head' || (explicit.mode === 'bone' && explicit.bone))) return explicit;
 const name = mesh.name || '';
 if (SKINNED_PARTS.has(name)) return { mode:'skin' };
 if (HEAD_PARTS.has(name)) return { mode:'head' };
 if (CHEST_PARTS.has(name)) return { mode:'bone', bone:'Chest' };
 if (SPINE_PARTS.has(name)) return { mode:'bone', bone:'Spine' };
 if (HIPS_PARTS.has(name)) return { mode:'bone', bone:'Hips' };
 const side = (mesh.position?.x ?? 0) >= 0 ? 'Left' : 'Right';
 if (/shoulder|sleeve/i.test(name)) return { mode:'bone', bone:side+'UpperArm' };
 if (/elbow|bracer|cuff/i.test(name)) return { mode:'bone', bone:side+'Forearm' };
 if (/palm|hand|thumb|finger/i.test(name)) return { mode:'bone', bone:side+'Hand' };
 if (/knee/i.test(name)) return { mode:'bone', bone:side+'Shin' };
 if (/boot|foot|toe|shoe/i.test(name)) return { mode:'bone', bone:side+'Foot' };
 if (/pouch/i.test(name)) return { mode:'bone', bone:'Hips' };
 return { mode:'skin' };
}

const MIXAMO_NAMES = {
 Hips:'mixamorigHips',Spine:'mixamorigSpine',Chest:'mixamorigSpine1',Neck:'mixamorigNeck',Head:'mixamorigHead',
 LeftClavicle:'mixamorigLeftShoulder',LeftUpperArm:'mixamorigLeftArm',LeftForearm:'mixamorigLeftForeArm',LeftHand:'mixamorigLeftHand',
 RightClavicle:'mixamorigRightShoulder',RightUpperArm:'mixamorigRightArm',RightForearm:'mixamorigRightForeArm',RightHand:'mixamorigRightHand',
 LeftThigh:'mixamorigLeftUpLeg',LeftShin:'mixamorigLeftLeg',LeftFoot:'mixamorigLeftFoot',LeftToes:'mixamorigLeftToeBase',
 RightThigh:'mixamorigRightUpLeg',RightShin:'mixamorigRightLeg',RightFoot:'mixamorigRightFoot',RightToes:'mixamorigRightToeBase'
};

export function buildCharacterSkeleton(THREE, root, state, scale = 1, offset = 0, profile = 'starter') {
 const layout=humanoidLayout(state.params),p=state.params,factor=p.height/5.2;
 const expanded=profile==='humanoid'||profile==='mixamo';
 const nameOf=canonical=>profile==='mixamo'?(MIXAMO_NAMES[canonical]||canonical):canonical;
 const at=(x,y,z=0)=>new THREE.Vector3(x*factor*scale,(y*factor-offset)*scale,z*factor*scale);
 const bones=[],segments=[],byCanonical=new Map();
 function bone(canonical,parent,start,end,includeInSkin=true){
  const b=new THREE.Bone();b.name=nameOf(canonical);b.userData.canonical=canonical;b.position.copy(start);
  if(parent){b.position.sub(parent.userData.rest);parent.add(b);}else root.add(b);
  b.userData.rest=start.clone();bones.push(b);byCanonical.set(canonical,bones.length-1);
  if(includeInSkin)segments.push(new THREE.Line3(start,end));
  return b;
 }
 const hips=bone('Hips',null,at(0,layout.hipY),at(0,layout.hipY+p.torso*.4));
 const spine=bone('Spine',hips,at(0,layout.hipY+p.torso*.4),at(0,layout.shoulderY));
 const chest=bone('Chest',spine,at(0,layout.shoulderY),at(0,layout.neckY));
 const headParent=expanded?bone('Neck',chest,at(0,layout.neckY-.04),at(0,layout.neckY+.12)):chest;
 bone('Head',headParent,at(0,layout.neckY),at(0,layout.headY+layout.H*.5));
 for(const [side,s] of [['Left',1],['Right',-1]]){
  const shoulder=[s*layout.sH*.95,layout.shoulderY-.06,0],elbow=[shoulder[0]+s*Math.sin(.35)*p.arm*.5,shoulder[1]-Math.cos(.35)*p.arm*.5,.05];
  const wrist=[elbow[0]+s*Math.sin(.18)*p.arm*.46,elbow[1]-Math.cos(.18)*p.arm*.46,.14];
  const armParent=expanded?bone(side+'Clavicle',chest,at(s*.14,layout.shoulderY-.02,0),at(...shoulder)):chest;
  const arm=bone(side+'UpperArm',armParent,at(...shoulder),at(...elbow));
  const fore=bone(side+'Forearm',arm,at(...elbow),at(...wrist));
  bone(side+'Hand',fore,at(...wrist),at(wrist[0],wrist[1]-.3,wrist[2]));
  const hip=[s*layout.hipHalf*.55,layout.hipY+.02,0],knee=[s*(layout.hipHalf*.55+.02),layout.kneeY,.03],ankle=[s*(layout.hipHalf*.55+.015),layout.ankleY,-.01];
  const thigh=bone(side+'Thigh',hips,at(...hip),at(...knee));
  const shin=bone(side+'Shin',thigh,at(...knee),at(...ankle));
  const foot=bone(side+'Foot',shin,at(...ankle),at(ankle[0],.09,.42));
  if(expanded)bone(side+'Toes',foot,at(ankle[0],.09,.36),at(ankle[0],.09,.56));
 }
 // Secondary dynamic bones for tails, capes and wings (never distort core skinning segments).
 if(expanded){
  if(Math.round(p.artStyle)===3&&p.tail>0){
   bone('Tail',hips,at(0,layout.hipY+.05,-.24),at(0,layout.hipY+.25,-.25-p.tail),false);
  }
  if(state.gear?.back==='cape'){
   bone('Cape',chest,at(0,layout.shoulderY+.02,-layout.depthB-.08),at(0,.6,-layout.depthB-.18),false);
  }
  if(state.gear?.back==='wings'||state.gear?.back==='angelWings'){
   for(const [side,s] of [['Left',1],['Right',-1]]){
    bone(side+'Wing',chest,at(s*.16,layout.shoulderY-.1,-layout.depthB-.12),at(s*1.2,layout.shoulderY+.35,-layout.depthB-.18),false);
   }
  }
 }
 return {bones,segments,byCanonical};
}

function qTrack(THREE, boneName, times, eulers) {
 const vals = eulers.flatMap(([rx, ry, rz]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)).toArray());
 return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, vals);
}

export function buildCharacterClips(THREE, bones, profile = 'starter') {
 const has = canonical => bones.find(b => b.userData.canonical === canonical)?.name;
 const waveBone = has('LeftForearm') || 'LeftForearm';
 const waveClip = new THREE.AnimationClip('WaveTest', 2, [
  qTrack(THREE, waveBone, [0,.5,1,1.5,2], [[0,0,0],[0,0,-.5],[0,0,-.15],[0,0,-.5],[0,0,0]])
 ]);
 if (profile === 'starter') return [waveClip];

 const add = (list, canonical, times, eulers) => {
  const name = has(canonical);
  if (name) list.push(qTrack(THREE, name, times, eulers));
 };

 const waveTracks = [qTrack(THREE, waveBone, [0,.4,.8,1.2,1.6,2], [[0,0,0],[0,0,-.75],[0,0,-.32],[0,0,-.75],[0,0,-.32],[0,0,0]])];
 add(waveTracks, 'LeftUpperArm', [0,.35,1.65,2], [[0,0,0],[0,0,-1.25],[0,0,-1.25],[0,0,0]]);
 add(waveTracks, 'Head', [0,.5,1.5,2], [[0,0,0],[-.05,-.08,-.05],[-.05,.05,-.03],[0,0,0]]);
 add(waveTracks, 'Tail', [0,.5,1,1.5,2], [[0,0,0],[0,.22,0],[0,0,0],[0,-.22,0],[0,0,0]]);
 const wave = new THREE.AnimationClip('WaveTest', 2, waveTracks);

 const idleTracks = [];
 add(idleTracks, 'Spine', [0,1.4,2.8], [[0,0,0],[.035,0,0],[0,0,0]]);
 add(idleTracks, 'Chest', [0,1.4,2.8], [[0,0,0],[-.035,0,0],[0,0,0]]);
 add(idleTracks, 'Head', [0,.7,1.4,2.1,2.8], [[0,0,0],[.02,.04,0],[0,0,0],[.02,-.04,0],[0,0,0]]);
 add(idleTracks, 'LeftUpperArm', [0,1.4,2.8], [[0,0,0],[0,0,-.04],[0,0,0]]);
 add(idleTracks, 'RightUpperArm', [0,1.4,2.8], [[0,0,0],[0,0,.04],[0,0,0]]);
 add(idleTracks, 'Tail', [0,.7,1.4,2.1,2.8], [[0,0,0],[0,.24,0],[0,0,0],[0,-.24,0],[0,0,0]]);
 add(idleTracks, 'Cape', [0,1.4,2.8], [[0,0,0],[.06,0,0],[0,0,0]]);
 add(idleTracks, 'LeftWing', [0,1.4,2.8], [[0,0,0],[0,-.12,0],[0,0,0]]);
 add(idleTracks, 'RightWing', [0,1.4,2.8], [[0,0,0],[0,.12,0],[0,0,0]]);
 const idle = new THREE.AnimationClip('Idle', 2.8, idleTracks);

 const walkTracks = [];
 const wt = [0,.3,.6,.9,1.2];
 add(walkTracks, 'Hips', wt, [[0,.06,0],[.02,0,.02],[0,-.06,0],[.02,0,-.02],[0,.06,0]]);
 add(walkTracks, 'Spine', wt, [[.04,-.08,0],[.04,0,0],[.04,.08,0],[.04,0,0],[.04,-.08,0]]);
 add(walkTracks, 'LeftThigh', wt, [[-.48,0,0],[0,0,0],[.42,0,0],[.08,0,0],[-.48,0,0]]);
 add(walkTracks, 'LeftShin', wt, [[.08,0,0],[.18,0,0],[.1,0,0],[.58,0,0],[.08,0,0]]);
 add(walkTracks, 'RightThigh', wt, [[.42,0,0],[.08,0,0],[-.48,0,0],[0,0,0],[.42,0,0]]);
 add(walkTracks, 'RightShin', wt, [[.1,0,0],[.58,0,0],[.08,0,0],[.18,0,0],[.1,0,0]]);
 add(walkTracks, 'LeftUpperArm', wt, [[.38,0,0],[0,0,0],[-.38,0,0],[0,0,0],[.38,0,0]]);
 add(walkTracks, 'RightUpperArm', wt, [[-.38,0,0],[0,0,0],[.38,0,0],[0,0,0],[-.38,0,0]]);
 add(walkTracks, 'LeftForearm', wt, [[-.18,0,0],[-.28,0,0],[-.38,0,0],[-.28,0,0],[-.18,0,0]]);
 add(walkTracks, 'RightForearm', wt, [[-.38,0,0],[-.28,0,0],[-.18,0,0],[-.28,0,0],[-.38,0,0]]);
 add(walkTracks, 'Cape', wt, [[.08,0,0],[.2,0,0],[.08,0,0],[.2,0,0],[.08,0,0]]);
 add(walkTracks, 'Tail', wt, [[0,.26,0],[0,0,0],[0,-.26,0],[0,0,0],[0,.26,0]]);
 add(walkTracks, 'LeftWing', wt, [[0,-.08,0],[0,.08,0],[0,-.08,0],[0,.08,0],[0,-.08,0]]);
 add(walkTracks, 'RightWing', wt, [[0,.08,0],[0,-.08,0],[0,.08,0],[0,-.08,0],[0,.08,0]]);
 const walk = new THREE.AnimationClip('Walk', 1.2, walkTracks);

 const heroTracks = [];
 add(heroTracks, 'Chest', [0,1], [[-.06,-.1,0],[-.06,-.1,0]]);
 add(heroTracks, 'Head', [0,1], [[.03,.15,0],[.03,.15,0]]);
 add(heroTracks, 'LeftUpperArm', [0,1], [[.12,0,-.34],[.12,0,-.34]]);
 add(heroTracks, 'LeftForearm', [0,1], [[-.28,0,.65],[-.28,0,.65]]);
 add(heroTracks, 'RightUpperArm', [0,1], [[.12,0,.34],[.12,0,.34]]);
 add(heroTracks, 'RightForearm', [0,1], [[-.28,0,-.65],[-.28,0,-.65]]);
 const heroPose = new THREE.AnimationClip('HeroPose', 1, heroTracks);

 return [wave, idle, walk, heroPose];
}

// Starter weights use explicit bone binding for rigid gear/face parts and anatomical distance skinning for body surfaces.
export function buildCharacterExport(THREE, state, height = 1.7, rigged = false, options = {}) {
 const rigProfile=rigged&&['starter','humanoid','mixamo'].includes(options.rigProfile)?options.rigProfile:'starter';
 const source=buildDesign(THREE,{...state,params:{...state.params,hairPhysics:0}});
 source.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(source),size=bounds.getSize(new THREE.Vector3());
 const scale=height/size.y, offset=bounds.min.y;
 const root=new THREE.Group();root.name='ClassroomCharacter';
 root.userData={units:'meters',upAxis:'Y',rig:rigged?`${rigProfile} profile · automatic weights`:'Static mesh',rigProfile,hair:'Static hair; simulation is not exported'};
 const {bones,segments,byCanonical}=rigged?buildCharacterSkeleton(THREE,root,state,scale,offset,rigProfile):{bones:[],segments:[],byCanonical:new Map()};
 root.updateMatrixWorld(true);const skeleton=rigged?new THREE.Skeleton(bones):null;
 const transform=new THREE.Matrix4().makeScale(scale,scale,scale);transform.setPosition(0,-offset*scale,0);
 source.traverse(m=>{
  if(!m.isMesh)return;
  const geometry=m.geometry.clone().applyMatrix4(m.matrixWorld).applyMatrix4(transform),material=m.material.clone();
  let mesh;
  if(rigged){
   const pos=geometry.attributes.position,indices=[],weights=[],v=new THREE.Vector3(),closest=new THREE.Vector3();
   const binding=classifyCharacterMesh(m);
   let targetCanonical=binding.mode==='head'?'Head':binding.mode==='bone'?binding.bone:undefined;
   // Route secondary meshes to dedicated tail/cape/wing bones when present in expanded rigs.
   if(rigProfile!=='starter'){
    if(m.name==='Continuous bushy tail'&&byCanonical.has('Tail'))targetCanonical='Tail';
    else if((m.name==='Flowing cape'||m.name==='Cape clasp')&&byCanonical.has('Cape'))targetCanonical='Cape';
    else if(/wing/i.test(m.name)){const side=(m.position?.x??0)>=0?'LeftWing':'RightWing';if(byCanonical.has(side))targetCanonical=side;}
   }
   const rigidIdx=targetCanonical!==undefined?byCanonical.get(targetCanonical):undefined;
   for(let i=0;i<pos.count;i++){
    let ranked;
    if(rigidIdx!==undefined){
     ranked=[[rigidIdx,1]];
    }else{
     v.fromBufferAttribute(pos,i);
     ranked=segments.map((line,j)=>{line.closestPointToPoint(v,true,closest);return [j,1/Math.pow(Math.max(height*.015,v.distanceTo(closest)),4)];}).sort((a,b)=>b[1]-a[1]).slice(0,4);
    }
    const sum=ranked.reduce((a,b)=>a+b[1],0);for(let j=0;j<4;j++){indices.push(ranked[j]?.[0]??0);weights.push((ranked[j]?.[1]??0)/sum);}
   }
   geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
   mesh=new THREE.SkinnedMesh(geometry,material);mesh.userData.bind=binding;root.add(mesh);mesh.bind(skeleton);
  }else{mesh=new THREE.Mesh(geometry,material);root.add(mesh);}
  mesh.name=m.name||'CharacterDetail';
 });
 disposeDesign(source);
 const clips=rigged?buildCharacterClips(THREE,bones,rigProfile):[];
 return {root,clips};
}

/* The character as GLB bytes with the full skeleton and its Idle and Walk clips, for Game Studio 3D. */
export async function characterGlb(THREE, state, height = 1.7) {
 const {root,clips}=buildCharacterExport(THREE,state,height,true,{rigProfile:'humanoid'});
 try{
  const {GLTFExporter}=await import('../../vendor/three-extras.min.js');
  return new Uint8Array(await new GLTFExporter().parseAsync(root,{binary:true,animations:clips}));
 }finally{disposeDesign(root);}
}

export function setupCharacterExport({host,id,getState,getThree,say,onExport}) {
 const panel=document.createElement('section');panel.className='d3w-studio-tools';
 panel.innerHTML=`<h2>Take your character to another app</h2><p>Choose a destination. Color GLB keeps vertex colors, textures and separate facial details. Rigged GLB supports the starter 16-bone rig, expanded humanoid rig (Neck, Clavicles, Toes + Tail/Cape/Wing bones) or Mixamo retargeting names with 4 animation clips.</p><label for="${id}-export-height">Export height</label><select id="${id}-export-height" data-export-height><option value="1.7">1.7 m · game character</option><option value=".1">100 mm · Tinkercad figure</option><option value=".05">50 mm · miniature</option></select><label for="${id}-rig-profile">Rig profile</label><select id="${id}-rig-profile" data-rig-profile><option value="starter">Starter · 16 bones + WaveTest</option><option value="humanoid">Production · Humanoid + Tail/Cape/Wings + 4 clips</option><option value="mixamo">Mixamo naming · Humanoid + 4 clips</option></select><div class="d3w-presets"><button type="button" data-character-export="rig">Godot / animation · rigged GLB</button><button type="button" data-character-export="glb">Blender / sculpting · color GLB</button><button type="button" data-character-export="stl">Tinkercad · STL (mm)</button></div><p>GLB uses meters and Y up. STL uses millimeters and Z up, with no colors, skeleton or motion. Tinkercad imports a mesh rather than editable body controls; check its import dimensions. Separate overlapping parts still need inspection before printing.</p><p>The starter rig is for experiments: test shoulders, elbows and knees and refine weights in Blender. Production &amp; Mixamo profiles add Neck, Clavicles, Toes, optional Tail/Cape/Wing secondary bones, and WaveTest, Idle, Walk and HeroPose clips. Save project above keeps the editable browser design.</p><p><a href="${new URL('lessons/3d-design/game-asset-studio/game-asset-character-rigging.html#bench',new URL('../../../',import.meta.url))}">Inspect bones on the Rigging Bench</a> · <a href="${new URL('lessons/3d-design/game-asset-studio/game-asset-character-animation.html#bench',new URL('../../../',import.meta.url))}">Play clips on the Animation Bench</a></p><p><a href="${new URL('lessons/3d-design/game-asset-studio/game-asset-uv-export.html#bench',new URL('../../../',import.meta.url))}">UV unwrap and texture your character</a>: open its GLB from Your shelf, inspect the UV checker and download a layout. Body and head colors are vertex colors; these meshes still need UV unwrapping for image painting. The Bench offers quick box projection for tiling tests. For a unique painted character, mark seams and unwrap in Blender, then bring the GLB back with its bones and clips.</p><p>GLB downloads also appear on Your shelf in those lessons in this browser. In Godot, copy the GLB into your project, instance its scene and play WaveTest, Idle, Walk or HeroPose in AnimationPlayer. In Blender, choose File → Import → glTF 2.0. For OBJ-only sculpting apps, use Export OBJ above; that export has no packaged colors or rig.</p>`;
 const formats=host.querySelector('[data-character-formats]');
 if(formats){
  panel.id=`${id}-formats`;
  panel.tabIndex=-1;
  panel.hidden=true;
  formats.setAttribute('aria-controls',panel.id);
  host.querySelector('[data-creation-primary]').after(panel);
  formats.addEventListener('click',()=>{
   panel.hidden=!panel.hidden;
   formats.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden)panel.focus();
  });
 }else{
  host.querySelector('.d3w-actions').before(panel);
 }
 for(const button of panel.querySelectorAll('[data-character-export]'))button.addEventListener('click',async()=>{
  const THREE=getThree();if(!THREE){say('Wait for the 3D scene to finish loading.');return;}
  const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);let root;
  try{
   const type=button.dataset.characterExport,rigProfile=panel.querySelector('[data-rig-profile]')?.value||'starter',{clips,root:model}=buildCharacterExport(THREE,getState(),Number(panel.querySelector('[data-export-height]').value),type==='rig',{rigProfile});root=model;
   let blob,name;
   if(type==='stl'){const positions=toPrintSpace(snapshotDesign(THREE,root));for(let i=0;i<positions.length;i++)positions[i]*=1000;blob=new Blob([writeBinaryStl(positions,'Character: mm, Z up')],{type:'model/stl'});name='character-mm.stl';}
   else{const {GLTFExporter}=await import('../../vendor/three-extras.min.js');blob=new Blob([await new GLTFExporter().parseAsync(root,{binary:true,animations:clips})],{type:'model/gltf-binary'});name=type==='rig'?'character-rig.glb':'character-color.glb';}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);onExport();
   if(type!=='stl'){const {saveAssetToShelf}=await import('../asset-bench.mjs');await saveAssetToShelf(name,blob,'model');}
   say(name+' downloaded. '+(type==='stl'?'Import in Tinkercad using millimeters; check height.':'Open Your shelf on the Rigging or Animation Bench, or import the GLB in your app.'));
  }catch(error){say('Export failed: '+error.message);}finally{if(root)disposeDesign(root);buttons.forEach(b=>b.disabled=false);}
 });
}

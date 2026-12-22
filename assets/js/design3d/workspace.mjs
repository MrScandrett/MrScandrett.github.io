import { eraControl, eraHint, renderCharacterEra } from './character-eras.mjs';
import { addBlenderToolIcons } from '../lessons/blender-tool-icons.mjs';
import {worldNames} from './world-layout.mjs';
import { heightmap, isProp, sculptBases } from './sculpt-surface.mjs';
import { describePattern, importPatternSource, variants, presets } from './procedural.mjs';
import { characterGlb, setupCharacterExport } from './character-export.mjs';
import { setupRigStudio } from './rig-studio.mjs';
import { setupMaterialStudio } from './material-studio.mjs';
import { setupCompositeStudio } from './composite-studio.mjs';
import { setupCharacterPanels } from './character-panels.mjs';
import { WORKSHOPS, DEFAULT_CHARACTER_PALETTE, CHARACTER_PALETTE_FIELDS, CHARACTER_STUDIO_DEFAULTS, CHARACTER_GEAR_DEFAULTS, CHARACTER_MATERIAL_DEFAULTS, CHARACTER_PROFILE_DEFAULTS, freshState, validateState, keyAngle, checkState, specMissions } from './workshops.mjs';
import { LIGHTING_PRESETS, POSE_PRESETS, EXPRESSION_PRESETS, applyCharacterLighting, applyExpression, blendPresets, poseCharacterGroup, randomizeCharacter } from './character-studio.mjs';
import { applyCharacterMaterials, disposeCharacterMaterialCache } from './character-materials.mjs';
import { decodeShareCode, deleteOcFromRoster, encodeShareCode, listSavedOcs, loadOcFromRoster, renderTurnaroundSheet, saveOcToRoster } from './character-sheet.mjs';
import { buildDesign, assembleHumanoidGroup, characterCacheKeys, resolveCharacterColors, disposeDesign, snapshotDesign, toObj, toPrintSpace } from './geometry.mjs';
import { writeBinaryStl } from '../fab-io.mjs';
import { sendAndOpen } from '../handoff.mjs';
import { createScene } from '../sim-kit-three.mjs';
const ROOT=new URL('../../../',import.meta.url);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=s=>JSON.parse(JSON.stringify(s));
const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);};
const CHARACTER_PRESETS={
 hero:{label:'Sculpted game hero',params:{artStyle:4,height:6.2,shoulders:1.6,torso:2.05,waist:.78,leg:2.65,arm:2.3,head:.90,jaw:1.04,eyes:.85,brows:-10,nose:.9,mouth:1,hair:.65,hairStyle:1,outfit:1,hairPhysics:0},color:'#b77e5d',secondary:'#386479'},
 blocky:{label:'Blocky builder',params:{artStyle:1,height:5.2,shoulders:1.4,torso:1.65,waist:.95,leg:2.1,arm:1.85,head:1.05,hairPhysics:0},color:'#edb477',secondary:'#397dbb'},
 stick:{label:'3D stick figure',params:{artStyle:2,height:5.2,shoulders:1.12,torso:1.65,waist:.82,leg:2.2,arm:1.85,head:.86,hairPhysics:0},color:'#e4b63f',secondary:'#426e8a'},
 mascot:{label:'Fox mascot',params:{artStyle:3,ears:.65,muzzle:.4,tail:1.3,height:4.6,shoulders:1.12,torso:1.4,waist:.95,leg:1.6,arm:1.5,head:1.15,eyes:1.2,hairPhysics:0},color:'#db7938',secondary:'#346c77'},
 explorer:{label:'Explorer',params:{height:5.35,shoulders:1.08,torso:1.65,waist:.8,leg:2.25,arm:1.9,head:.86,jaw:.8,eyes:.95,brows:-4,nose:.8,mouth:.92,hair:.7,hairStyle:2,outfit:4},color:'#9b6547',secondary:'#d58a39'},
 scholar:{label:'Scholar',params:{height:5,shoulders:.92,torso:1.6,waist:.78,leg:2.05,arm:1.75,head:.92,jaw:.72,eyes:1.1,brows:3,nose:.72,mouth:.82,hair:.55,hairStyle:1,outfit:1},color:'#6f432f',secondary:'#557f93'},
 guardian:{label:'Guardian',params:{height:6.25,shoulders:1.5,torso:2.05,waist:1.08,leg:2.55,arm:2.25,head:.82,jaw:1.04,eyes:.78,brows:-12,nose:1.05,mouth:1.05,hair:.35,hairStyle:3,outfit:2},color:'#4d2f25',secondary:'#8c4042'},
 mystic:{label:'Mystic',params:{height:5.75,shoulders:.86,torso:1.82,waist:.66,leg:2.65,arm:2.15,head:.9,jaw:.64,eyes:1.28,brows:8,nose:.58,mouth:.74,hair:1.1,hairStyle:4,outfit:3},color:'#c58b68',secondary:'#6e5795'},
 inventor:{label:'Inventor',params:{height:4.45,shoulders:1.02,torso:1.42,waist:.92,leg:1.72,arm:1.58,head:1.1,jaw:.88,eyes:1.22,brows:-2,nose:1.16,mouth:1.12,hair:.9,hairStyle:3,outfit:4},color:'#e2b48f',secondary:'#397b69'},
 athlete:{label:'Athlete',params:{height:5.9,shoulders:1.3,torso:1.72,waist:.72,leg:2.75,arm:2.08,head:.8,jaw:.9,eyes:.86,brows:-5,nose:.88,mouth:1,hair:.3,hairStyle:1,outfit:0},color:'#7b4b37',secondary:'#346c9c'}
};
const FURNITURE_PRESETS={
 dining:{label:'Dining chair',params:{width:2.2,depth:2,height:1.55,back:1.9,leg:.18,style:0,backStyle:1,arms:0,cushion:.03,splay:.03},color:'#b8733f',secondary:'#5b3827'},
 armchair:{label:'Armchair',params:{width:3,depth:2.7,height:1.25,back:1.65,leg:.28,style:4,backStyle:3,arms:1,cushion:.28,splay:0},color:'#4f7185',secondary:'#d5b27b'},
 stool:{label:'Pedestal stool',params:{width:1.7,depth:1.7,height:2,back:0,leg:.3,style:3,backStyle:0,arms:0,cushion:.12,splay:0},color:'#d89b4a',secondary:'#344b58'},
 bench:{label:'Bench',params:{width:4,depth:1.55,height:1.25,back:0,leg:.24,style:2,backStyle:0,arms:0,cushion:.06,splay:.02},color:'#9a6541',secondary:'#405a4d'},
 lounge:{label:'Lounge chair',params:{width:2.8,depth:3.2,height:1.05,back:1.55,leg:.3,style:1,backStyle:3,arms:1,cushion:.24,splay:.12},color:'#b34e3e',secondary:'#e0c593'},
 school:{label:'School chair',params:{width:2.15,depth:2,height:1.55,back:1.45,leg:.14,style:0,backStyle:2,arms:0,cushion:0,splay:.02},color:'#e0a72f',secondary:'#38556b'}
};
const MATERIAL_PRESETS={
 ceramic:{label:'Painted ceramic',params:{roughness:.32,metalness:0},color:'#d66b45'},
 rubber:{label:'Soft rubber',params:{roughness:.9,metalness:0},color:'#3c5960'},
 metal:{label:'Brushed metal',params:{roughness:.28,metalness:1},color:'#9ba9b1'},
 plastic:{label:'Molded plastic',params:{roughness:.48,metalness:0},color:'#e1ab35'}
};
let sequence=0;
const mountedWorkshops=[];
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.isComposing||event.altKey||!(event.ctrlKey||event.metaKey))return;
 if(event.target.closest('input, select, textarea, [contenteditable="true"]'))return;
 const key=event.key.toLowerCase();
 const action=event.shiftKey?(key==='z'?'redo':null):({z:'undo',y:'redo',s:'save'}[key]||null);
 if(!action)return;
 const entry=mountedWorkshops.find(m=>m.host.contains(document.activeElement)&&m.host.offsetParent!==null)||mountedWorkshops.find(m=>m.host.offsetParent!==null);
 if(!entry)return;
 const button=entry.host.querySelector(`[data-action="${action}"]`);
 if(!button)return;
 event.preventDefault();
 if(!event.repeat&&!button.disabled)button.click();
});
for(const host of document.querySelectorAll('[data-design3d-workshop]'))mount(host);
async function mount(host){
 const mode=host.dataset.design3dWorkshop,def=WORKSHOPS[mode];if(!def)return;
 mountedWorkshops.push({host});
 const id='d3w-'+(++sequence),store='classroomos:design3d:'+mode;
 let natureRunning=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let state=freshState(mode),undo=[],redo=[],playing=false,dirty=true,level='guided',brush='raise',sculptSym=false,propWire=false,compositeRaw=false,compositeStudio=null,compGeoKey='',group,texture,three,sceneKit,controls,loop,visible=true,pointerStroke=false,lastStroke=0,baseline,gestureStarted=false,brushRing,mirrorRing;
 try{
  const saved=localStorage.getItem(store);
  if(saved){const candidate=validateState(JSON.parse(saved));if(candidate.mode===mode)state=candidate;}
  else if(['transform','boolean'].includes(mode)){
   try{
    const prevKey=mode==='boolean'?'transform':'navigate';
    const prev=localStorage.getItem('classroomos:design3d:'+prevKey);
    if(prev){
     const past=validateState(JSON.parse(prev));
     if(Number.isFinite(past.params?.width))state.params.width=past.params.width;
     if(Number.isFinite(past.params?.height))state.params.height=past.params.height;
     if(mode==='transform'&&Number.isFinite(past.params?.depth))state.params.depth=past.params.depth;
     if(past.color)state.color=past.color;
    }
   }catch{}
  }
 }catch{}
 host.classList.add('d3w');host.setAttribute('aria-labelledby',id+'-title');
 // the workshop title is the page heading unless the page already shows its own h1
 const hx=[...document.querySelectorAll('h1')].some(h=>!host.contains(h)&&!h.closest('.d3-original-reference'))?'h2':'h1';
 const pattern=mode==='procedural';
 const fitWrapper=host.closest('[data-creation-fit]');
 const fitted=pattern||Boolean(fitWrapper&&!fitWrapper.querySelector('[data-creation-primary]'));
 const pairedColors=fitted&&mode!=='character';
 host.classList.toggle('d3w-fit',fitted);
 const support=`<div class="d3w-level"><label for="${id}-level">Support level</label><select id="${id}-level" data-level><option value="guided">Guided practice</option><option value="independent">Independent design</option><option value="extension">Extension challenge</option></select><span data-level-note></span></div>`;
 const scheme=`<div class="d3w-scheme"><label for="${id}-scheme">${pattern?'Camera controls':'Control scheme'}</label><select id="${id}-scheme" data-scheme><option value="tinkercad">Tinkercad / Default</option><option value="blender">Blender${pattern?'':' (MMB)'}</option><option value="fusion">Fusion 360 / CAD${pattern?'':' (Shift+MMB)'}</option></select><span class="d3w-scheme-hint" data-scheme-hint>Left-drag: Orbit · Right-drag: Pan · Scroll: Zoom</span></div>`;
 const guideMarkup=`<ol class="d3w-guide">${def.steps.map(s=>'<li>'+escape(s)+'</li>').join('')}</ol>`;
 const explain=`<fieldset><legend>Test and explain</legend><label for="${id}-reflection">I changed ___ because ___.</label><textarea id="${id}-reflection" data-reflection rows="3" maxlength="1000">${escape(state.reflection)}</textarea><p>${escape(def.check)}</p><button type="button" data-action="check">Test my design</button><ul data-checks></ul><p class="d3w-completion" data-completion></p></fieldset>`;
 const glbModes=['procedural','sculpt','furniture','modular','props','boolean','transform','uv','composite','materials'];
 const projectActions=`<div class="d3w-actions">${mode==='character'?'<button type="button" data-action="playtest">Playtest in 3D</button>':''}<button type="button" data-action="undo">Undo</button><button type="button" data-action="redo">Redo</button><button type="button" data-action="reset">Reset starter</button><button type="button" data-action="save">Save project</button><button type="button" data-action="open">Open project</button><button type="button" data-action="export">Export OBJ</button>${mode==='sculpt'?'<button type="button" data-action="heightmap">Heightmap PNG</button>':''}${glbModes.includes(mode)?'<button type="button" data-action="glb">Export color GLB</button>':''}${['print','clearance'].includes(mode)?'<button type="button" data-action="stl">Export STL (mm)</button>':''}<button type="button" data-action="workbench">Open in Workbench</button>${mode==='sculpt'?'<button type="button" data-action="printprep">Send to Print Prep</button>':''}<button type="button" data-action="capture">Capture image</button>${fitted&&mode==='character'?'<button type="button" data-character-formats aria-expanded="false">GLB and STL…</button>':''}${mode==='texture'?'<button type="button" data-action="texture">Export texture PNG</button>':''}</div><input type="file" data-file accept=".json" hidden>`;
 const status='<p role="status" data-status>Loading the editable scene…</p>';
 host.innerHTML=`${fitted?'<div data-creation-primary>':''}<header class="d3w-head">${fitted?'':`<p>3D workshop · ${escape(def.technique)}</p>`}<${hx} id="${id}-title">${escape(def.title)}</${hx}>${fitted?'':`<p>${escape(def.challenge)}</p>`}</header>
 ${fitted?'':`<div class="d3w-options">${support}${scheme}</div>`}
 ${mode==='sculpt'?`<div class="d3w-toolbar d3w-starting-tools"><label>Base shape <select data-sculpt-base>${[false,true].map(prop=>`<optgroup label="${prop?'Game props':'Terrain maps'}">${Object.entries(sculptBases).filter(([key])=>isProp(key)===prop).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</optgroup>`).join('')}</select></label><span>Choose a brush and drag across the surface.</span></div>`:''}
 ${mode==='character'?fitted?`<div class="d3w-toolbar d3w-starting-tools" role="group" aria-label="Character starters"><span>Character starters</span>${Object.entries(CHARACTER_PRESETS).map(([key,preset])=>`<button type="button" data-character-preset="${key}"><i class="character-preset-dot" style="--c1:${preset.color};--c2:${preset.secondary}" aria-hidden="true"></i>${escape(preset.label)}</button>`).join('')}</div>`:`<section class="d3w-character-cast" aria-labelledby="${id}-cast"><div><h2 id="${id}-cast">Choose a starting character</h2><p>Explore rounded, blocky, stick-figure and animal-mascot styles. Choose a starter, then open Style to change its shape language. Human starters keep your chosen skin tone; use Color to change it independently of role, face or hair.</p></div><div class="d3w-presets">${Object.entries(CHARACTER_PRESETS).map(([key,preset])=>`<button type="button" data-character-preset="${key}"><i class="character-preset-dot" style="--c1:${preset.color};--c2:${preset.secondary}" aria-hidden="true"></i>${escape(preset.label)}</button>`).join('')}</div></section>` : ''}
 ${mode==='furniture'?fitted?`<div class="d3w-toolbar d3w-starting-tools" role="group" aria-label="Furniture starters"><span>Furniture starters</span>${Object.entries(FURNITURE_PRESETS).map(([key,preset])=>`<button type="button" data-furniture-preset="${key}">${escape(preset.label)}</button>`).join('')}</div>`:`<section class="d3w-character-cast d3w-furniture-cast" aria-labelledby="${id}-cast"><div><h2 id="${id}-cast">Choose a furniture form</h2><p>Use these as design seeds. Every dimension, detail and color remains editable.</p></div><div class="d3w-presets">${Object.entries(FURNITURE_PRESETS).map(([key,preset])=>`<button type="button" data-furniture-preset="${key}">${escape(preset.label)}</button>`).join('')}</div></section>` : ''}
 ${mode==='materials'?fitted?`<div class="d3w-toolbar d3w-starting-tools" role="group" aria-label="Material swatches"><span>Material swatches</span>${Object.entries(MATERIAL_PRESETS).map(([key,preset])=>`<button type="button" data-material-preset="${key}">${escape(preset.label)}</button>`).join('')}</div>`:`<section class="d3w-character-cast d3w-material-bench" aria-labelledby="${id}-bench"><div><h2 id="${id}-bench">Start with a material hypothesis</h2><p>Apply a swatch, then change one property. The sphere shows highlight width; the beveled block shows edge response.</p></div><div class="d3w-presets">${Object.entries(MATERIAL_PRESETS).map(([key,preset])=>`<button type="button" data-material-preset="${key}">${escape(preset.label)}</button>`).join('')}</div></section>` : ''}
 ${pattern?`<div class="d3w-toolbar d3w-starting-tools" role="group" aria-label="Pattern starters"><span>Start with</span>${Object.keys(presets).map(name=>`<button type="button" data-pattern-preset="${name}">${name}</button>`).join('')}<button type="button" data-nature-motion hidden>Pause motion</button><label>Variant <select data-pattern-variant><option value="" disabled>Custom</option>${Object.entries(variants).map(([family,styles])=>`<optgroup label="${family}">${styles.map(([label,id])=>`<option value="${id}">${label}</option>`).join('')}</optgroup>`).join('')}</select></label><button type="button" data-action="source">Import source OBJ</button><input type="file" data-pattern-file accept=".obj" hidden></div>`:''}
 <div class="d3w-layout"><div class="d3w-stage"><div class="d3w-view"><canvas tabindex="0" aria-label="Editable 3D scene. Drag to orbit; use view buttons or arrow keys. In sculpt mode, turn on Brush mode to edit the mesh." data-canvas></canvas>${mode==='composite'?'<div class="d3w-vignette" data-vignette hidden></div>':''}<p class="d3w-unit" data-unit-note>${['print','clearance'].includes(mode)?'Coordinates in millimeters':'Y up · starter-scene units · not a manufacturing specification'}</p></div>
 ${mode==='sculpt'?'<div class="d3w-toolbar" role="group" aria-label="Quick sculpt tools"><button type="button" data-sculpt-tool="raise" aria-pressed="false">Raise</button><button type="button" data-sculpt-tool="lower" aria-pressed="false">Lower</button><button type="button" data-sculpt-tool="crease" aria-pressed="false">Crease</button><button type="button" data-sculpt-tool="smooth" aria-pressed="false">Smooth</button><button type="button" data-sculpt-tool="level" aria-pressed="false">Level</button><label data-level-control hidden>Target height <input type="number" data-level-height min="-4" max="4" step="0.05" value="0.5"></label><button type="button" data-sculpt-symmetry aria-pressed="false">X Symmetry</button><button type="button" data-sculpt-orbit aria-pressed="true">Orbit</button></div>':''}
 <div class="d3w-toolbar" role="group" aria-label="Camera views">${mode==='character'?eraControl:''}<button type="button" data-view="perspective">Perspective</button><button type="button" data-view="front">Front</button><button type="button" data-view="side">Side</button><button type="button" data-view="top">Top</button>${mode==='character'?'<button type="button" data-frame="bust">Bust</button><button type="button" data-frame="face">Face</button><button type="button" data-frame="back">Back</button>':''}<button type="button" data-zoom="in">Zoom in</button><button type="button" data-zoom="out">Zoom out</button><button type="button" data-fit>Fit model</button></div>
 ${fitted?scheme:projectActions}
 ${fitted?'':'<p class="d3w-help">X runs across · Y is up · Z is depth. Drag to orbit · right-drag to pan · pinch or use Zoom · keyboard arrows orbit, +/− zoom. Numeric controls work without dragging.</p>'}<p data-description class="d3w-description${fitted?' d3w-sr-only':''}"></p>
 ${mode==='navigate'?`<div class="d3w-missions"><p><strong>Camera practice mission</strong></p><ul data-missions><li data-m="orbit">○ Orbit the view to inspect the stepped silhouette</li><li data-m="views">○ Inspect Front, Side and Top views</li><li data-m="zoom">○ Zoom in or out to examine detail</li><li data-m="fit">○ Use Fit model or view buttons</li><li data-m="proportions">○ Adjust dimensions to set your proportions</li></ul></div>`:''}
 ${fitted?'':guideMarkup}
 ${fitted?'':status}</div>
 <div class="d3w-controls"><fieldset><legend>${mode==='character'?'Character features':'Design controls'}</legend>${def.fields.map((f,index)=>`${mode==='character'&&[0,7,13,14].includes(index)?`<h3 class="d3w-control-heading">${index===0?'Body and proportions':index===7?'Face':index===13?'Hair':'Outfit'}</h3>`:''}<div class="d3w-field"><label for="${id}-${f.key}">${escape(f.label)}</label>${f.options?`<select id="${id}-${f.key}" data-param="${f.key}">${f.options.map((label,value)=>`<option value="${value}">${escape(label)}</option>`).join('')}</select>`:`<input id="${id}-${f.key}" data-param="${f.key}" type="number" min="${f.min}" max="${f.max}" step="${f.step}" value="${state.params[f.key]}"><input data-slider="${f.key}" aria-label="${escape(f.label)} slider" type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${state.params[f.key]}">`}</div>`).join('')}${pairedColors?'<div class="d3w-color">':''}<label for="${id}-color">${mode==='character'?'Skin tone':'Surface color'}</label><input id="${id}-color" type="color" data-color="color" value="${state.color}">${pairedColors?'</div>':''}${['texture','procedural','modular','furniture','character','props','boolean'].includes(mode)?`${pairedColors?'<div class="d3w-color">':''}<label for="${id}-secondary">${mode==='character'?'Outfit color':'Second color'}</label><input id="${id}-secondary" type="color" data-color="secondary" value="${state.secondary}">${pairedColors?'</div>':''}`:''}${mode==='character'?CHARACTER_PALETTE_FIELDS.map(([key,label])=>`<label for="${id}-pal-${key}">${escape(label)}</label><input id="${id}-pal-${key}" type="color" data-palette="${key}" value="${state.palette?.[key]||DEFAULT_CHARACTER_PALETTE[key]}">`).join(''):''}${['composite','materials'].includes(mode)?`${pairedColors?'<div class="d3w-color">':''}<label for="${id}-background">Background color</label><input id="${id}-background" type="color" data-color="background" value="${state.background}">${pairedColors?'</div>':''}`:''}</fieldset>
 ${mode==='boolean'?'<button type="button" data-action="cut" aria-pressed="false">Apply Difference</button>':''}
 ${mode==='props'?'<button type="button" data-action="wireframe" aria-pressed="false">Wireframe overlay</button>':''}
 ${mode==='composite'?'<button type="button" data-action="raw-toggle" aria-pressed="false">Compare raw</button>':''}
 ${mode==='print'?'<div class="d3w-toolbar" role="group" aria-label="Quick orientation"><button type="button" data-print-angle="0">0° Upright</button><button type="button" data-print-angle="90">90° Lay flat</button><button type="button" data-print-angle="180">180° Flipped</button></div>':''}
 ${mode==='modular'?'<button type="button" data-action="snap">Snap wall to grid</button>':''}
 ${mode==='sculpt'?'<fieldset><legend>Sculpt tools</legend><label>Brush operation <select data-brush><option value="raise">Raise</option><option value="lower">Lower</option><option value="crease">Crease</option><option value="smooth">Smooth</option><option value="level">Level</option></select></label><button type="button" data-action="brushmode" aria-pressed="false">Brush mode: off</button><button type="button" data-action="stroke">Apply brush at numeric position</button><p>In Brush mode, drag on the mesh. Turn it off to orbit. Numeric X/Z and Apply brush offer the same operation without a pointer.</p></fieldset>':''}
 ${mode==='animation'?'<fieldset><legend>Authored action</legend><button type="button" data-action="key">Add / replace keyframe</button><button type="button" data-action="remove-key">Remove key at this time</button><button type="button" data-action="play" aria-pressed="false">Play my action</button><ol data-keys></ol></fieldset>':''}
 ${specMissions(state).length?`<section class="d3w-missions d3w-spec" aria-labelledby="${id}-spec"><p id="${id}-spec"><strong>Measured missions</strong> <span data-spec-count></span></p><ol data-spec-list></ol><p class="d3w-sr-only" aria-live="polite" data-spec-live></p></section>`:''}
 ${fitted?'':explain}</div></div>
 ${fitted?`${projectActions}
 ${pattern?`<div class="d3w-pattern-compare" role="group" aria-label="Compare experiments">
  <div><p><strong>Current</strong> <span data-pattern-current></span></p><p data-pattern-baseline-row hidden><strong>Pinned</strong> <span data-pattern-baseline></span></p></div>
  <div class="d3w-toolbar"><button type="button" data-action="pin-pattern">Pin current</button><button type="button" data-action="clear-pattern" disabled>Clear pin</button></div>
 </div>`:''}${status}</div>`:''}
 ${fitted?`<details class="d3w-transfer"><summary>Practice guide and design check</summary><p>${escape(def.challenge)} ${pattern?'Use a Y-up OBJ to bring in your own source shape.':''}</p>${support}${guideMarkup}${explain}</details>`:''}
 ${def.limit?'<p class="d3w-limit">'+escape(def.limit)+'</p>':''}
 <details class="d3w-transfer"><summary>Use this technique in your chosen software</summary><p>This workshop teaches the idea. Tool Rosetta shows supported app equivalents; an empty or unavailable operation is not a promise that every app supports it.</p><div data-rosetta="${def.rosetta}"></div><label for="${id}-app">My software (any app)</label><input id="${id}-app" data-app placeholder="e.g. FreeCAD, Nomad, Blender, Maya…"><ol><li>Find the equivalent operation, or identify that your app cannot perform it.</li><li>Recreate or import your design. Check scale, axes and materials; OBJ is a static mesh, not a parametric CAD or animation file.</li><li>Save the native editable file and test its export. Record the app, technique and any limitations in your explanation.</li></ol><a href="${new URL('lessons/computer-science/graphics-and-games/tool-rosetta.html',ROOT)}">Open the full Tool Rosetta reference</a></details>`;
 host.dispatchEvent(new CustomEvent('workspace:ready', { bubbles: true }));
 window.ToolRosetta?.init();
 host.closest("main")?.querySelector(".d3-original-reference")?.addEventListener("toggle",()=>window.dispatchEvent(new Event("resize")));
 if (host.closest('.blender-studio')) addBlenderToolIcons(host);
 const $=s=>host.querySelector(s),say=s=>{$('[data-status]').textContent=s;};
 if(mode==='character')setupCharacterExport({host,id,getState:()=>state,getThree:()=>three?.THREE,say,onExport:()=>{state.exported=true;persist();}});
 let characterEra='studio';
 $('[data-character-era]')?.addEventListener('change',event=>{
  characterEra=event.target.value;
  say(eraHint(characterEra));
  dirty=true;
 });
 let inspection='shaded',hairRunning=false,patternBaseline='',rawCharGroup=null,turnAngle=0;
 const prefersReducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const updateCharacterPanels=mode==='character'?setupCharacterPanels(host,id,style=>{inspection=style;if(group)applyInspection();dirty=true;say(style==='silhouette'?'Silhouette view: look for readable large shapes.':style==='wireframe'?'Wireframe view: inspect the study mesh. Rebuild topology before rigging.':'Shaded view restored.');},{
  presets:CHARACTER_PRESETS,
  onStudioChange(key,value){
   state.studio={...CHARACTER_STUDIO_DEFAULTS,...(state.studio||{})};
   if(key==='lighting'){
    const lp=LIGHTING_PRESETS[value]||LIGHTING_PRESETS.studio;
    state.studio.lighting=value;
    state.studio.keyAngle=lp.keyAngle;
    state.studio.keyIntensity=lp.keyIntensity;
    state.studio.fillIntensity=lp.fillIntensity;
    state.studio.rimIntensity=lp.rimIntensity;
    state.background=lp.backdrop;
    applyCharacterLighting(sceneKit,state.studio,state.background);
    updateCharacterPanels?.(state.params,state.studio,state.background);
    say(`${lp.label} lighting applied.`);
   }else if(key==='backdrop'){
    state.background=value;
    applyCharacterLighting(sceneKit,state.studio,state.background);
   }else{
    state.studio[key]=value;
    if(['keyAngle','keyIntensity','fillIntensity','rimIntensity'].includes(key)){
     applyCharacterLighting(sceneKit,state.studio,state.background);
    }else if(key==='meshMode'){
     rebuild();
     let tris=0,verts=0;
     rawCharGroup?.traverse(m=>{if(m.isMesh){const g=m.geometry;verts+=g.attributes.position.count;tris+=(g.index?g.index.count:g.attributes.position.count)/3;}});
     say(value==='quad'?`Quad UV mode: ${Math.round(tris).toLocaleString()} tris · ${verts.toLocaleString()} verts · UV + facial morphs active.`:`Smooth SDF mode: ${Math.round(tris).toLocaleString()} tris · clay-sculpted surface.`);
    }else if(key==='pose'){
     syncCharacterPresentation();
     say(`Pose: ${POSE_PRESETS[value]?.label||value}. Export always uses clean rest A-pose.`);
    }else if(key==='expression'){
     syncCharacterPresentation();
     say(`Expression: ${EXPRESSION_PRESETS[value]?.label||value}.`);
    }else if(key==='turntable'){
     say(value?'Turntable spinning. Click again to stop at any angle.':'Turntable paused.');
    }else if(key==='idle'){
     if(!value&&group){group.scale.y=group.userData.baseScaleY??group.scale.y;}
     say(value?'Idle breathing and blink enabled.':'Idle motion paused.');
    }
   }
   persist();dirty=true;
  },
  onGearChange(slot,value){
   clearTimeout(charRefineTimer);charPreview=false;
   edit(()=>{
    if(slot==='__clear__'){state.gear={...CHARACTER_GEAR_DEFAULTS};}
    else{state.gear={...CHARACTER_GEAR_DEFAULTS,...(state.gear||{}),[slot]:value};state.edits=[...new Set([...state.edits,'gear:'+slot])];}
   });
   say(slot==='__clear__'?'Cleared all modular gear.':'Updated gear. Switch poses in Studio to watch it move with the rig.');
  },
  onMaterialChange(key,value){
   state.materials={...CHARACTER_MATERIAL_DEFAULTS,...(state.materials||{}),[key]:value};
   if(rawCharGroup&&three){
    const shade=(hex,k)=>'#'+new three.THREE.Color(hex).multiplyScalar(k).getHexString();
    const colors=resolveCharacterColors(state,shade);
    applyCharacterMaterials(three.THREE,rawCharGroup,state,colors);
    syncCharacterPresentation();
   }
   persist();dirty=true;
   say('Updated surface material.');
  },
  onRandomize(locks){
   clearTimeout(charRefineTimer);charPreview=false;
   const rolled=randomizeCharacter(state,locks,def.fields);
   edit(()=>{
    Object.assign(state.params,rolled.params);
    state.color=rolled.color;
    state.secondary=rolled.secondary;
    state.palette=rolled.palette;
    state.gear={...CHARACTER_GEAR_DEFAULTS,...(rolled.gear||{})};
    state.edits=[...new Set([...state.edits,'height','hairStyle','outfit','color','secondary','palette:hair'])];
   });
   fit();
   say('Rolled a new OC variation. Locked categories stayed untouched.');
  },
  onBlend(keyA,keyB,t){
   const a=CHARACTER_PRESETS[keyA],b=CHARACTER_PRESETS[keyB];
   if(!a||!b)return;
   clearTimeout(charRefineTimer);charPreview=false;
   const mixed=blendPresets(a,b,t,state.params);
   edit(()=>{
    Object.assign(state.params,mixed.params);
    state.color=mixed.color;
    state.secondary=mixed.secondary;
    state.edits=[...new Set([...state.edits,'height','shoulders','torso','waist','leg','arm','head','secondary'])];
   });
   fit();
   say(`Blended ${Math.round((1-t)*100)}% ${a.label} + ${Math.round(t*100)}% ${b.label}.`);
  },
  onProfileChange(field,value){
   state.profile={...CHARACTER_PROFILE_DEFAULTS,...(state.profile||{}),[field]:value};
   persist();
  },
  onSaveOc(){
   try{
    const {entry,roster}=saveOcToRoster(state);
    updateCharacterPanels?.(state.params,state.studio,state.background,state.gear,state.materials,state.profile,roster);
    say(`Saved "${entry.name}" to your OC roster (${roster.length} saved).`);
   }catch(err){say(err.message);}
  },
  onLoadOc(id){
   try{
    clearTimeout(charRefineTimer);charPreview=false;
    const loaded=loadOcFromRoster(id);
    edit(()=>{state=loaded;});
    fit();
    say(`Loaded "${loaded.profile?.name||'Untitled OC'}".`);
   }catch(err){say(err.message);}
  },
  onDeleteOc(id){
   const roster=deleteOcFromRoster(id);
   updateCharacterPanels?.(state.params,state.studio,state.background,state.gear,state.materials,state.profile,roster);
   say('Removed OC from local roster.');
  },
  async onCopyShare(inputEl){
   const code=encodeShareCode(state);
   if(inputEl)inputEl.value=code;
   try{await navigator.clipboard.writeText(code);say('Copied OC share code to clipboard.');}
   catch{inputEl?.select?.();say('Share code generated in the box. Copy it to share this OC.');}
  },
  onLoadShare(code){
   try{
    clearTimeout(charRefineTimer);charPreview=false;
    const loaded=decodeShareCode(code);
    edit(()=>{state=loaded;});
    fit();
    say(`Loaded shared OC "${loaded.profile?.name||'Untitled OC'}".`);
   }catch(err){say(err.message);}
  },
  async onExportSheet(){
   if(!three||!sceneKit||!group){say('Wait for the 3D scene to finish loading.');return;}
   try{
    const blob=await renderTurnaroundSheet(three.THREE,sceneKit,group,state);
    const slug=((state.profile?.name||'character').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))||'character';
    download(blob,`${slug}-sheet.png`);
    state.captured=true;persist();
    say('Turnaround character sheet PNG downloaded.');
   }catch(err){say('Sheet export failed: '+err.message);}
  }
 }):null;
 function applyInspection(){if(!group)return;group.traverse(object=>{if(!object.isMesh)return;for(const material of Array.isArray(object.material)?object.material:[object.material]){material.userData.studioColor??=material.color.getHex();material.userData.studioRoughness??=material.roughness;material.userData.studioMetalness??=material.metalness;material.color.setHex(inspection==='silhouette'?0x000000:material.userData.studioColor);material.roughness=inspection==='silhouette'?1:material.userData.studioRoughness;material.metalness=inspection==='silhouette'?1:material.userData.studioMetalness;material.wireframe=inspection==='wireframe';}});}
 function syncCharacterPresentation(){
  if(mode!=='character'||!rawCharGroup||!three||!sceneKit)return;
  const studio=state.studio||CHARACTER_STUDIO_DEFAULTS;
  const prevRotY=group?.rotation.y??turnAngle;
  if(group&&group!==rawCharGroup){sceneKit.scene.remove(group);disposeDesign(group);}
  else if(group===rawCharGroup){sceneKit.scene.remove(rawCharGroup);}
  applyExpression(rawCharGroup,studio.expression,0);
  const next=studio.pose&&studio.pose!=='apose'?poseCharacterGroup(three.THREE,rawCharGroup,state,studio.pose):rawCharGroup;
  next.rotation.y=prevRotY;
  next.userData.baseScaleY=next.scale.y;
  group=next;
  sceneKit.scene.add(group);
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  applyInspection();
  dirty=true;
 }
 function designSnapshot(){
  const previous=inspection,prevGroup=group,prevRot=group?.rotation.y??0;
  try{
   if(mode==='character'&&rawCharGroup){
    inspection='shaded';
    if(group&&group!==rawCharGroup){sceneKit.scene.remove(group);group=rawCharGroup;sceneKit.scene.add(group);}
    group.rotation.y=0;
    applyExpression(group,'neutral',0);
    applyInspection();
   }
   return snapshotDesign(three.THREE,group);
  }finally{
   if(mode==='character'&&rawCharGroup){
    inspection=previous;
    const studio=state.studio||CHARACTER_STUDIO_DEFAULTS;
    applyExpression(rawCharGroup,studio.expression,0);
    if(prevGroup&&prevGroup!==rawCharGroup){sceneKit.scene.remove(rawCharGroup);group=prevGroup;sceneKit.scene.add(group);}
    group.rotation.y=prevRot;
    applyInspection();
   }
  }
 }
 function persist(){try{localStorage.setItem(store,JSON.stringify(state));}catch{say('Browser storage is unavailable. Use Save project to keep your work.');}}
 function checkpoint(){undo.push(clone(state));if(undo.length>40)undo.shift();redo=[];}
 let lastCoalesce=0;
 function edit(fn,opts){const now=performance.now();if(!(opts?.coalesce&&undo.length&&now-lastCoalesce<400))checkpoint();if(opts?.coalesce)lastCoalesce=now;else lastCoalesce=0;playing=false;fn();state.saved=false;state.captured=false;state.exported=false;persist();refresh();}
 function updateFields(){for(const f of def.fields){const el=$(`[data-param="${f.key}"]`);if(el)el.value=state.params[f.key];const slider=$(`[data-slider="${f.key}"]`);if(slider)slider.value=state.params[f.key];}for(const n of host.querySelectorAll('[data-color]'))n.value=state[n.dataset.color];for(const n of host.querySelectorAll('[data-palette]'))n.value=state.palette?.[n.dataset.palette]||DEFAULT_CHARACTER_PALETTE[n.dataset.palette];$('[data-reflection]').value=state.reflection;$('[data-app]').value=state.app||'';const sc=$('[data-scheme]');if(sc&&state.scheme)sc.value=state.scheme;}
 function guide(){const text=level==='guided'?'Follow the three steps, then test your design.':level==='independent'?'Choose your own dimensions or appearance. Use the test criteria to guide your design.':def.extension;$('[data-level-note]').textContent=text;$('.d3w-guide').hidden=level!=='guided';}
 const specDone=new Set(state.missions||[]),specHints=new Set(),specNotes={};let specLast='';
 function updateSpecMissions(){
  const list=$('[data-spec-list]');if(!list)return;
  for(const id of state.missions||[])specDone.add(id);const items=specMissions(state);let fresh=null;
  for(const m of items)if(m.done&&!specDone.has(m.id)){specDone.add(m.id);specNotes[m.id]=m.explain;fresh=m;}
  state.missions=items.filter(m=>specDone.has(m.id)).map(m=>m.id);
  if(fresh){specLast=fresh.id;persist();$('[data-spec-live]').textContent=`Mission complete: ${fresh.title}. ${fresh.explain}`;}
  const active=items.find(m=>!specDone.has(m.id));
  list.innerHTML=items.map(m=>{const got=specDone.has(m.id),now=m===active;return `<li class="${got?'is-done':''}${now?' is-active':''}"><span aria-hidden="true">${got?'✓':'○'}</span> <b>${escape(m.title)}</b>${got?'<span class="d3w-sr-only"> (done)</span>':''}${now?`<p>${escape(m.task)}</p>${specHints.has(m.id)?`<p class="d3w-spec-hint">${escape(m.hint)}</p>`:`<button type="button" data-spec-hint="${m.id}">Hint</button>`}`:''}${got&&m.id===specLast&&specNotes[m.id]?`<p class="d3w-spec-why">${escape(specNotes[m.id])}</p>`:''}</li>`;}).join('')+(active?'':'<li class="d3w-spec-next">All missions met. Now make the same moves with typed numbers in your chosen software.</li>');
  $('[data-spec-count]').textContent=`· ${specDone.size} of ${items.length}`;
  // The controls column scrolls in the fitted layout: bring the new explanation into view there only.
  const note=fresh&&list.querySelector('.d3w-spec-why'),col=note&&list.closest('.d3w-controls');
  if(col&&col.scrollHeight>col.clientHeight){const gap=note.getBoundingClientRect().top-col.getBoundingClientRect().top;if(gap<0||gap>col.clientHeight*.45)col.scrollTop+=gap-12;}
 }
 host.addEventListener('click',e=>{const b=e.target.closest('[data-spec-hint]');if(!b)return;specHints.add(b.dataset.specHint);updateSpecMissions();});
 function updateMissions(){
  updateSpecMissions();
  if(mode!=='navigate')return;
  const checks={
   orbit:state.orbited,
   views:['front','side','top'].every(v=>state.views.includes(v)),
   zoom:state.zoomed,
   fit:state.fitted,
   proportions:['width','height','depth'].some(k=>state.edits.includes(k))
  };
  for(const [k,done] of Object.entries(checks)){
   const item=host.querySelector(`[data-m="${k}"]`);
   if(item){
    item.classList.toggle('is-done',!!done);
    item.textContent=(done?'✓ ':'○ ')+item.textContent.replace(/^[✓○]\s*/,'');
   }
  }
 }
 function applyScheme(s){
  state.scheme=s;persist();const hint=$('[data-scheme-hint]');if(!controls||!three)return;
  if(s==='blender'){
   controls.mouseButtons={LEFT:three.THREE.MOUSE.ROTATE,MIDDLE:three.THREE.MOUSE.ROTATE,RIGHT:three.THREE.MOUSE.PAN};
   if(hint)hint.textContent='Middle-drag: Orbit · Shift+Middle: Pan · Left-drag also orbits · Scroll: Zoom';
  } else if(s==='fusion'){
   controls.mouseButtons={LEFT:three.THREE.MOUSE.ROTATE,MIDDLE:three.THREE.MOUSE.PAN,RIGHT:three.THREE.MOUSE.ROTATE};
   if(hint)hint.textContent='Shift+Middle: Orbit · Middle-drag: Pan · Left-drag also orbits · Scroll: Zoom';
  } else {
   controls.mouseButtons={LEFT:three.THREE.MOUSE.ROTATE,MIDDLE:three.THREE.MOUSE.DOLLY,RIGHT:three.THREE.MOUSE.PAN};
   if(hint)hint.textContent='Left-drag: Orbit · Right-drag: Pan · Scroll: Zoom';
  }
  if(hint && sceneKit.touch)hint.textContent='Drag to orbit · Pinch to zoom · Slide two fingers to pan'+(mode==='sculpt'?' · Turn Brush off to move the camera':'');
 }
 if(mode==='character'){
  $('[data-hair-motion]').addEventListener('click',()=>{if(!group?.userData.hairSimulation){say('Turn on Dynamic hair and set Hair volume above zero first.');return;}hairRunning=!hairRunning;const button=$('[data-hair-motion]');button.textContent=hairRunning?'Pause hair motion':'Play hair motion';button.setAttribute('aria-pressed',String(hairRunning));say(hairRunning?'Hair simulation playing. Try a gust or adjust stiffness and damping.':'Hair motion paused. You can inspect or capture this pose.');});
  $('[data-hair-gust]').addEventListener('click',()=>{if(!group?.userData.hairSimulation){say('Turn on Dynamic hair and set Hair volume above zero first.');return;}group.userData.hairSimulation.gust();if(!hairRunning)$('[data-hair-motion]').click();say('Gust applied. Watch the locks move and settle.');});
 }
 function refresh(){updateFields();
 if(mode==='sculpt'){
   $('[data-sculpt-base]').value=state.sculptBase||'meadow';
   $('[data-action="heightmap"]').hidden=isProp(state.sculptBase);
 }updateCharacterPanels?.(state.params,state.studio,state.background,state.gear,state.materials,state.profile,mode==='character'?listSavedOcs():undefined);
 if(mode==='materials')for(const b of host.querySelectorAll('[data-material-preset]')){const p=MATERIAL_PRESETS[b.dataset.materialPreset];b.setAttribute('aria-pressed',String(state.color===p.color&&Object.entries(p.params).every(([k,v])=>state.params[k]===v)));}
 if(mode==='character')for(const button of host.querySelectorAll('[data-character-preset]')){const preset=CHARACTER_PRESETS[button.dataset.characterPreset];button.setAttribute('aria-pressed',String(Object.entries(preset.params).every(([key,value])=>state.params[key]===value)&&(![1,2,3].includes(state.params.artStyle)||state.color===preset.color)&&state.secondary===preset.secondary));}if(compositeStudio)compositeStudio.syncUI();if(three&&sceneKit)rebuild();dirty=true;host.dataset.revision=String(undo.length);host.dataset.mode=mode;
 const cut=$('[data-action="cut"]');if(cut){const opLabel=['Difference','Union','Intersect'][Math.round(state.params.operation||0)]||'Difference';cut.textContent=(state.cut?'Remove ':'Apply ')+opLabel;cut.setAttribute('aria-pressed',String(state.cut));}
 const wireBtn=$('[data-action="wireframe"]');if(wireBtn)wireBtn.setAttribute('aria-pressed',String(propWire));
 const rawBtn=$('[data-action="raw-toggle"]');if(rawBtn){rawBtn.setAttribute('aria-pressed',String(compositeRaw));rawBtn.textContent=compositeRaw?'Show graded':'Compare raw';}
 const play=$('[data-action="play"]');if(play){play.textContent=playing?'Pause my action':'Play my action';play.setAttribute('aria-pressed',String(playing));}
 const keys=$('[data-keys]');if(keys)keys.innerHTML=state.keys.map(k=>`<li>Time ${k.time.toFixed(2)} · ${k.angle}°</li>`).join('')||'<li>No keys yet. Choose a time and pose, then add a key.</li>';
 $('[data-action="undo"]').disabled=!undo.length;$('[data-action="redo"]').disabled=!redo.length;$('[data-checks]').replaceChildren();$('[data-completion]').textContent='';
 $('[data-description]').textContent=`${def.technique}. ${def.fields.map(f=>`${f.label}: ${state.params[f.key]}`).join('; ')}. ${mode==='sculpt'?state.strokes.length+' mesh strokes.':''}`;
 if(mode==='procedural')updatePatternReadout();
 updateMissions();
 }
 function updatePatternReadout(){
  const motion=$('[data-nature-motion]');
  motion.hidden=state.params.shape<21;
  motion.textContent=natureRunning?'Pause motion':'Play motion';
  for(const key of ['layout','field','twist']){
   for(const el of host.querySelectorAll(`[data-param="${key}"],[data-slider="${key}"]`))el.disabled=state.params.shape>=17;
  }
  const variant = $('[data-pattern-variant]');
  variant.value = state.params.shape >= 4 ? String(state.params.shape) : '';
  for (const button of host.querySelectorAll('[data-pattern-preset]')) {
   button.setAttribute('aria-pressed', String(variants[button.dataset.patternPreset].some(([,id]) => id === state.params.shape)));
  }
  $('[data-param="shape"]').options[3].disabled=!state.imported;
  for(const control of host.querySelectorAll('[data-param="seed"],[data-slider="seed"]'))control.disabled=state.params.shape<17 && state.params.field!==3;
  $('[data-pattern-current]').textContent=describePattern(state.params);
  $('[data-pattern-baseline]').textContent=patternBaseline;
  $('[data-pattern-baseline-row]').hidden=!patternBaseline;
  $('[data-action="clear-pattern"]').disabled=!patternBaseline;
 }
 $('[data-nature-motion]')?.addEventListener('click',()=>{natureRunning=!natureRunning;updatePatternReadout();});
 for(const button of host.querySelectorAll('[data-pattern-preset]'))button.addEventListener('click',()=>{
  const name=button.dataset.patternPreset;
  edit(()=>{
   state.params={...freshState(mode).params,...presets[name]};
   state.edits=Object.keys(presets[name]);
  });
  fit();
  say(`${name} loaded. Pin its measurements, then change one input.`);
 });
 $('[data-pattern-variant]')?.addEventListener('change',event=>{
  const shape=Number(event.target.value);
  const family=Object.keys(variants).find(key=>variants[key].some(([,id])=>id===shape));
  edit(()=>{
   state.params={...freshState(mode).params,...presets[family],shape};
   if(shape===15)Object.assign(state.params,{field:2,variation:.85,width:1.4});
   state.edits=Object.keys(presets[family]);
  });
  fit();
  say(event.target.selectedOptions[0].textContent+' loaded.');
 });
 $('[data-pattern-file]')?.addEventListener('change',async event=>{
  const file=event.target.files[0];
  event.target.value='';
  if(!file)return;
  try{
   if(!three)throw Error('Wait for the 3D preview to load before importing a mesh.');
   if(file.size>2000000)throw Error('Choose an OBJ smaller than 2 MB.');
   const root=new three.OBJLoader().parse(await file.text());
   let source;
   try{source=importPatternSource(three.THREE,root);}
   finally{disposeDesign(root);}
   edit(()=>{state.imported=[source];state.params.shape=3;});
   fit();
   say('OBJ imported as your source shape. Change the layout to see the same mesh repeated by a different rule.');
  }catch(error){say(error.message);}
 });
 for(const input of host.querySelectorAll('[data-param],[data-slider]'))input.addEventListener(input.dataset.slider?'input':'change',()=>{
 const key=input.dataset.param||input.dataset.slider,f=def.fields.find(f=>f.key===key),v=Number(input.value);
 if(input.value===''||!Number.isFinite(v)||v<f.min||v>f.max){input.setAttribute('aria-invalid','true');say(`Enter ${f.label} between ${f.min} and ${f.max}.`);return;}
 input.removeAttribute('aria-invalid');if(state.params[key]===v)return;
 if(mode==='character'){
  clearTimeout(charRefineTimer);
  charPreview=Boolean(input.dataset.slider);
  if(charPreview)charRefineTimer=setTimeout(()=>{charPreview=false;if(three&&sceneKit)rebuild();},180);
 }
 edit(()=>{state.params[key]=f.step===1?Math.round(v):v;if(mode==='animation'&&key==='time'&&state.keys.length)state.params.angle=keyAngle(state.keys,v);state.edits=[...new Set([...state.edits,key])];if(mode==='modular'&&['offset','module'].includes(key))state.snapped=false;});if(mode==='procedural'&&key==='layout')fit();say('Design updated. Inspect the result from another view.');
 });
 for(const input of host.querySelectorAll('[data-color]'))input.addEventListener('change',()=>{clearTimeout(charRefineTimer);charPreview=false;edit(()=>{state[input.dataset.color]=input.value;state.edits=[...new Set([...state.edits,input.dataset.color])];});});
 for(const input of host.querySelectorAll('[data-palette]'))input.addEventListener('change',()=>{clearTimeout(charRefineTimer);charPreview=false;edit(()=>{state.palette={...DEFAULT_CHARACTER_PALETTE,...(state.palette||{}),[input.dataset.palette]:input.value};state.edits=[...new Set([...state.edits,'palette:'+input.dataset.palette])];});});
 $('[data-reset-palette]')?.addEventListener('click',()=>{clearTimeout(charRefineTimer);charPreview=false;edit(()=>{state.palette={...DEFAULT_CHARACTER_PALETTE};state.edits=[...new Set([...state.edits,'palette:hair'])];});say('Extra palette colors reset to defaults.');});
 for(const button of host.querySelectorAll('[data-character-preset]'))button.addEventListener('click',()=>{clearTimeout(charRefineTimer);charPreview=false;const preset=CHARACTER_PRESETS[button.dataset.characterPreset];edit(()=>{Object.assign(state.params,{artStyle:0},preset.params);if([1,2,3].includes(state.params.artStyle))state.color=preset.color;state.secondary=preset.secondary;state.edits=[...new Set([...state.edits,...Object.keys(preset.params),'color','secondary'])];});fit();for(const b of host.querySelectorAll('[data-character-preset]'))b.setAttribute('aria-pressed',String(b===button));say(`${preset.label} loaded. Adjust any feature to make this character your own.`);});
 for(const button of host.querySelectorAll('[data-furniture-preset]'))button.addEventListener('click',()=>{const preset=FURNITURE_PRESETS[button.dataset.furniturePreset];edit(()=>{Object.assign(state.params,preset.params);state.color=preset.color;state.secondary=preset.secondary;state.edits=[...new Set([...state.edits,...Object.keys(preset.params),'color','secondary'])];});fit();for(const b of host.querySelectorAll('[data-furniture-preset]'))b.setAttribute('aria-pressed',String(b===button));say(`${preset.label} loaded. Adjust its proportions and details to make the design your own.`);});
 for(const button of host.querySelectorAll('[data-material-preset]'))button.addEventListener('click',()=>{const preset=MATERIAL_PRESETS[button.dataset.materialPreset];edit(()=>{Object.assign(state.params,preset.params);state.color=preset.color;state.edits=[...new Set([...state.edits,...Object.keys(preset.params),'color'])];});for(const b of host.querySelectorAll('[data-material-preset]'))b.setAttribute('aria-pressed',String(b===button));say(`${preset.label} loaded. Change one property and describe what happens to the highlight.`);});
 $('[data-level]').addEventListener('change',e=>{level=e.target.value;guide();});
 $('[data-scheme]')?.addEventListener('change',e=>{applyScheme(e.target.value);say(`Control scheme: ${e.target.options[e.target.selectedIndex].text.split(' ')[0]}.`);});
 $('[data-reflection]').addEventListener('input',e=>{state.reflection=e.target.value;persist();});
 $("[data-app]").value=state.app||'';
 $('[data-app]').addEventListener('input',e=>{state.app=e.target.value.slice(0,100);persist();});
 $('[data-sculpt-base]')?.addEventListener('change',event=>{
   edit(()=>{state.sculptBase=event.target.value;});
   fit();
   say('Base changed. Your brush strokes carry over.');
 });
 function chooseBrush(value){brush=value;
 $('[data-level-control]').hidden=value!=='level';
 $('[data-sculpt-orbit]').setAttribute('aria-pressed',String(!pointerStroke));const select=$('[data-brush]');if(select)select.value=value;for(const b of host.querySelectorAll('[data-sculpt-tool]'))b.setAttribute('aria-pressed',String(pointerStroke&&b.dataset.sculptTool===value));}
 $('[data-sculpt-orbit]')?.addEventListener('click',()=>{if(pointerStroke)actions.brushmode();});
 $('[data-sculpt-symmetry]')?.addEventListener('click',()=>{sculptSym=!sculptSym;$('[data-sculpt-symmetry]').setAttribute('aria-pressed',String(sculptSym));if(mirrorRing)mirrorRing.visible=false;dirty=true;say(sculptSym?'X Symmetry enabled for brush strokes.':'X Symmetry disabled.');});
 $('[data-brush]')?.addEventListener('change',e=>chooseBrush(e.target.value));
 for(const b of host.querySelectorAll('[data-sculpt-tool]'))b.addEventListener('click',()=>{chooseBrush(b.dataset.sculptTool);if(!pointerStroke)actions.brushmode();say(`${brush} brush ready. Drag on the surface; hold Shift to smooth.`);});
 for(const b of host.querySelectorAll('[data-print-angle]'))b.addEventListener('click',()=>{const ang=Number(b.dataset.printAngle);edit(()=>{state.params.angle=ang;state.edits=[...new Set([...state.edits,'angle'])];});say(`Bracket rotated to ${ang}°. Check red overhang areas and bed contact.`);});
 function stroke(x=state.params.brushX,z=state.params.brushZ,type=brush,gesture=false){
 if(state.strokes.length>=400){say('This surface has reached 400 brush samples. Save or export your work, or undo a stroke before continuing.');return;}
 const target=type==='level'?$('[data-level-height]').valueAsNumber:null;
 if(type==='level'&&(!Number.isFinite(target)||Math.abs(target)>4)){say('Enter a target height between −4 and 4.');return;}
 if(!gesture||!gestureStarted)checkpoint();
 if(gesture)gestureStarted=true;
 state.strokes.push({type,x,z,...(sculptSym?{sym:true}:{}),...(type==='level'?{target}:{}),radius:state.params.radius,strength:state.params.strength});
 state.edits=[...new Set([...state.edits,'strength'])];state.saved=false;state.captured=false;state.exported=false;persist();refresh();
 say(`${type} applied · ${state.strokes.length}/400 brush samples. Undo restores the whole drag.`);
 }
 /* The workshop's mesh as the same STL "Export STL" writes (mm, Z up). */
 function stlBytes(){return writeBinaryStl(toPrintSpace(designSnapshot()),'3D Design workshop: mm, Z-up');}
 /* Called straight from the click: sendAndOpen opens the tab before its first
    await, so the browser doesn't block it as a pop-up. */
 function handOff(page,tool){if(!group){say('3D is unavailable. Export your model in your chosen app.');return;}let bytes;try{bytes=stlBytes();}catch(error){say(error.message);return;}const opening=sendAndOpen(new URL(page,ROOT).href,{bytes,filename:mode+'.stl',from:def.title});state.exported=true;persist();say(`Opening your model in ${tool} in a new tab.`);opening.catch(error=>say(error.message));}
 const actions={
 undo(){if(undo.length){redo.push(clone(state));state=undo.pop();playing=false;persist();refresh();say('Previous design restored.');}},
 redo(){if(redo.length){undo.push(clone(state));state=redo.pop();persist();refresh();say('Design change restored.');}},
 reset(){edit(()=>{state=freshState(mode);});say('Starter restored. Undo brings your design back.');},
 cut(){edit(()=>{state.cut=!state.cut;});say('Boolean operation updated. Inspect the opening from front and side.');},
 wireframe(){propWire=!propWire;$('[data-action="wireframe"]')?.setAttribute('aria-pressed',String(propWire));if(group)group.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.wireframe=propWire;});dirty=true;say(propWire?'Wireframe overlay on: inspect bevel segment loops.':'Wireframe overlay off.');},
 'raw-toggle'(){compositeRaw=!compositeRaw;rebuild();refresh();say(compositeRaw?'Showing raw ungraded render.':'Showing color-graded composite.');},
 snap(){edit(()=>{state.params.offset=Math.round(state.params.offset/state.params.module)*state.params.module;state.snapped=true;state.edits=[...new Set([...state.edits,'offset'])];});say('Wall snapped to the nearest grid module.');},
 stroke(){stroke();},
 brushmode(){pointerStroke=!pointerStroke;chooseBrush(brush);if(controls)controls.enabled=!pointerStroke;if(brushRing)brushRing.visible=false;if(mirrorRing)mirrorRing.visible=false;dirty=true;canvas.style.cursor=pointerStroke?'crosshair':'grab';const b=$('[data-action="brushmode"]');b.setAttribute('aria-pressed',String(pointerStroke));b.textContent='Brush mode: '+(pointerStroke?'on':'off');say(pointerStroke?'Drag on the surface to sculpt. Numeric brush controls also work.':'Camera orbit restored.');},
 key(){edit(()=>{state.keys=state.keys.filter(k=>Math.abs(k.time-state.params.time)>.001);state.keys.push({time:state.params.time,angle:state.params.angle});state.keys.sort((a,b)=>a.time-b.time);state.edits=[...new Set([...state.edits,'angle'])];});say('Your pose is keyed at the selected time.');},
 'remove-key'(){edit(()=>{state.keys=state.keys.filter(k=>Math.abs(k.time-state.params.time)>.001);});say('Keyframe removed at the selected time.');},
 play(){if(state.keys.length<2){say('Add at least two keyframes before playing.');return;}playing=!playing;state.played=true;persist();const b=$('[data-action="play"]');b.textContent=playing?'Pause my action':'Play my action';b.setAttribute('aria-pressed',String(playing));say(playing?'Playing only the keyframes you authored.':'Playback paused.');},
 save(){state.saved=true;persist();const project=clone(state);if(group&&!Object.hasOwn(worldNames,state.sculptBase)&&!(mode==='procedural'&&state.params.shape===3))project.snapshot=designSnapshot();download(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),mode+'.design3d.json');say(mode==='procedural'?'Editable project downloaded. Open it in the studio to continue or share it with a classmate.':'Editable project downloaded. Open it here to continue; use its OBJ mesh in other apps.');},
 source(){$('[data-pattern-file]').click();},
 'pin-pattern'(){patternBaseline=describePattern(state.params);updatePatternReadout();say('Pattern measurements pinned. Change one input and compare.');},
 'clear-pattern'(){patternBaseline='';updatePatternReadout();$('[data-action="pin-pattern"]').focus();say('Pinned measurements cleared.');},
 heightmap(){
   if(!group || isProp(state.sculptBase)){say('Choose a terrain base with an active 3D view.');return;}
   const {canvas:map,min,max}=heightmap(group.children[0].geometry.attributes.position);
   const name=state.sculptBase||'meadow';
   map.toBlob(blob=>{
     if(!blob){say('Heightmap export failed. Try again.');return;}
     download(blob,`${name}_min${min.toFixed(4)}_max${max.toFixed(4)}.png`);
     say(`${map.width} × ${map.height} heightmap downloaded. Black and white elevations are in the filename.`);
   },'image/png');
 },
 async glb(){
  if(!three||!group){say('The 3D scene is unavailable.');return;}
  const button=$('[data-action="glb"]');
  button.disabled=true;
  const {params, color, secondary, imported}=state;
  const revision=JSON.stringify([params,state.sculptBase,state.strokes]);
  const filename=mode==='sculpt'?(state.sculptBase||'meadow')+'.glb':mode==='procedural'?'pattern.glb':mode+'.glb';
  const model=buildDesign(three.THREE,state,texture);
  const removePreviews=[];model.traverse(o=>{if(o.userData?.preview)removePreviews.push(o);});
  for(const o of removePreviews){o.removeFromParent();o.traverse(c=>{c.geometry?.dispose();c.material?.dispose?.();});}
  try{
   const {GLTFExporter}=await import('../../vendor/three-extras.min.js');
   const bytes=await new GLTFExporter().parseAsync(model,{binary:true});
   download(new Blob([bytes],{type:'model/gltf-binary'}),filename);
   if(JSON.stringify([state.params,state.sculptBase,state.strokes])===revision&&state.color===color&&state.secondary===secondary&&state.imported===imported){state.exported=true;persist();}
   say('Color GLB downloaded. Import it as a glTF model in Blender or another 3D app.');
  }catch(error){say(`Could not export GLB. ${error.message}`);}
  finally{disposeDesign(model);button.disabled=false;}
 },
 open(){$('[data-file]').click();},
 export(){if(!group){say('The 3D scene is unavailable. Use your chosen app for geometry export.');return;}download(new Blob([toObj(designSnapshot())],{type:'text/plain'}),mode+'.obj');state.exported=true;persist();say('OBJ downloaded: geometry and UVs, without packaged materials, bones or animation. Check size on import.');},
 stl(){if(!group){say('3D is unavailable. Export your model in your chosen app.');return;}download(new Blob([stlBytes()],{type:'model/stl'}),mode+'.stl');state.exported=true;persist();say('STL exported in millimeters with Z up. Verify size, supports and separate parts in your slicer; the print remains untested.');},
 workbench(){handOff('workbench.html','Workbench');},
 playtest(){
  if(!three){say('Wait for the 3D scene to finish loading.');return;}
  const slug=(state.profile?.name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'my-character';
  say('Rigging your character for the testing ground…');
  sendAndOpen(new URL('game-studio.html',ROOT).href,async()=>({bytes:await characterGlb(three.THREE,clone(state)),filename:slug+'.glb',from:def.title}))
   .then(()=>say('Your character is in Game Studio 3D, in a new tab. Change it here and press Playtest in 3D again to update it.'))
   .catch(error=>say('Playtest could not start: '+error.message));
 },
 printprep(){handOff('print-prep.html','Print Prep');},
 capture(){if(!sceneKit)return;const finishCapture=blob=>{if(blob){download(blob,mode+'.png');state.captured=true;persist();say('Finished Composite PNG exported from the GPU pipeline.');}};if(compositeStudio){compositeStudio.captureBlob(finishCapture);return;}render();const src=sceneKit.renderer.domElement;src.toBlob(finishCapture,'image/png');},
 texture(){if(!texture)return;downloadTexture();},
 check(){if(!group||host.dataset.ready!=='true'){say('The 3D scene is unavailable. Complete and test the technique in your chosen app.');return;}const checks=checkState(state);$('[data-checks]').innerHTML=checks.map(([text,pass])=>`<li>${pass?'✓':'○'} ${escape(text)}</li>`).join('');const pass=checks.every(c=>c[1]);$('[data-completion]').textContent=pass?'Workshop checkpoint met. Save the project and verify its use in your chosen app.':'Keep designing: complete the open checks, then test again.';host.dataset.check=pass?'pass':'revise';say(pass?'Practice criteria met. These checks do not certify a production asset or physical print.':'Design needs another revision. See the open checks.');}
 };
 for(const button of host.querySelectorAll('[data-action]'))button.addEventListener('click',()=>actions[button.dataset.action]?.());
 $('[data-file]').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>6000000)throw Error('Choose a project smaller than 6 MB.');const raw=JSON.parse(await file.text()),loaded=validateState(raw);if(loaded.mode===mode){edit(()=>{state=loaded;});if(mode==='procedural')fit();say('Editable project reopened.');}else if(['navigate','transform','boolean'].includes(mode)&&['navigate','transform','boolean'].includes(loaded.mode)){
 edit(()=>{
  for(const k of ['width','height','depth']){
   if(Number.isFinite(loaded.params?.[k])){
    const f=def.fields.find(field=>field.key===k);
    if(f)state.params[k]=Math.max(f.min,Math.min(f.max,loaded.params[k]));
    else if(mode==='boolean'&&k==='depth')state.params.depth=loaded.params.depth;
   }
  }
  if(loaded.color)state.color=loaded.color;
  if(loaded.secondary)state.secondary=loaded.secondary;
  state.edits=[...new Set([...state.edits,'width','height',...(state.params.depth?['depth']:[])])];
 });fit();say(`Imported model proportions from ${WORKSHOPS[loaded.mode].title}. Continue your design.`);
 }else if(['materials','composite','uv'].includes(mode)){
 const source=buildDesign(three.THREE,loaded,texture);const model=snapshotDesign(three.THREE,source);disposeDesign(source);edit(()=>{state.imported=model;});fit();say('Your existing model is ready for this presentation or UV exercise. Original recipe remains in its saved file.');
 }else{throw Error('This project is for '+WORKSHOPS[loaded.mode].title+'. Open it in that workshop, or in another Chapter 1 foundation workshop to reuse the model.');}}catch(error){say(error.message);}e.target.value='';});
 function checkerTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
  const pat=Math.round(state.params.pattern||0), wear=state.params.wear??.15;
  ctx.fillStyle=state.secondary;ctx.fillRect(0,0,256,256);
  if(pat===1){ // Brick / Tile
   ctx.fillStyle=state.color;
   for(let row=0;row<8;row++){const off=(row%2)*32;for(let col=-1;col<4;col++)ctx.fillRect(col*64+off+3,row*32+3,58,26);}
  } else if(pat===2){ // Wood planks
   for(let row=0;row<4;row++){
    ctx.fillStyle=row%2?state.color:state.secondary;ctx.fillRect(0,row*64+2,256,60);
    ctx.fillStyle='rgba(0,0,0,0.16)';ctx.fillRect(0,row*64,256,3);
    for(let g=0;g<7;g++){ctx.fillStyle=g%2?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.08)';ctx.fillRect(0,row*64+6+g*8,256,2);}
   }
  } else if(pat===3){ // Brushed metal
   const grad=ctx.createLinearGradient(0,0,256,256);grad.addColorStop(0,state.color);grad.addColorStop(.5,state.secondary);grad.addColorStop(1,state.color);
   ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
   for(let y=0;y<256;y+=3){ctx.fillStyle=y%6?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.07)';ctx.fillRect(0,y,256,1);}
  } else if(pat===4){ // Stone grid
   ctx.fillStyle=state.color;
   for(let y=0;y<4;y++)for(let x=0;x<4;x++)ctx.fillRect(x*64+4,y*64+4,56,56);
  } else { // Checker
   ctx.fillStyle=state.color;for(let y=0;y<8;y++)for(let x=0;x<8;x++)if((x+y)%2)ctx.fillRect(x*32,y*32,32,32);
  }
  if(wear>0){
   for(let i=0;i<Math.round(wear*360);i++){
    const sx=(i*73)%256, sy=(i*137)%256, sz=2+(i%4);
    ctx.fillStyle=i%2?`rgba(255,255,255,${(wear*.22).toFixed(2)})`:`rgba(0,0,0,${(wear*.25).toFixed(2)})`;
    ctx.fillRect(sx,sy,sz,1);
   }
  }
  const t=new three.THREE.CanvasTexture(canvas);t.colorSpace=three.THREE.SRGBColorSpace;t.wrapS=t.wrapT=three.THREE.RepeatWrapping;t.repeat.set(state.params.repeat??1,state.params.repeat??1);return t;
 }
 function downloadTexture(){const names=['checker','brick','wood','metal','stone'];const name=(names[Math.round(state.params.pattern||0)]||'surface')+'-texture.png';texture.image.toBlob(blob=>{if(blob){download(blob,name);state.exported=true;persist();say('Base tile exported. Repeat count is a material setting in the destination app.');}},'image/png');}
 function applyCompositeLook(){
  if(mode!=='composite'||!sceneKit||compositeStudio)return;
  const src=sceneKit.renderer.domElement, vig=$('[data-vignette]');
  if(compositeRaw){src.style.filter='';if(vig)vig.hidden=true;sceneKit.renderer.toneMappingExposure=1;return;}
  const c=state.params.contrast??1,sat=state.params.saturation??1,w=state.params.warmth??0,bl=state.params.bloom??0,v=state.params.vignette??.2;
  src.style.filter=`contrast(${c}) saturate(${sat}) ${w>=0?`sepia(${(w*.38).toFixed(2)})`:`hue-rotate(${(w*16).toFixed(1)}deg)`} brightness(${(1+bl*.15).toFixed(2)})`;
  if(vig){vig.hidden=v<=0;vig.style.setProperty('--vig',String(v));}
 }
 let charWorker=null,charWorkerBroken=false,charJobId=0,charInFlight=false,charPendingFit=false,charPreview=false,charRefineTimer=null,charMounted=false;
 function applyCharacterGroup(next){
  if(group&&group!==rawCharGroup){sceneKit.scene.remove(group);disposeDesign(group);}
  if(rawCharGroup){sceneKit.scene.remove(rawCharGroup);disposeDesign(rawCharGroup);}
  rawCharGroup=next;
  group=null;
  syncCharacterPresentation();
 }
 function ensureCharacterWorker(){
  if(charWorker||charWorkerBroken||typeof Worker!=='function')return charWorker;
  try{
   charWorker=new Worker(new URL('./character-worker.mjs',import.meta.url),{type:'module'});
   charWorker.addEventListener('message',event=>{
    const msg=event.data;
    if(!msg||msg.id!==charJobId)return;
    charInFlight=false;
    if(msg.error){charWorkerBroken=true;charWorker?.terminate();charWorker=null;rebuild();return;}
    if(!three||!sceneKit||mode!=='character')return;
    const THREE=three.THREE,shade=(hex,k)=>'#'+new THREE.Color(hex).multiplyScalar(k).getHexString();
    const colors=resolveCharacterColors(state,shade);
    const next=new THREE.Group();
    assembleHumanoidGroup(THREE,next,state,colors,msg.body,msg.head,msg.features,msg.layout);
    applyCharacterGroup(next);
    if(charPendingFit){charPendingFit=false;fit();}
   });
   charWorker.addEventListener('error',()=>{
    charWorkerBroken=true;charInFlight=false;charWorker?.terminate();charWorker=null;
    if(three&&sceneKit)rebuild();
   });
  }catch{charWorkerBroken=true;charWorker=null;}
  return charWorker;
 }
 function rebuild(){
  if(mode==='character'){
   applyCharacterLighting(sceneKit,state.studio||CHARACTER_STUDIO_DEFAULTS,state.background);
  }else if(compositeStudio){
   compositeStudio.syncLights();
  }else{
   const angle=(state.params.light??45)*Math.PI/180;
   sceneKit.light.position.set(Math.cos(angle)*8,state.params.lightHeight??8,Math.sin(angle)*8);
   sceneKit.light.intensity=state.params.intensity??2;
   if(sceneKit.fill)sceneKit.fill.intensity=state.params.fill??.7;
   if(mode==='materials'){sceneKit.world.intensity=state.params.ambient;sceneKit.rim.intensity=state.params.rim;}
   sceneKit.renderer.setClearColor(state.background);
  }
  if(!compositeStudio)sceneKit.renderer.toneMappingExposure=state.params.exposure??1;
  applyCompositeLook();
  if(compositeStudio){
   const nextKey=`${Math.round(state.params.subject||0)}|${state.color}|${state.secondary}|${state.imported?.length||0}`;
   if(group && nextKey===compGeoKey){dirty=true;return;}
   compGeoKey=nextKey;
  }
  const isHumanoid=mode==='character'&&(state.params.artStyle===0||state.params.artStyle===4)&&state.studio?.meshMode!=='quad';
  if(isHumanoid&&charMounted&&ensureCharacterWorker()){
   const shade=(hex,k)=>'#'+new three.THREE.Color(hex).multiplyScalar(k).getHexString();
   const colors=resolveCharacterColors(state,shade);
   const {bodyKey,headKey}=characterCacheKeys(state.params,colors);
   const id=++charJobId;charInFlight=true;
   charWorker.postMessage({id,params:{...state.params},colors,bodyKey,headKey,bodyCell:charPreview?.06:.045,headCell:charPreview?.028:.02});
   return;
  }
  charJobId++;charInFlight=false;
  if(mode==='character'){
   const next=buildDesign(three.THREE,state,texture);
   applyCharacterGroup(next);
   charMounted=true;
   return;
  }
  if(group){sceneKit.scene.remove(group);disposeDesign(group);}texture?.dispose();texture=checkerTexture();group=buildDesign(three.THREE,state,texture);sceneKit.scene.add(group);if(mode==='props'){group.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])m.wireframe=propWire;});}if(mode==='print'&&group.userData.printStats){const s=group.userData.printStats;$('[data-unit-note]').textContent=`mm · Bed contact: ${s.bedArea} mm² · >45° overhang: ${s.overhangTris} faces (${s.overhangPct}%)`;}dirty=true;}
 function frameCharacter(kind){
  if(!group||!controls)return;
  sceneKit.syncSize();
  const bounds=new three.THREE.Box3().setFromObject(group),size=bounds.getSize(new three.THREE.Vector3()),center=bounds.getCenter(new three.THREE.Vector3());
  const fovRad=sceneKit.camera.fov*Math.PI/180;
  let targetY=center.y,dist=baseline||8,dir=[.28,.12,1];
  if(kind==='bust'){targetY=bounds.min.y+size.y*.74;dist=(size.y*.52)/(2*Math.tan(fovRad/2))*1.25;}
  else if(kind==='face'){targetY=bounds.min.y+size.y*.86;dist=(size.y*.28)/(2*Math.tan(fovRad/2))*1.18;dir=[.12,.04,1];}
  else if(kind==='back'){targetY=center.y;dist=baseline||8;dir=[-.25,.18,-1];}
  controls.target.set(center.x,targetY,center.z);
  sceneKit.camera.position.copy(controls.target).add(new three.THREE.Vector3(...dir).normalize().multiplyScalar(dist));
  controls.update();dirty=true;
  if(kind==='back')state.views=[...new Set([...state.views,'side'])];
  say(kind==='bust'?'Bust framing.':kind==='face'?'Face close-up.':'Back view.');
 }
 for(const b of host.querySelectorAll('[data-frame]'))b.addEventListener('click',()=>frameCharacter(b.dataset.frame));
 function fit(){if(!group)return;if(charInFlight){charPendingFit=true;return;}sceneKit.syncSize();const bounds=new three.THREE.Box3().setFromObject(group),size=bounds.getSize(new three.THREE.Vector3()),center=bounds.getCenter(new three.THREE.Vector3()),radius=mode==='character'?Math.max(size.y/(2*Math.tan(sceneKit.camera.fov*Math.PI/360)),size.x/(2*Math.tan(sceneKit.camera.fov*Math.PI/360)*sceneKit.camera.aspect))*1.32:Math.max(size.length()/2,1)/Math.sin(sceneKit.camera.fov*Math.PI/360)/Math.min(1,sceneKit.camera.aspect)*(mode==='materials'?.85:mode==='composite'?.82:1.25);controls.target.copy(center);sceneKit.camera.position.copy(center).add(new three.THREE.Vector3(...(mode==='character'?[.55,.32,1]:mode==='composite'?[.52,.22,1]:[1,.7,1])).normalize().multiplyScalar(radius));sceneKit.camera.far=Math.max(1000,radius*20);sceneKit.camera.updateProjectionMatrix();controls.update();dirty=true;baseline=radius;state.fitted=true;updateMissions();}
 function view(name){if(!controls)return;const center=controls.target,radius=baseline||8,vectors={front:[0,.001,1],side:[1,.001,0],top:[0,1,.001],perspective:[1,.7,1]};sceneKit.camera.position.copy(center).add(new three.THREE.Vector3(...vectors[name]).normalize().multiplyScalar(radius));controls.update();state.views=[...new Set([...state.views,name])];persist();dirty=true;updateMissions();say(name+' view. Object dimensions have not changed.');for(const b of host.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===name));}
 for(const b of host.querySelectorAll('[data-view]'))b.addEventListener('click',()=>view(b.dataset.view));
 for(const b of host.querySelectorAll('[data-zoom]'))b.addEventListener('click',()=>{if(!controls)return;sceneKit.camera.position.sub(controls.target).multiplyScalar(b.dataset.zoom==='in'?.8:1.25).add(controls.target);controls.update();state.zoomed=true;updateMissions();dirty=true;});
 $('[data-fit]').addEventListener('click',fit);
 const canvas=$('[data-canvas]');canvas.addEventListener('keydown',e=>{if(!controls)return;const a=sceneKit.camera.position.clone().sub(controls.target),spherical=new three.THREE.Spherical().setFromVector3(a);const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='];if(!keys.includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')spherical.theta-=.15;if(e.key==='ArrowRight')spherical.theta+=.15;if(e.key==='ArrowUp')spherical.phi=Math.max(.05,spherical.phi-.15);if(e.key==='ArrowDown')spherical.phi=Math.min(Math.PI-.05,spherical.phi+.15);if(['+','='].includes(e.key)){spherical.radius*=.9;state.zoomed=true;}if(e.key==='-'){spherical.radius*=1.1;state.zoomed=true;}sceneKit.camera.position.setFromSpherical(spherical).add(controls.target);controls.update();dirty=true;state.orbited=true;updateMissions();});
 function pointerSculpt(e,apply=false){
 if(!pointerStroke||!group||mode!=='sculpt')return;
 const r=canvas.getBoundingClientRect(),ray=new three.THREE.Raycaster();
 ray.setFromCamera(new three.THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),sceneKit.camera);
 const large=Object.hasOwn(worldNames,state.sculptBase);
 const hit=ray.intersectObject(group.children[0],false)[0];
 if(brushRing){brushRing.visible=!!hit;if(hit){brushRing.position.copy(hit.point);brushRing.position.y+=.025;brushRing.scale.setScalar(state.params.radius*(large?2:1));}dirty=true;}
 if(mirrorRing){mirrorRing.visible=!!(hit&&sculptSym);if(mirrorRing.visible){mirrorRing.position.set(-hit.point.x,hit.point.y+.025,hit.point.z);mirrorRing.scale.setScalar(state.params.radius*(large?2:1));}dirty=true;}
 if(hit&&apply&&(lastStroke===0||performance.now()-lastStroke>80)){
 lastStroke=performance.now();const type=e.shiftKey?'smooth':e.ctrlKey?(brush==='raise'?'lower':brush==='lower'?'raise':brush):brush;
 stroke(hit.point.x/(large?4:1),hit.point.z/(large?4:1),type,true);
 }
 }
 let down=false,activePointer=null;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||!pointerStroke||activePointer!==null)return;down=true;activePointer=e.pointerId;gestureStarted=false;lastStroke=0;canvas.setPointerCapture(e.pointerId);pointerSculpt(e,true);});
 canvas.addEventListener('pointermove',e=>{if(activePointer===null||e.pointerId===activePointer)pointerSculpt(e,down);});
 function endStroke(e){if(e.pointerId!==activePointer)return;down=false;activePointer=null;dirty=true;gestureStarted=false;lastStroke=0;}
 canvas.addEventListener('pointerup',endStroke);canvas.addEventListener('pointercancel',endStroke);canvas.addEventListener('lostpointercapture',endStroke);
 canvas.addEventListener('pointerleave',()=>{if(brushRing){brushRing.visible=false;dirty=true;}if(mirrorRing){mirrorRing.visible=false;dirty=true;}});
 let cameraMoving = false;
 function render(){if(!sceneKit)return;sceneKit.syncSize(cameraMoving || down);
 if(compositeStudio)compositeStudio.render();
 else if(group && characterEra!=='studio' && inspection==='shaded')renderCharacterEra(sceneKit,group,characterEra);
 else sceneKit.renderer.render(sceneKit.scene,sceneKit.camera);
 dirty=false;}
 guide();refresh();
 try{
 three=await import(new URL('assets/vendor/three-bundle.min.js',ROOT));const {THREE,OrbitControls}=three;
 sceneKit=createScene(canvas,{THREE,fov:40,far:1000,clearColor:state.background});sceneKit.renderer.toneMapping=THREE.ACESFilmicToneMapping;sceneKit.renderer.outputColorSpace=THREE.SRGBColorSpace;
 sceneKit.world=new THREE.HemisphereLight(0xffffff,0x30343d,2);sceneKit.scene.add(sceneKit.world);sceneKit.light=new THREE.DirectionalLight(0xffffff,2);sceneKit.scene.add(sceneKit.light);
 if(['materials','character'].includes(mode)){sceneKit.rim=new THREE.DirectionalLight(0xffdcc0,1.2);sceneKit.rim.position.set(-3,5,-5);sceneKit.scene.add(sceneKit.rim);
 // Broad studio reflection cards make metallic surfaces readable without external assets.
 const studio=new THREE.Scene();studio.background=new THREE.Color('#333b48');for(const [x,y,z,w,h,power] of [[-4,3,0,3,6,5],[4,4,2,2,5,4],[0,7,0,6,3,3]]){const card=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(power,power,power),side:THREE.DoubleSide}));card.position.set(x,y,z);card.lookAt(0,1,0);studio.add(card);}const pmrem=new THREE.PMREMGenerator(sceneKit.renderer);sceneKit.studioEnvironment=pmrem.fromScene(studio,.08);sceneKit.scene.environment=sceneKit.studioEnvironment.texture;studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});pmrem.dispose();
 sceneKit.fill=new THREE.DirectionalLight(0x9bc7e8,.7);sceneKit.fill.position.set(-6,3,-4);sceneKit.scene.add(sceneKit.fill);}
 if(mode==='character'){
  sceneKit.scene.environmentIntensity=.35;sceneKit.scene.fog=new THREE.Fog(state.background,18,45);
  sceneKit.world.intensity=.65;sceneKit.light.color.set('#fff0de');
  sceneKit.renderer.shadowMap.enabled=true;sceneKit.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  sceneKit.light.castShadow=true;
  const shadowSize=sceneKit.touch||document.documentElement.hasAttribute('data-classroom-board')?1024:2048;
  sceneKit.light.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sceneKit.light.shadow.camera,{left:-6,right:6,top:9,bottom:-4,near:.1,far:35});sceneKit.light.shadow.normalBias=.025;sceneKit.light.shadow.bias=-.00015;sceneKit.light.shadow.radius=4;
  sceneKit.rim.color.set(0x9ccbea);sceneKit.rim.position.set(-4,6,-5);sceneKit.rim.intensity=2.5;
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.4,.16,96),new THREE.MeshStandardMaterial({color:0x263442,roughness:.36,metalness:.35}));platform.position.y=-.12;platform.receiveShadow=true;sceneKit.scene.add(platform);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.27,.018,12,96),new THREE.MeshStandardMaterial({color:0x83b8c8,emissive:0x235266,emissiveIntensity:.6,metalness:.6,roughness:.25}));ring.rotation.x=Math.PI/2;ring.position.y=-.025;sceneKit.scene.add(ring);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x202a36,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.21;floor.receiveShadow=true;sceneKit.scene.add(floor);
 }

 const grid=new THREE.GridHelper(['print','clearance'].includes(mode)?120:20,20,0x71808e,0x4d5a66);sceneKit.scene.add(grid);if(['materials','character','composite'].includes(mode))grid.visible=false;
 controls=new OrbitControls(sceneKit.camera,canvas);controls.enableDamping=false;
 if(sceneKit.touch){
  let startDistance;
  controls.addEventListener('start',()=>{
   cameraMoving=true;
   startDistance=controls.getDistance();
  });
  controls.addEventListener('end',()=>{
   cameraMoving=false;
   dirty=true;
   if(!state.zoomed && Math.abs(controls.getDistance()-startDistance)>startDistance*.01){
    state.zoomed=true;persist();updateMissions();
   }
  });
 }
 controls.addEventListener('change',()=>{dirty=true;if(!state.orbited){state.orbited=true;persist();updateMissions();}});
 canvas.addEventListener('wheel',()=>{state.zoomed=true;updateMissions();},{passive:true});
 canvas.addEventListener('pointerdown',e=>{if(controls&&three){if(state.scheme==='blender')controls.mouseButtons.MIDDLE=e.shiftKey?three.THREE.MOUSE.PAN:three.THREE.MOUSE.ROTATE;else if(state.scheme==='fusion')controls.mouseButtons.MIDDLE=e.shiftKey?three.THREE.MOUSE.ROTATE:three.THREE.MOUSE.PAN;}});
 applyScheme(state.scheme||'tinkercad');
 const axes=new THREE.AxesHelper(['print','clearance'].includes(mode)?12:2);sceneKit.scene.add(axes);if(['materials','character','composite'].includes(mode))axes.visible=false;
 if(mode==='sculpt'){
 const points=Array.from({length:65},(_,i)=>new THREE.Vector3(Math.cos(i/64*Math.PI*2),0,Math.sin(i/64*Math.PI*2)));
 brushRing=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xffe2a8,depthTest:false,transparent:true,opacity:.95}));brushRing.visible=false;brushRing.renderOrder=10;sceneKit.scene.add(brushRing);
 mirrorRing=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x7dd3fc,depthTest:false,transparent:true,opacity:.9}));mirrorRing.visible=false;mirrorRing.renderOrder=10;sceneKit.scene.add(mirrorRing);
 }
 if(mode==='composite')compositeStudio=setupCompositeStudio({host,THREE,sceneKit,getState:()=>state,edit,say,rebuild,markDirty:()=>{dirty=true;},markEdit:()=>{}});
 rebuild();fit();refresh();
 const observer=new ResizeObserver(()=>{dirty=true;});observer.observe(canvas);
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)dirty=true;});intersection.observe(host);
 let elapsed=0,charClock=0,nextBlink=3.4;loop=window.SimKit.loop((dt,time)=>{if(!visible)return;if(natureRunning && group?.userData.advanceNature){group.userData.advanceNature(dt);dirty=true;}if(hairRunning&&group?.userData.hairSimulation){group.userData.hairSimulation.update(dt);dirty=true;}if(mode==='character'&&group&&!prefersReducedMotion){const studio=state.studio||CHARACTER_STUDIO_DEFAULTS;if(studio.turntable){turnAngle=(group.rotation.y+(dt||0)*.55)%(Math.PI*2);group.rotation.y=turnAngle;dirty=true;}if(studio.idle){charClock+=(dt||0);const baseY=group.userData.baseScaleY??group.scale.y;group.scale.y=baseY*(1+Math.sin(charClock*2.1)*.007);if(studio.pose==='apose'){let blink=0;if(charClock>=nextBlink){const bp=(charClock-nextBlink)/.18;if(bp<=1)blink=Math.sin(bp*Math.PI);else nextBlink=charClock+3.2+Math.random()*1.8;}applyExpression(group,studio.expression,blink);}else if(group.userData.posedSkeleton){const headBone=group.userData.posedSkeleton.bones[3];if(headBone){headBone.userData.poseBaseX??=headBone.rotation.x;headBone.rotation.x=headBone.userData.poseBaseX+Math.sin(charClock*1.4)*.025;}}dirty=true;}}if(playing&&group.userData.joint){elapsed+=(dt||0);const t=(elapsed/(state.params.duration||2))%1;group.userData.joint.rotation.z=keyAngle(state.keys,t)*Math.PI/180;dirty=true;}if(dirty)render();},{el:host});
 if(mode==='rig')setupRigStudio({host,edit,getState:()=>state,say,THREE});
 if(mode==='materials')setupMaterialStudio({host,id,edit,getState:()=>state,say,render,sceneKit,controls});
 host.dataset.ready='true';say('Scene ready. Make a design choice, inspect it, then test your technique.');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();playing=false;host.dataset.ready='false';host.dataset.check='revise';$('[data-completion]').textContent='';say('The 3D view was interrupted. Your project is still available to save.');});
 canvas.addEventListener('webglcontextrestored',()=>{dirty=true;host.dataset.ready='true';say('3D view restored. Continue editing your project.');});
 window.addEventListener('pagehide',event=>{if(event.persisted)return;clearTimeout(charRefineTimer);charWorker?.terminate();charWorker=null;disposeCharacterMaterialCache();compositeStudio?.dispose();loop?.stop?.();observer.disconnect();intersection.disconnect();controls.dispose();brushRing?.geometry.dispose();brushRing?.material.dispose();mirrorRing?.geometry.dispose();mirrorRing?.material.dispose();if(group&&group!==rawCharGroup)disposeDesign(group);if(rawCharGroup)disposeDesign(rawCharGroup);else if(group)disposeDesign(group);texture?.dispose();sceneKit.studioEnvironment?.dispose();sceneKit.dispose();},{once:true});
 }catch(error){host.dataset.ready='false';canvas.hidden=true;const fallback=document.createElement('p');fallback.className='d3w-fallback';fallback.textContent='Interactive 3D is unavailable in this browser. The technique steps, numeric design plan, Tool Rosetta and project saving remain available. Complete the model in your chosen app and test it there.';$('.d3w-view').append(fallback);say('3D unavailable. Use the external-app workflow below.');console.warn('3D workshop fallback:',error.message);}
}

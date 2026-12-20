import { sculptBases } from './sculpt-surface.mjs';
import { layouts, shapes, fields } from './procedural.mjs';
// Technique briefs and controls; software names belong in Tool Rosetta, not these tasks.
const field = (key, label, min, max, value, step = .1) => ({ key, label, min, max, value, step });
const size = () => [field('width','Width',1,6,3),field('height','Height',1,6,3),field('depth','Depth',.2,5,1)];
export const WORKSHOPS = {
 navigate: { title:'Navigate and inspect', technique:'Camera navigation', challenge:'Inspect your object from three directions, then choose proportions that make its front easy to recognize.', fields:size(), steps:['Switch control schemes or drag to orbit; inspect the front flange and stepped silhouette.','Use Front, Side and Top; compare what each standard view reveals.','Change width, height or depth and inspect again.'], rosetta:'model.navigate model.axis model.units', check:'Use front, side and top views, then change a dimension.', extension:'Design an object whose front and side silhouettes look distinctly different.' },
 transform: { title:'Arrange a display', technique:'Translate, rotate and scale', challenge:'First build: resize the block. Check the front and side views. Can you tell which dimension changed?', fields:[...size(),field('x','X position',-4,4,0),field('z','Z position',-4,4,0),field('angle','Y rotation (degrees)',-180,180,0,5)], steps:['Change dimensions: this edits the object, not the camera.','Move along X and Z, and rotate around Y across the floor.','Use three views to check that the block sits on the floor.'], rosetta:'model.transform model.axis model.units', check:'Revise dimensions and placement, then inspect a standard view.', extension:'Create a tall, narrow display without moving its base below the floor.' },
 boolean: { title:'Cut an opening', technique:'Boolean difference', challenge:'Design an opening that leaves a strong border around a wall.', fields:[field('width','Wall width',3,8,6),field('height','Wall height',3,7,4),field('opening','Opening width',.5,5,2),field('openingHeight','Opening height',.5,5,2),field('cutX','Opening X position',-2,2,0),field('cutY','Opening Y offset',-1.5,1.5,0,.1),{...field('operation','Boolean mode',0,2,0,1),options:['Difference (cut hole)','Union (protruding frame)','Intersect (overlap only)']}], steps:['Inspect the translucent cutter inside the solid wall.','Set opening width, height, offset and Boolean operation.','Apply the Boolean and inspect the cut from the side.'], rosetta:'model.boolean model.units model.history', check:'Apply a cut that leaves at least 0.25 units of wall on every side.', extension:'Make an off-center opening while preserving a continuous border.' },
 furniture: { title:'Furniture form studio', technique:'Proportion, repetition and style language', challenge:'Start with a chair, stool, bench or lounge form. Tune its proportions, structure and details so its purpose is readable from every view.', fields:[field('width','Seat width',1,4,2.4),field('depth','Seat depth',1,4,2),field('height','Seat height',.8,3,1.5),field('back','Back height',0,3,1.8),field('leg','Leg thickness',.1,.6,.2),field('style','Furniture style',0,5,0,1),field('backStyle','Back treatment',0,3,0,1),field('arms','Armrests',0,1,0,1),field('cushion','Cushion loft',0,.35,.08,.01),field('splay','Leg splay',0,.35,.04,.01)], steps:['Choose a starting form and identify the design language it suggests.','Change proportions, back treatment, arms or cushion for an intended use.','Inspect front and side silhouettes, then export the furniture asset.'], rosetta:'model.instance model.mirror model.units model.pivot', check:'Choose a furniture form, revise two design decisions and inspect it from front and side.', extension:'Create two contrasting pieces from the same dimensions. Explain how structure, silhouette and material cues change their character.' },
 modular: { title:'Assemble a room kit', technique:'Grid snapping and modular repetition', challenge:'Design a room from repeatable tiles. Make its layout fit an exact grid.', fields:[field('module','Grid module',.5,2,1,.5),field('columns','Columns',2,6,3,1),field('rows','Rows',2,6,3,1),field('height','Wall height',1,4,2.5),field('offset','Wall X offset',-.8,.8,.3),{...field('walls','Wall layout',0,2,0,1),options:['Back wall','L-corner (2 walls)','U-room (3 walls)']},{...field('doorway','Wall opening',0,1,0,1),options:['Solid wall','Centered doorway']}], steps:['Choose a module; every floor tile uses the same size.','Change rows, columns, wall corner layout and doorway to design the space.','Snap the offset wall onto the module and inspect the joins.'], rosetta:'model.instance model.pattern model.units model.pivot', check:'Snap the wall onto the grid and revise the room layout.', extension:'Make two different room proportions from the same module size.' },
 character: { title:'Character creator studio', technique:'Proportion, identity and modular character design', challenge:'First build: change one large shape. Can a partner spot the change from the character’s outline?', fields:[field('artStyle','Art style',0,4,4,1),field('ears','Mascot ear length',.1,1,.55,.05),field('muzzle','Mascot muzzle',.1,.65,.32,.05),field('tail','Mascot tail length',0,1.8,1,.1),field('height','Stature',3.8,6.8,5.2),field('shoulders','Shoulder width',.75,1.65,1.12,.05),field('torso','Torso length',1.15,2.25,1.65,.05),field('waist','Waist shape',.55,1.25,.82,.05),field('leg','Leg length',1.45,3.1,2.2,.05),field('arm','Arm length',1.25,2.65,1.85,.05),field('head','Head size',.62,1.18,.86,.02),field('jaw','Jaw shape',.55,1.1,.82,.05),field('eyes','Eye size',.55,1.4,.9,.05),field('brows','Brow angle',-20,20,0,2),field('nose','Nose size',.45,1.3,.8,.05),field('mouth','Mouth width',.55,1.35,.9,.05),field('hair','Hair volume',0,1.35,.65,.05),field('hairStyle','Hair style',0,4,1,1),field('outfit','Outfit style',0,4,0,1),field('hairPhysics','Dynamic hair (0 off, 1 on)',0,1,0,1),field('hairStiffness','Hair stiffness',.05,1,.35,.05),field('hairDamping','Hair damping',.02,.3,.12,.02),field('hairWind','Wind strength',0,2,.4,.1)], steps:['Choose a starting character, then change stature, shoulders, waist or limb proportions to establish a readable silhouette.','Customize the face and hair; orbit close and compare front and side views.','Choose an outfit, coordinate its colors and explain how your choices communicate personality or role.'], rosetta:'model.extrude model.mirror model.components model.material', check:'Change at least three categories, inspect front and side, then explain a deliberate character-design choice.', extension:'Create two contrasting characters without changing skin tone; use only silhouette, face, hair and costume language.' },
 sculpt: { title:'Terrain & prop sculptor', technique:'Brush radius, displacement and smoothing', challenge:'Create a raised ridge and a recessed valley on a real mesh. Use a broad brush before adding detail.', fields:[field('radius','Brush radius',.15,1,.5),field('strength','Brush strength',.03,.3,.12,.01),field('brushX','Brush X',-2,2,0),field('brushZ','Brush Z',-2,2,0)], steps:['Choose Raise or Crease and stroke the surface; turn on X Symmetry for balanced props.','Choose Lower to cut a valley, or Smooth to blend neighboring heights.','Orbit to inspect the silhouette and save or export the mesh.'], rosetta:'model.components model.normals', check:'Apply at least two sculpt strokes and inspect the mesh from the side.', extension:'Use a broad radius for form and a small radius for detail; explain the difference.' },
 props: { title:'Finish a hard-surface prop', technique:'Beveled edges', challenge:'Choose a prop silhouette and tune its dimensions, bevel segments and shading. Use an edge bevel that catches light without collapsing the shape.', fields:[{...field('form','Prop form',0,4,0,1),options:['Mallet / Hammer','Wrench','Shield / Sign','Supply Crate','Desk Caddy']},field('width','Head width',1,4,2.5),field('height','Head height',.5,2,1),field('handle','Handle length',1,4,2),field('bevel','Edge bevel',0,.3,.05,.01),field('bevelSegs','Bevel segments',1,5,3,1),{...field('flat','Shading',0,1,0,1),options:['Smooth','Flat']}], steps:['Choose a prop form and adjust its proportions.','Increase the bevel and inspect the edge highlights with Wireframe.','Compare a zero bevel with your final edge treatment.'], rosetta:'model.components model.normals model.boolean', check:'Change the proportions and apply a nonzero bevel.', extension:'Find the smallest bevel that reads clearly at game distance.' },
 materials: { title:'Material & light studio', technique:'Surface response and studio lighting', challenge:'Make the form readable, then make the surface believable. Hold the model still while you change one material or lighting variable at a time.', fields:[field('roughness','Roughness',0,1,.6,.05),field('metalness','Metalness',0,1,0,.05),field('light','Key-light direction (degrees)',0,360,45,5),field('lightHeight','Key-light height',.5,10,6,.5),field('intensity','Key-light intensity',.2,5,2,.1),field('fill','Fill-light intensity',0,3,.7,.1),field('ambient','World light',0,3,.7,.1),field('rim','Rim-light intensity',0,5,1.2,.1),field('exposure','Exposure',.3,2.5,1,.1)], steps:['Choose a material hypothesis, then compare rough and smooth versions under the same light.','Move only the key-light direction or height. Watch the highlight travel across curved and beveled surfaces.','Balance key and fill so shadows describe the form, then capture an evidence image.'], rosetta:'model.material model.normals model.export', check:'Change roughness or metalness, reposition the key light, balance the fill, then capture and explain your result.', extension:'Make the same model read as painted ceramic and bare metal. Record which cues changed even though the geometry did not.' },
 procedural: {
  title:'Procedural Pattern Studio',
  technique:'Points, instances and fields',
  challenge:'Build a pattern from a point layout, a source shape and a rule for how each copy changes.',
  fields:[
   {...field('layout','Point layout',0,3,0,1),options:layouts},
   field('count','Repeat count',2,32,5,1),field('spacing','Layout spacing',.4,2.5,.7),
   {...field('shape','Source shape',0,shapes.length-1,0,1),options:shapes},
   field('width','Element width',.1,1.5,.3),field('height','Base height',.5,4,2),
   {...field('field','Height field',0,3,0,1),options:fields},
   field('variation','Height variation',0,1,.2),field('seed','Random seed',0,999,1,1),
   field('twist','Turn per copy (degrees)',-90,90,0,1)
  ],
  steps:['Choose a starter and pin its measurements.','Change one input and compare the new measurements. Spacing is the gap between centers on a line, grid or ring. On a spiral it controls how quickly the pattern expands.','Save the editable project so a classmate can remix your rule. Export a GLB to bring the colored geometry into Blender.'],
  rosetta:'model.pattern model.instance model.history',
  check:'Revise count and spacing and save the editable recipe.',
  extension:'Keep the mesh and change just the layout. Explain which measurements changed.'
 },
 composite: { title:'Compose a finished image', technique:'Exposure, node graph, color grading and finishing', challenge:'Present your 3D hero on a studio stage, inspect render passes, route nodes to Viewer vs Composite, and balance exposure, glare and Lift/Gamma/Gain without clipping highlights.', fields:[{...field('subject','Scene subject',0,3,0,1),options:['Studio bust & plinth','Look-dev shader rig','Brutalist arch','Lantern core']},field('exposure','Exposure',.3,2.5,1,.05),field('light','Light angle (degrees)',0,360,42,2),field('contrast','Contrast',.5,1.8,1.06,.02),field('saturation','Saturation',0,2,1.05,.02),field('warmth','Color warmth',-1,1,0,.02),field('vignette','Vignette',0,1,.25,.02),field('bloom','Glare / bloom',0,1,.28,.02)], steps:['Choose a hero subject, backdrop style and render pass (Combined, Z-Depth, Alpha, Normal, Clay).','Mute/unmute nodes and route Viewer to inspect each stage before Composite saves it.','Drag the A/B split wipe to compare raw vs graded, check the histogram for clipping, and capture the PNG.'], rosetta:'model.material model.export', check:'Adjust exposure, grading or background and capture an image.', extension:'Push exposure or contrast high and read the live histogram CLIP/CRUSH warnings to see which details disappear first.', limit:'GPU single-frame compositor: real HDR bloom, streaks, Z-depth DoF, 3-way Lift/Gamma/Gain, AgX/ACES and render passes. Multi-shot timelines and custom node trees continue in Blender.' },
 texture: { title:'Design a repeating surface', technique:'Texture repetition, pattern and surface wear', challenge:'Design a seamless tileable pattern that reads consistently across a cube. Compare surface motifs, wear and repeat scale.', fields:[{...field('pattern','Surface pattern',0,4,0,1),options:['Checker','Brick / Tile','Wood planks','Brushed metal','Stone grid']},field('repeat','Texture repeats',1,8,2,1),field('roughness','Roughness',.1,1,.6,.1),field('wear','Grain / wear',0,1,.15,.05)], steps:['Choose a surface pattern and two colors with readable contrast.','Tune repeat count, roughness and wear, then inspect adjacent faces.','Export the seamless texture PNG for use in another app.'], rosetta:'model.material model.uv', check:'Revise pattern or repeat count and export the texture.', extension:'Choose repeat density for a close-up object versus a distant wall.' },
 uv: { title:'Map and export a surface', technique:'UV coordinates and texture density', challenge:'Start with the checker cube. Change U scale. Which way do the squares stretch? Adjust V scale until they look square again.', fields:[field('uScale','U scale',.25,4,1,.25),field('vScale','V scale',.25,4,1,.25),field('uOffset','U offset',0,1,0,.1),field('vOffset','V offset',0,1,0,.1)], steps:['Change U scale and watch horizontal texture density.','Change V scale and offsets, then compare faces.','Export OBJ with UV coordinates and reopen the editable project.'], rosetta:'model.uv model.export model.import', check:'Revise a UV scale, export OBJ and save the project.', extension:'Avoid stretching by balancing U and V scale.', limit:'This starter cube uses a face UV layout. General mesh unwrapping and packed texture delivery are practiced in your chosen app and Asset Bench.' },
 rig: { title:'Bind a bending mesh', technique:'Joint position and skin weights', challenge:'Place a joint in a segmented mesh and assign a smooth blend between two bones. Test a bend.', fields:[field('joint','Joint height',.8,2.2,1.5),field('blend','Weight blend width',.1,1.2,.6),field('angle','Bend angle (degrees)',-70,70,0,5),field('radius','Limb radius (meters)',.15,.7,.45,.05),field('segments','Height segments',4,48,24,1),field('smooth','Smooth weight transition',0,1,1,1),field('weights','Show weight colors',0,1,0,1)], steps:['Place the joint where the mesh should bend.','Compare a narrow and wide weight blend.','Bend the joint and inspect the surface; return to zero for rest pose.'], rosetta:'model.rig model.weights model.restpose', check:'Change joint placement or weights and test a bend of at least 20 degrees.', extension:'Explain why a sudden weight transition pinches the mesh.', limit:'Create a two-bone limb, tail or flexible prop. GLB preserves the skeleton, normalized weights, material and a two-second bend-test clip; OBJ captures only the current surface. Save project preserves editable settings. This is linear blend skinning, not a full humanoid auto-rigger or volume-preserving solver.' },
 animation: { title:'Author a looping action', technique:'Keyframes and interpolation', challenge:'Set at least three joint poses along a timeline, then play your own loop.', fields:[field('time','Timeline position',0,1,0,.05),field('angle','Pose angle (degrees)',-70,70,0,5),field('duration','Loop duration (seconds)',1,5,2,.25)], steps:['Choose a time and angle, then add a keyframe.','Add at least two more poses; the final pose should match the first.','Play the authored action, inspect transitions, and repair the loop.'], rosetta:'model.keyframe model.curves model.clips', check:'Author three keyframes with different poses and matching first/last angles, then play.', extension:'Place poses unevenly in time to change the action’s rhythm.', limit:'The browser animates one joint from your keys. JSON preserves the action; OBJ is a static pose. Production animation export is tested in Asset Bench.' },
 print: { title:'Plan a printable orientation', technique:'Orientation and bed contact', challenge:'Rotate a bracket so it has a useful contact face. Inspect which surfaces face downward.', fields:[field('width','Bracket width (mm)',20,60,40,1),field('height','Bracket height (mm)',15,50,30,1),field('angle','X orientation (degrees)',0,180,35,5)], steps:['Rotate the bracket and compare its bed contact.','Inspect the underside; note which features may need support.','Export the mesh and verify units and supports in a real slicer.'], rosetta:'model.units model.transform model.export', check:'Revise the orientation and export the mesh.', extension:'Compare two orientations using a slicer; record estimated support and print time.', limit:'Bed contact is a geometry exercise, not a slicer or printer safety certification. Exported OBJ uses the labeled millimeter coordinates; verify size on import.' },
 clearance: { title:'Design a moving fit', technique:'Clearance between concentric parts', challenge:'Design an axle and ring with a deliberate gap. Compare a tight fit with a larger clearance.', fields:[field('radius','Axle radius (mm)',4,10,6,.5),field('gap','Radial gap (mm)',0,1.2,.1,.05),field('height','Part height (mm)',3,12,6,.5)], steps:['Increase radial gap and inspect the two independent parts.','Compare the same gap at two axle sizes.','Export the parts; use the lesson’s clearance coupon to test your printer.'], rosetta:'model.units model.boolean model.export', check:'Choose a positive gap and export your design.', extension:'Use a physical coupon to replace an assumed clearance with measured evidence.', limit:'The gap is geometric. Whether it moves after printing depends on your printer, material, settings and physical testing.' }
};
export const PAGE_MODES = {
 'cad-camera-controls':'navigate','blender-interface-basics':'transform','blender-windows-doors':'boolean',
 'blender-furniture-design':'furniture','game-asset-furniture':'furniture','blender-environments':'modular','game-asset-modular-rooms':'modular',
 'blender-character-modeling':'character','blender-sculpting':'sculpt','blender-props-tools':'props',
 'blender-materials-render':'materials','blender-geometry-nodes':'procedural','blender-compositing':'composite',
 'game-asset-textures':'texture','game-asset-uv-export':'uv','game-asset-character-rigging':'rig','game-asset-character-animation':'animation',
 '3d-printing':'print','print-fidgets':'clearance',
 'blender-pathway':'transform','blender-workspaces-pathway':'procedural','game-asset-studio-pathway':'furniture'
};
export const DEFAULT_CHARACTER_PALETTE = {
 hair:'#2e231d',
 iris:'#3a2a20',
 trousers:'#34383b',
 leather:'#49362d',
 metal:'#8d98a3',
 accent:'#c9a24a'
};
export const CHARACTER_PALETTE_FIELDS = [
 ['hair','Hair & brows'],
 ['iris','Eye iris'],
 ['trousers','Trousers / lower'],
 ['leather','Leather & boots'],
 ['metal','Metal & armor'],
 ['accent','Trim & gold']
];
export const CHARACTER_STUDIO_DEFAULTS = {
 meshMode:'sdf',
 pose:'apose',
 expression:'neutral',
 lighting:'studio',
 turntable:false,
 idle:true,
 keyAngle:45,
 keyIntensity:3,
 fillIntensity:.7,
 rimIntensity:2.5
};
const STUDIO_MESH_MODES = ['sdf','quad'];
const STUDIO_POSES = ['apose','heroic','wave','relaxed','action','thinker'];
const STUDIO_EXPRESSIONS = ['neutral','happy','smirk','determined','surprised','wink','serious'];
const STUDIO_LIGHTS = ['studio','portrait','dramatic','golden','moonlight','cyber'];
const clampStudio = (v, min, max, fb) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : fb;
export function validateCharacterStudio(raw) {
 const s = { ...CHARACTER_STUDIO_DEFAULTS };
 if (!raw || typeof raw !== 'object') return s;
 if (STUDIO_MESH_MODES.includes(raw.meshMode)) s.meshMode = raw.meshMode;
 if (STUDIO_POSES.includes(raw.pose)) s.pose = raw.pose;
 if (STUDIO_EXPRESSIONS.includes(raw.expression)) s.expression = raw.expression;
 if (STUDIO_LIGHTS.includes(raw.lighting)) s.lighting = raw.lighting;
 s.turntable = raw.turntable === true;
 s.idle = raw.idle !== false;
 s.keyAngle = clampStudio(raw.keyAngle, 0, 360, s.keyAngle);
 s.keyIntensity = clampStudio(raw.keyIntensity, .2, 6, s.keyIntensity);
 s.fillIntensity = clampStudio(raw.fillIntensity, 0, 3, s.fillIntensity);
 s.rimIntensity = clampStudio(raw.rimIntensity, 0, 5, s.rimIntensity);
 return s;
}
export const CHARACTER_GEAR_DEFAULTS = {
 headwear:'none',
 ears:'default',
 back:'none',
 shoulders:'none',
 neck:'none',
 facial:'none',
 prop:'none'
};
const GEAR_VALID = {
 headwear:['none','glasses','visor','goggles','crown','halo','beanie'],
 ears:['default','elf','cat','fox','rabbit','horns','antlers'],
 back:['none','cape','wings','angelWings','pack','quiver','jetpack','scabbard'],
 shoulders:['none','pauldrons','mantle','epaulettes'],
 neck:['none','scarf','pendant','choker'],
 facial:['none','freckles','blush','scar','visorStripe','goatee'],
 prop:['none','staff','sword','shield','lantern','book','wand']
};
export function validateCharacterGear(raw) {
 const g = { ...CHARACTER_GEAR_DEFAULTS };
 if (!raw || typeof raw !== 'object') return g;
 for (const [slot, allowed] of Object.entries(GEAR_VALID)) if (allowed.includes(raw[slot])) g[slot] = raw[slot];
 return g;
}
export const CHARACTER_MATERIAL_DEFAULTS = {
 skinFinish:'natural',
 outfitFabric:'matte',
 metalWear:.25,
 eyeStyle:'natural',
 emissiveAccent:.45
};
const MAT_SKINS = ['natural','dewy','matte','porcelain','metallic'];
const MAT_FABRICS = ['matte','weave','knit','leather','silk','scales','brushed'];
const MAT_EYES = ['natural','bright','slit','star','ring','glow'];
export function validateCharacterMaterials(raw) {
 const m = { ...CHARACTER_MATERIAL_DEFAULTS };
 if (!raw || typeof raw !== 'object') return m;
 if (MAT_SKINS.includes(raw.skinFinish)) m.skinFinish = raw.skinFinish;
 if (MAT_FABRICS.includes(raw.outfitFabric)) m.outfitFabric = raw.outfitFabric;
 if (MAT_EYES.includes(raw.eyeStyle)) m.eyeStyle = raw.eyeStyle;
 m.metalWear = clampStudio(raw.metalWear, 0, 1, m.metalWear);
 m.emissiveAccent = clampStudio(raw.emissiveAccent, 0, 1, m.emissiveAccent);
 return m;
}
export const CHARACTER_PROFILE_DEFAULTS = {
 name:'',
 title:'',
 pronouns:'',
 tags:'',
 bio:''
};
const cleanText = (v, max) => String(v ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export function validateCharacterProfile(raw) {
 if (!raw || typeof raw !== 'object') return { ...CHARACTER_PROFILE_DEFAULTS };
 return {
  name: cleanText(raw.name, 60),
  title: cleanText(raw.title, 80),
  pronouns: cleanText(raw.pronouns, 32),
  tags: cleanText(raw.tags, 120),
  bio: String(raw.bio ?? '').trim().slice(0, 400)
 };
}
export const COMPOSITE_DEFAULTS = {
 preset:'neutral',
 pass:'combined',
 viewerNode:'composite',
 backdrop:'cyclorama',
 bgSecondary:'#121821',
 viewTransform:'agx',
 glareType:'dual',
 glareThreshold:.82,
 glareSize:.55,
 glareTint:'#ffd9a8',
 glareMute:false,
 gradeMute:false,
 lensMute:false,
 keyElevation:38,
 keyIntensity:2.8,
 rimIntensity:1.7,
 lift:[0,0,0],
 gamma:[0,0,0],
 gain:[0,0,0],
 dofAmount:0,
 dofFocus:5.2,
 ca:0.08,
 grain:0.06,
 vignetteFeather:.58,
 guide:'none',
 compare:'off',
 wipe:.5
};
const COMP_PASSES=['combined','depth','alpha','normal','clay'];
const COMP_NODES=['render','glare','grade','lens','composite'];
const COMP_BACKDROPS=['cyclorama','gradient','solid','alpha'];
const COMP_TRANSFORMS=['agx','aces','standard'];
const COMP_GLARE_TYPES=['fog','streaks','dual'];
const COMP_GUIDES=['none','thirds','scope','safe'];
const COMP_COMPARES=['off','wipe','raw'];
const clampVec3 = (arr, min=-1, max=1) => Array.isArray(arr) && arr.length === 3 ? arr.map(v => clampStudio(v, min, max, 0)) : [0,0,0];
export function validateComposite(raw) {
 const c = { ...COMPOSITE_DEFAULTS, lift:[0,0,0], gamma:[0,0,0], gain:[0,0,0] };
 if (!raw || typeof raw !== 'object') return c;
 if (typeof raw.preset === 'string') c.preset = raw.preset.slice(0, 32);
 if (COMP_PASSES.includes(raw.pass)) c.pass = raw.pass;
 if (COMP_NODES.includes(raw.viewerNode)) c.viewerNode = raw.viewerNode;
 if (COMP_BACKDROPS.includes(raw.backdrop)) c.backdrop = raw.backdrop;
 if (HEX_COLOR.test(raw.bgSecondary)) c.bgSecondary = raw.bgSecondary;
 if (COMP_TRANSFORMS.includes(raw.viewTransform)) c.viewTransform = raw.viewTransform;
 if (COMP_GLARE_TYPES.includes(raw.glareType)) c.glareType = raw.glareType;
 if (HEX_COLOR.test(raw.glareTint)) c.glareTint = raw.glareTint;
 if (COMP_GUIDES.includes(raw.guide)) c.guide = raw.guide;
 if (COMP_COMPARES.includes(raw.compare)) c.compare = raw.compare;
 c.glareThreshold = clampStudio(raw.glareThreshold, .1, 2.5, c.glareThreshold);
 c.glareSize = clampStudio(raw.glareSize, .1, 1, c.glareSize);
 c.glareMute = raw.glareMute === true;
 c.gradeMute = raw.gradeMute === true;
 c.lensMute = raw.lensMute === true;
 c.keyElevation = clampStudio(raw.keyElevation, 8, 85, c.keyElevation);
 c.keyIntensity = clampStudio(raw.keyIntensity, .2, 6, c.keyIntensity);
 c.rimIntensity = clampStudio(raw.rimIntensity, 0, 5, c.rimIntensity);
 c.lift = clampVec3(raw.lift, -.5, .5);
 c.gamma = clampVec3(raw.gamma, -.5, .5);
 c.gain = clampVec3(raw.gain, -.5, .5);
 c.dofAmount = clampStudio(raw.dofAmount, 0, 1, c.dofAmount);
 c.dofFocus = clampStudio(raw.dofFocus, 1.5, 14, c.dofFocus);
 c.ca = clampStudio(raw.ca, 0, 1, c.ca);
 c.grain = clampStudio(raw.grain, 0, .5, c.grain);
 c.vignetteFeather = clampStudio(raw.vignetteFeather, .15, 1, c.vignetteFeather);
 c.wipe = clampStudio(raw.wipe, .02, .98, c.wipe);
 return c;
}
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export function freshState(mode) {
 const def=WORKSHOPS[mode];
 const state={ format:'classroomos-design3d',version:mode==='character'?2:1,mode,scheme:'tinkercad',params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])), color:mode==='composite'?'#c89b6e':'#dc9a54',secondary:mode==='composite'?'#3b556b':'#284865',background:mode==='composite'?'#1f2936':'#263440',cut:false,snapped:false,strokes:[],keys:[],views:[],edits:[],orbited:false,played:false,captured:false,exported:false,saved:false,reflection:'',app:'',imported:null, missions:[] };
 if(mode==='character'){state.palette={...DEFAULT_CHARACTER_PALETTE};state.studio={...CHARACTER_STUDIO_DEFAULTS};state.gear={...CHARACTER_GEAR_DEFAULTS};state.materials={...CHARACTER_MATERIAL_DEFAULTS};state.profile={...CHARACTER_PROFILE_DEFAULTS};}
 if(mode==='composite'){state.comp=validateComposite(COMPOSITE_DEFAULTS);}
 return state;
}
const OPTIONAL_PARAMS = {
 procedural: key => !['count','spacing','height','variation'].includes(key),
 rig: key => ['radius','segments','smooth','weights'].includes(key),
 materials: key => ['ambient','rim','exposure'].includes(key),
 character: key => key.startsWith('hair') && ['hairPhysics','hairStiffness','hairDamping','hairWind'].includes(key),
 boolean: key => ['cutY','operation'].includes(key),
 props: key => ['form','bevelSegs','flat'].includes(key),
 composite: key => ['subject','contrast','saturation','warmth','vignette','bloom'].includes(key),
 modular: key => ['walls','doorway'].includes(key),
 texture: key => ['pattern','wear'].includes(key),
};
export function validateState(raw) {
 if (!raw || raw.format!=='classroomos-design3d' || ![1,2].includes(raw.version) || !WORKSHOPS[raw.mode]) throw Error('Choose a 3D Design workshop project (.design3d.json).');
 const state=freshState(raw.mode);
 if(raw.mode==='sculpt' && Object.hasOwn(sculptBases, raw.sculptBase)) state.sculptBase=raw.sculptBase;
 if (!raw.params || typeof raw.params !== 'object') throw Error('Project parameters are missing.');
 for(const f of WORKSHOPS[raw.mode].fields){const v=Number(raw.params?.[f.key]??(OPTIONAL_PARAMS[raw.mode]?.(f.key)?f.value:undefined));if(!Number.isFinite(v)||v<f.min||v>f.max)throw Error('Invalid project value: '+f.label);state.params[f.key]=raw.mode==='procedural'&&f.step===1?Math.round(v):v;}
 for(const k of ['color','secondary','background']) if(HEX_COLOR.test(raw[k]))state[k]=raw[k];
 if(raw.mode==='character'){
  state.palette={...DEFAULT_CHARACTER_PALETTE};
  if(raw.palette&&typeof raw.palette==='object')for(const [k] of CHARACTER_PALETTE_FIELDS)if(HEX_COLOR.test(raw.palette[k]))state.palette[k]=raw.palette[k];
  state.studio=validateCharacterStudio(raw.studio);
  state.gear=validateCharacterGear(raw.gear);
  state.materials=validateCharacterMaterials(raw.materials);
  state.profile=validateCharacterProfile(raw.profile);
 }
 if(raw.mode==='composite'){
  state.comp=validateComposite(raw.comp);
 }
 for(const k of ['cut','snapped','played','captured','exported','saved','orbited'])state[k]=raw[k]===true;
 if(['tinkercad','blender','fusion'].includes(raw.scheme))state.scheme=raw.scheme;
 state.strokes=(Array.isArray(raw.strokes)?raw.strokes:[]).slice(0,400).filter(s=>['raise','lower','smooth','level','crease'].includes(s.type)&&(s.type!=='level'||(Number.isFinite(s.target)&&Math.abs(s.target)<=4))&&['x','z','radius','strength'].every(k=>Number.isFinite(s[k]))&&Math.abs(s.x)<=2&&Math.abs(s.z)<=2&&s.radius>0&&s.radius<=1&&s.strength>0&&s.strength<=.3).map(s=>s.sym?{...s,sym:true}:s);
 state.keys=(Array.isArray(raw.keys)?raw.keys:[]).slice(0,60).filter(k=>Number.isFinite(k.time)&&k.time>=0&&k.time<=1&&Number.isFinite(k.angle)&&Math.abs(k.angle)<=70).sort((a,b)=>a.time-b.time);
 state.views=(raw.views||[]).filter(x=>['front','side','top','perspective'].includes(x));
 state.edits=(raw.edits||[]).filter(x=>WORKSHOPS[raw.mode].fields.some(f=>f.key===x)||['color','secondary','background'].includes(x)||(raw.mode==='character'&&(CHARACTER_PALETTE_FIELDS.some(([k])=>x==='palette:'+k)||Object.hasOwn(CHARACTER_GEAR_DEFAULTS,x.replace(/^gear:/,'')))));
 state.reflection=String(raw.reflection||'').slice(0,1000);state.app=String(raw.app||'').slice(0,100);
 state.missions=(Array.isArray(raw.missions)?raw.missions:[]).filter(id=>SPEC_MISSIONS[raw.mode]?.some(m=>m.id===id));
 if(raw.imported){if(!Array.isArray(raw.imported)||raw.imported.length>60)throw Error('Invalid imported model.');state.imported=raw.imported.map(mesh=>{if(!Array.isArray(mesh.positions)||mesh.positions.length%9||mesh.positions.length>300000||!mesh.positions.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5))throw Error('Invalid model geometry.');return {positions:mesh.positions,uv:Array.isArray(mesh.uv)&&mesh.uv.length===mesh.positions.length/3*2&&mesh.uv.every(Number.isFinite)?mesh.uv:[],color:/^#[0-9a-f]{6}$/i.test(mesh.color)?mesh.color:state.color};});}
 if (state.mode === 'procedural') {
  if (state.imported && (state.imported.length !== 1 || !state.imported[0].positions.length || state.imported[0].positions.length > 13500 ||
      !state.imported[0].positions.every(value => Math.abs(value) <= 2))) throw Error('Invalid pattern source mesh.');
  if (state.params.shape === 3 && !state.imported) throw Error('The project is missing its source mesh.');
 }
 return state;
}
export function keyAngle(keys,time) {
 if(!keys.length)return 0;
 if(time<=keys[0].time)return keys[0].angle;
 for(let i=1;i<keys.length;i++){if(time<=keys[i].time){const a=keys[i-1],b=keys[i],t=(time-a.time)/(b.time-a.time||1);return a.angle+(b.angle-a.angle)*t;}}
 return keys.at(-1).angle;
}
// Measured missions: targets checked from the numbers alone, so a student has to reason about
// centre vs. edge and about how a turn changes the footprint, not just "change something".
// The transform floor runs from -4 to 4 on X and Z; positions are the block's centre.
const FLOOR=4, EPS=1e-3;
const fmt=n=>{const r=Math.round(n*100)/100;return (Object.is(r,-0)?0:r).toString().replace('-','−');};
export function footprint(p){
 const a=(p.angle||0)*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 const hx=(c*p.width+s*p.depth)/2,hz=(s*p.width+c*p.depth)/2,x=p.x||0,z=p.z||0;
 return {left:x-hx,right:x+hx,back:z-hz,front:z+hz,spanX:2*hx,spanZ:2*hz};
}
const onFloor=f=>f.left>=-FLOOR-EPS&&f.right<=FLOOR+EPS&&f.back>=-FLOOR-EPS&&f.front<=FLOOR+EPS;
const turned=(p,deg)=>{const a=((Math.round(p.angle||0)%180)+180)%180;return a===deg;};
const near=(a,b,t=.051)=>Math.abs(a-b)<=t;
export const SPEC_MISSIONS={
 transform:[
  {id:'spec',title:'Match the spec',
   task:'Make the block 4 wide (X), 3 tall (Y) and 2 deep (Z). Then look at it in Front view and in Side view.',
   hint:'Width, Height and Depth are the object’s sizes. Orbiting or zooming never changes them; only the Design controls do.',
   done:s=>near(s.params.width,4,.001)&&near(s.params.height,3,.001)&&near(s.params.depth,2,.001)&&['front','side'].every(v=>s.views.includes(v)),
   explain:()=>'Front view shows width × height (4 × 3); Side view shows depth × height (2 × 3). Each standard view hides one axis, which is why you check more than one.'},
  {id:'edge',title:'Left side on the line',
   task:'Keep Y rotation at 0. Slide the block until its left side sits exactly on the floor’s left edge, X = −4.',
   hint:'X position is the block’s centre, not its edge. The left side is half a width to the left of the centre.',
   done:s=>turned(s.params,0)&&near(footprint(s.params).left,-FLOOR)&&onFloor(footprint(s.params)),
   explain:s=>`Centre X = −4 + width ÷ 2 = −4 + ${fmt(s.params.width/2)} = ${fmt(-FLOOR+s.params.width/2)}. Positions measure an object’s origin (here its centre), so its edges sit half a size away.`},
  {id:'quarter',title:'Quarter turn',
   task:'Predict first: after a 90° turn around Y, how much of the floor will the block cover left to right? Then set Y rotation to 90 and put its left side back on X = −4.',
   hint:'A quarter turn swaps which size runs along X. The block itself did not change size.',
   done:s=>turned(s.params,90)&&near(footprint(s.params).left,-FLOOR)&&onFloor(footprint(s.params)),
   explain:s=>`After 90°, the depth (${fmt(s.params.depth)}) runs along X, so the centre moves to −4 + ${fmt(s.params.depth)} ÷ 2 = ${fmt(-FLOOR+s.params.depth/2)}. Rotating changed the footprint; Width, Height and Depth stayed the same.`},
  {id:'diagonal',title:'Diagonal showcase',
   task:'Turn the block 45° and slide it as far right as it will go with every corner still on the floor (its right corner between X = 3.9 and 4).',
   hint:'At 45° each side contributes about 0.71 of its length to the footprint, so the block covers more floor than either side alone.',
   done:s=>turned(s.params,45)||turned(s.params,135)?(f=>f.right>=FLOOR-.1&&onFloor(f))(footprint(s.params)):false,
   explain:s=>{const f=footprint(s.params);return `At 45° the footprint is (width + depth) × 0.71 = ${fmt(f.spanX)} wide, so the centre can go no further right than X = 4 − ${fmt(f.spanX/2)} = ${fmt(FLOOR-f.spanX/2)}.`;}}
 ]
};
export function specMissions(s){
 return (SPEC_MISSIONS[s.mode]||[]).map(m=>({id:m.id,title:m.title,task:m.task,hint:m.hint,done:Boolean(m.done(s)),explain:m.explain(s)}));
}
export function checkState(s) {
 const p=s.params, edits=new Set(s.edits), changed=k=>edits.has(k);
 const revision=edits.size>0;
 const common=[['Made a design choice',revision],['Recorded a short explanation',s.reflection.trim().length>=12]];
 let checks=[];
 switch(s.mode){
 case 'navigate':checks=[['Inspected front, side and top',['front','side','top'].every(v=>s.views.includes(v))],['Adjusted part proportions',['width','height','depth'].some(changed)]];break;
 case 'transform':checks=[['Changed a dimension',['width','height','depth'].some(changed)],['Changed placement or rotation',['x','z','angle'].some(changed)],['Inspected a standard view',s.views.length>0],['Hit a measured target',(s.missions||[]).length>0]];break;
 case 'boolean':checks=[['Boolean applied',s.cut],['Continuous border ≥ 0.25',p.opening/2+Math.abs(p.cutX)<=p.width/2-.25&&p.openingHeight/2+Math.abs(p.cutY||0)<=p.height/2-.25]];break;
 case 'furniture':checks=[['Revised two design decisions',['width','depth','height','back','leg','style','backStyle','arms','cushion','splay'].filter(changed).length>=2],['Inspected front and side',['front','side'].every(v=>s.views.includes(v))]];break;
 case 'modular':checks=[['Wall snapped to module',s.snapped&&Math.abs(p.offset/p.module-Math.round(p.offset/p.module))<1e-6],['Revised layout',['rows','columns','walls','doorway'].some(changed)]];break;
 case 'character':checks=[['Changed body proportions',['height','shoulders','torso','waist','leg','arm','head'].some(changed)],['Customized face or hair',['jaw','eyes','brows','nose','mouth','hair','hairStyle','palette:hair','palette:iris','gear:ears','gear:facial','gear:headwear'].some(changed)],['Styled the outfit',['outfit','secondary','palette:trousers','palette:leather','palette:metal','palette:accent','gear:back','gear:shoulders','gear:neck','gear:prop'].some(changed)],['Inspected front and side',['front','side'].every(v=>s.views.includes(v))]];break;
 case 'sculpt':checks=[['Applied two strokes',s.strokes.length>=2],['Inspected side view',s.views.includes('side')]];break;
 case 'props':checks=[['Applied a bevel',p.bevel>0],['Revised proportions or form',['width','height','handle','form'].some(changed)]];break;
 case 'materials':checks=[['Tested a surface property',changed('roughness')||changed('metalness')||changed('color')],['Repositioned the key light',changed('light')||changed('lightHeight')],['Balanced key and fill',changed('intensity')||changed('fill')],['Captured evidence image',s.captured]];break;
 case 'procedural':checks=[['Revised count and spacing',changed('count')&&changed('spacing')],['Saved recipe',s.saved]];break;
 case 'composite':checks=[['Adjusted exposure, grading or background',['exposure','background','contrast','saturation','warmth','vignette','bloom'].some(changed)],['Captured image',s.captured]];break;
 case 'texture':checks=[['Changed pattern or repeat count',['repeat','pattern','wear'].some(changed)],['Exported texture',s.exported]];break;
 case 'uv':checks=[['Changed UV scale',changed('uScale')||changed('vScale')],['Exported mesh',s.exported],['Saved recipe',s.saved]];break;
 case 'rig':checks=[['Changed joint or weights',changed('joint')||changed('blend')],['Tested a bend ≥ 20°',Math.abs(p.angle)>=20]];break;
 case 'animation':checks=[['Authored three poses',s.keys.length>=3],['Different pose angles',new Set(s.keys.map(k=>k.angle)).size>=2],['Closed the loop',s.keys.length>=3&&s.keys[0].time===0&&s.keys.at(-1).time===1&&s.keys[0].angle===s.keys.at(-1).angle],['Played the action',s.played]];break;
 case 'print':checks=[['Changed orientation',changed('angle')],['Exported mesh',s.exported]];break;
 case 'clearance':checks=[['Selected a positive gap',p.gap>0],['Exported parts',s.exported]];break;
 }
 return [...common,...checks];
}

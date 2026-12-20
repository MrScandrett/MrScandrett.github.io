// Keep the character's many controls manageable without changing saved projects.
import { EXPRESSION_PRESETS, LIGHTING_PRESETS, POSE_PRESETS } from './character-studio.mjs';
import { GEAR_OPTIONS } from './character-modular.mjs';
import { EYE_STYLES, OUTFIT_FABRICS, SKIN_FINISHES } from './character-materials.mjs';

export function setupCharacterPanels(host, id, onInspection, options = {}) {
 const { presets = {}, onStudioChange, onGearChange, onMaterialChange, onRandomize, onBlend, onProfileChange, onSaveOc, onLoadOc, onDeleteOc, onCopyShare, onLoadShare, onExportSheet } = options;
 const fieldset = host.querySelector('.d3w-controls > fieldset');
 const groups = [
  ['style', 'Style', ['artStyle','ears','muzzle','tail']],
  ['body', 'Body', ['height','shoulders','torso','waist','leg','arm','head']],
  ['face', 'Face', ['jaw','eyes','brows','nose','mouth']],
  ['hair', 'Hair', ['hair','hairStyle','hairPhysics','hairStiffness','hairDamping','hairWind']],
  ['outfit', 'Outfit', ['outfit']],
  ['gear', 'Gear', []],
  ['color', 'Color', []],
  ['studio', 'Studio', []],
  ['remix', 'Remix', []]
 ];
 const nav = document.createElement('div');
 nav.className = 'character-categories';
 nav.setAttribute('role', 'group');
 nav.setAttribute('aria-label', 'Character feature categories');
 fieldset.querySelectorAll('.d3w-control-heading').forEach(n => n.remove());
 for (const [key, label, fields] of groups) {
  const panel = document.createElement('section');
  panel.id = `${id}-panel-${key}`;
  panel.className = 'character-panel';
  panel.hidden = key !== 'style';
  function addHelp(label, note) {
   if (!host.classList.contains('d3w-fit')) { panel.append(note); return; }
   const details=document.createElement('details');
   const summary=document.createElement('summary');
   summary.textContent=label;
   details.append(summary,note);
   panel.append(details);
  }
  const heading = document.createElement('h3');
  heading.id = panel.id + '-title';
  heading.textContent = label === 'Body' ? 'Body and proportions' : label;
  panel.setAttribute('aria-labelledby', heading.id);
  panel.append(heading);
  for (const name of fields) panel.append(host.querySelector(`[data-param="${name}"]`).closest('.d3w-field'));
  if (key === 'style') {
   const input=panel.querySelector('[data-param="artStyle"]'),select=document.createElement('select');
   select.id=input.id;select.dataset.param='artStyle';
   select.innerHTML=['Rounded humanoid','Blocky character','3D stick figure','Anthropomorphic mascot','Sculpted game hero'].map((label,i)=>`<option value="${i}">${label}</option>`).join('');
   select.value=input.value;input.replaceWith(select);panel.querySelector('[data-slider="artStyle"]').hidden=true;
   const meshWrap=document.createElement('div');meshWrap.className='d3w-field';
   meshWrap.innerHTML=`<label for="${id}-mesh-mode">Mesh topology</label><select id="${id}-mesh-mode" data-studio="meshMode"><option value="sdf">Smooth SDF (clay)</option><option value="quad">Quad UV (game-ready + morphs)</option></select>`;
   select.closest('.d3w-field').after(meshWrap);
   meshWrap.querySelector('select').addEventListener('change',e=>onStudioChange?.('meshMode',e.target.value));
   const note=document.createElement('p');note.textContent='Switch shape language while keeping your proportions and colors. Ears, muzzle and tail apply to mascots. Hair and costume detail controls apply to rounded humanoids and sculpted game heroes; the other styles use simplified forms. Mascot tails and ears remain rigid in the starter rig.';addHelp('About character styles',note);
  }
  if (key === 'gear') {
   const slotLabels = [['headwear','Headwear'],['ears','Ears / Horns'],['back','Back'],['shoulders','Shoulders'],['neck','Neck'],['facial','Face mark'],['prop','Hand prop']];
   panel.insertAdjacentHTML('beforeend', `
    <div class="character-gear-grid">
     ${slotLabels.map(([slot, label]) => `<label>${label}<select data-gear="${slot}">${GEAR_OPTIONS[slot].map(([val, text]) => `<option value="${val}">${text}</option>`).join('')}</select></label>`).join('')}
     <button type="button" data-clear-gear>Clear gear</button>
    </div>`);
   panel.querySelectorAll('[data-gear]').forEach(sel => sel.addEventListener('change', () => onGearChange?.(sel.dataset.gear, sel.value)));
   panel.querySelector('[data-clear-gear]').addEventListener('click', () => onGearChange?.('__clear__', null));
  }
  if (key === 'outfit') {
   const input = panel.querySelector('[data-param="outfit"]'), select = document.createElement('select');
   select.id = input.id; select.dataset.param = 'outfit';
   select.innerHTML = ['Tunic','Coat','Armor','Robe','Explorer'].map((lbl, i) => `<option value="${i}">${lbl}</option>`).join('');
   select.value = input.value; input.replaceWith(select); panel.querySelector('[data-slider="outfit"]').hidden = true;
  }
  if (key === 'color') {
   const grid = document.createElement('div');
   grid.className = 'character-palette-grid';
   for (const input of [...fieldset.querySelectorAll('[data-color], [data-palette]')]) {
    const wrap = document.createElement('div');
    wrap.className = 'character-swatch';
    wrap.append(fieldset.querySelector(`label[for="${input.id}"]`), input);
    grid.append(wrap);
   }
   const reset = document.createElement('button');
   reset.type = 'button';
   reset.textContent = 'Reset extra colors';
   reset.dataset.resetPalette = '';
   const optList = obj => Object.entries(obj).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
   const matBox = document.createElement('div');
   matBox.className = 'character-mat-grid';
   matBox.innerHTML = `
    <label>Skin finish<select data-mat="skinFinish">${optList(SKIN_FINISHES)}</select></label>
    <label>Outfit fabric<select data-mat="outfitFabric">${optList(OUTFIT_FABRICS)}</select></label>
    <label>Eye style<select data-mat="eyeStyle">${optList(EYE_STYLES)}</select></label>
    <label>Metal wear<input type="range" data-mat="metalWear" min="0" max="1" step="0.05" value="0.25"></label>
    <label>Accent glow<input type="range" data-mat="emissiveAccent" min="0" max="1" step="0.05" value="0.45"></label>`;
   matBox.querySelectorAll('[data-mat]').forEach(el => {
    const evt = el.type === 'range' ? 'input' : 'change';
    el.addEventListener(evt, () => onMaterialChange?.(el.dataset.mat, el.type === 'range' ? Number(el.value) : el.value));
   });
   panel.append(grid, matBox, reset);
  }
  if (key === 'studio') {
   const opts = map => Object.entries(map).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
   panel.insertAdjacentHTML('beforeend', `
    <div class="character-studio-grid">
     <label>Pose<select data-studio="pose">${opts(POSE_PRESETS)}</select></label>
     <label>Expression<select data-studio="expression">${opts(EXPRESSION_PRESETS)}</select></label>
     <label>Lighting<select data-studio="lighting">${opts(LIGHTING_PRESETS)}</select></label>
     <label>Backdrop<input type="color" data-studio-bg value="#263440"></label>
    </div>
    <div class="character-studio-sliders">
     <label>Key angle <input type="range" data-studio="keyAngle" min="0" max="360" step="5" value="45"></label>
     <label>Key light <input type="range" data-studio="keyIntensity" min="0.2" max="6" step="0.1" value="3"></label>
     <label>Fill light <input type="range" data-studio="fillIntensity" min="0" max="3" step="0.1" value="0.7"></label>
     <label>Rim light <input type="range" data-studio="rimIntensity" min="0" max="5" step="0.1" value="2.5"></label>
    </div>
    <div class="character-studio-toggles">
     <button type="button" data-studio-toggle="turntable" aria-pressed="false">Turntable</button>
     <button type="button" data-studio-toggle="idle" aria-pressed="true">Idle motion</button>
    </div>`);
   panel.querySelectorAll('[data-studio]').forEach(el => {
    const evt = el.type === 'range' ? 'input' : 'change';
    el.addEventListener(evt, () => {
     const k = el.dataset.studio;
     const v = el.type === 'range' ? Number(el.value) : el.value;
     onStudioChange?.(k, v);
    });
   });
   panel.querySelector('[data-studio-bg]').addEventListener('change', e => onStudioChange?.('backdrop', e.target.value));
   panel.querySelectorAll('[data-studio-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
     const k = btn.dataset.studioToggle;
     const next = btn.getAttribute('aria-pressed') !== 'true';
     btn.setAttribute('aria-pressed', String(next));
     onStudioChange?.(k, next);
    });
   });
  }
  if (key === 'remix') {
   const presetOpts = Object.entries(presets).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
   const lockKeys = [['style','Style'],['body','Body'],['face','Face'],['hair','Hair'],['outfit','Outfit'],['gear','Gear'],['color','Color']];
   panel.insertAdjacentHTML('beforeend', `
    <div class="character-subtabs" role="group" aria-label="Remix and OC tools">
     <button type="button" data-remix-view="roll" aria-pressed="true">Roll &amp; Blend</button>
     <button type="button" data-remix-view="card" aria-pressed="false">OC Card &amp; Save</button>
    </div>
    <div class="character-remix-pane" data-remix-pane="roll">
     <p class="character-remix-note">Lock any category you want to keep, then roll a fresh OC combination.</p>
     <div class="character-lock-grid" role="group" aria-label="Lock categories when randomizing">
      ${lockKeys.map(([k, lbl]) => `<button type="button" data-remix-lock="${k}" aria-pressed="false">🔓 ${lbl}</button>`).join('')}
     </div>
     <button type="button" class="character-randomize-btn" data-remix-randomize>Randomize unlocked</button>
     <div class="character-blend-box">
      <label>Preset A<select data-blend-a>${presetOpts}</select></label>
      <label>Preset B<select data-blend-b>${presetOpts}</select></label>
      <label>Mix <span data-blend-readout>50%</span><input type="range" data-blend-t min="0" max="1" step="0.05" value="0.5"></label>
      <button type="button" data-blend-apply>Apply blend</button>
     </div>
    </div>
    <div class="character-oc-pane" data-remix-pane="card" hidden>
     <div class="character-oc-fields">
      <label>Name<input type="text" data-profile="name" maxlength="60" placeholder="e.g. Kaelen"></label>
      <label>Role / title<input type="text" data-profile="title" maxlength="80" placeholder="e.g. Sky Scout"></label>
      <label>Pronouns<input type="text" data-profile="pronouns" maxlength="32" placeholder="e.g. they/them"></label>
      <label>Tags<input type="text" data-profile="tags" maxlength="120" placeholder="fantasy, ranger"></label>
      <label class="character-oc-wide">Bio<textarea data-profile="bio" rows="2" maxlength="400" placeholder="Short backstory or signature trait…"></textarea></label>
     </div>
     <div class="character-oc-actions">
      <button type="button" data-oc-save>Save OC</button>
      <button type="button" data-oc-sheet>Sheet PNG</button>
      <button type="button" data-oc-copy-share>Copy code</button>
     </div>
     <div class="character-share-row">
      <input type="text" data-oc-share-input placeholder="Paste OC1: share code…" aria-label="OC share code">
      <button type="button" data-oc-load-share>Load</button>
     </div>
     <div class="character-roster" data-oc-roster aria-label="Saved OCs"></div>
    </div>`);
   panel.querySelectorAll('[data-remix-view]').forEach(btn => {
    btn.addEventListener('click', () => {
     const view = btn.dataset.remixView;
     panel.querySelectorAll('[data-remix-view]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
     panel.querySelectorAll('[data-remix-pane]').forEach(p => { p.hidden = p.dataset.remixPane !== view; });
    });
   });
   panel.querySelectorAll('[data-profile]').forEach(el => {
    el.addEventListener('input', () => onProfileChange?.(el.dataset.profile, el.value));
   });
   panel.querySelector('[data-oc-save]').addEventListener('click', () => onSaveOc?.());
   panel.querySelector('[data-oc-sheet]').addEventListener('click', () => onExportSheet?.());
   panel.querySelector('[data-oc-copy-share]').addEventListener('click', () => onCopyShare?.(panel.querySelector('[data-oc-share-input]')));
   panel.querySelector('[data-oc-load-share]').addEventListener('click', () => onLoadShare?.(panel.querySelector('[data-oc-share-input]').value));
   panel.querySelector('[data-oc-roster]').addEventListener('click', e => {
    const loadBtn = e.target.closest('[data-roster-load]');
    if (loadBtn) { onLoadOc?.(loadBtn.dataset.rosterLoad); return; }
    const delBtn = e.target.closest('[data-roster-del]');
    if (delBtn) onDeleteOc?.(delBtn.dataset.rosterDel);
   });
   const selA = panel.querySelector('[data-blend-a]');
   const selB = panel.querySelector('[data-blend-b]');
   if (selA.options.length > 1) selB.selectedIndex = Math.min(4, selB.options.length - 1);
   const slider = panel.querySelector('[data-blend-t]');
   const readout = panel.querySelector('[data-blend-readout]');
   slider.addEventListener('input', () => { readout.textContent = Math.round(Number(slider.value) * 100) + '%'; });
   panel.querySelectorAll('[data-remix-lock]').forEach(btn => {
    btn.addEventListener('click', () => {
     const locked = btn.getAttribute('aria-pressed') !== 'true';
     btn.setAttribute('aria-pressed', String(locked));
     btn.textContent = (locked ? '🔒 ' : '🔓 ') + btn.textContent.replace(/^[🔒🔓]\s*/, '');
    });
   });
   const getLocks = () => Object.fromEntries([...panel.querySelectorAll('[data-remix-lock]')].map(b => [b.dataset.remixLock, b.getAttribute('aria-pressed') === 'true']));
   panel.querySelector('[data-remix-randomize]').addEventListener('click', () => onRandomize?.(getLocks()));
   panel.querySelector('[data-blend-apply]').addEventListener('click', () => onBlend?.(selA.value, selB.value, Number(slider.value)));
  }
  if(key==='hair'){
   const hsInput=panel.querySelector('[data-param="hairStyle"]'),hsSelect=document.createElement('select');
   hsSelect.id=hsInput.id;hsSelect.dataset.param='hairStyle';
   hsSelect.innerHTML=['Crop','Side-swept bob','Long','Twists','Big round'].map((lbl,i)=>`<option value="${i}">${lbl}</option>`).join('');
   hsSelect.value=hsInput.value;hsInput.replaceWith(hsSelect);panel.querySelector('[data-slider="hairStyle"]').hidden=true;
   const input=panel.querySelector('[data-param="hairPhysics"]'),select=document.createElement('select');
   select.id=input.id;select.dataset.param='hairPhysics';select.innerHTML='<option value="0">Off · sculpted hair</option><option value="1">On · simulated locks</option>';select.value=input.value;
   panel.querySelector(`label[for="${input.id}"]`).textContent='Dynamic hair';input.replaceWith(select);panel.querySelector('[data-slider="hairPhysics"]').hidden=true;
   const note=document.createElement('p');
   note.textContent='Turn on Dynamic hair for simulated locks with pinned roots and head collision. Hair volume controls length; hair style changes the groom. Adjust wind, stiffness and damping, then test a gust. This browser study uses a simplified strand solver; Blender has more detailed simulation and collision controls. JSON saves settings; OBJ captures a static pose.';
   const gust=document.createElement('button');gust.type='button';gust.textContent='Test a gust';gust.dataset.hairGust='';
   const motion=document.createElement('button');motion.type='button';motion.textContent='Play hair motion';motion.dataset.hairMotion='';motion.setAttribute('aria-pressed','false');panel.append(motion,gust);addHelp('About dynamic hair',note);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-controls', panel.id);
  button.setAttribute('aria-pressed', String(!panel.hidden));
  button.addEventListener('click', () => {
   for (const p of fieldset.querySelectorAll('.character-panel')) p.hidden = p !== panel;
   for (const b of nav.children) b.setAttribute('aria-pressed', String(b === button));
  });
  nav.append(button);
  fieldset.append(panel);
 }
 fieldset.querySelector('legend').after(nav);
 const toolbar = document.createElement('div');
 toolbar.className = 'character-inspection';
 toolbar.setAttribute('role', 'group');
 toolbar.setAttribute('aria-label', 'Preview appearance');
 for (const [key, label] of [['shaded','Shaded'],['silhouette','Silhouette'],['wireframe','Wireframe']]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(key === 'shaded'));
  button.addEventListener('click', () => {
   for (const b of toolbar.children) b.setAttribute('aria-pressed', String(b === button));
   onInspection(key);
  });
  toolbar.append(button);
 }
 host.querySelector('.d3w-view').before(toolbar);
 // Refresh from project state, including presets, restored saves and undo/redo.
 return (params, studio, background, gear, materials, profile, roster) => {
  const style = Math.round(params.artStyle), humanoid = style === 0 || style === 4;
  const mascot = style === 3;
  for (const name of ['ears','muzzle','tail','jaw','nose','mouth',
   'hair','hairStyle','hairPhysics','hairStiffness','hairDamping','hairWind','outfit']) {
   const input = host.querySelector(`[data-param="${name}"]`);
   const supported = ['ears','muzzle','tail'].includes(name) ? mascot : humanoid;
   const simulation = ['hairStiffness','hairDamping','hairWind'].includes(name);
   const visible = supported && (!simulation || Boolean(params.hairPhysics));
   input.closest('.d3w-field').hidden = !visible;
   for (const control of input.closest('.d3w-field').querySelectorAll('input, select')) control.disabled = !visible;
  }
  for (const key of ['hair','outfit']) {
   const panel = host.querySelector(`#${id}-panel-${key}`);
   const button = nav.querySelector(`[aria-controls="${panel.id}"]`);
   button.hidden = !humanoid;
   button.disabled = !humanoid;
   if (!humanoid && !panel.hidden) nav.firstElementChild.click();
  }
  for (const button of host.querySelectorAll('[data-hair-motion], [data-hair-gust]')) {
   button.hidden = !humanoid || !params.hairPhysics;
   button.disabled = button.hidden;
  }
  const skin = host.querySelector('[data-color="color"]');
  host.querySelector(`label[for="${skin.id}"]`).textContent = mascot ? 'Fur color' : style === 2 ? 'Figure color' : 'Skin tone';
  const showPalette = {
   hair: style !== 2,
   iris: true,
   trousers: style !== 2,
   leather: style !== 2,
   metal: true,
   accent: style !== 2
  };
  for (const input of host.querySelectorAll('[data-palette]')) {
   const key = input.dataset.palette;
   const visible = showPalette[key] !== false;
   input.closest('.character-swatch').hidden = !visible;
   input.disabled = !visible;
  }
  if (studio) {
   for (const el of host.querySelectorAll('[data-studio]')) {
    const k = el.dataset.studio;
    if (studio[k] !== undefined) el.value = String(studio[k]);
   }
   for (const btn of host.querySelectorAll('[data-studio-toggle]')) {
    btn.setAttribute('aria-pressed', String(Boolean(studio[btn.dataset.studioToggle])));
   }
  }
  if (gear) {
   for (const el of host.querySelectorAll('[data-gear]')) {
    const slot = el.dataset.gear;
    if (gear[slot] !== undefined) el.value = String(gear[slot]);
   }
  }
  if (materials) {
   for (const el of host.querySelectorAll('[data-mat]')) {
    const k = el.dataset.mat;
    if (materials[k] !== undefined) el.value = String(materials[k]);
   }
  }
  if (profile) {
   for (const el of host.querySelectorAll('[data-profile]')) {
    const k = el.dataset.profile;
    if (document.activeElement !== el) el.value = profile[k] || '';
   }
  }
  if (Array.isArray(roster)) {
   const box = host.querySelector('[data-oc-roster]');
   if (box) {
    if (!roster.length) {
     box.innerHTML = '<p class="character-roster-empty">No saved OCs yet. Name your character and click Save OC.</p>';
    } else {
     box.replaceChildren();
     for (const item of roster) {
      const row = document.createElement('div');
      row.className = 'character-roster-item';
      const dot = document.createElement('i');
      dot.className = 'character-preset-dot';
      dot.style.setProperty('--c1', item.color);
      dot.style.setProperty('--c2', item.secondary);
      const label = document.createElement('span');
      label.textContent = item.title ? `${item.name} · ${item.title}` : item.name;
      const load = document.createElement('button');
      load.type = 'button';
      load.textContent = 'Load';
      load.dataset.rosterLoad = item.id;
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.setAttribute('aria-label', `Delete ${item.name}`);
      del.dataset.rosterDel = item.id;
      row.append(dot, label, load, del);
      box.append(row);
     }
    }
   }
  }
  const bg = host.querySelector('[data-studio-bg]');
  if (bg && background) bg.value = background;
 };

}

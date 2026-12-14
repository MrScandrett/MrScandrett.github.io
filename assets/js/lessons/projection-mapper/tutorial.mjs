const tips = {
  quad: 'Fit a rectangular flat or screen. Drag each corner to its matching corner on the set, then check the edges with Test card.',
  triangle: 'Cover a roof peak or angled panel. Pin the top point first, then line up the two lower corners.',
  circle: 'Fit a clock, moon or round window. Drag the corners of its bounding box until the rim matches the prop.',
  mask: 'Block light over scenery. Put this black shape above the picture in Surfaces and adjust its edges around the prop.',
  trace: 'Click around an irregular prop, then click the first point to close the mask. Leave a small margin for light spill.',
  undo: 'Reverse your last edit. Check the stage before undoing again.',
  redo: 'Bring back an edit you just undid. Do this before making another change.',
  snap: 'Pull a dragged corner onto the nearest corner of another surface, or onto the edge of the output, so two flats meet exactly. Hold Alt while dragging to turn it off for one move.',
  handles: 'Hide the editing outlines to judge the composition. Press H again to adjust corners.',
  test: 'Send a grid to every mapped surface. Align the corners, check straight lines and turn it off before the audience arrives.',
  photo: 'Use a stage photo for the preview. Take it from beside the projector lens so the angles match.',
  projector: 'Send a clean picture to a second window. Extend your desktop, move the window to the projector and double-click for full screen. Pressing again closes it.',
  fullout: 'Fill this display with the clean show. Use it for a single-screen check. Press Escape to return to the desk.',
  blackout: 'Press B to send black immediately. Cues can still advance behind black in live operation. Check the live cue before pressing B again.',
  save: 'Download a show file before rehearsal. Keep the original media beside it and test reopening on the booth computer.',
  open: 'Load a saved show file. Save the current show first, then check every source and cue after loading.',
  demo: 'Load a practice set with example cues. Save your own show first, then study how several surfaces change together.',
  new: 'Clear the surfaces and cues to start a show. Download a backup first.',
  back: 'Return to the previous cue immediately. Use this to repeat a transition during rehearsal.',
  record: 'Capture the current look as a new cue at the end of the list. Name it after the script moment and set its fade time.',
  image: 'Import a picture, then choose it for a surface. Crop away unwanted borders in Input.',
  video: 'Choose a local clip. Check its first frame, loop and sound before the show. Keep the original file handy.',
  camera: 'Allow camera access to use a live feed. Check the framing and keep the projection screen out of view to avoid feedback.',
  'pm-go': 'Run the cue on standby and advance to the next one. Read the standby name, wait for the caller’s GO, then press Space once.',
  'pm-title-input': 'Name the show with its production and rehearsal date so the booth crew can identify the right version.',
  'pm-preset': 'Load a prepared show with matching looks and cues. Save your current work first, then refit the shapes to your set.',
  'pm-layout': 'Choose two projectors for a panoramic stage. A shows the left side, B the right. Open each window separately.',
  'projector-b': 'Move B to the right projector display and double-click for full screen.',
  'pm-align': 'Send an alignment pattern to the output windows. Match the cyan center lines, then switch the grid off.',
  'pm-gamma': 'Adjust how much light the overlapping edges contribute. Try 2.2 first.',
  'pm-overlap': 'Set the shared width as a percentage of one projector. Fit the two outputs again after changing it.',
  'pm-cue-hold': 'Seconds to wait after the fade before automatically running the next cue. Leave blank for manual GO.',
  'pm-res': 'Match the pixel dimensions to the projector before mapping. Changing them later can shift your alignment.',
  'pm-backdrop': 'Choose the scenery behind the preview. This helps you judge placement without sending the scenery image to the projector.',
  'pm-ambient': 'Simulate room light in the preview. Raise it to see which details may wash out under stage lights.',
  'pm-overlay': 'Drag inside a surface to move it. Drag a corner to pin it to the scenery. Use arrow keys for small adjustments.',
  'pm-input': 'Drag the crop box over the part of the picture you need. Its corners change the crop without moving the surface.',
  'pm-mask-toggle': 'Press K to bypass every mask for a closed curtain. The next cue recalls its programmed mask mode.',
  'pm-mask-manager': 'Toggle masks individually or by group. Record or update a cue to save the live changes.',
  'pm-src-search': 'Type part of a look’s name to narrow the library. Clear the search to see the entire category.',
  cues: 'Arrange the show in script order. Set a cue on standby to prepare it without changing the picture.',
  sources: 'Select a surface, choose a picture or animated look, then adjust its settings and crop in Input.',
  'edit-input': 'Open Sources & Input to crop the picture while keeping the stage corners in place.',
  'full-input': 'Restore the whole picture. Use this if a title or face has been cropped off.',
  'reset-mesh': 'Remove mesh adjustments. Start again with the corners aligned before moving interior points.',
  square: 'Straighten the surface into a rectangle before fitting it to a new flat.',
  up: 'Move the surface one layer toward the audience. Put foreground details above the scenery.',
  down: 'Move the surface one layer behind its neighbor. Use this to put a wall behind a fireplace.',
  'add-point': 'Add another corner to the mask to follow a bend in the prop.',
  dup: 'Copy this surface, then move the copy to a matching piece of scenery.',
  del: 'Remove the selected surface. Check its name and which cues use it before deleting.',
  behind: 'Choose a background for the same mapped area. Put brickwork behind a transparent fireplace, for example.',
  above: 'Choose a foreground layer. Use a picture with transparent areas so the background can show through.',
  name: 'Name this surface after its physical location, such as Stage Left Window.',
  opacity: 'Adjust how much of the layer shows. Lower it to reveal the picture underneath. Keep masks at full strength to block light.',
  blend: 'Choose how overlapping pictures combine. Start with Over and try Screen for glowing effects over dark scenery.',
  perspective: 'Keep straight lines aligned on a flat viewed at an angle. Check with the grid before adding mesh points.',
  meshOn: 'Add interior handles for curved scenery. Align the outer corners first, then adjust the middle.',
  smooth: 'Round the transitions between mesh points. Check that straight edges stay straight.',
  precision: 'Increase detail if a curve looks angular. Use the lowest setting that looks smooth to save graphics work.',
  feather: 'Soften the outside of the mask. Start small and watch the prop edge for light spill.',
  toggle: 'Pause or resume this video. Check the starting frame during rehearsal.',
  restart: 'Return the clip to its beginning and play immediately.',
  loop: 'Repeat the clip continuously. Watch the join between the last and first frames.',
  sound: 'Enable clip audio only after checking where the computer sends sound.',
  stopcam: 'Stop the live camera feed when it is no longer needed.',
  upload: 'Choose a logo with a transparent background. Check its contrast against the title.',
  default: 'Restore the school seal on the title design.',
  none: 'Remove the logo to keep the title uncluttered.',
  knockout: 'Remove a white background from the logo. Check that white details inside the mark survive.',
  line: 'Enter a short credit above the title. Use | to start another line.',
  'pm-cue-pick': 'Put this cue on standby without playing it. Check its name before pressing GO.',
  'pm-cue-num': 'Match the cue number to the script. Changing the number does not reorder playback.',
  'pm-cue-name': 'Use a short, recognizable trigger such as “Curtain rises”.',
  'pm-cue-fade': 'Set transition length in seconds. Use 0 for a cut or try 3 for a gradual change.',
  'pm-cue-go': 'Run this exact cue immediately, skipping standby. Use it to rehearse a specific scene.',
  'pm-cue-update': 'Replace this cue’s look with the current stage picture. Verify the cue number before overwriting it.',
  'pm-cue-up': 'Move this cue earlier in playback. Check the script number separately.',
  'pm-cue-down': 'Move this cue later in playback. Rehearse the new transition.',
  'pm-cue-del': 'Remove this cue from playback. Check which cue will come next.',
};

function explain(el) {
  const d = el.dataset;
  const key = d.act || d.do || d.rtab || d.layer || d.k || d.v || d.c || el.id;
  if (key === 'full-input-global') return tips['full-input'];
  if (tips[key]) return tips[key];
  if (el.closest('.pm-cue-fade')) return tips['pm-cue-fade'];
  for (const name of el.classList) if (tips[name]) return tips[name];
  if (el.closest('[data-eye]')) return 'Hide just this picture. The other layers on the same surface stay on.';
  if (el.closest('[data-content]')) return 'Select this picture to edit its source, crop, color and opacity. All pictures here follow the same physical corners.';
  if (el.closest('[data-comp="save"]')) return 'Keep a copy of these pictures and settings in this browser. Apply the stack to another flat without moving its corners.';
  if (el.closest('.pm-composition')) return el.title || 'Reuse a saved stack on the selected surface.';
  if (el.closest('#pm-layer-tools, .pm-folder')) return el.title || 'Select and arrange layers.';
  if (el.closest('.pm-layer-lock')) return 'Lock the shape in place while changing its picture or playing cues.';
  if (el.closest('#pm-surfaces')) return el.matches('input') ? 'Show or hide this surface. Check for an exposed layer behind it.' : 'Select this surface for editing. The top row sits in front of the others.';
  if (el.closest('.pm-menu-stage')) return 'Set output resolution and preview lighting. Match the projector first, then line up the scenery.';
  if (el.closest('.pm-menu-file')) return 'Save a backup, reopen a show or start a practice set. Save before replacing the current show.';
  if (el.closest('.pm-media-card')) return el.closest('.pm-libitem') ? 'Drag a look onto the stage or a surface row. Click to use the placement selected beside the surface name.' : el.title;
  if (el.id === 'pm-placement') return 'Replace swaps one picture. Add above or behind keeps the existing picture and shares the same corners.';
  if (el.dataset.browser) return 'Browse shows the media library. Settings & crop edits the active picture.';
  if (el.matches('.pm-srcpick-btn,[data-src]')) return 'Assign a look to the selected surface. Check the crop and opacity before recording a cue.';
  if (el.closest('#pm-src-filters')) return 'Narrow the library to this family of looks. Choose All to browse every category.';
  if (d.mesh) return 'Set the number of mesh divisions. Start with a few, adding more only where the scenery bends.';
  if (d.soft) return 'Fade this edge into the neighboring surface. Increase gradually until the seam disappears.';
  if (d.rgb) return 'Balance this color channel against nearby surfaces. Start at 100% and adjust in small steps.';
  if (d.k?.startsWith('flip')) return 'Mirror the picture along this axis. Check lettering to make sure it reads correctly.';
  if (d.p) return 'Adjust this setting for the source. Check every surface sharing it before recording your next cue.';
  if (el.matches('summary')) return 'Expand this group to inspect its controls. Collapse it again to make room for other settings.';
  if (el.matches('a')) return 'Follow this link to its destination. Save your work before leaving the desk.';
  return el.title || 'Expand the workspace for a larger editing view. Use the output controls to send a clean picture to the projector.';
}

export function installTutorial(root, freeze, selectTab, openSourceMenu) {
  const toggle = root.querySelector('#pm-tutorial');
  const card = document.createElement('aside');
  card.className = 'pm-guide';
  card.hidden = true;
  card.setAttribute('aria-label', 'Tutorial Mode');
  card.innerHTML = '<small>Ⅱ  SHOW PAUSED</small><div aria-live="polite"><strong></strong><p></p></div><button type="button" hidden></button> <button type="button" hidden>Unpin</button> <button type="button">Exit tutorial</button>';
  root.append(card);
  const [open, unpin, exit] = card.querySelectorAll('button');
  let target, pinned = false;
  function mark(el) {
    target?.classList.remove('pm-inspected');
    target = el;
    target?.classList.add('pm-inspected');
  }
  function place() {
    const r = target?.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight;
    const x = r ? r.left + (r.width - w) / 2 : (innerWidth - w) / 2;
    const y = !r ? innerHeight - h - 18 : r.bottom + h + 16 < innerHeight ? r.bottom + 10 : r.top - h - 10;
    card.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px';
    card.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
  }
  function inspect(el, pin) {
    if (el && target === el && pinned === pin) return;
    mark(el);
    pinned = pin;
    unpin.hidden = !pin;
    const label = el?.getAttribute('aria-label') || el?.closest('label')?.querySelector('span')?.textContent ||
      el?.title || el?.textContent?.trim() || el?.closest('label')?.textContent;
    card.querySelector('strong').textContent = el ? label?.trim().slice(0, 80) || 'Stage control' : 'Explore Stage Mapper';
    card.querySelector('p').textContent = el ? explain(el) : 'Hover or Tab to explore. Click or tap to pin an explanation. Press Esc to resume. Live cameras keep capturing.';
    const nav = el?.matches('summary, a[href], [data-rtab], [data-do="edit-input"], .pm-srcpick-btn, [data-layer], .creation-app-fullscreen');
    open.hidden = !nav || !pin;
    open.textContent = el?.matches('summary') && el.parentElement.open ? 'Collapse group' : el?.matches('a,.creation-app-fullscreen') ? 'Exit & open' : 'Open panel';
    place();
  }
  function set(active) {
    card.hidden = !active;
    root.classList.toggle('pm-learning', active);
    toggle.setAttribute('aria-pressed', String(active));
    freeze(active);
    if (active) inspect(null, false);
    else { mark(null); pinned = false; toggle.focus({ preventScroll: true }); }
  }
  toggle.onclick = () => set(card.hidden);
  unpin.onclick = () => inspect(null, false);
  exit.onclick = () => set(false);
  open.onclick = () => {
    const el = target;
    if (!el) return;
    if (el.matches('.pm-srcpick-btn,[data-layer]')) openSourceMenu(el);
    else if (el.matches('summary')) el.parentElement.open = !el.parentElement.open;
    else if (el.dataset.rtab || el.dataset.do === 'edit-input') selectTab(el.dataset.rtab || 'sources');
    else { set(false); el.click(); return; }
    inspect(null, false);
  };
  // Keep pointer events on the card from dismissing the menu being explained.
  card.addEventListener('pointerdown', e => e.stopPropagation());
  function intercept(e) {
    if (card.hidden || e.target.closest?.('.pm-srcmenu')) return;
    const key = e.type === 'keydown';
    if (key && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); set(false); return; }
    if (toggle.contains(e.target) || card.contains(e.target)) {
      if (key && !['Tab', 'Enter', ' '].includes(e.key)) e.stopImmediatePropagation();
      return;
    }
    const el = e.target.closest?.('button,summary,input,select,textarea,a,canvas') || e.target.closest?.('label')?.control;
    if (e.type === 'pointermove') {
      e.stopImmediatePropagation();
      return;
    }
    if (e.type === 'pointerover' || e.type === 'focusin') {
      if (el && (!pinned || e.type === 'focusin')) inspect(el, false);
      return;
    }
    if (key && e.key === 'Tab') return;
    e.stopImmediatePropagation();
    if (e.type !== 'pointerdown' || e.pointerType !== 'touch') e.preventDefault();
    if (el && (e.type === 'click' || (key && ['Enter',' '].includes(e.key)))) {
      inspect(el, true);
      if (key) (open.hidden ? exit : open).focus();
    }
  }
  for (const type of ['pointerover','pointermove','focusin','pointerdown','mousedown','click','dblclick','keydown','beforeinput','paste','drop','contextmenu']) {
    root.addEventListener(type, intercept, true);
  }
  window.addEventListener('resize', () => { if (!card.hidden) place(); });
}

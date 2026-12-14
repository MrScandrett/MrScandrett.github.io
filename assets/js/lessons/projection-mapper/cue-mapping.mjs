import { resizeMesh, fadeProgress } from './warp.mjs';

const keys = ['points','feather','corners','mesh','meshOn','perspective','precision','smooth','formula'];
export function captureMap(s) {
  return structuredClone(Object.fromEntries(keys.filter(k => k in s).map(k => [k,s[k]])));
}

export function recallMap(s, map) {
  if (s.geometryLocked) return;
  if (map) s.sharedMap ||= captureMap(s);
  else {
    if (!s.sharedMap) return;
    map = s.sharedMap;
    delete s.sharedMap;
  }
  delete s.formula;
  Object.assign(s,structuredClone(map));
}

export function scaleMap(map,x,y) {
  for (const p of map.points || map.corners) { p[0] *= x; p[1] *= y; }
  if (map.mesh) map.mesh.off = map.mesh.off.map((v,i) => v * (i % 2 ? y : x));
}

export function morphMap(from,to,k) {
  if (k >= 1) return to;
  const mix = (a,b) => a + (b-a)*k;
  const points = (a,b) => b.map(([x,y],i) => [mix(a[i][0],x),mix(a[i][1],y)]);
  if (to.points) return from.points.length === to.points.length
    ? { ...to, points:points(from.points,to.points), feather:mix(from.feather,to.feather) } : to;
  const out = { ...to, corners:points(from.corners,to.corners) };
  if (from.meshOn || to.meshOn) {
    const cols = Math.max(from.mesh.cols,to.mesh.cols), rows = Math.max(from.mesh.rows,to.mesh.rows);
    const offsets = s => s.mesh.cols === cols && s.mesh.rows === rows ? s.mesh.off : resizeMesh(s.mesh,cols,rows,s.smooth).off;
    const a = offsets(from), b = offsets(to);
    out.meshOn = true;
    out.mesh = { cols, rows, off:b.map((v,i) => mix(from.meshOn ? a[i] : 0,to.meshOn ? v : 0)) };
  }
  return out;
}

export function installCueMapping({root, show, standby, remember, changed, status}) {
  const get = selector => root.querySelector(selector);
  const toggle = get('#pm-mask-toggle');
  const masks = () => show().surfaces.filter(s => s.shape === 'mask');
  let outlines = true, pending = null;
  const level = s => show().masksOn !== false && s.visible ? s.opacity : 0;
  function sync() {
    const all = masks(), on = show().masksOn !== false;
    toggle.setAttribute('aria-pressed',String(on));
    toggle.textContent = on ? 'Masks on · ' + all.filter(s => s.visible && s.opacity > 0).length + '/' + all.length : 'Masks OFF';
    if (pending) toggle.textContent = 'Masks → ' + (on ? 'ON' : 'OFF');
    const next = standby();
    get('#pm-next-mask').textContent = pending ? 'Mask transition' : next ? 'Next · ' + labels[next.masks] : '';
  }
  function opacity(s,now) {
    if (!pending) return level(s);
    const k = fadeProgress(now - pending.start,pending.duration);
    const old = pending.levels.get(s) ?? 0;
    return now < pending.start ? old : old + (level(s)-old)*k;
  }
  function maskShape(s,now) {
    const from = pending?.shapes.get(s);
    if (!from || s.geometryLocked) return s;
    if (now < pending.start) return from;
    if (pending.morph) return morphMap(from,s,fadeProgress(now-pending.start,pending.duration));
    return s;
  }
  function tick(now) {
    if (pending && now >= pending.start + pending.duration) { pending = null; sync(); }
  }
  function recall(c,now) {
    if (c.masks === 'keep') return;
    const levels = new Map(masks().map(s => [s,opacity(s,now)]));
    const shapes = new Map(masks().map(s => [s,{shape:'mask',...captureMap(maskShape(s,now))}]));
    const delay = c.maskTiming === 'delay' ? c.maskDelay : c.maskTiming === 'after' ? c.fade : 0;
    const duration = c.maskTiming === 'fade' ? c.fade : 0;
    pending = delay || duration ? {start:now + delay,duration,levels,shapes,morph:c.mapping === 'morph'} : null;
    show().masksOn = c.masks !== 'off';
  }
  function bypass() {
    remember();
    pending = null;
    show().masksOn = show().masksOn === false;
    changed(); sync();
    status(show().masksOn ? 'Masks enabled.' : 'All masks bypassed. The next cue can restore them.');
  }
  toggle.onclick = bypass;
  const labels = { on:'Masks on', off:'Masks off', keep:'Keep masks' };
  const modes = { shared:'Shared', cut:'Cut', morph:'Morph', crossfade:'Crossfade', black:'Via black' };
  function select(options,value,label) {
    const input = document.createElement('select');
    input.setAttribute('aria-label',label);
    for (const [v,l] of Object.entries(options)) input.add(new Option(l,v));
    input.value = value;
    return input;
  }
  function manager(c) {
    const dlg = document.createElement('dialog');
    dlg.className = 'pm-media-dialog pm-mask-dialog';
    dlg.innerHTML = '<strong></strong><form><div class="pm-mask-rows"></div><div class="pm-btns"><button type="submit">Apply</button><button type="button">Cancel</button></div></form>';
    const form = dlg.querySelector('form'), rows = form.firstChild;
    const title = c ? 'Q' + c.number + ' · ' + c.name : 'Live masks';
    dlg.setAttribute('aria-label',title);
    dlg.firstChild.textContent = title;
    const checks = new Map();
    function field(name,control) {
      const label = document.createElement('label');
      label.append(name,control); rows.append(label);
    }
    function check(name,on) {
      const input = document.createElement('input');
      input.type = 'checkbox'; input.checked = on; field(name,input);
      return input;
    }
    const master = select(c ? labels : {on:labels.on,off:labels.off}, c ? c.masks : show().masksOn === false ? 'off' : 'on','Mask mode');
    field('Output',master);
    let timing, delay, mapping, preview, recapture, width, height;
    const output = show().output;
    function dimension(label,key) {
      const input = document.createElement('input');
      Object.assign(input,{ type:'number', min:'1', max:String(output[key]), step:'1', required:true,
        value:Math.round(c.canvas?.[key] ?? output[key]) });
      input.dataset.canvas = key;
      field(label,input);
      return input;
    }
    if (c) {
      timing = select({instant:'Instant',fade:'Fade with cue',after:'After fade',delay:'Delay'},c.maskTiming,'Mask timing');
      field('Mask timing',timing);
      delay = document.createElement('input');
      Object.assign(delay,{type:'number',min:'0',max:'300',step:'0.1',value:c.maskDelay});
      field('Delay (seconds)',delay);
      timing.onchange = () => { delay.parentElement.hidden = timing.value !== 'delay'; };
      timing.onchange();
      mapping = select(modes,c.mapping,'Mapping transition');
      field('Mapping',mapping);
      recapture = check('Capture current geometry',c.mapping === 'shared');
      width = dimension('Canvas width (px)','w');
      height = dimension('Canvas height (px)','h');
      mapping.onchange = () => {
        for (const input of [recapture,width,height]) {
          input.disabled = input.parentElement.hidden = mapping.value === 'shared';
        }
      };
      mapping.onchange();
      recapture.onchange = () => {
        width.value = recapture.checked ? output.w : c.canvas?.w ?? output.w;
        height.value = recapture.checked ? output.h : c.canvas?.h ?? output.h;
      };
    } else preview = check('Mask outlines with handles',outlines);
    const groups = new Map();
    for (const s of masks()) {
      const name = s.group?.trim() || '';
      if (!groups.has(name)) groups.set(name,[]);
      groups.get(name).push(s);
    }
    for (const [name,group] of groups) {
      const groupBox = name ? check('Group · ' + name,false) : null;
      const update = () => {
        if (!groupBox) return;
        groupBox.checked = group.every(s => checks.get(s).checked);
        groupBox.indeterminate = !groupBox.checked && group.some(s => checks.get(s).checked);
      };
      for (const s of group) {
        const input = check(s.name,c?.states[s.id]?.visible ?? s.visible);
        input.onchange = update;
        checks.set(s,input);
      }
      if (groupBox) groupBox.onchange = () => group.forEach(s => { checks.get(s).checked = groupBox.checked; });
      update();
    }
    if (!groups.size) rows.append('Add a mask or trace around a prop to list it here.');
    form.onsubmit = e => {
      e.preventDefault();
      remember();
      if (c) {
        c.masks = master.value; c.maskTiming = timing.value; c.maskDelay = +delay.value;
        c.mapping = mapping.value;
        const oldSize = c.canvas || output;
        if (c.mapping === 'shared') delete c.canvas;
        else c.canvas = { w:+width.value, h:+height.value };
        for (const s of show().surfaces) {
          if (checks.has(s)) {
            const state = c.states[s.id] ||= { source:s.source, opacity:s.opacity };
            state.visible = checks.get(s).checked;
          }
          const state = c.states[s.id];
          if (!state) continue;
          if (c.mapping === 'shared') delete state.map;
          else {
            const capture = recapture.checked || !state.map;
            if (capture) state.map = captureMap(s);
            const before = capture ? output : oldSize;
            const x = c.canvas.w / before.w, y = c.canvas.h / before.h;
            if (!s.geometryLocked && (x !== 1 || y !== 1)) {
              scaleMap(state.map,x,y);
              for (const point of state.map.points || state.map.corners) {
                point[0] += output.w * (1-x)/2;
                point[1] += output.h * (1-y)/2;
              }
            }
          }
        }
      } else {
        pending = null;
        outlines = preview.checked;
        show().masksOn = master.value === 'on';
        for (const [s,input] of checks) s.visible = input.checked;
      }
      dlg.close(); changed(true);
      status(c ? 'Saved Q' + c.number + '. Press GO to recall it.' : 'Live masks updated. Record or update a cue to keep this look.');
    };
    form.querySelector('[type=button]').onclick = () => dlg.close();
    dlg.onkeydown = e => e.stopPropagation();
    dlg.onclose = () => dlg.remove();
    root.append(dlg); dlg.showModal();
  }
  get('#pm-mask-manager').onclick = () => manager(null);
  function row(li,c) {
    const bar = document.createElement('div');
    bar.className = 'pm-cue-map';
    const mode = select(labels,c.masks,'Masks for Q' + c.number);
    mode.onchange = () => {
      remember(); c.masks = mode.value; changed(); sync();
      status('Q' + c.number + ' saved. Press GO to recall it.');
    };
    const edit = document.createElement('button');
    edit.type = 'button'; edit.textContent = modes[c.mapping] + '…';
    if (c.canvas) edit.title = c.canvas.w + ' × ' + c.canvas.h + ' · ';
    if (c.maskTiming !== 'instant') {
      const timing = document.createElement('small');
      timing.textContent = c.maskTiming === 'delay' ? 'Masks after ' + c.maskDelay + ' s' :
        c.maskTiming === 'after' ? 'Masks after fade' : 'Masks fade with cue';
      bar.append(timing);
    }
    edit.title += 'Edit mapping, mask groups and timing for Q' + c.number;
    edit.onclick = () => manager(c);
    bar.prepend(mode,edit); li.append(bar);
  }
  return {sync,bypass,row,recall,opacity,maskShape,tick,reset() { pending = null; }, outlines:() => outlines};
}

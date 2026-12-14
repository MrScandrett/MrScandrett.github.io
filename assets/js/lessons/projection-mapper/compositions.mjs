import { cleanLayers, MAX_LAYERS } from './warp.mjs';

const key = 'stage-mapper:compositions:v1';
const active = new WeakMap();
export const contents = s => s.layers || [s];
const index = s => Math.min(active.get(s) ?? contents(s).length - 1, contents(s).length - 1);
export const content = s => s?.layers ? s.layers[index(s)] : s;
export const layerKey = (s, i) => i === 0 ? s.id : JSON.stringify([s.id, i]);

export function installCompositions({ box, list, surfaceById, sel, sources, sourceLabel, escapeHtml, remember, refresh, status, addStoredImage }) {
  let library = [], selectedName, dragged;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) library = saved.filter(c => typeof c?.name === 'string' && Array.isArray(c.layers) && c.layers.length)
      .map(c => ({ name:c.name, layers:cleanLayers(c.layers), media:Array.isArray(c.media) ? c.media : [] }));
  } catch { /* Also works in memory with browser storage disabled. */ }

  function persist() {
    try { localStorage.setItem(key, JSON.stringify(library)); return true; }
    catch { status('Browser storage unavailable or full. These composition changes last for this session only.'); return false; }
  }
  function snapshot(s) {
    return cleanLayers(s.layers || [{ ...s, visible:true, params:sources.get(s.source)?.params }]);
  }
  function assign(s, id) {
    const item = content(s);
    item.source = id;
    if (s.layers) item.params = { ...sources.get(id)?.params };
  }
  function insert(s, id, above) {
    if (contents(s).length >= MAX_LAYERS) { status('This surface already has ' + MAX_LAYERS + ' layers.'); return; }
    remember();
    const at = index(s) + Number(above);
    s.layers ||= snapshot(s);
    s.layers.splice(at, 0, ...cleanLayers([{ source:id, params:sources.get(id)?.params }]));
    active.set(s, at);
    refresh(s);
    status(sourceLabel(id) + ' added inside ' + s.name + '. All layers follow the same mapping.');
    return true;
  }
  function save(s) {
    const layers = snapshot(s), media = [];
    for (const id of new Set(layers.map(l => l.source))) {
      const src = sources.get(id);
      if (!src || (src.media && !src.dataUrl)) {
        status('Replace missing, live, video or oversized media with a built-in source or small picture before saving a reusable composition.');
        return;
      }
      if (src.media) media.push({ id, name:src.name, data:src.dataUrl });
    }
    const name = window.prompt('Save composition in this browser', s.name)?.trim().slice(0,60);
    if (!name) return;
    const match = library.find(c => c.name === name);
    if (match && !window.confirm('Replace the saved composition “' + name + '”?')) return;
    selectedName = name;
    library = [{name, layers, media}, ...library.filter(c => c !== match)];
    if (persist()) status('Saved “' + name + '”. Choose another surface and apply it there.');
    refresh(s, false);
  }
  function apply(s, c, append) {
    if (append && contents(s).length + c.layers.length > MAX_LAYERS) {
      status('Too many layers. Replace the stack instead or remove layers first.'); return;
    }
    for (const m of c.media) addStoredImage(m);
    const missing = c.layers.find(l => !sources.has(l.source));
    if (missing) { status('Missing source: ' + missing.source); return; }
    remember();
    s.layers = [...(append ? snapshot(s) : []), ...cleanLayers(c.layers)];
    active.set(s, s.layers.length - 1);
    refresh(s);
    status('Applied “' + c.name + '” to ' + s.name + '. Undo restores the previous content.');
  }

  function html(s) {
    const items = contents(s), i = index(s);
    const btn = (action, text, title, disabled = false) =>
      `<button type="button" data-comp="${action}" title="${title}" aria-label="${title}" ${disabled ? 'disabled' : ''}>${text}</button>`;
    const rows = items.map((l,n) => `<div class="pm-content-row">
      ${s.layers ? `<button type="button" data-eye="${n}" aria-label="Show layer ${n+1}" aria-pressed="${l.visible}">${l.visible ? '●' : '○'}</button>` : ''}
      <button type="button" data-content="${n}" aria-pressed="${i === n}">${n+1} · ${escapeHtml(sourceLabel(l.source))}</button>
    </div>`).reverse().join('');
    return `<section class="pm-composition" aria-label="Surface content">
      <div class="pm-panel-head"><h4>Content · ${items.length}</h4>${btn('save','Save stack','Save composition')}</div>
      ${library.length ? `<div class="pm-saved-row"><span data-stack-drag draggable="true" title="Drag the saved stack onto a surface to replace its content">⠿</span><select aria-label="Saved compositions" data-saved>${library.map((c,j) => `<option value="${j}" ${selectedName === c.name ? 'selected' : ''}>${escapeHtml(c.name)} (${c.layers.length})</option>`).join('')}</select></div>
      <div class="pm-btns">${btn('replace','Replace','Replace content with saved composition')}${btn('append','Add above','Add saved composition on top')}${btn('forget','Forget','Remove saved composition')}</div>` : ''}
      <div class="pm-content-rows">${rows}</div>
      ${items.length > 1 ? `<div class="pm-btns">${btn('up','↑','Move content forward',i === items.length-1)}${btn('down','↓','Move content backward',i === 0)}${btn('remove','Remove','Remove selected content layer')}</div>` : ''}
    </section>`;
  }
  const savedStack = () => library[Number(box.querySelector('[data-saved]')?.value)];
  box.addEventListener('change', e => {
    if (e.target.matches('[data-saved]')) selectedName = savedStack()?.name;
  });
  box.addEventListener('dragstart', e => {
    if (!e.target.matches('[data-stack-drag]')) return;
    dragged = savedStack();
    e.dataTransfer.setData('application/x-stage-stack', 'copy');
    e.dataTransfer.effectAllowed = 'copy';
  });
  function dropTarget(e) {
    const row = e.target.closest('[data-row^="layer-"]');
    if (!row || !dragged) return;
    const surface = surfaceById(row.dataset.row.slice(6));
    if (surface && surface.shape !== 'mask') return { row, surface };
  }
  function clearDrop() { list.querySelector('.pm-stack-drop')?.classList.remove('pm-stack-drop'); }
  list.addEventListener('dragover', e => {
    const target = dropTarget(e);
    if (!target) return;
    e.preventDefault(); clearDrop();
    target.row.classList.add('pm-stack-drop');
  });
  list.addEventListener('dragleave', clearDrop);
  box.addEventListener('dragend', () => { clearDrop(); dragged = null; });
  list.addEventListener('drop', e => {
    const target = dropTarget(e);
    if (!target) return;
    e.preventDefault();
    const copy = dragged;
    clearDrop(); dragged = null;
    apply(target.surface,copy,false);
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-comp],[data-content],[data-eye]');
    const s = sel();
    if (!b || !s || s.shape === 'mask') return;
    const saved = savedStack();
    const action = b.dataset.comp;
    if (action === 'save') return save(s);
    if (action === 'forget' && saved) {
      if (!window.confirm('Remove “' + saved.name + '” from saved compositions? Applied copies stay on stage.')) return;
      library = library.filter(c => c !== saved);
      persist(); refresh(s, false); return;
    }
    if (saved && ['append','replace'].includes(action)) return apply(s, saved, action === 'append');
    if (b.dataset.content !== undefined) {
      active.set(s, Number(b.dataset.content));
      refresh(s, false);
      box.querySelector('[data-content][aria-pressed="true"]')?.focus();
      return;
    }
    if (!s.layers) return;
    remember();
    if (b.dataset.eye !== undefined) {
      const l = s.layers[Number(b.dataset.eye)];
      l.visible = !l.visible;
    } else {
      const i = index(s), [item] = s.layers.splice(i,1);
      if (action !== 'remove') {
        const to = i + (action === 'up' ? 1 : -1);
        s.layers.splice(to,0,item);
        active.set(s,to);
      } else active.set(s, Math.min(i,s.layers.length-1));
    }
    refresh(s);
  });
  return { html, insert, assign };
}

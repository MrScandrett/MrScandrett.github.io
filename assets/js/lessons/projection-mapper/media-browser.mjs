import { KINDS, sourceReady, sourceSize, updateSource } from './sources.mjs';
import { outline, pointInPolygon } from './warp.mjs';
import { content } from './compositions.mjs';

const storageKey = 'stage-mapper:media-browser:v1';
const strings = items => Array.isArray(items) ? items.filter(id => typeof id === 'string') : [];

export function installMediaBrowser({ root, els, sources, surfaces, sel, groupOf, groupColor, outPoint, status, place, fit }) {
  const get = selector => root.querySelector(selector);
  const { library, srcFilters: filter, srcSearch: search } = els;
  const size = get('#pm-thumb-size'), placement = get('#pm-placement');
  const browse = get('#pm-browse'), settings = get('#pm-source-settings');
  const panel = get('#pm-tab-sources');
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Session only. */ }
  const favorites = new Set(strings(saved?.favorites));
  const collections = new Map(Object.entries(saved?.collections || {}).map(([name, ids]) => [name, new Set(strings(ids))]));
  let recent = strings(saved?.recent).slice(0, 20);
  if (['1','2','3'].includes(saved?.size)) size.value = saved.size;
  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        favorites:[...favorites], recent, size:size.value,
        collections:Object.fromEntries([...collections].map(([name,ids]) => [name,[...ids]]))
      }));
    } catch { status('Browser storage is full or disabled. Media preferences will last for this session only.'); }
  }
  function view(name) {
    settings.hidden = name !== 'settings';
    browse.hidden = !settings.hidden;
    for (const b of panel.querySelectorAll('[data-browser]')) b.setAttribute('aria-pressed', String(b.dataset.browser === name));
    panel.scrollTop = 0;
    requestAnimationFrame(fit);
  }
  for (const b of panel.querySelectorAll('[data-browser]')) b.onclick = () => view(b.dataset.browser);
  get('#pm-import').onclick = e => {
    const imports = get('#pm-imports');
    imports.hidden = !imports.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!imports.hidden));
  };
  function scale() { library.style.setProperty('--pm-columns', size.value); }
  size.onchange = () => { scale(); persist(); };
  scale();

  function button(text, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.title = label; b.setAttribute('aria-label',label);
    return b;
  }
  function dialog(title) {
    const dlg = document.createElement('dialog');
    dlg.className = 'pm-media-dialog';
    dlg.setAttribute('aria-label', title);
    const h = document.createElement('strong');
    h.textContent = title;
    const close = button('Cancel','Cancel');
    close.onclick = () => dlg.close();
    dlg.append(h, close);
    dlg.onkeydown = e => e.stopPropagation();
    dlg.onclose = () => dlg.remove();
    root.append(dlg);
    return dlg;
  }
  function organize(src) {
    const dlg = dialog('Collections · ' + src.label);
    const form = document.createElement('form');
    const checks = new Map();
    for (const [name, ids] of collections) {
      const label = document.createElement('label'), check = document.createElement('input');
      check.type = 'checkbox'; check.checked = ids.has(src.id);
      checks.set(name,check);
      label.append(check, ' ' + name); form.append(label);
    }
    const field = document.createElement('input');
    field.type = 'text'; field.maxLength = 48; field.placeholder = 'New collection…';
    field.setAttribute('aria-label','New collection name');
    const save = button('Save','Save collections');
    save.type = 'submit';
    form.append(field,save);
    form.onsubmit = e => {
      e.preventDefault();
      const added = field.value.trim();
      for (const [name, check] of checks) {
        const ids = collections.get(name);
        if (check.checked) ids.add(src.id); else ids.delete(src.id);
        if (!ids.size) collections.delete(name);
      }
      if (added) {
        if (!collections.has(added)) collections.set(added,new Set());
        collections.get(added).add(src.id);
      }
      persist(); dlg.close(); options(); applyFilter();
    };
    dlg.insertBefore(form,dlg.lastChild); dlg.showModal();
  }

  const cards = new Map();
  const visible = new Set();
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.target.isConnected) visible.add(entry.target);
      else visible.delete(entry.target);
    }
  }) : null;
  let preview, lastPreview = -1, lastBatch = -1;
  function paint(src, canvas, now) {
    updateSource(src, now);
    if (!sourceReady(src)) return;
    const [w,h] = sourceSize(src);
    if (!w || !h) return;
    const width = size.value === '1' ? 384 : size.value === '2' ? 240 : 144;
    if (canvas.width !== width) { canvas.width = width; canvas.height = width * 9 / 16; }
    const ctx = canvas.getContext('2d'), scale = Math.min(width/w, canvas.height/h);
    ctx.fillStyle = '#090b0f'; ctx.fillRect(0,0,width,canvas.height);
    try { ctx.drawImage(src.el,(width-w*scale)/2,(canvas.height-h*scale)/2,w*scale,h*scale); } catch { /* Video loading. */ }
  }
  function drawThumbs(now) {
    if (library.closest('[hidden]')) return;
    const batch = now - lastBatch >= .5;
    if (!batch && (!preview || now - lastPreview < 1/15)) return;
    if (batch) lastBatch = now;
    if (preview) lastPreview = now;
    for (const [id, card] of cards) {
      if ((!batch && id !== preview) || card.tile.hidden) continue;
      if (observer ? !visible.has(card.canvas) : !card.canvas.getClientRects().length) continue;
      paint(sources.get(id), card.canvas, now);
    }
  }

  function options() {
    const value = filter.value;
    filter.replaceChildren(new Option('All sources','all'), new Option('★ Favorites','favorites'), new Option('Recently used','recent'));
    for (const name of collections.keys()) filter.add(new Option('▤ ' + name,'list:' + name));
    for (const group of new Set([...sources.values()].map(groupOf))) filter.add(new Option(group,'group:' + group));
    filter.value = [...filter.options].some(o => o.value === value) ? value : 'all';
  }
  function applyFilter() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    const category = filter.value;
    let count = 0;
    for (const [id, card] of cards) {
      const match = category === 'all' || (category === 'favorites' && favorites.has(id))
        || (category === 'recent' && recent.includes(id)) || category === 'group:' + card.group
        || (category.startsWith('list:') && collections.get(category.slice(5))?.has(id));
      const tags = [card.tags,...[...collections].filter(([,ids]) => ids.has(id)).map(([name]) => name)].join(' ').toLowerCase();
      card.tile.hidden = !match || !words.every(word => tags.includes(word));
      card.tile.style.order = category === 'recent' ? String(recent.indexOf(id)) : '';
      if (!card.tile.hidden) count++;
    }
    get('#pm-no-media').hidden = count > 0;
    lastBatch = -1;
  }
  filter.onchange = search.oninput = () => { applyFilter(); panel.scrollTop = 0; };
  function note(id) {
    recent = [id,...recent.filter(old => old !== id)].slice(0,20);
    persist();
    if (filter.value === 'recent') applyFilter();
  }
  function markLibrary() {
    const s = sel(), target = get('#pm-media-target');
    const valid = s && s.shape !== 'mask';
    target.textContent = valid ? s.name + ' · ' + (sources.get(content(s).source)?.label || 'Missing') : 'Select a surface';
    target.title = target.textContent;
    placement.disabled = !valid;
    for (const [id,card] of cards) card.pick.setAttribute('aria-pressed', String(!!valid && content(s).source === id));
  }

  let dragging = null;
  function dropTarget(e) {
    if (!dragging || root.classList.contains('pm-learning')) return;
    if (e.target === els.overlay) {
      const [x,y] = outPoint(e);
      return [...surfaces()].reverse().find(s => s.visible && s.shape !== 'mask' && pointInPolygon(outline(s),x,y));
    }
    const row = e.target.closest('[data-row^="layer-"]');
    if (row) return surfaces().find(s => s.id === row.dataset.row.slice(6) && s.shape !== 'mask');
  }
  function clearHighlight() { root.querySelector('.pm-media-drop')?.classList.remove('pm-media-drop'); }
  function finish() { clearHighlight(); dragging = null; }
  for (const zone of [els.overlay,els.surfaces]) {
    zone.addEventListener('dragover', e => {
      if (!dragging) return;
      clearHighlight();
      const s = dropTarget(e);
      if (!s) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
      (e.target.closest('[data-row]') || zone).classList.add('pm-media-drop');
      const hint = 'Drop on ' + s.name + ' to choose placement.';
      if (els.status.textContent !== hint) status(hint);
    });
    zone.addEventListener('dragleave',clearHighlight);
    zone.addEventListener('drop', e => {
      const target = dropTarget(e), src = dragging;
      if (!target) return;
      e.preventDefault(); finish();
      status('Choose how to place ' + src.label + ' on ' + target.name + '.');
      const dlg = dialog(src.label + ' → ' + target.name);
      dlg.oncancel = () => status('Placement cancelled.');
      dlg.lastChild.onclick = () => { dlg.close(); status('Placement cancelled.'); };
      for (const option of placement.options) {
        const b = button(option.textContent,option.textContent);
        b.onclick = () => { dlg.close(); place(target,src.id,option.value); };
        dlg.insertBefore(b,dlg.lastChild);
      }
      dlg.showModal();
    });
  }
  function renderLibrary() {
    observer?.disconnect(); visible.clear(); cards.clear(); preview = null;
    library.replaceChildren();
    library.classList.add('pm-libgrid');
    for (const src of sources.values()) {
      const def = KINDS[src.kind], group = groupOf(src);
      const type = src.media ? src.kind : def?.still ? 'still' : 'animated';
      const loop = group === 'Scenes' || (src.kind === 'video' && src.el.loop);
      const cutout = src.kind === 'xmasHearth' || src.params?.backdrop === 'cutout';
      const tags = [src.label,src.kind,src.name,group,type,loop ? 'loop' : '',cutout ? 'transparent cutout' : '',def?.square ? 'circle round' : ''].join(' ');
      const tile = document.createElement('div');
      tile.className = 'pm-media-card'; tile.style.setProperty('--grp',groupColor(group));
      const pick = button('',src.label + ' · ' + group + ' · ' + type);
      pick.className = 'pm-libitem'; pick.dataset.src = src.id; pick.draggable = true;
      const canvas = document.createElement('canvas');
      canvas.width = 96; canvas.height = 54; canvas.setAttribute('aria-hidden','true');
      const caption = document.createElement('span'); caption.textContent = src.label;
      pick.append(canvas,caption);
      pick.onclick = () => place(sel(),src.id,placement.value);
      pick.onpointerenter = pick.onfocus = () => { preview = src.id; };
      pick.onpointerleave = pick.onblur = () => { if (preview === src.id) preview = null; };
      pick.ondragstart = e => {
        if (root.classList.contains('pm-learning')) { e.preventDefault(); return; }
        dragging = src; e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('application/x-stage-source',src.id);
      };
      pick.ondragend = () => { if (dragging) status('Placement cancelled.'); finish(); };
      const star = button('', 'Favorite ' + src.label);
      function syncStar() {
        star.textContent = favorites.has(src.id) ? '★' : '☆';
        star.setAttribute('aria-pressed',String(favorites.has(src.id)));
      }
      syncStar();
      star.onclick = () => {
        if (favorites.has(src.id)) favorites.delete(src.id); else favorites.add(src.id);
        persist(); syncStar(); applyFilter();
      };
      const more = button('…','Collections for ' + src.label);
      more.onclick = () => organize(src);
      const meta = document.createElement('div');
      const tag = document.createElement('small');
      tag.textContent = cutout ? '◩' : loop ? '↻' : type === 'animated' ? '▶' : type;
      tag.title = group + ' · ' + type + (loop ? ' · Loop' : '') + (cutout ? ' · Transparent background' : '');
      pick.title = src.label + ' · ' + tag.title;
      meta.append(tag,star,more);
      tile.append(pick,meta); library.append(tile);
      cards.set(src.id,{ tile,pick,canvas,tags,group });
      observer?.observe(canvas);
    }
    options(); applyFilter(); markLibrary();
  }
  function revealImports(ids, folder) {
    search.value = '';
    if (folder) {
      const members = collections.get(folder) || new Set();
      ids.forEach(id => members.add(id));
      collections.set(folder,members);
      persist();
    }
    renderLibrary();
    filter.value = folder ? 'list:' + folder : 'group:Your media';
    applyFilter();
    view('browse');
    get('#pm-imports').hidden = true;
    get('#pm-import').setAttribute('aria-expanded','false');
  }
  return { renderLibrary, markLibrary, drawThumbs, note, view, revealImports };
}

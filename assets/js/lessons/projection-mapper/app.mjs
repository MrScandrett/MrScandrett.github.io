import { captureMap, recallMap, scaleMap, morphMap, installCueMapping } from './cue-mapping.mjs';
import { installMediaBrowser } from './media-browser.mjs';
import { installCompositions, contents, content, layerKey } from './compositions.mjs';
import { outputSlice, followPlan } from './outputs.mjs';
/* Stage Mapper: a projection-mapping desk for school theatre.
 * Surfaces (quad, triangle, circle, mask) take part of a source and pin it onto the
 * set; cues crossfade looks; a second window feeds the projector.
 * Geometry: warp.mjs (tested). Drawing: renderer.mjs. Pictures: sources.mjs. */
import {
  makeMesh, resizeMesh, meshPoints, setMeshPoint, surfacePoint, tessellate, outline, pointInPolygon,
  isConvexQuad, simplifyPath, sanitizeShow, fadeProgress, MAX_SUBDIV, MAX_PRECISION, BLENDS,
} from './warp.mjs';
import { KINDS, createSource, createMediaSource, updateSource, sourceReady, sourceSize } from './sources.mjs';
import { pointsBounds, fitPointsToBounds, cropPoint, formulaMesh, FORMULA_PRESETS } from './warp.mjs';
import { snapTargets, snapPoint, snapMove, groupMembers, groupNames, groupName } from './snap.mjs';
import { installLayers } from './layers.mjs';
import { installWorkspace } from './workspace.mjs';
import { installTutorial } from './tutorial.mjs';
import { createAutosave } from './autosave.mjs';
import { MapRenderer } from './renderer.mjs';
import { PRESET_SHOWS } from './presets.mjs';
import { setShowCredit, DEFAULT_LOGO, DEFAULT_CREDIT_LINE } from './lettering.mjs';
import { knockOutBackground } from './logo-knockout.mjs';

const root = document.querySelector('[data-stage-mapper]');
if (root) start(root);

function start(root) {
  const $ = (s) => root.querySelector(s);
  const els = {
    gl: $('#pm-gl'), overlay: $('#pm-overlay'), stage: $('#pm-stage'), stageWrap: $('#pm-stage-wrap'),
    input: $('#pm-input'), inputLabel: $('#pm-input-label'), outputLabel: $('#pm-output-label'),
    surfaces: $('#pm-surfaces'), surfaceCount: $('#pm-surface-count'), inspector: $('#pm-inspector'),
    library: $('#pm-library'), params: $('#pm-params'), srcSearch: $('#pm-src-search'), srcFilters: $('#pm-src-filters'),
    cues: $('#pm-cuelist'), cueCount: $('#pm-cue-count'), standby: $('#pm-standby'), go: $('#pm-go'), status: $('#pm-status'),
    res: $('#pm-res'), backdrop: $('#pm-backdrop'), ambient: $('#pm-ambient'), ambientOut: $('#pm-ambient-out'),
    alert: $('#pm-alert'), stageSummary: $('#pm-stage-summary'), title: $('#pm-title-input'), inputFold: $('#pm-input-fold'),
  };

  /* ── Theme-reactive overlay palette ─────────────────────────── */
  const overlayTheme = {
    accent: '#59c8d8',
    accentDim: 'rgba(89, 200, 216, 0.48)',
    warn: '#f0b448',
    warnDim: 'rgba(240, 180, 72, 0.28)',
    danger: '#ff8a80',
    dangerDim: 'rgba(255, 110, 110, 0.14)',
    muted: '#aab4c2',
  };
  function parseCssColor(raw) {
    if (!raw) return null;
    const hex = raw.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      let d = hex[1];
      if (d.length === 3) d = [...d].map((c) => c + c).join('');
      return [parseInt(d.slice(0, 2), 16), parseInt(d.slice(2, 4), 16), parseInt(d.slice(4, 6), 16)];
    }
    const rgb = raw.trim().match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    if (rgb) return [+rgb[1], +rgb[2], +rgb[3]];
    return null;
  }
  function liftForStage(raw, fallback) {
    const rgb = parseCssColor(raw);
    if (!rgb) return fallback;
    // Keep saturated theme accents readable against the black stage canvas
    const luma = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    const boost = luma < 0.45 ? Math.min(0.68, (0.45 - luma) * 1.15) : 0;
    const [r, g, b] = rgb.map((c) => Math.round(c + (255 - c) * boost));
    return { hex: `rgb(${r}, ${g}, ${b})`, alpha: (a) => `rgba(${r}, ${g}, ${b}, ${a})` };
  }
  function syncOverlayTheme() {
    const cs = getComputedStyle(document.documentElement);
    const ac = liftForStage(cs.getPropertyValue('--accent'), null);
    const wn = liftForStage(cs.getPropertyValue('--warning'), null);
    const dg = liftForStage(cs.getPropertyValue('--danger'), null);
    if (ac) { overlayTheme.accent = ac.hex; overlayTheme.accentDim = ac.alpha(0.45); }
    if (wn) { overlayTheme.warn = wn.hex; overlayTheme.warnDim = wn.alpha(0.28); }
    if (dg) { overlayTheme.danger = dg.hex; overlayTheme.dangerDim = dg.alpha(0.14); }
  }
  if (globalThis.SimKit?.theme?.onChange) globalThis.SimKit.theme.onChange(syncOverlayTheme);
  else syncOverlayTheme();

  let renderer;
  try { renderer = new MapRenderer(els.gl); } catch (err) {
    els.stage.insertAdjacentHTML('beforeend', `<p class="pm-nogl">This browser can’t start WebGL, which the mapper needs. Try a current Chrome, Edge, Firefox or Safari. (${escapeHtml(err.message)})</p>`);
    return;
  }

  /* ── Alerts: things the operator must not miss (save failed, graphics lost, projector stalled) ── */
  const alerts = new Map();
  function setAlert(key, msg) {
    if (msg) alerts.set(key, msg); else alerts.delete(key);
    els.alert.textContent = [...alerts.values()].join(' ');
    els.alert.hidden = !alerts.size;
  }
  els.gl.addEventListener('webglcontextlost', () => setAlert('gl', 'Preview graphics lost. The projector window may be fine; check it, then reload this page if the preview stays blank.'));
  els.gl.addEventListener('webglcontextrestored', () => setAlert('gl', ''));

  let auto = null;
  try { auto = createAutosave({ storage: localStorage, key: window.showProduction.draftKey('classroomos:stage-mapper:v1') }); } catch { /* storage blocked */ }

  /* ── State ───────────────────────────────────────────────────── */
  let show = demoShow();
  let credit = sanitizeCredit(null), creditLogo = null;
  let selected = show.surfaces[0]?.id || null;
  let handle = null;            // { kind: 'corner'|'mesh'|'point'|'move', i }
  let handlesOn = true, blackout = false, testAll = false;
  let liveCue = -1, standby = 0;
  const xfs = new Map();        // surface id → { previous, start, dur }
  const revs = new Map();       // surface id → geometry revision
  const undo = [], redo = [];
  const sources = new Map();
  const shortGroup = (g) => {
    if (g.startsWith('Holiday · ')) return g.includes('Nutcracker') ? 'Nutcracker' : "'Twas the Night";
    return g.replace(/ · .*$/, '');
  };
  const groupOf = (src) => (src.media ? 'Your media' : KINDS[src.kind]?.group || 'Other');
  // One colour per shelf, shared by the Source picker and the library headings
  // (the composer menu's era colours, in spirit).
  const GROUP_COLORS = [
    [/^Lettering/, '#b77b1c'], [/Twas/, '#c4473f'], [/Nutcracker/, '#9067bb'], [/^Newsies/, '#8a6744'],
    [/^Generators/, '#4184c4'], [/^Scenes/, '#24988a'], [/^Circular/, '#ad814c'], [/^Your media/, '#c65a81'],
  ];
  const groupColor = (g) => GROUP_COLORS.find(([re]) => re.test(g))?.[1] || '#7a7a80';
  let srcMenu = null;          // open Source picker, if any
  let activeSource = null;      // library selection when nothing is selected
  let photo = null;             // { el, rev }
  const back = { canvas: document.createElement('canvas'), rev: 0, kind: 'set' };
  const feeds = [null,null];
  let aligning = false, pending = null;
  let snapOn = true;            // corners pull onto other surfaces' corners and the output edges
  let snapShow = null;          // what the drag is snapped to right now, for the overlay
  let lockProportions = false;  // Size & position: width and height change together
  const outlineOf = (s) => (s.shape === 'mask' ? s.points : s.corners);

  let closingPage = false;      // true once this page is leaving, so closing the projector with it is no alarm

  for (const kind of Object.keys(KINDS)) sources.set(kind, createSource(kind, kind));
  let pausedAt = null, pausedMs = 0;
  const clock = () => ((pausedAt ?? performance.now()) - pausedMs) / 1000;
  const resumeClips = new Set();
  function freeze(active) {
    if (active) {
      pausedAt = performance.now();
      for (const src of sources.values()) {
        if (src.kind !== 'video' || src.el.paused) continue;
        resumeClips.add(src.el);
        src.el.pause();
      }
    } else {
      pausedMs += performance.now() - pausedAt;
      pausedAt = null;
      for (const clip of resumeClips) clip.play().catch(() => status('Video paused. Resume it in Sources & Input.'));
      resumeClips.clear();
      fit();
    }
  }

  const touch = (s) => revs.set(s.id, (revs.get(s.id) || 0) + 1);
  const sel = () => show.surfaces.find((s) => s.id === selected) || null;
  const compositions = installCompositions({
    box: els.inspector, list: els.surfaces, surfaceById: id => show.surfaces.find(s => s.id === id),
    sel, sources, sourceLabel, escapeHtml, remember, status, addStoredImage,
    refresh(s, edited = true) {
      if (!edited) { renderInspector(); renderParams(); return; }
      touch(s); xfs.delete(s.id); changed(true);
    }
  });
  const mapping = installCueMapping({root,show:() => show,standby:() => show.cues[standby],remember,changed,status});
  const W = () => show.output.w, H = () => show.output.h;

  /* ── Load what this browser saved ───────────────────────────── */
  try {
    const data = auto?.read();
    if (data) {
      show = sanitizeShow(data.show);
      credit = sanitizeCredit(data.credit);
      liveCue = Math.min(Number.isInteger(data.liveCue) ? data.liveCue : -1, show.cues.length - 1);
      standby = Math.min(Math.max(0, liveCue + 1), Math.max(0, show.cues.length - 1));
      selected = show.surfaces[0]?.id || null;
    } else {
      $('#pm-first-map').hidden = false;
      liveCue = 1; standby = 2; // the demo opens on "Night falls"
    }
  } catch { /* keep the demo */ }
  applyParams();
  show.surfaces.forEach(touch);
  applyCredit();

  /* ── History ─────────────────────────────────────────────────── */
  const snap = () => JSON.stringify({ masksOn:show.masksOn, surfaces: show.surfaces, cues: show.cues, rig: show.rig, output: show.output });
  function remember() {
    undo.push(snap());
    if (undo.length > 80) undo.shift();
    redo.length = 0;
    syncHistoryButtons();
  }
  function restore(from, to) {
    const s = from.pop();
    if (!s) return;
    to.push(snap());
    const d = JSON.parse(s);
    xfs.clear();
    mapping.reset(); show.masksOn = d.masksOn;
    show.surfaces = d.surfaces; show.cues = d.cues; show.rig = d.rig; syncRig();
    if (d.output && (d.output.w !== W() || d.output.h !== H())) { show.output = d.output; syncRes(); drawBackdrop(); fit(); }
    show.surfaces.forEach(touch);
    if (!sel()) selected = show.surfaces[0]?.id || null;
    handle = null;
    changed(true);
  }
  function syncHistoryButtons() {
    root.querySelector('[data-act="undo"]').disabled = !undo.length;
    root.querySelector('[data-act="redo"]').disabled = !redo.length;
  }

  let saveTimer = 0;
  function autosaveNow() {
    clearTimeout(saveTimer);
    if (!auto) { setAlert('save', 'This browser is blocking storage, so nothing autosaves. Use Show ▸ Save show to keep your work.'); return; }
    const images = () => [...sources.values()].filter((s) => s.kind === 'image' && s.dataUrl);
    const r = auto.write({ show: serialize(false), liveCue, credit }, () => images().map((s) => ({ id: s.id, name: s.name, data: s.dataUrl })), images().map((s) => s.id).join());
    setAlert('save', !r.ok ? 'Autosave failed: this browser’s storage is full or blocked. Use Show ▸ Save show now.'
      : !r.mediaSaved ? 'Your pictures are too big to autosave. The show is saved, but use Show ▸ Save show to keep the pictures.' : '');
  }
  function changed(structure = false) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(autosaveNow, 500);
    if (pending && (pending.cue !== show.cues[liveCue] || pending.next !== show.cues[standby])) cancelFollow();
    if (structure) { renderSurfaceList(); renderInspector(); renderCues(); renderParams(); }
    else syncGeometryFields();   // keep the Size & position boxes in step with drags and nudges
    syncHistoryButtons();
  }

  /* ── School credit: one logo and one "… Proudly Presents" line for every title card ── */
  function applyCredit() {
    const line = credit.line;
    if (!credit.logo) { creditLogo = null; setShowCredit({ logo: null, line }); paintCreditPreview(); return; }
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      let c = document.createElement('canvas'); c.width = w; c.height = h;
      const cx = c.getContext('2d');
      cx.drawImage(img, 0, 0, w, h);
      if (credit.knockout) {
        try {
          const out = knockOutBackground(cx.getImageData(0, 0, w, h));
          if (out) { c = document.createElement('canvas'); c.width = out.width; c.height = out.height; c.getContext('2d').putImageData(new ImageData(out.data, out.width, out.height), 0, 0); }
        } catch { /* keep the picture as it is */ }
      }
      creditLogo = c;
      setShowCredit({ logo: c, line: credit.line });
      paintCreditPreview();
    };
    img.onerror = () => { creditLogo = null; setShowCredit({ logo: null, line }); paintCreditPreview(); status('That logo picture couldn’t be read.'); };
    img.src = credit.logo === 'default' ? DEFAULT_LOGO : credit.logo;
  }
  function paintCreditPreview() {
    const c = els.params.querySelector('.pm-credit-logo');
    if (!c) return;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    if (!creditLogo) { x.fillStyle = 'rgba(255,255,255,0.5)'; x.font = '600 13px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('No logo', c.width / 2, c.height / 2 + 4); return; }
    const k = Math.min(c.width / creditLogo.width, c.height / creditLogo.height) * 0.92;
    x.drawImage(creditLogo, (c.width - creditLogo.width * k) / 2, (c.height - creditLogo.height * k) / 2, creditLogo.width * k, creditLogo.height * k);
  }
  async function uploadLogo(file) {
    if (!file?.type.startsWith('image/')) { status('That file isn’t a picture.'); return; }
    const img = new Image();
    img.src = await readDataUrl(file);
    await img.decode().catch(() => {});
    if (!img.naturalWidth) { status('That picture couldn’t be read.'); return; }
    // Keep a small copy (≤ 600 px) so the show file and this browser's draft stay light.
    const k = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    credit.logo = c.toDataURL('image/png');
    applyCredit(); changed();
    status(`Logo added${credit.knockout ? ' with its background taken off' : ''}. Every title card with “School credit” on shows it.`);
  }
  const logoInput = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true });
  logoInput.addEventListener('change', () => { const f = logoInput.files[0]; logoInput.value = ''; if (f) uploadLogo(f); });
  root.append(logoInput);
  function creditPanel() {
    return `<div class="pm-credit"><h4>School credit <span class="pm-mini">(every title card)</span></h4>
      <div class="pm-credit-row"><canvas class="pm-credit-logo" width="96" height="96" aria-label="School logo preview"></canvas>
      <div class="pm-btns"><button type="button" data-c="upload">Upload logo…</button><button type="button" data-c="default">School seal</button><button type="button" data-c="none">No logo</button></div></div>
      <label class="pm-inline"><input type="checkbox" data-c="knockout" ${credit.knockout ? 'checked' : ''}> Take off the white background</label>
      ${field('Words above the title (| starts a new line)', `<input data-c="line" maxlength="120" value="${escapeHtml(credit.line)}">`)}
      <p class="pm-mini">Turn it on or off per card with “School credit above the title” below.</p></div>`;
  }

  /* ── Sources ─────────────────────────────────────────────────── */
  function applyParams() {
    for (const [id, p] of Object.entries(show.params || {})) {
      const src = sources.get(id);
      if (!src || src.media) continue;
      for (const q of KINDS[src.kind]?.params || []) if (p[q.key] !== undefined) src.params[q.key] = p[q.key];
      src.dirty = true;
    }
  }
  const sourceOf = (id) => sources.get(id) || null;
  function sourceLabel(id) {
    const s = sourceOf(id);
    return s ? s.label : `Missing: ${id}`;
  }

  // A generator in a composition has its own parameters. Share media elements
  // and generators without controls, and release obsolete GPU textures.
  const instances = new Map();
  function layerSource(item) {
    const src = sourceOf(item?.source);
    if (!item?.params || !src || src.media || !KINDS[src.kind]?.params?.length) return src;
    let instance = instances.get(item);
    if (!instance || instance.kind !== src.kind || instance.params !== item.params) {
      if (instance) release(instance);
      instance = createSource(src.id, src.kind, item.params);
      item.params = instance.params;
      instances.set(item, instance);
    }
    return instance;
  }
  function release(src) {
    renderer.forget(src.el);
    feeds.forEach(f => f?.r.forget(src.el));
  }
  function pruneInstances() {
    const keep = new Set(show.surfaces.flatMap(contents));
    for (const xf of xfs.values()) for (const item of xf.previous || []) keep.add(item);
    for (const [item, src] of instances) {
      if (keep.has(item) && item.source === src.id) continue;
      release(src); instances.delete(item);
    }
  }

  let lastTick = -1;
  function tick() {
    const now = clock();
    if (now - lastTick < 0.008) return now;
    lastTick = now;
    mapping.tick(now);
    if (pending && pausedAt === null) {
      if (standby !== liveCue + 1 || show.cues[liveCue] !== pending.cue || show.cues[standby] !== pending.next || blackout) cancelFollow();
      else if (now >= pending.due) go();
      else {
        const text = 'Cancel follow · ' + Math.ceil(pending.due-now) + 's';
        if ($('#pm-hold').textContent !== text) $('#pm-hold').textContent = text;
      }
    }
    const used = new Set();
    for (const s of show.surfaces) {
      if (s.shape === 'mask') continue;
      let xf = xfs.get(s.id);
      if (xf && fadeProgress(now - xf.start, xf.dur) >= 1) { xfs.delete(s.id); xf = null; }
      if (blackout) continue;
      if (testAll) { used.add('testcard'); continue; }
      for (const item of contents(s)) {
        if (s.visible && item.visible && item.opacity > 0) {
          if (item.params) { const src = layerSource(item); if (src) updateSource(src, now); }
          else used.add(item.source);
        }
      }
      for (const item of xf?.previous || []) {
        const src = layerSource(item);
        if (src) updateSource(src, now);
      }
    }
    const cur = content(sel());
    if (cur && cur.shape !== 'mask') {
      const src = layerSource(cur);
      if (src) updateSource(src, now);
    }
    if (activeSource) used.add(activeSource);
    for (const id of used) {
      const src = sourceOf(id);
      if (src) updateSource(src, now);
    }
    return now;
  }

  function sourceAspect(id) {
    const src = sourceOf(id);
    if (!src) return 16 / 9;
    const [w, h] = sourceSize(src);
    return h > 0 ? w / h : 16 / 9;
  }

  /* ── The scene the renderer draws ───────────────────────────── */
  function sceneItems(now) {
    const items = [];
    for (const s of show.surfaces) {
      const rev = revs.get(s.id) || 0;
      if (s.shape === 'mask') {
        const opacity = mapping.opacity(s,now);
        const mask = mapping.maskShape(s,now);
        if (opacity > 0) items.push({ key:s.id, rev:mask === s ? rev : now + ':mask', build:() => tessellate(mask), mask:true,
          ellipse:false, blend:s.blend, opacity, rgb:s.rgb, soft:s.soft });
        continue;
      }
      const stack = testAll ? [s] : contents(s);
      const xf = testAll ? null : xfs.get(s.id);
      const k = xf ? fadeProgress(now - xf.start, xf.dur) : 1;
      const previous = k < 1 ? xf.previous : [];
      const transition = k < 1 && xf.fromMap && !s.geometryLocked ? xf.mapping : null;
      const moving = transition === 'morph' ? morphMap(xf.fromMap,s,k) : s;
      // Each content slot borrows the parent's physical mapping. Only its UV
      // crop, color, opacity and blending differ. Never copy the mesh into a cue.
      function push(item, i, opacity, outgoing = false) {
        if (!(opacity > 0)) return;
        const src = testAll ? sourceOf('testcard') : layerSource(item);
        if (!src || !sourceReady(src)) return;
        const rot = item.input?.rot ? sourceAspect(item.source) : 1;
        const key = layerKey(s,i);
        const shape = outgoing && (transition === 'crossfade' || transition === 'black')
          ? { ...s, ...xf.fromMap } : moving;
        items.push({
          key: outgoing ? 'out:' + key : key,
          rev: [rev, rot.toFixed(3), testAll, moving !== s ? now : '', outgoing ? xf.start : ''].join(':'),
          build: () => tessellate(item === s ? shape : { ...shape, ...item }, rot),
          rgb:item.rgb, soft:s.soft, ellipse:s.shape === 'circle', mask:false, blend:item.blend,
          el:src.el, srcRev:src.rev, live:src.el.tagName === 'VIDEO', opacity
        });
      }
      for (let i = 0; i < Math.max(stack.length, previous.length); i++) {
        const item = stack[i], from = previous[i];
        const op = testAll ? 1 : s.visible && item?.visible ? item.opacity : 0;
        const old = from?.visible ? from.opacity : 0;
        if (transition === 'black') {
          if (from && k < .5) push(from,i,old * (1 - 2*k),true);
          if (item && k > .5) push(item,i,op * (2*k - 1));
        } else if (transition === 'crossfade') {
          if (from) push(from,i,old*(1-k),true);
          if (item) push(item,i,op*k);
        } else if (from && item && from.source === item.source && !from.params && !item.params) {
          push(item, i, old + (op - old) * k);
        } else {
          const to = op * k;
          if (from) push(from, i, Math.min(1, old * (1-k) / Math.max(1e-3, 1-to)), true);
          if (item) push(item, i, to);
        }
      }
    }
    // A mask being traced already keeps light off, so it can be traced by watching the real prop.
    if (show.masksOn !== false && trace && trace.pts.length >= 3) {
      const pts = trace.pts.map((p) => [...p]);
      items.push({ key: '__trace', rev: trace.rev, build: () => tessellate({ shape: 'mask', points: pts }), rgb: [1, 1, 1], soft: { l: 0, r: 0, t: 0, b: 0 }, ellipse: false, mask: true, blend: 'over', opacity: 1 });
    }
    return items;
  }
  function scene(now, preview) {
    return {
      outW: W(), outH: H(), blackout, items: blackout ? [] : sceneItems(now),
      back: preview && back.kind !== 'none' ? { el: back.canvas, rev: back.rev } : null,
      ambient: +els.ambient.value,
    };
  }

  /* ── The practice set (a stage drawn from the projector's seat) ── */
  function drawBackdrop() {
    const c = back.canvas, w = W(), h = H();
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    back.rev++;
    if (back.kind === 'photo' && photo) {
      const [pw, ph] = [photo.naturalWidth, photo.naturalHeight];
      const k = Math.max(w / pw, h / ph);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(photo, (w - pw * k) / 2, (h - ph * k) / 2, pw * k, ph * k);
      return;
    }
    ctx.save();
    ctx.scale(w / 1920, h / 1080);
    ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, 1920, 1080);
    if (back.kind === 'cyc') { drawCyc(ctx); ctx.restore(); return; }
    if (back.kind === 'curtain') { drawCurtain(ctx); ctx.restore(); return; }
    const poly = (pts, fill, stroke) => {
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 4; ctx.stroke(); }
    };
    // floor with boards
    poly([[180, 930], [860, 800], [1060, 800], [1740, 930], [1920, 1080], [0, 1080]], '#3a352f');
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(860 + (200 * i) / 16, 800); ctx.lineTo((1920 * i) / 16, 1080); ctx.stroke(); }
    poly([[860, 230], [1060, 230], [1060, 800], [860, 800]], '#121214');
    const flat = (pts, x0, x1) => {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, '#d7d0c3'); g.addColorStop(1, '#a9a293');
      poly(pts, g, '#6d675d');
    };
    flat([[180, 140], [860, 230], [860, 800], [180, 930]], 180, 860);
    flat([[1060, 230], [1740, 140], [1740, 930], [1060, 800]], 1740, 1060);
    // platform
    poly([[560, 840], [900, 860], [990, 820], [650, 805]], '#cfc8bb', '#6d675d');
    poly([[900, 860], [990, 820], [990, 990], [900, 1040]], '#8f897d', '#6d675d');
    poly([[560, 840], [900, 860], [900, 1040], [560, 1010]], '#bdb6a9', '#6d675d');
    // hanging disc
    ctx.strokeStyle = '#444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(900, 0); ctx.lineTo(900, 45); ctx.moveTo(1020, 0); ctx.lineTo(1020, 45); ctx.stroke();
    ctx.beginPath(); ctx.arc(960, 125, 95, 0, Math.PI * 2); ctx.fillStyle = '#d9d4ca'; ctx.fill(); ctx.strokeStyle = '#6d675d'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }

  /* ── Sizing ──────────────────────────────────────────────────── */
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  function fit() {
    const full = document.fullscreenElement === els.stageWrap;
    const fixedStageHeight = window.innerWidth > 680;
    const maxW = full ? window.innerWidth : Math.max(200, els.stageWrap.clientWidth - 4);
    const maxH = full
      ? window.innerHeight
      : fixedStageHeight
        ? Math.max(1, els.stageWrap.clientHeight - 4)
        : Math.max(180, Math.min(window.innerHeight * 0.48, (maxW * H()) / W()));
    let cw = maxW, ch = (cw * H()) / W();
    if (ch > maxH) { ch = maxH; cw = (ch * W()) / H(); }
    for (const c of [els.gl, els.overlay]) {
      c.style.width = `${cw}px`; c.style.height = `${ch}px`;
      if (pausedAt !== null) continue;
      c.width = Math.round(cw * dpr()); c.height = Math.round(ch * dpr());
    }
    els.stage.style.width = `${cw}px`; els.stage.style.height = `${ch}px`;
    const ib = els.input.parentElement.clientWidth;
    if (ib > 0 && pausedAt === null) {
      const iw = Math.max(140, Math.min(250, ib));
      els.input.style.width = `${iw}px`; els.input.style.height = `${(iw * 9) / 16}px`;
      els.input.width = Math.round(iw * dpr()); els.input.height = Math.round(((iw * 9) / 16) * dpr());
    }
    els.outputLabel.textContent = `Output · ${W()} × ${H()}`;
  }
  const ro = new ResizeObserver(() => fit());
  ro.observe(els.stageWrap);
  ro.observe(els.input.parentElement);
  window.addEventListener('resize', fit);
  document.addEventListener('creation-app-resize', fit);
  document.addEventListener('fullscreenchange', () => {
    const out = document.fullscreenElement === els.stageWrap;
    els.stageWrap.classList.toggle('is-output', out);
    // Hand focus to GO: left on the Full-screen output button, Space would press that button
    // again instead of running the next cue.
    if (out) els.go.focus({ preventScroll: true });
    fit();
  });

  /* ── Overlay: outlines and handles ──────────────────────────── */
  const toPx = (k) => els.overlay.width / W() * k;   // output px → overlay px
  const cssToOut = () => W() / els.overlay.getBoundingClientRect().width;
  function handlesFor(s) {
    if (!s || s.geometryLocked || (s.shape === 'mask' && !mapping.outlines())) return [];
    const list = [];
    if (s.shape === 'mask') s.points.forEach((p, i) => list.push({ kind: 'point', i, p }));
    else {
      if (s.shape !== 'triangle' && s.meshOn) meshPoints(s).forEach((p, i) => list.push({ kind: 'mesh', i, p }));
      s.corners.forEach((p, i) => list.push({ kind: 'corner', i, p }));
    }
    list.push({ kind: 'move', i: 0, p: centerOf(s) });
    return list;
  }
  function centerOf(s) {
    if (s.shape === 'quad' || s.shape === 'circle') return surfacePoint(s, 0.5, 0.5);
    const pts = s.shape === 'mask' ? s.points : s.corners;
    return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  }
  function drawOverlay() {
    const c = els.overlay, ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (!handlesOn || document.fullscreenElement === els.stageWrap) return;
    const k = toPx(1), d = dpr();
    ctx.save();
    ctx.scale(k, k);
    const lw = (px) => (px * d) / k;
    for (const s of show.surfaces) {
      if (s.shape === 'mask' && !mapping.outlines()) continue;
      const xf = xfs.get(s.id);
      const ring = outline(xf?.mapping === 'morph' && xf.fromMap && !s.geometryLocked
        ? morphMap(xf.fromMap,s,fadeProgress(clock()-xf.start,xf.dur)) : s);
      ctx.beginPath(); ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      const isSel = layers.picked(s);
      if (s.shape === 'mask') { if (mapping.opacity(s,clock()) > 0) { ctx.fillStyle = overlayTheme.dangerDim; ctx.fill(); } ctx.setLineDash([lw(6), lw(4)]); }
      const inSelGroup = !isSel && groupName(s) && groupName(s) === groupName(sel());
      if (inSelGroup && s.shape !== 'mask') ctx.setLineDash([lw(8), lw(4)]);
      ctx.strokeStyle = s.shape === 'mask' ? overlayTheme.danger : isSel || inSelGroup ? overlayTheme.accent : overlayTheme.accentDim;
      ctx.lineWidth = lw(isSel || inSelGroup ? 2 : 1);
      ctx.stroke(); ctx.setLineDash([]);
      const [cx, cy] = centerOf(s);
      ctx.font = `600 ${lw(11)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = isSel ? '#fff' : 'rgba(255,255,255,0.65)';
      ctx.fillText((s.geometryLocked ? '🔒 ' : '') + s.name, cx, cy - lw(16));
      if (isSel && s.shape === 'quad' && s.perspective && !isConvexQuad(s.corners)) {
        ctx.fillStyle = overlayTheme.warn; ctx.fillText('Corners crossed: perspective is off until the shape is convex', cx, cy + lw(30));
      }
    }
    if (snapShow) {
      ctx.strokeStyle = overlayTheme.warn; ctx.lineWidth = lw(1.5); ctx.setLineDash([lw(6), lw(4)]);
      if (snapShow.lineX !== null) { ctx.beginPath(); ctx.moveTo(snapShow.lineX, 0); ctx.lineTo(snapShow.lineX, H()); ctx.stroke(); }
      if (snapShow.lineY !== null) { ctx.beginPath(); ctx.moveTo(0, snapShow.lineY); ctx.lineTo(W(), snapShow.lineY); ctx.stroke(); }
      ctx.setLineDash([]);
      if (snapShow.hit) { ctx.lineWidth = lw(2.5); ctx.beginPath(); ctx.arc(snapShow.hit[0], snapShow.hit[1], lw(15), 0, Math.PI * 2); ctx.stroke(); }
    }
    const s = sel();
    if (s && s.shape !== 'mask' && s.shape !== 'triangle' && s.meshOn) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = lw(1);
      const { cols, rows } = s.mesh, steps = 48;
      for (let j = 0; j <= rows; j++) { ctx.beginPath(); for (let t = 0; t <= steps; t++) { const [x, y] = surfacePoint(s, t / steps, j / rows); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      for (let i = 0; i <= cols; i++) { ctx.beginPath(); for (let t = 0; t <= steps; t++) { const [x, y] = surfacePoint(s, i / cols, t / steps); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    }
    for (const h of handlesFor(s)) {
      const on = handle && handle.kind === h.kind && handle.i === h.i;
      const r = lw(h.kind === 'corner' ? 11 : h.kind === 'move' ? 9 : 6);
      ctx.beginPath(); ctx.arc(h.p[0], h.p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = on ? overlayTheme.warn : h.kind === 'move' ? overlayTheme.warnDim : 'rgba(8,11,16,0.6)';
      ctx.fill();
      ctx.strokeStyle = h.kind === 'point' ? overlayTheme.danger : h.kind === 'move' ? overlayTheme.warn : overlayTheme.accent;
      ctx.lineWidth = lw(2); ctx.stroke();
      if (h.kind === 'move') {
        ctx.beginPath(); ctx.moveTo(h.p[0] - r * 0.6, h.p[1]); ctx.lineTo(h.p[0] + r * 0.6, h.p[1]); ctx.moveTo(h.p[0], h.p[1] - r * 0.6); ctx.lineTo(h.p[0], h.p[1] + r * 0.6); ctx.stroke();
      }
    }
    if (trace) drawTrace(ctx, lw);
    ctx.restore();
  }
  function drawTrace(ctx, lw) {
    const pts = trace.pts;
    if (!pts.length) return;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (trace.hover) ctx.lineTo(...trace.hover);
    ctx.strokeStyle = overlayTheme.warn; ctx.lineWidth = lw(2); ctx.stroke();
    if (pts.length >= 3) {
      ctx.setLineDash([lw(5), lw(5)]); ctx.beginPath(); ctx.moveTo(...(trace.hover || pts[pts.length - 1])); ctx.lineTo(...pts[0]);
      ctx.strokeStyle = overlayTheme.warnDim; ctx.stroke(); ctx.setLineDash([]);
    }
    pts.forEach(([x, y], i) => {
      ctx.beginPath(); ctx.arc(x, y, lw(i === 0 ? 9 : 3.5), 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? (trace.nearStart ? overlayTheme.warn : 'rgba(8,11,16,0.6)') : overlayTheme.warn; ctx.fill();
      if (i === 0) { ctx.strokeStyle = overlayTheme.warn; ctx.lineWidth = lw(2); ctx.stroke(); }
    });
  }

  /* ── Trace a mask: click around a prop (or hold and drag) to keep light off it ── */
  let trace = null;
  const TRACE_TIP = 'Tracing a mask: click around the prop’s outline, or hold and drag to draw it. Click the first point or press Enter to finish · Backspace removes the last point · Esc cancels. With the Projector window on, the traced area goes dark on stage as you go.';
  function startTrace() {
    if (!handlesOn) root.querySelector('[data-act="handles"]').click();
    trace = { pts: [], rev: 0, drawing: false, hover: null, nearStart: false };
    handle = null;
    root.querySelector('[data-act="trace"]')?.setAttribute('aria-pressed', 'true');
    els.overlay.style.cursor = 'crosshair';
    els.overlay.focus({ preventScroll: true });
    status(TRACE_TIP);
  }
  function stopTrace() {
    trace = null;
    root.querySelector('[data-act="trace"]')?.setAttribute('aria-pressed', 'false');
    els.overlay.style.cursor = 'default';
  }
  function finishTrace() {
    if (!trace) return;
    const pts = simplifyPath(trace.pts, 64, 2 * cssToOut());
    if (pts.length < 3) { status('A mask needs at least three points. Keep clicking around the prop, or press Esc to cancel.'); return; }
    const n = show.surfaces.filter((s) => s.shape === 'mask').length + 1;
    const raw = { id: uid('s'), name: `Traced mask ${n}`, shape: 'mask', points: pts };
    const s = sanitizeShow({ format: 'stage-mapper', output: show.output, surfaces: [raw] }).surfaces[0];
    stopTrace();
    remember();
    show.surfaces.push(s);
    selected = s.id; handle = null; touch(s);
    changed(true);
    status(`${s.name} added (${pts.length} points). ${show.masksOn ? "Masks enabled." : "Masks bypassed."} Rename it after the prop and drag points to refine. Trace a finger-width outside the edge, or raise Soft edge so the light fades out around the prop instead of stopping at a hard line.`);
  }
  function traceAdd(x, y) {
    const last = trace.pts[trace.pts.length - 1];
    if (last && Math.hypot(last[0] - x, last[1] - y) < 2 * cssToOut()) return;
    trace.pts.push([x, y]); trace.rev++;
  }

  /* ── Pointer editing on the output ──────────────────────────── */
  function outPoint(e) {
    const r = els.overlay.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W(), ((e.clientY - r.top) / r.height) * H()];
  }
  function hitHandle(s, x, y) {
    const tol = 14 * cssToOut();
    let best = null, bestD = Infinity;
    // corners win over mesh points sitting on top of them
    for (const h of handlesFor(s)) {
      const bias = h.kind === 'corner' ? -4 : h.kind === 'move' ? 6 : 0;
      const d = Math.hypot(h.p[0] - x, h.p[1] - y) + bias * cssToOut();
      if (d < tol && d < bestD) { best = h; bestD = d; }
    }
    return best;
  }
  function moveHandle(s, h, x, y) {
    if (h.kind === 'corner') s.corners[h.i] = [x, y];
    else if (h.kind === 'point') s.points[h.i] = [x, y];
    else if (h.kind === 'mesh') setMeshPoint(s, h.i, x, y);
    touch(s);
  }
  function translate(s, dx, dy) {
    const list = s.shape === 'mask' ? s.points : s.corners;
    for (const p of list) { p[0] += dx; p[1] += dy; }
    touch(s);
  }

  let drag = null;
  els.overlay.addEventListener('pointerdown', (e) => {
    $('#pm-first-map').hidden = true;
    if (trace) {
      if (e.button !== 0) return;
      const [x, y] = outPoint(e), first = trace.pts[0];
      if (first && trace.pts.length >= 3 && Math.hypot(first[0] - x, first[1] - y) < 14 * cssToOut()) { finishTrace(); return; }
      traceAdd(x, y);
      trace.drawing = true;
      els.overlay.setPointerCapture(e.pointerId);
      return;
    }
    if (!handlesOn || e.button !== 0) return;
    els.overlay.focus({ preventScroll: true });
    const [x, y] = outPoint(e);
    let s = sel();
    let h = s && hitHandle(s, x, y);
    if (!h) {
      const hitSurface = [...show.surfaces].reverse().find((q) => (q.shape !== 'mask' || mapping.outlines()) && pointInPolygon(outline(q), x, y));
      if (hitSurface) {
        if (e.shiftKey || e.ctrlKey || e.metaKey) { layers.pick(hitSurface, e); return; }
        if (!layers.picked(hitSurface)) layers.pick(hitSurface, e);
        s = hitSurface;
        h = { kind: 'move', i: 0 };
      } else {
        handle = null;
        return;
      }
    }
    if (s.geometryLocked) { status('Geometry locked. Open the padlock in Surfaces to adjust it.'); return; }
    if (e.altKey && h.kind === 'point' && s.points.length > 3) {
      remember(); s.points.splice(h.i, 1); touch(s); handle = null; changed(); return;
    }
    handle = { kind: h.kind, i: h.i };
    const movers = h.kind === 'move' ? layers.movers(s) : [s];
    drag = { s, h: handle, last: [x, y], start: [x, y], moved: false, id: e.pointerId, movers, orig: movers.map((m) => (m.shape === 'mask' ? m.points : m.corners).map((p) => [p[0], p[1]])) };
    els.overlay.setPointerCapture(e.pointerId);
  });
  els.overlay.addEventListener('pointermove', (e) => {
    if (trace) {
      const [x, y] = outPoint(e), first = trace.pts[0];
      trace.hover = [x, y];
      trace.nearStart = !!first && trace.pts.length >= 3 && Math.hypot(first[0] - x, first[1] - y) < 14 * cssToOut();
      // Holding the button down draws freehand: a point every ~10 screen pixels.
      if (trace.drawing) { const last = trace.pts[trace.pts.length - 1]; if (Math.hypot(last[0] - x, last[1] - y) > 10 * cssToOut()) traceAdd(x, y); }
      return;
    }
    if (drag) {
      const [x, y] = outPoint(e);
      if (!drag.moved) { remember(); drag.moved = true; }
      const snapping = snapOn !== e.altKey, tol = 10 * cssToOut();   // Alt flips snapping for this drag
      snapShow = null;
      if (drag.h.kind === 'move') {
        let dx = x - drag.start[0], dy = y - drag.start[1];
        if (snapping) {
          const r = snapMove(drag.orig.flat(), [dx, dy], snapTargets(show.surfaces, new Set(drag.movers.map((m) => m.id))), W(), H(), tol);
          dx = r.dx; dy = r.dy; if (r.hit || r.lineX !== null || r.lineY !== null) snapShow = r;
        }
        drag.movers.forEach((m, mi) => {
          const list = m.shape === 'mask' ? m.points : m.corners;
          list.forEach((p, i) => { p[0] = drag.orig[mi][i][0] + dx; p[1] = drag.orig[mi][i][1] + dy; });
          touch(m);
        });
      } else {
        let px = x, py = y;
        if (snapping && (drag.h.kind === 'corner' || drag.h.kind === 'point')) {
          const r = snapPoint([x, y], snapTargets(show.surfaces, new Set([drag.s.id])), W(), H(), tol);
          px = r.x; py = r.y; if (r.hit || r.lineX !== null || r.lineY !== null) snapShow = r;
        }
        moveHandle(drag.s, drag.h, px, py);
      }
      drag.last = [x, y];
      return;
    }
    const s = sel();
    const [x, y] = outPoint(e);
    const h = handlesOn && s && hitHandle(s, x, y);
    els.overlay.style.cursor = h ? (h.kind === 'move' ? 'move' : 'grab') : 'default';
  });
  const endDrag = () => { if (trace) trace.drawing = false; if (drag?.moved) changed(); drag = null; snapShow = null; };
  els.overlay.addEventListener('pointerup', endDrag);
  els.overlay.addEventListener('pointercancel', endDrag);
  els.overlay.addEventListener('pointerleave', () => { if (trace) trace.hover = null; });
  els.overlay.addEventListener('dblclick', (e) => {
    if (trace) { finishTrace(); return; }
    const s = sel();
    if (!s || s.geometryLocked || s.shape !== 'mask') return;
    const [x, y] = outPoint(e);
    // add a point on the nearest edge
    let best = 0, bestD = Infinity;
    s.points.forEach((p, i) => {
      const q = s.points[(i + 1) % s.points.length];
      const d = distToSegment(x, y, p, q);
      if (d < bestD) { bestD = d; best = i; }
    });
    remember();
    s.points.splice(best + 1, 0, [x, y]);
    touch(s); handle = { kind: 'point', i: best + 1 }; changed();
  });

  /* ── Input view: which part of the source the surface uses ── */
  let inDrag = null;
  function inputGeom() {
    const s = content(sel());
    const src = s && s.shape !== 'mask' ? layerSource(s) : activeSource ? sourceOf(activeSource) : null;
    const c = els.input;
    const [sw, sh] = src ? sourceSize(src) : [16, 9];
    const k = Math.min(c.width / sw, c.height / sh);
    return { s, src, x: (c.width - sw * k) / 2, y: (c.height - sh * k) / 2, w: sw * k, h: sh * k };
  }
  function drawInput() {
    const c = els.input, ctx = c.getContext('2d');
    const g = inputGeom();
    ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, c.width, c.height);
    if (g.src && sourceReady(g.src)) ctx.drawImage(g.src.el, g.x, g.y, g.w, g.h);
    else { ctx.fillStyle = '#aab4c2'; ctx.font = `${14 * dpr()}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(g.s?.shape === 'mask' ? 'A mask shows black: it keeps light off.' : 'Select a surface', c.width / 2, c.height / 2); }
    els.inputLabel.textContent = g.s ? (g.s.shape === 'mask' ? `Input · ${g.s.name} (mask)` : `Input · ${sourceLabel(g.s.source)}`) : g.src ? `Input · ${g.src.label}` : 'Input';
    if (!g.s || g.s.shape === 'mask' || !g.src) return;
    const s = g.s, r = s.input, d = dpr();
    const rx = g.x + r.x * g.w, ry = g.y + r.y * g.h, rw = r.w * g.w, rh = r.h * g.h;
    const aspect = g.w / g.h, turned = !!r.rot;
    const quadPts = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const [px, py] = cropPoint(r, u, v, aspect); return [g.x + px * g.w, g.y + py * g.h]; });
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.rect(g.x, g.y, g.w, g.h);
    quadPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.fill('evenodd');
    for (const o of show.surfaces.flatMap(contents)) {
      if (o === s || o.shape === 'mask' || o.source !== s.source) continue;
      ctx.setLineDash([4 * d, 4 * d]); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = d;
      ctx.strokeRect(g.x + o.input.x * g.w, g.y + o.input.y * g.h, o.input.w * g.w, o.input.h * g.h);
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = overlayTheme.accent; ctx.lineWidth = 2 * d;
    if (s.shape === 'triangle') {
      ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry); ctx.lineTo(rx + rw, ry + rh); ctx.lineTo(rx, ry + rh); ctx.closePath(); ctx.stroke();
      ctx.lineWidth = d; ctx.strokeStyle = overlayTheme.accentDim;
    }
    if (s.shape === 'circle') { ctx.beginPath(); ctx.ellipse(rx + rw / 2, ry + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = d; ctx.strokeStyle = overlayTheme.accentDim; }
    if (turned) { ctx.beginPath(); quadPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke(); }
    else ctx.strokeRect(rx, ry, rw, rh);
    for (const [hx, hy] of turned ? quadPts : [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]]) {
      ctx.beginPath(); ctx.arc(hx, hy, 7 * d, 0, Math.PI * 2); ctx.fillStyle = 'rgba(8,11,16,0.75)'; ctx.fill(); ctx.strokeStyle = overlayTheme.accent; ctx.lineWidth = 2 * d; ctx.stroke();
    }
  }
  function inputPoint(e, g) {
    const r = els.input.getBoundingClientRect(), d = els.input.width / r.width;
    return [(((e.clientX - r.left) * d) - g.x) / g.w, (((e.clientY - r.top) * d) - g.y) / g.h];
  }
  function insideTurnedCrop(r, u, v, aspect) {
    // Undo the turn about the crop's centre, then it is an ordinary box test.
    const t = (r.rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const dx = (u - (r.x + r.w / 2)) * aspect, dy = v - (r.y + r.h / 2);
    const lx = (dx * c - dy * s) / aspect / r.w, ly = (dx * s + dy * c) / r.h;
    return Math.abs(lx) <= 0.5 && Math.abs(ly) <= 0.5;
  }
  els.input.addEventListener('pointerdown', (e) => {
    const g = inputGeom();
    if (!g.s || g.s.shape === 'mask' || !g.src) return;
    const [u, v] = inputPoint(e, g), r = g.s.input;
    const tol = (14 * els.input.width) / els.input.getBoundingClientRect().width / g.w;
    const corners = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
    // A turned crop box moves by dragging inside it; change its size and turn with the number boxes.
    const ci = r.rot ? -1 : corners.findIndex(([cx, cy]) => Math.hypot(cx - u, (cy - v) * (g.h / g.w)) < tol);
    if (ci < 0 && !(r.rot ? insideTurnedCrop(r, u, v, g.w / g.h) : u > r.x && u < r.x + r.w && v > r.y && v < r.y + r.h)) return;
    remember();
    inDrag = { ci, start: [u, v], r0: { ...r }, g };
    els.input.setPointerCapture(e.pointerId);
  });
  els.input.addEventListener('pointermove', (e) => {
    if (!inDrag) return;
    const s = content(sel());
    if (!s || s !== inDrag.g.s) return;
    const [u, v] = inputPoint(e, inDrag.g), { r0, ci } = inDrag;
    const c = (x) => Math.min(1, Math.max(0, x));
    if (ci < 0) {
      s.input.x = Math.min(1 - r0.w, Math.max(0, r0.x + u - inDrag.start[0]));
      s.input.y = Math.min(1 - r0.h, Math.max(0, r0.y + v - inDrag.start[1]));
    } else {
      let x0 = r0.x, y0 = r0.y, x1 = r0.x + r0.w, y1 = r0.y + r0.h;
      if (ci === 0 || ci === 3) x0 = c(u); else x1 = c(u);
      if (ci === 0 || ci === 1) y0 = c(v); else y1 = c(v);
      s.input = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.max(0.01, Math.abs(x1 - x0)), h: Math.max(0.01, Math.abs(y1 - y0)), ...(r0.rot ? { rot: r0.rot } : {}) };
    }
    touch(sel());
  });
  els.input.addEventListener('pointerup', () => { if (inDrag) { inDrag = null; changed(); renderInspector(); } });

  /* ── Surfaces list + inspector ──────────────────────────────── */
  const SHAPE_ICON = { quad: '▱', triangle: '△', circle: '◯', mask: '⬠' };
  const foldState = new Map();
  function captureFoldState() {
    els.inspector.querySelectorAll('details[data-fold]').forEach((d) => foldState.set(d.dataset.fold, d.open));
  }
  const layers = installLayers(els.surfaces, $('#pm-layer-tools'), {
    stack: () => show.surfaces, current: sel, remember,
    select(s) {
      selected = s.id;
      handle = null;
      renderSurfaceList(); renderInspector(); renderParams();
    },
    changed() { endDrag(); handle = null; changed(true); },
    visibility(s, visible) { s.visible = visible; xfs.delete(s.id); },
    label: s => `<span aria-hidden="true">${SHAPE_ICON[s.shape]}</span> ${escapeHtml(s.name)} <small>${s.shape === 'mask' ? 'mask' : s.layers ? s.layers.length + ' layers' : escapeHtml(sourceLabel(s.source))}</small>`,
    inspect() { selectPanel('inspector'); els.inspector.querySelector('[data-k="name"]')?.focus(); }
  });
  function renderSurfaceList() {
    layers.render();
    if (els.surfaceCount) els.surfaceCount.textContent = String(show.surfaces.length);
    if (!show.surfaces.length) {
      els.surfaces.innerHTML = `<li class="pm-empty-card"><p>No surfaces yet. Add a shape above or load the practice set.</p><div class="pm-btns"><button type="button" data-act="quad">＋ Quad</button><button type="button" data-act="demo">Load practice show</button></div></li>`;
    }
  }

  function field(label, html) { return `<label class="pm-field"><span>${label}</span>${html}</label>`; }
  function fold(id, title, openDefault, body) {
    const isOpen = foldState.has(id) ? foldState.get(id) : openDefault;
    return `<details class="pm-fold" data-fold="${id}" ${isOpen ? 'open' : ''}><summary>${title}</summary><div class="pm-fold-body">${body}</div></details>`;
  }
  function renderInspector() {
    closeSourceMenu(false);
    const s = sel();
    const box = els.inspector;
    captureFoldState();
    if (!s) {
      box.innerHTML = show.surfaces.length
        ? '<p class="pm-hint">Click a surface on the stage or in the list above to edit it.</p>'
        : '<p class="pm-hint">Tip: start with <b>＋ Quad</b> to pin a rectangle onto a flat or screen.</p>';
      return;
    }
    const pct = (v) => Math.round(v * 100);
    let html = field('Name', `<input data-k="name" maxlength="60" value="${escapeHtml(s.name)}">`);
    {
      const others = groupNames(show.surfaces), mine = groupName(s), n = mine ? groupMembers(show.surfaces, s).length : 0;
      html += field('Group', `<input data-k="group" maxlength="40" list="pm-groups" placeholder="none" value="${escapeHtml(mine)}" title="Surfaces with the same group name move, nudge and hide together">`) + `<datalist id="pm-groups">${others.map((g) => `<option value="${escapeHtml(g)}">`).join('')}</datalist>`;
      if (mine) html += `<p class="pm-mini">${n} surface${n === 1 ? '' : 's'} in “${escapeHtml(mine)}”. Dragging the middle handle, the arrow keys and the checkbox in the list affect them all.</p>`;
    }
    if (s.shape !== 'mask') {
      html += compositions.html(s);
      const item = content(s);
      const cur = sources.get(item.source);
      const curGroup = cur ? groupOf(cur) : 'Other';
      html += `<div class="pm-field"><span id="pm-srcpick-label">Source</span><div class="pm-srcpick">
        <input type="hidden" data-k="source" value="${escapeHtml(item.source)}">
        <button type="button" class="pm-srcpick-btn" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="pm-srcpick-label pm-srcpick-cur" style="--grp:${groupColor(curGroup)}">
          <span class="pm-srcpick-tag">${escapeHtml(shortGroup(curGroup))}</span><span id="pm-srcpick-cur" class="pm-srcpick-cur">${escapeHtml(cur ? cur.label : `Missing: ${item.source}`)}</span><span class="pm-srcpick-caret" aria-hidden="true">▾</span>
        </button></div></div>`;
      html += '<div class="pm-btns"><button type="button" data-layer="behind" aria-haspopup="dialog" aria-expanded="false">＋ Layer behind</button><button type="button" data-layer="above" aria-haspopup="dialog" aria-expanded="false">＋ Layer above</button></div>';
      html += field(`Opacity <output>${pct(item.opacity)}%</output>`, `<input type="range" data-k="opacity" min="0" max="1" step="0.01" value="${item.opacity}">`);
      html += field('Blend mode', `<select data-k="blend">${BLENDS.map((b) => `<option ${b === item.blend ? 'selected' : ''} value="${b}">${b[0].toUpperCase() + b.slice(1)}</option>`).join('')}</select>`);
      {
        const n1 = (v) => Math.round(v * 1000) / 10;
        const f = (k, l, v, extra = '') => field(l, `<input type="number" inputmode="decimal" data-in="${k}" step="1" ${extra} value="${v}">`);
        const cropBody = `<div class="pm-row pm-row-4">${f('x', 'X %', n1(item.input.x), 'min="0" max="100"')}${f('y', 'Y %', n1(item.input.y), 'min="0" max="100"')}${f('w', 'Width %', n1(item.input.w), 'min="1" max="100"')}${f('h', 'Height %', n1(item.input.h), 'min="1" max="100"')}</div>
          ${field(`Rotation <output>${Math.round(item.input.rot || 0)}°</output>`, `<input type="range" data-in="rot" min="-180" max="180" step="1" value="${item.input.rot || 0}">`)}
          <div class="pm-btns"><button type="button" data-do="rot90">Turn 90° ↻</button><button type="button" data-do="edit-input">Crop on picture →</button><button type="button" data-do="full-input">Use whole source</button></div>
          <p class="pm-mini">Percent of the source picture. Rotation turns the picture clockwise about the middle of the crop.</p>`;
        html += fold('crop', 'Input: position, size, rotation', !!(item.input.rot || item.input.x || item.input.y || item.input.w < 1 || item.input.h < 1), cropBody);
      }
      const colorCustom = item.flipH || item.flipV || item.rgb.some((v) => Math.abs(v - 1) > 0.01);
      const colorBody = `<div class="pm-rgb">${['Red', 'Green', 'Blue'].map((c, i) => field(`${c} <output>${pct(item.rgb[i])}%</output>`, `<input type="range" data-rgb="${i}" min="0" max="2" step="0.01" value="${item.rgb[i]}">`)).join('')}</div>
        <div class="pm-checks"><label><input type="checkbox" data-k="flipH" ${item.flipH ? 'checked' : ''}> Flip ↔</label><label><input type="checkbox" data-k="flipV" ${item.flipV ? 'checked' : ''}> Flip ↕</label></div>`;
      html += fold('color', 'Color & Flip', colorCustom, colorBody);
    } else {
      html += field(`Strength <output>${pct(s.opacity)}%</output>`, `<input type="range" data-k="opacity" min="0" max="1" step="0.01" value="${s.opacity}">`);
      html += field(`Soft edge <output>${Math.round(s.feather || 0)} px</output>`, `<input type="range" data-k="feather" min="0" max="200" step="1" value="${s.feather || 0}" title="Fade the mask's edge outward over this many output pixels">`);
      html += `<p class="pm-mini">Masks paint black over everything below them. Double-click an edge to add a point; Alt/Option-click to remove.</p>`;
    }
    if (!s.geometryLocked && (s.shape === 'quad' || s.shape === 'circle')) {
      const warpOpen = !!(s.meshOn || !s.perspective);
      const warpBody = `<div class="pm-checks"><label><input type="checkbox" data-k="perspective" ${s.perspective ? 'checked' : ''}> Perspective</label>
        <label><input type="checkbox" data-k="meshOn" ${s.meshOn ? 'checked' : ''}> Mesh warping</label>
        <label><input type="checkbox" data-k="smooth" ${s.smooth ? 'checked' : ''}> Smooth (curved)</label></div>
        <div class="pm-row">${field('Columns', `<input type="number" data-mesh="cols" min="1" max="${MAX_SUBDIV}" value="${s.mesh.cols}">`)}${field('Rows', `<input type="number" data-mesh="rows" min="1" max="${MAX_SUBDIV}" value="${s.mesh.rows}">`)}${field('Precision', `<input type="number" data-k="precision" min="1" max="${MAX_PRECISION}" value="${s.precision}">`)}</div>
        <div class="pm-btns"><button type="button" data-do="reset-mesh">Reset mesh</button><button type="button" data-do="square">Square up</button></div>`;
      html += fold('warp', 'Warping & Mesh', warpOpen, warpBody);
      const fm = s.formula || { expr: '', axis: 'x', pin: 'all', amount: 20 };
      const pinOpts = fm.axis === 'y' ? [['all', 'Whole surface'], ['start', 'Bend the left edge (right stays)'], ['end', 'Bend the right edge (left stays)']] : [['all', 'Whole surface'], ['start', 'Bend the top edge (bottom stays)'], ['end', 'Bend the bottom edge (top stays)']];
      const formulaBody = `<div class="pm-chips">${FORMULA_PRESETS.map((p) => `<button type="button" data-fpreset="${p.id}">${escapeHtml(p.label)}</button>`).join('')}</div>
        ${field('Bend by y = f(x)', `<input data-fm="expr" maxlength="80" placeholder="1 - x^2" spellcheck="false" value="${escapeHtml(fm.expr)}">`)}
        <p class="pm-mini" data-fm-note>x runs from −1 (left or top edge) to 1 (right or bottom edge). f(x) = 1 moves that part by the full amount.</p>
        ${field('Bend direction', `<select data-fm="axis"><option value="x" ${fm.axis !== 'y' ? 'selected' : ''}>Across the width (moves up and down)</option><option value="y" ${fm.axis === 'y' ? 'selected' : ''}>Down the height (moves left and right)</option></select>`)}
        ${field('Keep one edge fixed', `<select data-fm="pin">${pinOpts.map(([v, l]) => `<option value="${v}" ${fm.pin === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
        ${field(`Amount <output>${fm.amount}%</output>`, `<input type="range" data-fm="amount" min="-100" max="100" step="1" value="${fm.amount}">`)}
        <p class="pm-mini">This replaces the mesh nudges with the curve (it turns Mesh warping and Smooth on). Reset mesh removes it. You can still drag mesh points afterwards.</p>`;
      html += fold('formula', 'Bend with a formula', !!s.formula, formulaBody);
    }
    if (s.shape !== 'mask') {
      const softOpen = Object.values(s.soft || {}).some((v) => v > 0.005);
      const softBody = `<div class="pm-row pm-row-4">${[['l', 'Left'], ['r', 'Right'], ['t', 'Top'], ['b', 'Bottom']].map(([k, l]) => field(l, `<input type="range" data-soft="${k}" min="0" max="0.5" step="0.01" value="${s.soft[k]}">`)).join('')}</div>`;
      html += fold('soft', 'Soft edge (blend)', softOpen, softBody);
    }
    if (s.geometryLocked) {
      html += '<p class="pm-mini">Geometry locked. Source and cue controls remain available.</p>';
    } else {
      const pts = outlineOf(s), b = pointsBounds(pts), r1 = (v) => Math.round(v * 10) / 10;
      const num = (attrs, v) => `<input type="number" step="1" inputmode="decimal" ${attrs} value="${r1(v)}">`;
      const body = `<div class="pm-row pm-row-4">${[['x', 'X', b.x], ['y', 'Y', b.y], ['w', 'Width', b.w], ['h', 'Height', b.h]].map(([k, l, v]) => field(`${l}`, num(`data-box="${k}" ${k === 'w' || k === 'h' ? 'min="1"' : ''}`, v))).join('')}</div>
        <div class="pm-checks"><label><input type="checkbox" data-lock ${lockProportions ? 'checked' : ''}> Keep proportions</label></div>
        <table class="pm-pts"><thead><tr><th scope="col">Point</th><th scope="col">X</th><th scope="col">Y</th></tr></thead><tbody>${pts.map((p, i) =>
          `<tr><th scope="row">${i + 1}</th><td>${num(`data-pt="${i},0" aria-label="Point ${i + 1} X"`, p[0])}</td><td>${num(`data-pt="${i},1" aria-label="Point ${i + 1} Y"`, p[1])}</td></tr>`).join('')}</tbody></table>
        <p class="pm-mini">Output pixels, from the top-left of the ${W()} × ${H()} picture. Arrow keys nudge the selection by one pixel (Shift: ten).</p>`;
      html += fold(s.shape === 'mask' ? 'size-mask' : 'size', 'Size & position', s.shape === 'mask', body);
    }
    html += `<button type="button" data-do="geometry" aria-pressed="${!!s.geometryLocked}">${s.geometryLocked ? 'Unlock' : 'Lock'} geometry</button>`;
    html += `<div class="pm-btns"><button type="button" data-do="up">▲ Up</button><button type="button" data-do="down">▼ Down</button>${s.shape === 'mask' && !s.geometryLocked ? '<button type="button" data-do="add-point">＋ Point</button>' : ''}<button type="button" data-do="dup">Duplicate</button><button type="button" data-do="del" class="pm-danger" ${s.geometryLocked ? 'disabled' : ''}>Delete</button></div>`;
    box.innerHTML = html;
  }
  els.inspector.addEventListener('input', (e) => {
    const s = sel(), t = e.target;
    if (!s) return;
    if (t.matches('[data-saved]')) return;
    const item = content(s);
    if (t.dataset.lock !== undefined) { lockProportions = t.checked; return; }
    if (t.dataset.fm) {
      if (!t.dataset.live) { remember(); t.dataset.live = '1'; }
      s.formula = { expr: '', axis: 'x', pin: 'all', amount: 20, ...(s.formula || {}), [t.dataset.fm]: t.dataset.fm === 'amount' ? +t.value : t.value };
      if (t.dataset.fm === 'axis') { s.formula.pin = 'all'; }
      applyFormula(s);
      if (t.dataset.fm === 'axis') renderInspector();
      if (t.dataset.fm === 'amount') { const o = t.closest('label')?.querySelector('output'); if (o) o.textContent = `${s.formula.amount}%`; }
      return;
    }
    if (t.dataset.in) {
      if (t.value === '' || !Number.isFinite(+t.value)) return;
      if (!t.dataset.live) { remember(); t.dataset.live = '1'; }
      const k = t.dataset.in, v = +t.value, r = item.input;
      if (k === 'rot') { const d = Math.max(-180, Math.min(180, Math.round(v))); if (d) r.rot = d; else delete r.rot; t.closest('label').querySelector('output').textContent = `${d}°`; }
      else if (k === 'w' || k === 'h') { r[k] = Math.max(0.01, Math.min(1, v / 100)); r.x = Math.min(r.x, 1 - r.w); r.y = Math.min(r.y, 1 - r.h); }
      else r[k] = Math.max(0, Math.min(k === 'x' ? 1 - r.w : 1 - r.h, v / 100));
      for (const inp of els.inspector.querySelectorAll('[data-in]')) if (inp !== t && inp !== document.activeElement && inp.type === 'number') inp.value = Math.round(r[inp.dataset.in] * 1000) / 10;
      touch(s); changed();
      return;
    }
    if (t.dataset.box || t.dataset.pt) {
      if (t.value === '' || !Number.isFinite(+t.value)) return;   // mid-typing ("-", "")
      if (!t.dataset.live) { remember(); t.dataset.live = '1'; }
      const list = outlineOf(s), v = +t.value;
      const lim = { minX: -W(), maxX: W() * 2, minY: -H(), maxY: H() * 2 };
      if (t.dataset.pt) {
        const [i, k] = t.dataset.pt.split(',').map(Number);
        list[i][k] = Math.max(k ? lim.minY : lim.minX, Math.min(k ? lim.maxY : lim.maxX, v));
      } else {
        const b = pointsBounds(list), to = { [t.dataset.box]: v };
        if (lockProportions && (t.dataset.box === 'w' || t.dataset.box === 'h') && b.w > 0 && b.h > 0) {
          if (t.dataset.box === 'w') to.h = b.h * (Math.max(1, v) / b.w); else to.w = b.w * (Math.max(1, v) / b.h);
        }
        fitPointsToBounds(list, to, lim).forEach((p, i) => { list[i][0] = p[0]; list[i][1] = p[1]; });
      }
      syncGeometryFields(t);
      touch(s); changed();
      return;
    }
    if (!e.target.dataset.live) { remember(); e.target.dataset.live = '1'; }
    if (t.dataset.k) {
      const k = t.dataset.k;
      const target = ['opacity','blend','flipH','flipV','source'].includes(k) ? item : s;
      if (k === 'source') compositions.assign(s, t.value);
      else if (t.type === 'checkbox') target[k] = t.checked;
      else if (t.type === 'range' || t.type === 'number') target[k] = Math.max(+t.min, Math.min(+t.max, +t.value || 0));
      else target[k] = t.value;
      if (k === 'source') { xfs.delete(s.id); renderSurfaceList(); renderParams(); }
      if (k === 'name' || k === 'group') renderSurfaceList();
      if (k === 'meshOn' || k === 'perspective') renderInspector();
    } else if (t.dataset.rgb) item.rgb[+t.dataset.rgb] = +t.value;
    else if (t.dataset.soft) s.soft[t.dataset.soft] = +t.value;
    else if (t.dataset.mesh) {
      const cols = t.dataset.mesh === 'cols' ? +t.value : s.mesh.cols, rows = t.dataset.mesh === 'rows' ? +t.value : s.mesh.rows;
      if (cols >= 1 && rows >= 1) s.mesh = resizeMesh(s.mesh, Math.min(MAX_SUBDIV, cols), Math.min(MAX_SUBDIV, rows), s.smooth);
    }
    const out = t.closest('label')?.querySelector('output');
    if (out && t.type === 'range') out.textContent = t.dataset.k === 'feather' ? `${Math.round(+t.value)} px` : `${Math.round(+t.value * 100)}%`;
    touch(s);
    changed();
  });
  els.inspector.addEventListener('change', (e) => { delete e.target.dataset.live; });
  /* Rebuild the mesh from the surface's formula. Applies live as the student types. */
  function applyFormula(s) {
    const note = els.inspector.querySelector('[data-fm-note]');
    const ge = globalThis.GraphExpr;
    const fm = s.formula;
    if (!fm || !String(fm.expr).trim()) { if (note) note.textContent = 'Type a formula, or pick a shape above.'; return; }
    if (!ge) { if (note) note.textContent = 'The formula reader (graph-expr.js) did not load on this page.'; return; }
    const r = formulaMesh(s, fm, (e, x) => ge.evaluate(e, x));
    if (!r.ok) { if (note) note.textContent = 'I can’t read that formula. Try 1 - x^2, sin(3x) or x^3. Write it in x.'; return; }
    s.mesh = r.mesh; s.meshOn = true; s.smooth = true;
    if (note) note.textContent = r.partial ? 'The formula is undefined for part of the surface; those parts stay flat.' : 'x runs from −1 (left or top edge) to 1 (right or bottom edge). f(x) = 1 moves that part by the full amount.';
    touch(s); changed();
  }
  // After a typed edit (or a drag / nudge), refresh the other number boxes without stealing the caret.
  function syncGeometryFields(except) {
    const s = sel();
    if (!s) return;
    const pts = outlineOf(s), b = pointsBounds(pts), r1 = (v) => String(Math.round(v * 10) / 10);
    for (const inp of els.inspector.querySelectorAll('[data-box],[data-pt]')) {
      if (inp === except || inp === document.activeElement) continue;
      inp.value = inp.dataset.box ? r1(b[inp.dataset.box]) : r1(pts[+inp.dataset.pt.split(',')[0]]?.[+inp.dataset.pt.split(',')[1]] ?? 0);
    }
  }
  els.inspector.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-fpreset]');
    if (chip) {
      const s = sel(), p = FORMULA_PRESETS.find((q) => q.id === chip.dataset.fpreset);
      if (!s || !p || s.shape === 'mask' || s.shape === 'triangle') return;
      remember();
      s.formula = { expr: p.expr, axis: p.axis, pin: p.pin, amount: p.amount };
      applyFormula(s);
      renderInspector();
      status(`Bent “${s.name}” into a ${p.label.toLowerCase()}. Change the formula or the amount, or drag mesh points to refine it.`);
      return;
    }
    const b = e.target.closest('[data-do]');
    const s = sel();
    if (!b || !s) return;
    if (b.dataset.do === 'geometry') { layers.toggleLock([s]); return; }
    if (['up','down'].includes(b.dataset.do)) { layers.step(b.dataset.do === 'up'); return; }
    if (s.geometryLocked && ['del','square','add-point','reset-mesh'].includes(b.dataset.do)) return;
    remember();
    const i = show.surfaces.indexOf(s);
    switch (b.dataset.do) {
      case 'edit-input':
        selectPanel('sources');
        media.view('settings');
        if (els.inputFold) els.inputFold.open = true;
        fit();
        els.input.scrollIntoView({ block: 'nearest' });
        return;
      case 'full-input': content(s).input = { x: 0, y: 0, w: 1, h: 1 }; break;
      case 'rot90': { const d = ((((content(s).input.rot || 0) + 90 + 180) % 360) + 360) % 360 - 180; if (d) content(s).input.rot = d; else delete content(s).input.rot; break; }
      case 'reset-mesh': s.mesh = makeMesh(s.mesh.cols, s.mesh.rows); delete s.formula; break;
      case 'square': {
        const [cx, cy] = centerOf(s), w = W() * 0.3, h = (w * 9) / 16;
        s.corners = [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
        s.mesh = makeMesh(s.mesh.cols, s.mesh.rows); break;
      }
      case 'add-point': {
        const a = s.points[s.points.length - 1], z = s.points[0];
        s.points.push([(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]); break;
      }
      case 'dup': {
        const copy = JSON.parse(JSON.stringify(s));
        copy.geometryLocked = false; copy.id = uid('s'); copy.name = `${s.name} copy`;
        translate(copy, W() * 0.03, H() * 0.03);
        show.surfaces.splice(i + 1, 0, copy); selected = copy.id; touch(copy); break;
      }
      case 'del':
        show.surfaces.splice(i, 1);
        selected = show.surfaces[Math.min(i, show.surfaces.length - 1)]?.id || null;
        handle = null; break;
    }
    touch(s);
    changed(true);
  });

  /* ── Right panel tabs + source filtering ────────────────────── */

  function closeSourceMenu(refocus = true) {
    if (!srcMenu) return;
    const { dialog, btn, observer, pending } = srcMenu;
    srcMenu = null;
    observer.disconnect();
    pending.clear();
    dialog.close();
    dialog.remove();
    btn.setAttribute('aria-expanded', 'false');
    if (refocus && btn.isConnected) btn.focus({ preventScroll: true });
  }
  function openSourceMenu(btn) {
    if (srcMenu) { closeSourceMenu(); return; }
    const input = els.inspector.querySelector('[data-k="source"]');
    const layer = btn.dataset.layer;
    const groups = new Map();
    for (const src of sources.values()) {
      const g = groupOf(src);
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(src);
    }
    const dialog = document.createElement('dialog');
    dialog.className = 'pm-srcmenu';
    dialog.setAttribute('aria-labelledby', 'pm-picker-title');
    dialog.innerHTML = `<header><strong id="pm-picker-title"></strong><button type="button">Close</button></header>
      <div class="pm-picker-grid" tabindex="0" role="listbox" aria-label="Source previews"></div>
      <footer aria-label="Source categories" role="group"></footer>`;
    const menu = dialog.querySelector('.pm-picker-grid');
    const footer = dialog.querySelector('footer');
    const title = dialog.querySelector('strong');
    title.textContent = pausedAt !== null ? 'Tutorial Mode · Browse only' : layer ? 'Choose a layer ' + layer : 'Choose a source';
    dialog.querySelector('button').onclick = () => closeSourceMenu();
    dialog.oncancel = e => { e.preventDefault(); closeSourceMenu(); };
    dialog.onclick = e => {
      if (e.target === dialog) closeSourceMenu();
    };
    dialog.onkeydown = e => e.stopPropagation();

    // Populate only visible tiles, spreading expensive first draws over separate frames.
    const pending = new Set();
    let scheduled = false;
    function paintNext() {
      scheduled = false;
      if (!pending.size || srcMenu?.dialog !== dialog) return;
      const tile = pending.values().next().value;
      pending.delete(tile);
      const src = sources.get(tile.dataset.src);
      if (src && !src.media && (!src.drawnOnce || src.dirty)) updateSource(src, clock());
      if (src && sourceReady(src)) {
        const canvas = tile.querySelector('canvas');
        const [w, h] = sourceSize(src);
        const scale = Math.min(canvas.width / w, canvas.height / h);
        canvas.getContext('2d').drawImage(src.el, (canvas.width - w * scale) / 2,
          (canvas.height - h * scale) / 2, w * scale, h * scale);
      }
      if (src && (src.media ? !sourceReady(src) : !src.drawnOnce)) {
        if (++tile.attempts < 120) pending.add(tile);
      }
      if (pending.size) schedule();
    }
    function schedule() {
      if (!scheduled) { scheduled = true; requestAnimationFrame(paintNext); }
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting && !target.hidden) pending.add(target);
        else pending.delete(target);
      }
      schedule();
    }, { root: menu });
    srcMenu = { dialog, menu, btn, input, layer, observer, pending, active: null, typed: '', typedAt: 0 };
    const ordered = [...groups];
    if (sel()?.shape === 'circle') ordered.sort(([a], [b]) => Number(b === 'Circular sources') - Number(a === 'Circular sources'));
    for (const [g, list] of ordered) {
      for (const src of list) {
        const opt = document.createElement('div');
        opt.className = 'pm-srcmenu-opt';
        opt.id = 'pm-srco-' + menu.childElementCount;
        opt.setAttribute('role', 'option');
        opt.dataset.src = src.id;
        opt.dataset.group = g;
        opt.attempts = 0;
        opt.setAttribute('aria-selected', String(!layer && src.id === input.value));
        opt.innerHTML = `<canvas width="384" height="216" aria-hidden="true"></canvas><span class="pm-srcmenu-name">${escapeHtml(src.label)}</span>`;
        menu.append(opt);
        observer.observe(opt);
      }
    }
    for (const g of ['', ...ordered.map(([name]) => name)]) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.textContent = g ? shortGroup(g) : 'All';
      chip.setAttribute('aria-pressed', String(!g));
      chip.style.setProperty('--grp', g ? groupColor(g) : 'var(--pm-accent)');
      chip.onclick = () => {
        for (const item of footer.children) item.setAttribute('aria-pressed', String(item === chip));
        for (const item of menu.children) {
          item.hidden = !!g && item.dataset.group !== g;
          if (item.hidden) pending.delete(item);
        }
        menu.scrollTop = 0;
        setActiveOption(menu.querySelector('[role="option"]:not([hidden])'), null);
        menu.focus({ preventScroll: true });
      };
      footer.append(chip);
    }
    root.append(dialog);
    dialog.showModal();
    btn.setAttribute('aria-expanded', 'true');
    const current = menu.querySelector('[aria-selected="true"]') || menu.firstElementChild;
    setActiveOption(current, 'center');
    menu.focus({ preventScroll: true });
    menu.addEventListener('click', (e) => {
      const opt = e.target.closest('[role="option"]');
      if (opt) chooseSource(opt.dataset.src);
    });
    menu.addEventListener('pointermove', (e) => {
      const opt = e.target.closest('[role="option"]');
      if (opt && opt !== srcMenu?.active) setActiveOption(opt, null);
    });
    menu.addEventListener('keydown', onMenuKey);
  }
  function setActiveOption(opt, scroll = 'nearest') {
    if (!srcMenu || !opt) return;
    srcMenu.active?.classList.remove('is-active');
    srcMenu.active = opt;
    opt.classList.add('is-active');
    srcMenu.menu.setAttribute('aria-activedescendant', opt.id);
    if (scroll) opt.scrollIntoView({ block: scroll });
  }
  function onMenuKey(e) {
    if (!srcMenu) return;
    const opts = [...srcMenu.menu.querySelectorAll('[role="option"]:not([hidden])')];
    const i = opts.indexOf(srcMenu.active);
    const cols = getComputedStyle(srcMenu.menu).gridTemplateColumns.split(" ").length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, PageDown: cols * 3, PageUp: -cols * 3 }[e.key];
    if (step) { setActiveOption(opts[Math.max(0, Math.min(opts.length - 1, i + step))]); e.preventDefault(); }
    else if (e.key === 'Home' || e.key === 'End') { setActiveOption(opts[e.key === 'Home' ? 0 : opts.length - 1]); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === ' ') { if (srcMenu.active) chooseSource(srcMenu.active.dataset.src); e.preventDefault(); }
    else if (e.key === 'Escape') { closeSourceMenu(); e.preventDefault(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Type-ahead, as a native select does
      const now = performance.now();
      srcMenu.typed = (now - srcMenu.typedAt < 700 ? srcMenu.typed : '') + e.key.toLowerCase();
      srcMenu.typedAt = now;
      const order = [...opts.slice(i + 1), ...opts.slice(0, i + 1)];
      const hit = (srcMenu.typed.length > 1 ? [srcMenu.active, ...order] : order)
        .find((o) => o?.querySelector('.pm-srcmenu-name').textContent.toLowerCase().replace(/^['‘’]/, '').startsWith(srcMenu.typed));
      if (hit) setActiveOption(hit);
      e.preventDefault();
    }
    e.stopPropagation(); // keep Space/B/H/T shortcuts away from the show while picking
  }
  function chooseSource(id) {
    if (!srcMenu) return;
    if (pausedAt !== null) {
      srcMenu.dialog.querySelector('strong').textContent = sourceLabel(id) + ' · Preview only';
      return;
    }
    const { input, layer } = srcMenu;
    closeSourceMenu(false);
    if (layer) {
      const target = sel();
      if (!target || target.shape === 'mask') return;
      if (compositions.insert(target, id, layer === 'above')) media.note(id);
      els.inspector.querySelector('.pm-srcpick-btn')?.focus({ preventScroll: true });
      return;
    }
    if (input.value !== id) {
      media.note(id);
      input.value = id;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    renderInspector();
    els.inspector.querySelector('.pm-srcpick-btn')?.focus({ preventScroll: true });
  }
  els.inspector.addEventListener('click', (e) => {
    const btn = e.target.closest('.pm-srcpick-btn, [data-layer]');
    if (btn) openSourceMenu(btn);
  });
  els.inspector.addEventListener('keydown', (e) => {
    const btn = e.target.closest('.pm-srcpick-btn, [data-layer]');
    if (btn && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); openSourceMenu(btn); }
  });
  const selectPanel = installWorkspace(root, fit, status);

  /* ── Library + source settings ──────────────────────────────── */
  const media = installMediaBrowser({
    root, els, sources, surfaces: () => show.surfaces, sel, groupOf, groupColor, outPoint, status, fit,
    place(target, id, mode) {
      if (pausedAt !== null || !sources.has(id)) return;
      if (!target || !show.surfaces.includes(target) || target.shape === 'mask') {
        status('Select a picture surface or add a quad first.');
        return;
      }
      if (target !== sel()) {
        selected = target.id;
        handle = null;
        layers.clear();
        renderSurfaceList(); renderInspector(); renderParams();
      }
      if (mode === 'replace') {
        if (content(target).source !== id) {
          remember();
          compositions.assign(target, id);
          xfs.delete(target.id);
          touch(target);
          changed(true);
        }
        status(sourceLabel(id) + ' on ' + target.name + '. Use Settings & crop to adjust it.');
      } else if (!compositions.insert(target, id, mode === 'above')) return;
      activeSource = id;
      media.note(id);
    }
  });
  const { renderLibrary, markLibrary, drawThumbs } = media;

  function renderParams() {
    markLibrary();
    const s = sel();
    const id = s && s.shape !== 'mask' ? content(s).source : activeSource;
    const src = s?.layers ? layerSource(content(s)) : id && sourceOf(id);
    if (!src) { els.params.innerHTML = ''; return; }
    const def = KINDS[src.kind];
    let html = `<h4>${escapeHtml(src.label)} settings</h4>`;
    if (src.kind === 'video') {
      html += `<div class="pm-btns"><button type="button" data-v="toggle">${src.el.paused ? '▶ Play' : '❚❚ Pause'}</button><button type="button" data-v="restart">⏮ Restart</button><label class="pm-inline"><input type="checkbox" data-v="loop" ${src.el.loop ? 'checked' : ''}> Loop</label><label class="pm-inline"><input type="checkbox" data-v="sound" ${src.el.muted ? '' : 'checked'}> Sound</label></div>`;
    } else if (src.kind === 'camera') {
      html += '<div class="pm-btns"><button type="button" data-v="stopcam">Stop camera</button></div>';
    } else if (src.media) {
      html += '<p class="pm-mini">A still picture. Crop it with the Input box above.</p>';
    } else if (!def?.params?.length) {
      html += `<p class="pm-mini">${def?.still ? 'A still look.' : 'This look animates on its own.'} No settings.</p>`;
    } else {
      if (def.params.some((q) => q.key === 'credit')) html += creditPanel();
      for (const q of def.params) {
        const raw = src.params[q.key];
        const v = q.type === 'range' ? (Number.isFinite(+raw) ? +raw : q.def) : raw;
        if (q.type === 'range') html += field(`${q.label} <output>${q.format ? q.format(v) : v}</output>`, `<input type="range" data-p="${q.key}" min="${q.min}" max="${q.max}" step="${q.step}" value="${v}" ${q.format ? `aria-valuetext="${q.format(v)}"` : ''}>`);
        else if (q.type === 'toggle') html += `<label class="pm-inline"><input type="checkbox" data-p="${q.key}" ${Number(v) ? 'checked' : ''}> ${escapeHtml(q.label)}</label>`;
        else if (q.type === 'color') html += field(q.label, `<input type="color" data-p="${q.key}" value="${escapeHtml(v)}">`);
        else if (q.type === 'select') html += field(q.label, `<select data-p="${q.key}">${q.options.map(([o, l]) => `<option value="${escapeHtml(o)}" ${o === v ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}</select>`);
        else html += field(q.label, `<input data-p="${q.key}" maxlength="80" value="${escapeHtml(v)}">`);
      }
    }
    els.params.innerHTML = html;
    els.params.dataset.src = src.id;
    paintCreditPreview();
  }
  els.params.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.c === 'line') { credit.line = t.value.slice(0, 120); setShowCredit({ line: credit.line }); changed(); }
  });
  els.params.addEventListener('change', (e) => {
    const t = e.target;
    delete t.dataset.live;
    if (t.dataset.c === 'knockout') { credit.knockout = t.checked; applyCredit(); changed(); }
  });
  els.params.addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b || b.tagName !== 'BUTTON') return;
    if (b.dataset.c === 'upload') logoInput.click();
    if (b.dataset.c === 'default') { credit.logo = 'default'; applyCredit(); changed(); }
    if (b.dataset.c === 'none') { credit.logo = ''; applyCredit(); changed(); status('No logo: title cards show just the words.'); }
  });
  els.params.addEventListener('input', (e) => {
    const s = sel(), t = e.target;
    const src = s?.layers ? layerSource(content(s)) : sourceOf(els.params.dataset.src);
    if (!src || !t.dataset.p) return;
    if (s?.layers && !t.dataset.live) { remember(); t.dataset.live = '1'; }
    src.params[t.dataset.p] = t.type === 'range' ? +t.value : t.type === 'checkbox' ? (t.checked ? 1 : 0) : t.value;
    src.dirty = true;
    if (!s?.layers) (show.params[src.id] ||= {})[t.dataset.p] = src.params[t.dataset.p];
    const out = t.closest('label')?.querySelector('output');
    const format = KINDS[src.kind]?.params?.find(q => q.key === t.dataset.p)?.format;
    if (out) out.textContent = format ? format(t.value) : t.value;
    if (format) t.setAttribute('aria-valuetext', format(t.value));
    changed();
  });
  els.params.addEventListener('click', (e) => {
    const src = sourceOf(els.params.dataset.src), b = e.target.closest('[data-v]');
    if (!src || !b) return;
    const v = src.el;
    if (b.dataset.v === 'toggle') { v.paused ? v.play().catch(() => {}) : v.pause(); renderParams(); }
    if (b.dataset.v === 'restart') { v.currentTime = 0; v.play().catch(() => {}); }
    if (b.dataset.v === 'stopcam') { v.srcObject?.getTracks().forEach((t) => t.stop()); removeSource(src.id); }
  });
  els.params.addEventListener('change', (e) => {
    const src = sourceOf(els.params.dataset.src), t = e.target;
    if (!src || !t.dataset.v) return;
    if (t.dataset.v === 'loop') src.el.loop = t.checked;
    if (t.dataset.v === 'sound') src.el.muted = !t.checked;
  });

  function addSource(src) {
    sources.set(src.id, src);
    media.revealImports([src.id]);
    changed();
  }
  function removeSource(id) {
    const src = sources.get(id);
    if (!src) return;
    renderer.forget(src.el); feeds.forEach(f => f?.r.forget(src.el));
    sources.delete(id);
    if (activeSource === id) activeSource = null;
    renderLibrary(); changed(true);
  }

  function addImage(dataUrl, name, id) {
    const img = new Image();
    const src = createMediaSource(id, 'image', img, shortName(name));
    src.dataUrl = dataUrl.length < 8e6 && /^data:image\/(png|jpeg|gif|webp);base64,/.test(dataUrl) ? dataUrl : null;
    src.name = name;
    img.onload = () => { src.rev++; };
    img.src = dataUrl;
    sources.set(id, src);
    return src;
  }
  async function importPictures(input) {
    const files = [...input.files];
    input.value = '';
    if (!files.length) return;
    const folder = files.length > 1 ? window.prompt('Collection for these pictures (optional)', '')?.trim().slice(0,48) : '';
    const imported = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const url = await readDataUrl(file);
        const src = addImage(url, file.name, uid('img'));
        try { await src.el.decode?.(); }
        catch { sources.delete(src.id); continue; }
        imported.push(src);
      } catch { /* Report unreadable files alongside unsupported types below. */ }
    }
    if (!imported.length) { status('No readable pictures. Choose PNG, JPEG, GIF or WebP.'); return; }
    media.revealImports(imported.map(src => src.id), folder);
    changed();
    const skipped = files.length - imported.length;
    status('Added ' + imported.length + ' to Browse. Select a thumbnail to place it.'
      + (skipped ? ' Skipped ' + skipped + ' unreadable or unsupported files.' : '')
      + (imported.some(src => !src.dataUrl) ? ' Large pictures and formats other than PNG, JPEG, GIF and WebP last for this session only.' : ''));
  }
  function addVideoFile(file) {
    if (!file.type.startsWith('video/')) { status('That file isn’t a video.'); return; }
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.src = URL.createObjectURL(file);
    v.play().catch(() => {});
    const src = createMediaSource(uid('vid'), 'video', v, shortName(file.name));
    src.name = file.name;
    addSource(src);
    status(`Added video “${shortName(file.name)}”. Videos stay in this tab only: after reloading, add it again and pick it on the surfaces that used it.`);
  }
  async function addCamera() {
    if (sources.has('camera')) { status('The camera is already in the library.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.srcObject = stream;
      await v.play();
      addSource(createMediaSource('camera', 'camera', v, 'Live camera'));
      status('Live camera added. Nothing is recorded or sent anywhere.');
    } catch { status('The camera didn’t start. Check that the browser may use it, then try again.'); }
  }

  /* ── Cues ────────────────────────────────────────────────────── */
  function recordSettings() {
    const curtain = !show.cues.length && !show.surfaces.some(s => s.shape === 'mask');
    return { masks:curtain || show.masksOn === false ? 'off' : 'on', maskTiming:'instant', maskDelay:0, mapping:'cut', states:captureLook() };
  }
  function captureLook(independent = true) {
    const states = {};
    for (const s of show.surfaces) states[s.id] = {
      source:s.source, opacity:s.opacity, visible:s.visible,
      ...(independent ? {map:captureMap(s)} : {}),
      ...(s.shape !== 'mask' && !s.layers ? {style:structuredClone({
        input:s.input, blend:s.blend, rgb:s.rgb, flipH:s.flipH, flipV:s.flipV
      })} : {}),
      ...(s.layers ? { layers:structuredClone(s.layers) } : {})
    };
    return states;
  }
  function cancelFollow() {
    pending = null;
    $('#pm-hold').hidden = true;
  }
  $('#pm-hold').onclick = () => { cancelFollow(); status('Auto-follow cancelled. Waiting for GO.'); };
  function go(index = standby) {
    cancelFollow();
    const cue = show.cues[index];
    if (!cue) { status('No cue on standby.'); return; }
    endDrag();
    const now = clock();
    mapping.recall(cue,now);
    handle = null;
    for (const s of show.surfaces) {
      const st = cue.states[s.id];
      if (!st) continue; // a cue only changes the surfaces it recorded (tracking)
      const fromMap = !s.geometryLocked && (st.map || s.sharedMap) ? captureMap(s) : null;
      if (s.shape === 'mask' && cue.masks === 'keep') continue;
      recallMap(s,cue.mapping === 'shared' ? null : st.map);
      if (s.shape === 'mask') {
        s.visible = st.visible; s.opacity = st.opacity;
        touch(s);
        continue;
      }
      const previous = s.layers && s.visible ? s.layers : contents(s).map(item => ({
        source:item.source, opacity:item.opacity, visible:s.visible && item.visible,
        input:item.input, rgb:item.rgb, blend:item.blend, flipH:item.flipH, flipV:item.flipV, params:item.params
      }));
      // A second GO mid-fade starts at the brightness currently on stage.
      const running = xfs.get(s.id);
      if (running && !s.layers && running.previous.length === 1) {
        const old = running.previous[0], k = fadeProgress(now - running.start, running.dur);
        const a = old.visible ? old.opacity : 0, b = s.visible ? s.opacity : 0;
        previous[0] = { ...(k < .5 ? old : previous[0]), visible:true, opacity:a + (b-a)*k };
      }
      if (cue.fade && s.shape !== 'mask') xfs.set(s.id, { previous, fromMap, mapping:cue.mapping, start:now, dur:cue.fade });
      else xfs.delete(s.id);
      if (st.style) Object.assign(s,structuredClone(st.style));
      s.source = st.source; s.opacity = st.opacity; s.visible = st.visible;
      if (st.layers && s.shape !== 'mask') s.layers = structuredClone(st.layers);
      else delete s.layers;
      touch(s);
    }
    pending = blackout || aligning ? null : followPlan(show.cues,index,now);
    $('#pm-hold').hidden = !pending;
    liveCue = index;
    standby = Math.min(index + 1, show.cues.length - 1);
    if (index === show.cues.length - 1) standby = index + 1; // end of the list
    status(`GO: Q${cue.number} ${cue.name}${cue.fade ? ` (${cue.fade} s fade)` : ''}.`);
    changed(true);
  }
  // Swap a cue with its neighbour. Live and standby follow the cues they point at, and
  // the numbers stay as typed (renumber by hand, as a stage manager would).
  function moveCue(i, step) {
    const j = i + step;
    if (j < 0 || j >= show.cues.length) return;
    remember();
    [show.cues[i], show.cues[j]] = [show.cues[j], show.cues[i]];
    const follow = (k) => (k === i ? j : k === j ? i : k);
    liveCue = follow(liveCue); standby = follow(standby);
    const c = show.cues[j];
    changed(true);
    status(`Moved Q${c.number} ${step < 0 ? 'up' : 'down'}. Its number stays ${c.number}; renumber it if the order should read in sequence.`);
    const row = els.cues.children[j];
    const btn = row?.querySelector(step < 0 ? '.pm-cue-up' : '.pm-cue-down');
    (btn && !btn.disabled ? btn : row?.querySelector(step < 0 ? '.pm-cue-down' : '.pm-cue-up'))?.focus();
  }

  function renderCues() {
    mapping.sync();
    const list = els.cues;
    list.innerHTML = '';
    if (els.cueCount) els.cueCount.textContent = String(show.cues.length);
    if (!show.cues.length) {
      list.innerHTML = '<li class="pm-cue-empty">No cues yet — build a look, then press <b>● Record</b>.</li>';
    }
    show.cues.forEach((c, i) => {
      const li = document.createElement('li');
      li.className = (i === liveCue ? 'is-live ' : '') + (i === standby ? 'is-standby' : '');
      li.innerHTML = `<button type="button" class="pm-cue-pick" title="Put this cue on standby">${i === liveCue ? '▶' : i === standby ? '◆' : ''}</button>
        <input class="pm-cue-num" aria-label="Cue number" value="${escapeHtml(c.number)}" maxlength="12">
        <input class="pm-cue-name" aria-label="Cue name" value="${escapeHtml(c.name)}" maxlength="80">
        <label class="pm-cue-fade" title="Fade time in seconds"><input type="number" min="0" max="60" step="0.5" aria-label="Fade seconds" value="${c.fade}">s</label>
        <button type="button" class="pm-cue-go" title="Jump to this cue now">GO</button>
        <button type="button" class="pm-cue-update" title="Save the current look into this cue">Update</button>
        <span class="pm-cue-move"><button type="button" class="pm-cue-up" title="Move this cue earlier" aria-label="Move cue ${escapeHtml(c.number)} up"${i === 0 ? ' disabled' : ''}>▲</button><button type="button" class="pm-cue-down" title="Move this cue later" aria-label="Move cue ${escapeHtml(c.number)} down"${i === show.cues.length - 1 ? ' disabled' : ''}>▼</button></span>
        <button type="button" class="pm-cue-del" aria-label="Delete cue ${escapeHtml(c.number)}">✕</button>
        <label class="pm-cue-hold">Hold <input type="number" min="0" max="3600" step="0.1" placeholder="Manual" aria-label="Hold seconds after fade, blank for manual GO" value="${c.hold ?? ''}"> s after fade</label>`;
      li.querySelector('.pm-cue-pick').addEventListener('click', () => { cancelFollow(); standby = i; renderCues(); });
      li.querySelector('.pm-cue-go').addEventListener('click', () => go(i));
      li.querySelector('.pm-cue-update').addEventListener('click', () => { remember(); c.states = captureLook(c.mapping !== 'shared');
        if (c.masks !== 'keep') c.masks = show.masksOn === false ? 'off' : 'on';
        if (liveCue !== i) delete c.canvas;
        renderCues(); status(`Updated Q${c.number} with the current look.`); changed(); });
      li.querySelector('.pm-cue-up').addEventListener('click', () => moveCue(i, -1));
      li.querySelector('.pm-cue-down').addEventListener('click', () => moveCue(i, 1));
      li.querySelector('.pm-cue-del').addEventListener('click', () => {
        remember(); show.cues.splice(i, 1);
        if (liveCue >= i) liveCue--;
        standby = Math.max(0, Math.min(standby, show.cues.length - 1));
        changed(true);
      });
      const edit = (sel, key, conv) => li.querySelector(sel).addEventListener('change', (e) => { remember(); c[key] = conv(e.target.value); changed(); });
      li.querySelector('.pm-cue-hold input').onchange = ({target}) => {
        remember();
        if (pending?.cue === c) cancelFollow();
        c.hold = target.value === '' ? null : Math.max(0,Math.min(3600,+target.value));
        target.value = c.hold ?? '';
        changed();
      };
      edit('.pm-cue-num', 'number', (v) => v.trim().slice(0, 12) || String(i + 1));
      edit('.pm-cue-name', 'name', (v) => v.slice(0, 80));
      edit('.pm-cue-fade input', 'fade', (v) => Math.max(0, Math.min(60, +v || 0)));
      mapping.row(li,c);
      list.append(li);
    });
    const sb = show.cues[standby];
    els.standby.textContent = sb && standby !== liveCue ? `Standby: Q${sb.number} · ${sb.name}` : show.cues.length ? 'End of cue list' : 'No cues yet: build a look, then Record cue';
    els.go.disabled = !sb || standby === liveCue && liveCue === show.cues.length - 1;
  }
  els.go.addEventListener('click', () => go());

  /* ── Projector window ───────────────────────────────────────── */
  function openProjector(side = 0) {
    const proj = feeds[side];
    if (proj && !proj.win.closed) { proj.win.focus(); return; }
    const win = window.open('', 'stage-mapper-projector-'+side, 'popup=yes,width=1280,height=720');
    if (!win) { status('The browser blocked the projector window. Allow pop-ups for this site, or use Full-screen output.'); return; }
    const d = win.document;
    d.title = 'Stage Mapper · '+(side ? 'B' : 'A');
    d.body.innerHTML = '';
    const style = d.createElement('style');
    style.textContent = 'html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh;object-fit:contain}html:fullscreen{cursor:none}';
    d.head.append(style);
    const canvas = d.createElement('canvas');
    d.body.append(canvas);
    let r;
    try { r = new MapRenderer(canvas); } catch { win.close(); status('The projector window couldn’t start WebGL.'); return; }
    feeds[side] = { win, r, canvas, last: performance.now() };
    setAlert('proj'+side, '');
    win.addEventListener('pagehide', () => {
      if (feeds[side]?.win === win) {
        feeds[side] = null; syncProjButton();
        if (!closingPage) setAlert('proj'+side, 'The projector window closed. Press Projector window to bring it back.');
      }
    });
    canvas.addEventListener('webglcontextlost', () => { status('Projector graphics lost. Check the output immediately.'); setAlert('projgl'+side, 'Projector graphics lost. The picture may be frozen or black. It should return on its own; check the output.'); });
    canvas.addEventListener('webglcontextrestored', () => { status('Projector graphics restored. Verify the picture.'); setAlert('projgl'+side, ''); });
    win.addEventListener('dblclick', () => pausedAt === null && (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen?.())?.catch?.(() => {}));
    win.addEventListener('keydown', (e) => keys(e, true));
    const loop = () => {
      if (win.closed || feeds[side]?.win !== win) { if (feeds[side]?.win === win) feeds[side] = null; syncProjButton(); return; }
      const slice = outputSlice(W(), H(), show.rig, side);
      if (canvas.width !== slice.width || canvas.height !== H()) { canvas.width = slice.width; canvas.height = H(); }
      if (pausedAt === null) r.render({...scene(tick(), false), slice, align:aligning});
      feeds[side].last = performance.now();
      win.requestAnimationFrame(loop);
    };
    win.requestAnimationFrame(loop);
    syncProjButton();
    // Focus GO, not the button that now reads "Close projector window": Space is GO, and on
    // that button it would shut the projector mid-show.
    els.go.focus({ preventScroll: true });
    status('Projector window open. Move it to the projector’s screen and double-click it for full screen.');
  }
  function closeFeed(side) {
    const feed = feeds[side];
    feeds[side] = null;
    if (feed && !feed.win.closed) feed.win.close();
    setAlert('proj'+side, '');
    setAlert('projgl'+side, '');
    syncProjButton();
  }
  function syncProjButton() {
    feeds.forEach((feed,side) => {
      const b = root.querySelector(side ? '[data-act="projector-b"]' : '[data-act="projector"]');
      const open = !!feed && !feed.win.closed;
      const name = show.rig.dual ? (side ? 'B · right' : 'A · left') : 'projector window';
      b.textContent = open ? 'Close '+name : show.rig.dual ? 'Open '+name : 'Projector window';
      b.setAttribute('aria-pressed',String(open));
    });
  }
  function syncRig() {
    const rig = show.rig;
    $('#pm-layout').value = rig.dual ? 'dual' : 'single';
    $('#pm-pair').hidden = !rig.dual;
    if (!rig.dual && feeds[1]) closeFeed(1);
    for (const key of ['overlap','gamma','x','y']) $('#pm-'+key).value = rig[key];
    const slice = outputSlice(W(), H(), rig, 0);
    $('#pm-slice-size').textContent = slice.width+' × '+H()+' each · '+(2*slice.width-W())+' px shared';
    syncProjButton();
  }
  $('#pm-layout').onchange = e => {
    remember();
    show.rig.dual = e.target.value === 'dual';
    syncRes(); changed();
  };
  for (const key of ['overlap','gamma','x','y']) {
    $('#pm-'+key).onchange = ({target}) => {
      if (target.value && target.validity.valid) {
        remember();
        show.rig[key] = Number(target.value);
        changed();
      }
      syncRig();
    };
  }
  $('#pm-fit-pair').onclick = () => setOutput(1920*(2-show.rig.overlap/100),1080);
  $('#pm-align').onclick = e => {
    aligning = !aligning;
    e.currentTarget.setAttribute('aria-pressed',String(aligning));
    if (aligning) cancelFollow();
    syncStageSummary();
    status(aligning ? 'Alignment grid live on projector windows. Turn it off to restore the show.' : 'Alignment grid off.');
  };
  window.addEventListener('pagehide', () => { closingPage = true; autosaveNow(); closeFeed(0); closeFeed(1); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) autosaveNow(); });
  setInterval(() => feeds.forEach((feed,side) => {
    if (!feed) return;
    const name = side ? 'B' : 'A';
    if (feed.win.closed) {
      feeds[side] = null;
      syncProjButton();
      if (!closingPage) setAlert('proj'+side,'Projector '+name+' closed. Reopen its window.');
    } else if (pausedAt === null) {
      setAlert('proj'+side, performance.now()-feed.last > 2500 ? 'Projector '+name+' stalled. Check its display.' : '');
    }
  }),1000);

  /* ── Toolbar ─────────────────────────────────────────────────── */
  function newSurface(shape) {
    const w = W(), h = H(), n = show.surfaces.filter((s) => s.shape === shape).length + 1;
    const names = { quad: 'Quad', triangle: 'Triangle', circle: 'Circle', mask: 'Mask' };
    const raw = { id: uid('s'), name: `${names[shape]} ${n}`, shape, source: 'testcard' };
    if (shape === 'mask') raw.points = [[w * 0.42, h * 0.4], [w * 0.58, h * 0.4], [w * 0.6, h * 0.62], [w * 0.4, h * 0.62]];
    const s = sanitizeShow({ format: 'stage-mapper', output: show.output, surfaces: [raw] }).surfaces[0];
    if (shape === 'circle') { const r = h * 0.18; s.corners = [[w / 2 - r, h / 2 - r], [w / 2 + r, h / 2 - r], [w / 2 + r, h / 2 + r], [w / 2 - r, h / 2 + r]]; }
    remember();
    show.surfaces.push(s);
    selected = s.id; handle = null; touch(s);
    changed(true);
    status(`Added ${s.name}. Drag its corners onto the scenery.`);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (b.closest('.pm-menu-file')) b.closest('.pm-menu').open = false;
    switch (act) {
      case 'full-input-global': {
        e.preventDefault();
        e.stopPropagation();
        const s = sel();
        if (!s || s.shape === 'mask') return;
        remember();
        content(s).input = { x: 0, y: 0, w: 1, h: 1 };
        touch(s);
        changed(true);
        status(`Reset crop on ${s.name} to use the full source.`);
        break;
      }
      case 'quad': case 'triangle': case 'circle': case 'mask': newSurface(act); break;
      case 'trace': if (trace) { if (trace.pts.length >= 3) finishTrace(); else { stopTrace(); status('Tracing cancelled.'); } } else startTrace(); break;
      case 'undo': restore(undo, redo); break;
      case 'redo': restore(redo, undo); break;
      case 'handles': handlesOn = !handlesOn; b.setAttribute('aria-pressed', String(handlesOn)); break;
      case 'test': testAll = !testAll; b.setAttribute('aria-pressed', String(testAll)); status(testAll ? 'Test card on every surface: line up edges and corners.' : 'Back to the show.'); break;
      case 'blackout': toggleBlackout(); break;
      case 'projector':
      case 'projector-b': {
        const side = act === 'projector' ? 0 : 1;
        if (feeds[side] && !feeds[side].win.closed) closeFeed(side);
        else openProjector(side);
        break;
      }
      case 'fullout': {
        const why = 'Full screen isn’t available in this browser (iPhone can’t do it). Use the Projector window on a computer, or an iPad.';
        if (!els.stageWrap.requestFullscreen) { status(why); break; }
        els.stageWrap.requestFullscreen().catch(() => status(why));
        break;
      }
      case 'image': $('#pm-file-image').click(); break;
      case 'video': $('#pm-file-video').click(); break;
      case 'camera': addCamera(); break;
      case 'photo': $('#pm-file-photo').click(); break;
      case 'save': saveShow(); break;
      case 'open': $('#pm-file-show').click(); break;
      case 'recover': openRecover(); break;
      case 'snap': snapOn = !snapOn; root.querySelector('[data-act="snap"]').setAttribute('aria-pressed', String(snapOn)); status(snapOn ? 'Snap on: corners pull onto other surfaces’ corners and the output edges. Hold Alt while dragging to turn it off for one move.' : 'Snap off.'); break;
      case 'new':
        if (!confirm('Start an empty show? (Undo can bring the surfaces back.)')) break;
        remember(); mapping.reset(); show.masksOn = true; show.surfaces = []; show.cues = []; selected = null; liveCue = -1; standby = 0; xfs.clear(); changed(true); break;
      case 'demo':
        remember(); { const d = demoShow(); mapping.reset(); show.masksOn = d.masksOn; show.surfaces = d.surfaces; show.cues = d.cues; show.output = d.output; show.surfaces.forEach(touch); selected = show.surfaces[0].id; liveCue = -1; standby = 0; xfs.clear(); go(1); }
        syncRes(); drawBackdrop(); fit(); changed(true); break;
      case 'record': {
        remember();
        const last = show.cues[show.cues.length - 1];
        const num = last ? String((parseFloat(last.number) || show.cues.length) + 1) : '1';
        show.cues.push({ id: uid('q'), number: num, name: `Look ${num}`, fade: 2, ...recordSettings() });
        liveCue = show.cues.length - 1; standby = Math.min(liveCue + 1, show.cues.length - 1);
        if (standby === liveCue) standby = liveCue + 1;
        status(`Recorded Q${num}. Rename it after the moment in the script.`);
        changed(true); break;
      }
      case 'back': if (liveCue > 0) go(liveCue - 1); break;
    }
  });
  /* Preset shows: a cue list on one backdrop surface, with each look's settings reset to
   * its defaults (plus the preset's own) so the show runs as designed. */
  const presetSel = $('#pm-preset');
  if (presetSel) {
    for (const [id, p] of Object.entries(PRESET_SHOWS)) presetSel.add(new Option(p.label, id));
    presetSel.addEventListener('change', () => {
      const p = PRESET_SHOWS[presetSel.value];
      presetSel.value = '';
      if (!p) return;
      if (show.surfaces.length && !confirm(`Load “${p.label}”? It replaces the surfaces and cues on stage. (Undo brings them back.)`)) return;
      remember();
      const d = sanitizeShow(p.make());
      mapping.reset(); show.masksOn = d.masksOn; show.surfaces = d.surfaces; show.cues = d.cues; show.output = d.output; show.title = d.title; show.params = d.params;
      for (const src of sources.values()) {
        if (src.media) continue;
        for (const q of KINDS[src.kind]?.params || []) src.params[q.key] = q.def;
        src.dirty = true;
      }
      applyParams();
      show.surfaces.forEach(touch); xfs.clear();
      selected = show.surfaces[0]?.id || null; liveCue = -1; standby = 0;
      els.title.value = show.title;
      if (back.kind === 'set') { back.kind = 'none'; els.backdrop.value = 'none'; } // a full-frame look reads best on black
      go(0);
      syncRes(); drawBackdrop(); fit(); changed(true);
      status(`Loaded “${p.label}”: ${show.cues.length} cues on one backdrop. Drag its corners to fit your screen or cyc, then press GO. Click a look under Sources to change its words, fonts and colors.`);
    });
  }

  function toggleBlackout() {
    cancelFollow();
    blackout = !blackout;
    lastTick = -1;
    const b = root.querySelector('[data-act="blackout"]');
    b.setAttribute('aria-pressed', String(blackout));
    root.classList.toggle('is-blackout', blackout);
    status(blackout ? 'Blackout: the projector is sending black.' : 'Blackout off.');
  }

  $('#pm-file-image').addEventListener('change', e => importPictures(e.target));
  $('#pm-file-video').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) addVideoFile(f); e.target.value = ''; });
  $('#pm-file-photo').addEventListener('change', (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f || !f.type.startsWith('image/')) return;
    const img = new Image();
    img.onload = () => {
      photo = img; back.kind = 'photo';
      if (![...els.backdrop.options].some((o) => o.value === 'photo')) els.backdrop.add(new Option('My stage photo', 'photo'), 1);
      els.backdrop.value = 'photo'; drawBackdrop(); syncStageSummary();
      status('Stage photo loaded. Take it from beside the projector lens so the set lines up with what the projector sees.');
    };
    img.src = URL.createObjectURL(f);
  });
  $('#pm-file-show').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      adoptShow(raw, `Opened “${sanitizeShow(raw).title}”.`);
    } catch (err) { status(`Couldn’t open that file: ${err.message}`); }
  });

  /* Make a show file's contents (or an autosave) the current show. Undo can bring the old one back. */
  function adoptShow(raw, message) {
    const next = sanitizeShow(raw);
    remember();
    mapping.reset(); show = next;
    aligning = false;
    $('#pm-align').setAttribute('aria-pressed','false');
    if (raw.credit) { credit = sanitizeCredit(raw.credit); applyCredit(); }
    for (const m of Array.isArray(raw.media) ? raw.media.slice(0, 40) : []) addStoredImage(m);
    applyParams();
    show.surfaces.forEach(touch); xfs.clear();
    selected = show.surfaces[0]?.id || null; liveCue = -1; standby = 0;
    syncRes(); els.title.value = show.title;
    drawBackdrop(); fit(); renderLibrary(); changed(true);
    const missing = [...new Set(show.surfaces.flatMap(contents).filter((s) => s.shape !== 'mask' && !sources.has(s.source)).map((s) => s.source))];
    status(`${message}${missing.length ? ` Missing media: ${missing.join(', ')}. Add the files again and pick them on those surfaces.` : ''}`);
  }
  function addStoredImage(m) {
    if (typeof m?.data === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(m.data) && m.data.length < 9e6 && /^img-[\w-]{1,30}$/.test(m.id) && !sources.has(m.id)) {
      addImage(m.data, String(m.name || 'picture').slice(0, 80), m.id);
      renderLibrary();
    }
  }

  /* Recover an earlier autosave (Show ▸ Recover earlier version…). */
  function openRecover() {
    const list = auto?.history() || [];
    let dlg = document.getElementById('pm-recover');
    dlg?.remove();
    dlg = document.createElement('dialog');
    dlg.id = 'pm-recover'; dlg.className = 'pm-recover';
    const rows = list.map((e, i) => {
      const sh = e.data.show || {};
      const when = new Date(e.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
      return `<li><button type="button" data-i="${i}"><b>${escapeHtml(when)}</b> · ${escapeHtml(String(sh.title || 'Untitled show').slice(0, 60))} <span>${(sh.surfaces || []).length} surfaces · ${(sh.cues || []).length} cues</span></button></li>`;
    }).join('');
    dlg.innerHTML = `<form method="dialog"><h3>Recover an earlier version</h3><p>This browser kept these snapshots while you worked. Pictures stay as they are now. Undo brings back what you have now.</p>${rows ? `<ol>${rows}</ol>` : '<p><b>No earlier snapshots yet.</b> They appear a few seconds after you start editing.</p>'}<button value="cancel">Close</button></form>`;
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      const e0 = list[+b.dataset.i];
      dlg.close();
      adoptShow({ ...e0.data.show, credit: e0.data.credit }, 'Recovered the earlier version. Undo brings back your latest.');
    });
    dlg.addEventListener('close', () => dlg.remove());
    root.append(dlg);
    dlg.showModal();
  }

  function serialize(withMedia) {
    const out = { format: 'stage-mapper', version: 1, title: show.title, output: show.output, rig: show.rig, masksOn:show.masksOn, surfaces: show.surfaces, cues: show.cues, params: show.params, credit };
    if (withMedia) out.media = [...sources.values()].filter((s) => s.kind === 'image' && s.dataUrl).map((s) => ({ id: s.id, name: s.name, data: s.dataUrl }));
    return out;
  }
  // From the Script Reader (via the Show binder): a projection cue records the look on stage
  // now as a new cue, named after the moment in the script.
  window.acceptScriptItem = (item) => {
    remember();
    const last = show.cues[show.cues.length - 1];
    const taken = new Set(show.cues.map((c) => String(c.number)));
    const num = item.number && !taken.has(String(item.number)) ? String(item.number)
      : last ? String((parseFloat(last.number) || show.cues.length) + 1) : '1';
    const name = (item.action || item.quote || `Look ${num}`).slice(0, 60);
    show.cues.push({ id: uid('q'), number: num, name, fade: 2, ...recordSettings() });
    changed(true);
    status(`Recorded Q${num} · ${name} from the script, with the current look. Change the look and record over it if needed.`);
    return `Recorded projection cue Q${num} with the look on stage now.`;
  };
  window.acceptScriptItem.kinds = ['cue'];
  window.captureShowDocument = () => {
    const cue = show.cues[standby];
    const reference = [show.title, cue && ('Standby Q'+cue.number+' '+cue.name), sel()?.name].filter(Boolean).join(' · ');
    return { file: new Blob([JSON.stringify(serialize(true))]), name: 'projection.stagemap.json', reference };
  };
  function saveShow() {
    const blob = new Blob([JSON.stringify(serialize(true))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(show.title || 'show').replace(/[^\w-]+/g, '-').slice(0, 40) || 'show'}.stagemap.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status('Show saved as a file. Pictures go inside it; videos don’t.');
  }

  els.title.value = show.title;
  els.title.addEventListener('change', () => { show.title = els.title.value.slice(0, 80) || 'Untitled show'; changed(); });
  /* Output resolution. The select holds common projector sizes, the show's own size if it's another,
   * and "Match the projector", which measures the screen the projector window (or this window) is on. */
  /* ── Stage summary & popover menus ──────────────────────────── */
  const RES_BADGE = { '1920x1080': '1080p', '1280x720': '720p', '1920x1200': 'WUXGA', '1280x800': 'WXGA', '3840x2160': '4K', '1400x1050': 'SXGA+', '1024x768': 'XGA', '800x600': 'SVGA' };
  const BACK_BADGE = { set: 'Practice set', cyc: 'Bare cyc', curtain: 'Curtain', none: 'Black', photo: 'Stage photo' };
  function syncStageSummary() {
    if (els.stageSummary) {
      const r = show.rig.dual ? 'A + B' : RES_BADGE[`${W()}x${H()}`] || `${W()}×${H()}`;
      const bk = BACK_BADGE[back.kind] || 'Stage';
      els.stageSummary.textContent = aligning ? `${r} · GRID ON` : `${r} · ${bk}`;
    }
    if (els.ambientOut) els.ambientOut.textContent = `${Math.round(+els.ambient.value * 100)}%`;
  }
  const menus = [...root.querySelectorAll('[data-pm-menu]')];
  menus.forEach((m) => m.addEventListener('toggle', () => {
    if (!m.open) return;
    menus.forEach((other) => { if (other !== m) other.open = false; });
  }));
  document.addEventListener('pointerdown', (e) => {
    menus.forEach((m) => { if (m.open && !m.contains(e.target)) m.open = false; });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = menus.find((m) => m.open);
    if (!open) return;
    e.preventDefault();
    e.stopPropagation();
    open.open = false;
    open.querySelector('summary')?.focus();
  }, true);

  function syncRes() {
    syncRig();
    const v = `${W()}x${H()}`;
    if (![...els.res.options].some((o) => o.value === v)) els.res.add(new Option(`${W()} × ${H()}`, v), els.res.querySelector('option[value="match"]'));
    els.res.value = v;
    syncStageSummary();
  }
  function setOutput(nw, nh) {
    nw = Math.round(Math.min(7680, Math.max(320, nw))); nh = Math.round(Math.min(4320, Math.max(240, nh)));
    if (nw === W() && nh === H()) { syncRes(); return false; }
    const kx = nw / W(), ky = nh / H();
    remember();
    for (const s of show.surfaces) {
      scaleMap(s,kx,ky);
      if (s.sharedMap) scaleMap(s.sharedMap,kx,ky);
      for (const c of show.cues) {
        const map = c.states[s.id]?.map;
        if (map) scaleMap(map,kx,ky);
      }
      touch(s);
    }
    xfs.clear();
    for (const c of show.cues) if (c.canvas) {
      c.canvas.w = Math.max(1,Math.round(c.canvas.w*kx));
      c.canvas.h = Math.max(1,Math.round(c.canvas.h*ky));
    }
    show.output = { w: nw, h: nh };
    syncRes(); drawBackdrop(); fit(); changed();
    return true;
  }
  function matchProjector() {
    const proj = feeds[0];
    const onProj = !!(proj && !proj.win.closed);
    const win = onProj ? proj.win : window;
    // Screen size × pixel ratio is the display's real pixel grid (CSS pixels hide it on scaled displays).
    const dpr = win.devicePixelRatio || 1;
    const nw = Math.round(win.screen.width * dpr), nh = Math.round(win.screen.height * dpr);
    const changedSize = setOutput(show.rig.dual ? nw*(2-show.rig.overlap/100) : nw, nh);
    const where = onProj ? 'the projector window’s screen' : 'this screen (open the Projector window and move it to the projector first to measure that one)';
    status(`${changedSize ? 'Output set to' : 'Output already matches'} ${W()} × ${H()}, measured from ${where}. Surfaces were scaled to fit.`);
  }
  syncRes();
  els.res.addEventListener('change', () => {
    if (els.res.value === 'match') { matchProjector(); return; }
    const [nw, nh] = els.res.value.split('x').map(Number);
    setOutput(nw, nh);
  });
  els.backdrop.addEventListener('change', () => { back.kind = els.backdrop.value; drawBackdrop(); syncStageSummary(); });
  els.ambient.addEventListener('input', () => syncStageSummary());

  /* ── Keyboard ────────────────────────────────────────────────── */
  function keys(e, fromProjector = false) {
    if (pausedAt !== null) return;
    const t = e.target;
    const typing = t.closest?.('input, textarea, select, [contenteditable]') && !['checkbox', 'range', 'color', 'file'].includes(t.type);
    if (typing || e.isComposing || e.defaultPrevented) return;
    if (e.repeat && [' ', 'enter', 'g', 'b', 't', 'm', 'h', 'k'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      return;
    }
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? restore(redo, undo) : restore(undo, redo); return; }
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveShow(); return; }
    if (mod || e.altKey) return;
    const onButton = !fromProjector && t.closest?.('button, a, summary, input') && t !== els.go;
    if ((e.key === ' ' && !onButton) || e.key === 'g' || e.key === 'G') { e.preventDefault(); go(); return; }
    if (e.key === 'b' || e.key === 'B') { toggleBlackout(); return; }
    if (e.key.toLowerCase() === 'k') { e.preventDefault(); mapping.bypass(); return; }
    if (fromProjector) return;
    if (trace) {
      if (e.key === 'Enter') { e.preventDefault(); finishTrace(); return; }
      if (e.key === 'Escape') { e.preventDefault(); stopTrace(); status('Tracing cancelled.'); return; }
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); trace.pts.pop(); trace.rev++; return; }
    }
    if (e.key === 'm' || e.key === 'M') { root.querySelector('[data-act="trace"]').click(); return; }
    if (e.key === 'h' || e.key === 'H') { root.querySelector('[data-act="handles"]').click(); return; }
    if (e.key === 't' || e.key === 'T') { root.querySelector('[data-act="test"]').click(); return; }
    if (t !== els.overlay) return;
    const s = sel();
    if (!s) return;
    if (e.key === 'Escape') { handle = null; layers.clear(); renderSurfaceList(); return; }
    if (s.geometryLocked) {
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace','[',']'].includes(e.key)) {
        e.preventDefault(); status('Geometry locked. Unlock this surface to edit it.');
      }
      return;
    }
    const list = handlesFor(s);
    if (!list.length) return;
    if (e.key === ']' || e.key === '[') {
      const at = handle ? list.findIndex((h) => h.kind === handle.kind && h.i === handle.i) : -1;
      const n = (at + (e.key === ']' ? 1 : -1) + list.length) % list.length;
      handle = { kind: list[n].kind, i: list[n].i };
      e.preventDefault(); return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { root.querySelector('[data-do="del"]')?.click(); e.preventDefault(); return; }
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[e.key];
    if (!d) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    remember();
    const h = handle && list.find((q) => q.kind === handle.kind && q.i === handle.i);
    if (!h || h.kind === 'move') layers.movers(s).forEach((m) => translate(m, d[0] * step, d[1] * step));
    else moveHandle(s, h, h.p[0] + d[0] * step, h.p[1] + d[1] * step);
    changed();
  }
  document.addEventListener('keydown', (e) => {
    if (e.target === document.body || root.contains(e.target)) keys(e);
  });

  /* ── Frame loop ─────────────────────────────────────────────── */
  let frameNo = 0;
  function frame() {
    if (pausedAt !== null) return;
    const now = tick();
    const fullOut = document.fullscreenElement === els.stageWrap;
    renderer.render(scene(now, !fullOut));
    if (!fullOut) {
      drawOverlay();
      if (!els.input.closest('[hidden]')) drawInput();
      drawThumbs(now);
      updateFadeMeter(now);
    }
    if (++frameNo % 120 === 0) {
      pruneInstances();
      const keys = new Set(show.surfaces.flatMap(s => contents(s).map((_, i) => layerKey(s,i))));
      for (const [id, xf] of xfs) xf.previous.forEach((_, i) => keys.add('out:' + layerKey({ id },i)));
      if (trace) keys.add('__trace');
      renderer.prune(keys);
      feeds.forEach(f => f?.r.prune(keys));
    }
  }
  const meter = $('#pm-fade-meter');
  function updateFadeMeter(now) {
    let k = 1;
    for (const xf of xfs.values()) k = Math.min(k, fadeProgress(now - xf.start, xf.dur));
    meter.style.setProperty('--k', k.toFixed(3));
    meter.hidden = k >= 1;
  }

  function status(msg) { els.status.textContent = msg; }

  drawBackdrop();
  syncStageSummary();
  renderLibrary();
  renderSurfaceList(); renderInspector(); renderParams(); renderCues(); syncHistoryButtons();
  fit();
  for (const m of auto?.readMedia() || []) addStoredImage(m);   // pictures survive a reload
  installTutorial(root, freeze, selectPanel, openSourceMenu);
  if (globalThis.SimKit?.loop) globalThis.SimKit.loop(frame, { el: globalThis.SimKit.stage ? globalThis.SimKit.stage(els.stage, els.input) : els.stage });
  else { const f = () => { frame(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
}

/* ── Helpers ─────────────────────────────────────────────────── */
/* The show's school credit: logo is 'default' (the bundled seal), '' (none) or a picture's data URL. */
function sanitizeCredit(c) {
  const logo = c?.logo === '' || c?.logo === 'default' ? c.logo
    : typeof c?.logo === 'string' && c.logo.length < 4e6 && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(c.logo) ? c.logo : 'default';
  return { logo, knockout: c?.knockout !== false, line: typeof c?.line === 'string' ? c.line.slice(0, 120) : DEFAULT_CREDIT_LINE };
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function uid(prefix) { return `${prefix}-${Math.random().toString(36).slice(2, 8)}`; }
function shortName(n) { return String(n).replace(/\.[^.]+$/, '').slice(0, 24); }
function readDataUrl(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
function distToSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
  return Math.hypot(ax + t * dx - x, ay + t * dy - y);
}

/* Two more preview sets, drawn in 1920 × 1080 set units. The preview multiplies the
 * projection by these colours, so their colour is the teaching point: a near-white cyc
 * shows a look as designed, a red drape keeps the red and swallows blues and greens. */
function drawCyc(ctx) {
  // Muslin cyc, a little brighter up high, sweeping darker into the floor.
  const g = ctx.createLinearGradient(0, 70, 0, 860);
  g.addColorStop(0, '#dcd9d2'); g.addColorStop(0.55, '#ebe8e1'); g.addColorStop(1, '#c9c5bc');
  ctx.fillStyle = g; ctx.fillRect(150, 70, 1620, 790);
  // Faint seams where the muslin panels meet.
  ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = 2;
  for (let x = 150 + 405; x < 1770; x += 405) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 860); ctx.stroke(); }
  // Ground row: the low masking piece that hides the cyc's bottom lights.
  ctx.fillStyle = '#141416'; ctx.fillRect(150, 830, 1620, 40);
  // Stage floor.
  const f = ctx.createLinearGradient(0, 870, 0, 1080);
  f.addColorStop(0, '#2c2925'); f.addColorStop(1, '#3d3832');
  ctx.fillStyle = f;
  ctx.beginPath(); ctx.moveTo(150, 870); ctx.lineTo(1770, 870); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  // Black masking: border across the top, legs at each side.
  ctx.fillStyle = '#060607';
  ctx.fillRect(0, 0, 1920, 70); ctx.fillRect(0, 0, 150, 900); ctx.fillRect(1770, 0, 150, 900);
}

function drawCurtain(ctx) {
  // Red velour main drape. The pile soaks up light, so even the fold crests stay darkish.
  const folds = (y0, y1, x0, x1, width, crest, trough) => {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    const n = Math.round((x1 - x0) / width);
    for (let i = 0; i <= n * 2; i++) g.addColorStop(i / (n * 2), i % 2 ? crest : trough);
    ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  };
  folds(0, 960, 0, 1920, 120, '#8e141f', '#3c060b');
  // The hem gathers a little where it meets the floor.
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 940, 1920, 20);
  // Grand valance across the top, scalloped along its bottom edge.
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1920, 0); ctx.lineTo(1920, 160);
  for (let x = 1920; x >= 0; x -= 160) ctx.quadraticCurveTo(x - 80, 210, x - 160, 160);
  ctx.closePath(); ctx.clip();
  folds(0, 220, 0, 1920, 80, '#9a1824', '#4a0810');
  ctx.restore();
  ctx.strokeStyle = 'rgba(214,170,80,0.55)'; ctx.lineWidth = 6;   // gold trim
  ctx.beginPath(); ctx.moveTo(1920, 160);
  for (let x = 1920; x >= 0; x -= 160) ctx.quadraticCurveTo(x - 80, 210, x - 160, 160);
  ctx.stroke();
  // Apron floor in front of the curtain.
  const f = ctx.createLinearGradient(0, 960, 0, 1080);
  f.addColorStop(0, '#2a2622'); f.addColorStop(1, '#3d3832');
  ctx.fillStyle = f; ctx.fillRect(0, 960, 1920, 120);
}

/* The practice show: five surfaces pinned to the drawn set, six cues. */
function demoShow() {
  const look = (flats, cube, top, disc) => ({ left: flats, right: flats, front: cube, top, moon: disc });
  const raw = {
    format: 'stage-mapper', title: 'Practice set: The Storm', output: { w: 1920, h: 1080 },
    surfaces: [
      { id: 'left', name: 'Left flat', shape: 'quad', source: 'nightsky', corners: [[180, 140], [860, 230], [860, 800], [180, 930]], input: { x: 0, y: 0, w: 0.5, h: 1 } },
      { id: 'right', name: 'Right flat', shape: 'quad', source: 'nightsky', corners: [[1060, 230], [1740, 140], [1740, 930], [1060, 800]], input: { x: 0.5, y: 0, w: 0.5, h: 1 } },
      { id: 'front', name: 'Platform front', shape: 'quad', source: 'water', corners: [[560, 840], [900, 860], [900, 1040], [560, 1010]] },
      { id: 'top', name: 'Platform top', shape: 'quad', source: 'water', corners: [[650, 805], [990, 820], [900, 860], [560, 840]] },
      { id: 'moon', name: 'Moon disc', shape: 'circle', source: 'lunarDisc', corners: [[865, 30], [1055, 30], [1055, 220], [865, 220]] },
    ],
    params: { solid: { color: '#eef0ff' } },
  };
  const cues = [
    ['1', 'Preshow: black', 0, look('black', 'black', 'black', 'black')],
    ['2', 'Night falls', 4, look('nightsky', 'water', 'water', 'lunarDisc')],
    ['3', 'The storm', 2, look('lightning', 'rain', 'rain', 'black')],
    ['4', 'Fire in the hall', 3, look('fire', 'fire', 'fire', 'black')],
    ['5', 'Morning', 6, look('sunset', 'clouds', 'clouds', 'solid')],
    ['6', 'Blackout', 1.5, look('black', 'black', 'black', 'black')],
  ];
  raw.cues = cues.map(([number, name, fade, l]) => ({
    id: `q${number}`, number, name, fade,
    states: Object.fromEntries(Object.entries(l).map(([k, source]) => [k, { source, opacity: 1, visible: true }])),
  }));
  return sanitizeShow(raw);
}

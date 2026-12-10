/**
 * chroma-studio.mjs: the Green Screen Workshop UI.
 *
 * Mounts on every [data-chroma-studio] ("full" on the workshop page, "mini" inside the lesson).
 * All the maths is in chroma-core.mjs; this file is wiring: sources (the sample studio, a
 * student's photo or video, the webcam), the controls, the views, the meters, missions and export.
 * Nothing leaves the browser: uploads are read locally and the camera feed is never sent anywhere.
 */
import * as C from './chroma-core.mjs';

const SUBJECT_URL = new URL('../../../images/lessons/green-screen/presenter-astronaut.png', import.meta.url).href;
let loadedSubject = null;
const subjectPromise = new Promise(resolve => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    loadedSubject = { data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
    resolve(loadedSubject);
  };
  img.onerror = () => resolve(null);
  img.src = SUBJECT_URL;
});

const STORE = 'classroomos:green-screen:v1';

const PRESETS = {
  news: { label: 'News studio', studio: { screen: 'green', distance: 8, evenness: 0.9, wrinkles: 0, backlight: 0.6, wardrobe: 'navy', hair: 'dark', motion: 0, subsample: false } },
  garage: { label: 'Garage shoot', studio: { screen: 'green', distance: 2, evenness: 0.35, wrinkles: 0.8, backlight: 0, wardrobe: 'red', hair: 'dark', motion: 0, subsample: true } },
  wardrobe: { label: 'Wardrobe malfunction', studio: { screen: 'green', distance: 6, evenness: 0.8, wrinkles: 0.1, backlight: 0.4, wardrobe: 'green', hair: 'dark', motion: 0, subsample: false } },
  blue: { label: 'Blue screen, blond hair', studio: { screen: 'blue', distance: 5, evenness: 0.75, wrinkles: 0.2, backlight: 0.5, wardrobe: 'red', hair: 'blond', motion: 0, subsample: false } },
  wave: { label: 'Big wave (slow shutter)', studio: { screen: 'green', distance: 7, evenness: 0.85, wrinkles: 0, backlight: 0.5, wardrobe: 'white', hair: 'dark', motion: 1, subsample: false } },
};

const KEY_DEFAULT = { method: 'chroma', similarity: C.KEY_DEFAULTS.similarity, smoothness: C.KEY_DEFAULTS.smoothness, gain: C.KEY_DEFAULTS.gain, balance: C.KEY_DEFAULTS.balance };
const CLEAN_DEFAULT = { clipBlack: 0, clipWhite: 1, choke: 0, feather: 0, gL: 0, gR: 0, gT: 0, gB: 0, spill: 0.5, spillMode: 'average' };
const COMP_DEFAULT = { bg: 'mountains', scale: 1, x: 0, y: 0, bgBlur: 0, lightWrap: 0, exposure: 0, warmth: 0 };

const MISSIONS = [
  { id: 'news', preset: 'news', title: 'Key the news studio', hint: 'A well-run studio keys clean with the defaults. Open the Matte view: white subject, black screen.',
    check: s => s.started === 'news' && s.view === 'matte' },
  { id: 'garage-post', preset: 'garage', title: 'Rescue the garage shoot in post', hint: 'Leave the Shoot settings alone. Raise Similarity, clip the black, add spill suppression.',
    check: s => s.started === 'garage' && sameStudio(s.studio, PRESETS.garage.studio) },
  { id: 'garage-set', preset: 'garage', title: 'Fix the garage shoot on set', hint: 'Put the key settings back to default (Reset key) and fix the studio instead: distance, even light, iron the cloth, backlight.',
    check: s => s.started === 'garage' && !sameStudio(s.studio, PRESETS.garage.studio) && keyIsDefault(s) },
  { id: 'wardrobe', preset: 'wardrobe', title: 'Solve the wardrobe malfunction', hint: 'No setting can tell a green shirt from a green screen. Change wardrobe or screen on set.',
    check: s => s.started === 'wardrobe' },
  { id: 'blue', preset: 'blue', title: 'Key blond hair on a blue screen', hint: 'Use the eyedropper or Auto so the key colour is the blue screen.',
    check: s => s.studio.screen === 'blue' && s.studio.hair === 'blond' },
  { id: 'wave', preset: 'wave', title: 'Keep the waving hand', hint: 'Motion blur makes the hand see-through. A faster shutter (less blur) or a softer key keeps it.',
    check: s => s.started === 'wave' },
];

function sameStudio(a, b) {
  return ['screen', 'distance', 'evenness', 'wrinkles', 'backlight', 'wardrobe', 'hair', 'motion', 'subsample'].every(k => a[k] === b[k]);
}
function keyIsDefault(s) {
  return s.key.method === 'chroma' && s.key.similarity === KEY_DEFAULT.similarity && s.key.smoothness === KEY_DEFAULT.smoothness
    && ['clipBlack', 'clipWhite', 'choke', 'feather'].every(k => s.clean[k] === CLEAN_DEFAULT[k]);
}

const loadDone = () => { try { return new Set(JSON.parse(localStorage.getItem(STORE) || '{}').missions || []); } catch { return new Set(); } };
const saveDone = done => { try { localStorage.setItem(STORE, JSON.stringify({ missions: [...done] })); } catch { /* private mode */ } };

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid);
  return n;
};
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const pct = v => (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%';
let uid = 0;

function mount(root) {
  const mini = root.dataset.chromaStudio === 'mini';
  const S = {
    source: 'sample', started: 'news', preset: 'news',
    studio: { ...C.STUDIO_DEFAULTS, ...PRESETS.news.studio },
    key: { ...KEY_DEFAULT }, keyColor: [...C.SCREENS.green],
    clean: { ...CLEAN_DEFAULT }, comp: { ...COMP_DEFAULT },
    view: 'composite', wipe: 0.5, picking: false, zoom: false, probe: null,
  };
  const done = loadDone();
  const ids = () => `gs${++uid}`;

  /* ── canvases ── */
  const view = el('canvas', { class: 'gs-canvas', width: 640, height: 360, role: 'img', 'aria-label': 'Composite: the presenter keyed over the new background' });
  const work = document.createElement('canvas');          // source frame at working size
  const fgC = document.createElement('canvas');            // keyed foreground (alpha = matte)
  const layerC = document.createElement('canvas');         // foreground after move/scale
  const bgC = document.createElement('canvas');            // background at working size
  const paintC = document.createElement('canvas');         // full-frame render buffer for 2x zoom crop
  const wctx = work.getContext('2d', { willReadFrequently: true });
  const fgx = fgC.getContext('2d');
  const lx = layerC.getContext('2d', { willReadFrequently: true });
  const bx = bgC.getContext('2d', { willReadFrequently: true });
  const pxCtx = paintC.getContext('2d');
  const vx = view.getContext('2d');

  let plate = null;          // { data, truth, clean, w, h } for the sample studio
  let src = null;            // current source frame { data, w, h }
  let media = null;          // <img> or <video> for uploads / camera
  let bgMedia = null;
  let stream = null;
  let bgCache = '';
  let last = null;           // { alpha, out, fg, score }
  let recorder = null;

  /* ── layout ── */
  const tabsBar = el('div', { class: 'gs-tabs', role: 'tablist', 'aria-label': 'Workshop steps' });
  const panels = el('div', { class: 'gs-panels' });
  const controls = el('div', { class: 'gs-controls', 'data-memory-ignore': '' }, tabsBar, panels);
  const viewBar = el('div', { class: 'gs-viewbar', role: 'group', 'aria-label': 'View' });
  const wipeInput = el('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 0.5, class: 'gs-wipe', 'aria-label': 'Wipe position between the plate and the composite', hidden: true });
  const caption = el('span', { class: 'gs-caption' });
  const probeEl = el('span', { class: 'gs-probe', 'aria-live': 'off' }, 'Hover image to inspect RGB & alpha');
  const metaBar = el('figcaption', { class: 'gs-meta-bar' }, caption, probeEl);
  const viewer = el('figure', { class: 'gs-viewer', 'data-present': '' }, view, wipeInput, metaBar);
  const meters = el('div', { class: 'gs-meters', 'aria-live': 'polite' });
  const missionsBox = mini ? null : el('div', { class: 'gs-missions' });
  const miniMissionsBox = mini ? el('div', { class: 'gs-missions gs-missions-inline' }) : null;
  const stage = el('div', { class: 'gs-stage' }, viewBar, viewer, meters, missionsBox);
  root.replaceChildren(el('div', { class: 'gs-studio' + (mini ? ' gs-mini' : '') }, stage, controls));

  const VIEWS = [
    ['composite', 'Composite'], ['matte', 'Matte'], ['plate', 'Plate'], ['wipe', 'Wipe'], ['problems', 'Problems'],
  ];
  const viewBtns = VIEWS.map(([id, label]) => el('button', { type: 'button', class: 'gs-chip', 'aria-pressed': String(id === S.view), onclick: () => setView(id) }, label));
  const zoomBtn = el('button', { type: 'button', class: 'gs-chip', 'aria-pressed': 'false', title: 'Zoom 2× into hair, wisps, and shoulder edges', onclick: () => setZoom(!S.zoom) }, '🔍 2× Edge');
  const pickBtn = el('button', { type: 'button', class: 'gs-chip gs-pick', 'aria-pressed': 'false', title: 'Click the screen in the picture to choose the key colour', onclick: () => setPicking(!S.picking) }, '💧 Eyedropper');
  viewBar.append(...viewBtns, zoomBtn, pickBtn);

  function setView(id) {
    S.view = id;
    viewBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(VIEWS[i][0] === id)));
    wipeInput.hidden = id !== 'wipe';
    view.classList.toggle('is-wiping', id === 'wipe' && !S.picking);
    schedule();
  }
  function setZoom(on) {
    S.zoom = !!on;
    zoomBtn.setAttribute('aria-pressed', String(S.zoom));
    schedule();
  }
  function setPicking(on) {
    S.picking = on;
    pickBtn.setAttribute('aria-pressed', String(on));
    view.classList.toggle('is-picking', on);
    view.classList.toggle('is-wiping', S.view === 'wipe' && !on);
    schedule();
  }
  wipeInput.addEventListener('input', () => { S.wipe = +wipeInput.value; schedule(); });

  /* ── control builders ── */
  const sync = [];   // functions that push state back into inputs (after presets / resets)
  function range(label, get, set, { min, max, step, fmt = v => v, help, on = 'key' } = {}) {
    const id = ids();
    const out = el('output', { for: id });
    const input = el('input', { id, type: 'range', min, max, step, value: get() });
    const show = () => { input.value = get(); out.textContent = fmt(+get()); };
    input.addEventListener('input', () => { set(+input.value); out.textContent = fmt(+input.value); changed(on); });
    sync.push(show); show();
    return el('div', { class: 'gs-field' }, el('label', { for: id }, el('span', {}, label), out), input, help ? el('small', {}, help) : null);
  }
  function select(label, options, get, set, { on = 'key', help } = {}) {
    const id = ids();
    const s = el('select', { id }, options.map(([v, t]) => el('option', { value: v }, t)));
    const show = () => { s.value = get(); };
    s.addEventListener('change', () => { set(s.value); changed(on); });
    sync.push(show); show();
    return el('div', { class: 'gs-field' }, el('label', { for: id }, el('span', {}, label)), s, help ? el('small', {}, help) : null);
  }
  function check(label, get, set, { on = 'key', help } = {}) {
    const id = ids();
    const c = el('input', { id, type: 'checkbox' });
    const show = () => { c.checked = !!get(); };
    c.addEventListener('change', () => { set(c.checked); changed(on); });
    sync.push(show); show();
    return el('div', { class: 'gs-field gs-check' }, el('label', { for: id }, c, el('span', {}, label)), help ? el('small', {}, help) : null);
  }
  const btn = (label, onclick, cls = '') => el('button', { type: 'button', class: 'gs-btn ' + cls, onclick }, label);
  const note = text => el('p', { class: 'gs-note' }, text);

  const ft = v => `${v} ft`;
  const p100 = v => `${Math.round(v * 100)}%`;
  const px = v => `${v > 0 ? '+' : ''}${v} px`;
  const st = S.studio;

  /* Step 1: shoot */
  const presetRow = el('div', { class: 'gs-row' }, Object.entries(PRESETS).map(([id, p]) =>
    el('button', { type: 'button', class: 'gs-chip', 'data-preset': id, onclick: () => loadPreset(id) }, p.label)));
  const fileInput = el('input', { type: 'file', accept: 'image/*,video/*', class: 'gs-file', 'aria-label': 'Choose a green-screen photo or video' });
  fileInput.addEventListener('change', () => fileInput.files[0] && useFile(fileInput.files[0]));
  const sourceRow = mini ? null : el('div', { class: 'gs-row', role: 'group', 'aria-label': 'Source' },
    btn('🎬 Sample studio', () => useSample()),
    el('label', { class: 'gs-btn gs-upload' }, '📁 Your photo or video', fileInput),
    btn('📷 Camera', () => useCamera()));
  const studioBox = el('div', { class: 'gs-studio-box' },
    el('p', { class: 'gs-sub' }, 'Load a shoot:'), presetRow,
    select('Screen', [['green', 'Green'], ['blue', 'Blue']], () => st.screen, v => { st.screen = v; S.keyColor = [...C.SCREENS[v]]; }, { on: 'plate' }),
    range('Presenter to screen', () => st.distance, v => { st.distance = v; }, { min: 1, max: 12, step: 1, fmt: ft, on: 'plate', help: 'Closer means more green bounce (spill) and a shadow on the screen.' }),
    range('Screen lighting evenness', () => st.evenness, v => { st.evenness = v; }, { min: 0, max: 1, step: 0.05, fmt: p100, on: 'plate', help: 'Light the screen with its own soft lights, apart from the presenter.' }),
    range('Wrinkles in the cloth', () => st.wrinkles, v => { st.wrinkles = v; }, { min: 0, max: 1, step: 0.05, fmt: p100, on: 'plate' }),
    range('Backlight rim', () => st.backlight, v => { st.backlight = v; }, { min: 0, max: 1, step: 0.05, fmt: p100, on: 'plate', help: 'A rim light behind hair and shoulders counters green spill.' }),
    select('Wardrobe', [['navy', 'Navy flight suit'], ['red', 'Red flight suit'], ['white', 'White flight suit'], ['blue', 'NASA blue suit'], ['green', 'Green suit']], () => st.wardrobe, v => { st.wardrobe = v; }, { on: 'plate' }),
    select('Hair', [['dark', 'Dark'], ['blond', 'Blond']], () => st.hair, v => { st.hair = v; }, { on: 'plate' }),
    range('Motion blur (slow shutter)', () => st.motion, v => { st.motion = v; }, { min: 0, max: 1, step: 0.1, fmt: p100, on: 'plate', help: 'Shoot green screen at 1/100 s or faster so moving edges stay solid.' }),
    check('Recorded as 4:2:0 video', () => st.subsample, v => { st.subsample = v; }, { on: 'plate', help: 'Most phones store colour at half resolution, which makes key edges blocky.' }),
    note('Subject photo: NASA Astronaut Jessica Watkins (NASA / Bill Stafford, Public Domain).'));
  const shoot = [sourceRow, mini ? null : note('The sample studio knows the true outline of the presenter, so the meters can grade your key. Your own photos and the camera key the same way, without the meters.'), studioBox];

  /* Step 2: key */
  const swatch = el('span', { class: 'gs-swatch', 'aria-hidden': 'true' });
  const swatchText = el('span', { class: 'gs-swatch-text' });
  const eye = el('canvas', { class: 'gs-eye', width: 180, height: 180, role: 'img', 'aria-label': 'Keyer\'s eye: every pixel plotted by its colour, with the key circle' });
  const chromaOnly = el('div', {},
    range('Similarity', () => S.key.similarity, v => { S.key.similarity = v; }, { min: 0.05, max: 0.9, step: 0.01, fmt: v => v.toFixed(2), help: 'How far from the key colour still counts as screen. Too low leaves screen; too high eats the subject.' }),
    range('Smoothness', () => S.key.smoothness, v => { S.key.smoothness = v; }, { min: 0, max: 0.6, step: 0.01, fmt: v => v.toFixed(2), help: 'A soft band between screen and subject, for hair and blur.' }));
  const diffOnly = el('div', {},
    range('Gain', () => S.key.gain, v => { S.key.gain = v; }, { min: 0.5, max: 3, step: 0.05, fmt: v => v.toFixed(2), help: 'How hard the screen channel is pushed to transparent.' }),
    range('Balance', () => S.key.balance, v => { S.key.balance = v; }, { min: 0, max: 1, step: 0.05, fmt: v => v.toFixed(2), help: 'Compare green with the darker (0) or brighter (1) of red and blue.' }));
  const keyStep = [
    el('div', { class: 'gs-keycolor' }, swatch, swatchText, btn('💧 Pick', () => { setPicking(true); }), btn('Auto', () => autoKey())),
    select('Keyer', [['chroma', 'Chroma (distance from the key colour)'], ['difference', 'Colour difference (Vlahos)']], () => S.key.method, v => { S.key.method = v; showMethod(); }),
    chromaOnly, diffOnly,
    el('figure', { class: 'gs-eye-fig' }, eye, el('figcaption', {}, 'The keyer\'s eye: each pixel placed by its hue. Inside the circle is keyed away; the dashed ring is the soft edge. Gold dot = hovered pixel.')),
    btn('Reset key', () => { Object.assign(S.key, KEY_DEFAULT); Object.assign(S.clean, CLEAN_DEFAULT); autoKey(true); refresh(); changed('key'); }),
  ];
  function showMethod() { chromaOnly.hidden = S.key.method !== 'chroma'; diffOnly.hidden = S.key.method === 'chroma'; }

  /* Step 3: clean up */
  const cl = S.clean;
  const cleanStep = [
    range('Clip black', () => cl.clipBlack, v => { cl.clipBlack = v; }, { min: 0, max: 0.6, step: 0.01, fmt: v => v.toFixed(2), help: 'Grey haze in the screen area becomes fully transparent.' }),
    range('Clip white', () => cl.clipWhite, v => { cl.clipWhite = v; }, { min: 0.4, max: 1, step: 0.01, fmt: v => v.toFixed(2), help: 'See-through patches in the subject become solid.' }),
    range('Choke', () => cl.choke, v => { cl.choke = v; }, { min: -4, max: 4, step: 1, fmt: px, help: 'Shrink (+) or grow (−) the matte edge by whole pixels.' }),
    range('Feather', () => cl.feather, v => { cl.feather = v; }, { min: 0, max: 6, step: 1, fmt: v => `${v} px`, help: 'Soften the edge so it blends.' }),
    range('Spill suppression', () => cl.spill, v => { cl.spill = v; }, { min: 0, max: 1, step: 0.05, fmt: p100, help: 'Takes the green cast back off skin, hair and clothes.' }),
    select('Spill limit', [['average', 'Average of the other two (standard)'], ['max', 'Brighter of the other two (gentle)'], ['min', 'Darker of the other two (strong)']], () => cl.spillMode, v => { cl.spillMode = v; }),
    mini ? null : el('fieldset', { class: 'gs-garbage' }, el('legend', {}, 'Garbage matte (crop away light stands and screen edges)'),
      range('Left', () => cl.gL, v => { cl.gL = v; }, { min: 0, max: 0.45, step: 0.01, fmt: p100 }),
      range('Right', () => cl.gR, v => { cl.gR = v; }, { min: 0, max: 0.45, step: 0.01, fmt: p100 }),
      range('Top', () => cl.gT, v => { cl.gT = v; }, { min: 0, max: 0.45, step: 0.01, fmt: p100 }),
      range('Bottom', () => cl.gB, v => { cl.gB = v; }, { min: 0, max: 0.45, step: 0.01, fmt: p100 })),
  ];

  /* Step 4: composite */
  const cp = S.comp;
  const bgFile = el('input', { type: 'file', accept: 'image/*,video/*', class: 'gs-file', 'aria-label': 'Choose a background photo or video' });
  bgFile.addEventListener('change', () => bgFile.files[0] && useBgFile(bgFile.files[0]));
  const bgOptions = [...C.BACKGROUNDS.map(b => [b.id, b.label]), ['none', 'Transparent (checkerboard)'], ['upload', 'Your own (upload below)']];
  const compStep = [
    select('Background', mini ? bgOptions.slice(0, -1) : bgOptions, () => cp.bg, v => { cp.bg = v; if (v === 'upload' && !bgMedia) bgFile.click(); }, { on: 'bg' }),
    mini ? null : el('label', { class: 'gs-btn gs-upload' }, '📁 Upload a background', bgFile),
    range('Size', () => cp.scale, v => { cp.scale = v; }, { min: 0.4, max: 1.5, step: 0.01, fmt: p100 }),
    range('Move left / right', () => cp.x, v => { cp.x = v; }, { min: -0.5, max: 0.5, step: 0.01, fmt: v => v.toFixed(2) }),
    mini ? null : range('Move up / down', () => cp.y, v => { cp.y = v; }, { min: -0.3, max: 0.5, step: 0.01, fmt: v => v.toFixed(2) }),
    range('Background blur', () => cp.bgBlur, v => { cp.bgBlur = v; }, { min: 0, max: 12, step: 1, fmt: v => `${v} px`, on: 'bg', help: 'A real lens focused on the presenter blurs what is far behind.' }),
    range('Light wrap', () => cp.lightWrap, v => { cp.lightWrap = v; }, { min: 0, max: 1, step: 0.05, fmt: p100, help: 'Lets the background glow around the edges, so the subject sits in the scene.' }),
    range('Subject brightness', () => cp.exposure, v => { cp.exposure = v; }, { min: -1.5, max: 1.5, step: 0.1, fmt: v => `${v > 0 ? '+' : ''}${v.toFixed(1)} stops` }),
    range('Subject warmth', () => cp.warmth, v => { cp.warmth = v; }, { min: -1, max: 1, step: 0.05, fmt: v => v.toFixed(2), help: 'Match the colour of the light in the new background (sunset warm, night cool).' }),
  ];

  /* Step 5: export */
  const recBtn = btn('⏺ Record video', () => toggleRecord());
  const exportStep = [
    note('Everything stays on this computer: nothing you load or record is uploaded.'),
    el('div', { class: 'gs-row' },
      btn('⬇ Save picture (PNG)', () => download(view, 'green-screen-composite.png')),
      btn('⬇ Save cut-out (transparent PNG)', () => download(fgC, 'green-screen-cutout.png')),
      recBtn),
    note('Record works with the camera or a video: it saves what the Composite view shows, as a WebM file (no sound).'),
    btn('Start over', () => resetAll(), 'gs-quiet'),
  ];

  const miniChallenges = mini ? [
    miniMissionsBox,
    el('p', { class: 'gs-more' }, el('a', { href: 'green-screen-workshop.html' }, 'Open full Green Screen Workshop (camera, upload & export) →')),
  ] : null;

  const STEPS = mini
    ? [['Shoot', shoot], ['Key & clean', [...keyStep, ...cleanStep]], ['Composite', compStep], ['Challenges', miniChallenges]]
    : [['1 Shoot', shoot], ['2 Key', keyStep], ['3 Clean up', cleanStep], ['4 Composite', compStep], ['5 Export', exportStep]];
  const tabBtns = [];
  STEPS.forEach(([label, kids], i) => {
    const tid = ids(), pid = ids();
    const tab = el('button', { type: 'button', role: 'tab', id: tid, 'aria-controls': pid, 'aria-selected': String(i === 0), tabindex: i === 0 ? '0' : '-1', class: 'gs-tab' }, label);
    const panel = el('div', { role: 'tabpanel', id: pid, 'aria-labelledby': tid, class: 'gs-panel', hidden: i !== 0 }, kids);
    tab.addEventListener('click', () => selectTab(i));
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const j = (i + (e.key === 'ArrowRight' ? 1 : STEPS.length - 1)) % STEPS.length;
      selectTab(j); tabBtns[j].focus();
    });
    tabBtns.push(tab); tabsBar.append(tab); panels.append(panel);
  });
  function selectTab(i) {
    tabBtns.forEach((t, j) => {
      t.setAttribute('aria-selected', String(i === j));
      t.tabIndex = i === j ? 0 : -1;
      panels.children[j].hidden = i !== j;
    });
    if (i === 1) drawEye(true);
  }
  if (mini) tabBtns[3].textContent = `Challenges (${MISSIONS.slice(0, 4).filter(m => done.has(m.id)).length}/4)`;

  function refresh() {
    sync.forEach(f => f());
    showMethod();
    swatch.style.background = hex(S.keyColor);
    swatchText.textContent = `Key colour ${hex(S.keyColor)}`;
    presetRow.querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === S.preset && S.source === 'sample')));
    studioBox.classList.toggle('is-off', S.source !== 'sample');
  }

  /* ── sources ── */
  function stopStream() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  function useSample() {
    stopStream();
    S.source = 'sample'; media = null;
    S.keyColor = [...C.SCREENS[st.screen]];
    plate = null;
    changed('plate'); refresh();
  }
  function loadPreset(id) {
    S.preset = id; S.started = id;
    Object.assign(st, PRESETS[id].studio);
    Object.assign(S.key, KEY_DEFAULT);
    Object.assign(S.clean, CLEAN_DEFAULT);
    if (S.source !== 'sample') useSample();
    S.keyColor = [...C.SCREENS[st.screen]];
    refresh(); changed('plate');
  }
  function useFile(file) {
    stopStream();
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const v = el('video', { muted: true, loop: true, playsinline: true });
      v.muted = true;
      v.src = url;
      v.addEventListener('loadeddata', () => { media = v; S.source = 'video'; sizeTo(v.videoWidth, v.videoHeight, 640); v.play(); afterNewSource(); }, { once: true });
    } else {
      const img = new Image();
      img.onload = () => { media = img; S.source = 'image'; sizeTo(img.naturalWidth, img.naturalHeight, 800); afterNewSource(); };
      img.src = url;
    }
  }
  async function useCamera() {
    if (!navigator.mediaDevices?.getUserMedia) { caption.textContent = 'This browser has no camera access.'; return; }
    try {
      stopStream();
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const v = el('video', { muted: true, playsinline: true });
      v.muted = true;
      v.srcObject = stream;
      await v.play();
      media = v; S.source = 'camera';
      sizeTo(v.videoWidth || 1280, v.videoHeight || 720, 640);
      afterNewSource();
    } catch (err) {
      caption.textContent = `The camera did not start (${err.name === 'NotAllowedError' ? 'permission was not given' : err.message}).`;
    }
  }
  function afterNewSource() {
    readSource();
    autoKey(true);
    refresh(); loop();
  }
  function sizeTo(w, h, max) {
    const s = Math.min(1, max / Math.max(w, h));
    setSize(Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)));
  }
  function setSize(w, h) {
    if ([view, work, fgC, layerC, bgC, paintC].every(c => c.width === w && c.height === h)) return;
    for (const c of [view, work, fgC, layerC, bgC, paintC]) { c.width = w; c.height = h; }
    bgCache = '';
  }
  function readSource() {
    if (S.source === 'sample') {
      if (!plate) {
        setSize(640, 360);
        plate = C.makePlate(640, 360, { ...st, subject: loadedSubject });
      }
      src = { data: plate.data, w: plate.w, h: plate.h };
      return;
    }
    if (!media) return;
    wctx.drawImage(media, 0, 0, work.width, work.height);
    src = { data: wctx.getImageData(0, 0, work.width, work.height).data, w: work.width, h: work.height };
  }
  function useBgFile(file) {
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      const v = el('video', { muted: true, loop: true, playsinline: true });
      v.muted = true; v.src = url;
      v.addEventListener('loadeddata', () => { bgMedia = v; v.play(); cp.bg = 'upload'; bgCache = ''; refresh(); loop(); }, { once: true });
    } else {
      const img = new Image();
      img.onload = () => { bgMedia = img; cp.bg = 'upload'; bgCache = ''; refresh(); schedule(); };
      img.src = url;
    }
  }

  function autoKey(quiet) {
    if (!src) readSource();
    const k = src && C.autoKeyColor(src);
    if (k) S.keyColor = k;
    else if (!quiet) caption.textContent = 'Auto could not find a green or blue screen at the edges of the frame. Use the eyedropper.';
    refresh(); schedule();
  }

  /* ── background ── */
  function drawCover(ctx, m, w, h) {
    const mw = m.videoWidth || m.naturalWidth, mh = m.videoHeight || m.naturalHeight;
    const s = Math.max(w / mw, h / mh);
    ctx.drawImage(m, (w - mw * s) / 2, (h - mh * s) / 2, mw * s, mh * s);
  }
  function bgData() {
    const w = bgC.width, h = bgC.height;
    const live = cp.bg === 'upload' && bgMedia?.tagName === 'VIDEO';
    const keyStr = `${cp.bg}|${cp.bgBlur}|${w}x${h}`;
    if (!live && keyStr === bgCache) return bx.getImageData(0, 0, w, h).data;
    bgCache = keyStr;
    bx.save();
    bx.filter = cp.bgBlur ? `blur(${cp.bgBlur}px)` : 'none';
    if (cp.bg === 'none') {
      const sq = Math.max(8, Math.round(h / 24));
      for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) {
        bx.fillStyle = ((x / sq + y / sq) & 1) ? '#c8c8c8' : '#f0f0f0';
        bx.fillRect(x, y, sq, sq);
      }
    } else if (cp.bg === 'upload' && bgMedia) {
      drawCover(bx, bgMedia, w, h);
    } else {
      const id = C.BACKGROUNDS.some(b => b.id === cp.bg) ? cp.bg : 'mountains';
      const tmp = document.createElement('canvas');
      tmp.width = w; tmp.height = h;
      tmp.getContext('2d').putImageData(new ImageData(C.makeBackground(id, w, h), w, h), 0, 0);
      bx.drawImage(tmp, 0, 0);
    }
    bx.restore();
    return bx.getImageData(0, 0, w, h).data;
  }

  /* ── the pipeline ── */
  function process() {
    readSource();
    if (!src) return;
    const { w, h } = src;
    const channel = C.screenChannel(S.keyColor);
    let alpha = C.keyMatte(src, { ...S.key, key: S.keyColor });
    alpha = C.refineMatte(alpha, w, h, {
      clipBlack: cl.clipBlack, clipWhite: cl.clipWhite, choke: cl.choke, feather: cl.feather,
      garbage: (cl.gL || cl.gR || cl.gT || cl.gB) ? { left: cl.gL, right: cl.gR, top: cl.gT, bottom: cl.gB } : null,
    });
    const fg = C.despill(src, { channel, amount: cl.spill, mode: cl.spillMode });
    const score = S.source === 'sample' && plate ? C.scoreKey(alpha, plate.truth, fg, { channel, clean: plate.clean }) : null;
    C.gradeInPlace(fg, { exposure: cp.exposure, warmth: cp.warmth });
    for (let i = 0; i < alpha.length; i++) fg[i * 4 + 3] = alpha[i] * 255;
    fgx.putImageData(new ImageData(fg, w, h), 0, 0);
    lx.clearRect(0, 0, w, h);
    const sw = w * cp.scale, sh = h * cp.scale;
    lx.drawImage(fgC, (w - sw) / 2 + cp.x * w, h - sh + cp.y * h, sw, sh);
    const layer = lx.getImageData(0, 0, w, h).data;
    const out = C.composite(layer, bgData(), w, h, { lightWrap: cp.lightWrap, wrapRadius: Math.max(4, Math.round(w / 90)) });
    last = { alpha, out, fg, score, w, h };
  }

  function zoomRect(w, h) {
    if (!S.zoom) return { x: 0, y: 0, w, h };
    const cw = Math.max(2, Math.round(w / 2)), ch = Math.max(2, Math.round(h / 2));
    if (S.source === 'sample') {
      return { x: C.clamp(Math.round(w * 0.34), 0, w - cw), y: Math.round(h * 0.01), w: cw, h: ch };
    }
    return { x: Math.round((w - cw) / 2), y: Math.round((h - ch) / 2), w: cw, h: ch };
  }

  function paint() {
    if (!last) return;
    const { w, h, alpha, out } = last;
    const showPlate = S.picking || S.view === 'plate';
    const zr = zoomRect(w, h);
    let img;
    if (showPlate) img = new Uint8ClampedArray(src.data);
    else if (S.view === 'matte') {
      img = new Uint8ClampedArray(w * h * 4);
      for (let i = 0; i < alpha.length; i++) { const v = alpha[i] * 255; img[i * 4] = img[i * 4 + 1] = img[i * 4 + 2] = v; img[i * 4 + 3] = 255; }
    } else if (S.view === 'wipe') {
      img = new Uint8ClampedArray(out);
      const cut = S.zoom ? zr.x + Math.round(S.wipe * zr.w) : Math.round(S.wipe * w);
      for (let y = 0; y < h; y++) for (let x = 0; x < cut; x++) {
        const p = (y * w + x) * 4;
        img[p] = src.data[p]; img[p + 1] = src.data[p + 1]; img[p + 2] = src.data[p + 2];
      }
    } else if (S.view === 'problems') {
      img = problemMap(w, h, alpha, out);
    } else img = out;
    if (S.zoom) {
      pxCtx.putImageData(new ImageData(img, w, h), 0, 0);
      vx.save();
      vx.imageSmoothingEnabled = false;
      vx.clearRect(0, 0, w, h);
      vx.drawImage(paintC, zr.x, zr.y, zr.w, zr.h, 0, 0, w, h);
      vx.restore();
    } else {
      vx.putImageData(new ImageData(img, w, h), 0, 0);
    }
    if (S.view === 'wipe' && !showPlate) {
      const x = Math.round(S.wipe * w) + 0.5;
      vx.save();
      vx.strokeStyle = '#fff'; vx.lineWidth = 2;
      vx.beginPath(); vx.moveTo(x, 0); vx.lineTo(x, h); vx.stroke();
      vx.fillStyle = '#fff'; vx.strokeStyle = '#0b121b'; vx.lineWidth = 2;
      vx.beginPath(); vx.arc(x, h / 2, 11, 0, Math.PI * 2); vx.fill(); vx.stroke();
      vx.fillStyle = '#0b121b'; vx.font = 'bold 11px system-ui, sans-serif'; vx.textAlign = 'center'; vx.textBaseline = 'middle';
      vx.fillText('‹›', x, h / 2);
      const pill = (txt, px0, align) => {
        vx.font = '700 10px system-ui, sans-serif';
        const tw = vx.measureText(txt).width + 12;
        const bx0 = align === 'left' ? px0 : px0 - tw;
        vx.fillStyle = 'rgba(8, 11, 16, 0.78)';
        vx.fillRect(bx0, 10, tw, 18);
        vx.fillStyle = '#f4efe4';
        vx.textAlign = 'left'; vx.textBaseline = 'middle';
        vx.fillText(txt, bx0 + 6, 19);
      };
      if (S.wipe > 0.14) pill('PLATE', 10, 'left');
      if (S.wipe < 0.86) pill('COMPOSITE', w - 10, 'right');
      vx.restore();
    }
    if (showPlate && (cl.gL || cl.gR || cl.gT || cl.gB)) {
      vx.save(); vx.setLineDash([8, 6]); vx.strokeStyle = '#ff2fd0'; vx.lineWidth = 2;
      const sx0 = ((cl.gL * w) - zr.x) * (w / zr.w);
      const sy0 = ((cl.gT * h) - zr.y) * (h / zr.h);
      const sw0 = ((1 - cl.gL - cl.gR) * w) * (w / zr.w);
      const sh0 = ((1 - cl.gT - cl.gB) * h) * (h / zr.h);
      vx.strokeRect(sx0, sy0, sw0, sh0);
      vx.restore();
    }
    if (S.zoom) {
      vx.save();
      vx.fillStyle = 'rgba(8, 11, 16, 0.82)';
      vx.fillRect(10, S.view === 'wipe' && !showPlate ? 34 : 10, 102, 20);
      vx.strokeStyle = 'rgba(240, 180, 72, 0.55)';
      vx.lineWidth = 1;
      vx.strokeRect(10.5, (S.view === 'wipe' && !showPlate ? 34.5 : 10.5), 101, 19);
      vx.fillStyle = '#f0b448';
      vx.font = '700 10px system-ui, sans-serif';
      vx.textBaseline = 'middle';
      vx.fillText('2× EDGE LOUPE', 17, (S.view === 'wipe' && !showPlate ? 44 : 20));
      vx.restore();
    }
    caption.textContent = describe();
    view.setAttribute('aria-label', describe());
    renderProbe();
    drawMeters();
  }

  function problemMap(w, h, alpha, out) {
    const img = new Uint8ClampedArray(w * h * 4);
    const truth = S.source === 'sample' && plate ? plate.truth : null;
    const ci = C.screenChannel(S.keyColor) === 'b' ? 2 : 1, oi = ci === 1 ? 2 : 1;
    const fg = last.fg;
    for (let i = 0; i < alpha.length; i++) {
      const p = i * 4, a = alpha[i];
      const g = (out[p] + out[p + 1] + out[p + 2]) / 3 * 0.35;
      let c = [g, g, g];
      if (truth) {
        const t = truth[i];
        if (t > 0.98 && a < 0.9) c = [255, 40, 40];                 // hole
        else if (t < 0.02 && a > 0.1) c = [0, 220, 255];             // screen left behind
        else if (t > 0.5 && a > 0.5) {
          let ex = fg[p + ci] - (fg[p] + fg[p + oi]) / 2;
          ex -= Math.max(0, plate.clean[i * 3 + ci] - (plate.clean[i * 3] + plate.clean[i * 3 + oi]) / 2);
          if (ex > 14) c = [255, 220, 0];                             // fringe
        }
      } else if (a > 0.02 && a < 0.98) c = [255, 140, 0];             // in-between alpha
      img[p] = c[0]; img[p + 1] = c[1]; img[p + 2] = c[2]; img[p + 3] = 255;
    }
    return img;
  }

  function describe() {
    if (S.picking) return 'Eyedropper: click the screen in the picture to set the key colour.';
    const v = {
      composite: 'Composite: the keyed subject over the new background.',
      matte: 'Matte: white is kept, black is keyed away, grey is partly see-through.',
      plate: 'Plate: the original shot, before keying.',
      wipe: 'Wipe: the original plate on the left, the composite on the right. Drag the slider under the picture.',
      problems: S.source === 'sample' ? 'Problems: red = holes in the subject, cyan = screen left behind, yellow = green fringe.' : 'Problems: orange marks pixels that are partly see-through (edges, hair, and anything the key is unsure about).',
    };
    return v[S.view];
  }

  function renderProbe() {
    if (!S.probe || !src || !last) {
      probeEl.textContent = 'Hover image to inspect RGB & alpha';
      return;
    }
    const { x, y } = S.probe;
    if (x < 0 || x >= src.w || y < 0 || y >= src.h) return;
    const p = (y * src.w + x) * 4;
    const r = src.data[p], g = src.data[p + 1], b = src.data[p + 2];
    const [, cb, cr] = C.toYCbCr(r, g, b);
    const a = last.alpha[y * src.w + x] ?? 1;
    const zone = a < 0.05 ? 'screen' : a > 0.95 ? 'subject' : 'edge';
    S.probe.cb = cb; S.probe.cr = cr;
    probeEl.textContent = `(${x},${y}) RGB ${r},${g},${b} · Cb ${Math.round(cb)} Cr ${Math.round(cr)} · α ${a.toFixed(2)} (${zone})`;
  }

  function drawMeters() {
    const s = last?.score;
    const doneCount = (mini ? MISSIONS.slice(0, 4) : MISSIONS).filter(m => done.has(m.id)).length;
    const totalCount = mini ? 4 : MISSIONS.length;
    if (!s) {
      meters.replaceChildren(el('p', { class: 'gs-note' }, 'Meters grade the sample studio, which knows the presenter\'s true outline. For your own footage, check the Matte and Problems views.'));
      root.dispatchEvent(new CustomEvent('chroma-status', { bubbles: true, detail: { clean: null, score: null, doneCount, totalCount } }));
      return;
    }
    const row = (label, v, limit, tip) => {
      const ok = v <= limit;
      const fill = Math.min(1, v / (limit * 4));
      return el('div', { class: 'gs-meter' + (ok ? ' is-ok' : ' is-bad'), title: tip },
        el('div', { class: 'gs-meter-top' },
          el('span', { class: 'gs-meter-label' }, label),
          el('span', { class: 'gs-meter-val' }, `${pct(v)} ${ok ? '✓' : '✗'}`)),
        el('span', { class: 'gs-meter-bar', 'aria-hidden': 'true' }, el('span', { style: `width:${(fill * 100).toFixed(1)}%` }), el('i', { style: 'left:25%' })));
    };
    const clean = C.isClean(s);
    meters.replaceChildren(
      el('div', { class: 'gs-meter-grid' },
        row('Holes in subject', s.holes, C.CLEAN.holes, 'Solid parts of the presenter the key made see-through. Under 1% passes.'),
        row('Screen leftover', s.leftovers, C.CLEAN.leftovers, 'Screen pixels that did not key away. Under 0.5% passes.'),
        row('Green fringe', s.fringe, C.CLEAN.fringe, 'Subject pixels still tinted by the screen. Under 2% passes.')),
      el('p', { class: 'gs-verdict ' + (clean ? 'is-ok' : 'is-bad') }, clean ? `Clean key ✓  (matte ${(s.accuracy * 100).toFixed(1)}% accurate)` : 'Not clean yet: check Problems view or tune Shoot / Key controls.'));
    if (clean) checkMissions();
    const updatedDone = (mini ? MISSIONS.slice(0, 4) : MISSIONS).filter(m => done.has(m.id)).length;
    root.dispatchEvent(new CustomEvent('chroma-status', { bubbles: true, detail: { clean, score: s, doneCount: updatedDone, totalCount } }));
  }

  function checkMissions() {
    let changedAny = false;
    for (const m of MISSIONS) {
      if (done.has(m.id) || S.source !== 'sample') continue;
      if (m.check(S)) { done.add(m.id); changedAny = true; }
    }
    if (changedAny) { saveDone(done); drawMissions(); }
  }
  function drawMissions() {
    const list = mini ? MISSIONS.slice(0, 4) : MISSIONS;
    const count = list.filter(m => done.has(m.id)).length;
    if (mini && tabBtns[3]) tabBtns[3].textContent = `Challenges (${count}/${list.length})`;
    const box = mini ? miniMissionsBox : missionsBox;
    if (!box) return;
    box.replaceChildren(
      el('h3', {}, `Challenges · ${count} of ${list.length} solved`),
      el('ol', {}, list.map(m => el('li', { class: done.has(m.id) ? 'is-done' : '' },
        el('button', { type: 'button', class: 'gs-mission', onclick: () => { loadPreset(m.preset); selectTab(0); } },
          el('strong', {}, (done.has(m.id) ? '✓ ' : '') + m.title), el('small', {}, m.hint))))));
  }

  /* ── keyer's eye ── */
  let eyeAt = 0;
  function drawEye(force) {
    if (!src || eye.offsetParent === null) return;
    const now = performance.now();
    if (!force && now - eyeAt < 250) return;
    eyeAt = now;
    const size = 90, bins = C.chromaHistogram(src, size, Math.max(1, Math.round(src.w / 220)));
    const ctx = eye.getContext('2d');
    const img = ctx.createImageData(size, size);
    let max = 1;
    for (const b of bins) if (b > max) max = b;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x, b = bins[i], p = i * 4;
      const cb = (x / size) * 256 - 128, cr = 128 - (y / size) * 256;
      const [r, g, bl] = C.fromYCbCr(128, cb, cr);
      const t = b ? 0.25 + 0.75 * Math.log(1 + b) / Math.log(1 + max) : 0;
      img.data[p] = 18 + (r - 18) * t; img.data[p + 1] = 18 + (g - 18) * t; img.data[p + 2] = 22 + (bl - 22) * t; img.data[p + 3] = 255;
    }
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = size;
    tmp.getContext('2d').putImageData(img, 0, 0);
    const W = eye.width;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, W, W);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, W); ctx.moveTo(0, W / 2); ctx.lineTo(W, W / 2); ctx.stroke();
    if (S.key.method === 'chroma') {
      const [, kcb, kcr] = C.toYCbCr(...S.keyColor);
      const kmag = Math.max(6, Math.hypot(kcb, kcr));
      const kx = ((kcb + 128) / 256) * W, ky = ((128 - kcr) / 256) * W;
      const r1 = (S.key.similarity * kmag / 256) * W, r2 = ((S.key.similarity + S.key.smoothness) * kmag / 256) * W;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(kx, ky, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(kx, ky, r2, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx, ky, 3, 0, Math.PI * 2); ctx.fill();
    }
    if (S.probe && Number.isFinite(S.probe.cb)) {
      const px0 = ((S.probe.cb + 128) / 256) * W, py0 = ((128 - S.probe.cr) / 256) * W;
      ctx.strokeStyle = '#080b10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px0, py0, 4.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f0b448';
      ctx.beginPath(); ctx.arc(px0, py0, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('blue →', W - 44, W / 2 - 4);
    ctx.fillText('↑ red', W / 2 + 4, 12);
  }

  /* ── scheduling ── */
  let queued = false, plateTimer = 0;
  const raf = cb => (window.SimKit?.frame ? window.SimKit.frame(view, cb) : requestAnimationFrame(cb));
  function schedule() {
    if (queued) return;
    queued = true;
    raf(() => { queued = false; process(); paint(); drawEye(); });
  }
  function changed(level) {
    if (level === 'plate') {
      if (S.source !== 'sample') return refresh();
      clearTimeout(plateTimer);
      plateTimer = setTimeout(() => { plate = null; schedule(); }, 60);
      refresh();
      return;
    }
    if (level === 'bg') bgCache = '';
    schedule();
  }
  let looping = false;
  function isLive() {
    return S.source === 'video' || S.source === 'camera' || (cp.bg === 'upload' && bgMedia?.tagName === 'VIDEO');
  }
  function loop() {
    if (looping) return;
    looping = true;
    const tick = () => {
      if (!isLive() || !root.isConnected) { looping = false; return; }
      process(); paint(); drawEye();
      raf(tick);
    };
    raf(tick);
  }

  /* ── picking, wipe drag & pixel probe ── */
  function canvasToSource(clientX, clientY) {
    const r = view.getBoundingClientRect();
    if (!r.width || !r.height || !src) return null;
    const nx = C.clamp((clientX - r.left) / r.width, 0, 0.9999);
    const ny = C.clamp((clientY - r.top) / r.height, 0, 0.9999);
    const zr = zoomRect(src.w, src.h);
    return {
      x: Math.min(src.w - 1, Math.max(0, Math.floor(zr.x + nx * zr.w))),
      y: Math.min(src.h - 1, Math.max(0, Math.floor(zr.y + ny * zr.h))),
      nx,
    };
  }
  let draggingWipe = false, probeAt = 0;
  function updateWipeFromPointer(e) {
    const r = view.getBoundingClientRect();
    if (!r.width) return;
    S.wipe = C.clamp((e.clientX - r.left) / r.width, 0, 1);
    wipeInput.value = S.wipe.toFixed(2);
    schedule();
  }
  view.addEventListener('pointerdown', e => {
    if (S.view === 'wipe' && !S.picking) {
      draggingWipe = true;
      view.setPointerCapture?.(e.pointerId);
      updateWipeFromPointer(e);
    }
  });
  view.addEventListener('pointermove', e => {
    if (draggingWipe) updateWipeFromPointer(e);
    const pos = canvasToSource(e.clientX, e.clientY);
    if (!pos) return;
    S.probe = { x: pos.x, y: pos.y, cb: NaN, cr: NaN };
    renderProbe();
    const now = performance.now();
    if (now - probeAt > 65) {
      probeAt = now;
      drawEye(true);
    }
  });
  const endWipe = () => { draggingWipe = false; };
  view.addEventListener('pointerup', endWipe);
  view.addEventListener('pointercancel', endWipe);
  view.addEventListener('pointerleave', () => {
    S.probe = null;
    renderProbe();
    drawEye(true);
  });
  view.addEventListener('click', e => {
    if (!S.picking || !src) return;
    const pos = canvasToSource(e.clientX, e.clientY);
    if (!pos) return;
    S.keyColor = C.sampleColor(src, pos.x, pos.y, 3);
    setPicking(false);
    refresh(); drawEye(true);
  });

  /* ── export ── */
  function download(canvas, name) {
    canvas.toBlob(blob => {
      if (!blob) return;
      const a = el('a', { href: URL.createObjectURL(blob), download: name });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }
  function toggleRecord() {
    if (recorder) { recorder.stop(); return; }
    if (!isLive()) { caption.textContent = 'Load a video or start the camera first: a still picture has nothing to record. Use Save picture instead.'; return; }
    if (!window.MediaRecorder || !view.captureStream) { caption.textContent = 'This browser cannot record a canvas.'; return; }
    const chunks = [];
    const type = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    recorder = new MediaRecorder(view.captureStream(30), type ? { mimeType: type } : {});
    recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
      const a = el('a', { href: URL.createObjectURL(blob), download: blob.type.includes('mp4') ? 'green-screen.mp4' : 'green-screen.webm' });
      document.body.append(a); a.click(); a.remove();
      recorder = null; recBtn.textContent = '⏺ Record video'; recBtn.classList.remove('is-rec');
    };
    recorder.start(250);
    recBtn.textContent = '⏹ Stop and save'; recBtn.classList.add('is-rec');
  }

  function resetAll() {
    Object.assign(S.key, KEY_DEFAULT); Object.assign(S.clean, CLEAN_DEFAULT); Object.assign(S.comp, COMP_DEFAULT);
    loadPreset('news');
    if (S.source !== 'sample') useSample();
  }

  /* ── external lesson bridge ── */
  root.addEventListener('chroma-apply', e => {
    const d = e.detail || {};
    if (d.preset && PRESETS[d.preset]) {
      S.preset = d.preset; S.started = d.preset;
      Object.assign(st, PRESETS[d.preset].studio);
      Object.assign(S.key, KEY_DEFAULT);
      Object.assign(S.clean, CLEAN_DEFAULT);
      if (S.source !== 'sample') { stopStream(); S.source = 'sample'; media = null; }
      S.keyColor = [...C.SCREENS[st.screen]];
    }
    if (d.studio) {
      Object.assign(st, d.studio);
      if (S.source !== 'sample') { stopStream(); S.source = 'sample'; media = null; }
      S.keyColor = [...C.SCREENS[st.screen]];
    }
    if (d.key) Object.assign(S.key, d.key);
    if (d.clean) Object.assign(S.clean, d.clean);
    if (d.comp) { Object.assign(S.comp, d.comp); bgCache = ''; }
    if (typeof d.zoom === 'boolean') {
      S.zoom = d.zoom;
      zoomBtn.setAttribute('aria-pressed', String(S.zoom));
    }
    if (d.view) {
      S.view = d.view;
      viewBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(VIEWS[i][0] === d.view)));
      wipeInput.hidden = d.view !== 'wipe';
      view.classList.toggle('is-wiping', d.view === 'wipe' && !S.picking);
    }
    if (typeof d.tab === 'number' && tabBtns[d.tab]) selectTab(d.tab);
    plate = null;
    if (d.autoKey) { readSource(); const k = src && C.autoKeyColor(src); if (k) S.keyColor = k; }
    refresh();
    process(); paint(); drawEye(true);
  });

  document.addEventListener('creation-app-resize', () => schedule());
  drawMissions();
  showMethod();
  refresh();
  schedule();
  if (!loadedSubject) {
    subjectPromise.then(sub => {
      if (!sub || !root.isConnected) return;
      if (S.source === 'sample') { plate = null; schedule(); drawEye(true); }
    });
  }
}

function boot() {
  document.querySelectorAll('[data-chroma-studio]').forEach(root => {
    if (root.dataset.chromaReady) return;
    root.dataset.chromaReady = '1';
    mount(root);
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

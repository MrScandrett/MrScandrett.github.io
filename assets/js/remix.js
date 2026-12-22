const $ = id => document.getElementById(id);
const frame = document.querySelector('iframe');
const panel = document.querySelector('fieldset');
const picker = document.querySelector('dialog');
const message = text => { $('status').textContent = text; };
const pages = new Map();
const starter = '/lessons/earth-science/sun-moon-and-stars.html';
let path, key, doc, selected, elements, originals, loading = 0;
let state = {}, past = [], future = [], comparing = false, typing = false;

function pagePath(input) {
  try {
    const url = new URL(input, location.origin);
    if (url.origin !== location.origin || url.protocol !== location.protocol) return;
    let file = url.pathname;
    if (file.endsWith('/')) file += 'index.html';
    if (/^\/(?:[\w.-]+|(?:lessons|apps|tutorial|projects|vr)\/[\w./%-]+)\.html$/i.test(file)
        && !/^\/(OSeditor|remix)\.html$/i.test(file) && !/%(?!20)/i.test(file)) return file;
  } catch {}
}
function addPage(url, title) {
  const file = pagePath(url);
  if (file) pages.set(file, title);
}
for (const name of 'index about ai-studio-galaxy applications bible browse class-downloads code-bridge comics-reader creative-portfolio fish-upload forge game-studio library listen login music-lab paths practice-room print-prep project quizzes reader recipe-book showcase steam-lessons student-fishtank students updates video-library vr watch workbench'.split(' ')) {
  addPage(name + '.html', name === 'index' ? 'Home' : name.replaceAll('-', ' ').replace(/\b\w/g, c => c.toUpperCase()));
}
async function catalog() {
  await Promise.allSettled(['data/lessons.json','apps/manifest.json'].map(async url => {
    const data = await (await fetch(url)).json();
    for (const entry of data.lessons || data) {
      addPage(entry.url, entry.title ? entry.title + ' · ' + entry.primaryModule : entry.name + ' · Showcase');
    }
  }));
  if (picker.open) results();
}
function results() {
  const query = $('search').value.trim().toLowerCase();
  const list = $('results');
  list.replaceChildren();
  const matches = [...pages].filter(([url,title]) => (title + ' ' + url).toLowerCase().includes(query));
  const direct = query && pagePath($('search').value.trim());
  if (direct && !pages.has(direct)) matches.unshift([direct,direct]);
  for (const [file,title] of matches) {
    const button = document.createElement('button');
    button.textContent = title;
    button.onclick = () => { picker.close(); openPage(file); };
    list.append(button);
  }
  if (!matches.length) list.textContent = 'Try another word or paste a page URL from this site.';
}
$('choose').onclick = () => { $('search').value = ''; results(); picker.showModal(); };
$('search').oninput = results;
$('search').onkeydown = event => {
  if (event.key === 'Enter') $('results').firstElementChild?.click();
};
$('random').onclick = () => {
  const choices = [...pages.keys()].filter(file => file !== path);
  openPage(choices[Math.floor(Math.random()*choices.length)]);
};

// The downloaded copy keeps the same restrictive content policy as the preview.
function snapshot(html,file) {
  const copy = new DOMParser().parseFromString(html,'text/html');
  copy.querySelectorAll('script,base,meta[http-equiv],iframe,frame,object,embed,portal,template,link:not([rel="stylesheet"]),animate,set,animateTransform').forEach(node => node.remove());
  for (const node of copy.querySelectorAll('*')) {
    for (const attr of [...node.attributes]) {
      if (/^(on|action$|formaction$|srcdoc$|target$|autofocus$|contenteditable$)/i.test(attr.name)
          || (attr.localName === 'href' && !node.matches('link') && !attr.value.startsWith('#'))) {
        node.removeAttributeNode(attr);
      }
    }
  }
  const base = copy.createElement('base');
  base.href = location.origin + file;
  const policy = copy.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content = "default-src 'none'; style-src https: http: 'unsafe-inline'; img-src https: http: data:; font-src https: http: data:; form-action 'none'";
  copy.head.prepend(policy,base);
  return '<!doctype html>' + copy.documentElement.outerHTML;
}

async function openPage(file) {
  const request = ++loading;
  message('Making a copy…');
  try {
    const response = await fetch(file);
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw Error();
    const html = await response.text();
    if (request !== loading) return;
    panel.disabled = true;
    for (const id of ['undo','redo','reset','compare','save']) $(id).disabled = true;
    frame.onload = () => {
      frame.onload = null;
      path = file;
      doc = frame.contentDocument;
      history.replaceState(null,'','?page=' + encodeURIComponent(path));
      $('title').textContent = doc.title || pages.get(file) || file;
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
        $('teacher').hidden = false;
        $('teacher').href = 'OSeditor.html?teacher&page=' + encodeURIComponent(path);
      }
      setup();
    };
    frame.srcdoc = snapshot(html,file);
  } catch {
    if (request === loading) message('Could not load that page. Choose another from Browse pages.');
  }
}

function setup() {
  const style = doc.createElement('style');
  style.id = 'remix-guides';
  style.textContent = '[data-pick]{cursor:pointer!important} [data-pick]:hover,[data-chosen]{outline:3px dashed #9750ff!important;outline-offset:2px} *{animation:none!important;transition:none!important}';
  doc.head.append(style);
  // Wrap direct text in mixed headings so changing it preserves icons and emphasis.
  for (const parent of doc.querySelectorAll('h1,h2,h3,h4,p,li,a,button,label')) {
    if (!parent.children.length) continue;
    for (const child of [...parent.childNodes]) {
      if (child.nodeType !== 3 || !child.textContent.trim()) continue;
      const span = doc.createElement('span');
      child.replaceWith(span);
      span.append(child);
    }
  }
  const note = doc.createElement('p');
  note.style.cssText = 'padding:16px;background:#ffe294;color:#231e39;font:bold 22px system-ui;text-align:center;margin:8px;position:relative;z-index:5';
  (doc.querySelector('main') || doc.body).prepend(note);
  elements = [note,...doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,span,b,strong,em,small,a,button,summary,label,figcaption,td,th,blockquote,div,section,img,canvas,svg,input')].filter(el =>
    el === note || el.matches('img,canvas,svg,input') || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  originals = elements.map((el,i) => {
    el.dataset.pick = i;
    return {style:el.getAttribute('style'), text:el.textContent};
  });
  $('items').replaceChildren(...elements.map((el,i) => new Option(i ? (el.textContent.trim() || el.alt || el.localName).slice(0,65) : 'My note', i)));
  // A changed source page should never receive another version's edits by position.
  let hash = 0;
  for (const ch of JSON.stringify(originals)) hash = (Math.imul(hash,31)+ch.charCodeAt(0))|0;
  key = 'page-remix:' + path + ':' + hash;
  state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  past = []; future = []; comparing = false;
  doc.addEventListener('click', event => {
    event.preventDefault();
    const item = event.target.closest('[data-pick]');
    if (item && !comparing) select(Number(item.dataset.pick));
  },true);
  doc.addEventListener('submit', event => event.preventDefault());
  $('save').disabled = $('compare').disabled = false;
  const first = elements.findIndex(el => el.matches('h1,h2') && el.getClientRects().length);
  selected = first > 0 ? first : elements.length > 1 ? 1 : 0;
  render();
  message(Object.keys(state).length ? 'Restored your draft on this browser.' : 'Try rewriting a heading or adding a note.');
}

function select(i,scroll=false) {
  typing = false;
  selected = i;
  doc.querySelector('[data-chosen]')?.removeAttribute('data-chosen');
  const el = elements[i];
  if (!comparing) el.dataset.chosen = '';
  $('items').value = i;
  $('words').disabled = !!el.children.length || el.matches('img,input,svg,canvas');
  $('words').value = $('words').disabled ? '' : el.textContent;
  $('words').placeholder = $('words').disabled ? 'Pick individual words to edit text.' : 'Type here…';
  for (const id of ['bold','small','large']) $(id).disabled = el.matches('img,input,svg,canvas');
  if (scroll) el.scrollIntoView({block:'center'});
}
function render() {
  elements.forEach((el,i) => {
    const change = comparing ? null : state[i];
    const css = change?.style ?? originals[i].style;
    if (css === null) el.removeAttribute('style');
    else el.setAttribute('style',css);
    if (!el.children.length && !el.matches('img,input,svg,canvas')) el.textContent = change?.text ?? originals[i].text;
  });
  elements[0].hidden = comparing || !state[0];
  panel.disabled = comparing;
  $('compare').textContent = comparing ? 'Back to remix' : 'See original';
  $('compare').setAttribute('aria-pressed',comparing);
  select(selected);
  buttons();
}
function buttons() {
  $('undo').disabled = comparing || !past.length;
  $('redo').disabled = comparing || !future.length;
  $('reset').disabled = comparing || !Object.keys(state).length;
}
function persist() {
  buttons();
  try {
    localStorage.setItem(key,JSON.stringify(state));
    message('Draft saved in this browser.');
  } catch { message('Browser storage unavailable. Download your copy to keep it.'); }
}
function edit(styles={},text) {
  if (comparing) return;
  if (!typing || text === undefined) {
    past.push(state);
    if (past.length > 80) past.shift();
  }
  typing = text !== undefined;
  future = [];
  const el = elements[selected];
  if (!selected) el.hidden = false;
  if (typing) el.textContent = text;
  for (const [property,value] of Object.entries(styles)) el.style.setProperty(property,value,'important');
  state = {...state,[selected]:{style:el.getAttribute('style'),text:el.textContent}};
  persist();
}
$('items').onchange = () => select(Number($('items').value),true);
$('words').oninput = () => edit({},$('words').value);
$('words').onblur = () => { typing = false; };
$('ink').onchange = () => edit({color:$('ink').value});
$('fill').onchange = () => edit({background:$('fill').value});
for (const button of $('pairs').children) {
  const colors = {background:button.dataset.bg,color:button.dataset.ink};
  Object.assign(button.style,colors);
  button.onclick = () => edit({...colors,padding:'6px'});
}
const computed = () => frame.contentWindow.getComputedStyle(elements[selected]);
$('bold').onclick = () => edit({'font-weight':Number(computed().fontWeight)>=700?'400':'800'});
for (const [id,delta] of [['small',-3],['large',3]]) {
  $(id).onclick = () => edit({'font-size':Math.max(10,Math.min(150,parseFloat(computed().fontSize)+delta))+'px'});
}
$('tilt').onclick = () => edit({rotate:computed().rotate === '-5deg'?'5deg':'-5deg',display:'inline-block'});
$('round').onclick = () => edit({'border-radius':'28px',padding:'12px'});
$('note').onclick = () => {
  select(0);
  if (!state[0]) edit({},'My big idea!');
  select(0,true);
  $('words').focus();
  $('words').select();
};
$('undo').onclick = () => { future.push(state); state = past.pop(); render(); persist(); };
$('redo').onclick = () => { past.push(state); state = future.pop(); render(); persist(); };
$('reset').onclick = () => { past.push(state); future = []; state = {}; render(); persist(); };
$('compare').onclick = () => { comparing = !comparing; render(); $('save').disabled = comparing; };
$('save').onclick = () => {
  const copy = doc.documentElement.cloneNode(true);
  if (!state[0]) copy.querySelector('[data-pick="0"]').remove();
  copy.querySelector('#remix-guides').remove();
  copy.querySelectorAll('[data-pick]').forEach(el => { delete el.dataset.pick; delete el.dataset.chosen; });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['<!doctype html>',copy.outerHTML],{type:'text/html'}));
  link.download = 'remix-' + path.split('/').pop();
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
};
catalog();
const requested = new URLSearchParams(location.search).get('page');
openPage(requested && pagePath(requested) || starter);

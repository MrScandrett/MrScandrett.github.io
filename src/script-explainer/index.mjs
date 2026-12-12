import {dataHints} from './data.mjs';
import {pythonHints} from './python.mjs';

import {programmingHints} from './programming.mjs';
import {cssHints,htmlHints} from './web.mjs';
import {movementHints,motionDemo} from './motion.mjs';

const key = 'classroom.codeHints';
const selector = '[data-explain][data-language]';
const info = new WeakMap();
const card = document.createElement('aside');
card.id = 'syntax-tip';
card.setAttribute('role','dialog');
card.setAttribute('aria-label','Code hint');
card.hidden = true;
let enabled = true, timer, active, pinned, highlighted = [];
try { enabled = localStorage.getItem(key) !== 'off'; } catch {}

function close(restore=false) {
  clearTimeout(timer);
  const previous = active;
  active = pinned = null;
  card.hidden = true;
  previous?.removeAttribute('aria-describedby');
  for (const el of highlighted) el.classList.remove('syntax-related');
  highlighted = [];
  if (restore && previous?.isConnected) {
    info.get(previous).group.forEach(el=>el.tabIndex=el===previous?0:-1);
    previous.focus({preventScroll:true});
  }
}

function position() {
  if (!active) return;
  const box = active.getBoundingClientRect();
  const {offsetWidth:w,offsetHeight:h} = card;
  card.style.left = Math.max(8,Math.min(box.left,innerWidth-w-8))+'px';
  card.style.top = Math.max(8,innerWidth<600 ? innerHeight-h-8 :
    box.bottom+h+14<innerHeight ? box.bottom+6 : box.top-h-6)+'px';
}

function show(token,pin=false) {
  if (!enabled || !token.isConnected || (pinned && !pin)) return;
  close();
  active = token;
  pinned = pin;
  const {word,note,change,related,group,start,motion} = info.get(token);
  const title = document.createElement('strong');
  title.textContent = word;
  const demo = document.createElement('div');
  demo.textContent = note[1] || '';
  const dismiss = document.createElement('button');
  dismiss.textContent = 'Close';
  dismiss.onclick = () => close(true);
  card.replaceChildren(dismiss,title,note[0],demo);
  if (motion) {
    const toggle = document.createElement('button');
    toggle.textContent = 'What changes?';
    toggle.onclick = () => {
      pinned = true;
      toggle.remove();
      motionDemo(demo,motion,position);
      demo.querySelector('button').focus({preventScroll:true});
      position();
    };
    card.append(toggle);
  } else if (change) {
    const toggle = document.createElement('button');
    toggle.textContent = 'What changes?';
    toggle.onclick = () => {
      pinned = true;
      const changed = toggle.textContent === 'What changes?';
      demo.textContent = changed ? change : note[1];
      toggle.textContent = changed ? 'Original example' : 'What changes?';
      position();
    };
    card.append(toggle);
  }
  for (const el of group) {
    const other = info.get(el);
    if (el!==token && (related ? other.start>=related[0] && other.start<related[1] :
      other.word===word || (word===':' && Math.abs(other.start-start)<=2))) {
      el.classList.add('syntax-related');
      highlighted.push(el);
    }
  }
  (document.fullscreenElement || token.closest('.creation-app-expanded') || document.body).append(card);
  card.hidden = false;
  card.scrollTop = 0;
  token.setAttribute('aria-describedby',card.id);
  position();
}

function destroy(node) {
  if (node.contains(active)) close();
  node.querySelectorAll('.syntax-token').forEach(el=>el.replaceWith(el.textContent));
  node.normalize();
}
function mount(node,options={}) {
  if (node.closest('[data-no-explain],[data-formula],[contenteditable],[role=log],button,a') ||
      node.querySelector('input,button,textarea,[data-no-explain]')) return;
  destroy(node);
  const language = options.language || node.dataset.language;
  const rows = node.hasAttribute('data-code-rows') ? [...node.children] : null;
  const source = rows ? rows.map(row=>row.textContent).join('\n') : node.textContent;
  const hints = options.model ? dataHints(source,options) :
    language==='python' ? pythonHints(source) :
    language==='html' ? htmlHints(source) :
    language==='css' ? cssHints(source) :
    ['js','arduino'].includes(language) ? programmingHints(source,language) : new Map();
  if (language==='js' || language==='python') movementHints(source,hints);
  for (const [offset,hint] of Object.entries(options.notes || {})) {
    if (hint.word && source.startsWith(hint.word,+offset)) hints.set(+offset,hint);
  }
  // Retain the lesson's syntax spans and original whitespace.

  const group = [];
  const entries = [...hints].sort(([a],[b])=>a-b);
  let offset=0, index=0, text;
  const nodes = [];
  for (const row of rows || [node]) {
    const walker = document.createTreeWalker(row,NodeFilter.SHOW_TEXT);
    while ((text=walker.nextNode())) nodes.push(text);
    if (rows) nodes.push(null);
  }
  for (const text of nodes) {
    if (!text) { offset++; continue; }
    const end = offset+text.length;
    const parts = [];
    while (index<entries.length && entries[index][0]<end) parts.push(entries[index++]);
    for (const [start,hint] of parts.reverse()) {
      if (start<offset || start+hint.word.length>end) continue;
      const part = text.splitText(start-offset);
      part.splitText(hint.word.length);
      const token = document.createElement('span');
      token.className = 'syntax-token';
      token.setAttribute('role',enabled?'button':'presentation');
      token.tabIndex = -1;
      part.replaceWith(token);
      token.append(part);
      info.set(token,{...hint,start,group});
      group.push(token);
    }
    offset=end;
  }
  group.sort((a,b)=>info.get(a).start-info.get(b).start);
  if (enabled && group.length) group[0].tabIndex=0;
}

function preference(on) {
  close();
  enabled = on;
  document.documentElement.classList.toggle('code-hints-off',!on);
  document.querySelectorAll('[data-code-hints]').forEach(button=>{
    button.textContent = 'Code hints '+(on?'on':'off');
    button.setAttribute('aria-pressed',String(on));
  });
  document.querySelectorAll('.syntax-token').forEach(token=>{
    token.tabIndex = on && info.get(token)?.group[0]===token ? 0 : -1;
    token.setAttribute('role',on?'button':'presentation');
  });
}
const tokenAt = target => info.has(target) ? target : null;
function leave() {
  clearTimeout(timer);
  if (!pinned) timer=setTimeout(()=>close(),220);
}
document.addEventListener('pointerover',e=>{
  if (!enabled || pinned || e.pointerType==='touch') return;
  if (card.contains(e.target)) return clearTimeout(timer);
  const token=tokenAt(e.target);
  if (token) {
    if (active && active!==token) close();
    clearTimeout(timer);
    timer=setTimeout(()=>show(token),550);
  }
});
document.addEventListener('pointerout',e=>{
  if (tokenAt(e.target) || card.contains(e.target)) leave();
});
document.addEventListener('pointerdown',e=>{
  if (!card.contains(e.target) && active!==e.target) close();
});
document.addEventListener('click',e=>{
  if (e.target.closest('[data-code-hints]')) {
    preference(!enabled);
    try { localStorage.setItem(key,enabled?'on':'off'); } catch {}
  } else if (enabled && tokenAt(e.target) && window.getSelection()?.isCollapsed!==false) {
    show(e.target,true);
  }
});
document.addEventListener('keydown',e=>{
  if (!enabled) return;
  if (e.key==='Escape') return close(true);
  const token=tokenAt(e.target);
  if (!token) return;
  const {group}=info.get(token);
  if (e.key==='Tab' && !e.shiftKey && pinned && token===active) {
    e.preventDefault();
    card.querySelector('button').focus();
  } else if (['Enter',' '].includes(e.key)) {
    e.preventDefault();
    show(token,true);
  } else if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    const next=group[group.indexOf(token)+(e.key==='ArrowLeft'?-1:1)];
    if (!next) return;
    group.forEach(el=>el.tabIndex=el===next?0:-1);
    next.focus();
    show(next,true);
  }
});
window.addEventListener('resize',position);
document.addEventListener('fullscreenchange',()=>close());
document.addEventListener('scroll',e=>{if (!card.contains(e.target)) close();},true);
window.ClassroomOSScriptExplainer={mount,update:mount,destroy,close};
document.querySelectorAll(selector).forEach(node=>{
  if (!node.hasAttribute('data-code-live')) return mount(node);
  const observer = new MutationObserver(refresh);
  function refresh() {
    observer.disconnect();
    if (active && !active.isConnected) close();
    mount(node);
    observer.observe(node,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-language']});
  }
  refresh();
});
preference(enabled);

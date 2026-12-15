import { skills, goals, pathway, recommend, contextGoal } from './music-curriculum.mjs';

const root = new URL('../../', import.meta.url);
const prefix = 'steam.music.skills.v1.';
const memory = new Map();
let temporary = false;
function read(key) {
  try { if (!temporary) return localStorage.getItem(prefix+key); }
  catch { temporary = true; }
  return memory.get(key);
}
function write(key,value) {
  memory.set(key,value);
  try { localStorage.setItem(prefix+key,value); }
  catch { temporary = true; }
}

function prepareEar(id) {
  const room = document.getElementById('music-room');
  if (!room) return;
  const mode = document.getElementById('mr-mode');
  room.querySelector('[data-room="ear"]').click();
  if (id !== 'pulse') {
    mode.value = ({echo:'rhythm',quality:'chord'})[id] || id;
    mode.dispatchEvent(new Event('change'));
  }
  room.scrollIntoView({block:'center'});
}

const entry = new URLSearchParams(location.search).get('musicSkill');
if (Object.hasOwn(skills,entry) && skills[entry].page.endsWith('#module-music')) {
  window.addEventListener('load',()=>prepareEar(entry),{once:true});
}

function createMap() {
  const host = document.createElement('div');
  host.setAttribute('data-music-map','');
  document.body.append(host);
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `
    <style>
      dialog{box-sizing:border-box;width:min(32rem,94vw);max-height:90dvh;overflow:auto;
        border:0;border-radius:18px;padding:clamp(14px,4vw,24px);background:#faf9f4;color:#172f35;
        font:16px/1.45 system-ui,sans-serif;box-shadow:0 16px 70px #0004}
      dialog::backdrop{background:#081d2ac2}
      header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
      h2,p{margin:0} h2{font-size:1.35rem}
      button,select,a{box-sizing:border-box;color:inherit;font:inherit;border-radius:9px;
        padding:8px 10px;min-height:44px;border:1px solid #a0b4b3;background:white;cursor:pointer}
      select{display:block;width:100%;margin:4px 0 12px;font-weight:500}
      label,small{font-size:.85rem;font-weight:650;color:#36575d}
      article{padding:14px;background:#e3f0eb;border-radius:10px;margin:12px 0}
      article p{margin-top:8px}
      footer>*{flex:1;text-align:center;font-weight:650}
      a{background:#116257;color:white;text-decoration:none}
      :focus-visible{outline:3px solid #995217;outline-offset:2px}
      #notice{font-size:.8rem;margin-top:10px}
      progress{display:block;width:100%;accent-color:#116257;margin:2px 0 10px}
    </style>
    <dialog aria-labelledby="title">
      <header><h2 id="title">Music skill map</h2><button id="close">Close</button></header>
      <label>My goal<select id="goal"></select></label>
      <small id="count" aria-live="polite"></small>
      <progress aria-label="Independent skills"></progress>
      <label>Practice step<select id="step"></select></label>
      <article aria-live="polite">
        <small id="area"></small><p id="task"></p><p><strong>Check yourself</strong><br><span id="check"></span></p>
      </article>
      <label>How did it go?
        <select id="rating">
          <option value="">Haven’t tried yet</option>
          <option value="trying">Still practicing</option>
          <option value="help">I can do it with help</option>
          <option value="independent">I can do it on my own</option>
        </select>
      </label>
      <footer><a id="lesson">Open lesson</a><button id="next"></button></footer>
      <p id="notice"></p>
    </dialog>`;
  const get = id=>shadow.getElementById(id);
  const dialog = shadow.querySelector('dialog');
  const goal = get('goal'), step = get('step'), rating = get('rating');
  for (const [id,name] of Object.entries(goals)) goal.add(new Option(name,id));
  let suggested;
  function render(selected) {
    const route = pathway(goal.value);
    const ratings = Object.fromEntries(route.map(id=>[id,read(id)]));
    suggested = recommend(goal.value,ratings);
    const done = route.filter(id=>ratings[id]==='independent').length;
    const id = route.includes(selected) ? selected : suggested || goal.value;
    const skill = skills[id];
    step.replaceChildren(...route.map((key,i)=>new Option(
      (ratings[key]==='independent' ? '✓ ' : '')+(i+1)+'. '+skills[key].title,key)));
    step.value = id;
    rating.value = ratings[id] || '';
    const meter = shadow.querySelector('progress');
    meter.max = route.length;
    meter.value = done;
    get('count').textContent = done+' of '+route.length+' independent · '+
      (suggested ? 'Next up — '+skills[suggested].title : 'Try a new song or goal');
    get('area').textContent = skill.area + (skill.requires.length ?
      ' · Builds on '+skill.requires.map(key=>skills[key].title).join(' and ') : ' · Starting skill');
    get('task').textContent = skill.task;
    get('check').textContent = skill.check;
    const link = get('lesson');
    const destination = new URL(skill.page,root);
    if (destination.pathname.endsWith('/steam-lessons.html') && destination.pathname !== location.pathname) {
      destination.searchParams.set('musicSkill',id);
    }
    link.href = destination.href;
    link.textContent = link.pathname === location.pathname ? 'Try it here' : 'Open lesson';
    get('next').textContent = !suggested ? 'Choose goal' : suggested === id ? 'View goal' : 'Next up';
    let evidence='';
    if (skill.page.endsWith('#module-music') && id!=='pulse') {
      const drill=({echo:'rhythm',quality:'chord'})[id] || id;
      try {
        const recent=JSON.parse(localStorage.getItem('steam.music.practice.v1'))?.[drill]?.recent;
        if (recent?.length) evidence='Ear training · '+recent.filter(Boolean).length+' of last '+recent.length+' correct. ';
      } catch {}
    }
    get('notice').textContent = evidence + (temporary ? 'Storage unavailable. Changes last only on this page.' :
      'Self-checks save in this browser. Shared skills count toward other goals.');
  }
  get('close').onclick = ()=>dialog.close();
  goal.onchange = ()=>{ write('focus',''); write('goal',goal.value); render(); };
  step.onchange = ()=>render(step.value);
  rating.onchange = ()=>{ write('focus',''); write(step.value,rating.value); render(step.value); };
  get('next').onclick = ()=>{
    if (!suggested) return goal.focus();
    render(suggested===step.value ? goal.value : suggested);
    step.focus();
  };
  get('lesson').onclick = event=>{
    const link = get('lesson');
    write('goal',goal.value);
    write('focus',step.value);
    dialog.close();
    if (link.pathname !== location.pathname) return;
    if (location.pathname.endsWith('/practice-room.html') && link.hash !== location.hash) return;
    event.preventDefault();
    prepareEar(step.value);
  };
  return drill=>{
    if (drill) {
      const skill=({rhythm:'echo',chord:'quality'})[drill] || drill;
      goal.value=contextGoal(location.pathname,location.hash,read('goal'));
      if (Object.hasOwn(goals,skill)) goal.value=skill;
      if(!pathway(goal.value).includes(skill)) {
        goal.value=Object.keys(goals).find(id=>pathway(id).includes(skill)) || goal.value;
      }
      render(skill);
      dialog.showModal();
      return;
    }
    goal.value = contextGoal(location.pathname,location.hash,read('goal'));
    const focus = read('focus');
    const here = id=>location.pathname.endsWith('/'+skills[id].page.split('#')[0]);
    const local = pathway(goal.value).filter(here);
    const target = local.includes(focus) ? focus : local.find(id=>read(id)!=='independent');
    render(location.pathname.endsWith('/steam-lessons.html') && !local.includes(focus) ? undefined : target);
    dialog.showModal();
  };
}

let openMap;
document.addEventListener('click',event=>{
  if (!event.target.closest('[data-music-progress]')) return;
  openMap ||= createMap();
  openMap(event.target.closest('[data-music-progress]').dataset.reviewDrill);
});

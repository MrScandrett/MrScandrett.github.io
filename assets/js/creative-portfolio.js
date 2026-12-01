(() => {
  'use strict';
  const chapters = {design2d:'2D Design',design3d:'3D Design',gamedev:'Game Design',web:'Web Design',other:'Other creation tools'};
  const $ = id => document.getElementById(id);
  const content = $('content'), message = $('message');
  const params = new URLSearchParams(location.search);
  let chapter = Object.hasOwn(chapters,params.get('chapter')) ? params.get('chapter') : '';
  let projectId = params.get('project'), generation = 0, previews = [];
  const tools = new Map(Object.keys(chapters).map(key => [key,new Map()]));
  const icon = {design2d:'🎨',design3d:'🧊',gamedev:'🎮',web:'🌐',other:'🧰'};
  const color = {'':'#7a8494',design2d:'#df6fa8',design3d:'#ea9445',gamedev:'#e0606f',web:'#3fae9c',other:'#8a78dc'};
  const tint = (node,key) => node.style.setProperty('--folder-color',color[key] || color['']);
  function element(tag,text,parent,cls) {
    const node = document.createElement(tag);
    if (text !== null) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node); return node;
  }
  function action(parent,label,fn) {
    const button = element('button',label,parent);
    button.onclick = () => Promise.resolve().then(fn).catch(err => {message.textContent = err.message;});
    return button;
  }
  function fileCard(parent,name,symbol,fn,kind='file') {
    const card = action(parent,'',fn); card.className = 'card '+kind+'-card';
    const art = element('span',null,card,kind==='file'?'sheet':'folder-shape'); art.setAttribute('aria-hidden','true');
    element('span',symbol,art,kind==='file'?'sheet-mark':'folder-mark');
    element('strong',name,card); return card;
  }
  const extension = name => (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] || 'file').toUpperCase();
  async function catalog() {
    const [shelf,registry,index] = await Promise.all(['steam-lessons.html','data/creation-app-pages.json','data/compendium-index.draft.json'].map(async (path,i) => {
      const res = await fetch(path); if (!res.ok) throw Error('Could not load the chapter catalog.');
      return i ? res.json() : res.text();
    }));
    const html = new DOMParser().parseFromString(shelf,'text/html');
    for (const [key,items] of tools) {
      for (const a of html.querySelectorAll('#module-'+key+' .module-drawer a[href]')) {
        const path = a.getAttribute('href');
        if (path.startsWith('lessons/') && path.endsWith('.html')) items.set(path,(a.querySelector('strong') || a).textContent.trim());
      }
    }
    const titles = new Map(index.lessons.map(row => [row.url,row.title]));
    for (const {file} of registry) {
      if ([...tools.values()].some(items => items.has(file))) continue;
      const key = file.startsWith('lessons/2d-design/')?'design2d':file.startsWith('lessons/3d-design/')?'design3d':file.startsWith('lessons/godot/')?'gamedev':file.startsWith('lessons/web-design/')?'web':'other';
      tools.get(key).set(file,titles.get(file) || file.split('/').pop().replace('.html','').replaceAll('-',' '));
    }
  }
  const db = new Promise((resolve,reject) => {
    const req = indexedDB.open('classroomos-creative-portfolio',1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('projects',{keyPath:'id'});
      req.result.createObjectStore('entries',{keyPath:'id'}).createIndex('project','project');
      req.result.createObjectStore('files');
    };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  async function read(store,query) {
    const connection = await db;
    return new Promise((resolve,reject) => {
      const req = query(connection.transaction(store).objectStore(store));
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
  }
  async function write(project,files) {
    const connection = await db;
    return new Promise((resolve,reject) => {
      const tx = connection.transaction(['projects','entries','files'],'readwrite');
      tx.objectStore('projects').put(project);
      for (const file of files) {
        const id = crypto.randomUUID();
        tx.objectStore('entries').add({id,project:project.id,name:file.name,type:file.type});
        tx.objectStore('files').add(file,id);
      }
      tx.oncomplete = resolve; tx.onabort = () => reject(tx.error);
    });
  }
  const entries = id => read('entries',s => s.index('project').getAll(id));
  const blob = id => read('files',s => s.get(id));
  function download(data,name) {
    const a=document.createElement('a'); a.href=URL.createObjectURL(data); a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  async function backup(project) {
    const zip = new JSZip(), files = [];
    for (const r of await entries(project.id)) {
      zip.file('files/'+r.id,await blob(r.id));files.push({path:'files/'+r.id,name:r.name,type:r.type});
    }
    zip.file('portfolio.json',JSON.stringify({version:1,name:project.name,chapter:project.chapter,files}));
    download(await zip.generateAsync({type:'blob'}),project.name+' - portfolio.zip');
  }
  $('restore').onclick = () => $('archive').click();
  $('archive').onchange = async e => {
    const file=e.target.files[0]; e.target.value=''; if(!file)return;
    try {
      const zip = await JSZip.loadAsync(file,{checkCRC32:true});
      const manifest = zip.file('portfolio.json');
      if(!manifest)throw Error('Choose a Creative Portfolio backup.');
      const m=JSON.parse(await manifest.async('string'));
      if(m.version!==1 || typeof m.name!=='string' || !m.name.trim() || !Object.hasOwn(chapters,m.chapter) || !Array.isArray(m.files))throw Error('Invalid portfolio backup.');
      const files=[];
      for(const r of m.files){
        if(typeof r.name!=='string'||!r.name||typeof r.path!=='string'||!zip.file(r.path))throw Error('A project file is missing.');
        files.push(new File([await zip.file(r.path).async('blob')],r.name,{type:r.type || ''}));
      }
      const p={id:crypto.randomUUID(),name:m.name,chapter:m.chapter};
      await write(p,files); navigate(p.chapter,p.id);
    }catch(err){message.textContent=err.message;}
  };
  function navigate(key,id='') {
    chapter=key; projectId=id;
    const u=new URL(location.href);u.search='';
    if(key)u.searchParams.set('chapter',key);if(id)u.searchParams.set('project',id);
    history.pushState(null,'',u); render();
  }
  window.addEventListener('popstate',()=>location.reload());
  function toolList(parent,key,id) {
    const details=element('details',null,parent);details.open=!id;
    element('summary','Tools & workshops · '+tools.get(key).size,details);
    const grid=element('div',null,details,'grid');
    for(const [path,title] of tools.get(key)){
      const url=new URL(path,location.href);
      url.searchParams.set('portfolioChapter',key);if(id)url.searchParams.set('portfolioProject',id);
      const a=element('a',title,grid,'card tool-card');a.href=url.href;
    }
  }
  async function render() {
    const token=++generation;
    const projects=await read('projects',s=>s.getAll());
    if(token!==generation)return;
    previews.forEach(url=>URL.revokeObjectURL(url));previews=[];content.replaceChildren();message.textContent='';
    const p=projects.find(row=>row.id===projectId);
    const folders=$('folders');folders.replaceChildren();
    const count=key=>projects.filter(row=>!key||row.chapter===key).length;
    for(const [key,label] of Object.entries({'':'All projects',...chapters})){
      const b=action(folders,label,()=>navigate(key));tint(b,key);b.className='tab';
      element('span',String(count(key)),b,'tab-count').setAttribute('aria-label',count(key)+' projects');
      if(key===(p?p.chapter:chapter))b.setAttribute('aria-current','page');
    }
    tint(content.parentElement,p?p.chapter:chapter);
    const head=element('div',null,content,'drawer-head');
    if(p||chapter)element('p',p?chapters[p.chapter]+' · project folder':'Chapter drawer',head,'kicker');
    element('h2',p?p.name:chapters[chapter] || 'All projects',head);
    if(p){
      const bar=element('div',null,content,'actions');
      const picker=element('input',null,bar);picker.type='file';picker.multiple=true;picker.hidden=true;
      action(bar,'Add exported files',()=>picker.click());action(bar,'Download project ZIP',()=>backup(p));
      element('p','Export your work from a tool, then add its files here. Download a ZIP before clearing browser data.',content);
      picker.onchange=async()=>{try{await write(p,[...picker.files]);await render();}catch(err){message.textContent=err.message;}};
      const grid=element('div',null,content,'grid'), rows=await entries(p.id);
      if(token!==generation)return;
      if(!rows.length)element('p','This folder is empty.',grid,'empty');
      for(const r of rows){
        const card=fileCard(grid,r.name,extension(r.name),async()=>download(await blob(r.id),r.name));
        card.title='Download '+r.name;
        if(/^image\/(png|jpeg|webp|gif|avif)$/.test(r.type)){
          const data=await blob(r.id);if(token!==generation)return;
          const url=URL.createObjectURL(data);previews.push(url);
          const img=document.createElement('img');img.src=url;img.alt='';card.firstChild.replaceChildren(img);card.firstChild.classList.add('photo');
        }
      }
      toolList(content,p.chapter,p.id);return;
    }
    if(!chapter){
      const grid=element('div',null,content,'grid');
      grid.classList.add('cabinet');
      for(const [key,label] of Object.entries(chapters)){
        const card=fileCard(grid,label,icon[key],()=>navigate(key),'chapter');tint(card,key);
        element('small',count(key)===1?'1 project':count(key)+' projects',card);
      }
    }else{
      const form=element('form',null,content,'actions'), input=element('input',null,form);
      input.placeholder='Project name';input.setAttribute('aria-label','Project name');input.maxLength=120;input.required=true;
      element('button','Create folder',form);
      form.onsubmit=async e=>{e.preventDefault();const name=input.value.trim();if(!name)return;
        const newProject={id:crypto.randomUUID(),chapter,name};try{await write(newProject,[]);navigate(newProject.chapter,newProject.id);}catch(err){message.textContent=err.message;}};
    }
    element('h3','Saved projects',content);
    const grid=element('div',null,content,'grid');
    for(const row of projects.filter(row=>!chapter||row.chapter===chapter)){
      const card=fileCard(grid,row.name,icon[row.chapter],()=>navigate(row.chapter,row.id),'project');tint(card,row.chapter);element('small',chapters[row.chapter],card);
    }
    if(!grid.childElementCount)element('p',chapter?'Create a folder for your first project.':'Choose a chapter to start a project.',grid,'empty');
    if(chapter)toolList(content,chapter,'');
  }
  Promise.all([catalog(),db]).then(render).catch(err=>{message.textContent='Portfolio could not open. '+err.message;});
})();

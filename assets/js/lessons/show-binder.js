(() => {
  'use strict';
  const current = document.currentScript.dataset.tool;
  const tools = {
    sheet: ['Cue Sheets', '../stagecraft/theatre-cue-sheets.html', 'backup-file'],
    stage: ['Stage Plotting', '../stagecraft/stage-plotting.html', 'backup-file'],
    map: ['Projection Mapping', '../stagecraft/projection-mapping.html', 'pm-file-show'],
    audio: ['Audio Cues Engine', '../audio-engineering/show-cue-desk.html', 'archive']
  };
  const bar = document.querySelector('[data-creation-app] .creation-app-toolbar');
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'creation-app-fullscreen';
  launch.textContent = 'Show binder';
  bar.prepend(launch);
  const panel = document.createElement('dialog');
  panel.className = 'show-binder';
  panel.setAttribute('aria-labelledby','binder-heading');
  panel.innerHTML = `<header><h2 id="binder-heading">Show binder</h2><button type="button" data-close>Close</button></header>
    <p>Use the same production and scene or cue across desks. Attach a revision to keep the selected reference and a copy of the whole document.</p>
    <div class="binder-fields"><label>Production<input id="binder-show" list="binder-shows" maxlength="120" placeholder="Show title"></label>
    <label>Scene or cue<input id="binder-moment" list="binder-moments" maxlength="120" placeholder="Act I opening"></label></div>
    <datalist id="binder-shows"></datalist><datalist id="binder-moments"></datalist>
    <nav aria-label="Production desks"></nav>
    <div><button data-attach>Attach current revision</button> <button data-export>Download production packet</button></div>
    <p role="status"></p><ul aria-label="Revisions for this scene or cue"></ul>`;
  bar.parentElement.append(panel);
  const find = selector => panel.querySelector(selector);
  const show = find('#binder-show'), moment = find('#binder-moment'), status = find('[role=status]');
  const params = new URLSearchParams(location.search);
  try {
    const last = JSON.parse(sessionStorage.getItem('show-binder-context') || '{}');
    show.value = params.get('production') || last.show || '';
    moment.value = params.get('moment') || last.moment || '';
  } catch {}
  let records = [], db;
  const normalize = value => value.trim().toLowerCase();
  const productionRecords = () => records.filter(r => normalize(r.show) === normalize(show.value));
  async function database() {
    if (db) return db;
    db = await new Promise((resolve,reject) => {
      const req = indexedDB.open('classroomos-production-binder',1);
      req.onupgradeneeded = () => req.result.createObjectStore('revisions',{keyPath:'id',autoIncrement:true});
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return db;
  }
  async function transact(mode, operation) {
    const connection = await database();
    return new Promise((resolve,reject) => {
      const tx = connection.transaction('revisions',mode);
      const request = operation(tx.objectStore('revisions'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  function download(blob,name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),60000);
  }
  function draw() {
    try { sessionStorage.setItem('show-binder-context', JSON.stringify({show:show.value,moment:moment.value})); } catch {}
    const entries = productionRecords();
    for (const [list,values] of [['#binder-shows',records.map(r=>r.show)],['#binder-moments',entries.map(r=>r.moment)]]) {
      find(list).replaceChildren(...Array.from(new Set(values),v => new Option(v,v)));
    }
    const nav = find('nav'); nav.replaceChildren();
    for (const [key,[label,path]] of Object.entries(tools)) {
      const link = document.createElement(key === current ? 'strong' : 'a');
      link.textContent = label;
      if (key !== current) {
        link.href = path+'?'+new URLSearchParams({production:show.value,moment:moment.value,binder:'1'});
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('aria-label',label+' (opens a new tab)');
      }
      nav.append(link);
    }
    const list = find('ul'); list.replaceChildren();
    const matches = entries.filter(r => normalize(r.moment) === normalize(moment.value)).reverse();
    for (const r of matches) {
      const li = document.createElement('li'), title = document.createElement('strong'), ref = document.createElement('p');
      title.textContent = tools[r.tool][0]+' · '+new Date(r.date).toLocaleString();
      ref.textContent = r.reference;
      const file = document.createElement('button'); file.textContent = 'Download copy';
      file.onclick = () => download(r.file,r.name);
      li.append(title,ref,file);
      if (r.tool === current) {
        const open = document.createElement('button'); open.textContent = 'Open revision';
        open.onclick = () => {
          const input = document.getElementById(tools[current][2]);
          const transfer = new DataTransfer(); transfer.items.add(new File([r.file],r.name));
          input.files = transfer.files; panel.close(); input.dispatchEvent(new Event('change',{bubbles:true}));
        };
        li.append(open);
      }
      list.append(li);
    }
    if (!matches.length) list.textContent = 'No revisions attached to this scene or cue.';
  }
  async function refresh() { records = await transact('readonly',store => store.getAll()); draw(); }
  async function openBinder() {
    panel.showModal(); draw();
    try { await refresh(); } catch { status.textContent = 'Browser storage is unavailable. Use the desk’s file export to save your work.'; }
  }
  window.addEventListener('focus', () => {
    if (panel.open) refresh().catch(() => { status.textContent = 'Could not refresh the binder.'; });
  });
  launch.onclick = openBinder; find('[data-close]').onclick = () => panel.close();
  for (const input of [show,moment]) input.oninput = () => { status.textContent = ''; draw(); };
  panel.addEventListener('keydown', e => e.stopPropagation());
  panel.addEventListener('keyup', e => e.stopPropagation());
  find('[data-attach]').onclick = async e => {
    if (!show.value.trim() || !moment.value.trim()) { status.textContent = 'Enter a production and a scene or cue.'; (!show.value.trim()?show:moment).focus(); return; }
    const context = {show:show.value.trim(),moment:moment.value.trim()};
    const btn = e.currentTarget; btn.disabled = true;
    try {
      if (!window.captureShowDocument) throw Error('The desk must finish loading before attaching a revision.');
      const revision = await window.captureShowDocument();
      await transact('readwrite',store => store.add({...revision,...context,tool:current,date:new Date().toISOString()}));
      await refresh(); status.textContent = 'Revision attached.';
    } catch (err) { status.textContent = err.message || 'Could not store this revision.'; }
    finally { btn.disabled = false; }
  };
  find('[data-export]').onclick = async () => {
    try {
      await refresh(); const entries = productionRecords();
      if (!entries.length) { status.textContent = 'Attach a revision to this production first.'; return; }
      const zip = new JSZip(), lines = [show.value.trim(),''];
      for (const r of entries) {
        const path = 'documents/'+r.id+'-'+r.name;
        zip.file(path,r.file); lines.push(r.moment+' | '+tools[r.tool][0]+' | '+r.date,r.reference,path,'');
      }
      zip.file('Production index.txt',lines.join('\n'));
      download(await zip.generateAsync({type:'blob'}),show.value.trim()+' - production packet.zip');
      status.textContent = 'Production packet downloaded.';
    } catch { status.textContent = 'Could not package the production. Individual revisions can be downloaded below.'; }
  };
  if (params.get('binder') === '1') openBinder();
})();

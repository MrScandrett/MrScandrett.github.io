(() => {
  'use strict';
  const current = document.currentScript.dataset.tool;
  const tools = {
    sheet: ['Cue Sheets', '../stagecraft/theatre-cue-sheets.html', 'backup-file'],
    stage: ['Stage Plotting', '../stagecraft/stage-plotting.html', 'backup-file'],
    map: ['Projection Mapping', '../stagecraft/projection-mapping.html', 'pm-file-show'],
    audio: ['Audio Cues Engine', '../audio-engineering/show-cue-desk.html', 'archive'],
    script: ['Script Reader', '../stagecraft/script-reader.html', 'script-file']
  };
  const bar = document.querySelector('[data-creation-app] .creation-app-toolbar');
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'creation-app-fullscreen';
  const active = window.showProduction.title;
  launch.textContent = 'Show binder · ' + (active || 'Unassigned draft');
  bar.prepend(launch);
  const panel = document.createElement('dialog');
  panel.className = 'show-binder';
  panel.setAttribute('aria-labelledby','binder-heading');
  panel.innerHTML = `<header><h2 id="binder-heading">Show binder</h2><a data-launcher href="../stagecraft/show-binder.html">All productions</a><button type="button" data-close>Close</button></header>
    <p>Use the same production and scene or cue across desks. Attach a revision to keep the selected reference and a copy of the whole document.</p>
    <div class="binder-fields"><label>Production<input id="binder-show" list="binder-shows" maxlength="120" placeholder="Show title"></label>
    <label>Scene or cue<input id="binder-moment" list="binder-moments" maxlength="120" placeholder="Act I opening"></label></div>
    <datalist id="binder-shows"></datalist><datalist id="binder-moments"></datalist>
    <a data-switch target="_blank" rel="noopener">Open this production in a new tab</a>
    <nav aria-label="Production desks"></nav>
    <div><button data-attach>Attach current revision</button> <button data-export>Download production packet</button> <button data-import>Import production packet</button><input data-packet type="file" accept=".zip" hidden></div>
    <p>Before clearing browser data, attach your latest edits and download the production packet to your computer.</p>
    <p role="status"></p><ul aria-label="Revisions for this scene or cue"></ul>
    <section data-script-inbox hidden aria-labelledby="binder-script-h"><h3 id="binder-script-h">From the script</h3>
    <p data-inbox-status></p><ol data-inbox-list></ol></section>`;
  bar.parentElement.append(panel);
  const find = selector => panel.querySelector(selector);
  const show = find('#binder-show'), moment = find('#binder-moment'), status = find('[role=status]');
  const params = new URLSearchParams(location.search);
  show.value = active;
  moment.value = params.get('moment') || '';
  let records = [], sceneRows = [], showNames = [], attaching = false;
  const normalize = value => value.trim().toLowerCase();
  const productionRecords = () => records.filter(r => normalize(r.show) === normalize(show.value));
  const database = window.showProduction.database;
  async function read(store, query) {
    const connection = await database();
    return new Promise((resolve,reject) => {
      const request = query(connection.transaction(store).objectStore(store));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  const payload = uid => read('files',store => store.get(uid));
  async function saveRows(rows) {
    const connection = await database();
    return new Promise((resolve,reject) => {
      const tx = connection.transaction(['metadata','files'],'readwrite');
      const meta = tx.objectStore('metadata'), files = tx.objectStore('files');
      for (const {file,...r} of rows) {
        const exists = meta.getKey(r.uid);
        exists.onsuccess = () => {
          if (exists.result !== undefined) return;
          meta.add({...r,production:normalize(r.show),scene:normalize(r.moment)});
          files.add(file,r.uid);
        };
      }
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
  }
  function download(blob,name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),60000);
  }
  function draw() {
    const switching = normalize(show.value) !== normalize(active);
    const switchLink = find('[data-switch]');
    switchLink.hidden = !switching;
    const target = new URL(location.href);
    target.searchParams.set('production',show.value.trim());
    target.searchParams.set('moment',moment.value.trim());
    target.searchParams.set('binder','1');
    switchLink.href = target.href;
    const home = new URL('../stagecraft/show-binder.html',location.href);
    if (show.value.trim()) home.searchParams.set('production',show.value.trim());
    find('[data-launcher]').href = home.href;
    find('[data-attach]').disabled = switching || attaching;
    const entries = productionRecords();
    for (const [list,values] of [['#binder-shows',showNames],['#binder-moments',entries.map(r=>r.moment)]]) {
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
    const matches = sceneRows.filter(r => normalize(r.show) === normalize(show.value)).filter(r => normalize(r.moment) === normalize(moment.value)).sort((a,b)=>b.date.localeCompare(a.date));
    for (const r of matches) {
      const li = document.createElement('li'), title = document.createElement('strong'), ref = document.createElement('p');
      title.textContent = tools[r.tool][0]+' · '+new Date(r.date).toLocaleString();
      ref.textContent = r.reference;
      const file = document.createElement('button'); file.textContent = 'Download copy';
      file.onclick = async () => { try { download(await payload(r.uid),r.name); } catch { status.textContent = 'Could not read the revision.'; } };
      li.append(title,ref,file);
      if (r.tool === current && !switching) {
        const open = document.createElement('button'); open.textContent = 'Open revision';
        open.onclick = async () => {
          try {
          const input = document.getElementById(tools[current][2]);
          const transfer = new DataTransfer(); transfer.items.add(new File([await payload(r.uid)],r.name));
          input.files = transfer.files; panel.close(); input.dispatchEvent(new Event('change',{bubbles:true}));
          } catch { status.textContent = 'Could not open the revision.'; }
        };
        li.append(open);
      }
      if (params.get('revision') === r.uid) {
        li.prepend(Object.assign(document.createElement('strong'), {textContent:'Selected document · '}));
        list.prepend(li);
      } else list.append(li);
    }
    if (!matches.length) list.textContent = 'No revisions attached to this scene or cue.';
  }
  async function refresh() {
    const production = normalize(show.value);
    const scene = normalize(moment.value);
    const [rows, matches] = await Promise.all([
      read('metadata',store => store.index('production').getAll(production)),
      read('metadata',store => store.index('scene').getAll([production,scene]))
    ]);
    if (production === normalize(show.value) && scene === normalize(moment.value)) {
      records = rows; sceneRows = matches; draw();
    }
  }
  async function refreshNames() {
    showNames = await window.showProduction.productionNames();
    await refresh();
  }
  async function openBinder() {
    panel.showModal(); draw();
    if (window.ScriptReaderCore) drawInbox();
    try { await refreshNames(); } catch { status.textContent = 'Browser storage is unavailable. Use the desk’s file export to save your work.'; }
  }
  window.addEventListener('focus', () => {
    if (panel.open) refreshNames().catch(() => { status.textContent = 'Could not refresh the binder.'; });
  });
  // ---- From the script: notes and cues sent here from the Script Reader (script-reader.js).
  // Each desk that can take them defines window.acceptScriptItem(item) → message, with
  // .kinds listing 'cue' and/or 'note'; the item is then marked accepted in the script.
  const Script = window.ScriptReaderCore;
  const inbox = find('[data-script-inbox]');
  const scriptRecord = () => {
    try { return Script.cleanRecord(JSON.parse(localStorage.getItem(Script.storageKey(active)))); } catch { return null; }
  };
  function inboxItems() {
    return Script && current !== 'script' ? Script.itemsForDesk(scriptRecord(), current) : [];
  }
  function markAccepted(id) {
    const key = Script.storageKey(active);
    const raw = JSON.parse(localStorage.getItem(key));
    const ann = raw && Array.isArray(raw.annotations) && raw.annotations.find(a => a && a.id === id);
    if (!ann) return;
    ann.accepted = Object.assign({}, ann.accepted, { [current]: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(raw));
  }
  function drawInbox() {
    const items = inboxItems();
    const waiting = items.filter(i => !i.accepted[current]).length;
    launch.textContent = 'Show binder · ' + (active || 'Unassigned draft') + (waiting ? ' · ' + waiting + ' from script' : '');
    inbox.hidden = !items.length;
    if (!items.length) return;
    const list = inbox.querySelector('[data-inbox-list]');
    const reader = new URL(tools.script[1], location.href);
    if (active) reader.searchParams.set('production', active);
    inbox.querySelector('[data-inbox-status]').textContent = waiting
      ? waiting + ' waiting to be added to ' + tools[current][0] + '.'
      : 'Everything sent from the script has been added here.';
    list.replaceChildren(...items.map(item => {
      const li = document.createElement('li');
      if (item.accepted[current]) li.className = 'is-added';
      const head = document.createElement('strong');
      head.textContent = (item.kind === 'cue' ? item.label : 'Note') + ' · ' + item.location;
      const quote = document.createElement('q');
      quote.textContent = (item.speaker ? item.speaker + ': ' : '') + item.quote;
      li.append(head, quote);
      const detail = item.kind === 'cue' ? item.action : item.note;
      if (detail) li.append(Object.assign(document.createElement('p'), { textContent: detail }));
      const row = document.createElement('div');
      const accept = window.acceptScriptItem;
      if (accept && (accept.kinds || ['cue', 'note']).includes(item.kind)) {
        const add = document.createElement('button');
        add.type = 'button';
        add.textContent = item.accepted[current] ? 'Add again' : 'Add to ' + tools[current][0];
        add.onclick = () => {
          try {
            const message = accept(item);
            markAccepted(item.id);
            status.textContent = message || 'Added.';
            drawInbox();
          } catch (err) { status.textContent = err.message || 'This desk could not add it.'; }
        };
        row.append(add);
      } else {
        const done = document.createElement('button');
        done.type = 'button';
        done.textContent = item.accepted[current] ? 'Done ✓' : 'Mark done';
        done.disabled = !!item.accepted[current];
        done.onclick = () => { markAccepted(item.id); drawInbox(); };
        row.append(done);
      }
      const copy = document.createElement('button');
      copy.type = 'button'; copy.textContent = 'Copy';
      copy.onclick = async () => {
        const text = [item.kind === 'cue' ? item.label : 'Note', item.location, '“' + item.quote + '”', detail].filter(Boolean).join(' · ');
        try { await navigator.clipboard.writeText(text); status.textContent = 'Copied.'; } catch { status.textContent = text; }
      };
      const open = document.createElement('a');
      const at = new URL(reader); at.searchParams.set('mark', item.id);
      open.href = at.href; open.target = '_blank'; open.rel = 'noopener'; open.textContent = 'Show in script';
      row.append(copy, open);
      li.append(row);
      return li;
    }));
  }
  if (Script) {
    drawInbox();
    window.addEventListener('storage', e => { if (e.key === Script.storageKey(active)) drawInbox(); });
    window.addEventListener('focus', drawInbox);
    // Desks written as modules (Projection Mapping) define acceptScriptItem after this runs.
    window.addEventListener('load', drawInbox);
  }

  launch.onclick = openBinder; find('[data-close]').onclick = () => panel.close();
  for (const input of [show,moment]) input.oninput = () => {
    status.textContent = ''; draw();
    refresh().catch(() => { status.textContent = 'Could not load revisions.'; });
  };
  panel.addEventListener('keydown', e => e.stopPropagation());
  panel.addEventListener('keyup', e => e.stopPropagation());
  find('[data-attach]').onclick = async e => {
    if (!show.value.trim() || !moment.value.trim()) { status.textContent = 'Enter a production and a scene or cue.'; (!show.value.trim()?show:moment).focus(); return; }
    const context = {show:show.value.trim(),moment:moment.value.trim()};
    attaching = true; draw();
    try {
      if (!window.captureShowDocument) throw Error('The desk must finish loading before attaching a revision.');
      const revision = await window.captureShowDocument();
      await saveRows([{...revision,...context,uid:crypto.randomUUID(),tool:current,date:new Date().toISOString()}]);
      await refreshNames(); status.textContent = 'Revision attached.';
    } catch (err) { status.textContent = err.message || 'Could not store this revision.'; }
    finally { attaching = false; draw(); }
  };
  find('[data-export]').onclick = async () => {
    try {
      const title = show.value.trim();
      const entries = await read('metadata',store => store.index('production').getAll(normalize(title)));
      if (!entries.length) { status.textContent = 'Attach a revision to this production first.'; return; }
      const zip = new JSZip(), lines = [title,''], revisions = [];
      for (const {uid,name,tool,moment,date,reference} of entries) {
        const path = 'documents/'+uid+'-'+name.replace(/[^a-zA-Z0-9._-]/g,'_');
        revisions.push({uid,name,tool,moment,date,reference,path});
        zip.file(path,await payload(uid));
        lines.push(moment+' | '+tools[tool][0]+' | '+date,reference,name+' · '+path,'');
      }
      zip.file('Production index.txt',lines.join('\n'));
      zip.file('binder.json',JSON.stringify({version:1,production:title,revisions}));
      download(await zip.generateAsync({type:'blob'}),title+' - production packet.zip');
      status.textContent = 'Production packet downloaded.';
    } catch { status.textContent = 'Could not package the production. Individual revisions can be downloaded below.'; }
  };
  async function readPacket(zip) {
    const manifest = zip.file('binder.json');
    if (manifest) return JSON.parse(await manifest.async('string'));
    const index = zip.file('Production index.txt');
    if (!index) throw Error('This ZIP has no production index.');
    const [production, ...lines] = (await index.async('string')).split(/\r?\n/);
    const revisions = [];
    // Original packets ended each entry with the exact archived document path.
    for (let i = 0; i < lines.length;) {
      const header = lines[i++];
      if (!header) continue;
      const parts = header.split(' | '), date = parts.pop(), label = parts.pop();
      const tool = Object.keys(tools).find(key => tools[key][0] === label);
      const reference = [];
      while (i < lines.length && !(lines[i].startsWith('documents/') && zip.file(lines[i]))) reference.push(lines[i++]);
      const path = lines[i++];
      if (!path || !tool) throw Error('The production index has an incomplete revision.');
      const moment = parts.join(' | '), name = path.replace(/^documents\/\d+-/, '');
      const identity = JSON.stringify([production,moment,tool,date,path]);
      const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity));
      const uid = Array.from(new Uint8Array(hash),byte => byte.toString(16).padStart(2,'0')).join('');
      revisions.push({uid,name,tool,moment,date,reference:reference.join('\n'),path});
    }
    return {version:1,production,revisions};
  }
  const picker = find('[data-packet]');
  find('[data-import]').onclick = () => picker.click();
  picker.onchange = async () => {
    const packet = picker.files[0]; picker.value = '';
    if (!packet) return;
    try {
      const zip = await JSZip.loadAsync(packet,{checkCRC32:true});
      const {version,production,revisions} = await readPacket(zip);
      const title = value => typeof value === 'string' && value.trim() && value.length <= 120;
      if (version !== 1 || !title(production) || !Array.isArray(revisions) || !revisions.length) throw Error('Invalid production manifest.');
      const rows = [], seen = new Set();
      for (const r of revisions) {
        if (!r || typeof r.uid !== 'string' || !r.uid || seen.has(r.uid) || !Object.hasOwn(tools,r.tool) ||
            !title(r.moment) || typeof r.name !== 'string' || !r.name || typeof r.reference !== 'string' ||
            typeof r.date !== 'string' || !Number.isFinite(Date.parse(r.date)) || typeof r.path !== 'string' || !zip.file(r.path)) throw Error('Invalid revision in packet.');
        seen.add(r.uid);
        const {uid,name,tool,moment,date,reference} = r;
        rows.push({uid,name,tool,moment,date,reference,show:production,file:await zip.file(r.path).async('blob')});
      }
      await saveRows(rows);
      show.value = production; moment.value = rows[0].moment;
      await refreshNames(); status.textContent = 'Production restored. Existing revisions were kept.';
    } catch (err) { status.textContent = err.message || 'Could not restore this packet.'; }
  };
  if (params.get('binder') === '1') openBinder();
})();

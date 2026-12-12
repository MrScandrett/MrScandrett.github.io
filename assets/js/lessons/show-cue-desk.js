(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const palette = { Gray:'#a1a6b0', Blue:'#7ca6ff', Amber:'#ffc360', Green:'#80ca8d', Violet:'#bf98ff', Red:'#ff8888' };
  const MIME = { wav:'audio/wav', mp3:'audio/mpeg', m4a:'audio/mp4', aac:'audio/aac', aif:'audio/aiff', aiff:'audio/aiff', ogg:'audio/ogg', flac:'audio/flac' };
  // GOs closer together than this count as one press (QLab calls it double-GO protection).
  const GO_LOCKOUT_MS = 300;
  const cues = [];
  let sessionName = 'sound-show';
  let selected = null, live = false, busy = false, dirty = false, ready = false, lastGo = -Infinity;
  for (const color of Object.keys(palette)) $('color').add(new Option(color, color));

  const extension = name => (/\.([a-z0-9]{1,5})$/i.exec(name || '') || [])[1]?.toLowerCase() || '';
  // Blobs out of a ZIP or IndexedDB can lose their type; Safari is picky about untyped audio.
  const typed = (blob, filename) => blob && !blob.type && MIME[extension(filename)] ? new Blob([blob], { type: MIME[extension(filename)] }) : blob;
  const newId = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);

  function tell(text) { $('message').textContent = text; }
  function duration(t) {
    if (!Number.isFinite(t)) return '—';
    return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
  }
  // Cue numbers are labels, like in the stage manager's script: moving a row never renumbers.
  function nextNumber() {
    const top = Math.max(0, ...cues.map(c => parseFloat(c.number)).filter(Number.isFinite));
    return String(Math.floor(top) + 1);
  }
  function fillNumbers(list) {
    for (const cue of list) if (!String(cue.number ?? '').trim()) cue.number = nextNumber();
  }
  const label = cue => (String(cue.number).trim() || '?') + ' · ' + cue.name;
  // Anything read back from a file or storage is untrusted: rebuild each field.
  function clean(c) {
    const level = Number(c.level);
    return {
      number: typeof c.number === 'string' || typeof c.number === 'number' ? String(c.number).slice(0, 12) : '',
      name: String(c.name ?? '').slice(0, 200) || 'Untitled cue',
      filename: String(c.filename ?? ''),
      notes: String(c.notes ?? '').slice(0, 500),
      color: Object.keys(palette).find(k => k.toLowerCase() === String(c.color ?? '').toLowerCase()) || 'Gray',
      follow: c.follow === 'auto' ? 'auto' : 'manual',
      delay: Math.min(600, Math.max(0, Number(c.delay) || 0)),
      level: Number.isFinite(level) ? Math.min(100, Math.max(0, level)) : 100
    };
  }

  let chain = null;
  function cancelFollow() {
    clearTimeout(chain?.timer);
    chain = null;
  }
  const timing = cue => cue.follow === 'auto' ? 'Auto-follow +' + cue.delay + 's' : '';
  function render() {
    if (chain && (chain.next !== selected || cues[cues.indexOf(chain.source)+1] !== selected || !cues.includes(chain.source))) cancelFollow();
    $('delay').disabled = selected?.follow !== 'auto';
    const index = cues.indexOf(selected);
    const counts = {};
    for (const c of cues) { const n = String(c.number).trim(); counts[n] = (counts[n] || 0) + 1; }
    $('standby').textContent = selected ? 'Standby · ' + label(selected) : cues.length ? 'End of cue list' : 'No cue on standby';
    $('call').textContent = selected?.notes || (selected ? 'Await the stage manager’s GO.' : cues.length ? 'Select a row to run it again.' : 'Import your audio to build the running order.');
    $('rows').replaceChildren();
    cues.forEach((cue,i) => {
      const row = $('rows').insertRow();
      const duplicate = counts[String(cue.number).trim()] > 1;
      row.classList.toggle('selected', cue === selected);
      row.classList.toggle('playing', cue.active);
      row.classList.toggle('warn', !cue.blob || cue.failed || duplicate);
      row.style.setProperty('--stripe', palette[cue.color]);
      row.insertCell().textContent = cue.number;
      const button = document.createElement('button');
      button.textContent = cue.name;
      button.setAttribute('aria-label', 'Stand by cue ' + label(cue));
      row.insertCell().append(button);
      row.insertCell().textContent = cue.color;
      row.insertCell().textContent = duration(cue.audio.duration);
      row.insertCell().textContent = [!cue.blob ? 'Missing audio' : cue.failed ? 'Check audio' : cue.active ? 'Playing' : '',
        timing(cue), duplicate ? 'Duplicate cue no.' : '', cue === selected ? 'Standby' : ''].filter(Boolean).join(' · ') || 'Ready';
      row.onclick = () => { if (!busy) { cancelFollow(); selected = cue; render(); $('rows').rows[i].querySelector('button').focus(); } };
    });
    $('empty').hidden = !!cues.length;
    $('go').disabled = !selected?.blob || busy;
    $('stop').disabled = !chain && !cues.some(c => c.active);
    $('editor').disabled = !selected || live || busy;
    $('up').disabled = index <= 0;
    $('down').disabled = index === cues.length-1;
    for (const key of ['number','name','notes','color','level','follow','delay']) {
      if (document.activeElement !== $(key) || $(key).value !== String(selected?.[key] ?? '')) $(key).value = selected?.[key] ?? '';
    }
    $('folderBtn').disabled = live || busy;
    $('linkAudio').hidden = !selected || !!selected.blob;
    $('open').disabled = $('add').disabled = live || busy;
    $('save').disabled = $('mode').disabled = $('print').disabled = !cues.length || busy;
    $('newShow').disabled = !cues.length || live || busy;
    $('save').disabled ||= cues.some(c => !c.blob);
    $('mode').textContent = live ? 'Return to edit mode' : 'Enter show mode';
    $('mode').setAttribute('aria-pressed',String(live));
    persist();
  }

  function makeCue(blob, settings, id = newId()) {
    const audio = new Audio();
    const url = blob ? URL.createObjectURL(blob) : null;
    const cue = {...clean(settings), id, blob, audio, url, active:false, failed:false, stored:false, run:0};
    audio.preload = 'metadata';
    audio.volume = cue.level / 100;
    audio.onloadedmetadata = render;
    audio.onended = () => {
      if (!cue.active) return;
      cue.active = false;
      if (chain?.source === cue) {
        const pending = chain;
        tell('Auto-follow · ' + label(pending.next) + ' in ' + pending.delay + 's · Stop all to cancel');
        pending.timer = setTimeout(() => {
          if (chain !== pending) return;
          cancelFollow();
          if (selected === pending.next && !busy && selected.blob && !selected.failed) go(true);
          else { render(); tell('Auto-follow paused. Check the standby cue.'); }
        }, pending.delay * 1000);
      }
      render();
    };
    audio.onerror = () => { if (chain?.source === cue) cancelFollow(); cue.failed = true; cue.active = false; render(); };
    if (url) audio.src = url;
    return cue;
  }
  function stop(cue) { cue.run++; cue.audio.pause(); cue.active = false; }
  function dispose(cue) {
    stop(cue);
    cue.audio.onloadedmetadata = cue.audio.onerror = cue.audio.onended = null;
    cue.audio.removeAttribute('src'); cue.audio.load(); if (cue.url) URL.revokeObjectURL(cue.url);
  }

  // ---- Autosave: the show lives in this browser between classes (IndexedDB; audio stored once per cue).
  const store = (() => {
    if (!('indexedDB' in window)) return null;
    let db;
    const req = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
    const open = () => db ??= new Promise((resolve, reject) => {
      const r = indexedDB.open(window.showProduction.draftKey('classroomos-show-cue-desk'), 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('show'); r.result.createObjectStore('audio'); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return {
      async load() {
        const t = (await open()).transaction(['show','audio']);
        const show = await req(t.objectStore('show').get('current'));
        if (!show || !Array.isArray(show.cues)) return null;
        const audio = t.objectStore('audio');
        const blobs = await Promise.all(show.cues.map(c => typeof c.id === 'string' ? req(audio.get(c.id)) : null));
        return { show, blobs };
      },
      async save(record, fresh) {
        const t = (await open()).transaction(['show','audio'], 'readwrite');
        const done = new Promise((resolve, reject) => { t.oncomplete = resolve; t.onerror = t.onabort = () => reject(t.error); });
        const audio = t.objectStore('audio');
        for (const [id, blob] of fresh) audio.put(blob, id);
        t.objectStore('show').put(record, 'current');
        const keep = new Set(record.cues.map(c => c.id));
        for (const key of await req(audio.getAllKeys())) if (!keep.has(key)) audio.delete(key);
        return done;
      }
    };
  })();
  let saveTimer = 0, saving = Promise.resolve(), storeOk = !!store;
  function persist() {
    if (!store || !ready) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const record = { version:1, sessionName, selected:cues.indexOf(selected),
        cues: cues.map(({id,number,name,filename,color,notes,follow,delay,level}) => ({id,number,name,filename,color,notes,follow,delay,level})) };
      const fresh = cues.filter(c => c.blob && !c.stored);
      saving = saving.then(() => store.save(record, fresh.map(c => [c.id, c.blob])))
        .then(() => { fresh.forEach(c => { c.stored = true; }); storeOk = true; })
        .catch(() => { storeOk = false; tell('Could not save on this device (storage full or private browsing). Export the session ZIP to keep your show.'); });
    }, 400);
  }
  async function restore() {
    try {
      const saved = await store?.load();
      if (saved?.show.cues.length) {
        saved.show.cues.forEach((c, i) => {
          const blob = saved.blobs[i] instanceof Blob ? typed(saved.blobs[i], c.filename) : null;
          const cue = makeCue(blob, c, typeof c.id === 'string' ? c.id : newId());
          cue.stored = !!blob;
          cues.push(cue);
        });
        fillNumbers(cues);
        if (typeof saved.show.sessionName === 'string' && saved.show.sessionName) sessionName = saved.show.sessionName.slice(0, 80);
        selected = cues[saved.show.selected] ?? null;
        tell('Restored your show from this device · ' + cues.length + ' cues.');
      }
    } catch { storeOk = false; }
    ready = true; render();
  }

  // ---- Editing
  $('linkAudio').onclick = () => $('replacement').click();
  $('replacement').onchange = e => {
    const file = e.target.files[0];
    if (!file || !selected) return;
    const old = selected;
    selected = makeCue(file,{...old,filename:file.name});
    cues[cues.indexOf(old)] = selected; dispose(old);
    dirty = true; e.target.value = ''; render(); tell('Linked '+file.name);
  };
  // From the Script Reader (via the Show binder): a sound cue becomes a row waiting for its
  // audio ("Link audio"), with the standby and GO lines as its call notes; a note joins the
  // selected cue's notes.
  window.acceptScriptItem = item => {
    if (live || busy) throw Error('Return to edit mode first.');
    if (item.kind === 'note') {
      if (!selected) throw Error('Select the cue this note belongs to, then add it.');
      selected.notes = (selected.notes ? selected.notes + ' · ' : '') + item.note;
      selected.notes = selected.notes.slice(0, 500);
      dirty = true; render(); tell('Note added to cue ' + label(selected) + '.');
      return 'Note added to cue ' + label(selected) + '.';
    }
    const used = new Set(cues.map(c => String(c.number).trim()));
    const number = item.number && !used.has(String(item.number)) ? String(item.number) : nextNumber();
    const notes = [item.standby && 'Standby: ' + item.standby, 'GO: ' + item.trigger, item.note].filter(Boolean).join(' · ');
    const cue = makeCue(null, { number, name: item.action || item.label, filename: '', notes, color: item.dept === 'MIC' ? 'Violet' : 'Gray', level: 100 });
    cues.push(cue); selected ??= cue; dirty = true; render();
    tell('Added cue ' + label(cue) + ' from the script. Link its audio file.');
    return 'Added cue ' + label(cue) + '. Select it and choose Link audio.';
  };
  window.acceptScriptItem.kinds = ['cue', 'note'];
  $('add').onclick = () => $('files').click();
  $('files').onchange = event => {
    const added = [];
    for (const file of event.target.files) {
      const cue = makeCue(file, { number:nextNumber(), name:file.name.replace(/\.[a-z0-9]{1,5}$/i, ''), filename:file.name, notes:'', color:'Gray', level:100 });
      cues.push(cue); added.push(cue);
    }
    if (!added.length) return;
    selected ??= added[0]; dirty = true;
    event.target.value = ''; render(); tell('Imported '+added.length+' audio cues.');
  };
  for (const key of ['number','name','color','notes','level','follow','delay']) $(key).oninput = () => {
    if (!selected) return;
    const value = $(key).value;
    selected[key] = key === 'delay' ? Math.min(600, Math.max(0, Number(value) || 0)) : key === 'level' ? Math.min(100,Math.max(0,Number(value) || 0)) : value;
    selected.audio.volume = selected.level / 100; dirty = true; render();
  };
  for (const [id,step] of [['up',-1],['down',1]]) $(id).onclick = () => {
    const i = cues.indexOf(selected);
    cues.splice(i,1); cues.splice(i+step,0,selected); dirty = true; render();
  };
  $('remove').onclick = () => {
    const i = cues.indexOf(selected);
    dispose(selected); cues.splice(i,1); selected = cues[i] || cues[i-1] || null; dirty = true; render();
  };
  $('newShow').onclick = () => {
    if (!confirm('Clear the desk and start a new show? Export the session ZIP first if you want a copy.')) return;
    cues.forEach(dispose); cues.length = 0; selected = null; sessionName = 'sound-show'; dirty = false;
    render(); tell('New show · Import audio to begin.');
  };

  // ---- Running the show
  function go(automatic = false) {
    const cue = selected;
    if (!cue?.blob || busy) return;
    const now = performance.now();
    if (!automatic && now - lastGo < GO_LOCKOUT_MS) { tell('Double GO ignored. Leave a moment between GOs.'); return; }
    cancelFollow();
    lastGo = now;
    const run = ++cue.run;
    cue.audio.currentTime = 0; cue.active = true;
    selected = cues[cues.indexOf(cue)+1] || null;
    if (cue.follow === 'auto' && selected) chain = {source:cue, next:selected, delay:cue.delay};
    render();
    $('go').classList.add('fired'); setTimeout(() => $('go').classList.remove('fired'), 180);
    cue.audio.play().then(
      () => { if (cue.run === run) tell('GO · '+label(cue)); },
      () => { if (cue.run === run) { if (chain?.source === cue) cancelFollow(); cue.active = false; tell('Could not play '+cue.name+'. Select its row to retry or import a supported recording.'); render(); } });
  }
  $('go').onclick = () => go();
  $('stop').onclick = () => { cancelFollow(); cues.forEach(stop); render(); tell('Stopped all playback.'); };
  $('mode').onclick = () => { live = !live; render(); $('mode').blur(); tell(live ? 'Show mode · Space runs the standby cue.' : 'Edit mode'); };
  const typing = target => !!target?.closest?.('input,select,textarea,[contenteditable=""],[contenteditable="true"]');
  const isSpace = e => e.code === 'Space' || e.key === ' ';
  document.addEventListener('keydown',e => {
    if (e.altKey) return;
    if (e.metaKey || e.ctrlKey) {
      const action = {o:'open',s:'save'}[e.key.toLowerCase()];
      if (action && !e.shiftKey) { e.preventDefault(); if (!e.repeat && !$(action).disabled) $(action).click(); }
      return;
    }
    if (typing(e.target)) return;
    if (e.key === 'Escape') $('stop').click();
    // In show mode Space is GO wherever focus is (a clicked row, a button), as on a real desk.
    // Cancelling keydown and keyup stops the focused button from also being pressed.
    if (live && isSpace(e)) { e.preventDefault(); if (!e.repeat) go(); }
  });
  document.addEventListener('keyup', e => { if (live && isSpace(e) && !typing(e.target)) e.preventDefault(); });

  // ---- Files
  async function packageShow() {
      const zip = new JSZip();
      const list = cues.map(({number,name,filename,color,notes,follow,delay,level,blob},i) => {
        const ext = extension(filename);
        const path = 'audio/'+(i+1)+(ext ? '.'+ext : '');
        zip.file(path,blob); return {number:String(number).trim(),name,filename,color,notes,follow,delay,level,path};
      });
      zip.file('show.json',JSON.stringify({version:1,cues:list}));
      return zip.generateAsync({type:'blob'});
  }
  window.captureShowDocument = async () => {
    if (!cues.length) throw Error('Import an audio cue before attaching this session.');
    if (!ready || busy || live || cues.some(cue => !cue.blob)) throw Error('Finish loading, leave Show mode, and link missing audio before attaching this session.');
    const reference = selected ? [label(selected), selected.filename, selected.notes].filter(Boolean).join(' · ') : sessionName;
    return { name: sessionName+'.zip', reference, file: await packageShow() };
  };
  $('save').onclick = async () => {
    busy = true; render(); tell('Packing audio…');
    try {
      const data = await packageShow();
      const url = URL.createObjectURL(data), link = document.createElement('a');
      link.href = url; link.download = sessionName+'.zip'; link.click(); setTimeout(() => URL.revokeObjectURL(url),60000);
      dirty = false; tell('Show packaged with '+cues.length+' audio files.');
    } catch { tell('Could not package this show. Your cues are still here.'); }
    finally { busy = false; render(); }
  };
  $('open').onclick = () => $('archive').click();
  $('folderBtn').onclick = () => $('folder').click();
  $('archive').onchange = $('folder').onchange = async event => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    const candidates = files.filter(f => /\.qlab5$/i.test(f.name)).sort((a,b) =>
      a.webkitRelativePath.split('/').length - b.webkitRelativePath.split('/').length);
    const file = event.target === $('folder') ? candidates[0] : files[0];
    if (!file) return tell('Choose the project folder containing the .qlab5 workspace.');
    if (candidates[1] && candidates[1].webkitRelativePath.split('/').length === file.webkitRelativePath.split('/').length)
      return tell('Multiple workspaces found. Choose one .qlab5 with Open session.');
    // The saved show is replaced too, so ask whenever there is one.
    if (cues.length && !confirm('Replace the current cue list? Export the session ZIP first if you want a copy.')) return;
    const loaded = []; busy = true; render(); tell('Opening session…');
    let report = 'Session opened.';
    try {
      if (/\.qlab5$/i.test(file.name)) {
        const project = readQLab5(await file.arrayBuffer());
        if (!project.cues.length) throw Error('This workspace contains no audio cues.');
        const base = file.webkitRelativePath.slice(0,-file.name.length);
        for (const c of project.cues) {
          const matches = files.filter(f => f.name === c.filename);
          const media = matches.find(f => f.webkitRelativePath === base+c.path) || (matches.length === 1 && matches[0]);
          loaded.push(makeCue(media || null, c));
        }
        const missing = loaded.filter(c => !c.blob).length;
        report = loaded.length+' audio cues imported · '+missing+' missing files · '+project.skipped+' other cues skipped. Review levels and timing before playback.';
      } else {
        const zip = await JSZip.loadAsync(file);
        const show = JSON.parse(await zip.file('show.json').async('string'));
        if (show.version !== 1 || !Array.isArray(show.cues) || !show.cues.length) throw Error();
        for (const c of show.cues) {
          if (![c.name,c.filename,c.notes,c.path].every(v => typeof v === 'string') || !Object.hasOwn(palette,c.color) || !Number.isFinite(c.level) || c.level<0 || c.level>100) throw Error();
          loaded.push(makeCue(typed(await zip.file(c.path).async('blob'), c.filename), c));
        }
      }
      sessionName = file.name.replace(/\.(zip|qlab5)$/i,'') || 'sound-show';
      cues.forEach(dispose); cues.splice(0,cues.length);
      for (const cue of loaded) { if (!String(cue.number).trim()) cue.number = nextNumber(); cues.push(cue); }
      selected = cues[0]; dirty = /\.qlab5$/i.test(file.name); tell(report);
    } catch { loaded.forEach(dispose); tell('Could not open this session. Choose a Cue Desk ZIP or a QLab 5 workspace containing audio cues.'); }
    finally { busy = false; render(); }
  };

  // ---- Printable cue sheet for the prompt book (also used by the site's Print pill).
  function fillPrintSheet() {
    const sheet = $('print-sheet');
    const total = cues.reduce((sum, c) => sum + (Number.isFinite(c.audio.duration) ? c.audio.duration : 0), 0);
    const h = document.createElement('h2');
    h.textContent = 'Sound cue sheet · ' + sessionName;
    const meta = document.createElement('p');
    meta.className = 'cue-print-meta';
    meta.textContent = cues.length + ' cues · ' + duration(total) + ' of audio · printed ' + new Date().toLocaleDateString();
    const table = document.createElement('table');
    table.innerHTML = '<colgroup><col class="n"><col class="name"><col class="go"><col class="c"><col class="l"><col class="d"></colgroup>'
      + '<thead><tr><th>Cue</th><th>Name</th><th>Standby / GO on</th><th>Color</th><th>Level</th><th>Length</th></tr></thead>';
    const body = table.createTBody();
    for (const c of cues) {
      const row = body.insertRow();
      row.style.setProperty('--stripe', palette[c.color]);
      for (const text of [c.number, c.name, [c.notes,timing(c)].filter(Boolean).join(' · ') || '—', c.color, c.level + '%', duration(c.audio.duration)]) row.insertCell().textContent = text;
    }
    if (!cues.length) body.insertRow().insertCell().textContent = 'No cues yet.';
    sheet.replaceChildren(h, meta, table);
  }
  window.addEventListener('beforeprint', fillPrintSheet);
  $('print').onclick = () => { fillPrintSheet(); window.print(); };

  window.addEventListener('beforeunload',e => { if (dirty && !storeOk) { e.preventDefault(); e.returnValue = ''; } });
  render();
  restore();
})();

import { records, newId, addRecords, updateFile, deleteFile, purge, migrateStudio } from './store.mjs';
import { $, el, download, safeName } from './ui.mjs';
import { backup, unpack } from './backup.mjs';

const apps = { doc:'writer', deck:'slides', book:'data-studio' };
const view = $('#view'), folder = $('#folders'), search = $('#searchFiles'), list = $('#recent');
const kind = $('#fileKind');
let items = [], folders = [];
const message = text => { $('#fileStatus').textContent = text; };
const option = (value, label) => el('option', { value, textContent:label });
async function run(action) {
  try { await action(); }
  catch (error) { message(error.message || 'Could not update browser storage.'); }
}
async function refresh(selected = folder.value) {
  items = (await records()).sort((a,b) => b.updated - a.updated);
  folders = items.filter(f => f.kind === 'folder').sort((a,b) => a.title.localeCompare(b.title));
  folder.replaceChildren(option('', 'All folders'), option('none','Unfiled'), ...folderOptions());
  folder.value = selected;
  render();
}
function folderOptions() {
  return folders.map(f => option(f.id, f.title));
}
function preview(file) {
  const { data, kind } = file;
  const thumb = el('span', { className:'file-thumb ' + kind, 'aria-hidden':'true' });
  if (kind === 'doc') {
    const template = el('template');
    template.innerHTML = data.html;
    thumb.textContent = template.content.textContent.slice(0,150) || 'Blank page';
  } else if (kind === 'deck') {
    const first = data.slides[0];
    thumb.textContent = first?.elements?.find(e => e.type === 'text' && e.text)?.text?.slice(0,55) || 'Title slide';
  } else {
    const cells = data.project.sheets[0].cells;
    for (const r of [1,2,3]) for (const c of ['A','B','C']) {
      thumb.append(el('span', { textContent:String(cells[c+r] ?? '').slice(0,10) }));
    }
  }
  return thumb;
}
function row(file) {
  const name = file.title || 'Untitled';
  const slug = apps[file.kind];
  const line = el('li', { className:'file-row' });
  const label = file.deleted ? el('div') : el('a', { href:slug + '.html?file=' + encodeURIComponent(file.id) });
  label.append(preview(file), el('span', {}, el('strong', {}, name),
    el('small', {}, new Date(file.deleted || file.updated).toLocaleString())));
  line.append(label);
  function button(text, action) {
    const control = el('button', { type:'button', textContent:text, ariaLabel:text + ' ' + name });
    control.onclick = () => run(async () => {
      await action();
      await refresh();
    });
    line.append(control);
    return control;
  }
  if (file.deleted) {
    button('Restore', async () => {
      await updateFile(file.id, { deleted:null });
      message(name + ' restored to My files.');
    });
    button('Delete forever', async () => {
      if (confirm('Permanently delete “' + name + '” and its recovery copy?')) await purge(file.id);
    });
    return line;
  }
  button(file.starred ? '★' : '☆', () => updateFile(file.id, { starred:!file.starred }))
    .setAttribute('aria-label', (file.starred ? 'Unstar ' : 'Star ') + name);
  const move = el('select', { ariaLabel:'Move ' + name + ' to folder' }, option('', 'Unfiled'), ...folderOptions());
  move.value = file.folder || '';
  move.onchange = () => run(async () => {
    await updateFile(file.id, { folder:move.value });
    await refresh();
    message(name + ' moved to ' + move.selectedOptions[0].textContent + '.');
  });
  line.append(move);
  const actions = el('select', { ariaLabel:'Actions for ' + name }, option('','Actions…'),
    option('rename','Rename'), option('copy','Duplicate'), option('backup','Back up file'));
  if (file.previous) actions.append(option('recover','Recover copy · ' + new Date(file.previous.updated).toLocaleString()));
  actions.append(option('trash','Move to Trash'));
  actions.onchange = () => run(async () => {
    const choice = actions.value;
    actions.value = '';
    if (!choice) return;
    if (choice === 'rename') {
      const title = prompt('File name', name)?.trim();
      if (title) await updateFile(file.id, { title:title.slice(0,80) });
    } else if (choice === 'trash') {
      await deleteFile(file.id);
      message(name + ' moved to Trash. Choose Trash to restore it.');
    } else if (choice === 'backup') {
      save([file], name);
    } else {
      const source = choice === 'recover' ? file.previous : file;
      await addRecords([{ id:newId(), kind:file.kind, folder:file.folder, updated:Date.now(), saved:true,
        title:(choice === 'recover' ? 'Recovered · ' : 'Copy · ') + source.title, data:source.data }]);
      message('Created a separate copy in My files.');
    }
    await refresh();
  });
  line.append(actions);
  return line;
}
function render() {
  const project = folders.find(f => f.id === folder.value);
  $('#editFolder').hidden = $('#removeFolder').hidden = !project;
  $('#backup').textContent = project ? 'Back up folder' : 'Back up all files';
  const matches = items.filter(f => apps[f.kind] && (!kind.value || kind.value === f.kind) && !!f.deleted === (view.value === 'trash') &&
    (view.value !== 'stars' || f.starred) && (!folder.value || (f.folder || 'none') === folder.value) &&
    (f.title || 'Untitled').toLowerCase().includes(search.value.trim().toLowerCase()));
  list.replaceChildren(...matches.map(row));
  $('#fileCount').textContent = matches.length + (matches.length === 1 ? ' file' : ' files');
  const filtered = !!(folder.value || search.value || kind.value);
  $('#clearFilters').hidden = !filtered;
  if (!matches.length) {
    const hint = filtered ? 'No matches. Try clearing the filters.'
      : view.value === 'trash' ? 'Trash is empty.'
      : view.value === 'stars' ? 'Star a file in My files to find it here.'
      : 'Open Writer, Data Studio or Slides above and save your first project here.';
    list.append(el('li', { className:'empty-files' }, hint));
  }
}
function save(files, title) {
  download(new Blob([backup(files)], { type:'application/json' }), safeName(title + '.officeos','json'));
}
$('#backup').onclick = () => run(async () => {
  const project = folders.find(f => f.id === folder.value);
  const all = (await records()).filter(f => !f.deleted && (!project || f.id === project.id || f.folder === project.id));
  if (!all.length) return message('No files to back up.');
  save(all, project?.title || 'OfficeOS');
});
$('#restore').onclick = () => $('#archive').click();
$('#archive').onchange = event => run(async () => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const copies = unpack(await file.text());
  await addRecords(copies);
  view.value = 'all';
  kind.value = search.value = '';
  await refresh('');
  message('Backup imported as copies. Original files are unchanged.');
});
$('#createFolder').onclick = () => run(async () => {
  const title = prompt('Project folder name')?.trim().slice(0,80);
  if (!title) return;
  await addRecords([{ id:newId(), kind:'folder', title, updated:Date.now() }]);
  view.value = 'all';
  kind.value = search.value = '';
  await refresh('');
  message('Choose ' + title + ' beside a file to move it there.');
});
$('#editFolder').onclick = () => run(async () => {
  const title = prompt('Folder name', folder.selectedOptions[0].textContent)?.trim();
  if (title) await updateFile(folder.value, { title:title.slice(0,80) });
  await refresh();
});
$('#removeFolder').onclick = () => run(async () => {
  if (items.some(f => f.folder === folder.value)) return message('Move files out of this folder first, including files in Trash.');
  await deleteFile(folder.value);
  await purge(folder.value);
  await refresh('');
});
$('#clearFilters').onclick = () => {
  folder.value = kind.value = search.value = '';
  render();
  search.focus();
};
search.oninput = kind.onchange = view.onchange = folder.onchange = render;
for (const link of document.querySelectorAll('a[href="#files"]')) link.onclick = () => {
  view.value = link.dataset.view || 'all';
  folder.value = kind.value = search.value = '';
  render();
};
$('a[href="#tips"]').onclick = () => { $('#tips').open = true; };
window.addEventListener('pageshow', e => { if (e.persisted) run(() => refresh()); });
window.addEventListener('focus', () => run(() => refresh()));
await run(migrateStudio);
await run(() => refresh());

$('#resetSkills').onclick = () => {
  if (!confirm('Clear the three completion marks in this browser? Practice files will stay in My files.')) return;
  for (const link of document.querySelectorAll('[data-skill]')) {
    localStorage.removeItem('office:complete:' + link.dataset.skill);
    link.querySelector('small')?.remove();
  }
  showSkills();
};
function showSkills() {
  for (const link of document.querySelectorAll('[data-skill]')) {
    if (localStorage.getItem('office:complete:' + link.dataset.skill) && !link.querySelector('small'))
      link.append(el('small', {}, ' ✓ Complete'));
  }
  $('#resetSkills').hidden = !document.querySelector('[data-skill] small');
}
window.addEventListener('pageshow', showSkills);
showSkills();

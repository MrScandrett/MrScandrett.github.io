import { newId } from './store.mjs';

function encode(bytes) {
  let binary = '';
  for (let i=0; i<bytes.length; i+=32768) binary += String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(binary);
}

export function backup(items) {
  const files = items.filter(f => !f.deleted).map(({ id, kind, title, updated, folder, starred, data }) => ({
    id, kind, title, updated, folder, starred,
    data: kind === 'book' && data.database ? { ...data, database: encode(new Uint8Array(data.database)) } : data
  }));
  return JSON.stringify({ format:'OfficeOS-1', files });
}

// Always restore as copies, including fresh folder IDs. Never trust incoming IDs.
export function unpack(text) {
  const { format, files } = JSON.parse(text);
  const invalid = () => { throw new Error('Invalid OfficeOS backup. No files imported.'); };
  if (format !== 'OfficeOS-1' || !Array.isArray(files) || !files.length) invalid();
  const folders = new Map();
  for (const f of files) if (f?.kind === 'folder') folders.set(f.id,newId());
  return files.map(f => {
    if (!f || typeof f.title !== 'string' || !['doc','deck','book','folder'].includes(f.kind)) invalid();
    const { kind, data } = f;
    if (kind === 'doc' && typeof data?.html !== 'string') invalid();
    if (kind === 'deck' && (!Array.isArray(data?.slides) || !data.slides.length ||
        data.slides.some(s => !Array.isArray(s?.elements) || s.elements.some(e =>
          !e || (e.type === 'text' && typeof e.text !== 'string'))))) invalid();
    if (kind === 'book') {
      const sheets = data?.project?.sheets;
      if (!Array.isArray(sheets) || !sheets.length || sheets.length > 20 ||
          sheets.some(s => !s?.cells || typeof s.cells !== 'object' || s.rows > 10000 || s.cols > 52 ||
            Object.keys(s.cells).some(key => !/^(?:[A-Z]|A[A-Z])(?:[1-9][0-9]{0,3}|10000)$/.test(key)))) invalid();
      if (data.database != null) {
        if (typeof data.database !== 'string') invalid();
        data.database = Uint8Array.from(atob(data.database), c => c.charCodeAt(0));
      }
    }
    return { id:kind === 'folder' ? folders.get(f.id) : newId(), kind, data,
      title:f.title.slice(0,80), updated:Date.now(), folder:folders.get(f.folder), starred:!!f.starred, saved:true };
  });
}

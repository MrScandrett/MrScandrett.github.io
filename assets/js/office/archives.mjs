// Read ZIP entries on demand. Bound actual output as well as declared sizes.
const maxBytes = 100 * 1024 ** 2;
const maxFiles = 250;
function checkCount(count,bytes) {
  if (!count) throw Error('There are no files in this archive.');
  if (count>maxFiles || bytes>maxBytes) throw RangeError('Choose up to 250 files totaling 100 MB or less before and after compression.');
}

function checkedPath(name) {
  if (!name || /[\\:\x00-\x1f]/.test(name) || name.split('/').some(part=>!part || part==='.' || part==='..')) {
    throw Error('This ZIP contains an invalid file path. Choose another archive.');
  }
  return name;
}

function uniquePath(name,used) {
  checkedPath(name);
  const dot = name.lastIndexOf('.');
  const split = dot>name.lastIndexOf('/')+1 ? dot : name.length;
  let path = name, n = 2;
  while (used.has(path.toLowerCase())) path = name.slice(0,split)+' ('+(n++)+')'+name.slice(split);
  used.add(path.toLowerCase());
  return path;
}

function unpack(entry,expected,signal) {
  return new Promise((resolve,reject)=>{
    const stream = entry.internalStream('uint8array');
    const chunks = [];
    let size = 0;
    stream.on('data',chunk=>{
      size+=chunk.length;
      if (signal?.aborted || size>expected || size>maxBytes) {
        stream.pause();
        reject(Error('Extraction stopped. Check the file size and try again.'));
      } else chunks.push(chunk);
    }).on('error',reject).on('end',()=>{
      if (size!==expected) reject(Error('Incomplete ZIP entry.'));
      else resolve(new Blob(chunks,{type:'application/octet-stream'}));
    }).resume();
  });
}

export async function archiveEntries(files,open) {
  checkCount(files.length,files.reduce((sum,file)=>sum+file.size,0));
  const used = new Set();
  if (!open) return files.map(file=>({
    name:uniquePath(file.webkitRelativePath || file.name,used),size:file.size,
    read:async()=>file
  }));
  const zip = await globalThis.JSZip.loadAsync(await files[0].arrayBuffer());
  const entries = [];
  let bytes = 0;
  zip.forEach((path,entry)=>{
    if (entry.dir) return;
    const name = uniquePath(entry.unsafeOriginalName ?? path,used);
    // JSZip represents empty entries as promises without compressed metadata.
    const size = entry._data.uncompressedSize ?? 0;
    if (!Number.isSafeInteger(size) || size<0) throw Error('Invalid file size.');
    bytes+=size;
    entries.push({name,size,read:signal=>unpack(entry,size,signal)});
    checkCount(entries.length,bytes);
  });
  checkCount(entries.length,bytes);
  return entries;
}

export async function packEntries(entries,level,signal,progress) {
  checkCount(entries.length,entries.reduce((sum,item)=>sum+item.size,0));
  const zip = new globalThis.JSZip();
  for (const item of entries) {
    signal.throwIfAborted();
    const blob = await item.read(signal);
    zip.file(item.name,await blob.arrayBuffer(),{createFolders:false});
  }
  signal.throwIfAborted();
  return new Promise((resolve,reject)=>{
    const stream = zip.generateInternalStream({
      type:'uint8array',compression:level?'DEFLATE':'STORE',compressionOptions:{level}
    });
    const chunks = [];
    stream.on('data',(chunk,meta)=>{
      if (signal.aborted) {
        stream.pause();
        reject(Error('Canceled'));
        return;
      }
      chunks.push(chunk);
      progress(Math.floor(meta.percent));
    }).on('error',reject).on('end',()=>resolve(new Blob(chunks,{type:'application/zip'}))).resume();
  });
}

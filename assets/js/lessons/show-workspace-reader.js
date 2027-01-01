// Read only the plist fields needed for audio cue sheets. Keyed archive UIDs
// index the Foundation object array, separately from plist object references.
function readShowWorkspace(buffer) {
  function archive(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const uint = (offset, size) => {
      if (size < 1 || size > 8) throw Error('Invalid integer width');
      let n = 0;
      for (let i = 0; i < size; i++) n = n * 256 + view.getUint8(offset+i);
      if (!Number.isSafeInteger(n)) throw Error('Invalid object offset');
      return n;
    };
    const decode = (encoding, pos, size) => new TextDecoder(encoding).decode(bytes.subarray(pos,pos+size));
    if (decode('ascii',0,8) !== 'bplist00') throw Error('Expected a binary .qlab5 workspace');
    const trailer = bytes.length-32, width = uint(trailer+6,1), ref = uint(trailer+7,1);
    const count = uint(trailer+8,8), offsets = uint(trailer+24,8);
    if (offsets + count*width > trailer) throw Error('Invalid plist index');
    function object(index) {
      if (index >= count) throw Error('Invalid plist reference');
      let pos = uint(offsets+index*width,width);
      const marker = uint(pos++,1), type = marker>>4;
      let n = marker & 15;
      if (n === 15 && type >= 4 && type !== 8) {
        const tag = uint(pos++,1);
        if ((tag>>4) !== 1) throw Error('Invalid length');
        const size = 2**(tag&15); n = uint(pos,size); pos += size;
      }
      if (type === 8) return {uid:uint(pos,n+1)};
      if (type === 0) return n === 9;
      if (type === 1) return n > 3 ? null : n === 3 ? Number(view.getBigInt64(pos)) : uint(pos,2**n);
      if (type === 2) return n === 2 ? view.getFloat32(pos) : view.getFloat64(pos);
      if (type === 4) return bytes.subarray(pos,pos+n);
      if (type === 5 || type === 6) return decode(type===5?'utf-8':'utf-16be',pos,type===5?n:n*2);
      if (pos+n*ref*(type===13?2:1)>offsets) throw Error('Invalid collection');
      const at = i => object(uint(pos+i*ref,ref));
      if (type === 10) return Array.from({length:n},(_,i)=>at(i));
      if (type === 13) {
        const dict = Object.create(null);
        for (let i=0;i<n;i++) dict[at(i)] = at(n+i);
        return dict;
      }
      return null;
    }
    const plist = object(uint(trailer+16,8));
    const get = v => v?.uid === undefined ? v : v.uid ? plist.$objects[v.uid] : null;
    return {root:get(plist.$top.root),get};
  }
  const outer = archive(new Uint8Array(buffer));
  const idx = outer.root['NS.keys'].findIndex(k=>outer.get(k)==='cueLists');
  const packed = outer.get(outer.root['NS.objects'][idx]);
  const {root,get} = archive(packed['NS.data'] || packed);
  const string = value => {
    const v = get(value);
    return typeof v === 'string' ? v : v ? string(v['NS.string'] ?? v.NSString) : '';
  };
  const cues = [], visited = new Set();
  let skipped = 0;
  function walk(cue) {
    if (!cue || visited.has(cue)) return;
    visited.add(cue);
    const children = get(cue.cues)?.['NS.objects'];
    if (children) { children.forEach(child=>walk(get(child))); return; }
    if (get(cue.$class)?.$classname !== 'AudioCue') { skipped++; return; }
    const target = get(cue.fileTarget);
    const path = string(target?.relativePath) || string(target?.lastKnownPath);
    const filename = path.split('/').pop();
    cues.push({number:string(cue.number),name:string(cue.name)||filename||'Untargeted audio cue',filename,path,
      notes:string(cue.notes),color:string(cue.color),level:100});
  }
  walk(root);
  return {cues,skipped};
}

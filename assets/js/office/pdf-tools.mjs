// PDF.js keeps the source content for ordinary page extraction and merging.
export async function extract(pages) {
  const groups = [];
  for (const page of pages) {
    if (groups.at(-1)?.doc !== page.doc) groups.push({doc:page.doc, indices:[]});
    groups.at(-1).indices.push(page.number - 1);
  }
  const primary = groups[0].doc;
  const infos = await Promise.all(groups.map(async ({doc, indices}) => ({
    document: doc === primary ? null : await doc.getData(), includePages: indices
  })));
  const bytes = await primary.extractPages(infos);
  if (!bytes?.length) throw Error('Extraction failed');
  return bytes;
}

export async function render(item, canvas, scale, maxPixels) {
  const page = await item.doc.getPage(item.number);
  const rotation = (page.rotate + item.angle) % 360;
  const {width, height} = page.getViewport({scale:1, rotation});
  scale = Math.min(scale, Math.sqrt(maxPixels / (width * height)), 8192 / Math.max(width,height));
  const viewport = page.getViewport({scale, rotation});
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({canvas, viewport, background:'white'}).promise;
  page.cleanup();
  return {width, height};
}

// Each page uses a JPEG XObject at the original physical page size in points.
export async function rasterPdf(pages, compressed, makeCanvas = () => document.createElement('canvas')) {
  const parts = [], offsets = [0], encoder = new TextEncoder();
  let length = 0;
  function write(value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    parts.push(bytes);
    length += bytes.length;
    if (length > 150 * 1024 ** 2) throw RangeError();
  }
  function object(id, dict, stream) {
    offsets[id] = length;
    write(id + ' 0 obj\n<<' + dict);
    if (stream) {
      write(' /Length ' + stream.length + '>>\nstream\n');
      write(stream);
      write('\nendstream');
    } else write('>>');
    write('\nendobj\n');
  }
  write('%PDF-1.4\n%âãÏÓ\n');
  object(1, '/Type /Catalog /Pages 2 0 R');
  object(2, '/Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_,i) => (3+i*3)+' 0 R').join(' ') + ']');
  for (const [i,item] of pages.entries()) {
    const canvas = makeCanvas();
    const {width,height} = await render(item, canvas, compressed ? 1.35 : 2.5, 8000000);
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',compressed ? .63 : .94));
    if (blob?.type !== 'image/jpeg') throw Error('JPEG unavailable');
    const id = 3+i*3, size = width.toFixed(3)+' '+height.toFixed(3);
    object(id, '/Type /Page /Parent 2 0 R /MediaBox [0 0 '+size+'] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R');
    object(id+1, '/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width '+canvas.width+' /Height '+canvas.height, new Uint8Array(await blob.arrayBuffer()));
    object(id+2, '', encoder.encode('q '+width.toFixed(3)+' 0 0 '+height.toFixed(3)+' 0 0 cm /Im Do Q'));
    canvas.width = 0;
  }
  const start = length;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}

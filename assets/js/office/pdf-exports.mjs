import {docxParts,xml} from './docx.mjs';
import {zipBlob} from './ui.mjs';
import {render} from './pdf-tools.mjs';

export const textFormats = ['docx','txt','md','html'];
export const imageFormats = ['png','jpg'];

async function readText(item) {
  const page = await item.doc.getPage(item.number);
  try {
    const {items} = await page.getTextContent();
    let text = '', previous;
    for (const part of items) {
      if (typeof part.str !== 'string') continue;
      if (previous && !text.endsWith('\n')) {
        const [a,b,,,x,y] = previous.transform;
        const size = Math.hypot(a,b) || 1;
        const dx = part.transform[4]-x, dy = part.transform[5]-y;
        // Compare the two positions along and perpendicular to the text baseline.
        if (Math.abs(a*dy-b*dx)/size > size*.65) text += '\n';
        else if ((a*dx+b*dy)/size - previous.width > size*.15 &&
          !/\s$/.test(text) && !/^\s/.test(part.str)) text += ' ';
      }
      text += part.str;
      if (part.hasEOL) text += '\n';
      previous = part;
    }
    return text.trim();
  } finally { page.cleanup(); }
}

function documentBlob(texts,ext,title) {
  if (ext === 'docx') {
    const blocks = [];
    for (const text of texts) {
      if (blocks.length) blocks.push({type:'pagebreak'});
      const runs = [];
      for (const line of text.split('\n')) {
        if (runs.length) runs.push({br:true});
        runs.push({text:line});
      }
      blocks.push({runs});
    }
    return zipBlob(docxParts(blocks,{title}),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }
  if (ext === 'html') {
    const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+xml(title)+'</title>'+
      '<style>body{max-width:72ch;margin:auto;padding:2rem;font:17px/1.6 system-ui}section{white-space:pre-wrap;overflow-wrap:anywhere}section+section{margin-top:2em;border-top:1px solid #aaa;break-before:page}</style></head><body>'+
      texts.map(text=>'<section dir="auto">'+xml(text)+'</section>').join('')+'</body></html>';
    return new Blob([html],{type:'text/html;charset=utf-8'});
  }
  if (ext === 'md') {
    const md = texts.map((text,i) => '## Page '+(i+1)+'\n\n'+text
      .replace(/[\\`*_{}[\]()<>#+.!|~&=-]/g,'\\$&').replace(/\n/g,'  \n')).join('\n\n');
    return new Blob([md],{type:'text/markdown;charset=utf-8'});
  }
  return new Blob([texts.join('\n\f\n')],{type:'text/plain;charset=utf-8'});
}

async function pageImage(item,ext,scale) {
  const canvas = document.createElement('canvas');
  try {
    await render(item,canvas,scale,12000000);
    const mime = ext==='jpg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,mime,.93));
    if (blob?.type !== mime) throw Error();
    return blob;
  } finally { canvas.width = 0; }
}

export async function convertPages(list,ext,title,scale,progress) {
  const images = imageFormats.includes(ext);
  const texts = [], parts = {};
  let bytes = 0, missing = 0;
  for (const [index,item] of list.entries()) {
    progress(index+1);
    if (images) {
      const image = await pageImage(item,ext,scale);
      if (list.length === 1) return {blob:image,suffix:'-page-'+item.number+'.'+ext};
      bytes += image.size;
      if (bytes > 150*1024**2) throw RangeError();
      parts['page-'+String(index+1).padStart(3,'0')+'.'+ext] = await image.arrayBuffer();
    } else {
      const text = await readText(item);
      if (!text) missing++;
      texts.push(text || '[No selectable text on this page]');
    }
  }
  if (images) {
    const zip = new globalThis.JSZip();
    for (const [path,data] of Object.entries(parts)) zip.file(path,data);
    return {blob:await zip.generateAsync({type:'blob'}),suffix:'-pages.zip'};
  }
  if (missing === list.length) return {missing};
  return {blob:await documentBlob(texts,ext,title),suffix:'.'+ext,missing};
}

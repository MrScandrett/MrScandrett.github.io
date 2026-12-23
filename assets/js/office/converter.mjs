import { unzip } from './ui.mjs';
import { htmlFromDocx } from './docx.mjs';
import { cleanHtml } from './sanitize.mjs';

const $ = selector => document.querySelector(selector);
const sheet = $('#sheet'), desk = $('.desk'), status = $('[role=status]');
const input = $('input[type=file]'), save = $('#save'), clear = $('#clear');
const warning = status.textContent;
const title = document.title;
let revision = 0;
const format = $('#format'), hint = $('#hint'), printHint = hint.innerHTML;
let urls = [];

import {encodeImage} from './image-codecs.mjs';
const limit = $('#limit'), quality = $('#quality');
const controls = [format,limit,quality];
const probe = document.createElement('canvas');
probe.width = probe.height = 1;
for (const type of ['AVIF','HEIC','WebP']) {
  const mime = 'image/'+type.toLowerCase();
  if (probe.toBlob) probe.toBlob(blob => {
    if (blob?.type === mime) {
      const option = [...format.options].find(o => o.value === type);
      option.disabled = option.hidden = false;
    }
  },mime);
}
quality.oninput = () => $('#percent').textContent = quality.value+'%';

function updateOutput() {
  const type = format.value, pdf = type === 'PDF';
  const batch = sheet.querySelectorAll('img').length > 1;
  $('#paperRow').hidden = !pdf;
  $('#limitRow').hidden = pdf || type === 'ICO';
  $('#qualityRow').hidden = !['JPG','WebP','AVIF','HEIC'].includes(type);
  save.textContent = pdf ? 'Print / Save as PDF' : 'Download ' + type + (batch ? ' ZIP' : '');
  if (pdf) hint.innerHTML = printHint;
  else hint.textContent = 'Still images only. ' + ({
    JPG:'Transparent areas turn white.', BMP:'Uncompressed. Transparent areas turn white.',
    ICO:'256 × 256 icon with transparent padding.', GIF:'Limited colors and binary transparency.',
    SVG:'Embeds a PNG in SVG. Does not trace vector paths.'
  }[type] || 'Aspect ratio is preserved.');
  sheet.classList.toggle('single-image', !pdf);
  layout();
}
format.onchange = updateOutput;

async function downloadImage() {
  const current = revision, type = format.value;
  const images = [...sheet.querySelectorAll('img')];
  const batch = images.length > 1;
  save.disabled = true;
  controls.forEach(control => control.disabled = true);
  try {
    const zip = batch && new window.JSZip();
    let blob, name, bytes = 0;
    for (const [i,img] of images.entries()) {
      status.textContent = 'Converting image '+(i+1)+' of '+images.length+'…';
      blob = await encodeImage(img,type,Number(limit.value)||Infinity,Number(quality.value)/100);
      if (current !== revision) return;
      name = img.alt.replace(/\.[^.]+$/, '').replace(/[\\/]/g,'_')+'.'+type.toLowerCase();
      if (batch) {
        bytes += blob.size;
        if (bytes > 150*1024**2) throw RangeError();
        zip.file(String(i+1).padStart(2,'0')+'-'+name,await blob.arrayBuffer());
        if (current !== revision) return;
      }
    }
    if (batch) {
      name = 'images-'+type.toLowerCase()+'.zip';
      blob = await zip.generateAsync({type:'blob'});
    }
    if (current !== revision) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
    status.textContent = name+' · '+sizeLabel(blob.size);
  } catch (error) {
    if (current === revision) status.textContent = error instanceof RangeError ?
      'Batch too large. Reduce the image size or choose fewer files.' :
      'Could not encode ' + type + '. Try PNG or a smaller image.';
  } finally {
    if (current === revision) {
      save.disabled = false;
      controls.forEach(control => control.disabled = false);
    }
  }
}

async function loadImages(files, current) {
  if (files.length > 12 || files.reduce((sum, file) => sum + file.size, 0) > 40 * 1024 ** 2) {
    status.textContent = 'Choose up to 12 images totaling 40 MB or less.';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Preparing preview…';
  const pages = document.createDocumentFragment();
  let pixels = 0;
  try {
    for (const file of files) {
      const img = new Image();
      img.alt = file.name;
      img.src = URL.createObjectURL(/\.svg$/i.test(file.name) ? file.slice(0,file.size,'image/svg+xml') : file);
      urls.push(img.src);
      await img.decode();
      if (current !== revision) return;
      pixels += img.naturalWidth * img.naturalHeight;
      if (pixels > 64000000 || img.naturalWidth * img.naturalHeight > 25000000) {
        throw new RangeError();
      }
      const page = document.createElement('div');
      page.append(img);
      pages.append(page);
    }
    sheet.className = 'photos';
    sheet.append(pages);
    document.title = files[0].name.replace(/\.[^.]+$/, '');
    $('#formatRow').hidden = false;
    const first = sheet.querySelector('img');
    status.textContent = files.length === 1
      ? first.alt + ' · ' + first.naturalWidth + ' × ' + first.naturalHeight + ' px'
      : files.length + ' images · Choose a multi-page PDF or download converted images as a ZIP.';
    save.disabled = false;
    layout();
  } catch (error) {
    if (current !== revision) return;
    reset();
    status.textContent = error instanceof RangeError ? 'Limit images to 25 megapixels each and 64 megapixels total.' : 'Could not decode an image. HEIC and AVIF require browser support. Try PNG or JPG.';
  }
}

function layout() {
  const a4 = $('#size').value === 'A4';
  const slides = sheet.classList.contains('slides');
  const book = sheet.classList.contains('workbook');
  $('#paper').textContent = slides ? '@page {size:1280px 720px;margin:0}' :
    '@page {size:' + (a4 ? 'A4' : 'letter') + (book ? ' landscape;margin:.45in}' : ';margin:.75in}');
  sheet.style.setProperty('--width', a4 ? '210mm' : '8.5in');
  sheet.style.setProperty('--height', a4 ? '297mm' : '11in');
  if (book) {
    sheet.style.setProperty('--width', a4 ? '297mm' : '11in');
    sheet.style.setProperty('--height', a4 ? '210mm' : '8.5in');
  }
  sheet.style.zoom = Math.min(1, Math.max(.2, (desk.clientWidth - 40) / sheet.offsetWidth));
}
new ResizeObserver(layout).observe(desk);
$('#size').onchange = layout;
layout();

function reset() {
  revision++;
  closeArchive();
  $('#converter').classList.add('waiting');
  closeModel();
  closeData();
  closePdfs();
  closeVideo();
  closeAudio();
  input.value = '';
  sheet.replaceChildren();
  sheet.className = '';
  urls.forEach(url => URL.revokeObjectURL(url));
  urls = [];
  controls.forEach(control => control.disabled = false);
  format.value = 'PDF';
  $('#formatRow').hidden = true;
  updateOutput();
  document.title = title;
  save.disabled = clear.disabled = true;
  status.textContent = warning;
  desk.scrollTo(0,0);
}

async function openFiles(files,adding=false) {
  const [file] = files;
  if (!file) return;
  const single = files.length === 1;
  const previous = adding && archive && !archive.open ? {
    files:archive.files,name:$('#zipName').value,checked:archive.items.map(item=>item.check.checked)
  } : null;
  if (previous) {
    files = [...previous.files,...files];
    if (files.length>250 || files.reduce((sum,file)=>sum+file.size,0)>100*1024**2) {
      status.textContent='Could not add files. Keep the project under 250 files and 100 MB.';
      return;
    }
  }
  reset();
  const current = revision;
  const route = goal.value;
  const zip = single && /\.zip$/i.test(file.name);
  if (route==='unpack' && !zip) {
    status.textContent = 'Choose one ZIP file to open.';
    return;
  }
  const names = files.length===1 ? file.name : files.length+' files';
  $('#sourceSummary').textContent = names+' · '+sizeLabel(files.reduce((sum,item)=>sum+item.size,0));
  $('#converter').classList.remove('waiting');
  $('.tools').scrollTop=0;
  layout();
  if (route==='pack' || zip) return openArchive(files,route!=='pack',current,previous);
  try {
    await loadConversion(files,file,single,current);
    if (current!==revision) return;
    if (clear.disabled) $('#converter').classList.add('waiting');
    else applyGoal(route);
  } catch {
    if (current===revision) {
      reset();
      status.textContent = 'Could not open this file. Check the format and try again.';
    }
  }
}

async function loadConversion(files,file,single,current) {
  const models = files.filter(item=>/\.(stl|obj|glb|gltf|ply)$/i.test(item.name));
  if (models.length) return openModel(files,models,current);
  if (single && /\.(csv|tsv|json|xml)$/i.test(file.name)) return openData(file,current);
  if (single && /\.(mp4|mov|webm|avi|mkv|m4v)$/i.test(file.name)) return openVideo(file);
  if (single && /\.(mp3|wav|ogg|oga|opus|flac|aac|m4a|aif|aiff|weba)$/i.test(file.name)) return openAudio(file,current);
  if (files.every(item => /\.pdf$/i.test(item.name))) return openPdfs(files, current);
  if (files.every(item => /\.(png|jpe?g|webp|bmp|gif|ico|svg|heic|heif|avif)$/i.test(item.name))) return loadImages(files, current);
  if (single && /\.(xlsx|pptx)$/i.test(file.name)) return openOffice(file,current);
  if (!single || !/\.(docx|txt)$/i.test(file.name)) {
    status.textContent = 'Choose one data, video, audio, Office or TXT file, PDFs, or images. Keep formats in separate batches.';
    return;
  }
  const word = /\.docx$/i.test(file.name);
  if (file.size > (word ? 20 : 2) * 1024 ** 2) {
    status.textContent = 'Choose a smaller file (20 MB for Word, 2 MB for text).';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Reading document…';
  try {
    const content = word ? cleanHtml(await htmlFromDocx(await unzip(file)))
      : new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if (revision !== current) return;
    if (word) sheet.innerHTML = content;
    else {
      sheet.className = 'plain';
      sheet.textContent = content;
    }
    if (!sheet.textContent.trim() && !sheet.querySelector('img')) throw Error();
    await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode()));
    if (revision !== current) return;
    document.title = file.name.replace(/\.[^.]+$/, '');
    status.textContent = file.name + ' · ' + (word ? 'Check fonts and page breaks. Headers, footers and objects may be missing.' : 'Check final page breaks in Print.');
    save.disabled = false;
  } catch {
    if (revision !== current) return;
    reset();
    status.textContent = 'Could not read this document. Try a nonempty, unlocked DOCX or UTF-8 TXT file.';
  }
}
input.onchange = () => {
  const add = addNext;
  addNext = false;
  return openFiles([...input.files],add);
};
input.oncancel = () => { addNext = false; };
const converter = $('#converter');
document.ondragover = event => {
  event.preventDefault();
  if (event.dataTransfer.types.includes('Files')) converter.classList.add('dragging');
};
document.ondragleave = event => {
  if (!event.relatedTarget) converter.classList.remove('dragging');
};
document.ondragend = () => converter.classList.remove('dragging');
document.ondrop = event => {
  converter.classList.remove('dragging');
  event.preventDefault();
  openFiles([...event.dataTransfer.files],goal.value==="pack");
};
clear.onclick = () => {
  reset();
  goal.value='auto';
  describeGoal();
  findGoal.value='';
  filterGoals();
  goal.focus();
};
save.onclick = () => archive ? saveArchive() : model ? exportModel() : tables.length && dataFormat.value !== 'pdf' ? exportData() : movieFile ? exportVideo() : audioBuffer ? exportAudio() : !panel.hidden ? exportPdf() : format.value === 'PDF' ? window.print() : downloadImage();

import {extract, render, rasterPdf} from './pdf-tools.mjs';
import {convertPages,textFormats,imageFormats} from './pdf-exports.mjs';
const panel = $('#pdfTools'), grid = $('#pages'), mode = $('#mode');
const base = new URL('../../vendor/pdfjs/', import.meta.url).href;
let tasks = [], pages = [], total = 0;
const selected = () => pages.filter(page => page.check.checked);
const sizeLabel = n => n.toLocaleString() + ' bytes';

function closePdfs() {
  for (const task of tasks) task.destroy().catch(() => {});
  tasks = [];
  pages = [];
  mode.value = 'merge';
  grid.replaceChildren();
  grid.hidden = panel.hidden = true;
  sheet.hidden = false;
}

function refreshPdf(busy = false) {
  const list = selected();
  const text = textFormats.includes(mode.value), image = imageFormats.includes(mode.value);
  $('#pdfScaleRow').hidden = !image;
  $('#turn').hidden = text;
  for (const item of pages) item.turn.hidden = text;
  const split = mode.value === 'split', compress = mode.value === 'compress';
  $('#count').textContent = list.length + ' of ' + pages.length + ' pages selected';
  save.disabled = busy || !list.length;
  save.textContent = 'Download ' + (split || (image && list.length > 1) ? 'ZIP' :
    text || image ? mode.value.toUpperCase() : 'PDF');
  panel.querySelectorAll('button,select').forEach(control => control.disabled = busy);
  $('#turn').disabled = busy || !list.length;
  grid.querySelectorAll('button,input').forEach(control => control.disabled = busy);
  hint.textContent = (split ? 'One PDF per selected page. ' : 'Selected pages export in preview order. ') +
    (compress || list.some(page => page.angle) ? 'Rotation and compression turn all selected pages into images. Text, forms and links lose interactivity. ' : 'Text stays selectable where available. ') +
    (compress ? 'Scans benefit most. Files may grow.' : 'Keep the original for forms and signatures.');
  if (text) hint.textContent = 'Selectable text only. Columns and tables may change order. Images, layout and rotation are omitted. Scans need OCR.';
  if (image) hint.textContent = 'One image per selected page, including rotation. Multiple pages download as a ZIP. Resolution is capped at 12 megapixels per page.';
  status.textContent = 'Original files · ' + sizeLabel(total);
}
mode.onchange = () => refreshPdf();
for (const id of ['all','none']) $('#'+id).onclick = () => {
  pages.forEach(page => page.check.checked = id === 'all');
  refreshPdf();
};

async function rotatePages(list) {
  const current = revision;
  refreshPdf(true);
  try {
    for (const item of list) {
      item.angle = (item.angle + 90) % 360;
      await render(item,item.canvas,1,100000);
      if (revision !== current) return;
      item.turn.textContent = '↻ ' + item.angle + '°';
    }
    refreshPdf();
  } catch {
    if (revision === current) {
      reset();
      status.textContent = 'Preview failed. Reopen the PDF to try again.';
    }
  }
}
$('#turn').onclick = () => rotatePages(selected());

async function openPdfs(files,current) {
  total = files.reduce((sum,file) => sum + file.size,0);
  if (files.length > 12 || total > 60 * 1024 ** 2) {
    status.textContent = 'Choose up to 12 PDFs totaling 60 MB or less.';
    return;
  }
  clear.disabled = false;
  sheet.hidden = $('#paperRow').hidden = true;
  grid.hidden = false;
  status.textContent = 'Opening PDFs…';
  try {
    const pdf = await import('../../vendor/pdfjs/pdf.min.mjs');
    if (revision !== current) return;
    pdf.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
    for (const file of files) {
      const data = new Uint8Array(await file.arrayBuffer());
      if (revision !== current) return;
      const task = pdf.getDocument({data, cMapUrl:base+'cmaps/', cMapPacked:true,
        standardFontDataUrl:base+'standard_fonts/', wasmUrl:base+'wasm/'});
      tasks.push(task);
      const doc = await task.promise;
      if (revision !== current) return;
      if (pages.length + doc.numPages > 100) throw RangeError();
      for (let number = 1; number <= doc.numPages; number++) {
        const card = document.createElement('div');
        card.innerHTML = '<label><canvas></canvas><span></span><input type="checkbox" checked disabled></label><button disabled>↻ 0°</button>';
        const name = file.name + ' · ' + number;
        card.querySelector('span').textContent = name;
        const item = {doc, number, angle:0, canvas:card.querySelector('canvas'),
          check:card.querySelector('input'), turn:card.querySelector('button')};
        item.turn.setAttribute('aria-label','Rotate '+name+' clockwise');
        item.turn.onclick = () => rotatePages([item]);
        item.check.onchange = () => refreshPdf();
        status.textContent = 'Previewing ' + name;
        await render(item,item.canvas,1,100000);
        if (revision !== current) return;
        pages.push(item);
        grid.append(card);
      }
    }
    document.title = files.length > 1 ? 'Merged' : files[0].name.replace(/\.pdf$/i,'');
    panel.hidden = false;
    refreshPdf();
  } catch (error) {
    if (revision !== current) return;
    reset();
    status.textContent = error instanceof RangeError ? 'Choose up to 100 pages in total.' :
      'Could not open PDF. Use unlocked PDFs and a current browser.';
  }
}

async function exportPdf() {
  const current = revision, list = selected();
  const split = mode.value === 'split', compress = mode.value === 'compress';
  const ext = mode.value;
  const flatten = compress || list.some(page => page.angle);
  const build = async items => flatten ? rasterPdf(items,compress) :
    new Blob([await extract(items)],{type:'application/pdf'});
  refreshPdf(true);
  status.textContent = 'Preparing download…';
  try {
    let blob, missing, suffix;
    if (textFormats.includes(ext) || imageFormats.includes(ext)) {
      ({blob,missing,suffix} = await convertPages(list,ext,document.title,+$('#pdfScale').value,index => {
        if (current !== revision) throw Error();
        status.textContent = 'Converting page '+index+' of '+list.length+'…';
      }));
      if (current !== revision) return;
      if (!blob) {
        refreshPdf();
        status.textContent = 'No selectable text found. Export PNG or JPG to keep the page image, or use OCR first.';
        return;
      }
    } else if (split) {
      const zip = new window.JSZip();
      let bytes = 0;
      for (const [i,page] of list.entries()) {
        const part = await build([page]);
        if (revision !== current) return;
        bytes += part.size;
        if (bytes > 150 * 1024 ** 2) throw RangeError();
        zip.file('page-'+String(i+1).padStart(3,'0')+'.pdf', await part.arrayBuffer());
      }
      blob = await zip.generateAsync({type:'blob'});
    } else blob = await build(list);
    if (revision !== current) return;
    const link = document.createElement('a');
    link.download = document.title + (suffix || (split ? '-pages.zip' : compress ? '-compressed.pdf' : '-edited.pdf'));
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
    refreshPdf();
    status.textContent = 'Output · ' + sizeLabel(blob.size) + (compress && list.length === pages.length ?
      ' (' + Math.round(Math.abs(blob.size / total - 1)*100) + '% ' + (blob.size > total ? 'larger' : 'smaller') + ')' : '');
    if (missing) status.textContent += ' · Pages marked as having no selectable text: '+missing;
  } catch (error) {
    if (revision !== current) return;
    refreshPdf();
    status.textContent = error instanceof RangeError ? 'Output too large. Select fewer pages or reduce resolution.' : 'Export failed. Try fewer pages or a smaller, unlocked PDF.';
  }
}

async function openOffice(file,current) {
  const slides = /\.pptx$/i.test(file.name);
  if (file.size > 25 * 1024 ** 2) {
    status.textContent = 'Choose an Office file up to 25 MB.';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Preparing preview…';
  try {
    const {presentation,workbook} = await import('./office-preview.mjs');
    const imported = [];
    const pages = await (slides ? presentation : workbook)(await unzip(file),imported);
    if (current !== revision) return;
    if (!pages.length) throw Error();
    sheet.className = slides ? 'slides' : 'workbook';
    sheet.append(...pages);
    $('#paperRow').hidden = slides;
    layout();
    await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode()));
    if (current !== revision) return;
    document.title = file.name.replace(/\.[^.]+$/, '');
    status.textContent = slides
      ? pages.length + (pages.length === 1 ? ' slide' : ' slides') + ' · One widescreen slide per page. Check fonts, charts and layout. Enable background graphics in Print.'
      : pages.length + (pages.length === 1 ? ' table section' : ' table sections') + ' · Visible data only. Uses saved values or formula text. Formatting and charts may differ or be missing.';
    if (!slides) showTables(imported,'xlsx');
    save.disabled = false;
  } catch (error) {
    if (current !== revision) return;
    reset();
    status.textContent = error instanceof RangeError ? 'Try a smaller workbook (100,000 table cells maximum).' :
      'Could not preview this file. Choose a nonempty, unlocked XLSX or PPTX.';
  }
}

import {formats,encoderArgs} from './audio-options.mjs';
const audioTools = $('#audioTools'), sound = $('#sound'), player = $('#player');
const audioFormat = $('#audioFormat'), engine = $('#engine'), engineInfo = $('#engineInfo');
const initialInfo = engineInfo.textContent;
let audioBuffer, worker, pending;

function closeAudio() {
  if (player.hasAttribute('src')) {
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  if (pending) stopEngine();
  sound.hidden = audioTools.hidden = true;
  audioBuffer = null;
  audioFormat.value = 'wav';
  audioTools.querySelectorAll('select').forEach(control => control.disabled = false);
}

function stopEngine() {
  worker?.terminate();
  worker = null;
  pending?.reject(Error());
  pending = null;
  audioFormat.length = 1;
  engine.hidden = engine.disabled = false;
  engineInfo.textContent = initialInfo;
}

function requestMedia(message,transfer=[]) {
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => stopEngine(),message.video ? 600000 : 120000);
    pending = {
      resolve(value) { clearTimeout(timer); resolve(value); },
      reject(error) { clearTimeout(timer); reject(error); }
    };
    worker.onmessage = ({data}) => {
      if (data.failed) pending.reject(Error());
      else pending.resolve(data);
      pending = null;
    };
    worker.onerror = () => stopEngine();
    worker.postMessage(message,transfer);
  });
}

engine.onclick = async () => {
  const current = revision;
  engine.disabled = true;
  engineInfo.textContent = movieFile ? 'Loading FFmpeg…' : 'Loading FFmpeg… WAV export is still available.';
  try {
    worker = new Worker(new URL('./media-worker.mjs',import.meta.url),{type:'module'});
    await requestMedia({init:true});
    if (current !== revision) return;
    for (const [ext,[label]] of Object.entries(formats)) {
      if (ext !== 'wav') audioFormat.add(new Option(label,ext));
    }
    engine.hidden = true;
    if (movieFile) videoSettings();
    else if (goal.value==='share' && audioBuffer) {
      audioFormat.value='mp3';
      audioSettings();
      status.textContent='MP3 is ready. Try 128 kbps for speech or 192 kbps for music.';
    }
    engineInfo.textContent = 'FFmpeg is ready. Choose an output format in Convert to.';
  } catch {
    if (current !== revision) return;
    stopEngine();
    engineInfo.textContent = movieFile ? 'Could not load FFmpeg. Check your connection and retry.' : 'FFmpeg could not load. Check your connection or export a WAV.';
  }
};

function audioSettings() {
  const ext = audioFormat.value;
  $('#audioRate').parentElement.hidden = ext === 'ogg';
  $('#depthRow').hidden = ext !== 'wav';
  $('#bitrateRow').hidden = ['wav','flac'].includes(ext);
  save.textContent = 'Download '+formats[ext][0];
  hint.textContent = formats[ext][3];
}
audioFormat.onchange = audioSettings;

async function openAudio(file,current) {
  if (file.size > 50*1024**2) {
    status.textContent = 'Choose an audio file under 50 MB.';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Reading audio…';
  try {
    const context = new OfflineAudioContext(2,1,48000);
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    if (current !== revision) return;
    if (decoded.duration > 600 || decoded.numberOfChannels > 2) throw RangeError();
    audioBuffer = decoded;
    document.title = file.name.replace(/\.[^.]+$/,'');
    sheet.hidden = $('#paperRow').hidden = true;
    audioTools.hidden = sound.hidden = false;
    $('#trackName').textContent = file.name;
    $('#trackInfo').textContent = decoded.duration.toFixed(1)+' seconds · '+
      (decoded.numberOfChannels===1?'Mono':'Stereo')+' · '+sizeLabel(file.size);
    player.src = URL.createObjectURL(file);
    urls.push(player.src);
    const wave = $('#wave'), ctx = wave.getContext('2d');
    const samples = decoded.getChannelData(0);
    ctx.clearRect(0,0,wave.width,wave.height);
    ctx.fillStyle = '#63e0cb';
    for (let x=0;x<wave.width;x++) {
      const step = samples.length/wave.width;
      let peak = 0;
      for (let i=Math.floor(x*step);i<(x+1)*step && i<samples.length;i+=4) {
        peak = Math.max(peak,Math.abs(samples[i]));
      }
      const height = Math.max(1,peak*wave.height);
      ctx.fillRect(x,(wave.height-height)/2,1,height);
    }
    audioSettings();
    status.textContent = 'Preview the original and choose export settings.';
    save.disabled = false;
  } catch (error) {
    if (current !== revision) return;
    reset();
    status.textContent = error instanceof RangeError ? 'Choose mono or stereo audio up to 10 minutes.' :
      'This browser could not decode the audio. Try a WAV or MP3 file.';
  }
}

async function exportAudio() {
  const current = revision, ext = audioFormat.value;
  const rate = ext === 'ogg' ? 48000 : Number($('#audioRate').value);
  const count = Number($('#audioChannels').value) || audioBuffer.numberOfChannels;
  const bits = ext==='wav' ? Number($('#audioDepth').value) : 32;
  const args = encoderArgs(ext,$('#audioBitrate').value);
  save.disabled = true;
  audioTools.querySelectorAll('select').forEach(control => control.disabled = true);
  status.textContent = 'Converting audio…';
  try {
    let output = audioBuffer;
    if (rate !== output.sampleRate || count !== output.numberOfChannels) {
      const context = new OfflineAudioContext(count,Math.max(1,Math.round(output.duration*rate)),rate);
      const source = context.createBufferSource();
      source.buffer = output;
      source.connect(context.destination);
      source.start();
      output = await context.startRendering();
    }
    if (current !== revision) return;
    const channels = Array.from({length:count},(_,i) => output.getChannelData(i));
    const wav = window.DawIO.encodeWav(channels,rate,bits);
    const result = ext==='wav' ? wav : (await requestMedia({buffer:wav,args,extension:ext},[wav])).bytes;
    if (current !== revision) return;
    const blob = new Blob([result],{type:formats[ext][1]});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = document.title+'.'+ext;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
    status.textContent = link.download+' · '+sizeLabel(blob.size);
  } catch {
    if (current !== revision) return;
    stopEngine();
    audioSettings();
    status.textContent = 'Conversion failed. Try WAV or a shorter clip.';
  } finally {
    if (current === revision) {
      save.disabled = false;
      audioTools.querySelectorAll('select').forEach(control => control.disabled = false);
    }
  }
}

import {captureFrames} from './frame-capture.mjs';
import {videoFormats,videoArgs,trackArgs} from './video-options.mjs';
const movie = $('#movie'), video = $('#movie video'), videoTools = $('#videoTools');
const movieInfo = $('#movieInfo'), videoFormat = $('#videoFormat');
const encoderPanel = $('#encoderPanel'), engineTitle = $('#encoderPanel strong');
const audioTitle = engineTitle.textContent;
let movieFile;

function closeVideo() {
  if (!movieFile) return;
  capture?.abort();
  capture = null;
  video.controls = true;
  task.value = 'convert';
  encoderPanel.hidden = false;
  movieFile = null;
  video.onloadedmetadata = video.onerror = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  movie.hidden = videoTools.hidden = true;
  sound.append(encoderPanel);
  engineTitle.textContent = audioTitle;
  engine.textContent = 'Load more formats';
  if (!worker) engineInfo.textContent = initialInfo;
  clear.textContent = 'Clear file';
}

const task = $('#videoTask'), trackFormat = $('#trackFormat');
let capture;
function videoSettings(busy=false) {
  const ext = videoFormat.value, gif = ext === 'gif';
  const convert = task.value === 'convert', audio = task.value === 'audio';
  const sequence = task.value === 'sequence', frames = !convert && !audio;
  const track = trackFormat.value;
  const visible = {
    videoFormat:convert, videoEdge:!audio, videoFps:convert,
    videoBitrate:convert && !gif, videoSound:convert && !gif,
    trackFormat:audio, trackRate:audio && !['wav','flac'].includes(track),
    frameType:frames, frameStep:sequence, frameCount:sequence
  };
  for (const [id,show] of Object.entries(visible)) $('#'+id).parentElement.hidden = !show;
  for (const control of videoTools.querySelectorAll('select')) control.disabled = busy;
  encoderPanel.hidden = frames;
  save.disabled = busy || (!frames && (!worker || !!pending));
  const label = audio ? formats[track][0] : sequence ? 'ZIP' :
    frames ? $('#frameType').value.toUpperCase() : videoFormat.selectedOptions[0].text;
  save.textContent = 'Download '+label;
  clear.textContent = busy ? 'Cancel' : 'Clear file';
  if (frames) hint.textContent = sequence ?
    'Pause at the first frame. Capture at each interval until the limit or end of the clip. Requires a playable preview.' :
    'Pause or scrub to a frame, then download it. Choose Original for full resolution. No FFmpeg needed.';
  else if (audio) hint.textContent = 'First audio track only · Stereo. '+formats[track][3];
  else hint.textContent = gif ? 'Silent looping GIF · First 15 seconds, up to 640 px and 15 fps. Original frame rate uses 12 fps.' :
    'Uses the first video and optional first audio track. Subtitles are omitted. Short clips work best.';
}
for (const field of [videoFormat,task,trackFormat,$('#frameType')]) {
  field.onchange = () => {
    if (field === task && task.value === 'still') video.pause();
    videoSettings();
  };
}

function openVideo(file) {
  if (!file.size || file.size > 100*1024**2) {
    status.textContent = 'Choose a nonempty video up to 100 MB.';
    return;
  }
  movieFile = file;
  sheet.hidden = $('#paperRow').hidden = true;
  movie.hidden = videoTools.hidden = clear.disabled = false;
  document.title = file.name.replace(/\.[^.]+$/,'');
  $('#movieName').textContent = file.name;
  movie.append(encoderPanel);
  engineTitle.textContent = 'Video conversion';
  engine.textContent = 'Load FFmpeg';
  if (!worker) engineInfo.textContent = 'Load FFmpeg from jsDelivr (about 31 MB) to enable export. The video stays on this device.';
  movieInfo.textContent = 'Reading preview…';
  video.onloadedmetadata = () => {
    movieInfo.textContent = video.videoWidth ? video.videoWidth+' × '+video.videoHeight+' · '+
      video.duration.toFixed(1)+' seconds' : 'No video preview. You can still try converting.';
  };
  video.onerror = () => { movieInfo.textContent = 'This browser cannot preview the clip. You can still try converting.'; };
  video.src = URL.createObjectURL(file);
  urls.push(video.src);
  status.textContent = 'Source · '+sizeLabel(file.size);
  videoSettings();
}

async function exportVideo() {
  const current = revision, audio = task.value === 'audio';
  const frames = task.value === 'still' || task.value === 'sequence';
  const ext = audio ? trackFormat.value : videoFormat.value;
  const args = audio ? trackArgs(ext,$('#trackRate').value) : videoArgs(ext,+$('#videoEdge').value,+$('#videoFps').value,
    +$('#videoBitrate').value,$('#videoSound').value==='mute');
  const source = movieFile.name.split('.').pop().toLowerCase();
  video.pause();
  videoSettings(true);
  status.textContent = 'Converting locally… Keep this tab open.';
  try {
    let blob, suffix = '.'+ext;
    if (frames) {
      video.controls = false;
      capture = new AbortController();
      ({blob,suffix} = await captureFrames(video,{
        type:$('#frameType').value,edge:+$('#videoEdge').value,step:+$('#frameStep').value,
        count:task.value === 'still' ? 1 : +$('#frameCount').value,
        signal:capture.signal, progress:i => status.textContent = 'Capturing frame '+i+'…'
      }));
    } else {
      const buffer = await movieFile.arrayBuffer();
      if (current !== revision) return;
      const {bytes} = await requestMedia({buffer,video:source,args,extension:ext},[buffer]);
      blob = new Blob([bytes],{type:audio ? formats[ext][1] : videoFormats[ext][0]});
    }
    if (current !== revision) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = document.title+suffix;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
    status.textContent = link.download+' · '+sizeLabel(blob.size);
  } catch (error) {
    if (current !== revision) return;
    if (!frames && !worker) engineInfo.textContent = 'Reload FFmpeg to retry.';
    status.textContent = frames ? (error instanceof RangeError ? 'Frames exceed 100 MB. Choose fewer frames or a smaller size.' :
      'Play the preview, pause on a visible frame and try again.') :
      audio ? 'Could not extract audio. Check that this clip has an audio track.' : 'Conversion failed or timed out. Try a shorter clip or smaller resolution.';
  } finally {
    if (current === revision) {
      capture = null;
      video.controls = true;
      videoSettings();
    }
  }
}

import {parseTable,tableBlob,tableKeys} from './data-converter.mjs';
import {download,safeName} from './ui.mjs';
const dataTools = $('#dataTools'), dataFormat = $('#dataFormat'), worksheet = $('#worksheet');
const dataPreview = $('#dataPreview'), dataHeader = $('#dataHeader');
let tables = [], pdfSummary = '';

function closeData() {
  tables = [];
  dataTools.hidden = dataPreview.hidden = true;
  worksheet.replaceChildren();
  $('#dataPreview table').replaceChildren();
  dataHeader.checked = true;
  dataTools.querySelectorAll('input,select').forEach(control=>control.disabled=false);
}

function showTables(imported,ext) {
  tables = imported;
  pdfSummary = status.textContent;
  dataTools.hidden = false;
  for (const [i,table] of tables.entries()) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = table.name;
    worksheet.append(option);
  }
  for (const option of dataFormat.options) option.hidden = option.disabled = option.value==='pdf' && ext!=='xlsx';
  dataFormat.value = ext==='xlsx' ? 'pdf' : ext==='csv' ? 'xlsx' : 'csv';
  previewTable();
}

function previewTable() {
  const ext = dataFormat.value, pdf = ext==='pdf', records = ['json','xml'].includes(ext);
  dataPreview.hidden = pdf;
  sheet.hidden = $('#paperRow').hidden = !pdf;
  $('#worksheetRow').hidden = pdf || tables.length<2;
  $('#headerRow').hidden = !records;
  desk.scrollTo(0,0);
  if (pdf) {
    status.textContent = pdfSummary;
    updateOutput();
    return;
  }
  const {name,rows} = tables[worksheet.selectedIndex];
  const header = records && dataHeader.checked;
  const columns = rows[0].length;
  $('#dataPreview h2').textContent = name;
  $('#dataPreview p').textContent = 'Preview · '+Math.min(50,rows.length)+' of '+rows.length+' rows · '+Math.min(40,columns)+' of '+columns+' columns';
  const table = $('#dataPreview table');
  table.replaceChildren();
  const keys = records ? tableKeys(rows,header) : null;
  const visible = rows.slice(header ? 1 : 0,50);
  if (records) visible.unshift(keys);
  for (const [i,row] of visible.entries()) {
    const tr = table.insertRow();
    for (const value of row.slice(0,40)) {
      const cell = document.createElement(i===0 && records ? 'th' : 'td');
      cell.textContent = value;
      tr.append(cell);
    }
  }
  save.textContent = 'Download '+ext.toUpperCase();
  status.textContent = 'Exports all rows in this table.'+(pdfSummary && !dataFormat.querySelector('[value=pdf]').disabled ? ' Excel uses visible, nonempty rows and columns with saved values.' : '');
  hint.textContent = records ? 'Blank and duplicate field names get unique labels. Check the preview before exporting.' :
    ext==='xlsx' ? 'Creates one worksheet. Text stays text, including IDs with leading zeros.' :
    'UTF-8 text. Formula-like values get a leading apostrophe for spreadsheet safety.';
}
dataFormat.onchange = worksheet.onchange = dataHeader.onchange = previewTable;

async function openData(file,current) {
  if (file.size>10*1024**2) {
    status.textContent = 'Choose a data file up to 10 MB.';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Reading data…';
  try {
    const source = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if (current!==revision) return;
    const ext = file.name.split('.').pop().toLowerCase();
    const rows = parseTable(source,ext);
    document.title = file.name.replace(/\.[^.]+$/,'');
    showTables([{name:file.name,rows}],ext);
    save.disabled = false;
  } catch (error) {
    if (current!==revision) return;
    reset();
    status.textContent = error instanceof SyntaxError ? 'Invalid JSON. Check quotes and commas.' :
      error instanceof TypeError ? 'Choose a UTF-8 data file.' : error.message;
  }
}

async function exportData() {
  const current = revision, ext = dataFormat.value;
  const {name,rows} = tables[worksheet.selectedIndex];
  save.disabled = true;
  dataTools.querySelectorAll('input,select').forEach(control=>control.disabled=true);
  status.textContent = 'Preparing table…';
  try {
    const blob = await tableBlob(rows,ext,dataHeader.checked);
    if (current!==revision) return;
    const filename = safeName(document.title+(tables.length>1?'-'+name:''),ext);
    download(blob,filename);
    status.textContent = filename+' · '+sizeLabel(blob.size);
  } catch (error) {
    if (current===revision) status.textContent = error.message;
  } finally {
    if (current===revision) {
      save.disabled = false;
      dataTools.querySelectorAll('input,select').forEach(control=>control.disabled=false);
    }
  }
}

const modelTools = $('#modelTools'), modelPreview = $('#modelPreview');
const modelFormat = $('#modelFormat'), modelScale = $('#modelScale'), wire = $('#modelWire');
let model, modelView, modelKit;

function closeModel() {
  modelView?.close();
  if (model) modelKit.disposeModel(model.root);
  model = modelView = null;
  modelTools.hidden = modelPreview.hidden = true;
  modelScale.value = '1';
  modelFormat.disabled = modelScale.disabled = false;
  wire.setAttribute('aria-pressed','false');
}

function modelSettings() {
  const ext = modelFormat.value;
  const dimensions = model.size.toArray().map(n=>Number((n*Number(modelScale.value)).toPrecision(6)));
  $('#modelSize').textContent = 'Output X × Y × Z · '+dimensions.join(' × ');
  save.textContent = 'Download '+modelFormat.selectedOptions[0].text;
  hint.textContent = ({
    glb:'Single binary file for 3D viewers. glTF uses meters.',
    gltf:'JSON with embedded buffers and textures. glTF uses meters.',
    obj:'Static geometry and normals. No textures or material library.',
    stl:'Binary triangles for slicing. Check dimensions in your slicer. No colors or textures.',
    ply:'Binary mesh with normals and available vertex colors. No textures.'
  })[ext];
}
modelFormat.onchange = modelScale.onchange = modelSettings;
$('#modelHome').onclick = () => modelView?.home();
wire.onclick = () => {
  const enabled = wire.getAttribute('aria-pressed')!=='true';
  wire.setAttribute('aria-pressed',String(enabled));
  modelView?.wire(enabled);
};

async function openModel(files,models,current) {
  const file = models[0], extras = files.filter(item=>item!==file);
  if (models.length!==1 || (extras.length && (!/\.gl(tf|b)$/i.test(file.name) ||
    extras.some(item=>! /\.(bin|png|jpe?g|webp|avif)$/i.test(item.name))))) {
    status.textContent = 'Choose one model. For glTF, include its BIN and image files in the same selection.';
    return;
  }
  if (files.reduce((sum,item)=>sum+item.size,0)>50*1024**2) {
    status.textContent = 'Choose a model and assets totaling up to 50 MB.';
    return;
  }
  clear.disabled = false;
  status.textContent = 'Reading 3D model…';
  try {
    modelKit = await import('./model-converter.mjs');
    if (current!==revision) return;
    const loaded = await modelKit.readModel(file,extras);
    if (current!==revision) return modelKit.disposeModel(loaded.root);
    model = loaded;
    sheet.hidden = $('#paperRow').hidden = true;
    modelTools.hidden = modelPreview.hidden = false;
    document.title = file.name.replace(/\.[^.]+$/,'');
    modelFormat.value = /\.glb$/i.test(file.name) ? 'gltf' : 'glb';
    modelSettings();
    status.textContent = file.name+' · '+model.faces.toLocaleString()+' triangles'+
      (/\.obj$/i.test(file.name) ? ' · OBJ geometry only' : '');
    const canvas = $('#modelPreview canvas');
    canvas.hidden = wire.disabled = $('#modelHome').disabled = false;
    try {
      modelView = modelKit.previewModel(canvas,model);
      $('#modelInfo').textContent = 'Drag to orbit · Scroll or pinch to zoom · View changes do not affect export.';
    } catch {
      canvas.hidden = wire.disabled = $('#modelHome').disabled = true;
      $('#modelInfo').textContent = '3D preview unavailable. You can still convert this model.';
    }
    save.disabled = false;
  } catch (error) {
    if (current!==revision) return;
    reset();
    status.textContent = error instanceof RangeError ? 'Try a smaller mesh (up to one million triangles).' :
      'Could not read this mesh. Include local glTF assets. Point clouds and instanced meshes are unsupported.';
  }
}

async function exportModel() {
  const current = revision, ext = modelFormat.value;
  save.disabled = modelFormat.disabled = modelScale.disabled = true;
  status.textContent = 'Preparing model…';
  try {
    const blob = await modelKit.writeModel(model,ext,Number(modelScale.value));
    if (current!==revision) return;
    const filename = safeName(document.title,ext);
    download(blob,filename);
    status.textContent = filename+' · '+sizeLabel(blob.size);
  } catch {
    if (current===revision) status.textContent = 'Could not export this model. Try a simpler mesh or another format.';
  } finally {
    if (current===revision) save.disabled = modelFormat.disabled = modelScale.disabled = false;
  }
}

import {archiveEntries,packEntries} from './archives.mjs';
const goal = $('#goal'), defaultAccept = input.accept;
const lessons = {
  auto:['Drop files here or browse','Unsure? Add a file and the converter will show what it can become.'],
  print3d:['Choose OBJ, GLB, glTF, PLY or STL','STL keeps the shape for a slicer. Check the size before you print. Include local BIN and image files with glTF.'],
  edit:['Choose a PDF','Choose the pages you need. DOCX lets you edit their text in Word. Pictures and page layout won’t carry over.'],
  share:['Choose WAV or another recording','Load FFmpeg in the preview to enable MP3. Try 128 kbps for speech or 192 kbps for music.'],
  photo:['Choose PNG or another image','JPG makes a photo easy to share. Transparent areas turn white. Keep PNG for a logo.'],
  paper:['Choose DOCX, PPTX, XLSX or TXT','Check your pages, then choose Save as PDF in the print window.'],
  movie:['Choose a video clip','Load FFmpeg to create a silent GIF loop from the first 15 seconds.'],
  table:['Choose CSV, TSV, JSON or XML','A CSV uses commas to separate values. An XLSX file puts those values in a worksheet.'],
  pack:['Choose files of any type','A ZIP bundles files into one download. You can unpack it later without losing quality.'],
  unpack:['Choose one ZIP archive','Use Extract beside a file to save it. Select several to make a smaller ZIP.']
};
const findGoal = $('#findGoal');
const examples = [...document.querySelectorAll('[data-goal]')];
const extensions = {
  print3d:'.obj,.stl,.glb,.gltf,.ply,.bin,.png,.jpg,.jpeg,.webp',
  edit:'.pdf', share:'.wav,.mp3,.ogg,.oga,.opus,.flac,.aac,.m4a,.aif,.aiff,.weba',
  paper:'.docx,.pptx,.xlsx,.txt', movie:'.mp4,.mov,.webm,.avi,.mkv,.m4v',
  photo:'.png,.jpg,.jpeg,.webp,.bmp,.gif,.ico,.svg,.avif,.heic,.heif',
  table:'.csv,.tsv,.json,.xml', pack:'', unpack:'.zip'
};
function filterGoals() {
  const [source,target=''] = findGoal.value.toLowerCase().split(/\bto\b|→|->/);
  const terms = source.split(/[^a-z0-9]+/).filter(Boolean);
  const outputs = target.split(/[^a-z0-9]+/).filter(Boolean);
  let count=0;
  for (const button of examples) {
    const key=button.dataset.goal;
    const [from,to] = button.querySelector('strong,span').textContent.toLowerCase().split('→');
    const words=[button.querySelector('b').textContent,from,to,
      lessons[key][0], extensions[key], goal.querySelector('option[value="'+key+'"]').textContent].join(' ').toLowerCase();
    const destination = to
      + ({edit:' word',table:' xlsx',photo:' jpeg'}[key] || '');
    const inputs = outputs.length ? [from,extensions[key],lessons[key][0]].join(' ').toLowerCase() : words;
    button.hidden=!terms.every(term=>inputs.includes(term)) || !outputs.every(term=>destination.includes(term));
    if (!button.hidden) count++;
  }
  $('#moreGoals').hidden=!$('.shortcuts button:not([hidden])');
  $('#matches').textContent=!terms.length && !outputs.length ? '' : count ? count+' matching example'+(count===1?'':'s') :
    'No matching example. Choose Detect my file type and add your file to see all available outputs.';
}
findGoal.oninput=filterGoals;
function describeGoal() {
  const [label,tip] = lessons[goal.value];
  $('#dropText').textContent = label;
  $('#lessonTip').textContent = tip;
  input.accept = extensions[goal.value] ?? defaultAccept;
  for (const button of examples) button.setAttribute('aria-pressed',String(button.dataset.goal===goal.value));
}
function applyGoal(route) {
  if (route==='auto') return;
  let field, value;
  if (route==='edit' && !panel.hidden) [field,value]=[mode,'docx'];
  else if (route==='print3d' && model) [field,value]=[modelFormat,'stl'];
  else if (route==='photo' && !$('#formatRow').hidden) [field,value]=[format,'JPG'];
  else if (route==='movie' && movieFile) [field,value]=[videoFormat,'gif'];
  else if (route==='table' && tables.length) [field,value]=[dataFormat,'xlsx'];
  else if (route==='share' && audioBuffer) {
    if (!worker) {
      status.textContent='Choose Load more formats in the preview to unlock MP3. Until then, only WAV is available.';
      return;
    }
    [field,value]=[audioFormat,'mp3'];
  } else if (route==='paper' && !sheet.hidden && !sheet.classList.contains('photos')) return;
  else {
    goal.value='auto';
    describeGoal();
    return;
  }
  field.value=value;
  field.onchange();
}
goal.onchange = () => { reset(); describeGoal(); };
for (const button of examples) button.onclick = () => {
  goal.value=button.dataset.goal;
  goal.onchange();
  input.focus();
  if (matchMedia("(max-width:760px)").matches) input.scrollIntoView({block:"center"});
};
$('#compare').onclick = () => $('#guideDialog').showModal();
describeGoal();

let archive, addNext=false;
const zipTools=$('#zipTools'), archiveList=$('#archiveList'), archivePreview=$('#archivePreview');
function closeArchive() {
  archive?.controller.abort();
  archive=null;
  addNext=false;
  archiveList.replaceChildren();
  zipTools.hidden=archivePreview.hidden=true;
  clear.textContent='Clear file';
}
function archiveSelection() {
  return archive.items.filter(item=>item.check.checked);
}
function refreshArchive(busy=false) {
  const selected = archiveSelection();
  const bytes = selected.reduce((sum,item)=>sum+item.size,0);
  $('#archiveInfo').textContent = selected.length+' of '+archive.items.length+' selected · '+sizeLabel(bytes)+' unpacked';
  for (const control of document.querySelectorAll('#archivePreview button,#archivePreview input,#zipTools input,#zipTools select')) control.disabled=busy;
  save.disabled = busy || !selected.length;
  save.textContent = archive.open ? 'Save selection as ZIP' : 'Download ZIP';
  clear.textContent = busy ? 'Cancel' : 'Clear file';
}
async function openArchive(files,open,current,previous) {
  clear.disabled=false;
  status.textContent='Reading files…';
  try {
    const items=await archiveEntries(files,open);
    if (current!==revision) return;
    archive={items,files,open,controller:new AbortController()};
    if (open) {
      goal.value='unpack';
      describeGoal();
    }
    sheet.hidden=$('#paperRow').hidden=true;
    zipTools.hidden=archivePreview.hidden=false;
    $('#zipAdd').hidden=open;
    $('#zipName').value=open ? files[0].name.replace(/\.zip$/i,'')+'-selected' : previous?.name ?? 'Project';
    $('#archivePreview h2').textContent=open ? files[0].name : 'Project files';
    for (const [index,item] of items.entries()) {
      const row=document.createElement('div'), label=document.createElement('label');
      const check=document.createElement('input'), size=document.createElement('span');
      check.type='checkbox';
      check.checked=previous?.checked[index] ?? true;
      check.onchange=()=>refreshArchive();
      item.check=check;
      label.append(check,document.createTextNode(item.name));
      size.textContent=sizeLabel(item.size);
      row.append(label,size);
      if (open) {
        const button=document.createElement('button');
        button.textContent='Extract';
        button.setAttribute('aria-label','Extract '+item.name);
        button.onclick=()=>saveArchive(item);
        row.append(button);
      }
      archiveList.append(row);
    }
    refreshArchive();
    status.textContent=open ? 'Extract saves one original file. Save selection makes a new ZIP.' : 'Select the files you want to include.';
    hint.textContent='Maximum compression takes longer. Already compressed files like JPG and MP3 may barely shrink.';
  } catch (error) {
    if (current!==revision) return;
    reset();
    status.textContent=error instanceof RangeError || /invalid file path|no files/i.test(error.message) ?
      error.message : 'Could not open this ZIP. Choose a complete, unencrypted archive.';
  }
}
for (const id of ['zipAll','zipNone']) $('#'+id).onclick=()=>{
  for (const item of archive.items) item.check.checked=id==='zipAll';
  refreshArchive();
};
$('#zipAdd').onclick=()=>{addNext=true;input.click();};

async function saveArchive(item) {
  const current=revision, signal=archive.controller.signal;
  const list=archiveSelection();
  const original=list.reduce((sum,entry)=>sum+entry.size,0);
  refreshArchive(true);
  status.textContent=item?'Extracting file…':'Preparing ZIP…';
  try {
    const blob=item ? await item.read(signal) : await packEntries(list,+$('#zipLevel').value,signal,percent=>{
      if (current===revision) status.textContent='Creating ZIP · '+percent+'%';
    });
    if (current!==revision) return;
    const filename=item ? item.name.split('/').pop() : safeName($('#zipName').value.replace(/\.zip$/i,''),'zip');
    download(blob,filename);
    status.textContent=filename+' · '+sizeLabel(blob.size)+(item?'':blob.size<original?' · '+Math.round((1-blob.size/original)*100)+'% smaller':' · Packaging added a little size.');
  } catch {
    if (current===revision) status.textContent='Could not read the selected files. Check the archive and try again.';
  } finally {
    if (current===revision) refreshArchive();
  }
}

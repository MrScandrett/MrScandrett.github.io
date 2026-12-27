import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {JSDOM} from 'jsdom';

const archive = await JSZip.loadAsync(await readFile(new URL('../../downloads/model-studio-mac.zip',import.meta.url)), {checkCRC32:true});
const resources = archive.folder('Model Studio.app/Contents/Resources');
const studio = resources.folder('studio');
const read = path => studio.file(path).async('string');
const routes = JSON.parse(await resources.file('routes.json').async('string'));
const {window} = new JSDOM(await read('model-studio.html'), {runScripts:'outside-only'});
window.eval(await read('assets/js/model-studio.js'));
const links = [...window.document.querySelectorAll('.ms-grid a')];
assert.equal(links.length,29);
for (const link of links) assert.ok(studio.file(link.getAttribute('href')), link.href);
for (const [mode,path] of Object.entries(routes)) {
  assert.ok((await read(path.slice(1))).includes('data-design3d-workshop="'+mode+'"'),mode);
}
for (const editor of ['workbench','forge']) {
  assert.match(await read('assets/js/'+editor+'/'+editor+'.mjs'), /window.studioReady = true/);
  const page = new JSDOM(await read(editor+'.html')).window.document;
  for (const action of ['open-file','save','send-print']) assert.ok(page.getElementById((editor==='forge'?'forge':'wb')+'-'+action));
}
assert.match(await read('forge.html'),/id="forge-send-workbench"/);
assert.match(await read('assets/js/forge/forge.mjs'),/sendModel\('workbench.html'\)/);
assert.match(await read('assets/js/handoff.mjs'),/newTab = false/);
console.log('Verified archive CRCs,',links.length,'tool links,',Object.keys(routes).length,'Design3D routes and CAD transfer controls.');

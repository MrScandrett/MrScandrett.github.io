import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { posix } from 'node:path';
import JSZip from 'jszip';
const zip = await JSZip.loadAsync(await readFile('downloads/game-studio-mac.zip'), {checkCRC32:true});
const app = 'Game Studio 3D.app/Contents/';
const root = app + 'Resources/studio/';
const file = path => {
  const entry = zip.file(root + path);
  assert.ok(entry, 'Missing resource ' + path);
  return entry;
};
const binary = zip.file(app+'MacOS/Game Studio 3D');
assert.ok(binary.unixPermissions & 0o111);
const home = await file('game-studio.html').async('string');
for (const id of ['gs-godot','gs-unity','gs-export','gs-save-project','gs-assets','gs-world','gs-machine','gs-drive'])
  assert.ok(home.includes('id="'+id+'"'),id);
assert.ok(!home.includes('id="gs-mac"'));
for (const [,url] of home.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) file(url);
for (const entry of Object.values(zip.files)) {
  if (!entry.name.startsWith(root) || !/\.m?js$/.test(entry.name)) continue;
  const path = entry.name.slice(root.length);
  const code = await entry.async('string');
  for (const [,url] of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)['"](\.\.?\/[^'"]+\.m?js)['"]/g))
    file(posix.join(posix.dirname(path),url));
  if (path.startsWith('assets/js/')) assert.equal(code,await readFile(path,'utf8'),path+' needs a rebuild');
}
for (const path of ['assets/models/animation-studio/quaternius-human.glb','assets/vendor/draco/draco_decoder.wasm','assets/vendor/draco/draco_wasm_wrapper.js']) file(path);
console.log('Mac ZIP matches the editor, engine modules and offline model files.');

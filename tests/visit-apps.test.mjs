import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APPS, render } from '../scripts/build/build-visit-apps.mjs';

for (const app of APPS) test(`${app.id}/ is built from the current source`, async () => {
  const { files } = await render(app), read = f => fs.readFileSync(new URL(`../${app.id}/${f}`, import.meta.url));
  for (const [name, text] of Object.entries(files)) assert.ok(read(name).toString() === text, `${app.id}/${name} is out of date. Run npm run build:visit-apps`);
  // One file that works from a desktop folder: nothing in it may be fetched.
  assert.doesNotMatch(files['index.html'], /<(script|link|img)[^>]+(src|href)="(?!data:|manifest|icon-180)/);
  assert.match(files['index.html'], /<script id="vdSeed" type="application\/json">null<\/script>/);
  for (const n of [180, 192, 512]) { const png = read(`icon-${n}.png`); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [n, n]); }
});

// Documentation and file integrity only. Review permissions before registering new art.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const records = JSON.parse(read('data/comics-rights.json'));
const registry = new Map(records.map(entry => [entry.path, entry]));
assert.equal(registry.size, records.length, 'Duplicate comics rights record');
const used = new Set();
function check(path, source, credit) {
  const record = registry.get(path);
  assert(record, 'Missing comics rights record for ' + path);
  if (source !== undefined) assert.equal(record.source, source, path);
  if (credit !== undefined) assert.equal(record.credit, credit, path);
  if (used.has(path)) return;
  used.add(path);
  for (const field of ['rights', 'basis', 'credit']) {
    assert(typeof record[field] === 'string' && record[field].trim(), path + ': missing ' + field);
  }
  assert.equal(new URL(record.source).protocol, 'https:', path);
  if (path.startsWith('assets/')) {
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), record.sha256,
      'Artwork changed. Review rights for ' + path);
  } else {
    assert.equal(record.source, 'https://commons.wikimedia.org/wiki/File:' + path);
  }
}
const folder = 'assets/images/comics/';
for (const file of readdirSync(folder, {recursive: true, withFileTypes: true})) {
  if (!file.isDirectory() && file.name !== '.DS_Store') {
    check((file.parentPath + '/' + file.name).replaceAll('\\', '/').replaceAll('//', '/'));
  }
}
const catalog = read('assets/js/pages/library-comics.js');
const cards = [...catalog.matchAll(/id:\s*['"]([\w-]+)['"],\s*artCredit:\s*"([^"]+)",\s*artSource:\s*"([^"]+)"/g)];
assert(cards.length && cards.length === catalog.match(/artSource\s*:/g)?.length, 'Check comics catalog credit format');
for (const [, id, credit, source] of cards) check(folder + 'thumbnails/' + id + '.webp', source, credit);
for (const comic of Object.values(JSON.parse(read('data/comics-samples.json')).comics)) {
  for (const page of comic.images ?? [comic]) {
    assert(page.source, comic.title);
    check(page.src ?? page.commonsFile, page.source);
  }
}
assert.equal(used.size, registry.size, 'Remove stale comics rights records');
console.log('Verified comics rights documentation for ' + used.size + ' assets.');

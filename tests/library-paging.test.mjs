import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

test('Library shelves page by whole books and hide controls when everything fits', async t => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const {window: w} = new JSDOM(read('library.html'), {url:'https://example.org/library.html', runScripts:'outside-only'});
  t.after(() => w.close());
  let sync;
  w.ResizeObserver = class {
    constructor(f) { sync = f; }
    observe() {}
    disconnect() {}
  };
  w.fetch = async path => ({ok:true, json:async () => JSON.parse(read(path))});
  w.eval(read('assets/js/pages/library-store.js'));
  await new Promise(resolve => setImmediate(resolve));
  const row = w.document.querySelector('.ls-row');
  const tools = row.parentElement.querySelector('.ls-paging');
  Object.defineProperties(row, {clientWidth:{value:480}, scrollWidth:{value:960, configurable:true}});
  Array.from(row.children).forEach((c,i) => c.getBoundingClientRect = () => ({left:i*160}));
  row.scrollBy = ({left}) => { row.scrollLeft += left; row.dispatchEvent(new w.Event('scroll')); };
  sync([{target:row}]);
  assert.ok(!tools.hidden && tools.firstChild.disabled);
  tools.lastChild.click();
  assert.equal(row.scrollLeft,480);
  assert.ok(tools.lastChild.disabled);
  tools.firstChild.click();
  assert.equal(row.scrollLeft,0);
  Object.defineProperty(row,'scrollWidth',{value:480});
  sync([{target:row}]);
  assert.ok(tools.hidden);
});

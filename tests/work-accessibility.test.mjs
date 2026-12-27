import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

for (const file of ['my-work.html','creative-portfolio.html','workers/teacher/index.html']) {
  test(file + ' has unique IDs and named controls, including in collapsed panels', t => {
    const {window} = new JSDOM(readFileSync(file,'utf8'));
    t.after(() => window.close());
    const doc = window.document;
    const ids = [...doc.querySelectorAll('[id]')].map(n => n.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const node of doc.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls]')) {
      for (const attr of ['aria-labelledby','aria-describedby','aria-controls']) {
        const value = node.getAttribute(attr);
        if (value) for (const id of value.trim().split(/\s+/)) assert.ok(doc.getElementById(id), id);
      }
    }
    for (const node of doc.querySelectorAll('input:not([hidden]),textarea,select,dialog')) {
      assert.ok(node.labels?.length || node.getAttribute('aria-label') || node.getAttribute('aria-labelledby'), node.outerHTML);
    }
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const htmlPath = 'lessons/humanities/tutankhamuns-tomb.html';
const scriptPath = 'assets/js/lessons/tutankhamuns-tomb.js';

function loadLessonDom() {
  const html = readFileSync(htmlPath, 'utf8');
  const { window: w } = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'http://127.0.0.1:8080/lessons/humanities/tutankhamuns-tomb.html'
  });
  return w;
}

test('tutankhamuns-tomb.html meets structure, lightbox, and script separation standards', () => {
  const w = loadLessonDom();
  try {
    const doc = w.document;
    const main = doc.querySelector('main');
    assert.ok(main, 'main element exists');
    assert.equal(main.firstElementChild.id, 'adventure-stage', 'adventure stage must be first inside main');

    const inlineScripts = [...doc.querySelectorAll('script:not([src])')];
    assert.equal(inlineScripts.length, 0, 'lesson should have zero inline script blocks');

    const figures = [...doc.querySelectorAll('figure')];
    assert.equal(figures.length, 4, 'expected 4 lightbox-enabled figures');
    for (const fig of figures) {
      assert.ok(fig.hasAttribute('data-zoomable'), 'figure must have data-zoomable');
      assert.equal(fig.getAttribute('data-lightbox-group'), 'tut-tomb');
      const img = fig.querySelector('img');
      assert.ok(img && img.getAttribute('alt').trim().length > 10, 'figure img must have descriptive alt text');
      const cap = fig.querySelector('figcaption');
      assert.ok(cap && cap.textContent.trim().length > 20, 'figure must have teaching figcaption');
    }
  } finally {
    w.close();
  }
});

test('tutankhamuns-tomb.js timeline, forensics inspector, air simulator, and conservation bench work interactively', () => {
  const w = loadLessonDom();
  try {
    w.eval(readFileSync(scriptPath, 'utf8'));
    const doc = w.document;

    // 1. Timeline explorer
    const stopBtns = [...doc.querySelectorAll('#timeline [data-stop]')];
    assert.equal(stopBtns.length, 5);
    stopBtns[3].click();
    assert.equal(stopBtns[3].getAttribute('aria-pressed'), 'true');
    assert.equal(stopBtns[0].getAttribute('aria-pressed'), 'false');
    assert.equal(doc.getElementById('tut-progress-fill').style.width, '52%');
    assert.match(doc.getElementById('stop-detail').textContent, /40 centimeters/);

    // 2. Forensic evidence inspector
    const evSel = doc.getElementById('tut-evidence');
    evSel.value = 'shrine_cord';
    evSel.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.match(doc.getElementById('tut-evidence-obs').textContent, /twisted linen cord/);
    doc.getElementById('tut-evidence-btn').click();
    assert.match(doc.getElementById('tut-evidence-interp').textContent, /undisturbed/);

    // 3. Air & candle flame simulator
    const slider = doc.getElementById('o2-slider');
    const ch4 = doc.getElementById('ch4-toggle');
    slider.value = '17.0';
    slider.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.match(doc.getElementById('o2-readout').textContent, /Oxygen-depleted/);
    assert.equal(doc.getElementById('air-status-badge').textContent, 'WEAK / FLICKERING');

    slider.value = '14.0';
    slider.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.match(doc.getElementById('o2-readout').textContent, /Hypoxic/);
    assert.equal(doc.getElementById('flame-outer').getAttribute('opacity'), '0');
    assert.equal(doc.getElementById('smoke-wisp').getAttribute('opacity'), '0.85');

    slider.value = '20.0';
    slider.dispatchEvent(new w.Event('input', { bubbles: true }));
    ch4.checked = true;
    ch4.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(doc.getElementById('air-status-badge').textContent, 'IGNITION HAZARD!');
    assert.equal(doc.getElementById('flash-burst').getAttribute('opacity'), '0.92');

    // 4. Conservation bench (all 4 cases)
    const expectedRight = {
      sandals: 'wax',
      chariot: 'consolidate',
      mask: 'thermal',
      trumpet: 'micro'
    };

    // First test a wrong choice
    doc.querySelector('#tut-cons [data-cons="brush"]').click();
    assert.match(doc.getElementById('tut-cons-fb').textContent, /Too destructive/);
    assert.equal(doc.getElementById('tut-cons-score').textContent, '0 / 4 artifacts conserved safely');

    for (const [caseId, rightChoice] of Object.entries(expectedRight)) {
      doc.querySelector(`#tut-cons-cases [data-case="${caseId}"]`).click();
      doc.querySelector(`#tut-cons [data-cons="${rightChoice}"]`).click();
      assert.match(doc.getElementById('tut-cons-fb').textContent, /Correct/);
    }
    assert.equal(doc.getElementById('tut-cons-score').textContent, '4 / 4 artifacts conserved safely');
  } finally {
    w.close();
  }
});

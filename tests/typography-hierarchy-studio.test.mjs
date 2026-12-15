import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../lessons/design/typography-hierarchy-studio.html', import.meta.url), 'utf8');
const scriptCode = readFileSync(new URL('../assets/js/lessons/typography-hierarchy-studio.js', import.meta.url), 'utf8');

function bootStudio(savedJson = null) {
  const dom = new JSDOM(html, {
    url: 'https://example.org/lessons/design/typography-hierarchy-studio.html',
    runScripts: 'outside-only'
  });
  const { window } = dom;
  if (savedJson) {
    window.localStorage.setItem('classroomos:typography-project:v1', JSON.stringify(savedJson));
  }
  window.URL.createObjectURL = () => 'blob:mock';
  window.URL.revokeObjectURL = () => {};
  window.eval(scriptCode);
  return { dom, window, doc: window.document };
}

test('boots with 6 tiers, scale ladder readouts, and WCAG contrast badge', () => {
  const { window, doc } = bootStudio();
  try {
    assert.equal(doc.querySelectorAll('#preview-stage .eye-anchor:not([hidden])').length, 6);
    assert.equal(doc.getElementById('scale-h1').textContent, '31.25 px');
    assert.equal(doc.getElementById('scale-body').textContent, '16.00 px');
    assert.equal(doc.getElementById('scale-caption').textContent, '12.80 px');
    assert.match(doc.getElementById('metric-contrast').textContent, /AAA/);
    assert.match(doc.getElementById('metric-verdict').textContent, /Clear hierarchy/);
  } finally {
    window.close();
  }
});

test('loads legacy v1 project JSON with 4 copy fields and original settings', () => {
  const legacy = {
    version: 1,
    copy: {
      kicker: 'Issue 1',
      title: 'Legacy Title',
      deck: 'Legacy Deck',
      body: 'Legacy Body'
    },
    settings: {
      pairing: 'mono',
      scale: '1.333',
      weight: '400',
      leading: '1.6',
      tracking: '0.5',
      guide: true
    }
  };
  const { window, doc } = bootStudio(legacy);
  try {
    assert.equal(doc.getElementById('pv-title').textContent, 'Legacy Title');
    assert.equal(doc.getElementById('preview-stage').dataset.pairing, 'mono');
    assert.ok(doc.getElementById('preview-stage').classList.contains('show-heat'));
    assert.equal(doc.getElementById('scale-h1').textContent, '37.90 px');
  } finally {
    window.close();
  }
});

test('noise template triggers flat-hierarchy diagnosis and tie badges, resolved by scale/weight', () => {
  const { window, doc } = bootStudio();
  try {
    const preset = doc.getElementById('template-preset');
    preset.value = 'noise';
    preset.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.match(doc.getElementById('metric-verdict').textContent, /Flat hierarchy/);
    const badges = [...doc.querySelectorAll('#preview-stage .eye-rank')].map(el => el.textContent);
    assert.ok(badges.some(text => text.includes('≈')));

    const scale = doc.getElementById('scale-select');
    scale.value = '1.333';
    scale.dispatchEvent(new window.Event('input', { bubbles: true }));
    const weight = doc.getElementById('title-weight');
    weight.value = '800';
    weight.dispatchEvent(new window.Event('input', { bubbles: true }));
    const leading = doc.getElementById('leading-slider');
    leading.value = '1.5';
    leading.dispatchEvent(new window.Event('input', { bubbles: true }));
    const measure = doc.getElementById('measure-slider');
    measure.value = '60';
    measure.dispatchEvent(new window.Event('input', { bubbles: true }));

    assert.match(doc.getElementById('metric-verdict').textContent, /Clear hierarchy/);
  } finally {
    window.close();
  }
});

test('placard challenge starts with failing contrast and completes 4/4 when fixed', () => {
  const { window, doc } = bootStudio();
  try {
    doc.querySelector('[data-start-challenge="placard"]').click();
    const bar = doc.getElementById('studio-challenge-bar');
    assert.equal(bar.hidden, false);
    assert.match(doc.getElementById('metric-contrast').textContent, /Fail/);
    assert.equal(doc.getElementById('studio-challenge-progress').textContent, '0/4');

    const surface = doc.getElementById('surface-select');
    surface.value = 'warm';
    surface.dispatchEvent(new window.Event('input', { bubbles: true }));

    const pairing = doc.getElementById('type-pairing');
    pairing.value = 'museum';
    pairing.dispatchEvent(new window.Event('input', { bubbles: true }));

    const scale = doc.getElementById('scale-select');
    scale.value = '1.250';
    scale.dispatchEvent(new window.Event('input', { bubbles: true }));

    const measure = doc.getElementById('measure-slider');
    measure.value = '54';
    measure.dispatchEvent(new window.Event('input', { bubbles: true }));

    assert.equal(doc.getElementById('studio-challenge-progress').textContent, '4/4');
    assert.ok(bar.classList.contains('is-complete'));
  } finally {
    window.close();
  }
});

test('anatomy explorer updates detail text and SVG active state', () => {
  const { window, doc } = bootStudio();
  try {
    const btn = doc.querySelector('[data-anatomy-term="x-height"]');
    btn.click();
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    assert.ok(doc.querySelector('[data-anatomy-group="x-height"]').classList.contains('is-active'));
    assert.match(doc.getElementById('anatomy-detail').textContent, /x-height/);
  } finally {
    window.close();
  }
});

test('export HTML generates a standalone document without errors', () => {
  const { window, doc } = bootStudio();
  try {
    let capturedBlob = null;
    window.URL.createObjectURL = blob => {
      capturedBlob = blob;
      return 'blob:ok';
    };
    doc.querySelector('[data-action="export"]').click();
    assert.ok(capturedBlob);
    assert.equal(capturedBlob.type, 'text/html;charset=utf-8');
  } finally {
    window.close();
  }
});

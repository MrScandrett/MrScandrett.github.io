import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('assets/js/visitor-memory.js', 'utf8');

function makeNode(tag, props = {}) {
  const attrs = { ...(props.attrs || {}) };
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    id: props.id || '',
    name: props.name || '',
    type: props.type || '',
    value: props.value ?? '',
    defaultValue: props.defaultValue ?? '',
    checked: Boolean(props.checked),
    defaultChecked: Boolean(props.defaultChecked),
    disabled: Boolean(props.disabled),
    readOnly: Boolean(props.readOnly),
    multiple: Boolean(props.multiple),
    options: props.options || [],
    textContent: props.text || '',
    children: props.children || [],
    parentElement: null,
    getAttribute(k) {
      if (k === 'placeholder') return props.placeholder ?? null;
      return attrs[k] ?? null;
    },
    cloneNode() {
      return makeNode(tag, {
        ...props,
        attrs: { ...attrs },
        children: el.children.map((c) => c.cloneNode()),
      });
    },
    remove() {
      if (el.parentElement) {
        el.parentElement.children = el.parentElement.children.filter((c) => c !== el);
        el.parentElement = null;
      }
      // Also rebuild textContent for fake DOM clones when child controls are stripped
    },
    closest(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      let cur = el;
      while (cur) {
        if (parts.some((p) => {
          if (p === '[data-memory-ignore]') return cur.getAttribute('data-memory-ignore') != null;
          if (p === '[data-creation-app]') return cur.getAttribute('data-creation-app') != null;
          if (p === 'label') return cur.tagName === 'LABEL';
          if (p === 'fieldset') return cur.tagName === 'FIELDSET';
          if (p === 'section') return cur.tagName === 'SECTION';
          if (p === '.fl-problem') return (cur.getAttribute('class') || '').includes('fl-problem');
          return false;
        })) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const parts = sel.split(',').map((s) => s.trim());
      const walk = (node) => {
        for (const c of node.children || []) {
          const hit = parts.some((p) => {
            if (p === 'textarea' || p === 'select' || p === 'input' || p === 'button' || p === 'output' || p === 'script' || p === 'style' || p === 'legend' || p === 'p' || p === 'h1' || p === 'h2' || p === 'h3' || p === 'h4' || p === 'label') {
              return c.tagName === p.toUpperCase();
            }
            if (p === 'input:not([type])') return c.tagName === 'INPUT' && !c.type;
            if (p.startsWith('input[type="')) {
              const t = p.slice(12, -2);
              return c.tagName === 'INPUT' && c.type === t;
            }
            if (p.startsWith('label[for="')) {
              const id = p.slice(11, -2);
              return c.tagName === 'LABEL' && c.getAttribute('for') === id;
            }
            return false;
          });
          if (hit) out.push(c);
          walk(c);
        }
      };
      walk(el);
      return out;
    },
  };
  el.children.forEach((c) => { c.parentElement = el; });
  return el;
}

function loadMemory() {
  const body = makeNode('body');
  const win = {
    location: { href: 'https://example.com/lessons/music/pioneers/beethoven.html' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {}, length: 0, key: () => null },
    addEventListener() {},
    dispatchEvent() {},
    document: {
      readyState: 'loading',
      title: 'Beethoven | ClassroomOS',
      body,
      head: makeNode('head'),
      documentElement: makeNode('html'),
      addEventListener() {},
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
    },
  };
  vm.runInNewContext(SOURCE, {
    window: win,
    globalThis: win,
    document: win.document,
    localStorage: win.localStorage,
    location: win.location,
    URL,
    CSS: { escape: (s) => s },
    CustomEvent: function () {},
    Blob: function () {},
  });
  return win.ClassroomOSMemory;
}

test('collectTurnInSummary groups filled answers by section, handles radios, and skips ignored/default fields', () => {
  const mem = loadMemory();

  const ta = makeNode('textarea', { name: 'reflection', value: 'Bone conduction travels through solid skull.' });
  const lbl = makeNode('label', { text: 'How did Beethoven hear the piano?', children: [ta] });

  const r1 = makeNode('input', { type: 'radio', name: 'q2', value: 'A', checked: false });
  const r2 = makeNode('input', { type: 'radio', name: 'q2', value: 'B', checked: true });
  const r2Lbl = makeNode('label', { text: 'Inner ear cochlea', children: [r2] });
  const legend = makeNode('legend', { text: 'Which organ converts vibration to nerve signals?' });
  const fs1 = makeNode('fieldset', { children: [legend, makeNode('label', { text: 'Outer ear', children: [r1] }), r2Lbl] });

  const unchanged = makeNode('input', { type: 'text', name: 'blank', value: '' });
  const ignored = makeNode('textarea', { name: 'hud', value: 'noise', attrs: { 'data-memory-ignore': '' } });
  const studioInput = makeNode('input', { type: 'number', name: 'measure', value: '92', attrs: { 'data-creation-app': '' } });
  const secHeading = makeNode('h2', { text: 'Check Understanding' });
  const sec = makeNode('section', { children: [secHeading, lbl, fs1, unchanged, ignored, studioInput] });
  const main = makeNode('main', { children: [sec] });
  const docRoot = {
    title: 'Sound & Hearing | ClassroomOS',
    body: main,
    querySelector: (sel) => (sel === 'main' ? main : null),
  };

  const summary = mem.collectTurnInSummary(docRoot);
  assert.equal(summary.title, 'Sound & Hearing');
  assert.equal(summary.count, 2);
  assert.equal(summary.sections.length, 1);
  assert.equal(summary.sections[0].heading, 'Check Understanding');
  assert.deepEqual(Array.from(summary.sections[0].items, (i) => ({ prompt: i.prompt, answer: i.answer })), [
    { prompt: 'How did Beethoven hear the piano?', answer: 'Bone conduction travels through solid skull.' },
    { prompt: 'Which organ converts vibration to nerve signals?', answer: 'Inner ear cochlea' },
  ]);
});

test('buildTurnInHtml escapes HTML/script payloads and formats metadata safely', () => {
  const mem = loadMemory();
  const html = mem.buildTurnInHtml(
    {
      title: 'Optics <Lab>',
      module: 'Physics',
      exportedAt: '2026-12-15T12:00:00Z',
      count: 1,
      sections: [{
        heading: 'Reflection & Refraction',
        items: [{ prompt: 'What changed <angle>?', answer: '<script>alert(1)</script>\nLine 2' }],
      }],
    },
    { name: '<b>Alex</b>', period: 'P2' }
  );

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;b&gt;Alex&lt;\/b&gt;/);
  assert.match(html, /Optics &lt;Lab&gt;/);
  assert.match(html, /P2/);
  assert.match(html, /Generated on-device in ClassroomOS/);
});

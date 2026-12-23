import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('assets/js/presenter-mode.js', 'utf8');

function makeEl(tag, opts = {}) {
  const attrs = { ...(opts.attrs || {}) };
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    textContent: opts.text || '',
    hidden: Boolean(opts.hidden),
    isContentEditable: Boolean(opts.editable),
    children: opts.children || [],
    parent: null,
    scrolled: 0,
    style: { props: {}, setProperty(k, v) { this.props[k] = v; }, removeProperty(k) { delete this.props[k]; } },
    getAttribute(k) { return attrs[k] ?? null; },
    setAttribute(k, v) { attrs[k] = String(v); },
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k); },
    removeAttribute(k) { delete attrs[k]; },
    toggleAttribute(k, force) {
      const on = force === undefined ? !this.hasAttribute(k) : Boolean(force);
      if (on) this.setAttribute(k, ''); else this.removeAttribute(k);
    },
    contains(other) {
      let cur = other;
      while (cur) { if (cur === el) return true; cur = cur.parent; }
      return false;
    },
    closest(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      let cur = el;
      while (cur) {
        if (parts.some((p) => {
          if (p === '[hidden]') return cur.hidden;
          if (p === '[aria-hidden="true"]') return cur.getAttribute('aria-hidden') === 'true';
          if (p === 'section') return cur.tagName === 'SECTION';
          if (p === '.lesson-section') return (cur.getAttribute('class') || '').includes('lesson-section');
          if (p === '.content-section') return (cur.getAttribute('class') || '').includes('content-section');
          return false;
        })) return cur;
        cur = cur.parent;
      }
      return null;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const list = [];
      const parts = sel.split(',').map((s) => s.trim());
      const walk = (node) => {
        for (const ch of node.children || []) {
          const matched = parts.some((p) => {
            if (/^h[1-4]$/i.test(p)) return ch.tagName === p.toUpperCase();
            if (p === 'section') return ch.tagName === 'SECTION';
            if (p === '.lesson-section') return (ch.getAttribute('class') || '').includes('lesson-section');
            if (p === '.content-section') return (ch.getAttribute('class') || '').includes('content-section');
            return false;
          });
          if (matched) list.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return list;
    },
    scrollIntoView() { el.scrolled += 1; },
  };
  el.children.forEach((c) => { c.parent = el; });
  return el;
}

function loadPresenter({ presenting = false, rootEl = null } = {}) {
  const html = makeEl('html', { attrs: presenting ? { 'data-classroom-presentation': '' } : {} });
  const win = {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    sessionStorage: { map: {}, getItem(k) { return this.map[k] ?? null; }, setItem(k, v) { this.map[k] = v; } },
    matchMedia: () => ({ matches: true }),
    document: {
      readyState: 'loading',
      documentElement: html,
      body: rootEl || makeEl('body'),
      head: makeEl('head'),
      addEventListener() {},
      removeEventListener() {},
      createElement(tag) { return makeEl(tag); },
      querySelector(sel) {
        if (sel === 'main') return rootEl;
        return null;
      },
      querySelectorAll() { return []; },
    },
  };
  vm.runInNewContext(SOURCE, { window: win, globalThis: win, URL, CustomEvent: function () {} });
  return { api: win.ClassroomOSPresenter, win, html };
}

test('collectSections deduplicates nested sections, skips hidden nodes, and extracts headings', () => {
  const h2A = makeEl('h2', { text: 'Warm Up' });
  const secA = makeEl('section', { children: [h2A] });
  const hiddenSec = makeEl('section', { hidden: true, children: [makeEl('h2', { text: 'Hidden' })] });
  const innerA = makeEl('section', { children: [makeEl('h3', { text: 'Nested Sub' })] });
  const wrapper = makeEl('section', { children: [secA, innerA, hiddenSec] });
  const standaloneH2 = makeEl('h2', { text: 'Reflection' });
  const main = makeEl('main', { children: [wrapper, standaloneH2] });

  const { api } = loadPresenter({ rootEl: main });
  const found = api.collectSections(main);

  assert.equal(found.length, 3);
  assert.deepEqual(Array.from(found, (f) => f.title), ['Warm Up', 'Nested Sub', 'Reflection']);
});

test('step clamps at bounds and setScale clamps cleanly', () => {
  const s1 = makeEl('section', { children: [makeEl('h2', { text: 'One' })] });
  const s2 = makeEl('section', { children: [makeEl('h2', { text: 'Two' })] });
  const main = makeEl('main', { children: [s1, s2] });

  const { api, html } = loadPresenter({ rootEl: main });
  api.refresh();

  assert.equal(api.step(-1), 0);
  assert.equal(api.step(1), 1);
  assert.equal(api.step(5), 1);
  assert.equal(s2.scrolled, 2);

  assert.equal(api.setScale(99), 1.38);
  assert.equal(api.setScale(0.1), 0.9);
  assert.equal(html.style.props['--presenter-scale'], '0.9');
});

test('shouldHandleKey ignores editable targets and modified shortcuts', () => {
  const { api: off } = loadPresenter({ presenting: false });
  assert.equal(off.shouldHandleKey({ key: ']', target: makeEl('div') }), false);

  const { api: on } = loadPresenter({ presenting: true });
  assert.equal(on.shouldHandleKey({ key: ']', target: makeEl('div') }), true);
  assert.equal(on.shouldHandleKey({ key: ']', target: makeEl('textarea') }), false);
  assert.equal(on.shouldHandleKey({ key: ']', target: makeEl('canvas') }), false);
  assert.equal(on.shouldHandleKey({ key: ']', target: makeEl('div', { editable: true }) }), false);
  assert.equal(on.shouldHandleKey({ key: ']', metaKey: true, target: makeEl('div') }), false);
});

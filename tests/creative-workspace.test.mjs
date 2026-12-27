import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { mountDock, mountExportMenu } from '../assets/js/workspace-ribbon.mjs';

for (const lesson of [
  '2d-design/vector-drawing-studio', '2d-design/drawing-foundations',
  '2d-design/composition-layout-studio', '2d-design/poster-design-project',
  '2d-design/2d-game-dev/pixel-art-sprites', 'design/typography-hierarchy-studio'
]) {
  test(lesson + ' panel controls and export actions', () => {
    const html = readFileSync(new URL('../lessons/' + lesson + '.html', import.meta.url), 'utf8');
    const { window } = new JSDOM(html, { url:'https://example.org/' });
    const doc = window.document;
    const button = doc.querySelector('[data-creation-primary] button[data-dock]');
    const panels = button.getAttribute('aria-controls').split(' ').map(id => doc.getElementById(id));
    mountDock(button);
    button.click();
    assert.equal(button.getAttribute('aria-expanded'), 'false');
    assert.ok(panels.every(panel => panel.hasAttribute('data-dock-closed')));
    const restored = button.cloneNode(true);
    button.replaceWith(restored);
    panels.forEach(panel => panel.removeAttribute('data-dock-closed'));
    mountDock(restored);
    assert.ok(panels.every(panel => panel.hasAttribute('data-dock-closed')));
    restored.click();
    assert.ok(panels.every(panel => !panel.hasAttribute('data-dock-closed')));
    if (/composition|poster/.test(lesson)) {
      const menu = doc.querySelector('details.studio-export');
      mountExportMenu(menu);
      const summary = menu.querySelector('summary');
      for (const id of ['export-png', 'export-svg', 'print-design']) {
        summary.click();
        assert.ok(menu.open);
        menu.querySelector('#' + id).click();
        assert.ok(!menu.open);
      }
      summary.click();
      menu.querySelector('button').dispatchEvent(new window.KeyboardEvent('keydown', { key:'Escape', bubbles:true }));
      assert.ok(!menu.open);
      assert.equal(doc.activeElement, summary);
    }
    window.close();
  });
}

test('Layer Lab options can collapse without hiding the tool rail', async t => {
  const { Studio } = await import('../assets/js/lessons/layer-lab/studio.mjs');
  const { window } = new JSDOM('<main id="pe-studio"></main>', { url:'https://example.org/' });
  const { document } = window;
  const studio = Object.create(Studio.prototype);
  Object.assign(studio, { root:document.querySelector('main'), uid:'lls1', opts:{}, groups:[], menus() { return { File:[] }; }, updateColors() {}, setTool() {} });
  const globals = { window, document, ResizeObserver:class { observe() {} } };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable:true, value });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key]; });
  }
  t.after(() => { clearInterval(studio.antsTimer); window.close(); });
  studio.build();
  const button = document.querySelector('[data-dock="photo"]');
  button.click();
  assert.ok(studio.el.options.hasAttribute('data-dock-closed'));
  assert.ok(!studio.el.toolbox.closest('[data-dock-closed]'));
  button.click();
  assert.ok(!studio.el.options.hasAttribute('data-dock-closed'));
});

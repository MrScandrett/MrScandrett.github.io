import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

function makeDom(html, url = 'https://example.org/lessons/computer-science/graphics-and-games/text-adventure-builder.html') {
  const { window: w } = new JSDOM(html, { runScripts: 'outside-only', url });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  return w;
}

test('all 4 Wave 1 historical adventures pass BFS map checker and win via walkthrough', () => {
  const w = makeDom('<div id="chronicles"></div>');
  try {
    w.eval(readFileSync('assets/js/lessons/text-adventure-builder.js', 'utf8'));
    w.eval(readFileSync('assets/js/historical-adventures.js', 'utf8'));
    assert.equal(w.HISTORICAL_ADVENTURES.length, 4);

    for (const adv of w.HISTORICAL_ADVENTURES) {
      assert.ok(w.ADV_PRESETS[adv.id], `ADV_PRESETS missing ${adv.id}`);
      const rep = w.checkAdventure(adv.config);
      assert.equal(rep.problems.length, 0, `${adv.id} lint problems: ${rep.problems.join('; ')}`);
      assert.equal(rep.fatal, false, `${adv.id} fatal`);
      assert.equal(rep.unreachable.length, 0, `${adv.id} unreachable: ${rep.unreachable.join(', ')}`);
      assert.equal(rep.lockedAway.length, 0, `${adv.id} lockedAway: ${rep.lockedAway.join(', ')}`);
      assert.equal(rep.neverTaken.length, 0, `${adv.id} neverTaken: ${JSON.stringify(rep.neverTaken)}`);
      assert.equal(rep.capped, false, `${adv.id} capped`);
      assert.equal(rep.win, true, `${adv.id} win`);
      assert.equal(rep.deadEnds, 0, `${adv.id} deadEnds`);

      // Replay the BFS shortest walkthrough through AdventureEngine
      const eng = w.AdventureEngine(null, adv.config);
      let S = eng.initial();
      for (const cmd of rep.path) {
        const res = eng.exec(S, cmd);
        S = res.S;
      }
      assert.equal(S.over, 'win', `${adv.id} walkthrough should reach win`);
    }
  } finally {
    w.close();
  }
});

test('HistoricalAdventures shelf launches, runs quick & typed commands, switches tabs, and opens debrief', () => {
  const w = makeDom('<div id="chronicles"></div>');
  try {
    w.eval(readFileSync('assets/js/lessons/text-adventure-builder.js', 'utf8'));
    w.eval(readFileSync('assets/js/historical-adventures.js', 'utf8'));
    const root = w.document.getElementById('chronicles');
    let labOpened = null;
    const ctrl = w.HistoricalAdventures.mount(root, {
      mode: 'shelf',
      onOpenLab(id) { labOpened = id; }
    });

    const cards = root.querySelectorAll('.chr-card');
    assert.equal(cards.length, 4);

    // Launch Tutankhamun's Tomb
    root.querySelector('[data-adv-start="tut"]').click();
    assert.ok(root.querySelector('.chr-desk'), 'Play desk rendered');
    assert.equal(ctrl.state().room, 'dig_camp');

    // Switch to Map and Field Dispatch tabs and back to Scene
    root.querySelector('[data-chr-tab="map"]').click();
    assert.ok(root.querySelector('.chr-map-panel svg'), 'Map SVG rendered');
    root.querySelector('[data-chr-tab="dispatch"]').click();
    assert.ok(root.querySelector('.chr-dispatch-panel'), 'Dispatch panel rendered');
    root.querySelector('[data-chr-tab="scene"]').click();

    // Run commands from the BFS walkthrough to reach the historical debrief
    // Simulated decisions (two per story) pause the walkthrough until answered.
    const answerDecisions = () => {
      let btn;
      while ((btn = root.querySelector('.chr-decision button'))) btn.click();
    };
    const rep = w.checkAdventure(w.ADV_PRESETS.tut.config);
    for (const cmd of rep.path) {
      answerDecisions();
      const input = root.querySelector('.chr-form input');
      input.value = cmd;
      root.querySelector('.chr-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    }
    assert.equal(ctrl.state().over, 'win');
    assert.ok(root.querySelector('.chr-debrief'), 'Historical debrief shown on win');

    // Test "Edit JSON in Adventure Lab" callback
    const labBtn = [...root.querySelectorAll('.chr-footer button')].find(b => b.textContent.includes('Edit JSON'));
    labBtn.click();
    assert.equal(labOpened, 'tut');
  } finally {
    w.close();
  }
});

test('data-adventure embed auto-mounts directly into Play Mode on history lessons', () => {
  const w = makeDom(
    '<div data-adventure="apollo13"></div>',
    'https://example.org/lessons/cosmology/apollo-13.html'
  );
  try {
    w.eval(readFileSync('assets/js/lessons/text-adventure-builder.js', 'utf8'));
    w.eval(readFileSync('assets/js/historical-adventures.js', 'utf8'));
    const host = w.document.querySelector('[data-adventure="apollo13"]');
    assert.ok(host.querySelector('.chr-desk'), 'Embed should open straight into Play Mode');
    assert.ok(host.textContent.includes('Command Module Odyssey'));
    const remixLink = [...host.querySelectorAll('a')].find(a => a.textContent.includes('Remix'));
    assert.ok(remixLink.href.includes('text-adventure-builder.html?adventure=apollo13#lab'));
  } finally {
    w.close();
  }
});

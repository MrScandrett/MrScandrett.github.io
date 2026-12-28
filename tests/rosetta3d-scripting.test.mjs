import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createRuleEditor } from '../assets/js/rosetta3d/rule-editor.mjs';
import { addPiece, emptyScene } from '../assets/js/rosetta3d/scene-edit.mjs';
import { validateScene } from '../assets/js/rosetta3d/scene.mjs';
import { createWorld, createCharacter } from '../assets/js/rosetta3d/controller.mjs';
import { createGame } from '../assets/js/rosetta3d/game.mjs';

test('starter scripts create editable branches and run after a scene round trip', t => {
  const { window } = new JSDOM(readFileSync(new URL('../game-studio.html', import.meta.url), 'utf8'));
  globalThis.document = window.document;
  globalThis.Option = window.Option;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  t.after(() => { window.close(); delete globalThis.document; delete globalThis.Option; });
  const made = addPiece(addPiece(emptyScene(), 'goal', [10, 0, 10]).scene, 'block', [5, 0, 3]);
  let level = made.scene;
  const editor = createRuleEditor({ scene: () => level, chosen: () => made.ids, attempt: fn => fn(),
    later: fn => fn(), commit: next => { level = next; editor.refresh(); } });
  editor.refresh();
  const buttons = document.querySelectorAll('.gs-starters button');
  assert.equal(buttons.length, 4);
  for (const i of [0, 1, 3, 2]) buttons[i].click();
  document.querySelector('.gs-lane-else button').click();
  assert.ok(document.activeElement.matches('.gs-part-else select'));
  level = validateScene(JSON.parse(JSON.stringify(level)));
  assert.equal(level.rules.length, 5);
  const world = createWorld(level), player = createCharacter(world), messages = [];
  const game = createGame(world, player, { say: text => messages.push(text) });
  for (let i = 0; i < 365; i++) {
    world.step(1/60); player.step(1/60, {}); game.step(1/60);
  }
  assert.equal(game.value(level.vars[0].id), 3);
  assert.deepEqual(messages.slice(0, 3), ['Ready?', 'Go!', 'Three ticks!']);
  assert.match(messages[3], /Goal still open/);
});

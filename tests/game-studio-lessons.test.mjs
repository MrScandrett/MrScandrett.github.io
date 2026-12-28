/* The Game Studio 3D pathway teaches with real engine data. These checks fail if the engine moves and a lesson is left behind. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DO, IF, WHEN, checkRules, emptySlots, sentence } from '../assets/js/rosetta3d/rules.mjs';
import { checkPeople } from '../assets/js/rosetta3d/minds.mjs';
import { EXAMPLES, SCENE, blockDefinitions } from '../assets/js/lessons/game-studio-rule-blocks.mjs';

const DIR = new URL('../lessons/game-studio/', import.meta.url);
const pages = readdirSync(DIR).filter((f) => f.endsWith('.html')).map((name) => ({ name, html: readFileSync(new URL(name, DIR), 'utf8') }));
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const samples = (attr) => pages.flatMap(({ name, html }) => [...html.matchAll(new RegExp(`<code[^>]*${attr}[^>]*>([\\s\\S]*?)</code>`, 'g'))].map((m) => ({ name, data: JSON.parse(decode(m[1])) })));

test('every engine rule block has a lesson block', () => {
  const made = new Set(blockDefinitions().map((b) => b.type));
  for (const [part, list] of Object.entries({ when: WHEN, if: IF, do: DO })) for (const type of Object.keys(list)) assert.ok(made.has(`gs3d_${part}_${type}`), `${part} ${type}`);
});

test('the example rules are complete and read as sentences', () => {
  for (const e of EXAMPLES) {
    const [rule] = checkRules([{ id: e.key, ...e.rule }]);
    assert.equal(emptySlots(rule).length, 0, e.key);
    assert.doesNotMatch(sentence(SCENE, rule), /\(empty\)|undefined/, e.key);
  }
});

test('rules printed in the lessons are ones the engine accepts unchanged', () => {
  const all = samples('data-engine-rules'); assert.ok(all.length >= 6, `only ${all.length} samples`);
  for (const { name, data } of all) {
    const rules = data.map((r, i) => ({ id: `r${i}`, ...r }));
    assert.deepEqual(checkRules(rules), rules, name);
  }
});

test('people printed in the lessons are ones the engine accepts', () => {
  const all = samples('data-engine-states'); assert.ok(all.length >= 1);
  for (const { name, data } of all) {
    const [person] = checkPeople([{ id: 'p', pos: [0, 0, 0], states: data }], new Set(), () => []);
    assert.deepEqual(person.states, data, name);
  }
});

test('the pathway names other engines only where it compares or exports', () => {
  for (const { name, html } of pages) assert.equal(html.match(/GDScript|CharacterBody3D|queue_free|\.tscn|res:\/\/|godot-adventure/i)?.[0], undefined, name);
});

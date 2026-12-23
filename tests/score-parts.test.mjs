// Listening by part: what counts as tune, bass and accompaniment, which sections a score offers, and what the player lets through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../assets/js/music-notation.js';
import '../assets/js/score-engine.js';
import { partsOf, levelFor, sectionOf, QUIET } from '../src/score-engine/parts.mjs';
import { findMotifs } from '../src/score-engine/listening.mjs';

const { ScoreEngine: E } = globalThis;
const { scores } = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url)));
const cache = new Map();
function load(id) {
  if (!cache.has(id)) { const m = E.prepare({ ...structuredClone(scores[id]), id }); E.analyse(m); cache.set(id, { m, p: partsOf(m, findMotifs(m)) }); }
  return cache.get(id);
}
// The pitches of one role in the measures from..to (written order, from 1), in time order.
function heard(id, role, from, to = from) {
  const { m, p } = load(id), out = [];
  m.staves.forEach(st => { for (let i = from - 1; i < to; i++) st.bars[i].events.forEach(e => { if (e.kind === 'note') (e.pitches || []).forEach(q => { const midi = q.midi + (st.sounding || 0); if (p.roleOf(e, midi) === role) out.push([e.abs, midi]); }); }); });
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
}
const labels = (id, kind) => load(id).p.parts.filter(x => x.kind === kind).map(x => x.label);

test('a piano melody is its own line, with inner notes and bass kept apart', () => {
  assert.deepEqual(heard('beethoven-pathetique-2', 'tune', 1, 2), [60, 58, 63, 61]);
  assert.deepEqual(heard('beethoven-pathetique-2', 'bass', 1), [44, 49]);
  assert.deepEqual(heard('chopin-waltz-69-2', 'bass', 2), [47], 'oom, not pah-pah');
  assert.deepEqual(heard('chopin-waltz-69-2', 'rest', 2), [54, 59, 62, 54, 59, 62]);
});

test('a tune in the left hand is followed there where the score marks it', () => {
  assert.deepEqual(heard('chopin-prelude-6', 'tune', 1), [47, 50, 54, 59, 62, 61, 62]);
  assert.deepEqual(heard('beethoven-moonlight-1', 'tune', 1, 4), [], 'the triplets of the introduction are not the melody');
  assert.deepEqual(heard('beethoven-moonlight-1', 'tune', 62), [44, 44, 44]);
  assert.deepEqual(heard('schumann-wild-rider-68-8', 'tune', 11), [53, 48, 53, 57, 53, 57]);
});

test('a singer or soloist is the melody, and an orchestra answers when the soloist rests', () => {
  const { m, p } = load('schubert-ave-maria');
  assert.ok(m.staves[0].bars.every(b => b.events.every(e => e.kind !== 'note' || p.eventRoles(e).has('tune'))));
  assert.deepEqual(heard('schubert-ave-maria', 'tune', 1, 2), [], 'the piano introduction is accompaniment');
  assert.ok(p.clear);
});

test('where voices share the tune, the top line is not called the melody', () => {
  for (const id of ['bach-invention-1', 'bach-fugue-c-major', 'pachelbel-canon']) assert.ok(labels(id, 'role').includes('Top line'), id);
  for (const id of ['mozart-k331-theme', 'chopin-nocturne-9-2', 'bach-minuet-g', 'mozart-sonata-facile']) assert.ok(labels(id, 'role').includes('Melody'), id);
});

test('an orchestra is offered by section, and a choir by singer', () => {
  assert.deepEqual(labels('beethoven-symphony-5-1', 'section'), ['Woodwinds', 'Brass', 'Timpani', 'Strings']);
  assert.deepEqual(labels('bach-jesu', 'section'), ['Voices', 'Keyboard']);
  assert.ok(['Soprano', 'Alto', 'Tenor', 'Bass'].every(x => labels('bach-jesu', 'line').includes(x)));
  assert.equal(sectionOf({ label: 'Bass', instrument: 'bassoon' }), 'Voices', 'a choir bass played by a bassoon sound is still a singer');
  assert.equal(sectionOf({ label: 'Bassoons' }), 'Woodwinds');
  assert.equal(sectionOf({ label: 'Double bass', instrument: 'bass' }), 'Strings');
});

test('in every score each layer has notes, each note one layer, and no two choices look alike', () => {
  for (const id of Object.keys(scores)) {
    const { m, p } = load(id); if (!p) continue;
    const notes = E.playList(m), counts = { tune: 0, bass: 0, rest: 0 };
    notes.forEach(n => { counts[p.noteRole(n)]++; });
    p.parts.filter(x => x.kind === 'role').forEach(x => assert.ok(counts[x.id] > 0, `${id}: no ${x.id}`));
    p.parts.filter(x => x.kind !== 'role').forEach(x => assert.ok(notes.some(n => [n, ...(n.also || [])].some(c => x.has(c.staff, c.voice))), `${id}: ${x.label} is silent`));
    const names = p.parts.map(x => x.label); assert.equal(new Set(names).size, names.length, `${id}: ${names}`);
    for (const t of scores[id].tune || []) assert.match(t.at, /^\d+:[\d.]+-\d+:[\d.]+$/, id);
  }
});

test('alone, in front and left out set how loud each side is', () => {
  const part = {};
  assert.deepEqual([levelFor('alone', part, true), levelFor('alone', part, false)], [1, 0]);
  assert.deepEqual([levelFor('front', part, true), levelFor('front', part, false)], [1, QUIET]);
  assert.deepEqual([levelFor('without', part, true), levelFor('without', part, false)], [0, 1]);
  assert.equal(levelFor('alone', null, false), 1);
});

test('the player lets through only the chosen part, and staff mutes still count', () => {
  const { m, p } = load('beethoven-pathetique-2'), player = new E.Player({}, m), tune = (s, v, r) => (r === 'tune' ? 1 : 0);
  assert.ok(player.notes.every(n => player.levelOf(n) === 1));
  player.setParts(p); player.setFocus(tune);
  assert.ok(player.notes.every(n => n.layer.level === Math.max(...[n, ...(n.also || [])].map(c => +(p.noteRole(c) === 'tune')))));
  player.mutes[0] = true;
  assert.ok(player.notes.filter(n => n.staff === 0).every(n => player.levelOf(n) === 0));
  player.mutes[0] = false; player.setFocus(null);
  assert.ok(player.notes.every(n => player.levelOf(n) === 1));
});

test('a note two voices share is heard with either of them', () => {
  const m = E.prepare({ id: 'x', key: 0, time: '4/4', staves: [{ clef: 'treble', voices: [{ notes: 'C5/4 D5/4 E5/4 F5/4' }, { notes: 'C5/4 B4/4 A4/4 G4/4' }] }] }); E.analyse(m);
  const shared = E.playList(m).find(n => n.midi === 72);
  assert.deepEqual([shared, ...shared.also].map(n => n.voice).sort(), [0, 1]);
});

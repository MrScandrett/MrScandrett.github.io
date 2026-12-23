import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const W = require('../assets/js/lessons/drum-workspace-core.js');
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const start = (extra = {}) => W.clean({ ...W.DEFAULTS, ...extra });

test('every setting is either the beat or a setting, and has a name for undo', () => {
  assert.deepEqual([...W.BEAT, ...W.SETTINGS].sort(), Object.keys(W.DEFAULTS).sort());
  for (const key of Object.keys(W.DEFAULTS)) assert.ok(W.NAMES[key], `${key} needs a name in NAMES`);
  assert.ok(W.same(W.clean(W.DEFAULTS), W.DEFAULTS), 'the starting state is already clean');
});

test('clean repairs anything storage can hand back', () => {
  for (const junk of [null, undefined, 7, 'x', [], { tracks: 4, sound: [], tempo: 'fast' }, { tracks: { snare: 9 }, sound: { kit: '<b>', lanes: { kick: null } } }]) {
    const out = W.clean(junk);
    assert.deepEqual(Object.keys(out).sort(), Object.keys(W.DEFAULTS).sort());
    assert.ok(W.same(W.clean(out), out), 'cleaning twice changes nothing');
  }
  const out = W.clean({ tempo: 900, swingAmount: -4, volume: 200, meter: '7/9', size: 'huge', count: 'loud', name: 'a'.repeat(200) });
  assert.deepEqual([out.tempo, out.swingAmount, out.volume, out.meter, out.size, out.count, out.name.length], [180, 0, 100, '4/4', 'normal', 'auto', 60]);
  assert.deepEqual(W.clean({ tracks: {} }).tracks, {}, 'a cleared beat stays empty');
  assert.equal(W.clean({ meter: '3/4', tracks: { hat: 'xxxxxxxxxxxxxxxx' } }).tracks.hat.length, 12, 'a beat is as long as its meter');
  assert.deepEqual(W.clean({ sound: { kit: 'brush', lanes: { kick: { tune: 3, evil: 1, sample: 'sub' }, nope: {} } } }).sound, { kit: 'brush', lanes: { kick: { tune: 3, sample: 'sub' } } });
});

test('undo and redo walk back and forward through whole states', () => {
  const h = W.createHistory(start());
  assert.equal(h.undo(), null);
  assert.equal(h.commit(start({ tempo: 120 })), 'Speed');
  assert.equal(h.commit(start({ tempo: 120, click: true })), 'Click track');
  assert.equal(h.commit(start({ tempo: 120, click: true })), '', 'no change is not a step');
  assert.equal(h.undoLabel(), 'Click track');
  let back = h.undo();
  assert.deepEqual([back.label, back.state.click, back.state.tempo], ['Click track', false, 120]);
  assert.equal(h.redoLabel(), 'Click track');
  assert.equal(h.undo().state.tempo, 100);
  assert.equal(h.undoLabel(), '');
  assert.equal(h.redo().state.tempo, 120);
  h.commit(start({ tempo: 120, swing: true }));
  assert.equal(h.redoLabel(), '', 'a new change drops the redo steps');
});

test('a dragged slider is one step, and separate drags are separate', () => {
  let now = 0;
  const h = W.createHistory(start(), { clock: () => now });
  for (let t = 101; t <= 140; t++) { now += 30; h.commit(start({ tempo: t })); }
  now += 5000;
  h.commit(start({ tempo: 90 }));
  assert.equal(h.undo().state.tempo, 140);
  assert.equal(h.undo().state.tempo, 100);
  // Dragging back to the start leaves nothing to undo.
  const quiet = W.createHistory(start(), { clock: () => now });
  quiet.commit(start({ volume: 60 })); quiet.commit(start({ volume: 70 }));
  assert.equal(quiet.undoLabel(), '');
  // Squares are never merged, however fast they are tapped.
  const taps = W.createHistory(start(), { clock: () => now });
  taps.commit(start({ tracks: { kick: 'x' } })); taps.commit(start({ tracks: { kick: 'xx' } }));
  assert.equal(taps.undo().state.tracks.kick, 'x---------------');
});

test('history is capped, survives a reload, and shrugs off a broken save', () => {
  const h = W.createHistory(start(), { limit: 10 });
  for (let i = 0; i < 40; i++) h.commit(start({ tracks: { kick: '-'.repeat(i % 16) + 'x' } }), 'Hit ' + i);
  let steps = 0;
  while (h.undo()) steps++;
  assert.equal(steps, 9);
  while (h.redo());
  h.undo();
  const again = W.createHistory(start(), { saved: JSON.parse(JSON.stringify(h.save())) });
  assert.ok(W.same(again.current(), h.current()));
  assert.deepEqual([again.undoLabel(), again.redoLabel()], [h.undoLabel(), h.redoLabel()]);
  assert.equal(h.save(3).list.length, 3);
  for (const saved of [{ list: 'x' }, { list: [] }, { list: [null, 4] }, { at: 99, list: [{ state: {} }] }]) assert.ok(W.createHistory(start(), { saved }).current().meter);
  // Saving while many steps are undone still keeps the state on screen.
  const deep = W.createHistory(start());
  for (let i = 0; i < 60; i++) deep.commit(start({ tracks: { kick: '-'.repeat(i % 16) + 'x' } }), String(i));
  for (let i = 0; i < 55; i++) deep.undo();
  assert.ok(W.same(W.createHistory(start(), { saved: deep.save(25) }).current(), deep.current()));
});

test('undo says what moved in words a student would use', () => {
  const beat = tracks => start({ tracks: { ...W.DEFAULTS.tracks, ...tracks } });
  assert.equal(W.describe(start(), beat({ kick: 'x-------x-x-----' })), 'Kick on 3 &');
  assert.equal(W.describe(start(), beat({ snare: '------------x---' })), 'Snare off on 2');
  assert.equal(W.describe(start(), beat({ hat: 'xxxxxxxxxxxxxxxx' })), 'Beat');
  assert.equal(W.describe(start(), W.clean({ ...start(), meter: '3/4' })), 'Time signature');
  assert.equal(W.describe(start(), start({ click: true, countIn: true, volume: 20 })), 'Click track and 2 more');
  assert.equal(W.describe(start(), start()), '');
});

test('presets and resets keep the beat; clearing keeps the settings', () => {
  const mine = start({ name: 'Mine', tempo: 77, swing: true, tracks: { ride: 'x---x---x---x---' }, volume: 30 });
  for (const id of Object.keys(W.PRESETS)) {
    const set = W.presetSettings(id);
    assert.deepEqual(Object.keys(set).sort(), [...W.PRESET_KEYS].sort(), `${id} sets every preset key`);
    const on = W.clean({ ...mine, ...set });
    for (const key of W.BEAT) assert.deepEqual(on[key], mine[key], `${id} leaves ${key} alone`);
    assert.equal(on.volume, 30, `${id} never changes the volume`);
    assert.equal(W.presetOf(on), id);
    assert.ok(W.PRESETS[id].label && W.PRESETS[id].about);
  }
  assert.equal(W.presetOf(start({ click: true })), null);
  assert.equal(W.presetSettings('toString'), null);
  const reset = W.clean({ ...mine, click: true, ...W.resetSettings() });
  assert.deepEqual(W.changedSettings(reset), []);
  assert.deepEqual([reset.name, reset.tempo], ['Mine', 77]);
  const cleared = W.clean({ ...mine, ...W.clearBeat() });
  assert.deepEqual([cleared.tracks, cleared.tempo, cleared.volume], [{}, 77, 30]);
  assert.deepEqual(W.changedSettings(cleared), ['volume']);
  assert.ok(W.same(W.startOver(), W.DEFAULTS));
  assert.notEqual(W.startOver().tracks, W.DEFAULTS.tracks, 'the defaults can’t be edited through a reset');
});

test('saved beats keep the music and its sounds, replace by name, and stop at the limit', () => {
  const one = W.saveBeat([], start({ tempo: 88, volume: 5 }), '  My funk ', 1);
  assert.deepEqual([one.list[0].name, one.list[0].state.name, one.list[0].state.tempo, one.list[0].state.volume], ['My funk', 'My funk', 88, undefined]);
  const two = W.saveBeat(one.list, start({ tempo: 90 }), 'MY FUNK', 2);
  assert.deepEqual([two.replaced, two.list.length, two.list[0].id, two.list[0].state.tempo], [true, 1, '1', 90]);
  assert.equal(W.saveBeat([], start(), '   ', 3), null);
  const full = Array.from({ length: W.MAX_SAVED }, (_, i) => ({ id: String(i), name: 'b' + i, state: start() }));
  assert.equal(W.saveBeat(full, start(), 'one more', 'x'), null);
  assert.ok(W.saveBeat(full, start(), 'b3', 'x'), 'a full list can still be updated');
  assert.deepEqual(W.cleanSaved([null, {}, { id: 'a', name: ' ', state: {} }, { id: 'a', name: 'ok', state: { tempo: 9 } }]).map(b => [b.name, b.state.tempo]), [['ok', 50]]);
});

test('starter grooves bring their own meter and swing', () => {
  const waltz = W.fromGroove({ name: 'Waltz', beats: 3, tempo: 108, tracks: { hat: 'x-x-x-x-x-x-' } });
  assert.deepEqual([waltz.meter, waltz.swing], ['3/4', false]);
  const shuffle = W.fromGroove({ name: 'Shuffle', swing: true, tempo: 92, tracks: { ride: 'x-x-' } });
  assert.deepEqual([shuffle.swing, shuffle.swingAmount, 'volume' in shuffle], [true, 100, false]);
});

test('the page has a control for every setting, and the workspace has its four rooms', () => {
  const html = read('lessons/music/instruments/drums.html');
  const panel = html.slice(html.indexOf('id="drSettings"'), html.indexOf('</aside>', html.indexOf('id="drSettings"')));
  for (const key of ['meter', 'swing', 'swingAmount', 'swingUnit', 'feel', 'click', 'countIn', 'volume', 'size', 'count', 'allDrums'])
    assert.match(panel, new RegExp(`data-dw-set="${key}"`), `${key} has a control in the sidebar`);
  for (const key of ['meter', 'swing', 'swingAmount', 'swingUnit', 'feel', 'click', 'countIn', 'volume', 'size', 'count', 'allDrums'])
    assert.equal(html.split(`data-dw-set="${key}"`).length, 2, `${key} has exactly one control`);
  assert.match(panel, /data-dw-sound/);
  assert.match(html, /data-drum-workspace/);
  for (const file of ['drum-workspace-core.js', 'drum-workspace.js']) assert.ok(html.includes('lessons/' + file), file);
});

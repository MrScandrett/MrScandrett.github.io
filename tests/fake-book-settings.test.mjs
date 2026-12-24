import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import data from '../data/fake-book.json' with { type: 'json' };
import {
  CONTROLS, DEFAULTS, MAX_POINTS, PRESETS, SETUP_KEYS, TUNE, WORK, addPoint, changesFrom, cleanPoints, cleanSettings, cleanSetups, createHistory, fromOriginal, valueName,
  makePoint, originalArrangement, presetSettings, presetState, restorePoint, settingName, startingPoint,
} from '../src/fake-book/settings.mjs';
import { MELODY } from '../src/fake-book/melody.mjs';
import { ago } from '../src/fake-book/recovery-panel.mjs';
import { HARMONY_FLAGS } from '../src/fake-book/reharm.mjs';

const copy = x => JSON.parse(JSON.stringify(x));
const raw = data.tunes.find(t => t.id === 'twinkle');
const fresh = (more = {}) => ({ ...copy(DEFAULTS), ...startingPoint(DEFAULTS, raw, 12), tune: raw.id, ...copy(more) });
const noteKey = tune => JSON.stringify([tune, 'original', 'written', 0, 0, 60]);
const WORKED = {
  chordEdits: { twinkle: { 2: { text: 'F', key: 'C' } }, saints: { 1: { text: 'G7', key: 'G' } } },
  pitchEdits: { [noteKey('twinkle')]: { steps: 1, alter: 0 }, [noteKey('saints')]: { steps: 2, alter: 0 } },
  tabPins: { twinkle: [{ start: 0 }] }, chordShapes: { twinkle: { C: 'x' } }, tabPlan: { twinkle: [{ from: 1 }] },
};

test('every setting has a home and a name a student can read', () => {
  for (const key of [...WORK, ...TUNE]) assert.ok(key in DEFAULTS, key);
  const apart = ['tune', 'recent', 'libView', 'readingProfiles'];
  assert.deepEqual(new Set([...CONTROLS, ...WORK, ...TUNE, ...apart]), new Set(Object.keys(DEFAULTS)));
  for (const key of [...CONTROLS, ...WORK, ...TUNE]) assert.notEqual(settingName(key), key, key + ' needs a name in NAMES');
});

test('damaged or outdated saved settings fall back one at a time', () => {
  const clean = cleanSettings({ melody: 'nope', voicing: 'shell', vol: { melody: 10 }, chordEdits: 'x', zoom: 'big', key: 'H', tempo: 9e9, junk: 1, tabPos: '5' });
  assert.deepEqual(clean, { voicing: 'shell', vol: { ...DEFAULTS.vol, melody: 10 }, tabPos: '5' });
  assert.deepEqual(cleanSettings(null), {});
  assert.deepEqual(cleanSettings(DEFAULTS), copy(DEFAULTS), 'the defaults themselves are all usable');
});

test('reset settings keeps the instrument, contrast and everything the student made', () => {
  const opts = fresh({ ...WORKED, player: 'guitar', highContrast: true, theoryTritone: true, names: true, tempo: 200 });
  const next = startingPoint(opts, raw, 12);
  for (const key of WORK) assert.ok(!(key in next), key);
  assert.equal(next.player, 'guitar'); assert.equal(next.posInst, 'guitar'); assert.equal(next.showTab, true); assert.equal(next.highContrast, true);
  assert.equal(next.theoryTritone, false); assert.equal(next.names, false); assert.equal(next.tempo, raw.tempo);
  assert.deepEqual(changesFrom({ ...opts, ...next }, startingPoint({ ...opts, ...next }, raw, 12)), []);
});

test('restore original arrangement takes back only this tune’s chord and note edits', () => {
  const next = originalArrangement(fresh({ ...WORKED, theorySevenths: true, key: 'F' }), raw, 12);
  assert.deepEqual(Object.keys(next.chordEdits), ['saints']);
  assert.deepEqual(Object.keys(next.pitchEdits), [noteKey('saints')]);
  for (const key of ['tabPins', 'chordShapes', 'tabPlan']) assert.ok(!(key in next), key + ' is fingering, not arrangement');
  assert.equal(next.key, raw.key); assert.equal(next.theorySevenths, false);
});

test('changes are counted by name, in words', () => {
  const base = startingPoint(fresh(), raw, 12);
  assert.deepEqual(changesFrom(fresh(), base), []);
  const rows = changesFrom(fresh({ theoryTritone: true, chordLabels: 'roman', showLyrics: false, voicing: 'open', key: 'Eb', from: 2, to: 4 }), base);
  assert.deepEqual(rows.map(r => r.label).sort(), ['Key E♭', 'Loop', 'Lyrics off', 'Roman numerals', 'Tritone substitutions', 'Voicing: Open / drop 2'].sort());
  assert.deepEqual(rows.find(r => r.label === 'Loop').keys.sort(), ['from', 'to']);
});

test('what differs from the original: the music counts, everyday practice settings alone do not', () => {
  const same = fromOriginal(fresh(), raw, 12);
  assert.deepEqual([same.rows, same.work, same.changed], [[], {}, false]);
  for (const everyday of [{ tempo: 60 }, { octave: 1 }, { names: true, zoom: 2, from: 2, to: 4, singer: true, voicing: 'open' }])
    assert.equal(fromOriginal(fresh(everyday), raw, 12).changed, false, JSON.stringify(everyday));
  for (const changed of [{ key: 'Eb' }, { theorySevenths: true }, { melody: Object.keys(MELODY)[1] }, { chordEdits: { [raw.id]: { 2: { text: 'F', key: 'C' } } } }])
    assert.equal(fromOriginal(fresh(changed), raw, 12).changed, true, JSON.stringify(changed));
  const both = fromOriginal(fresh({ key: 'Eb', tempo: 60 }), raw, 12);
  assert.deepEqual(both.rows.map(r => r.name).sort(), ['Key', 'Tempo'], 'and then the tempo is named too, because it goes back as well');
  const back = { ...fresh({ key: 'Eb', theorySevenths: true }), ...originalArrangement(fresh({ key: 'Eb', theorySevenths: true }), raw, 12) };
  assert.equal(fromOriginal(back, raw, 12).changed, false, 'restoring really clears it');
});

test('values read as words', () => {
  for (const [key, value, words] of [['key', 'Eb', 'E♭'], ['names', true, 'On'], ['tempo', 90, '90 beats a minute'], ['zoom', 1.2, '120%'], ['tabPos', 'auto', 'Automatic'],
    ['voicing', 'open', 'Open / drop 2'], ['sitOut', [], 'Everyone'], ['sitOut', ['bass', 'drums'], 'No bass, no drums'], ['showTab', null, 'Automatic']])
    assert.equal(valueName(key, value), words, key);
  assert.equal(valueName('vol', { ...DEFAULTS.vol, drums: 0 }, DEFAULTS.vol), 'drums 0', 'only the player that moved');
});

test('presets: each sets the same keys, and any later change shows as modified', () => {
  const keys = Object.keys(presetSettings('standard')).sort();
  for (const id of Object.keys(PRESETS)) {
    const settings = presetSettings(id);
    assert.deepEqual(Object.keys(settings).sort(), keys, id);
    assert.deepEqual(cleanSettings(settings), settings, id + ' uses real values');
    const opts = fresh({ ...settings, preset: id });
    assert.equal(presetState(opts).modified, false, id);
    assert.equal(presetState({ ...opts, theoryWalk: true }).modified, true, id);
    assert.equal(presetState({ ...opts, tempo: 61, zoom: 2 }).modified, false, 'tempo and size are not part of a preset');
  }
  assert.ok(HARMONY_FLAGS.every(f => !presetSettings('beginner')[f] && !presetSettings('standard')[f]));
  const setups = cleanSetups([{ id: '7', name: 'Mine', settings: Object.fromEntries(SETUP_KEYS.map(k => [k, fresh({ names: true })[k]])) }, { id: 1 }, null]);
  assert.equal(setups.length, 1);
  assert.deepEqual(presetState(fresh({ names: true, preset: 'my:7' }), setups), { id: 'my:7', label: 'Mine', modified: false });
  assert.equal(presetState(fresh({ preset: 'my:gone' }), setups).id, null);
});

test('undo and redo walk back through any mix of settings, exactly', () => {
  const opts = fresh();
  let clock = 0;
  const h = createHistory(() => opts, { clock: () => clock += 5000 });
  h.rebase();
  const states = [copy(opts)];
  const edits = [{ names: true }, { theoryTritone: true, mode: 'band' }, { vol: { ...opts.vol, bass: 5 } }, { chordEdits: { twinkle: { 1: { text: 'F' } } } }, { key: 'D' }, { zoom: 2 }];
  for (const e of edits) { Object.assign(opts, copy(e)); assert.ok(h.commit()); states.push(copy(opts)); }
  assert.equal(h.commit(), null, 'nothing moved, nothing recorded');
  for (let i = edits.length - 1; i >= 0; i--) { Object.assign(opts, h.undo().settings); assert.deepEqual(opts, states[i]); }
  assert.equal(h.undo(), null);
  for (let i = 1; i <= edits.length; i++) { Object.assign(opts, h.redo().settings); assert.deepEqual(opts, states[i]); }
  Object.assign(opts, h.undo().settings); h.rebase();
  opts.solfege = true; h.commit();
  assert.equal(h.redoLabel(), '', 'a new change ends the redo line');
});

test('a dragged slider is one step; two separate moves are two', () => {
  const opts = fresh();
  let now = 0;
  const h = createHistory(() => opts, { clock: () => now });
  h.rebase();
  const first = opts.tempo;
  for (const t of [101, 102, 103]) { opts.tempo = t; now += 50; h.commit(); }
  now += 5000; opts.tempo = 150; h.commit();
  Object.assign(opts, h.undo().settings); assert.equal(opts.tempo, 103);
  Object.assign(opts, h.undo().settings); assert.equal(opts.tempo, first);
});

test('undo on another tune leaves the first tune’s key and edits alone, and finds them again later', () => {
  const opts = fresh();
  const h = createHistory(() => opts, { clock: (() => { let t = 0; return () => t += 5000; })() });
  h.rebase();
  opts.names = true; h.commit();
  opts.chordEdits = { twinkle: { 1: { text: 'F' } } }; h.commit();
  Object.assign(opts, { tune: 'saints', key: 'F', tempo: 180 });
  assert.equal(h.commit(), null, 'opening a tune is not a settings change');
  assert.equal(h.undoLabel(), 'Note names');
  Object.assign(opts, h.undo().settings); h.rebase();
  assert.equal(opts.names, false); assert.ok(opts.chordEdits.twinkle); assert.equal(opts.key, 'F');
  assert.equal(h.undo(), null);
  opts.tune = 'twinkle'; h.commit();
  assert.equal(h.undoLabel(), 'Chord edit');
  Object.assign(opts, h.undo().settings);
  assert.deepEqual(opts.chordEdits, {});
});

test('looking up a tune’s picks, or the speed trainer, leaves nothing to undo', () => {
  const opts = fresh(), h = createHistory(() => opts);
  h.rebase();
  opts.pianoShapes.twinkle = {}; assert.equal(h.commit(), null);
  opts.tempo += 4; h.absorb('tempo'); assert.equal(h.commit(), null);
});

test('restore points bring settings back and can never delete newer work', () => {
  const before = fresh({ ...WORKED, names: true, tempo: 77 });
  const point = makePoint(before, { label: 'Before X', tune: raw, now: 1 });
  assert.deepEqual(Object.keys(point.work.chordEdits), ['twinkle'], 'only this tune’s work is kept');
  const [stored] = cleanPoints(copy([point]));
  const later = fresh({ chordEdits: { saints: { 3: { text: 'D7' } } }, tabPins: { twinkle: [{ start: 9 }] } });
  const same = restorePoint(later, stored, 'twinkle');
  assert.equal(same.names, true); assert.equal(same.tempo, 77);
  assert.deepEqual(Object.keys(same.chordEdits).sort(), ['saints', 'twinkle']);
  assert.ok(!('tabPins' in same), 'newer picks win');
  assert.ok(!('tempo' in restorePoint(later, stored, 'saints')), 'a tempo stays with its tune');
  let list = addPoint([], point);
  assert.equal(addPoint(list, { ...point, at: 2 }), list, 'no repeats');
  const other = makePoint(fresh(), { label: 'Other', tune: raw, now: 3 });
  assert.deepEqual(addPoint(addPoint(list, other), { ...point, at: 4 }).map(p => p.at), [4, 3], 'an older repeat moves up');
  for (let i = 0; i < 20; i++) list = addPoint(list, makePoint(fresh({ tempo: 60 + i }), { label: 'n', tune: raw, now: i }));
  assert.equal(list.length, MAX_POINTS); assert.equal(list[0].settings.tempo, 79);
  assert.deepEqual(cleanPoints([{ at: 'x' }, null, 3]), []); assert.deepEqual(cleanPoints('x'), []);
  assert.equal(ago(0, 30e3), 'just now'); assert.equal(ago(0, 60e3), '1 minute ago'); assert.equal(ago(0, 3 * 864e5), '3 days ago');
});

/* ================================================================ on the page */
async function page(t, stored = {}) {
  const dom = new JSDOM(readFileSync('lessons/music/theory/fake-book.html', 'utf8'), {
    url: 'https://example.org/lessons/music/theory/fake-book.html#tune=twinkle', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  t.after(() => w.close());
  for (const [k, v] of Object.entries(stored)) w.localStorage.setItem(k, JSON.stringify(v));
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.fetch = async () => ({ json: async () => ({ tunes: data.tunes.filter(x => ['twinkle', 'saints'].includes(x.id)) }) });
  w.HTMLElement.prototype.scrollIntoView = w.HTMLElement.prototype.scrollBy = () => {};
  for (const script of d.querySelectorAll('script[src]')) {
    const file = new URL(script.src).pathname.slice(1);
    if (script.type === 'module' || !/\/(music-notation|saxophone-fingerings|ireal|score-navigation|piano-chords|guitar-chords|triad-assistant|fake-book[^/]*)\.js$/.test(file)) continue;
    Object.defineProperty(d, 'currentScript', { value: script, configurable: true });
    w.eval(readFileSync(file, 'utf8'));
  }
  const settle = () => new Promise(r => setTimeout(r, 15));
  await settle();
  const $ = s => d.querySelector(s);
  return { w, d, $, settle, opts: w.FakeBook.state().opts, stored: k => JSON.parse(w.localStorage.getItem(k)),
    async press(s) { $(s).click(); await settle(); },
    async set(s, v) { const c = $(s); if (c.type === 'checkbox') c.checked = v; else c.value = v; c.dispatchEvent(new w.Event('change', { bubbles: true })); await settle(); },
    async key(k, more = {}, at = d.body) { at.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, ctrlKey: true, bubbles: true, cancelable: true, ...more })); await settle(); } };
}
const chords = p => p.w.FakeBook.state().view.concertChords.map(c => c.q).join(' ');

test('page: undo and redo reach controls, theory and chord edits; typing keeps its own undo', async t => {
  const p = await page(t), plain = chords(p);
  assert.equal(p.$('[data-fb-undo]').getAttribute('aria-disabled'), 'true');
  await p.set('[data-fb-theory="theorySevenths"]', true);
  const rich = chords(p);
  assert.notEqual(rich, plain);
  await p.set('[data-fb-names]', true);
  p.$('[data-fb-edit-symbols]').value = 'Am';
  p.$('[data-fb-chord-editor]').dispatchEvent(new p.w.Event('submit', { bubbles: true, cancelable: true })); await p.settle();
  assert.ok(p.opts.chordEdits.twinkle);
  await p.key('z', {}, p.$('[data-fb-edit-symbols]'));
  assert.ok(p.opts.chordEdits.twinkle, 'Ctrl+Z inside a text field is left to the field');
  await p.key('z'); assert.ok(!p.opts.chordEdits.twinkle?.[1]);
  await p.key('z'); assert.equal(p.opts.names, false); assert.equal(p.$('[data-fb-names]').checked, false);
  assert.match(p.$('[data-fb-undo]').title, /^Undo: Seventh chords/);
  await p.press('[data-fb-undo]'); assert.equal(chords(p), plain);
  await p.key('z', { shiftKey: true }); assert.equal(chords(p), rich);
  assert.equal(p.$('[data-fb-theory="theorySevenths"]').checked, true);
  assert.equal(p.stored('fakebook:v1').theorySevenths, true, 'undo and redo are saved');
});

test('page: presets, the modified note, change chips and each reset scope', async t => {
  const p = await page(t);
  p.$('[data-fb-tools]').click(); p.$('[data-fb-dock-tab="start"]').click(); await p.settle();
  const on = () => p.$('[data-presets] [aria-pressed="true"]');
  assert.equal(on().dataset.preset, 'standard'); assert.equal(p.$('[data-changes-count]').textContent, 'No changes');
  await p.press('[data-preset="jazz"]');
  assert.equal(on().dataset.preset, 'jazz'); assert.equal(on().querySelector('.fb-preset-state').textContent, 'On');
  assert.equal(p.$('[data-changes-count]').textContent, '3 changes');
  await p.set('[data-fb-theory="theoryTritone"]', true);
  assert.match(on().textContent, /with your changes/);
  await p.press('[data-change-keys="theoryTritone"]');
  assert.equal(p.opts.theoryTritone, false); assert.equal(on().querySelector('.fb-preset-state').textContent, 'On');

  p.opts.chordEdits.twinkle = { 2: { text: 'F', key: 'C' } }; p.opts.tabPins.twinkle = [{ start: 0, pos: [] }];
  await p.set('[data-fb-names]', true);
  await p.press('[data-reset-scope="theory"]');
  assert.equal(p.opts.theorySevenths, false); assert.equal(p.opts.names, true, 'theory only');
  await p.press('[data-reset-scope="settings"]');
  assert.equal(p.opts.names, false); assert.ok(p.opts.chordEdits.twinkle); assert.ok(p.opts.tabPins.twinkle);
  await p.press('[data-reset-scope="tune"]');
  assert.ok(!p.opts.chordEdits.twinkle); assert.ok(p.opts.tabPins.twinkle, 'fingerings stay');
  assert.match(p.$('[data-recover-status]').textContent, /Undo brings back your 1 edit\./);
  await p.key('z'); assert.ok(p.opts.chordEdits.twinkle);
});

test('page: before → after, resetting one tab, and the way back to the original above the music', async t => {
  const p = await page(t), bar = () => p.$('[data-changed-bar]'), count = id => p.$('[data-fb-dock-tab="' + id + '"] [data-tab-count]').textContent;
  assert.equal(bar().hidden, true);
  await p.set('[data-fb-names]', true);
  assert.equal(bar().hidden, true, 'note names are not a change to the tune');
  await p.set('[data-fb-key]', 'Eb'); await p.set('[data-fb-theory="theorySevenths"]', true); await p.set('[data-fb-theory="theoryNinths"]', true);
  assert.equal(bar().hidden, false, 'and it shows with Settings closed'); assert.equal(p.$('[data-fb-dock]').hidden, true);
  assert.match(p.$('[data-changed-text]').textContent, /^Changed from the original: .*and 1 more$/);
  await p.press('[data-changed-see]');
  assert.equal(p.$('[data-fb-dock-tab][aria-selected="true"]').dataset.fbDockTab, 'start');
  const row = keys => p.$('[data-change-keys="' + keys + '"]').closest('li');
  assert.equal(row('key').querySelector('del').textContent, 'C'); assert.equal(row('key').querySelector('ins').textContent, 'E♭');
  assert.equal(row('names').querySelector('ins').textContent, 'On');
  assert.deepEqual([...p.d.querySelectorAll('[data-changes] h3')].map(h => h.textContent), ['The music', 'The page and the sound']);
  assert.match(count('arrange'), /^2/); assert.match(count('part'), /^1/); assert.match(count('sheet'), /^1/); assert.equal(count('band'), '');

  p.opts.chordEdits.twinkle = { 2: { text: 'F', key: 'C' } };
  await p.press('[data-fb-dock-tab="arrange"]');
  assert.equal(p.$('[data-reset-scope="tab"]').textContent, 'Reset Arrange (2)');
  await p.press('[data-reset-scope="tab"]');
  assert.equal(p.opts.theorySevenths, false); assert.equal(p.opts.key, 'Eb', 'only this tab'); assert.equal(p.opts.names, true);
  assert.ok(p.opts.chordEdits.twinkle, 'chord edits are the student’s work'); assert.equal(p.$('[data-reset-scope="tab"]').hidden, true);
  await p.key('z'); assert.equal(p.opts.theorySevenths, true);

  await p.press('[data-fb-dock-tab="start"]');
  assert.match(p.$('[data-changes]').textContent, /Your own work on this tune.*1 chord edit/);
  await p.press('[data-take-back="chordEdits"]');
  assert.ok(!p.opts.chordEdits.twinkle); assert.equal(p.opts.key, 'Eb'); assert.equal(p.$('[data-take-back]'), null);
  await p.key('z'); assert.ok(p.opts.chordEdits.twinkle);
  await p.press('[data-changed-bar] [data-reset-scope="tune"]');
  assert.equal(bar().hidden, true); assert.equal(p.opts.key, 'C'); assert.ok(!p.opts.chordEdits.twinkle); assert.equal(p.opts.names, true);
  await p.key('z'); assert.ok(p.opts.chordEdits.twinkle); assert.equal(p.opts.key, 'Eb');
});

test('page: a saved setup and restore points survive closing the page', async t => {
  const p = await page(t);
  p.$('[data-fb-tools]').click(); p.$('[data-fb-dock-tab="start"]').click();
  await p.set('[data-fb-names]', true);
  p.opts.chordEdits.twinkle = { 2: { text: 'F', key: 'C' } };
  p.$('#fbSetupName').value = 'My set';
  p.$('[data-setup-save]').dispatchEvent(new p.w.Event('submit', { bubbles: true, cancelable: true })); await p.settle();
  await p.press('[data-reset-scope="tune"]'); await p.press('[data-reset-scope="settings"]');
  const keep = Object.fromEntries(['fakebook:v1', 'fakebook:setups:v1', 'fakebook:restore:v1'].map(k => [k, p.stored(k)]));

  const q = await page(t, keep);
  q.$('[data-fb-tools]').click(); q.$('[data-fb-dock-tab="start"]').click(); await q.settle();
  assert.equal(q.opts.names, false);
  const mine = [...q.d.querySelectorAll('[data-preset]')].find(b => b.textContent.includes('My set'));
  mine.click(); await q.settle();
  assert.equal(q.opts.names, true); assert.equal(mine.isConnected, false);
  assert.match(q.$('[data-presets] [aria-pressed="true"]').textContent, /My set/);
  const point = [...q.d.querySelectorAll('[data-point]')].find(b => b.textContent.includes('restoring the original'));
  point.click(); await q.settle();
  assert.deepEqual(copy(q.opts.chordEdits.twinkle), { 2: { text: 'F', key: 'C' } });
  await q.press('[data-setup-delete]'); assert.equal(q.stored('fakebook:setups:v1').length, 1, 'asks first');
  await q.press('[data-setup-delete]'); assert.equal(q.stored('fakebook:setups:v1').length, 0);
});

test('page: a damaged save still opens, and guided practice is not undone into the saved settings', async t => {
  const p = await page(t, { 'fakebook:v1': { tune: 'twinkle', melody: 'gone', rhythm: 5, voicing: null, key: 'Q', chordEdits: [], names: true } });
  assert.ok(p.$('#fakebook').classList.contains('is-ready'));
  assert.equal(p.opts.melody, 'original'); assert.equal(p.opts.names, true);
  await p.press('[data-rep-apply]');
  assert.equal(p.$('[data-rep-exit]').hidden, false);
  assert.equal(p.$('[data-fb-undo]').getAttribute('aria-disabled'), 'true', 'a practice step is not a settings change');
  p.$('[data-fb-tools]').click(); p.$('[data-fb-dock-tab="start"]').click(); await p.settle();
  await p.press('[data-preset="jazz"]');
  assert.equal(p.$('[data-rep-exit]').hidden, true); assert.equal(p.opts.theorySevenths, true);
});

// Fake Book settings: the guide to every control, settings search, the three levels, the goal tabs and Explain.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { GUIDE, LEVELS, TABS, cleanGuide, findSettings, inLevel, tabOf } from '../src/fake-book/settings-guide.mjs';
import { CONTROLS, DEFAULTS, TUNE, changesFrom } from '../src/fake-book/settings.mjs';

const data = JSON.parse(readFileSync('data/fake-book.json', 'utf8'));
const ids = (q, more) => findSettings(q, { more }).map(e => e.id);

test('every entry is complete, short and names a real setting', () => {
  assert.equal(new Set(GUIDE.map(e => e.id)).size, GUIDE.length, 'ids are unique');
  for (const e of GUIDE) {
    assert.ok(TABS[e.tab] && e.at && e.name && /^[A-Z“ -~–—’”♭♯]/.test(e.what), e.id);
    assert.ok(e.what.length <= 95 && /[.!?]”?$/.test(e.what), e.id + ' is one short sentence or two: ' + e.what);
  }
  const known = new Set([...Object.keys(DEFAULTS), 'showAnalysis', 'showLyrics', 'measureShapes', 'showPos', 'posInst', 'saxFingers', 'bassLine']);
  for (const e of GUIDE) if (e.key) assert.ok(known.has(e.key), e.id + ' → ' + e.key);
});

test('search: plain words, music words, questions and typos all land on the right control', () => {
  for (const [query, id] of [
    ['tempo', 'tempo'], ['make it slower', 'tempo'], ['louder drums', 'vol-drums'], ['why is the band so loud', 'vol-'], ['swing', 'feel'],
    ['roman numerals', 'chord-labels'], ['reverb', 'venue'], ['transpose', 'key'], ['tritone sub', 'theoryTritone'], ['251', 'theoryApproach'],
    ['left hand', 'bass-clef'], ['how do I loop', 'loop'], ['sing', 'singer'], ['bigger notes', 'size'], ['metronom', 'click'], ['lyrcs', 'lyrics'],
    ['how do I undo a mistake', 'undo'], ['start over', 'reset'], ['turn off the click', 'click'], ['Metronome', 'click'], ['colored notes', 'colors'],
  ]) assert.ok(ids(query)[0]?.startsWith(id), query + ' → ' + ids(query).join(', '));
  for (const nothing of ['', '   ', '!!', 'zzzz']) assert.deepEqual(ids(nothing), [], JSON.stringify(nothing));
  assert.ok(ids('the').length <= 10);
  for (const e of GUIDE) assert.ok(findSettings(e.name, { limit: 12 }).includes(e), 'its own name finds ' + e.id);
  assert.deepEqual(ids('bossa nova', e => e.id === 'style' ? ['Bossa nova'] : [])[0], 'style', 'words on the choices count');
});

test('what the page remembers: newcomers start in Essentials, everyone else keeps the full panel', () => {
  assert.deepEqual(cleanGuide(null, true), { level: 1, explain: true });
  assert.deepEqual(cleanGuide(null, false), { level: 3, explain: false });
  assert.deepEqual(cleanGuide({ level: 9, explain: 'x' }, false), { level: 3, explain: false });
  assert.deepEqual(cleanGuide({ level: 2, explain: false }, true), { level: 2, explain: false });
  assert.deepEqual([cleanGuide({ view: 'simple' }, false).level, cleanGuide({ view: 'all' }, true).level], [1, 3], 'the two old views carry over');
});

test('levels: the everyday settings are Essentials, theory comes later, and anything in use always shows', () => {
  const at = (...ids) => ids.map(id => GUIDE.find(e => e.id === id).level);
  assert.deepEqual(at('player', 'key', 'names', 'name-style', 'fingers', 'lyrics'), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(at('piano-voicing', 'triad-inv', 'rhythm', 'articulation', 'players-in', 'theoryNinths'), [2, 2, 2, 2, 2, 2]);
  assert.deepEqual(at('reharm', 'theoryBorrow', 'theoryTritone', 'singerF4', 'low-bass'), [3, 3, 3, 3, 3]);
  for (const tab of Object.keys(TABS)) if (tab !== 'top') assert.ok(GUIDE.some(e => e.tab === tab && e.level === 1), tab + ' has something at every level');
  for (const e of GUIDE) assert.ok(LEVELS[e.level], e.id);
  const tritone = GUIDE.find(e => e.id === 'theoryTritone');
  assert.equal(inLevel(tritone, 2, new Set()), false); assert.equal(inLevel(tritone, 1, new Set(['theoryTritone'])), true); assert.equal(inLevel(tritone, 3, new Set()), true);
});

test('every setting that can be listed as changed belongs to a tab', () => {
  for (const key of [...CONTROLS, ...TUNE]) {
    const other = typeof DEFAULTS[key] === 'number' ? DEFAULTS[key] + 1 : 'x';
    if (changesFrom({ [key]: other }, { [key]: DEFAULTS[key] }).length) assert.ok(TABS[tabOf(key)], key + ' has no tab: add it to settings-guide.mjs');
  }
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
  const settle = () => new Promise(r => setTimeout(r, 15)), $ = s => d.querySelector(s);
  await settle();
  return { w, d, $, settle, opts: w.FakeBook.state().opts, stored: k => JSON.parse(w.localStorage.getItem(k)),
    async tab(id) { if ($('[data-fb-dock]').hidden) $('[data-fb-tools]').click(); $('[data-fb-dock-tab="' + id + '"]').click(); await settle(); },
    async press(s) { $(s).click(); await settle(); },
    async set(s, v) { const c = $(s); if (c.type === 'checkbox') c.checked = v; else c.value = v; c.dispatchEvent(new w.Event('change', { bubbles: true })); await settle(); },
    async type(text) { $('[data-find]').value = text; $('[data-find]').dispatchEvent(new w.Event('input', { bubbles: true })); await settle(); },
    async key(k, at = d.activeElement) { at.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await settle(); },
    away: s => !!$(s).closest('[data-view-hidden]') };
}

test('page: the guide covers every control in Settings, and every entry is really there', async t => {
  const p = await page(t);
  await p.tab('band');
  const inside = GUIDE.filter(e => e.tab !== 'top'), covered = new Set();
  for (const e of GUIDE) {
    const nodes = [...p.d.querySelectorAll(e.at)];
    assert.ok(nodes.length, e.id + ' points at nothing: ' + e.at);
    if (e.tab !== 'top') assert.ok(nodes.some(n => n.closest('[data-fb-pane="' + e.tab + '"]')), e.id + ' is not in the ' + e.tab + ' tab');
  }
  for (const e of inside) for (const n of p.d.querySelectorAll([e.at, e.also].filter(Boolean).join(', '))) {
    covered.add(n);
    if (e.box) covered.add(n.closest(e.box));
  }
  const missing = [...p.d.querySelectorAll('[data-fb-pane] :is(input, select, textarea, button, summary)')].filter(c => {
    if (c.closest('.fb-choices, .fb-theory-row, [data-changes], [data-points], [data-fb-changes], [data-find-go]')) return false;
    for (let n = c; n; n = n.parentElement) if (covered.has(n)) return false;
    return !c.closest('details')?.querySelector('summary') || !c.matches('.fb-notation-help summary');
  });
  assert.deepEqual(missing.map(c => c.outerHTML.slice(0, 120)), [], 'add these to settings-guide.mjs');
});

test('page: a newcomer starts in Essentials; nothing they change is ever tucked away', async t => {
  const p = await page(t);
  const more = level => p.$('[data-view="' + level + '"] [data-guide-more]').textContent;
  const before = JSON.stringify(p.opts);
  await p.tab('arrange');
  assert.equal(p.away('[data-fb-melody]'), false); assert.equal(p.away('[data-fb-theory="theorySevenths"]'), true); assert.equal(p.away('.fb-theory'), true, 'a group with nothing left goes too');
  assert.deepEqual([more(2), more(3)], ['+7', '+15']);
  await p.press('[data-view="2"]');
  assert.equal(p.away('[data-fb-theory="theorySevenths"]'), false); assert.equal(p.away('[data-fb-theory="theoryTritone"]'), true);
  assert.deepEqual([more(2), more(3)], ['', '+8']);
  assert.equal(JSON.stringify(p.opts), before, 'a level changes what you see, never the music');
  await p.press('[data-view="1"]');
  await p.tab('practice'); assert.equal(p.away('[data-fb-from]'), false); assert.equal(p.away('#fbPane-practice [data-fb-speedup]'), true);
  await p.tab('band');
  assert.equal(p.away('[data-fb-space="roomMix"]'), true); assert.equal(p.away('[data-fb-style]'), false);
  assert.equal(p.away('[data-singer-knob="singerJitter"]'), true); assert.equal(p.away('[data-singer-voice]'), false);
  assert.equal(p.away('#fbPulseTip'), true, 'a note goes with its controls');
  await p.tab('start');
  await p.press('[data-preset="advanced"]');
  await p.tab('arrange');
  assert.equal(p.away('[data-fb-theory="theoryTritone"]'), false, 'in use, so it shows'); assert.equal(p.away('[data-fb-theory="theoryWalk"]'), true);
  await p.set('[data-fb-theory="theoryTritone"]', false);
  assert.equal(p.away('[data-fb-theory="theoryTritone"]'), false, 'never vanishes under your finger');
  await p.tab('band'); await p.tab('arrange');
  assert.equal(p.away('[data-fb-theory="theoryTritone"]'), true, 'tidied when the tab opens again');
  await p.press('[data-view="3"]');
  assert.equal(p.d.querySelectorAll('[data-view-hidden]').length, 0); assert.deepEqual([more(2), more(3)], ['', '']);
  assert.equal(p.stored('fakebook:guide:v1').level, 3);

  const first = await page(t);
  await first.set('[data-fb-names]', true);
  const again = await page(t, Object.fromEntries(['fakebook:v1', 'fakebook:guide:v1'].map(k => [k, first.stored(k)])));
  await again.tab('arrange');
  assert.equal(again.away('[data-fb-theory="theoryTritone"]'), true, 'still Essentials on the second visit');
});

test('page: one press to each part of a tab, and Edit chords opens on the editor at any level', async t => {
  const p = await page(t), parts = () => [...p.d.querySelectorAll('[data-section-go]')].map(b => b.textContent);
  await p.tab('band');
  assert.deepEqual(parts(), ['The band', 'Volume', 'Singer']);
  await p.press('[data-view="3"]');
  assert.deepEqual(parts(), ['The band', 'Volume', 'Singer', 'The room']);
  await p.set('[data-fb-names]', true); assert.equal(p.$('[data-section-list]').hidden, false, 'still there after the sheet redraws');
  await p.press('[data-section-go="fbRoomHead"]'); assert.equal(p.d.activeElement, p.$('#fbRoomHead'));
  await p.press('[data-view="1"]'); await p.press('[data-fb-tools-close]');
  await p.press('[data-fb-edit-open]');
  assert.equal(p.$('[data-fb-dock-tab][aria-selected="true"]').dataset.fbDockTab, 'arrange');
  assert.equal(p.away('[data-fb-chord-editor]'), false); assert.equal(p.d.activeElement, p.$('[data-fb-edit-symbols]'));
  assert.equal(p.$('[data-fb-edit-open]').getAttribute('aria-expanded'), 'true');
  await p.press('[data-fb-edit-open]'); assert.equal(p.$('[data-fb-dock]').hidden, true);
  const old = await page(t, { 'fakebook:dock:v1': { tab: 'harmony' } });
  await old.press('[data-fb-tools]'); assert.equal(old.$('[data-fb-dock-tab][aria-selected="true"]').dataset.fbDockTab, 'arrange', 'a remembered old tab opens where it moved to');
});

test('page: Explain adds a sentence without changing any control’s name', async t => {
  const p = await page(t, { 'fakebook:v1': { tune: 'twinkle' } });
  await p.tab('part');
  const why = p.$('#fb-why-key'), key = p.$('[data-fb-key]');
  assert.equal(p.d.querySelectorAll('[data-view-hidden]').length, 0, 'someone with saved settings keeps the full panel');
  assert.equal(why.hidden, true);
  assert.ok(key.getAttribute('aria-describedby').includes('fb-why-key')); assert.equal(why.getAttribute('aria-hidden'), 'true');
  await p.press('[data-guide-explain]');
  assert.equal(why.hidden, false); assert.match(why.textContent, /higher or lower/);
  assert.equal(p.stored('fakebook:guide:v1').explain, true);
  assert.equal(p.$('#fb-why-humanize'), null, 'a control that already has a note does not get a second one');
  const seen = [...p.d.querySelectorAll('[id]')].map(n => n.id);
  assert.equal(new Set(seen).size, seen.length, 'ids stay unique');
});

test('page: search opens the tab, unfolds what is folded and lands on the control', async t => {
  const p = await page(t), on = () => p.$('[data-fb-dock-tab][aria-selected="true"]').dataset.fbDockTab;
  await p.tab('sheet');
  await p.type('bossa');
  assert.equal(p.$('[data-find-go]').dataset.findGo, 'style');
  assert.equal(p.$('[data-find-status]').textContent, '1 setting found'); assert.match(p.$('.fb-find-where').textContent, /Band › The band/);
  p.$('[data-find]').focus(); await p.key('Enter');
  assert.equal(on(), 'band'); assert.equal(p.$('[data-find]').value, ''); assert.equal(p.$('[data-find-results]').hidden, true);
  assert.ok(p.d.activeElement.closest('label').querySelector('[data-fb-style]'));

  await p.type('lyrics'); await p.press('[data-find-go="lyrics"]');
  assert.ok(p.d.activeElement.closest('[data-fb-pane="sheet"]'), 'the one in Settings, not its twin above the music');

  await p.type('jitter'); await p.press('[data-find-go]');
  assert.equal(p.$('#fbSingerControls').hidden, false); assert.equal(p.away('[data-singer-knob="singerJitter"]'), false, 'found from Essentials');
  assert.equal(p.d.activeElement, p.$('[data-singer-knob="singerJitter"]'));

  await p.type('triad inversion'); await p.press('[data-find-go="triad-inv"]');
  assert.equal(on(), 'explore'); assert.equal(p.$('[data-engine-sub="triads"]').hidden, false);

  await p.type('scales'); await p.press('[data-find-go="scales"]');
  assert.equal(p.away('.fb-engine-modes'), false, 'the tool switch comes with it');
  assert.equal(p.d.activeElement.name, 'fb-scale-type', 'survives the Explore tab redrawing its choices');

  await p.type('duet partner');
  assert.match(p.$('[data-find-go="singerPartner"]').textContent, /works when Vocal group is Duet/);
  await p.press('[data-find-go="singerPartner"]');
  assert.match(p.$('[data-recover-status]').textContent, /Duet partner works when Vocal group is Duet\./);

  await p.type('zzzz'); assert.equal(p.$('[data-find-none]').hidden, false);
  p.$('[data-find]').focus(); await p.key('Escape');
  assert.equal(p.$('[data-find]').value, ''); assert.equal(p.$('[data-fb-dock]').hidden, false, 'Escape clears the search first');

  await p.type('volume'); p.$('[data-find]').focus(); await p.key('ArrowDown');
  const list = [...p.d.querySelectorAll('[data-find-go]')];
  assert.equal(p.d.activeElement, list[0]); await p.key('ArrowDown'); assert.equal(p.d.activeElement, list[1]);
  await p.key('ArrowUp'); await p.key('ArrowUp'); assert.equal(p.d.activeElement, p.$('[data-find]'));

  await p.type('share'); await p.press('[data-find-go="share"]');
  assert.equal(p.$('[data-fb-dock]').hidden, true, 'a control on the page: Settings steps aside');
  assert.equal(p.$('#fbMore').hidden, false); assert.equal(p.d.activeElement, p.$('[data-fb-share]'));
  assert.equal(p.$('[data-fb-undo]').getAttribute('aria-disabled'), 'true', 'looking around changes no settings');
});

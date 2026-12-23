// Fake Book share links (src/fake-book/share.mjs): a link carries an imported song to another browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import {
  SHARE_PARAM, MAX_SHARE_LINK, encodeShare, decodeShare, shareFromHash, shareKey, sharePayloads, leadSheetPayload,
  cleanLeadSheet, cleanScoreTitle,
} from '../src/fake-book/share.mjs';
import { STYLES, mapBandStyle, musicxmlToTune, songToTune } from '../src/fake-book/band.mjs';
import { parseTune } from '../src/fake-book/melody.mjs';

const require = createRequire(import.meta.url);
const MX = require('../assets/js/lessons/fake-book-musicxml.js');
const book = JSON.parse(readFileSync(new URL('../data/fake-book.json', import.meta.url), 'utf8'));

// What the page does with a received lead sheet: clean it, then the same parser as every tune.
function receiveLeadSheet(payload) {
  const raw = Object.assign({ id: 'import-test', imported: true }, cleanLeadSheet(payload.tune, STYLES, mapBandStyle));
  return { raw, tune: parseTune(raw, {}) };
}

test('a lead sheet survives the link unchanged, note for note', async () => {
  for (const id of ['twinkle', 'amazing-grace', 'saints']) {
    const original = book.tunes.find((t) => t.id === id);
    const imported = Object.assign({}, original, { id: 'import-1-abcde', imported: true });
    const code = await encodeShare(leadSheetPayload(imported));
    assert.equal(code[0], 'z', 'compressed where the runtime can');
    assert.match(code, /^[A-Za-z0-9_-]+$/, 'only URL-safe characters');
    const { raw, tune } = receiveLeadSheet(await decodeShare(code));
    const before = parseTune(imported, {});
    assert.equal(raw.title, original.title);
    assert.equal(raw.melody, original.melody);
    assert.equal(raw.chords, original.chords);
    assert.deepEqual(tune.events.map((e) => [e.start, e.dur, e.p && e.p.midi]), before.events.map((e) => [e.start, e.dur, e.p && e.p.midi]));
    assert.equal(tune.chords.length, before.chords.length);
  }
});

test('an iReal chord chart shares as a lead sheet', async () => {
  const chart = songToTune({ title: 'Blues in F', composer: 'Trad', style: 'Medium Swing', key: 'F', meter: [4, 4], bpm: 120,
    bars: Array.from({ length: 12 }, (_, i) => ({ chords: [{ root: ['F', 'Bb', 'F', 'F', 'Bb', 'Bb', 'F', 'D', 'G', 'C', 'F', 'C'][i], quality: '7' }], section: i === 0 ? 'A' : '' })) });
  const options = sharePayloads(chart);
  assert.equal(options.length, 1);
  assert.equal(options[0].payload.k, 't');
  const { raw, tune } = receiveLeadSheet(await decodeShare(await encodeShare(options[0].payload)));
  assert.equal(raw.chordsOnly, true);
  assert.equal(raw.band, chart.band);
  assert.deepEqual(raw.sectionsByBar, { 1: 'A' });
  assert.equal(tune.bars, 12);
});

test('a score shares its MusicXML first and falls back to its lead sheet', async () => {
  const xml = readFileSync(new URL('./fixtures/scores/just-for-today.musicxml', import.meta.url), 'utf8');
  const songs = [].concat(MX.parseAll(xml, { score: true }));
  const raw = musicxmlToTune(songs[0], 'Just for Today.musicxml');
  const options = sharePayloads(raw);
  assert.deepEqual(options.map((o) => o.payload.k), ['x', 't']);
  assert.equal(options[0].payload.x, raw.score.musicxml);
  assert.match(options[1].notes.join(' '), /lead sheet/);

  // The receiver reads the MusicXML exactly as it reads an opened file.
  const back = await decodeShare(await encodeShare(options[0].payload));
  const again = [].concat(MX.parseAll(back.x, { score: true })).map((song) => musicxmlToTune(song, cleanScoreTitle(back) + '.musicxml'));
  assert.equal(again[0].melody, raw.melody);
  assert.equal(again[0].chords, raw.chords);
  parseTune(again[0], {});

  const link = 'https://example.org/lessons/music/theory/fake-book.html#' + SHARE_PARAM + '=' + await encodeShare(options[0].payload);
  assert.ok(link.length < MAX_SHARE_LINK, `a one-page score fits in a link (${link.length} chars)`);
});

test('opening the same link twice is recognised', async () => {
  const raw = Object.assign({}, book.tunes[0], { id: 'import-2', imported: true });
  const a = await decodeShare(await encodeShare(leadSheetPayload(raw)));
  const b = await decodeShare(await encodeShare(leadSheetPayload(Object.assign({}, raw, { id: 'import-3' }))));
  assert.equal(shareKey(a), shareKey(b), 'the import id is not part of the share');
  const c = await decodeShare(await encodeShare(leadSheetPayload(Object.assign({}, raw, { title: 'Something else' }))));
  assert.notEqual(shareKey(a), shareKey(c));
});

test('the share code is found in the hash', () => {
  assert.equal(shareFromHash('#share=zAbC_-9'), 'zAbC_-9');
  assert.equal(shareFromHash('share=zAbC'), 'zAbC');
  assert.equal(shareFromHash('#tune=twinkle&share=jXyZ'), 'jXyZ');
  assert.equal(shareFromHash('#tune=twinkle'), null);
  assert.equal(shareFromHash('#reshare=zAbC'), null);
  assert.equal(shareFromHash(''), null);
});

test('damaged, foreign and oversized links are refused with a reason', async () => {
  const good = await encodeShare(leadSheetPayload(Object.assign({}, book.tunes[0], { imported: true })));
  // Cut at every length mod 4, including the one base64 can't decode at all.
  for (let cut = 0; cut < 4; cut++) await assert.rejects(decodeShare(good.slice(0, 41 + cut)), /damaged or was cut short/);
  await assert.rejects(decodeShare('z<script>'), /damaged/);
  await assert.rejects(decodeShare('qAAAA'), /not a Fake Book share link/);
  await assert.rejects(decodeShare(await encodeShare({ v: 99, k: 't', tune: {} })), /newer or different version/);
  await assert.rejects(decodeShare(await encodeShare({ v: 1, k: 'run', tune: {} })), /newer or different version/);
  await assert.rejects(decodeShare('j' + Buffer.from('not json').toString('base64url')), /damaged/);
  // A tiny link that inflates to gigabytes stops at the cap instead of filling memory.
  const bomb = await encodeShare({ v: 1, k: 't', pad: 'x'.repeat(9 * 1024 * 1024) });
  assert.ok(bomb.length < 40000);
  await assert.rejects(decodeShare(bomb), /more than a song/);
});

test('a received lead sheet is checked and cleaned', () => {
  const base = leadSheetPayload(Object.assign({}, book.tunes.find((t) => t.id === 'twinkle'), { imported: true })).tune;
  const tweak = (over) => cleanLeadSheet(Object.assign({}, base, over), STYLES, mapBandStyle);

  const cleaned = tweak({ title: '<img src=x onerror=alert(1)>Star\u0007', composer: '', sectionsByBar: { 1: '<b>A</b>', 999: 'B', x: 'C' } });
  assert.doesNotMatch(cleaned.title, /[<>\u0007]/);
  assert.equal(cleaned.composer, 'Unknown composer');
  assert.deepEqual(Object.keys(cleaned.sectionsByBar), ['1'], 'section labels only on real bars');
  assert.doesNotMatch(cleaned.sectionsByBar[1], /[<>]/);

  assert.throws(() => tweak({ melody: 'C4q <svg onload=alert(1)>' }), /melody/);
  assert.throws(() => tweak({ chords: 'C | "F"' }), /chord list/);
  assert.throws(() => tweak({ key: 'H' }), /key/);
  assert.throws(() => tweak({ mode: 'dorian' }), /mode/);
  assert.throws(() => tweak({ meter: [4, 5] }), /time signature/);
  assert.throws(() => tweak({ bars: 0 }), /length/);
  assert.throws(() => tweak({ pickup: 9 }), /pickup/);
  assert.throws(() => cleanLeadSheet(null, STYLES, mapBandStyle), /empty/);

  assert.equal(tweak({ band: 'constructor' }).band in STYLES, true, 'unknown band styles fall back to a real one');
  assert.equal(tweak({ tempo: 9999 }).tempo, 100);
  assert.equal(tweak({ feel: 'wobbly' }).feel, STYLES[tweak({}).band].feel);
  // Fields outside the lead sheet never come through.
  assert.equal('score' in tweak({ score: { musicxml: '<x/>' } }), false);
  assert.equal('imported' in tweak({}), false);
});

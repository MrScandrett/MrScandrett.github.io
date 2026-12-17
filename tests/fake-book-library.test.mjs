import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import data from '../data/fake-book.json' with {type:'json'};
import {collections, facts, previewMarkup} from '../src/fake-book/library.mjs';

test('every built-in chart has a usable preview and duration',()=>{
  const window={};
  runInNewContext(readFileSync('assets/js/music-notation.js','utf8'),{window});
  for (const song of data.tunes) {
    const html=previewMarkup(song,window.MusicNotation);
    assert.doesNotMatch(html,/NaN|undefined|Infinity/,song.id);
    assert.equal(html.includes('<svg'),!song.chordsOnly,song.id);
    assert.match(facts(song).duration,/^\d+:[0-5]\d$/);
  }
});
test('collections overlap and first songs stay within five distinct pitches',()=>{
  for (const matches of Object.values(collections)) assert.ok(data.tunes.some(matches));
  const buns=data.tunes.find(t=>t.id==='hot-cross-buns');
  assert.ok(collections.first(buns) && collections.children(buns));
  assert.equal(facts(buns).count,3);
  assert.ok(!collections.first(data.tunes.find(t=>t.id==='twinkle')));
});

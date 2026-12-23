// Every staff and voice a student can pick, for every instrument that plays one line: always inside the instrument's written range.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../assets/js/music-notation.js';
import '../assets/js/composer-arrangement.js';

const { scores } = JSON.parse(readFileSync(new URL('../data/score-library.json', import.meta.url)));
const { arrange, SAX_LOW, SAX_HIGH, VIOLIN_LOW, VIOLIN_HIGH } = globalThis.ComposerArrangement;
const RANGE = { violin: [VIOLIN_LOW, VIOLIN_HIGH], alto: [SAX_LOW, SAX_HIGH], tenor: [SAX_LOW, SAX_HIGH], guitar: [40, 83], bass: [28, 62] };
const midis = notes => [...notes.matchAll(/(?:^|[\s(])([A-G][#bn]*-?\d+)/g)].map(m => globalThis.MusicNotation.parsePitch(m[1].replace('n', '')).midi);

for (const [mode, [low, high]] of Object.entries(RANGE)) test(`every part fits the ${mode}, whichever staff and voice it comes from`, () => {
  let parts = 0;
  for (const [id, src] of Object.entries(scores)) {
    if (mode === 'guitar' && src.guitarArrangement) continue;
    // Slurs need the whole engine and don't move notes.
    const bare = { ...src, staves: src.staves.map(st => ({ ...st, slurs: undefined, voices: st.voices?.map(v => ({ ...v, slurs: undefined })) })) };
    src.staves.forEach((st, staff) => (st.voices || [st]).forEach((v, voice) => {
      const result = arrange(bare, { mode, staff, voice, id }), found = midis(result.staves[0].notes); parts++;
      assert.ok(found.every(m => m >= low && m <= high), `${id}, staff ${staff}, voice ${voice}`);
      assert.equal(!!found.length, !!midis(v.notes).length, `${id}, staff ${staff}, voice ${voice}: silent only where the source is`);
    }));
  }
  assert.ok(parts > 900);
});

test('marks that name staves of the source are left behind when the scoring changes', () => {
  const marked = Object.entries(scores).filter(([, s]) => s.tune?.length); assert.ok(marked.length);
  for (const [id, src] of marked) { assert.deepEqual(arrange(src, { mode: 'original' }).tune, src.tune); assert.equal(arrange(src, { mode: 'violin', staff: 0, voice: 0 }).tune, undefined, id); }
});

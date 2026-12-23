// node transpose.mjs REPO in.json out.json CHROMATIC DIATONIC KEY [OCTAVE_STAFF=0 OCTAVES]
// Transposes every staff of a converted score (pitches, spelled by the diatonic step count, and @K: key
// changes) with the composer studio's own ComposerArrangement.transpose, and sets the opening key to KEY.
// OCTAVE_STAFF/OCTAVES move one staff by whole octaves on top (a solo line moved into violin range).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [REPO, src, out, chromatic, diatonic, key, octStaff, octaves = '0'] = process.argv.slice(2);
const url = (p) => pathToFileURL(`${REPO}/${p}`).href;
await import(url('assets/js/music-notation.js'));
await import(url('assets/js/composer-arrangement.js'));
const { transpose } = globalThis.ComposerArrangement;
const score = JSON.parse(readFileSync(src, 'utf8'));
const fifths = +key - +score.key;
const move = (text, i) => {
  let t = transpose(text, +chromatic, +diatonic, fifths);
  if (octStaff !== undefined && +octStaff === i && +octaves) t = transpose(t, 12 * +octaves, 7 * +octaves, 0);
  return t;
};
score.staves.forEach((st, i) => {
  if (st.voices) st.voices.forEach((v) => { v.notes = move(v.notes, i); });
  else st.notes = move(st.notes, i);
});
score.key = +key;
writeFileSync(out, JSON.stringify(score));

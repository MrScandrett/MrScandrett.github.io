// Writes the simplified lead sheet into data/fake-book.json. One 4/4 bar here is one 2/4 bar of the full score
// (note values doubled), so bar numbers match. See README.md for what was simplified.
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../../../../data/fake-book.json', import.meta.url), ID = 'sugar-plum-fairy', AFTER = 'swan-lake-theme';

const first = ['rq G5e E5e G5q F#5q', 'D#5q E5q D5e D5e D5q', 'C#5e C#5e C#5q C5e C5e C5q', 'B4e E5e C5e E5e B4q rq'];
const second = ['rq G4e E4e G4q F#4q', 'C5q B4q G5e G5e G5q', 'F#5e F#5e F#5q E5e E5e E5q', 'D#5e F#5e E5e F#5e D#5q rq'];
const falling = ['rq E5e C#5e E5q D#5q', 'rq D5e B4e D5q C#5q', 'rq C5e A4e C5q B4q'];
const middle = ['C#5q D#5q E5q F#5q', 'G5q E5q D#5q rq', 'E4q D#5q E5q E4q', 'D4q C#5q D5q B4q'];
const melody = ['rw', 'rw', 'rw', 'rw', ...first, ...second, ...first, ...falling, 'rq B4e F#5e E5q B4q',
  ...middle, ...middle, 'C#5q D#5q E5q B4q', 'D#5q E5q F#5q B4q', 'E5q F#5q G5q re G5e', 'A5e A5e re A5e B5q rq',
  'B4q C5q B4q E5q', 'D#5q E5q D#5q G5q', 'F#5q G5q F#5q C6q', 'B5q C6q B5q rq',
  ...first, ...second, ...first, ...falling, 'D#5q E5e G5e B5q rq'];

const cFirst = ['Em:2 Am6:2', 'A#dim7:2 E7:2', 'A#dim7:2 D#dim7:2', 'Em'];
const cSecond = ['C7:2 Adim7:2', 'Em:2 F#7:2', 'E9:2 F#7:2', 'B'];
const cFalling = ['F#7:2 B7:2', 'E7:2 A7:2', 'D7:2 G:2'];
const cMiddle = ['A7 B7 A7 B7', 'Em:1 A7:1 B7:2', 'Em:3 A7:1', 'D:3 B7:1'];
const cIntro = ['Em:2 Am6:2', 'A#dim7:2 Adim:2'];
const chords = [...cIntro, ...cIntro, ...cFirst, ...cSecond, ...cFirst, ...cFalling, 'B7:2 Em:1 B7:1',
  ...cMiddle, ...cMiddle, 'A7 B7 A7 B7', 'B7:1 A7:1 B7:2', 'A7:1 B7:1 Em:2', 'Am:2 B7:2', 'B7', 'B7', 'B7', 'B7',
  ...cFirst, ...cSecond, ...cFirst, ...cFalling, 'B7:1 Em:1 B:2'];

const tune = {
  id: ID, category: 'Classical themes', title: 'Dance of the Sugar Plum Fairy (simplified)', composer: 'Pyotr Ilyich Tchaikovsky',
  icon: '🇷🇺', origin: 'Russia', year: '1892 · The Nutcracker, Op. 71', style: 'Romantic ballet', level: 'Intermediate',
  key: 'E', mode: 'minor', meter: [4, 4], tempo: 112, band: 'twobeat', feel: 'straight', pickup: 0,
  melody: melody.join(' | '), chords: chords.join(' | '),
  sectionsByBar: { 1: 'Intro', 5: 'A', 21: 'B', 33: 'Cadenza', 37: 'A' },
  about: 'The celesta’s tiptoe tune on one line, with one plain chord symbol for each harmony. Count the rest at the start of bar 5: the melody comes in on beat 2.',
  source: 'Pyotr Ilyich Tchaikovsky, The Nutcracker, Op. 71 (1892); public domain. Simplified for this page from the composer’s own piano version (Jurgenson, 1892; IMSLP #57454). The tune is one or two octaves lower, note values are doubled into 4/4, fast runs are thinned, and the cadenza is cut down to its top notes. Chords come from the left hand, without its separate bass notes.',
  liner: {
    origins: 'Tchaikovsky heard the celesta, a new keyboard instrument with steel bars and a bell-like sound, in Paris in 1891. He gave it this solo in The Nutcracker, first performed in St. Petersburg in December 1892.',
    tradition: 'In the ballet the celesta plays the tune over plucked strings, and a bass clarinet answers with quick downward slides. Everything stays very quiet. This sheet has the same 52 bars as the full piano score on the Tchaikovsky page, so you can move between the two.',
    listen: ['Tchaikovsky, The Nutcracker Suite, Op. 71a: “Dance of the Sugar Plum Fairy”'],
    try: 'Start at 80 BPM with short, light notes. The ballet’s own speed is about 160 BPM on this sheet. Then find the chromatic slide in bars 6–8, D♯–D–C♯–C–B, and play only those notes.'
  }
};

let text = readFileSync(file, 'utf8');
const block = '    ' + JSON.stringify(tune, null, 2).replace(/\n/g, '\n    ') + ',\n';
const cut = id => { const at = text.indexOf(`    {\n      "id": "${id}",\n`); return at < 0 ? null : [at, text.indexOf('\n    },\n', at) + 8]; };
const old = cut(ID); if (old) text = text.slice(0, old[0]) + text.slice(old[1]);
const at = cut(AFTER); if (!at) throw new Error('cannot find ' + AFTER);
text = text.slice(0, at[1]) + block + text.slice(at[1]);
JSON.parse(text);
writeFileSync(file, text);
console.log(`${ID}: ${melody.length} bars, ${chords.length} chord bars`);

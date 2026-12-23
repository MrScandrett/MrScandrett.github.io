// Dance of the Sugar Plum Fairy, read bar by bar from Tchaikovsky's own piano version of the Nutcracker Suite
// (Jurgenson 1892, reprinted Rahter 1898; IMSLP #57454, printed pages 13-15). See README.md.
// `node transcription.mjs` prints the staves; build.mjs adds the text and writes data/score-library.json.

const st = (...tokens) => tokens.map(t => t + '+.').join(' ');
const x2 = (c, d = 16) => `${c}/${d}+. ${c}/${d}+. ${c}/8+.`;
const up = text => text.replace(/([A-G](?:#|b)?)(\d)/g, (_, n, o) => n + (+o + 1));
const run = notes => notes.split(' ').map(n => n + '/64').join(' ');

// ── The celesta tune ──────────────────────────────────────────────────────
const t1 = 'r/8 ' + st('(B5 G6)/16', '(G5 E6)/16', '(B5 G6)/8', '(A5 F#6)/8');
const t2 = st('(F#5 D#6)/8', '(G5 E6)/8') + ' ' + x2('(F5 G#5 D6)');
const t3 = x2('(E5 G5 A#5 C#6)') + ' ' + x2('(D#5 F#5 A5 C6)');
const t4 = st('(G5 B5)/16', '(E5 E6)/16', '(A5 C6)/16', '(E5 E6)/16', '(G5 B5)/8') + ' r/8';
const t5 = 'r/8 ' + st('(C5 G5)/16', '(G4 E5)/16', '(C5 G5)/8', '(C5 F#5)/8');
const t6 = st('(D#5 F#5 C6)/8', '(E5 G5 B5)/8') + ' ' + x2('(A#5 C#6 E6 G6)');
const t7 = x2('(G#5 B5 D6 F#6)') + ' ' + x2('(F#5 A#5 C#6 E6)');
const t8 = st('(B5 D#6)/16', 'F#6/16', '(A#5 E6)/16', 'F#6/16', '(B5 D#6)/8') + ' r/8';
const tune = [t1, t2, t3, t4, t5, t6, t7, t8, t1, t2, t3, t4];
const answer = [
  'r/8 ' + st('(A#4 E5)/16', '(F#4 C#5)/16', '(A#4 E5)/8', '(A4 B4 D#5)/8'),
  'r/8 ' + st('(G#4 D5)/16', '(E4 B4)/16', '(G#4 D5)/8', '(G4 A4 C#5)/8'),
  'r/8 ' + st('(F#4 C5)/16', '(D4 A4)/16', '(F#4 C5)/8', '(G4 B4)/8')
];

// ── Middle section: chords passed from hand to hand (each step: left hand, then right, a sixteenth apart) ──
const L = { cs: '(E3 G3 C#4)', ds: '(F#3 A3 D#4)', e: '(G3 C#4 E4)', fs: '(A3 D#4 F#4)', g: '(B3 E4 G4)', b: '(F#3 B3 D#4)' };
const hands = steps => [steps.map(s => `r/16 ${up(L[s])}/16`).join(' '), steps.map(s => `${L[s]}/16 r/16`).join(' ')];
const [r21, l21] = hands(['cs', 'ds', 'e', 'fs']);
const [r22, l22] = hands(['g', 'e', 'b']);
const [r29, l29] = hands(['cs', 'ds', 'e']);
const [r30, l30] = hands(['ds', 'e', 'fs']);
const [r31, l31] = hands(['e', 'fs', 'g']);
const midR = [r21, r22 + ' @C:bass {3 B3/16 C#4/16 B3/16 }',
  '{3 A3/16 G3/16 B3/16 } {3 G3/16 B3/16 G3/16 } {3 B3/16 G3/16 B3/16 } {3 G3/16 B3/16 A3/16 }',
  '{3 G3/16 F#3/16 A3/16 } {3 F#3/16 A3/16 F#3/16 } {3 A3/16 F#3/16 A3/16 } B3/8 @C:treble'];
const midL = [l21, l22 + ' (D#3 F#3)/8', 'E3/8+. D#4/8+> E4/8 (C#3 E3)/8', 'D3/8 C#4/8+> D4/8 (B1 B2)/8'];

// ── Cadenza: arpeggios of eight 64ths (or two triplets) shared between the hands; the right hand is an octave up ──
const B7 = 'D#4 F#4 A4 B4', D7 = 'D4 F#4 A4 C5', F7 = 'F4 A4 C5 E5', B7b = 'F#4 A4 B4 D#5', AD = 'A4 C5 D#5 G5';
const wave = lows => [lows.map(n => 'r/16 ' + run(up(n))).join(' '), lows.map(n => run(n) + ' r/16').join(' ')];
const [c33, d33] = wave([B7, D7, B7, F7]);
const [c34, d34] = wave([B7b, F7, B7b, AD]);
const [c36, d36] = wave([up(B7), up(D7), up(B7)]);
const [ad5, ad4] = wave([AD]), [dd6, dd5] = wave([up(D7)]);
const c35 = `r/16 {3 B5/32 D#6/32 F#6/32 } ${ad5} r/16 {3 B5/32 D#6/32 F#6/32 } ${dd6}`;
const d35 = `{3 B4/32 D#5/32 F#5/32 } r/16 ${ad4} {3 B4/32 D#5/32 F#5/32 } r/16 ${dd5}`;

export const right = [
  'r/8 (G3 B3 E4)/8 r/8 (A3 C4 F#4)/8', 'r/8 (A#3 C#4 G4)/8 r/8 (A3 C4 D#4)/8',
  'r/8 (G3 B3 E4)/8 r/8 (A3 C4 F#4)/8', 'r/8 (A#3 C#4 G4)/8 r/8 (A3 C4 D#4)/8',
  ...tune, ...answer, 'r/8 B4/32 D#5/32 F#5/32 B5/32 E5/8 B3/8',
  ...midR, ...midR,
  r29 + ' B4/8', r30 + ' B4/8', r31 + ' r/16 (B4 E5 G5)/16',
  '(C5 E5 A5)/16 (C5 E5 A5)/16 r/16 (C5 E5 A5)/16 (D#5 F#5 B5)/8 r/16 ' + run(up(D7)),
  c33, c34, c35, c36 + ' r/8',
  ...tune.map(up), ...answer.map(up), '(B4 D#5)/8 E5/32 F#5/32 G5/32 A5/32 (D#5 F#5 B5)/8 r/8^'
];

const bass4 = '(E2 E3)/8 r/8 (E2 E3)/8 r/8';
const l5 = st('E3/8', '(G3 B3)/8', 'E3/8', '(A3 C4)/8');
const l6 = st('E3/8', '(A#3 C#4)/8', 'E3/8', '(B3 D4)/8');
const l7 = st('E3/8', '(C#4 E4)/8', 'E3/8', '(D#4 F#4)/8');
const l8 = '@C:treble ' + st('(E4 G4)/8', '(E4 F#4)/8', '(E4 G4)/8');
export const left = [
  bass4, bass4, bass4, bass4,
  l5, l6, l7, l8 + ' @C:bass E3/32 D3/32 C3/32 B2/32',
  'A#2/8 (E3 G3 C4)/8 A2/8 (D#3 F#3 C4)/8', 'G2/8 (E3 G3 B3)/8 F#2/8 (F#3 A#3)/8',
  'F#3/8 (G#3 B3)/8 F#3/8 (A#3 C#4)/8', '(B2 F#3 B3)/8 (C3 F#3 A#3)/8 (B2 F#3 B3)/8 B2/32 A2/32 G2/32 F#2/32',
  'E2/8 ' + st('(G3 B3)/8', 'E3/8', '(A3 C4)/8'), l6, l7, l8 + ' G4/32 F#4/32 E4/32 D4/32',
  'C#4/8+. (F#3 C#4)/8~ (F#3 C#4)/8 F#4/32 E4/32 D#4/32 C#4/32',
  'B3/8+. @C:bass (E3 B3)/8~ (E3 B3)/8 E4/32 D4/32 C#4/32 B3/32',
  'A3/8+. (D3 A3)/8~ (D3 A3)/8 D4/32 C4/32 B3/32 A3/32', 'G3/8+. (F#3 A3)/8 (E3 G3)/8 (B1 B2)/8',
  ...midL, ...midL,
  l29 + ' (B2 B3)/8', l30 + ' (B2 B3)/8', l31 + ' r/16 (E4 G4)/16',
  '(E4 A4)/16 (E4 A4)/16 r/16 (E4 A4)/16 (D#4 F#4 B4)/8 @C:treble ' + run(D7) + ' r/16',
  d33, d34, d35, d36 + ' @C:bass B3/32 A3/32 G3/32 F#3/32',
  st('E3/8', '(G3 B3 E4)/8', 'E3/8', '(A3 C4 F#4)/8'), st('E3/8', '(A#3 C#4 G4)/8', 'E3/8', '(B3 D4 G#4)/8'),
  st('E3/8', '(C#4 E4 A#4)/8', 'E3/8') + ' @C:treble (D#4 F#4 C5)/8+.',
  st('(E4 G4 B4)/8', '(E4 F#4 A4)/8', '(E4 G4 B4)/8') + ' E4/32 D4/32 C4/32 B3/32',
  st('A#3/8', '(E4 G4 C5)/8', 'A3/8', '(D#4 F#4 C5)/8'), st('G3/8', '(E4 G4 B4)/8', 'F#3/8', '(F#4 A#4)/8'),
  st('F#4/8', '(G#4 B4)/8', 'F#4/8', '(A#4 C#5)/8'),
  st('(B3 F#4 B4)/8', '(C4 F#4 A#4)/8', '(B3 F#4 B4)/8') + ' B4/32 A4/32 G4/32 F#4/32',
  'E4/8 ' + st('(G4 B4)/8', 'E4/8', '(A4 C5)/8'), st('E4/8', '(A#4 C#5)/8', 'E4/8', '(B4 D5)/8'),
  st('E4/8', '(C#5 E5)/8', 'E4/8', '(D#5 F#5)/8'), st('(E5 G5)/8', '(E5 F#5)/8', '(E5 G5)/8') + ' G5/32 F#5/32 E5/32 D5/32',
  'C#5/8+. (F#4 C#5)/8~ (F#4 C#5)/8 F#5/32 E5/32 D#5/32 C#5/32',
  'B4/8+. (E4 B4)/8~ (E4 B4)/8 E5/32 D5/32 C#5/32 B4/32',
  'A4/8+. (D4 A4)/8~ (D4 A4)/8 D5/32 B4/32 A4/32 G4/32', '(F#4 A4)/8 (E4 G4 B4)/8 (B3 D#4 F#4 B4)/8 r/8^'
];
// Bars 31-32: a B is held and repeated under the left hand's chords.
export const inner = right.map((_, i) => i === 30 ? 's/4 s/8 B3/8~' : i === 31 ? 'B3/8 B3/8~ B3/8 s/8' : 'S');

export const slurs = {
  right: '20:0.5-20:1 22:1.5-22:1.8333 23:0-23:1.3333 23:1.5-23:1.8333 24:0-24:1.3333 26:1.5-26:1.8333 27:0-27:1.3333 27:1.5-27:1.8333 28:0-28:1.3333 52:0.5-52:0.875',
  left: [8, 12, 16, 17, 18, 19, 22].map(b => `${b}:1.5-${b + 1}:0`).concat('23:0.5-23:1 23:1.5-24:0 24:0.5-24:1 26:1.5-27:0 27:0.5-27:1 27:1.5-28:0 28:0.5-28:1',
    [36, 40, 44, 48, 49, 50, 51].map(b => `${b}:1.5-${b + 1}:0`)).join(' ')
};
export const dynamics = '1:0=pp 9:0.5-10:1.75< 11:0-11:1.75> 12:0-12:1> 12:1.5=pp 14:0-15:1.75< 16:1.5-16:1.875> 19:0.5-20:1.25< 20:1.5=sf '
  + '21:0=pp 21:0-21:1.75< 22:0-22:1.25> 22:1.5=p 24:1.5=sf 25:0=pp 25:0-25:1.75< 26:0-26:1.25> 26:1.5=p 28:1.5=sf '
  + '29:0=p 29:1.5=sf 30:1.5=sf 31:0-32:1.5cresc 32:1.5=f 36:1.5=p 37:0=pp 41:1-44:0cresc 44:0=mp 44:1.5=pp 48:1.5=pp 52:0-52:0.875< 52:1=mf';

if (process.argv[1]?.endsWith('transcription.mjs')) right.forEach((r, i) => console.log(i + 1, '\n  R', r, '\n  L', left[i], inner[i] === 'S' ? '' : '\n    ' + inner[i]));

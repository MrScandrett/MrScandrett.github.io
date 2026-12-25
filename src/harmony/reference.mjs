/* What each chord type is, how it sounds and where players use it (pure, no DOM). Written for this lesson.
 *
 * Every CATALOG entry has a line here (a test checks). Notes and chords in {braces} are written for a C root and are moved to
 * the root on show, so "{D} over {C7}" reads "{E} over {D7}" on D. Notes in braces are spelled by letter, never by sound.
 */
import { CATALOG, above, makeChord, noteText, parseChord, pcOf, readNote, tones } from './theory.mjs';
import { UPPER } from './stacked.mjs';

// quality: [what it is, how it sounds, where it is used]
export const NOTES = {
  '': ['A major 3rd with a minor 3rd on top. The wide step comes first.', 'Bright, solid and settled.', 'Everywhere. In a major key it is the I, IV and V.'],
  m: ['The major triad with its 3rd lowered a half step.', 'Darker and more inward than major, and just as stable.', 'The i, iv and v of a natural minor key, and the ii, iii and vi of a major key.'],
  dim: ['Two minor 3rds. Its outside notes are a tritone apart instead of a perfect 5th.', 'Tight and nervous. It wants to move.', 'The vii° of a major key, rising a half step to I, or as a quick step between two other chords.'],
  aug: ['Two major 3rds. All its steps are equal, so any of its three notes can sound like the root.', 'Floating and unsettled, as if the floor moved.', 'Often after a plain major chord, so the 5th can climb: {C}, {C+}, {F}.'],
  5: ['Only a root and a 5th. With no 3rd, it is neither major nor minor.', 'Open, strong and plain.', 'Rock and metal guitar, where distortion would make a 3rd sound muddy.'],
  sus4: ['The 4th takes the place of the 3rd, a half step above where the major 3rd would be.', 'Held back, like a breath before speaking.', 'Just before the plain chord on the same root: {Csus4} to {C}. It can also be left hanging.'],
  sus2: ['The 2nd takes the place of the 3rd. It has the same notes as {Gsus4}.', 'Open and airy, neither happy nor sad.', 'Pop and folk guitar, and slow music that wants space.'],
  '7sus4': ['A dominant seventh with the 4th in place of the 3rd. The tritone is gone, so it pulls less.', 'Smooth and expectant.', 'Before a V7, or instead of one when you want a softer arrival. Common in gospel, soul and pop.'],
  '9sus4': ['A 7sus4 with a 9th. It is easy to play as {Gm7} over {C} in the bass.', 'Wide, warm and unhurried.', 'Soul, gospel and modern jazz, as a softer V chord.'],
  '13sus4': ['A 9sus4 with a 13th. Players often think of it as {B♭maj7} over {C} in the bass.', 'Rich but still floating.', 'As a V chord in ballads and jazz, or for long stretches on one chord.'],
  add9: ['A major triad and a 9th, with no 7th between them.', 'A major chord with some sparkle.', 'Pop and film music, where a 7th would sound too jazzy.'],
  madd9: ['A minor triad and a 9th, with no 7th. The 9th sits a half step from the ♭3 when they are played close together.', 'Sad and tender, with a slight ache.', 'Ballads and film music, as a home chord in minor.'],
  6: ['A major triad with a 6th. It has the same notes as {Am7}, so the bass decides which one you hear.', 'Sweet, bright and finished.', 'The last chord of many swing tunes. Useful for I when the melody is on the root, which would rub against a major 7th.'],
  m6: ['A minor triad with a major 6th. It has the same notes as {Aø7}.', 'Minor, but elegant and slightly mysterious.', 'The home chord in minor-key swing and tango, or iv in a major key.'],
  '6add9': ['A sixth chord with a 9th. Its five notes are the major pentatonic scale.', 'Open and shining, with no half steps to rub.', 'Final chords in jazz and bossa nova.'],
  m6add9: ['A minor sixth chord with a 9th.', 'Cool and smoky.', 'A home chord in minor-key jazz.'],
  7: ['A major triad with a minor 7th. The 3rd and ♭7 are a tritone apart, and that tritone is the pull.', 'Restless. The ear expects the next chord.', 'The V7 that leads home: {C7} to {F}. In the blues it can also be home.'],
  maj7: ['A major triad with a major 7th, a half step below the octave.', 'Soft, warm and a little dreamy.', 'I and IV in jazz, soul and bossa nova.'],
  m7: ['A minor triad with a minor 7th. It holds {E♭} major inside it.', 'Mellow and relaxed.', 'The ii in ii–V–I, and long grooves in funk and soul.'],
  m7b5: ['A diminished triad with a minor 7th. It is called half-diminished because only the 5th is diminished, not the 7th.', 'Dark and uneasy, but softer than a full diminished seventh.', 'The ii in a minor key: {Cø7} to {F7♭9} to {B♭m}.'],
  dim7: ['Three minor 3rds in a row. The steps are equal, so there are only three different diminished sevenths by sound.', 'Tense and dramatic, the classic cliffhanger.', 'A step between two chords a whole step apart, or in place of a 7♭9.'],
  mmaj7: ['A minor triad with a major 7th, the raised 7th of harmonic and melodic minor.', 'Mysterious and unresolved.', 'A minor home chord, often inside a falling line: {Cm}, {Cm(maj7)}, {Cm7}, {Cm6}.'],
  'maj7#5': ['A major seventh with a raised 5th. Think of {E} major over {C} in the bass.', 'Bright, strange and wide awake.', 'Modern jazz. It is also the chord on the 3rd step of harmonic minor.'],
  maj7b5: ['A major seventh with its 5th lowered. It sounds like maj7♯11 with the plain 5th left out.', 'Bright with a hard edge.', 'As a surprising I or IV when the melody has the ♭5.'],
  9: ['A dominant seventh with one more 3rd stacked on top.', 'A fuller, smoother version of the 7.', 'Funk guitar, blues and jazz, nearly anywhere a V7 works.'],
  maj9: ['A major seventh with a 9th. It holds {G} major on top of {C} major.', 'Lush and glowing.', 'I and IV in soul, R&B and jazz ballads.'],
  m9: ['A minor seventh with a 9th. It holds {E♭maj7} above the root.', 'Deep, smooth and warm.', 'The ii or i in soul, R&B and jazz.'],
  m9b5: ['A half-diminished seventh with a major 9th.', 'Dark, with one bright note on top.', 'The ii in a minor key when players want more color. The 9th is often outside the key, so listen for it.'],
  mmaj9: ['A minor-major seventh with a 9th.', 'Suspense in one chord. A minor one on E ends the James Bond theme.', 'A final chord in minor, or a moment of mystery in film music.'],
  11: ['Dominant harmony stacked up to the 11th. The 11th rubs a half step against the 3rd, so players usually leave the 3rd out.', 'Without the 3rd, it is open and floating, like a 9sus4.', 'Soul, gospel and funk, as a V chord that arrives gently.'],
  m11: ['A minor seventh with a 9th and an 11th. The 11th is a whole step from the ♭3, so nothing rubs. It is {B♭} major over {Cm7}.', 'Wide and calm.', 'Modal jazz, soul and long minor grooves.'],
  'maj7#11': ['A major seventh with a raised 11th. Raising it takes away the rub with the 3rd.', 'Bright and weightless. This is the sound of Lydian.', 'IV in a major key, or a final I that stays in the air.'],
  'maj9#11': ['A maj7♯11 with a 9th. It is {Bm} over {C}.', 'Wide, shining and dreamlike.', 'IV chords and last chords in modern jazz and film music.'],
  13: ['Stack every other note of a dominant scale until you have used all seven. Players keep the 3rd, ♭7 and 13th and usually drop the 11th.', 'Full, warm and ready to swing.', 'V chords in blues, swing and funk.'],
  maj13: ['A major chord stacked through all seven scale notes. The natural 11th is usually left out.', 'Rich and complete.', 'I and IV in big band writing and ballads.'],
  m13: ['A minor chord stacked to the 13th. The major 13th makes it Dorian. It is {Dm} over {Cm7}.', 'Smooth and a little brighter than other minor chords.', 'The ii or a long minor groove in jazz and soul.'],
  'maj13#11': ['All seven notes of Lydian. It is {D} major over {Cmaj7}.', 'Huge and bright, with no note that fights the 3rd.', 'Big endings in jazz and film music.'],
  '7b9': ['A dominant seventh with a lowered 9th. Leave out the root and a diminished seventh is left.', 'Dark and urgent.', 'V7 in a minor key, since the ♭9 belongs to harmonic minor.'],
  '7#9': ['A dominant seventh with a raised 9th. It sounds like a major and a minor 3rd at the same time.', 'Gritty and bluesy.', 'Blues, funk and rock. Jimi Hendrix made it famous in “Purple Haze.”'],
  '7b5': ['A dominant seventh with a lowered 5th. It has the same sound as the 7♭5 a tritone away.', 'Slippery and off balance.', 'V7 sliding down a half step, and whole-tone music.'],
  '7#5': ['An augmented triad with a minor 7th.', 'Stretched, and pulling upward.', 'V7 in minor keys, or in major when the ♯5 climbs a half step to the next chord’s 3rd.'],
  '7#11': ['A dominant seventh that keeps its 5th and adds a raised 11th.', 'Bright and quirky.', 'Dominant chords that do not go home the usual way, including the tritone substitute.'],
  '7b13': ['A dominant seventh with a lowered 13th above a plain 5th. Those two rub, so players often drop the 5th.', 'Heavy and leaning.', 'V7 in a minor key. The ♭13 is the minor 3rd of the home chord.'],
  '9#11': ['A dominant ninth with a raised 11th.', 'Bright, floating and a little odd.', 'The tritone substitute, and the last chord of a blues.'],
  '13b9': ['A dominant thirteenth with a lowered 9th: one dark note and one bright one. It is {A} major over {C7}.', 'Tense and glittering.', 'V7 in jazz when the melody has the 13th and you still want strong pull.'],
  '13#11': ['A full dominant stack with a raised 11th. It is {D} major over {C7}.', 'Big, bright and brassy.', 'Big band endings and tritone substitutes.'],
  '7b9b13': ['A dominant seventh with both the 9th and 13th lowered. Every note belongs to the harmonic minor scale of the chord it leads to.', 'Very dark, with a strong pull.', 'V7 in minor.'],
  '7alt': ['A dominant seventh whose 5th and 9th are changed. The symbol leaves the choice to the player: ♭5 or ♯5, ♭9 or ♯9. This page plays ♭9 and ♭13, which sounds the same as ♯5.', 'As much tension as a V7 can hold.', 'V7 in jazz, just before the home chord.'],
  b5: ['A major triad with its 5th lowered. It keeps the major 3rd, so it is not a diminished triad.', 'Crooked and unfinished.', 'Rare alone. It usually turns up inside a 7♭5 or maj7♭5.'],
  b6: ['A major triad with the ♭6 added a half step above the 5th.', 'Major with a shadow over it.', 'When one voice moves between the 5th and ♭6 while the triad holds still.'],
  mb6: ['A minor triad with a ♭6. It has the same notes as {A♭maj7} with {C} in the bass.', 'Gloomy and aching.', 'Film music, and minor chords with a moving inner voice. Many charts would write it as a slash chord.'],
  '7sus2': ['A minor 7th over a sus2 triad. There is no 3rd, so there is no major or minor.', 'Open and cool.', 'Guitar parts and grooves that should not sound major or minor.'],
  maj7sus2: ['A major seventh with the 2nd in place of the 3rd. It is {G} major over {C} in the bass.', 'Clear, wide and gentle.', 'Pop, film and ambient music, as a lighter I or IV.'],
  maj7sus4: ['A major seventh with the 4th in place of the 3rd. The 4th and 7th form a tritone, both waiting to move.', 'Bright but unresolved.', 'Just before a maj7, letting the 4th fall to the 3rd.'],
  mmaj7b5: ['A diminished triad with a major 7th.', 'Sharp and eerie.', 'On the way to a plain diminished seventh, or landing on the major chord with the same root.'],
  'mmaj7#5': ['A minor 3rd, a raised 5th and a major 7th. By sound it is {A♭} major over {C}, with {B} rubbing against it.', 'Uneasy and hard to place.', 'Rare. Look for it where separate melodies happen to meet.'],
  maj7b9: ['A major seventh with a lowered 9th, a half step above the root.', 'Sweet at the bottom and sour on top.', 'Rare. It suits scales that have both a ♭2 and a major 7th.'],
  mmaj7b9: ['A minor-major seventh with a lowered 9th. The 7th and ♭9 squeeze the root from both sides.', 'Very tense and dark.', 'Rare. Film scores, and music built on the Neapolitan minor scale.'],
  'maj7#9': ['A major seventh with a raised 9th, so a major and a minor 3rd sound together.', 'Bright with a bluesy sting.', 'Modern jazz, on the 6th step of harmonic minor.'],
  'm9#11': ['A minor ninth with a raised 11th.', 'Dark, with one piercing note.', 'The iv of harmonic minor.'],
  maj11: ['A major ninth with a natural 11th. The 11th rubs hard against the 3rd.', 'Crowded unless something is left out.', 'Mostly as a name for a full stack. Players drop the 3rd, or raise the 11th.'],
  mmaj11: ['A minor-major ninth with an 11th. The minor 3rd leaves room for the 11th.', 'Mysterious and spacious.', 'A home chord in melodic minor.'],
  'mmaj9#11': ['A minor-major ninth with a raised 11th. It is {Bm} over {Cm}.', 'Strange and glassy.', 'Modern jazz and film music.'],
  'm13#11': ['A minor thirteenth with a raised 11th. It is {D} major over {Cm7}.', 'Dark below and bright above.', 'The iv of harmonic minor, with every color added.'],
  mmaj13: ['All seven notes of ascending melodic minor. It is {Dm} over {Cm(maj7)}.', 'Rich, dark and bright at once.', 'A minor home chord in modern jazz.'],
  'mmaj13#11': ['A minor-major stack with a raised 11th. It is {D} major over {Cm(maj7)}.', 'Two worlds at once.', 'Rare. Big chords in modern jazz and film writing.'],
  '7b5b9': ['An altered dominant that lowers both the 5th and the 9th. By sound, {G♭} major sits over the root and 3rd.', 'Dark and slippery.', 'V7 in minor, when the melody or bass line has the ♭5.'],
  '7b5#9': ['An altered dominant with the 5th lowered and the 9th raised.', 'Biting and off center.', 'V7 in modern jazz.'],
  '7#5b9': ['An altered dominant with the 5th raised and the 9th lowered.', 'Dark, with a strong lean.', 'V7 in minor. It is one of the most common ways to play “alt.”'],
  '7#5#9': ['An altered dominant that raises both the 5th and the 9th.', 'Bold, bright and tense.', 'V7 in minor. It is another very common way to play “alt.”']
};

/* ---------------------------------------------------------------- groups by how many notes the full name asks for */
const formula = q => tones(makeChord('C', q), { full: true });
const TITLES = { 2: '2 notes', 3: '3 notes: triads', 4: '4 notes: 6ths, 7ths and added notes', 5: '5 notes: 9ths and altered chords', 6: '6 notes: 11ths and a few 13ths', 7: '7 notes: 13ths' };
export const GROUPS = Object.entries(TITLES).map(([n, title]) => ({ title, list: CATALOG.filter(e => formula(e.q).length === Number(n)) })).filter(g => g.list.length);

// Library chords one note away: the same number of notes, with a single one moved by a half or whole step. [{ q, from: '3', to: '♭3' }]
export function neighbours(q) {
  const mine = formula(q);
  return CATALOG.flatMap(e => {
    const theirs = formula(e.q), gone = mine.filter(t => !theirs.some(x => x.token === t.token)), came = theirs.filter(t => !mine.some(x => x.token === t.token));
    const step = theirs.length === mine.length && gone.length === 1 && came.length === 1 && Math.abs(gone[0].semis - came[0].semis) <= 2;
    return step ? [{ q: e.q, from: gone[0].token, to: came[0].token }] : [];
  });
}

// "{E♭maj7}" for a C root, on another root. The letters move with it; a name
// that would need a double flat or sharp gets the plain one players use.
export function moveText(text, root) {
  return text.replace(/\{([A-G][♭♯]?)([^}]*)\}/g, (_, name, rest) => {
    const n = readNote(name), to = above(root, n.l + 1, pcOf(n));
    return (Math.abs(to.a) > 1 ? UPPER[/^m(?!aj)/.test(rest) ? 'm' : ''][pcOf(to)] : noteText(to)) + rest;
  });
}
export const about = (q, root) => NOTES[q].map(text => moveText(text, root));

/* ---------------------------------------------------------------- finding one */
const plain = s => s.toLowerCase().replace(/♭/g, 'b').replace(/♯/g, '#').replace(/[△δ]/g, 'δ').replace(/[(),:]/g, ' ');
const whole = text => {
  try { const c = parseChord(text.trim()); return CATALOG.some(e => e.q === c.q) ? [c.q] : []; } catch { return []; }
};
// A whole chord name (Cm9) finds its type. Otherwise every word must start a word of the chord's title or one of the ways it
// is written; b9 or #11 may be anywhere in the name.
export function find(text) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return CATALOG.map(e => e.q);
  if (/^\s*[A-G]/.test(text) && whole(text).length) return whole(text);
  const hits = CATALOG.filter(e => {
    const names = [e.q, e.suffix, ...e.also].map(n => plain(n).replace(/\s/g, '')), all = plain(e.title).split(/[\s-]+/).concat(names);
    return words.every(w => /^[b#]\d/.test(w) ? names.some(n => n.includes(w)) : all.some(a => a.startsWith(w)));
  }).map(e => e.q);
  return hits.length ? hits : whole(text);
}

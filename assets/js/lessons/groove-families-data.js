/* groove-families-data.js: "One groove, many ways" in the drum lesson (no DOM).
 *
 * A family is one groove played eight ways. `stays` says what every version shares and `keep` is the same promise as data,
 * so tests/groove-families.test.mjs can hold the patterns to it: each { lanes, at, loud? } must be hit in every version.
 * A version is an ordinary RhythmEngine pattern plus:
 *   • from   where it was heard. Name a recording only when the credit is certain; otherwise name the style and its years.
 *   • tech   the one technique it practices (an id in TECHNIQUES), which builds the technique finder.
 *   • desc   what to do, in one short sentence.
 * Patterns are one-bar study versions, not transcriptions, and the printed page says so.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GrooveFamilies = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TECHNIQUES = {
    pulse: { label: 'Steady pulse', about: 'Even time in one hand or foot while everything else moves.' },
    kick: { label: 'Kick placement', about: 'Moving the bass drum without disturbing your hands.' },
    ghost: { label: 'Ghost notes', about: 'Very quiet snare notes between the loud ones. Start the stick an inch from the head.' },
    open: { label: 'Open hi-hat', about: 'Lift the hi-hat foot as you strike, then close it to stop the sound.' },
    accent: { label: 'Accents', about: 'Loud and soft notes in the same hand: high stick, then low stick.' },
    hands: { label: 'Even hands', about: 'Filling every part of the beat, with one hand or two.' },
    swing: { label: 'Swing and shuffle', about: 'Long–short time instead of even time.' },
    offbeat: { label: 'Offbeats', about: 'Hits that land between the beats, against a steady count.' },
    space: { label: 'Leaving space', about: 'Silence where the listener expects a hit.' }
  };

  var EIGHTHS = 'x-x-x-x-x-x-x-x-', SIXTEENTHS = 'xxxxxxxxxxxxxxxx', BACKBEAT = '----X-------X---', FOUR = 'x---x---x---x---', RIDE = 'x---x-x-x---x-x-';
  var TRIPLETS = { hands: [3, 3, 3, 3], feet: [3, 3, 3, 3] }, LONG_SHORT = 'x-xx-xx-xx-x';

  var FAMILIES = [
    { id: 'backbeat', title: 'One backbeat, five decades', short: 'Backbeat',
      about: 'Drummers have changed almost everything around the snare on 2 and 4, but kept the 2 and 4.',
      stays: 'A loud snare on 2 and 4.', changes: 'The cymbal, the kick and the feel, from the 1950s to the 1990s.',
      keep: [{ lanes: ['snare'], at: [4, 12], loud: true }],
      mix: ['Play 1, 2 and 6 for four bars each. Keep your snare hand exactly the same.', 'Play 4, then 7. Both leave holes for the kick. Which one leans forward?'],
      versions: [
        { name: 'Rock and roll', from: '1950s rock and roll, played by jazz and R&B drummers', tech: 'swing', tempo: 150, swing: true, desc: 'Swing the ride cymbal, with the kick on 1 and 3.',
          tracks: { ride: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-------' } },
        { name: 'Surf beat', from: 'Early 1960s surf bands', tech: 'offbeat', tempo: 150, desc: 'Add a snare on the “&” of 2: one, two-and, three, four.',
          tracks: { ride: EIGHTHS, snare: '----X-x-----X---', kick: 'x-------x-------' } },
        { name: 'Motown stomp', from: '1965 · Four Tops, “I Can’t Help Myself”', tech: 'pulse', tempo: 126, desc: 'Snare on all four beats. Lean a little harder on 2 and 4.',
          tracks: { hat: EIGHTHS, snare: 'x---X---x---X---', kick: 'x-----x-x-----x-' } },
        { name: 'The Amen break', from: '1969 · The Winstons, “Amen, Brother” (Gregory Coleman)', tech: 'ghost', tempo: 136, desc: 'Quiet snares chase the backbeat. Samplers reused this bar for decades.',
          tracks: { ride: EIGHTHS, snare: '----X--g-g--X--g', kick: 'x-x-------xx----' } },
        { name: 'Disco', from: '1973 · Harold Melvin & the Blue Notes, “The Love I Lost” (Earl Young)', tech: 'open', tempo: 120, desc: 'Kick on every beat. Open the hi-hat on every “&”.',
          tracks: { hat: FOUR, ohat: '--x---x---x---x-', snare: BACKBEAT, kick: FOUR } },
        { name: 'Pop, stripped down', from: '1982 · Michael Jackson, “Billie Jean” (Ndugu Chancler)', tech: 'pulse', tempo: 117, desc: 'The plainest version of all. Make every bar match the last one.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-------' } },
        { name: 'Boom bap', from: '1990s New York hip-hop', tech: 'swing', tempo: 92, swing: true, swingStrength: 50, swingUnit: 'sixteenth', desc: 'The kick just before 3 comes a little late, so the beat nods.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x------x--x-----' } },
        { name: 'Drum and bass two-step', from: '1990s Britain', tech: 'kick', tempo: 170, desc: 'Only two kicks: 1, then the “&” of 3. Learn it at half speed.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x---------x-----' } }
      ] },

    { id: 'rock', title: 'Rock beat: only the kick moves', short: 'Rock kicks',
      about: 'Your hands play the same bar eight times. Your foot turns it into eight different beats.',
      stays: 'Hi-hat on every eighth note, snare on 2 and 4.', changes: 'The bass drum, and nothing else.',
      keep: [{ lanes: ['hat'], at: [0, 2, 4, 6, 8, 10, 12, 14] }, { lanes: ['snare'], at: [4, 12], loud: true }],
      mix: ['Play 1 to 4 in a row, four bars each, without stopping between them.', 'Ask a partner to call out a number. Change on the next beat 1.'],
      versions: [
        { name: 'Kick on 1 and 3', from: 'Rock and pop since the 1950s', tech: 'pulse', tempo: 100, desc: 'Home base. Come back here whenever a version falls apart.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-------' } },
        { name: 'Double on 3', from: '1970s hard rock', tech: 'kick', tempo: 104, desc: 'Add the “&” of 3. The bar now pushes toward beat 4.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-x-----' } },
        { name: 'Boom-boom, clap', from: '1977 · Queen, “We Will Rock You” (stomps and claps)', tech: 'kick', tempo: 81, desc: 'Two kicks, then the snare, twice in a bar. The record uses feet and hands.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-x-----x-x-----' } },
        { name: 'Pushed kick', from: '1960s and 1970s rock', tech: 'offbeat', tempo: 108, desc: 'The kick arrives early, on the “&” of 2, then lands on 3 as well.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-----x-x-------' } },
        { name: 'Skip beat 3', from: 'Pop and rock ballads', tech: 'space', tempo: 84, desc: 'Kick on the “&” of 2 and the “&” of 3. Beat 3 stays empty.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-----x---x-----' } },
        { name: 'Pickup kick', from: 'Rock and country', tech: 'kick', tempo: 100, desc: 'The last “&” belongs to the next bar: “and-ONE”.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-----x-' } },
        { name: 'Four on the floor', from: '1980 · Queen, “Another One Bites the Dust” (Roger Taylor)', tech: 'pulse', tempo: 110, desc: 'Kick on every beat, so kick and snare must land together on 2 and 4.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: FOUR } },
        { name: 'Sixteenth kick', from: '1970s funk-rock', tech: 'offbeat', tempo: 88, desc: 'The kick on the “a” of 2 falls between two hi-hat notes.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x------x--x-----' } }
      ] },

    { id: 'four', title: 'Four on the floor: only the hands change', short: 'Four on the floor',
      about: 'One foot pattern carried dance music from disco to house, techno and reggaeton.',
      stays: 'Bass drum on 1, 2, 3 and 4.', changes: 'What the hi-hat and snare do above it.',
      keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      mix: ['Keep the kick going and change hands every four bars: 1, 2, 4, 5.', 'Play 7 with your hands only, then add the kick.'],
      versions: [
        { name: 'Straight eighths', from: 'Dance-rock, about 1980', tech: 'pulse', tempo: 110, desc: 'Plain hi-hat and backbeat. Check that the kick stays even under them.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: FOUR } },
        { name: 'Disco hi-hat', from: 'Philadelphia, 1973 onward (Earl Young)', tech: 'open', tempo: 120, desc: 'Closed on the beat, open on the “&”: “tss” after every kick.',
          tracks: { hat: FOUR, ohat: '--x---x---x---x-', snare: BACKBEAT, kick: FOUR } },
        { name: 'Sixteenth disco', from: 'Late 1970s disco', tech: 'hands', tempo: 112, desc: 'Fill in the “e” and “a” with two hands. The right hand moves to the snare.',
          tracks: { hat: 'xx-x-x-xxx-x-x-x', ohat: '--x---x---x---x-', snare: BACKBEAT, kick: FOUR } },
        { name: 'House', from: 'Chicago, 1980s drum machines', tech: 'space', tempo: 122, desc: 'Take away the closed hi-hat. Only the open “&” is left.',
          tracks: { ohat: '--x---x---x---x-', snare: BACKBEAT, kick: FOUR } },
        { name: 'Techno pulse', from: 'Detroit, 1980s', tech: 'accent', tempo: 126, desc: 'No snare. Accent the “&” so the hi-hat carries the beat.',
          tracks: { hat: 'xxXxxxXxxxXxxxXx', kick: FOUR } },
        { name: 'Galloping hi-hat', from: 'Late 1970s and 1980s dance music', tech: 'hands', tempo: 120, desc: 'One, and-a, two, and-a. Keep the gallop as even as a train.',
          tracks: { hat: 'x-xxx-xxx-xxx-xx', snare: BACKBEAT, kick: FOUR } },
        { name: 'Dembow', from: 'Reggaeton, named for Shabba Ranks’ “Dem Bow” (1990)', tech: 'offbeat', tempo: 92, desc: 'The snare plays 3 + 3 + 2 over the even kick, twice in a bar.',
          tracks: { hat: EIGHTHS, snare: '---x--x----x--x-', kick: FOUR } },
        { name: 'Swung house', from: '1990s garage and house', tech: 'swing', tempo: 124, swing: true, swingStrength: 60, swingUnit: 'sixteenth', desc: 'Same kick, but the “e” and the “a” come late.',
          tracks: { hat: 'xx-xxx-xxx-xxx-x', ohat: '--x---x---x---x-', snare: BACKBEAT, kick: FOUR } }
      ] },

    { id: 'funk', title: 'Funk: everything answers beat 1', short: 'Funk',
      about: 'James Brown asked his bands to hit “the one”. The rest of the bar can dance around it.',
      stays: 'Kick on 1 and a loud snare on 2.', changes: 'Ghost notes, hi-hat, and what happens after beat 2.',
      keep: [{ lanes: ['kick'], at: [0] }, { lanes: ['snare'], at: [4], loud: true }],
      mix: ['Play 1, 2, 3: each adds one layer. Then take the layers away again.', 'Play 5 with no ghost notes, then with them. Keep the loud notes the same.'],
      versions: [
        { name: 'The frame', from: 'Funk since the 1960s', tech: 'kick', tempo: 92, desc: 'Kick on 1 and the “&” of 3. Everything on this page grows from here.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x---------x-----' } },
        { name: 'Sixteenth hi-hat', from: '1970s funk and soul', tech: 'hands', tempo: 84, desc: 'Play the hi-hat with one hand if you can. Accent the numbers.',
          tracks: { hat: 'XxxxXxxxXxxxXxxx', snare: BACKBEAT, kick: 'x-----x---x-----' } },
        { name: 'Add ghosts', from: '1970s funk', tech: 'ghost', tempo: 88, desc: 'Two soft snares sit on each side of beat 3. Keep them low.',
          tracks: { hat: EIGHTHS, snare: '----X--g-g--X---', kick: 'x-x-------x-----' } },
        { name: 'Late backbeat', from: '1967 · James Brown, “Cold Sweat” (Clyde Stubblefield)', tech: 'offbeat', tempo: 108, desc: 'The second loud snare waits until the “&” of 4.',
          tracks: { hat: EIGHTHS, snare: '----X--g-g----X-', kick: 'x-------x-------' } },
        { name: 'Funky drummer', from: '1970 · James Brown, “Funky Drummer” (Clyde Stubblefield)', tech: 'ghost', tempo: 100, desc: 'Steady sixteenths on top, four ghosts under them. One of the most sampled breaks.',
          tracks: { hat: SIXTEENTHS, snare: '----X--g-g-gX--g', kick: 'x-x-------x--x--' } },
        { name: 'Open-hat answer', from: '1973 · The Honey Drippers, “Impeach the President”', tech: 'open', tempo: 94, desc: 'Open the hi-hat on the “&” of 3 and close it on 4.',
          tracks: { hat: 'x-x-x-x-x---x-x-', ohat: '----------x-----', snare: BACKBEAT, kick: 'x------xx-----x-' } },
        { name: 'Linear funk', from: '1970s funk and fusion', tech: 'ghost', tempo: 80, desc: 'No two drums ever sound together. Say it aloud before you play it.',
          tracks: { hat: '--xx--x-x--x--x-', snare: '----X--g-g--X--g', kick: 'x----x----x-----' } },
        { name: 'Only the one', from: 'Funk breakdowns', tech: 'space', tempo: 96, desc: 'One kick in the whole bar. Hear how strong it gets when it is alone.',
          tracks: { hat: EIGHTHS, snare: '----X--g-g--X--g', kick: 'x---------------' } }
      ] },

    { id: 'shuffle', title: 'The shuffle: long–short, eight ways', short: 'Shuffle',
      about: 'A shuffle is a triplet with the middle left out. Blues, swing, rock and roll and pop have all used it.',
      stays: 'A cymbal on the first and last part of every triplet.', changes: 'The snare, the kick, and what fills the middle.',
      keep: [{ lanes: ['ride', 'hat'], at: [0, 2, 3, 5, 6, 8, 9, 11] }],
      mix: ['Play 1, 2 and 3. The cymbal hand should sound the same in all of them.', 'Play 1, then 6. The cymbal is the same speed. Why does 6 feel slower?'],
      versions: [
        { name: 'Basic shuffle', from: 'Blues and jump bands, 1940s onward', tech: 'swing', tempo: 100, desc: 'Count “1 (trip) let”. Leave the middle silent.',
          tracks: { ride: LONG_SHORT, snare: '---X-----X--', kick: 'x-----x-----' } },
        { name: 'Four-beat shuffle', from: '1950s Chicago blues', tech: 'pulse', tempo: 112, desc: 'A soft kick on every beat, like a walking bass line.',
          tracks: { ride: LONG_SHORT, snare: '---X-----X--', kick: 'x--x--x--x--' } },
        { name: 'Double shuffle', from: 'Texas blues', tech: 'ghost', tempo: 108, desc: 'Both hands shuffle. The snare hand is quiet except on 2 and 4.',
          tracks: { ride: LONG_SHORT, snare: 'g-gX-gg-gX-g', kick: 'x--x--x--x--' } },
        { name: 'Pickup shuffle', from: '1970s blues-rock', tech: 'kick', tempo: 112, desc: 'The kick joins on the short note just before 3 and just before 1.',
          tracks: { hat: LONG_SHORT, snare: '---X-----X--', kick: 'x----xx----x' } },
        { name: 'Slow blues triplets', from: 'Slow blues and 1950s doo-wop', tech: 'hands', tempo: 60, desc: 'Fill the gap: all three parts of the triplet, soft and even.',
          tracks: { ride: 'xxxxxxxxxxxx', snare: '---X-----X--', kick: 'x----xx-----' } },
        { name: 'Half-time shuffle', from: '1977 · Steely Dan, “Home at Last” (Bernard Purdie)', tech: 'ghost', tempo: 120, desc: 'Ghosts fill the middles and the loud snare moves to 3.',
          tracks: { hat: LONG_SHORT, snare: '-g--g-X---g-', kick: 'x----------x' } },
        { name: 'Half-time shuffle, new kick', from: '1982 · Toto, “Rosanna” (Jeff Porcaro)', tech: 'offbeat', tempo: 120, desc: 'The same hands over the start of a Bo Diddley beat in the kick.',
          tracks: { hat: LONG_SHORT, snare: '-g--g-X---g-', kick: 'x----x---x--' } },
        { name: 'Stomp shuffle', from: '1950s and 1960s rhythm and blues', tech: 'accent', tempo: 126, desc: 'Snare on all four beats, louder on 2 and 4.',
          tracks: { ride: LONG_SHORT, snare: 'x--X--x--X--', kick: 'x-----x-----' } }
      ].map(function (v) { return Object.assign({ splits: TRIPLETS }, v); }) },

    { id: 'clave', title: 'From clave to Bo Diddley', short: 'Clave',
      about: 'Rhythms carried from West Africa to the Caribbean, Brazil and New Orleans still run through popular music.',
      stays: 'Kick on 1, with uneven groups of notes over an even count.', changes: 'Which drum plays the pattern, and which way around it goes.',
      keep: [{ lanes: ['kick'], at: [0] }],
      mix: ['Clap 1 while a partner taps four even beats. Swap jobs.', 'Clap 1, then 5, then 6. Only one or two claps move. Which ones?'],
      versions: [
        { name: 'Son clave, 3-2', from: 'Cuban son, early 1900s', tech: 'offbeat', tempo: 88, desc: 'Three hits, then two. Play the snare part as a cross-stick.',
          tracks: { hat: EIGHTHS, snare: 'x--x--x---x-x---', kick: 'x-------x-------' } },
        { name: 'Son clave, 2-3', from: 'Cuban son, early 1900s', tech: 'offbeat', tempo: 88, desc: 'The same clave, starting from its other half.',
          tracks: { hat: EIGHTHS, snare: '--x-x---x--x--x-', kick: 'x-------x-------' } },
        { name: 'Bo Diddley beat', from: '1955 · Bo Diddley, “Bo Diddley”', tech: 'accent', tempo: 104, desc: 'Sixteenths on the floor tom. The accents spell the 3-2 clave.',
          tracks: { tomLo: 'XxxXxxXxxxXxXxxx', kick: FOUR } },
        { name: 'Clave in the kick', from: 'Rock bands after Bo Diddley', tech: 'kick', tempo: 92, desc: 'Your foot plays the clave under an ordinary backbeat.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x--x--x---x-x---' } },
        { name: 'Rumba clave', from: 'Cuban rumba', tech: 'offbeat', tempo: 88, desc: 'The third hit comes one sixteenth later than in the son clave.',
          tracks: { hat: EIGHTHS, snare: 'x--x---x--x-x---', kick: 'x-------x-------' } },
        { name: 'Bossa nova', from: 'Rio de Janeiro, late 1950s', tech: 'pulse', tempo: 68, desc: 'The last hit comes late. The kick rocks softly: one, and-two.',
          tracks: { hat: EIGHTHS, snare: 'x--x--x---x--x--', kick: 'x-----x-x-----x-' } },
        { name: 'Tresillo', from: 'Habanera and early New Orleans jazz', tech: 'kick', tempo: 88, desc: 'Just the three-side, twice: 3 + 3 + 2 in the kick.',
          tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x--x--x-x--x--x-' } },
        { name: 'Second line', from: 'New Orleans street parades', tech: 'accent', tempo: 92, swing: true, swingStrength: 40, swingUnit: 'sixteenth', desc: 'Roll along on the snare with clave accents and a loose swing.',
          tracks: { snare: 'XxxXxxXxxxXxXxxx', kick: 'x-----x-----x---' } }
      ] },

    { id: 'jazz', title: 'Swing time: one ride pattern, eight conversations', short: 'Jazz ride',
      about: 'The ride says “ding, ding-a-ding”. The other limbs comment on what the soloist plays.',
      stays: 'The swing pattern on a cymbal: 1, 2-and, 3, 4-and.', changes: 'Which cymbal plays it, and what the snare and kick say back.',
      keep: [{ lanes: ['ride', 'hat', 'ohat'], at: [0, 4, 6, 8, 12, 14] }],
      mix: ['Play 1 for three bars and 5 for one bar. Then use 6, then 7.', 'Close the hi-hat with your left foot on 2 and 4 in every version that uses the ride.'],
      versions: [
        { name: 'Ride alone', from: 'Swing and bebop, 1930s onward', tech: 'swing', tempo: 120, desc: 'Sing the line. If it doesn’t swing alone, more notes won’t help.',
          tracks: { ride: RIDE } },
        { name: 'On the hi-hat', from: '1930s · Count Basie Orchestra (Jo Jones)', tech: 'open', tempo: 132, desc: 'Open on 1 and 3, closed on 2 and 4, open again on each “&”.',
          tracks: { ohat: 'x-----x-x-----x-', hat: '----x-------x---' } },
        { name: 'Feathered kick', from: '1930s and 1940s big bands', tech: 'pulse', tempo: 126, desc: 'Kick on all four beats, so soft that it is felt, not heard.',
          tracks: { ride: RIDE, kick: 'g---g---g---g---' } },
        { name: 'Cross-stick on 4', from: '1950s hard bop (Philly Joe Jones)', tech: 'space', tempo: 132, desc: 'One cross-stick click in each bar, on beat 4.',
          tracks: { ride: RIDE, snare: '------------x---' } },
        { name: 'Charleston comp', from: 'The Charleston dance rhythm, 1920s', tech: 'offbeat', tempo: 120, desc: 'Snare on 1 and the “&” of 2: long, short.',
          tracks: { ride: RIDE, snare: 'x-----x---------' } },
        { name: 'Dropping a bomb', from: '1940s bebop (Kenny Clarke)', tech: 'kick', tempo: 132, desc: 'A surprise kick on the “&” of 4 pushes into the next bar.',
          tracks: { ride: RIDE, kick: '--------------X-' } },
        { name: 'Snare asks, kick answers', from: '1940s and 1950s bebop', tech: 'offbeat', tempo: 116, desc: 'Snare on the “&” of 2, kick on the “&” of 3. The ride never changes.',
          tracks: { ride: RIDE, snare: '------x---------', kick: '----------x-----' } },
        { name: 'Backbeat swing', from: '1958 · Art Blakey & the Jazz Messengers, “Moanin’”', tech: 'accent', tempo: 124, desc: 'Lean on 2 and 4, over a soft four in the kick.',
          tracks: { ride: RIDE, snare: BACKBEAT, kick: 'g---g---g---g---' } }
      ].map(function (v) { return Object.assign({ swing: true }, v); }) },

    { id: 'reggae', title: 'Reggae: the weight on beat 3', short: 'Reggae',
      about: 'Rock leans on 1. Reggae drummers moved the weight to 3 and made space part of the beat.',
      stays: 'Cross-stick or snare on beat 3.', changes: 'The kick, the hi-hat, and how much of beat 1 you hear.',
      keep: [{ lanes: ['snare'], at: [8] }],
      mix: ['Play 1, then 4, then 5: the kick goes from one hit, to two, to four.', 'Play 2 with a partner who claps on 2 and 4, where the guitar plays.'],
      versions: [
        { name: 'One drop', from: '1970s · Bob Marley and the Wailers (Carlton Barrett)', tech: 'space', tempo: 76, desc: 'Kick and cross-stick together on 3. Nothing low on beat 1.',
          tracks: { hat: EIGHTHS, snare: '--------x-------', kick: '--------x-------' } },
        { name: 'Swung one drop', from: '1970s roots reggae', tech: 'swing', tempo: 72, swing: true, desc: 'The same hits with a long–short hi-hat.',
          tracks: { hat: 'X-x-X-x-X-x-X-x-', snare: '--------x-------', kick: '--------x-------' } },
        { name: 'Offbeat hi-hat', from: 'Rocksteady, 1966 to 1968', tech: 'offbeat', tempo: 80, desc: 'Take the hi-hat off the numbers. Only the “&” is left.',
          tracks: { hat: '--x---x---x---x-', snare: '--------x-------', kick: '--------x-------' } },
        { name: 'Rockers', from: 'Mid-1970s (Sly Dunbar)', tech: 'kick', tempo: 78, desc: 'The kick comes back on 1, so the bar walks forward.',
          tracks: { hat: EIGHTHS, snare: '--------x-------', kick: 'x-------x-------' } },
        { name: 'Steppers', from: '1977 · Bob Marley and the Wailers, “Exodus”', tech: 'pulse', tempo: 132, desc: 'Kick on all four beats, with the snare still waiting for 3.',
          tracks: { hat: EIGHTHS, snare: '--------x-------', kick: FOUR } },
        { name: 'Flying cymbal', from: 'Mid-1970s Kingston (Santa Davis)', tech: 'open', tempo: 76, desc: 'An open hi-hat on every “&”, borrowed from Philadelphia soul.',
          tracks: { hat: FOUR, ohat: '--x---x---x---x-', snare: '--------x-------', kick: '--------x-------' } },
        { name: 'Sixteenth hi-hat', from: 'Late 1970s reggae', tech: 'hands', tempo: 72, desc: 'Sprinkle in sixteenths after 1 and 3. Keep them light.',
          tracks: { hat: 'x-xxx-x-x-xxx-x-', snare: '--------x-------', kick: '--------x-------' } },
        { name: 'Talking cross-stick', from: 'Roots and dub reggae', tech: 'offbeat', tempo: 74, desc: 'After the drop, the cross-stick answers twice.',
          tracks: { hat: EIGHTHS, snare: '--------X--x--x-', kick: '--------x-------' } }
      ] }
  ];

  /** A slow, a middle and the target tempo, in fives, for the boxes students tick. */
  function tempoSteps(tempo) {
    return [0.6, 0.8].map(function (f) { return Math.max(40, Math.round(tempo * f / 5) * 5); }).concat(tempo);
  }
  function byId(id) { return FAMILIES.filter(function (f) { return f.id === id; })[0] || null; }
  /** Every technique with the versions that practice it: [{ id, label, about, uses: [{ family, page, n, name }] }]. */
  function techniqueFinder() {
    return Object.keys(TECHNIQUES).map(function (id) {
      var uses = [];
      FAMILIES.forEach(function (f, i) {
        f.versions.forEach(function (v, k) { if (v.tech === id) uses.push({ family: f, page: i + 1, n: k + 1, name: v.name }); });
      });
      return { id: id, label: TECHNIQUES[id].label, about: TECHNIQUES[id].about, uses: uses };
    });
  }

  return { FAMILIES: FAMILIES, TECHNIQUES: TECHNIQUES, byId: byId, tempoSteps: tempoSteps, techniqueFinder: techniqueFinder };
}));

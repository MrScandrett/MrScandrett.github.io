/* drum-drills-data.js: the exercise pages of the drum lesson's printouts (no DOM). Twenty-seven topics, twelve numbered bars each.
 * New pages go at the end of PAGES, so an exercise keeps the number it has on paper; GROUPS puts them on a shelf.
 *
 * A page has the same shape as a family in groove-families-data.js (`stays`, `changes`, `keep`, `versions`), so one picker,
 * one player and one printer serve both. The exercises are our own, built by rule: a page fixes one part and works through
 * a list for the other. `goal` is what "done" sounds like. Captions come from the notes, so they can't disagree with them.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../rhythm-engine.js'));
  else root.DrumDrills = factory(root.RhythmEngine);
}(typeof self !== 'undefined' ? self : this, function (Rhythm) {
  'use strict';

  var EIGHTHS = 'x-x-x-x-x-x-x-x-', BACKBEAT = '----X-------X---', FOUR = 'x---x---x---x---', RIDE = 'x---x-x-x---x-x-';
  var ALL = [0, 2, 4, 6, 8, 10, 12, 14];

  /** Hits at these cells: at([0, 6]) → 'x-----x---------'. */
  function at(cells, n, ch) {
    var s = '';
    for (var i = 0; i < (n || 16); i++) s += cells.indexOf(i) >= 0 ? ch || 'x' : '-';
    return s;
  }
  function times(s, n) { return new Array(n + 1).join(s); }
  function cellsOf(s) { return s.split('').map(function (ch, i) { return ch === '-' ? -1 : i; }).filter(function (i) { return i >= 0; }); }
  /** "1, 2&, 4a": how a drummer would say these sixteenths. */
  function say(cells) { return cells.map(function (i) { return (i >> 2) + 1 + ['', 'e', '&', 'a'][i % 4]; }).join(', '); }
  /** 'o' in a hi-hat line is an open one. */
  function hats(s) { return { hat: s.replace(/o/g, '-'), ohat: s.replace(/x/g, '-').replace(/o/g, 'x') }; }
  /** Deals a hand order out over the hits only: deal('x-xx', 'RL') → 'R-LR'. */
  function deal(s, order) { var k = 0; return s.replace(/[^-]/g, function () { return order.charAt(k++ % order.length); }); }
  /** Right hand on the numbers and "&"s, left on the "e"s and "a"s, as marching drummers read sixteenths. */
  function natural(s) { return s.replace(/[^-]/g, function (ch, i) { return i % 2 ? 'L' : 'R'; }); }
  function split(n) { return { hands: [n, n, n, n] }; }
  /** A page of written-out lengths: "4. 8 r4" gives the snare line (RhythmEngine.readNotes) and is drawn as held notes. */
  function written(v) {
    var line = Rhythm.readNotes(v[1]);
    return { desc: v[0], notes: v[1].trim(), tracks: /x/.test(line.track) ? { snare: line.track, kick: FOUR } : { kick: FOUR } };
  }
  /** Small notes before these cells: 1 is a flam, 2 a drag. The hand that isn't playing the main note plays them. */
  function graced(p, cells, count, parts) {
    p.grace = {};
    cells.forEach(function (c) {
      p.grace[c] = count;
      if (p.sticking) (p.graceStick = p.graceStick || {})[c] = times(p.sticking.charAt(c) === 'R' ? 'l' : 'r', count);
    });
    return parts ? Object.assign(p, { splits: split(parts) }) : p;
  }
  /** [caption, kick, order of the feet (none = right on numbers and "&"s), what the hands play, how the feet cut each beat] */
  function twoPedals(v) {
    var hands = [{}, { snare: BACKBEAT }, { ride: FOUR, snare: BACKBEAT }, { ride: EIGHTHS, snare: BACKBEAT }, { ride: EIGHTHS, snare: '--------X-------' }, { crash: at([0, 3, 6, 9, 12]), snare: at([4, 12], 16, 'X') }][v[3] || 0];
    return Object.assign({ desc: v[0], footing: v[2] ? deal(v[1], v[2]) : natural(v[1]), tracks: Object.assign({}, hands, { kick: v[1] }) }, v[4] ? { splits: { feet: v[4] } } : {});
  }

  var PAGES = [
    { id: 'rock-coordination', title: 'Rock coordination', short: 'Rock coordination', tech: 'kick', tempo: 88,
      about: 'Twelve more places to put the bass drum, from simple to busy.',
      stays: 'Hi-hat on eighth notes, snare on 2 and 4.', changes: 'The bass drum. From no. 7 on it falls between hi-hat notes.',
      goal: 'The hi-hat sounds the same in all twelve.', keep: [{ lanes: ['hat'], at: ALL }, { lanes: ['snare'], at: [4, 12], loud: true }],
      versions: [[0, 2, 8], [0, 2, 10], [0, 6, 14], [0, 10, 14], [0, 6, 10, 14], [0, 2, 6, 10], [0, 3, 8], [0, 3, 10], [0, 8, 11], [0, 7, 8, 15], [0, 3, 6, 10], [0, 3, 7, 10, 14]]
        .map(function (k) { return { desc: 'Kick: ' + say(k), tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: at(k) } }; }) },

    { id: 'rock-breaks', title: 'Rock breaks', short: 'Rock breaks', tech: 'hands', tempo: 84,
      about: 'A break is a short fill. Each bar has two beats of groove, then two beats of break.',
      stays: 'The groove on beats 1 and 2.', changes: 'The rhythm of the break and the drums it uses.',
      goal: 'Beat 1 comes back exactly on time after the break.', keep: [{ lanes: ['hat'], at: [0, 2, 4, 6] }, { lanes: ['snare'], at: [4] }, { lanes: ['kick'], at: [0] }],
      versions: [
        ['Four eighths on the snare', { snare: 'x-x-x-x-' }], ['Eighth, two sixteenths', { snare: 'x-xxx-xx' }], ['Two sixteenths, eighth', { snare: 'xxx-xxx-' }], ['All sixteenths', { snare: 'xxxxxxxx' }],
        ['Snare, then high tom', { snare: 'xxxx----', tomHi: '----xxxx' }], ['Down the drums in pairs', { snare: 'xx------', tomHi: '--xx----', tomMid: '----xx--', tomLo: '------xx' }], ['Snare and floor tom', { snare: 'xx--xx--', tomLo: '--xx--xx' }], ['Start on the “&”', { snare: '--xxxxxx' }],
        ['Long, short', { snare: 'x--xx--x' }], ['Threes across the beat', { snare: 'X--X--X-' }], ['Build from soft to loud', { snare: 'ggggxxXX' }], ['Threes down the toms', { snare: 'xxx-----', tomHi: '---xxx--', tomLo: '------xx' }]
      ].map(function (b) {
        var tracks = { hat: 'x-x-x-x---------', kick: 'x---------------' };
        Object.keys(b[1]).forEach(function (lane) { tracks[lane] = (lane === 'snare' ? '----x---' : '--------') + b[1][lane]; });
        return { desc: b[0], tracks: tracks };
      }) },

    { id: 'jazz-snare', title: 'Jazz coordination: the snare', short: 'Jazz: snare', tech: 'swing', tempo: 108,
      about: 'Playing short snare notes behind a soloist is called comping.',
      stays: 'The ride pattern, swung.', changes: 'The left hand on the snare.',
      goal: 'The ride never bends when the snare enters.', keep: [{ lanes: ['ride'], at: [0, 4, 6, 8, 12, 14] }],
      versions: [[4], [6], [14], [2], [10], [6, 14], [2, 10], [4, 6], [6, 8], [2, 4, 10], [2, 6, 10, 14], [0, 6, 10, 12]]
        .map(function (s) { return { swing: true, desc: 'Snare: ' + say(s), tracks: { ride: RIDE, snare: at(s) } }; }) },

    { id: 'jazz-both', title: 'Jazz coordination: snare and kick', short: 'Jazz: snare + kick', tech: 'swing', tempo: 104,
      about: 'Now two limbs talk under the ride.',
      stays: 'The ride pattern, swung.', changes: 'A short line shared by the snare and the bass drum.',
      goal: 'The snare and kick sound like one melody.', keep: [{ lanes: ['ride'], at: [0, 4, 6, 8, 12, 14] }],
      versions: [[[4], [8]], [[4, 12], [0, 8]], [[6], [14]], [[14], [6]], [[2], [6]], [[4, 6], [10]], [[2, 4], [10, 12]], [[6, 14], [2, 10]], [[4, 10], [6, 14]], [[2, 8], [4, 14]], [[2, 6, 12], [4, 10]], [[0, 6, 10], [2, 8, 14]]]
        .map(function (p) { return { swing: true, desc: 'Snare: ' + say(p[0]) + ' · Kick: ' + say(p[1]), tracks: { ride: RIDE, snare: at(p[0]), kick: at(p[1]) } }; }) },

    { id: 'disco', title: 'Disco drumming: the hi-hat', short: 'Disco hi-hat', tech: 'open', tempo: 104,
      about: 'Disco lives in the left foot, which opens and closes the hi-hat.',
      stays: 'Kick on every beat, snare on 2 and 4.', changes: 'The hi-hat rhythm and where it opens.',
      goal: 'Every open note stops cleanly.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }, { lanes: ['snare'], at: [4, 12], loud: true }],
      versions: ['xxo-', 'x-ox', '--ox', '-xox', 'x-xo', 'xxxo', '--o---ox', 'x-x-x-o-', 'x-o-x-xx', 'x-xxx-o-', 'xxxxxxo-', 'x-x-x-x-x-x-xxo-']
        .map(function (h) { var line = times(h, 16 / h.length), t = hats(line); return { desc: 'Opens on ' + say(cellsOf(t.ohat)), tracks: { hat: t.hat, ohat: t.ohat, snare: BACKBEAT, kick: FOUR } }; }) },

    { id: 'latin', title: 'Latin and Caribbean rhythms', short: 'Latin', tech: 'offbeat', tempo: 84,
      about: 'Study versions for the drum set of rhythms first played by several people on hand drums, bells and shakers.',
      stays: 'An even count of four.', changes: 'The pattern against it. Play the snare as a cross-stick.',
      goal: 'You can count “1, 2, 3, 4” aloud over every bar.', keep: [],
      versions: [
        ['Habanera in the kick', { hat: EIGHTHS, kick: at([0, 3, 4, 6, 8, 11, 12, 14]) }], ['Cinquillo: five notes in two beats', { snare: times('x-xx-xx-', 2), kick: at([0, 8]) }],
        ['Danzón: cinquillo, then four eighths', { snare: 'x-xx-xx-x-x-x-x-', kick: at([0, 8]) }], ['Cha-cha: cross-stick on 2, tom on 4&', { hat: FOUR, snare: at([4]), tomHi: at([12, 14]), kick: at([0, 8]) }],
        ['Son clave 3-2, kick on 2& and 4', { hat: EIGHTHS, snare: at([0, 3, 6, 10, 12]), kick: at([6, 12]) }], ['Son clave 2-3, same kick', { hat: EIGHTHS, snare: at([2, 4, 8, 11, 14]), kick: at([6, 12]) }],
        ['Rumba clave 3-2, same kick', { hat: EIGHTHS, snare: at([0, 3, 7, 10, 12]), kick: at([6, 12]) }], ['Bossa nova, the other way around', { hat: EIGHTHS, snare: at([2, 5, 8, 11, 14]), kick: at([0, 6, 8, 14]) }],
        ['Samba', { ride: times('x-xx', 4), snare: at([4, 12]), kick: at([0, 3, 4, 7, 8, 11, 12, 15]) }], ['Baião', { hat: EIGHTHS, snare: at([6, 14]), kick: at([0, 3, 8, 11]) }],
        ['Cumbia: the scraper on the hi-hat', { hat: times('X-xx', 4), kick: at([0, 8]) }], ['12/8 bell pattern on the ride', { ride: at([0, 4, 8, 10, 14, 18, 22], 24), kick: at([0, 6, 12, 18], 24) }, '12/8']
      ].map(function (v) { return Object.assign({ desc: v[0], tracks: v[1] }, v[2] ? { meter: v[2], tempo: 72 } : {}); }) },

    { id: 'cadences', title: 'Marching cadences', short: 'Marching', tech: 'accent', tempo: 100,
      about: 'A cadence is the beat a drum line plays to keep everyone in step.',
      stays: 'Bass drum on every step. Right hand on the numbers and “&”s, left hand on “e” and “a”.', changes: 'The snare rhythm and its accents.',
      goal: 'You can march in place while you play it.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      versions: ['X---X---X-x-X---', 'X-x-X---X-x-X---', 'X-xxX-xxX-x-X---', 'X-xxX-x-X-xxX---', 'XxxxX-x-XxxxX---', 'X--xX--xX-x-X---', 'X-X-xxX-X-X-X---', 'XxX-XxX-XxxxX---', 'x-X-x-X-xxxxX---', 'XxxXxxXxX-x-X---', 'X--xx-X-X--xx-X-', 'XxxxxXxxxxXxXxxx']
        .map(function (s) { return { desc: 'Accents: ' + say(s.split('').map(function (c, i) { return c === 'X' ? i : -1; }).filter(function (i) { return i >= 0; })), sticking: natural(s), tracks: { snare: s, kick: FOUR } }; }) },

    { id: 'syncopation', title: 'Syncopation studies', short: 'Syncopation', tech: 'offbeat', tempo: 84,
      about: 'Syncopation means stressing the places between the beats.',
      stays: 'Bass drum on every beat.', changes: 'The snare rhythm, which leans on the “&”s, then the “e”s and “a”s.',
      goal: 'The kick stays even while the snare avoids it.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      versions: [[0, 6, 8, 12], [0, 4, 10, 12], [0, 6, 10, 14], [2, 6, 8, 12], [2, 6, 10, 14], [0, 2, 6, 10, 12], [2, 4, 6, 10, 14], [0, 3, 6, 8, 12], [0, 3, 4, 7, 8, 12], [0, 3, 6, 9, 12], [1, 4, 9, 12], [3, 6, 11, 14]]
        .map(function (s) { return { desc: 'Snare: ' + say(s), tracks: { snare: at(s), kick: FOUR } }; }) },

    { id: 'six-eight', title: 'Reading in 6/8', short: '6/8 reading', tech: 'pulse', tempo: 60,
      about: 'Two big beats in a bar, each with three eighth notes. Count “1 & a 2 & a”.',
      stays: 'Bass drum on the two big beats.', changes: 'The snare rhythm.',
      goal: 'You feel two beats, not six.', keep: [{ lanes: ['kick'], at: [0, 6] }],
      versions: [['Two dotted quarters', 'x-----x-----'], ['All six eighths', 'x-x-x-x-x-x-'], ['Quarter, eighth', 'x---x-x---x-'], ['Eighth, quarter', 'x-x---x-x---'], ['Three eighths, then hold', 'x-x-x-x-----'], ['Hold, then three eighths', 'x-----x-x-x-'],
        ['Leave out the “&”, then the “a”', 'x---x-x-x---'], ['Two sixteenths on 1', 'xxx-x-x-x-x-'], ['Two sixteenths on the “a”', 'x-x-xxx-x-xx'], ['Dotted eighth lilt', 'x--xx-x--xx-'], ['Sixteenths, then hold', 'xxxxxxx-----'], ['Only the “&” and “a”', '--x-x---x-x-']]
        .map(function (v) { return { meter: '6/8', desc: v[0], tracks: { snare: v[1], kick: 'x-----x-----' } }; }) },

    { id: 'singles', title: 'Single strokes: slow to fast', short: 'Single strokes', tech: 'hands', tempo: 66,
      about: 'The hands take turns. The click stays put while the notes get closer together.',
      stays: 'R L R L, never two in a row.', changes: 'How many strokes fit in a beat, and how long each burst lasts.',
      goal: 'Right and left sound like one hand.', keep: [],
      versions: [['Two to a beat', EIGHTHS], ['Three to a beat', times('x', 12), split(3)], ['Four to a beat', times('x', 16)], ['Six to a beat', times('x', 24), split(6)], ['Two, then four', times('x-x-xxxx', 2)], ['Three, then four', times('xxxxxxx', 2), { hands: [3, 4, 3, 4] }],
        ['Four, then six', times('xxxxxxxxxx', 2), { hands: [4, 6, 4, 6] }], ['Bursts of three', times('xxX-', 4)], ['Bursts of five', times('xxxxX---', 2)], ['Bursts of seven', times('xxxxxxX-', 2)], ['Bursts of nine', 'xxxxxxxxX-------'], ['Two, three, four, six', 'x-x-' + times('x', 13), { hands: [4, 3, 4, 6] }]]
        .map(function (v) { return Object.assign({ desc: v[0], sticking: deal(v[1], 'RL'), tracks: { snare: v[1] } }, v[2] ? { splits: v[2] } : {}); }) },

    { id: 'doubles', title: 'Double strokes that shift', short: 'Double strokes', tech: 'hands', tempo: 66,
      about: 'Start each pair in a new place and the same doubles feel new.',
      stays: 'Pairs in each hand: R R L L.', changes: 'Where the pair starts, which stroke is loud, and the speed.',
      goal: 'The second note of a pair is as strong as the first.', keep: [],
      versions: [['Doubles from beat 1', 'RRLL'], ['Doubles start one note later', 'RLLR'], ['Left hand leads', 'LLRR'], ['Left leads, one note later', 'LRRL'], ['Accent the first of each pair', 'RRLL', 'Xx'], ['Accent the second of each pair', 'RRLL', 'xX'],
        ['Singles, then doubles', 'RLRLRRLL'], ['A new start on every beat', 'RRLLRLLRLLRRLRRL'], ['Doubles in triplets', 'RRLL', 'Xxx', 3], ['Triplets, shifted', 'RLLR', 'Xxx', 3], ['Six to a beat', 'RRLL', 'Xxxxxx', 6], ['Triplets, then sixteenths', 'RRLL', 'x', [3, 4, 3, 4]]]
        .map(function (v) {
          var hands = Array.isArray(v[3]) ? v[3] : [v[3] || 4, v[3] || 4, v[3] || 4, v[3] || 4], n = hands[0] + hands[1] + hands[2] + hands[3];
          return Object.assign({ desc: v[0], sticking: times(v[1], 24).slice(0, n), tracks: { snare: times(v[2] || 'x', 24).slice(0, n) } }, v[3] ? { splits: { hands: hands } } : {});
        }) },

    { id: 'stickings', title: 'Sticking patterns', short: 'Stickings', tech: 'hands', tempo: 72,
      about: 'All sixteenth notes or triplets. Only the order of the hands is new.',
      stays: 'Even notes, with an accent at the start of each group.', changes: 'The sticking.',
      goal: 'A listener who can’t see your hands can’t tell the patterns apart.', keep: [],
      versions: [['Single paradiddle', 'RLRRLRLL'], ['Paradiddle, turned once', 'RLLRLRRL'], ['Paradiddle, turned twice', 'RRLRLLRL'], ['Paradiddle, turned three times', 'RLRLLRLR'], ['Threes and ones', 'RRRLLLLR'], ['Ones and threes', 'RLLLLRRR'],
        ['Three and a shift', 'RLRLRLRR'], ['Right, left, left', 'RLL', 3], ['Right, right, left', 'RRL', 3], ['Triplet doubles and a single', 'RLRRLL', 3], ['Double paradiddle', 'RLRLRRLRLRLL', 3], ['Paradiddle-diddle, six to a beat', 'RLRRLL', 6]]
        .map(function (v) {
          var n = v[2] || 4;
          return Object.assign({ desc: v[0], sticking: times(v[1], 12).slice(0, 4 * n), tracks: { snare: times('X' + times('x', n - 1), 4) } }, v[2] ? { splits: split(n) } : {});
        }) },

    { id: 'left-hand', title: 'Left-hand control', short: 'Left hand', tech: 'pulse', tempo: 80,
      about: 'Your left hand (or your weaker one) gets the hard part.',
      stays: 'Right hand on eighth notes, bass drum on 1 and 3.', changes: 'The left hand on the snare.',
      goal: 'The left hand is as clear as the right.', keep: [{ lanes: ['hat'], at: ALL }, { lanes: ['kick'], at: [0, 8] }],
      versions: [[4, 12], [0, 4, 8, 12], [2, 6, 10, 14], [4, 6, 12, 14], [2, 4, 10, 12], [0, 6, 12], [3, 7, 11, 15], [1, 5, 9, 13], [4, 7, 12, 15], [4, 5, 12, 13], [3, 4, 11, 12], [1, 3, 5, 7, 9, 11, 13, 15]]
        .map(function (s) { return { desc: 'Left hand: ' + say(s), tracks: { hat: EIGHTHS, snare: at(s), kick: at([0, 8]) } }; }) },

    { id: 'accents', title: 'Accent studies', short: 'Accents', tech: 'accent', tempo: 76,
      about: 'Accents make a melody out of one drum.',
      stays: 'Sixteenth notes, R L R L.', changes: 'Which notes are loud.',
      goal: 'The quiet notes are quiet enough to make the loud ones jump out.', keep: [],
      versions: ['Xxxx', 'xxXx', 'xXxx', 'xxxX', 'XxXx', 'XxxX', 'xXXx', 'XXxx', 'XxxXxxXx', 'XxxxxxXx', 'XxxXxxXxxXxxXxxx', 'XxxxxXxxxxXxxxxx']
        .map(function (a) { var s = times(a, 16 / a.length); return { desc: 'Loud: ' + say(s.split('').map(function (c, i) { return c === 'X' ? i : -1; }).filter(function (i) { return i >= 0; })), sticking: times('RL', 8), tracks: { snare: s } }; }) },

    { id: 'rolls', title: 'Reading rolls', short: 'Rolls', tech: 'hands', tempo: 72,
      about: 'A roll is named for its number of strokes: doubles, then a single or two to finish.',
      stays: 'Double strokes, ending on an accent.', changes: 'The length of the roll.',
      goal: 'The roll is smooth and the last note is clean.', keep: [],
      versions: [['Five-stroke roll', 'xxxxX---', 'RRLLR'], ['Six-stroke roll', 'XxxxxX--', 'RLLRRL'], ['Seven-stroke roll', 'xxxxxxX-', 'RRLLRRL'], ['Nine-stroke roll', 'xxxxxxxxX-------', 'RRLLRRLLR'], ['Ten-stroke roll', 'xxxxxxxxXX------', 'RRLLRRLLRL'], ['Eleven-stroke roll', 'xxxxxxxxxxX-----', 'RRLLRRLLRRL'],
        ['Thirteen-stroke roll', 'xxxxxxxxxxxxX---', 'RRLLRRLLRRLLR'], ['Fifteen-stroke roll', 'xxxxxxxxxxxxxxX-', 'RRLLRRLLRRLLRRL'], ['Five-stroke, ending on the “&”', '--xxxxX-', 'RRLLR'], ['Long roll in sixteenths', times('x', 16), 'RRLL'], ['Long roll in triplets', times('x', 12), 'RRLL', 3], ['Long roll, six to a beat', times('x', 24), 'RRLL', 6]]
        .map(function (v) {
          var n = 4 * (v[3] || 4), s = times(v[1], n / v[1].length), order = v[2];
          // An odd roll ends on the hand that began it, so the second one starts with the other.
          if (v[1].length === 8 && order.length % 2 && order.charAt(0) === order.slice(-1)) order += order.replace(/[RL]/g, function (h) { return h === 'R' ? 'L' : 'R'; });
          return Object.assign({ desc: v[0], sticking: deal(s, order), tracks: { snare: s } }, v[3] ? { splits: split(v[3]) } : {});
        }) },

    { id: 'turning', title: 'One rhythm, turned around the bar', short: 'Turned rhythms', tech: 'offbeat', tempo: 76,
      about: 'Slide a rhythm later by one sixteenth note and it becomes a new rhythm.',
      stays: 'Bass drum on every beat.', changes: 'The first eight turn 3 + 3 + 2 one step at a time. The last four repeat every 3, 5, 6 or 7 sixteenths.',
      goal: 'You can stop on any line and still know where beat 1 is.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      versions: [0, 1, 2, 3, 4, 5, 6, 7].map(function (r) {
        var s = 'x--x--x-', turned = s.slice(8 - r) + s.slice(0, 8 - r);
        return { desc: r ? 'Moved ' + r + (r === 1 ? ' sixteenth' : ' sixteenths') + ' later' : 'Where it starts: 3 + 3 + 2', tracks: { snare: times(turned, 2), kick: FOUR } };
      }).concat([3, 5, 6, 7].map(function (g) {
        return { desc: 'Every ' + g + ' sixteenths, then start again on 1', tracks: { snare: at([0, g, 2 * g, 3 * g, 4 * g, 5 * g]), kick: FOUR } };
      })) },

    { id: 'thirty-seconds', title: '32nd notes', short: '32nd notes', tech: 'hands', tempo: 56,
      about: 'Eight notes in one beat, written with three beams. They are just sixteenths, doubled.',
      stays: 'The beat. Count “1 e & a” and play two notes on each.', changes: 'Where the 32nd notes fall, and how the hands share them.',
      goal: 'The fast notes fit inside the beat and the next number is on time.', keep: [],
      versions: [['On beat 4', times('x', 20), [4, 4, 4, 8], 'RL'], ['On beat 1, then sixteenths', times('x', 20), [8, 4, 4, 4], 'RL'], ['Eighths, then 32nds', times('x-x-xxxxxxxx', 2), [4, 8, 4, 8], 'RL'], ['Quarter, then double strokes', times('x---xxxxxxxx', 2), [4, 8, 4, 8], 'RRLL'],
        ['A whole bar of 2/4, single strokes', times('x', 16), [8, 8], 'RL'], ['A whole bar of 2/4, double strokes', times('x', 16), [8, 8], 'RRLL'], ['Four fast, then an eighth', times('xxxxx---', 2), [8, 8], 'RLRLR'], ['An eighth, then four fast', times('x---xxxx', 2), [8, 8], 'RRLRL'],
        ['Five-stroke rolls in 32nds', times('xxxxX---', 2), [8, 8], 'RRLLRLLRRL'], ['Nine-stroke rolls in 32nds', times('xxxxxxxxX---', 2), [8, 4, 8, 4], 'RRLLRRLLR']]
        .map(function (v) { return Object.assign({ desc: v[0], splits: { hands: v[2] }, sticking: deal(v[1], v[3]), tracks: { snare: v[1] } }, v[2].length === 2 ? { meter: '2/4' } : {}); })
        .concat([
          { desc: 'A 32nd-note fill on beat 4', splits: { hands: [4, 4, 4, 8] }, tracks: { hat: 'x-x-x-x-x-x---------', snare: '----X-------xxxxxxxx', kick: at([0, 8]) } },
          { desc: 'Four fast hi-hat notes before beat 1', splits: { hands: [4, 4, 4, 8] }, tracks: { hat: 'x-x-x-x-x-x-x---xxxx', snare: '----X-------X-------', kick: at([0, 8]) } }
        ]) },

    { id: 'quarter-triplets', title: 'Quarter-note triplets', short: 'Quarter triplets', tech: 'pulse', tempo: 80,
      about: 'Three even notes stretched over two beats. Count “1 trip let 2 trip let” and play every other one.',
      stays: 'A steady count of four.', changes: 'What comes before or after the triplet, and which limb plays it.',
      goal: 'All three notes are the same length, and the third is not rushed.', keep: [],
      versions: [
        ['Eighth triplets: hear every other note', 'XxXxXxXxXxXx', [3, 3, 3, 3], 'RL'], ['Now play only the loud ones', 'x-x-x-x-x-x-', [3, 3, 3, 3], 'RL'], ['Right hand only', 'x-x-x-x-x-x-', [3, 3, 3, 3], 'R'], ['Quarter triplet, then quarters', 'x-x-x-x---x---', [3, 3, 4, 4], 'RL'],
        ['Quarters, then a quarter triplet', 'x---x---x-x-x-', [4, 4, 3, 3], 'RL'], ['Quarter triplet, then eighths', 'x-x-x-x-x-x-x-', [3, 3, 4, 4], 'RL'], ['Eighths, then a quarter triplet', 'x-x-x-x-x-x-x-', [4, 4, 3, 3], 'RL'], ['Quarter triplet, then sixteenths', 'x-x-x-xxxxxxxx', [3, 3, 4, 4], 'RL'],
        ['Eighth triplets, then quarter triplet', 'xxxxxxx-x-x-', [3, 3, 3, 3], 'RL']
      ].map(function (v) { return { desc: v[0], splits: { hands: v[2] }, sticking: deal(v[1], v[3]), tracks: { snare: v[1], kick: FOUR } }; }).concat([
        { desc: 'Around the drums, kick on every beat', splits: split(3), tracks: { snare: 'x-----x-----', tomHi: '--x-----x---', tomLo: '----x-----x-', kick: FOUR } },
        { desc: 'The foot plays it under quarter notes', splits: { feet: [3, 3, 3, 3] }, tracks: { hat: FOUR, kick: 'x-x-x-x-x-x-' } },
        { desc: 'A groove that ends with it in the kick', splits: { feet: [4, 4, 3, 3] }, tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: 'x-------x-x-x-' } }
      ]) },

    { id: 'dotted', title: 'Dotted notes', short: 'Dotted notes', tech: 'pulse', tempo: 76,
      about: 'A dot adds half of the note’s length. A quarter is two eighths, so a dotted quarter is three.',
      stays: 'Bass drum on every beat.', changes: 'The dotted notes in the snare, and what fills the rest of the beat.',
      goal: 'You keep counting through the long notes.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      versions: [['Dotted quarter, eighth', '4. 8 4. 8'], ['Eighth, dotted quarter', '8 4. 8 4.'], ['Dotted half, quarter', '2. 4'], ['Quarter, dotted half', '4 2.'], ['Dotted eighth, sixteenth', '8. 16 8. 16 8. 16 8. 16'], ['Sixteenth, dotted eighth', '16 8. 16 8. 16 8. 16 8.'],
        ['Dotted quarter, eighth, half', '4. 8 2'], ['Half, dotted quarter, eighth', '2 4. 8'], ['Two dotted quarters and a quarter', '4. 4. 4'], ['The same rhythm, twice as fast', '8. 8. 8 8. 8. 8'], ['Dotted quarter, two sixteenths', '4. 16 16 4. 16 16'], ['Three kinds in one bar', '4. 8 8. 16 4']].map(written) },

    { id: 'rests', title: 'Counting rests', short: 'Rests', tech: 'space', tempo: 76,
      about: 'Every note has a rest that lasts just as long. A rest is counted, not skipped.',
      stays: 'Bass drum on every beat.', changes: 'Which rest is written, and where the silence falls.',
      goal: 'You say every number out loud, even when your hands are still.', keep: [{ lanes: ['kick'], at: [0, 4, 8, 12] }],
      versions: [['Quarter rests on 2 and 4', '4 r4 4 r4'], ['Quarter rests on 1 and 3', 'r4 4 r4 4'], ['Half rest at the end', '2 r2'], ['Half rest at the start', 'r2 4 4'], ['Two quarter rests in the middle', '4 r4 r4 4'], ['Whole rest: the hands wait four beats', 'r1'],
        ['Eighth rests on every “&”', '8 r8 8 r8 8 r8 8 r8'], ['Eighth rests on every number', 'r8 8 r8 8 r8 8 r8 8'], ['Sixteenth rest on every number', times('r16 16 16 16 ', 4)], ['Sixteenth rest on every “a”', times('16 16 16 r16 ', 4)], ['Dotted eighth rests: only the “a”', times('r8. 16 ', 4)], ['Four kinds of rest', 'r4 r8 8 r16 16 8 r8. 16']].map(written) },

    { id: 'dynamics', title: 'Dynamic marks', short: 'Dynamics', tech: 'accent', tempo: 76,
      about: 'Letters say how loud: pp, p, mp, mf, f, ff, from very soft to very loud. A wedge says get louder or softer.',
      stays: 'The tempo. Loud is not faster and soft is not slower.', changes: 'The volume, by changing how high the sticks start.',
      goal: 'A listener could write the signs back in for you.', keep: [],
      versions: [['Soft all the way: p, piano', EIGHTHS, '0=p'], ['Loud all the way: f, forte', EIGHTHS, '0=f'], ['Medium loud: mf, mezzo-forte', EIGHTHS, '0=mf'], ['Soft half, loud half', EIGHTHS, '0=p 2=f'], ['Loud half, soft half', EIGHTHS, '0=f 2=p'], ['One sign for each beat', times('x', 16), '0=p 1=mp 2=mf 3=f'],
        ['Crescendo: get louder', times('x', 16), '0=p 0.6-3< 3=f'], ['Diminuendo: get softer', times('x', 16), '0=f 0.6-3> 3=p'], ['Louder, then softer', times('x', 16), '0=p 0.6-2< 2=f 2.6-3.5> 3.5=p'], ['From the softest to the loudest', times('x', 16), '0=pp 0.8-3< 3=ff']]
        .map(function (v) { return { desc: v[0], dynamics: v[2], sticking: deal(v[1], 'RL'), tracks: { snare: v[1] } }; }).concat([
          { desc: 'A whole groove played softly', dynamics: '0=p', tracks: { hat: EIGHTHS, snare: '----x-------x---', kick: at([0, 8, 10]) } },
          { desc: 'A whole groove that grows', dynamics: '0=mp 0.8-3.5< 3.5=f', tracks: { hat: EIGHTHS, snare: '----x-------x---', kick: at([0, 8, 10]) } }
        ]) },

    { id: 'fingers', title: 'Finger control', short: 'Finger control', tech: 'hands', tempo: 72,
      about: 'Hold the stick at the fulcrum and let the back fingers push it, with a quiet wrist. Play softly on a pad.',
      stays: 'Low, even strokes from the fingers.', changes: 'How many strokes one hand plays before it rests or trades.',
      goal: 'Your wrist and forearm stay loose. Stop and shake out if they tighten.', keep: [],
      versions: [['Right hand, eighth notes', EIGHTHS, 'R'], ['Left hand, eighth notes', EIGHTHS, 'L'], ['Four each', EIGHTHS, 'RRRRLLLL'], ['Three fast, then rest: right', times('xxx-', 4), 'R'], ['Three fast, then rest: left', times('xxx-', 4), 'L'], ['Four fast, then a beat to relax', times('xxxxx---', 2), 'RRRRRLLLLL'],
        ['Triplets, three each', times('x', 12), 'RRRLLL', 3], ['Four sixteenths each', times('x', 16), 'RRRRLLLL'], ['Wrist on the loud note, fingers after it', times('Xxxx', 4), 'RRRRLLLL'], ['Eight sixteenths each', times('x', 16), 'RRRRRRRRLLLLLLLL'], ['Sixteenth-note bursts, one hand', times('x-xxx-x-', 2), 'RRRRRLLLLL'], ['Six to a beat, six each', times('x', 24), 'RRRRRRLLLLLL', 6]]
        .map(function (v) { return Object.assign({ desc: v[0], sticking: deal(v[1], v[2]), tracks: { snare: v[1] } }, v[3] ? { splits: split(v[3]) } : {}); }) },

    { id: 'drags', title: 'Drag studies', short: 'Drags', tech: 'ghost', tempo: 60,
      about: 'A drag is two soft bounces from one hand just before a full stroke from the other.',
      stays: 'The two small notes are quiet and come before the beat.', changes: 'How often the drag comes, and what is played around it.',
      goal: 'You hear one main note with a soft “ru” leading into it.', keep: [],
      versions: [['Hands take turns', 'x---x---x---x---', 'RLRL', [0, 4, 8, 12]], ['Right hand leads every time', 'x---x---x---x---', 'R', [0, 4, 8, 12]], ['Left hand leads every time', 'x---x---x---x---', 'L', [0, 4, 8, 12]], ['Drag, tap', EIGHTHS, 'RLLRRLLR', [0, 4, 8, 12]], ['Drag, then three taps', EIGHTHS, 'RL', [0, 8]], ['Three taps, then a drag', EIGHTHS, 'RL', [6, 14]],
        ['Two drags and an accent', 'x-x-X---x-x-X---', 'RRLLLR', [0, 2, 8, 10]], ['Drag, sixteenth, eighth', times('x-xx', 4), 'RLRLRL', [0, 4, 8, 12]], ['Drag into a triplet', 'xxxX--xxxX--', 'RLRLLRLR', [0, 6], 3]]
        .map(function (v) { return graced({ desc: v[0], sticking: deal(v[1], v[2]), tracks: { snare: v[1] } }, v[3], 2, v[4]); }).concat([
          graced({ desc: 'A drag into each backbeat', tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: at([0, 8]) } }, [4, 12], 2),
          graced({ desc: 'A drag into beat 4 only', tracks: { hat: EIGHTHS, snare: BACKBEAT, kick: at([0, 6, 8]) } }, [12], 2),
          graced({ desc: 'Half-time groove with a drag into 3', tracks: { hat: EIGHTHS, snare: '--------X-------', kick: at([0, 6, 14]) } }, [8], 2)
        ]) },

    { id: 'hat-foot', title: 'Hi-hat foot independence', short: 'Hi-hat foot', tech: 'pulse', tempo: 80,
      about: 'Press the hi-hat pedal for a short “chick”. It is written as an X below the staff.',
      stays: 'The hi-hat foot, once it starts.', changes: 'The foot’s pattern, then what the other limbs play over it.',
      goal: 'The chick is as steady as a click track.', keep: [],
      versions: [['Foot on 2 and 4, ride in quarters', { ride: FOUR, pedal: at([4, 12]) }], ['Foot on every beat, ride in eighths', { ride: EIGHTHS, pedal: FOUR }], ['Foot on every “&”', { ride: FOUR, pedal: at([2, 6, 10, 14]) }], ['Foot in eighth notes', { ride: FOUR, pedal: EIGHTHS }],
        ['The feet take turns', { ride: EIGHTHS, kick: at([0, 8]), pedal: at([4, 12]) }], ['Rock beat on the ride, foot on 2 and 4', { ride: EIGHTHS, snare: BACKBEAT, kick: at([0, 8]), pedal: at([4, 12]) }], ['Same beat, foot on every beat', { ride: EIGHTHS, snare: BACKBEAT, kick: at([0, 8, 10]), pedal: FOUR }], ['Same beat, foot on every “&”', { ride: EIGHTHS, snare: BACKBEAT, kick: at([0, 8]), pedal: at([2, 6, 10, 14]) }],
        ['Jazz ride with the foot on 2 and 4', { ride: RIDE, pedal: at([4, 12]) }, true], ['Jazz ride with snare on the “&”s of 2 and 4', { ride: RIDE, snare: at([6, 14]), pedal: at([4, 12]) }, true], ['Bossa nova feet', { ride: EIGHTHS, kick: at([0, 6, 8, 14]), pedal: at([4, 12]) }], ['Samba feet', { ride: EIGHTHS, kick: at([0, 3, 4, 7, 8, 11, 12, 15]), pedal: at([2, 6, 10, 14]) }]]
        .map(function (v) { return Object.assign({ desc: v[0], tracks: v[1] }, v[2] ? { swing: true } : {}); }) },

    { id: 'double-bass-1', title: 'Double bass: beginner', short: 'Double bass 1', tech: 'kick', tempo: 80,
      about: 'Two pedals, one bass drum sound. The letters show the feet: R is your main pedal and L is the other one.',
      stays: 'Both feet play at the same volume.', changes: 'Quarter and eighth notes: which foot leads, then what the hands add.',
      goal: 'With your eyes shut, you can’t tell which foot is playing.', keep: [],
      versions: [['Quarter notes, feet take turns', FOUR, 'RL'], ['Left foot alone', FOUR, 'L'], ['Eighth notes, right foot leads', EIGHTHS, 'RL'], ['Eighth notes, left foot leads', EIGHTHS, 'LR'], ['Two each', EIGHTHS, 'RRLL'], ['Eighths for two beats, then quarters', 'x-x-x-x-x---x---', 'RL'],
        ['Eighths with a backbeat', EIGHTHS, 'RL', 1], ['Add the ride in quarters', EIGHTHS, 'RL', 2], ['Ride and feet both in eighths', EIGHTHS, 'RL', 3], ['Left foot leads the groove', EIGHTHS, 'LR', 3], ['Pairs on 1 and 3', 'x-x-----x-x-----', 'RL', 3], ['First sixteenths, on beat 4', 'x---x---x---xxxx', 'RLRRLRL', 2]].map(twoPedals) },

    { id: 'double-bass-2', title: 'Double bass: intermediate', short: 'Double bass 2', tech: 'kick', tempo: 72,
      about: 'Sixteenth notes in the feet. The right foot plays the numbers and “&”s, the left foot fills in “e” and “a”.',
      stays: 'Snare on 2 and 4 once the hands join in.', changes: 'How long each burst is and where it starts.',
      goal: 'The hands sound relaxed while the feet are busy.', keep: [],
      versions: [['Feet alone: every sixteenth', times('x', 16), 'RL'], ['One beat on, one beat of eighths', times('xxxxx-x-', 2)], ['Sixteenths on 1 and 3', times('xxxx----', 2), null, 3], ['Sixteenths on 2 and 4', times('x---xxxx', 2), null, 3], ['Bursts of three', times('xxx-', 4), null, 3], ['Gallop', times('x-xx', 4), null, 3],
        ['Bursts of five', times('xxxxx---', 2), null, 3], ['Into the beat: “& a”', times('x-----xx', 2), null, 3], ['Two beats of sixteenths, two of eighths', 'xxxxxxxxx-x-x-x-', null, 3], ['Broken pattern', 'x-xxx-xxx-xxxxxx', null, 3], ['Every sixteenth, ride in quarters', times('x', 16), null, 2], ['Every sixteenth, ride in eighths', times('x', 16), null, 3]].map(twoPedals) },

    { id: 'double-bass-3', title: 'Double bass: advanced', short: 'Double bass 3', tech: 'kick', tempo: 66,
      about: 'Triplets, sextuplets and 32nd notes, with the feet still taking turns.',
      stays: 'The click, and an even sound from both feet.', changes: 'How the feet cut up the beat, and how the hands line up with them.',
      goal: 'You could stop the feet and the hands would not notice.', keep: [],
      versions: [['Triplets, feet alone', times('x', 12), 'RL', 0, [3, 3, 3, 3]], ['Triplets with ride and backbeat', times('x', 12), 'RL', 2, [3, 3, 3, 3]], ['Sixteenths, then triplets', times('x', 14), 'RL', 2, [4, 4, 3, 3]], ['Sextuplet on beat 4', 'x---x---x---xxxxxx', 'RLRRLRLRL', 2, [4, 4, 4, 6]], ['Sextuplets on 2 and 4', times('x-x-xxxxxx', 2), 'RL', 2, [4, 6, 4, 6]], ['Sextuplets all the way', times('x', 24), 'RL', 2, [6, 6, 6, 6]],
        ['Half-time: snare on 3', times('x', 16), 'RL', 4], ['Pairs that shift: two on, one off', 'xx-xx-xx-xx-xx-x', 'RL', 3], ['Paradiddles in the feet', times('x', 16), 'RLRRLRLL', 2], ['Double strokes in the feet', times('x', 16), 'RRLL', 2], ['32nd notes on beat 4', 'x-x-x-x-x-x-xxxxxxxx', 'RL', 2, [4, 4, 4, 8]], ['Crash every three sixteenths', times('x', 16), 'RL', 5]].map(twoPedals) }
  ];

  // Shelves for the picker, in the order the pages are numbered on paper.
  var GROUPS = [
    { label: 'Exercises: on the kit', ids: ['rock-coordination', 'rock-breaks', 'jazz-snare', 'jazz-both', 'disco', 'latin'] },
    { label: 'Exercises: reading and rhythm', ids: ['cadences', 'syncopation', 'six-eight', 'turning', 'dotted', 'rests', 'quarter-triplets', 'thirty-seconds', 'dynamics'] },
    { label: 'Exercises: hands', ids: ['singles', 'doubles', 'stickings', 'left-hand', 'accents', 'rolls', 'fingers', 'drags'] },
    { label: 'Exercises: feet', ids: ['hat-foot', 'double-bass-1', 'double-bass-2', 'double-bass-3'] }
  ];

  var n = 0;
  PAGES.forEach(function (page) {
    page.drills = true;
    page.versions = page.versions.map(function (v) { n++; return Object.assign({ n: n, name: 'Exercise ' + n, tempo: page.tempo, tech: page.tech }, v); });
  });
  return { PAGES: PAGES, GROUPS: GROUPS, COUNT: n };
}));

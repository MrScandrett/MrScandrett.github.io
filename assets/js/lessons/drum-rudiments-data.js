/* drum-rudiments-data.js: the 40 International Drum Rudiments as four printable, playable pages (no DOM).
 *
 * Names, order and numbers are the Percussive Arts Society's list (1984). Each is written out here as one bar in the grid
 * RhythmEngine draws, checked against its published sticking; speeds and barring are ours. Same page shape as
 * drum-drills-data.js, so groove-families.js picks, plays and prints them.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DrumRudiments = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* [name, snare, hands, how each beat is cut, { cell: small notes }, more]
     The small notes are always played by the hand that isn't playing the main note: 1 is a flam, 2 a drag. */
  var THREES = [3, 3, 3, 3], SIXES = [6, 6, 6, 6];
  function flams() { return grace(1, arguments); }
  function drags() { return grace(2, arguments); }
  function grace(n, cells) { var out = {}; Array.prototype.forEach.call(cells, function (c) { out[c] = n; }); return out; }

  var PAGES = [
    { id: 'rudiments-rolls', title: 'Rudiments 1–10: rolls', short: 'Rolls (1–10)', tempo: 66, tech: 'hands',
      about: 'A roll makes many short strokes sound like one long note.',
      stays: 'Even strokes from both hands.', changes: 'How many strokes each hand takes, and how long the roll lasts.',
      goal: 'You can start it slowly, speed up, and slow down again without a bump.',
      list: [
        ['Single stroke roll', 'xxxxxxxxxxxxxxxx', 'RLRLRLRLRLRLRLRL'],
        ['Single stroke four', 'xxxx--xxxx--', 'RLRL--RLRL--', THREES],
        ['Single stroke seven', 'xxxxxxx---xxxxxxx---', 'RLRLRLR---LRLRLRL---', [6, 4, 6, 4]],
        ['Multiple bounce roll', 'x-x-x-x-x-x-x-x-', 'R-L-R-L-R-L-R-L-', null, null, { buzz: true }],
        ['Triple stroke roll', 'xxxxxxxxxxxx', 'RRRLLLRRRLLL', THREES],
        ['Double stroke open roll', 'xxxxxxxxxxxxxxxx', 'RRLLRRLLRRLLRRLL'],
        ['Five stroke roll', 'xxxxX---xxxxX---', 'RRLLR---LLRRL---'],
        ['Six stroke roll', 'XxxxxX--XxxxxX--', 'RLLRRL--RLLRRL--'],
        ['Seven stroke roll', 'xxxxxxX-xxxxxxX-', 'RRLLRRL-RRLLRRL-'],
        ['Nine stroke roll', 'xxxxxxxxX---', 'RRLLRRLLR---', [8, 4], null, { meter: '2/4' }]
      ] },
    { id: 'rudiments-diddles', title: 'Rudiments 11–19: rolls and diddles', short: 'Rolls and diddles (11–19)', tempo: 60, tech: 'accent',
      about: 'A diddle is two strokes from one hand at the speed of the notes around it.',
      stays: 'The two notes of a diddle match.', changes: 'How many diddles there are, and how many single strokes come between them.',
      goal: 'The accents stand out and everything between them is level.',
      list: [
        ['Ten stroke roll', 'xxxxxxxxXX--', 'RRLLRRLLRL--', [8, 4], null, { meter: '2/4' }],
        ['Eleven stroke roll', 'xxxxxxxxxxX-----', 'RRLLRRLLRRL-----'],
        ['Thirteen stroke roll', 'xxxxxxxxxxxxX---', 'RRLLRRLLRRLLR---'],
        ['Fifteen stroke roll', 'xxxxxxxxxxxxxxX-', 'RRLLRRLLRRLLRRL-'],
        ['Seventeen stroke roll', 'xxxxxxxxxxxxxxxxX---', 'RRLLRRLLRRLLRRLLR---', [8, 8, 4], null, { meter: '3/4' }],
        ['Single paradiddle', 'XxxxXxxxXxxxXxxx', 'RLRRLRLLRLRRLRLL'],
        ['Double paradiddle', 'XxxxxxXxxxxx', 'RLRLRRLRLRLL', THREES],
        ['Triple paradiddle', 'XxxxxxxxXxxxxxxx', 'RLRLRLRRLRLRLRLL'],
        ['Single paradiddle-diddle', 'XxxxxxXxxxxx', 'RLRRLLRLRRLL', THREES]
      ] },
    { id: 'rudiments-flams', title: 'Rudiments 20–30: flams', short: 'Flams (20–30)', tempo: 60, tech: 'accent',
      about: 'A flam is one soft stroke just before a full one, so the two sound like one thick note.',
      stays: 'The small note starts low, close to the pad.', changes: 'What comes after the flam, and which hand is next.',
      goal: 'Every flam sounds the same, whichever hand leads.',
      list: [
        ['Flam', 'x---x---x---x---', 'R---L---R---L---', null, flams(0, 4, 8, 12)],
        ['Flam accent', 'XxxXxxXxxXxx', 'RLRLRLRLRLRL', THREES, flams(0, 3, 6, 9)],
        ['Flam tap', 'x-x-x-x-x-x-x-x-', 'R-R-L-L-R-R-L-L-', null, flams(0, 4, 8, 12)],
        ['Flamacue', 'xXxxx---xXxxx---', 'RLRLR---LRLRL---', null, flams(0, 4, 8, 12)],
        ['Flam paradiddle', 'XxxxXxxxXxxxXxxx', 'RLRRLRLLRLRRLRLL', null, flams(0, 4, 8, 12)],
        ['Single flammed mill', 'XxxxXxxxXxxxXxxx', 'RRLRLLRLRRLRLLRL', null, flams(0, 4, 8, 12)],
        ['Flam paradiddle-diddle', 'XxxxxxXxxxxx', 'RLRRLLLRLLRR', THREES, flams(0, 6)],
        ['Pataflafla', 'XxxXXxxXXxxXXxxX', 'RLRLRLRLRLRLRLRL', null, flams(0, 3, 4, 7, 8, 11, 12, 15)],
        ['Swiss Army triplet', 'XxxXxxXxxXxx', 'RRLRRLRRLRRL', THREES, flams(0, 3, 6, 9)],
        ['Inverted flam tap', 'x-x-x-x-x-x-x-x-', 'R-L-L-R-R-L-L-R-', null, flams(0, 4, 8, 12)],
        ['Flam drag', 'X-xxx-X-xxx-X-xxx-X-xxx-', 'R-LLR-L-RRL-R-LLR-L-RRL-', SIXES, flams(0, 6, 12, 18)]
      ] },
    { id: 'rudiments-drags', title: 'Rudiments 31–40: drags', short: 'Drags (31–40)', tempo: 56, tech: 'ghost',
      about: 'A drag is two soft bounces from one hand just before a full stroke from the other.',
      stays: 'The drag is quiet and comes before the beat.', changes: 'How many drags there are, and the notes that follow.',
      goal: 'The main notes are perfectly in time, as if the drags were not there.',
      list: [
        ['Drag', 'x---x---x---x---', 'R---L---R---L---', null, drags(0, 4, 8, 12)],
        ['Single drag tap', 'x-X-x-X-x-X-x-X-', 'R-L-L-R-R-L-L-R-', null, drags(0, 4, 8, 12)],
        ['Double drag tap', 'x-x-X-x-x-X-', 'R-R-L-L-L-R-', null, drags(0, 2, 6, 8), { meter: '6/8' }],
        ['Lesson 25', 'xxX-xxX-xxX-xxX-', 'RLR-RLR-RLR-RLR-', null, drags(0, 4, 8, 12)],
        ['Single dragadiddle', 'Xxx-x-x-Xxx-x-x-', 'RRL-R-R-LLR-L-L-', [8, 8], null, { meter: '2/4' }],
        ['Drag paradiddle no. 1', 'X-xxxxX-xxxx', 'R-RLRRL-LRLL', null, drags(2, 8), { meter: '6/8' }],
        ['Drag paradiddle no. 2', 'X-x-xxxxX-x-xxxx', 'R-R-RLRRL-L-LRLL', null, drags(2, 4, 10, 12)],
        ['Single ratamacue', 'xxxX--xxxX--', 'RLRL--LRLR--', THREES, drags(0, 6)],
        ['Double ratamacue', 'x--xxxX--', 'R--RLRL--', [3, 3, 3], drags(0, 3), { meter: '3/4' }],
        ['Triple ratamacue', 'x--x--xxxX--', 'R--R--RLRL--', THREES, drags(0, 3, 6)]
      ] }
  ];
  // How it changes hands when the bar as written always starts with the same one.
  var SWAP = { 2: 1, 8: 1, 9: 1, 11: 1, 12: 1, 14: 1, 19: 1, 28: 1, 34: 1 }, NEXT = { 10: 1, 13: 1, 15: 1, 39: 1, 40: 1 };

  var n = 0;
  PAGES.forEach(function (page) {
    page.drills = true; page.rudiments = true; page.keep = [];
    page.versions = page.list.map(function (r) {
      n++;
      var v = { n: n, name: n + '. ' + r[0], short: r[0], tech: page.tech, tempo: page.tempo, tracks: { snare: r[1] }, sticking: r[2],
        desc: r[0] + (SWAP[n] ? '. Then lead with the left.' : NEXT[n] ? '. Next time, start with the left.' : '') };
      if (r[3]) v.splits = { hands: r[3] };
      if (r[4]) {
        v.grace = r[4]; v.graceStick = {};
        Object.keys(r[4]).forEach(function (c) { var small = r[2].charAt(+c) === 'R' ? 'l' : 'r'; v.graceStick[c] = r[4][c] === 2 ? small + small : small; });
      }
      return Object.assign(v, r[5] || {});
    });
    delete page.list;
  });
  return { PAGES: PAGES, COUNT: n };
}));

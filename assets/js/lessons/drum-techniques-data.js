/* drum-techniques-data.js: the written exercises for the twelve techniques in the drum lesson (#dr-technique-1 to -12).
 * DOM-free. The words are the article's own; this file only writes its Practice line in notation, so keep the two in step.
 *
 *   id 1 is TECHNIQUES[0]. Worksheets save a technique by that number: never reorder, only add at the end.
 *   Besides the usual pattern fields: `words` { hand cell: text } over a note, `heads` { lane: 'cross' | 'rim' | 'bell' }
 *   for a different way of striking, and `sweep` for a brush that never stops.
 */
(function (root) {
  'use strict';
  var four = function (bar) { return bar + bar + bar + bar; };
  var each = function (cells, text) { var o = {}; cells.forEach(function (c, i) { o[c] = Array.isArray(text) ? text[i % text.length] : text; }); return o; };
  var EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14], QUARTERS = [0, 4, 8, 12];
  var STROKES = each(EIGHTHS, ['Down', 'Tap', 'Tap', 'Up']);
  var DOWN_UP = 'X-x-x-x-X-x-x-x-', HAT = 'x-x-x-x-x-x-x-x-', BACK = '----x-------x---', QUARTER = 'x---x---x---x---';

  var TECHNIQUES = [
    { title: 'Four basic strokes', patterns: [
      { name: 'Right hand', tempo: 60, tracks: { snare: DOWN_UP }, sticking: four('R-R-'), words: STROKES },
      { name: 'Left hand', tempo: 60, tracks: { snare: DOWN_UP }, sticking: four('L-L-'), words: STROKES },
      { name: 'Change hands', tempo: 60, tracks: { snare: DOWN_UP }, sticking: 'R-R-R-R-L-L-L-L-', words: STROKES },
      { name: 'Full strokes', tempo: 60, tracks: { snare: QUARTER }, sticking: 'R---L---R---L---', words: each(QUARTERS, 'Full') }
    ] },
    { title: 'Bass-drum foot control', patterns: [
      { name: 'Quarter notes', tempo: 60, tracks: { kick: QUARTER }, tip: 'Four bars heel-down, then four bars heel-up.' },
      { name: 'Pairs', tempo: 60, tracks: { kick: 'x-x-----x-x-----' }, tip: 'Both notes of a pair at the same volume. Beats 2 and 4 stay empty.' }
    ] },
    { title: 'Hi-hat foot technique', patterns: [
      { name: 'Chicks on 2 and 4', tempo: 60, tracks: { snare: QUARTER, pedal: BACK }, tip: 'The X below the staff is your hi-hat foot. Tap the quarters with your hands.' },
      { name: 'Open and close', tempo: 60, tracks: { ohat: '--------------x-', pedal: 'x---------------' }, tip: 'The small circle means open. Close it with your foot exactly on the next 1.' }
    ] },
    { title: 'Cross-stick and rimshot', patterns: [
      { name: 'Normal snare', tempo: 60, tracks: { snare: BACK } },
      { name: 'Cross-stick', tempo: 60, tracks: { snare: BACK }, heads: { snare: 'cross' }, tip: 'An X on the snare’s space means cross-stick. The player uses an ordinary snare sound, so make the click yourself.' },
      { name: 'Rimshots', tempo: 60, tracks: { snare: 'x-------x-------' }, heads: { snare: 'rim' }, tip: 'A line through the note means rimshot. Start gently and leave space. The player uses an ordinary snare sound.' }
    ] },
    { title: 'Limb independence and balance', patterns: [
      { name: 'Hands', tempo: 60, tracks: { hat: HAT, snare: BACK } },
      { name: 'Add the kick', tempo: 60, tracks: { hat: HAT, snare: BACK, kick: 'x-------x-------' } },
      { name: 'One more kick', tempo: 60, tracks: { hat: HAT, snare: BACK, kick: 'x-------x-x-----' }, tip: 'The new note is on the & of 3.' },
      { name: 'Ride and hat foot', tempo: 60, tracks: { ride: HAT, snare: BACK, kick: 'x-------x-x-----', pedal: BACK } }
    ] },
    { title: 'Triplet control', patterns: [
      { name: 'Two, three, then four', tempo: 60, tracks: { snare: HAT + 'x'.repeat(28), pedal: QUARTER + QUARTER + QUARTER },
        splits: { hands: [4, 4, 4, 4, 3, 3, 3, 3, 4, 4, 4, 4] }, sticking: four('R-L-') + 'RL'.repeat(14), tip: 'The foot never changes. Only the number of hand notes in each beat does.' },
      { name: 'Shuffle', tempo: 60, tracks: { snare: four('x-x'), pedal: QUARTER }, splits: { hands: [3, 3, 3, 3] }, sticking: four('R-L'), tip: 'The first and third notes of each triplet.' }
    ] },
    { title: 'Rudiments around the kit', patterns: [
      { name: 'On the snare', tempo: 60, tracks: { snare: four('Xxxx') }, sticking: 'RLRRLRLLRLRRLRLL' },
      { name: 'Accents on a tom', tempo: 60, tracks: { tomHi: four('X---'), snare: four('-xxx') }, sticking: 'RLRRLRLLRLRRLRLL' },
      { name: 'Hi-hat and snare', tempo: 60, tracks: { hat: 'x-xx-x--x-xx-x--', snare: '-x--x-xx-x--x-xx' }, sticking: 'RLRRLRLLRLRRLRLL', tip: 'Right hand on the closed hi-hat, left hand on the snare.' }
    ] },
    { title: 'Roll development', patterns: [
      { name: 'Doubles', tempo: 60, tracks: { snare: 'x'.repeat(16) }, sticking: four('RRLL') },
      { name: 'Seven strokes', tempo: 60, tracks: { snare: 'xxxxxxx-xxxxxxx-' }, sticking: 'RRLLRRL-LLRRLLR-' },
      { name: 'Nine strokes', tempo: 60, tracks: { snare: 'xxxxxxxxx-------xxxxxxxxx-------' }, sticking: 'RRLLRRLLR-------LLRRLLRRL-------' },
      { name: 'Buzzes', tempo: 60, buzz: true, tracks: { snare: QUARTER }, sticking: 'R---L---R---L---', tip: 'The z on the stem means let the stick buzz.' }
    ] },
    { title: 'Cymbal articulation', patterns: [
      { name: 'Ride bow', tempo: 60, tracks: { ride: QUARTER }, words: { 0: 'Bow' } },
      { name: 'Ride bell', tempo: 60, tracks: { ride: QUARTER }, heads: { ride: 'bell' }, words: { 0: 'Bell' }, tip: 'A diamond means the bell. The player uses the ordinary ride sound.' },
      { name: 'Hat: tip, then shoulder', tempo: 60, tracks: { hat: QUARTER + QUARTER }, words: { 0: 'Tip', 16: 'Shoulder' }, tip: 'Same drum, same notes: only the part of the stick changes, so listen for it on a real hi-hat.' },
      { name: 'Groove, then crash', tempo: 60, tracks: { hat: HAT, snare: BACK, kick: 'x-------x-------x---------------', crash: '----------------x---------------' }, tip: 'One crash on 1, then let it ring.' }
    ] },
    { title: 'Brush technique', patterns: [
      { name: 'Tap quarters', tempo: 60, sweep: 'Left hand sweeps', tracks: { snare: QUARTER }, sticking: 'R---R---R---R---', tip: 'The wavy line is the sweep: one unbroken swish. There is no single standard sign for it. The player only plays the taps.' },
      { name: 'Tap 2 and 4', tempo: 60, sweep: 'Left hand sweeps', tracks: { snare: BACK }, sticking: '----R-------R---', tip: 'Listen for the sweep underneath the taps.' },
      { name: 'Swap hands', tempo: 60, sweep: 'Right hand sweeps', tracks: { snare: QUARTER }, sticking: 'L---L---L---L---' }
    ] },
    { title: 'Finger control', patterns: [
      { name: 'Eight right', tempo: 60, tracks: { snare: HAT }, sticking: four('R-R-'), dynamics: '0=p' },
      { name: 'Eight left', tempo: 60, tracks: { snare: HAT }, sticking: four('L-L-'), dynamics: '0=p' },
      { name: 'Four sixteenths each', tempo: 60, tracks: { snare: 'x'.repeat(16) }, sticking: 'RRRRLLLLRRRRLLLL', dynamics: '0=p' }
    ] },
    { title: 'Double bass: two pedals', patterns: [
      { name: 'Quarters', tempo: 60, tracks: { kick: QUARTER }, footing: 'R---L---R---L---' },
      { name: 'Eighths', tempo: 60, tracks: { kick: HAT }, footing: four('R-L-') },
      { name: 'Left foot leads', tempo: 60, tracks: { kick: HAT }, footing: four('L-R-') },
      { name: 'Add the snare', tempo: 60, tracks: { snare: BACK, kick: HAT }, footing: four('R-L-'), tip: 'Only when the feet are steady.' }
    ] }
  ];
  root.DrumTechniques = { TECHNIQUES: TECHNIQUES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DrumTechniques;
})(typeof window !== 'undefined' ? window : globalThis);

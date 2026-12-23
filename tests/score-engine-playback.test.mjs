import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('../assets/js/music-notation.js');
const source = readFileSync(new URL('../assets/js/score-engine.js', import.meta.url), 'utf8');

function fixture(score, prepare) {
  const calls = [], killed = [];
  let context;
  class AudioContext {
    constructor() { this.currentTime = 0; context = this; }
    createGain() { return { gain: { value: 1 }, connect() {} }; }
    createDynamicsCompressor() { return { threshold: {}, ratio: {}, connect() {} }; }
  }
  const root = vm.createContext({
    MusicNotation: globalThis.MusicNotation, AudioContext,
    MusicSynth: { prepare, startVoice(c, out, instrument, midi, velocity, time, ended) {
      const voice = { instrument, midi, time, t: time, release(at) { this.releaseAt = at; }, kill(at) { killed.push(this); ended(this); } };
      calls.push(voice); return voice;
    } },
    setInterval() { return 1; }, clearInterval() {}, requestAnimationFrame() { return 1; }, cancelAnimationFrame() {}
  });
  vm.runInContext(source, root);
  const engine = root.ScoreEngine, model = engine.prepare({ id: 'test', tempo: 60, time: '4/4', ...score });
  engine.analyse(model);
  const player = new engine.Player(null, model);
  player.ui = { light() {}, cursor() {}, update() {} };
  return { player, model, engine, calls, killed, context: () => context };
}

test('resume restores a held voice while skipping completed notes', () => {
  const { player, calls, context } = fixture({ staves: [{ voices: [{ notes: 'C4/1' }, { notes: 'E4/4 r/4 G4/2' }] }] });
  player.pos = 1.5; player.play();
  assert.deepEqual(calls.map(v => v.midi), [60]);
  assert.equal(calls[0].time, .08);
  assert.equal(calls[0].releaseAt, undefined, 'the held note can still follow a speed change');
  context().currentTime = 2.4;
  player.schedule();
  assert.ok(Math.abs(calls[0].releaseAt - 2.58) < 1e-8);
});

test('a stalled scheduler drops expired attacks and retains sounding polyphony', () => {
  const { player, calls, context } = fixture({ staves: [{ voices: [{ notes: 'C4/1' }, { notes: 'E4/4 F4/4 G4/4 A4/4' }] }] });
  player.play(); calls.length = 0;
  context().currentTime = 2; player.schedule();
  assert.deepEqual(calls.map(v => v.midi), [67]);
  assert.equal(calls[0].time, 2.08);
});

test('dense scores bound audio voices and stop kills all retained voices', () => {
  const { player, calls, killed } = fixture({ staves: Array.from({ length: 40 }, () => ({ notes: '(C4 E4 G4 B4)/1' })) });
  player.play();
  assert.equal(calls.length, 160);
  assert.equal(player.voices.size, 128);
  assert.equal(killed.length, 32);
  player.stop();
  assert.equal(killed.length, 160);
  assert.equal(player.voices.size, 0);
});

test('a late seek in a large score skips completed history with its end index', () => {
  const bars = Array.from({ length: 2000 }, () => 'C4/1').join(' | ');
  const { player, calls } = fixture({ staves: [{ notes: bars }] });
  player.pos = 7997; player.play();
  assert.equal(player.next, 2000);
  assert.equal(calls.length, 1);
  player.pause();
  assert.equal(player.pos, 7997, 'pausing during pre-roll never moves the position backwards');
});

test('repeat mapping resolves performance boundaries after binary indexing', () => {
  const { engine, model } = fixture({ staves: [{ notes: ': C4/1 | D4/1 : | E4/1' }] });
  for (let i = 0; i < model.order.length; i++) {
    assert.equal(engine.writtenBeat(model, model.perfStart[i]), model.barStart[model.order[i]]);
    assert.equal(engine.writtenBeat(model, model.perfStart[i] + .5), model.barStart[model.order[i]] + .5);
  }
});


test('written saxophone parts schedule concert pitch with the requested instrument', () => {
  const {player,calls}=fixture({playbackTranspose:-9,instrument:'sax',staves:[{notes:'A5/1'}]});
  player.play();assert.equal(calls[0].midi,72);assert.equal(calls[0].instrument,'sax');player.stop();
});

test('Stop cancels a pending sample load without a delayed restart', async () => {
  let resolve;
  const {player,calls}=fixture({staves:[{notes:'C4/1'}]},()=>new Promise(r=>{resolve=r;}));
  const request=player.requestPlay();assert.equal(player.loading,true);assert.equal(calls.length,0);
  player.stop();resolve({loaded:1,failed:0});await request;
  assert.equal(player.playing,false);assert.equal(player.loading,false);assert.equal(calls.length,0);
});

test('sample preparation requests sounding pitches and the individual source instruments', async () => {
  let requests;
  const {player,calls}=fixture({playbackTranspose:-14,staves:[{instrument:'sax',notes:'C6/1'},{instrument:'cello',notes:'C4/1'}]},async(c,r)=>{requests=r;return {loaded:2,failed:0};});
  await player.requestPlay();assert.equal(requests[0].instrument,'sax');assert.equal(requests[0].pitches[0],70);
  assert.equal(requests[1].instrument,'cello');assert.equal(requests[1].pitches[0],46);
  assert.equal(calls.length,2);player.stop();
});

test('loop playback schedules the selected passage again after its end', () => {
  const { player, calls, context } = fixture({ staves: [{ notes: 'C4/1 | D4/1' }] });
  player.loop = true;
  player.range = { from: 4, to: 8 };
  player.play();
  context().currentTime = 4.1;
  player.schedule();
  assert.equal(player.playing, true);
  assert.deepEqual(calls.map(voice => voice.midi), [62, 62]);
  assert.equal(calls[1].time, 4.1);
  player.stop();
});

const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-6, message || `${actual} should be ${expected}`);

test('a loop is queued before its seam, keeps the beat, and lets the last note ring into it', () => {
  const { player, calls, killed, context } = fixture({ staves: [{ notes: 'C4/1 | D4/1 | E4/1' }] });
  player.loop = true; player.range = { from: 4, to: 8 };
  player.play();
  context().currentTime = 3.9; player.schedule();
  assert.deepEqual(calls.map(v => v.midi), [62, 62]);
  near(calls[1].time, 4.08);
  near(calls[0].releaseAt, 4.08);
  assert.equal(killed.length, 0, 'nothing is cut off at the seam');
  near(player.beatAt(3.9), 7.82, 'the cursor finishes the old pass first');
  near(player.beatAt(4.58), 4.5);
  for (let pass = 2; pass <= 12; pass++) { context().currentTime = pass * 4 - 0.02; player.schedule(); near(calls.at(-1).time, pass * 4 + 0.08); }
});

test('a speed change inside a loop takes effect without breaking the seam', () => {
  const { player, calls, context } = fixture({ staves: [{ notes: 'C4/4 D4/4 E4/4 F4/4' }] });
  player.loop = true; player.play();
  context().currentTime = 1; player.schedule();
  player.rate = 2; player.schedule();
  for (let t = 1.05; t < 4; t += 0.05) { context().currentTime = t; player.schedule(); }
  const times = calls.map(v => v.time);
  for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1]);
  near(times[5] - times[4], 0.5);
  assert.deepEqual(calls.slice(0, 5).map(v => v.midi), [60, 62, 64, 65, 60]);
});

test('switching a loop on past its end jumps back to the start of the range', () => {
  const { player, calls, context } = fixture({ staves: [{ notes: 'C4/1 | D4/1 | E4/1' }] });
  player.range = { from: 0, to: 4 };
  player.play();
  context().currentTime = 9; player.schedule();
  player.loop = true; player.schedule();
  assert.equal(calls.at(-1).midi, 60);
  assert.equal(calls.at(-1).time, 9);
  near(player.beatAt(9.5), 0.5);
});

test('starting or looping on a bar brings its grace notes, and leaves the next bar\'s out', () => {
  const { player, calls, context } = fixture({ staves: [{ notes: 'C4/1 | g:B4 D4/1 | g:A4 E4/1' }] });
  player.loop = true; player.range = { from: 4, to: 8 };
  player.play();
  assert.deepEqual(calls.map(v => v.midi), [71, 62]);
  near(calls[0].time, 0.08);
  near(calls[1].time, 0.2);
  for (let t = 0.5; t < 4.3; t += 0.1) { context().currentTime = t; player.schedule(); }
  assert.deepEqual(calls.map(v => v.midi), [71, 62, 71, 62]);
  near(calls[2].time, 4.08);
  near(calls[3].time, 4.2);
});

test('grace notes on the very first beat sound before it, one after another', () => {
  const { player, calls, context } = fixture({ staves: [{ notes: 'g:G4 g:A4 B4/1' }] });
  player.play();
  context().currentTime = 0.15; player.schedule();
  assert.deepEqual(calls.map(v => v.midi), [67, 69, 71]);
  near(calls[1].time - calls[0].time, 0.12);
  near(calls[2].time - calls[1].time, 0.12);
});

test('a closing fermata holds the last note, and the cursor waits with it', () => {
  const { player, calls, killed, context } = fixture({ staves: [{ notes: 'C4/1^' }] });
  let ended = 0; player.ui.ended = () => { ended++; };
  player.play();
  near(player.clock.total, 6.5, 'four seconds and the longest wait, 2.5 s');
  context().currentTime = 6.5; player.schedule();
  near(calls[0].releaseAt, 6.58);
  near(player.beatAt(6.58), 4);
  assert.equal(player.playing, true);
  context().currentTime = 7.0; player.schedule();
  assert.equal(killed.length, 0);
  context().currentTime = 7.2; player.schedule();
  assert.equal(player.playing, false);
  assert.equal(ended, 1);
});

test('a fermata makes every part wait, unless another part keeps moving through it', () => {
  const held = fixture({ staves: [{ notes: 'C5/2 D5/2^ | E5/1' }, { notes: 'C3/4 C3/4 G3/2 | C3/1' }] });
  held.player.play();
  for (let time = 0; time < 6; time += 0.1) { held.context().currentTime = time; held.player.schedule(); }
  const next = held.calls.filter(v => [76, 48].includes(v.midi) && v.time > 3).map(v => v.time);
  assert.equal(next.length, 2);
  next.forEach(time => near(time, 0.08 + 4 + 1.8));
  const moving = fixture({ staves: [{ notes: 'C5/2 D5/2^ | E5/1' }, { notes: 'C3/4 C3/4 G3/4 A3/4 | C3/1' }] });
  near(moving.player.clock.total, 8, 'nothing stops while the bass walks on');
});

test('tempo marks change the speed from their own beat, and a ramp moves between two speeds', () => {
  const { player, model, engine } = fixture({ staves: [{ notes: 'C4/1 | C4/1 | C4/1 | C4/1' }],
    tempos: [{ bar: 1, beat: 2, tempo: 60, unit: '2' }, { bar: 3, tempo: 120, to: 60, until: 4 }] });
  near(player.clock.secondsAt(2), 2);
  near(player.clock.secondsAt(4), 3, 'half note = 60 is twice as fast');
  near(player.clock.secondsAt(8), 5);
  const bar3 = player.clock.secondsAt(12) - player.clock.secondsAt(8);
  assert.ok(bar3 > 2.4 && bar3 < 3, `slows from 120 to 60 over the bar (${bar3.toFixed(2)} s)`);
  near(player.clock.secondsAt(16) - player.clock.secondsAt(12), 4, 'and stays at the new speed');
  for (let beat = 0; beat <= 16; beat += 0.3) near(player.clock.beatAt(player.clock.secondsAt(beat)), beat);
  player.play(); player.setRate?.(1);
  near(player.timeOf(4) - player.timeOf(0), 3);
  assert.equal(model.tempoMarks.length, 2);
  near(player.averageQpm(), 16 * 60 / player.clock.total);
  assert.throws(() => engine.prepare({ id: 'x', tempo: 60, time: '4/4', staves: [{ notes: 'C4/1' }], tempos: [{ bar: 9, tempo: 60 }] }), /bar 9 is not in the score/);
});

const played = (score, plain) => { const f = fixture(score); return Array.from(f.engine.playList(f.model, false, plain)); };
const pitches = (composer, notes, extra) => played({ composer, staves: [{ notes }], ...extra }).map(n => n.midi);

test('ornaments sound: Bach shakes from the note above, Chopin from the note itself', () => {
  assert.deepEqual(pitches('J. S. Bach', 'C5/4+prall r/2.'), [74, 72, 74, 72]);
  assert.deepEqual(pitches('Frédéric Chopin', 'C5/4+prall r/2.'), [72, 74, 72]);
  assert.deepEqual(pitches('J. S. Bach', 'C5/4+mord r/2.'), [72, 71, 72]);
  assert.deepEqual(pitches('Ludwig van Beethoven', 'C5/4+turn r/2.'), [74, 72, 71, 72]);
  const bach = pitches('J. S. Bach', 'C5/2+tr r/2'), chopin = pitches('Frédéric Chopin', 'C5/2+tr r/2');
  assert.equal(bach[0], 74); assert.equal(bach.at(-1), 72);
  assert.equal(chopin[0], 72); assert.equal(chopin.at(-1), 72);
  assert.deepEqual(pitches('J. S. Bach', 'C5/2+tr D5/2').slice(-4), [72, 71, 72, 74], 'a trill leading up a step closes with a turn');
});

test('ornament neighbours follow the key and the accidentals in the bar', () => {
  assert.deepEqual(pitches('Frédéric Chopin', 'A4/4+prall r/2.', { key: -1 }), [69, 70, 69]);
  assert.deepEqual(pitches('Frédéric Chopin', 'A4/4+prall r/2.'), [69, 71, 69]);
  assert.deepEqual(pitches('Frédéric Chopin', 'Bb4/4 A4/4+prall r/2'), [70, 69, 70, 69]);
  assert.deepEqual(pitches('J. S. Bach', 'A4/4+mord r/2.', { keyName: 'A minor' }), [69, 68, 69]);
});

test('an ornament fills exactly the time of its note, and stays out of very short ones', () => {
  for (const kind of ['tr', 'mord', 'prall', 'pprall', 'pmord', 'dprall', 'turn']) for (const length of ['1', '2', '4', '8', '16', '32', '64']) for (const tempo of [40, 90, 200]) {
    const notes = played({ composer: 'J. S. Bach', tempo, time: '4/1', staves: [{ notes: `C5/${length}+${kind} s/1 s/1 s/1 ${length === '1' ? '' : Array.from({ length: Math.log2(length) }, (_, i) => 's/' + 2 ** (i + 1)).join(' ')}` }] });
    let beat = 0;
    for (const n of notes) { near(n.start, beat); assert.ok(n.dur * 60 / tempo > 0.044 || notes.length === 1, `${kind} on /${length} at ${tempo}`); beat += n.dur; }
    near(beat, 4 / length);
    assert.equal(notes.at(-1).midi, 72, 'it ends on the written note');
  }
  const chord = played({ composer: 'J. S. Bach', staves: [{ notes: '(C4 E4 C5)/2+tr r/2' }] });
  assert.equal(chord.filter(n => n.midi < 70).length, 2, 'the lower notes of a chord are held');
  assert.equal(played({ composer: 'J. S. Bach', staves: [{ notes: 'C5/2+tr r/2' }] }, true).length, 1, 'plain keeps the printed note');
});

test('the cursor follows what the listener hears, not what the audio clock has queued', () => {
  const { player, context } = fixture({ staves: [{ notes: 'C4/1 | D4/1' }] });
  player.play();
  context().currentTime = 2.08;
  near(player.heardBeat(), 2);
  context().outputLatency = 0.25;
  near(player.heardBeat(), 1.75);
  player.pause();
  near(player.pos, 1.75, 'resuming repeats what had not been heard yet');
});

test('a tie into a second ending is held, and a jump back to a repeat strikes again', () => {
  const { engine, model } = fixture({ staves: [{ notes: ': C4/1 | D4/1~ | @1 D4/1 : | @2 D4/2 E4/2' }] });
  const notes = engine.playList(model);
  assert.deepEqual(Array.from(notes, n => [n.start, n.dur, n.midi]), [[0, 4, 60], [4, 8, 62], [12, 4, 60], [16, 6, 62], [22, 2, 64]]);
  const back = fixture({ staves: [{ notes: ': C4/1 | C4/1~ : | E4/1' }] });
  assert.deepEqual(Array.from(back.engine.playList(back.model), n => [n.start, n.dur, n.midi]), [[0, 4, 60], [4, 4, 60], [8, 4, 60], [12, 4, 60], [16, 4, 64]]);
});

test('choosing a bar inside a repeat stays in the pass being heard', () => {
  const { player } = fixture({ staves: [{ notes: ': C4/1 | D4/1 | @1 E4/1 : | @2 F4/1 | G4/1' }] });
  player.pos = 17; player.seek(0);
  assert.equal(player.pos, 12, 'second time through');
  player.seek(12); assert.equal(player.pos, 20, 'on to the second ending');
  player.pos = 25; player.seek(4);
  assert.equal(player.pos, 4, 'from outside the repeat, the first time through');
});

const notesOf = (score, plain) => { const f = fixture(score); return { ...f, notes: Array.from(f.engine.playList(f.model, false, plain)) }; };

test('a slur grows, dies away and lifts before the next note, without moving any attack', () => {
  const line = 'C5/4 D5/4 E5/4 F5/4 | G5/4 A5/4 B5/4 C6/4', slurred = { staves: [{ notes: line, slurs: '1:0-2:0' }] };
  const { notes } = notesOf(slurred), { notes: bare } = notesOf({ staves: [{ notes: line }] });
  assert.deepEqual(notes.map(n => n.start), bare.map(n => n.start));
  const shape = notes.map((n, i) => n.vel / bare[i].vel);
  assert.ok(shape[2] > shape[0] && shape[2] > shape[4], 'loudest past the middle');
  assert.ok(shape[4] < 0.95, 'softest at the end');
  near(shape[5], 1, 'notes outside the slur are left alone');
  near(notes[4].dur, 0.91, 'the last note lifts 90 ms early');
  near(notes[3].dur, 1);
  assert.deepEqual(notesOf(slurred, true).notes.map(n => n.dur), bare.map(n => n.dur), 'plain keeps the printed lengths');
});

test('a slur that runs straight into another is not broken, and marks must land on notes', () => {
  const { notes } = notesOf({ staves: [{ notes: 'C5/4 D5/4 E5/4 F5/4', slurs: '1:0-1:1 1:1-1:3' }] });
  near(notes[1].dur, 1);
  assert.throws(() => fixture({ staves: [{ notes: 'C5/2 D5/2', slurs: '1:0-1:1' }] }), /does not start and end on notes/);
  assert.throws(() => fixture({ staves: [{ notes: 'C5/2 D5/2', slurs: '1:0' }] }), /marks look like/);
  assert.throws(() => fixture({ pedal: '1:0-9:0', staves: [{ notes: 'C5/1' }] }), /outside the score/);
});

test('the pedal keeps released piano notes ringing until it lifts or the key is struck again', () => {
  const piano = { instrument: 'piano', notes: 'C3/4 G3/4 C3/4 E4/4 | F3/4 r/2.' };
  const { notes, player, calls, context } = notesOf({ pedal: '1:0-2:0', staves: [piano] });
  assert.deepEqual(notes.map(n => n.ring), [2, 4, 4, undefined, undefined], 'C3 is struck again on beat 2; a note let go as the pedal lifts just ends');
  player.play();
  for (let time = 0; time < 6; time += 0.1) { context().currentTime = time; player.schedule(); }
  near(calls[1].releaseAt, 4.08, 'G3 sounds until the pedal comes up');
  const violin = notesOf({ pedal: '1:0-2:0', staves: [{ ...piano, instrument: 'violin' }] });
  assert.ok(violin.notes.every(n => n.ring === undefined), 'only a piano has the pedal');
  const early = notesOf({ pedal: '1:1-2:0', staves: [piano] });
  assert.equal(early.notes[0].ring, undefined, 'a key let go as the pedal goes down is not caught');
});

test('the pedal follows repeats', () => {
  const { notes } = notesOf({ pedal: '1:0-1:3', staves: [{ instrument: 'piano', notes: ': C3/4 r/2. :' }] });
  assert.deepEqual(notes.map(n => n.ring), [3, 7]);
});

test('slurs and pedal marks are drawn', () => {
  const { model, engine } = fixture({ pedal: '1:0-1:3', staves: [{ instrument: 'piano', notes: 'C5/4 D5/4 E5/4 F5/4', slurs: '1:0-1:3' }] });
  const { svg } = engine.engrave(model, 700);
  assert.equal((svg.match(/class="se-slur"/g) || []).length, 1);
  assert.match(svg, /class="se-pedal"[^>]*>Ped\.<[\s\S]*class="se-pedal"[^>]*>\*</);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('hairpins lead to the next dynamic, and a sudden change waits for its own beat', () => {
  const vels = dynamics => notesOf({ dynamics: [dynamics], staves: [{ notes: 'C5/4 C5/4 C5/4 C5/4 | C5/4 C5/4 C5/4 C5/4' }] }, true).notes.map(n => n.vel);
  const steady = vels('1:0=p');
  const grow = vels('1:0=p 1:0-2:0< 2:0=f').map((v, i) => v / steady[i]);
  assert.ok(grow[0] < grow[1] && grow[1] < grow[2] && grow[2] < grow[3] && grow[3] < grow[4]);
  near(grow[4], 0.85 / 0.45); near(grow[7], 0.85 / 0.45);
  const subito = vels('1:0=mf 1:0-2:0< 2:0=p').map((v, i) => v / steady[i]);
  assert.ok(subito[3] > subito[0], 'the crescendo still grows'); near(subito[4], 1, 'then drops at once');
  const accent = vels('1:0=p 1:1=sf 2:0=fp').map((v, i) => v / steady[i]);
  assert.ok(accent[1] > 1.1 && Math.abs(accent[2] - 1) < 0.01 && accent[4] > 1.1 && Math.abs(accent[5] - 1) < 0.01);
  assert.throws(() => vels('1:0=loud'), /write 1:0=p/);
  assert.throws(() => vels('9:0=p'), /outside the score/);
});

test('a dynamic between a pianist\'s hands counts for both, and is drawn', () => {
  const hands = instrument => notesOf({ dynamics: ['1:0=pp 1:1-1:3<'], instrument, staves: [{ notes: 'C5/1' }, { notes: 'C3/1', clef: 'bass' }] });
  const piano = hands('piano'), strings = hands('strings');
  near(piano.notes[0].vel, piano.notes[1].vel);
  assert.ok(strings.notes.find(n => n.staff === 1).vel > strings.notes.find(n => n.staff === 0).vel);
  const { svg } = piano.engine.engrave(piano.model, 700);
  assert.match(svg, /se-hairpin/); assert.match(svg, /se-direction/);
});

test('rubato gives back the time it takes, only for composers it suits, and can be switched off', () => {
  const bars = Array(12).fill('C5/4 D5/4 E5/4 F5/4').join(' | '), slurs = '1:0-4:3 5:0-8:3';
  const score = composer => ({ composer, complete: true, staves: [{ notes: bars, slurs }] });
  const { engine, model, player, context } = fixture(score('Chopin'));
  const free = engine.clockOf(model), strict = engine.clockOf(model, true);
  near(strict.total, 48);
  near(free.secondsAt(16), 16, 'the phrase ends where it would have');
  assert.ok(Math.abs(free.secondsAt(8) - 8) > 0.1, 'but leans inside');
  assert.ok(free.total > 48.2 && free.total < 49.5, 'and the close broadens');
  const bach = fixture(score('Bach')); near(bach.engine.clockOf(bach.model).secondsAt(9), 9);
  const joplin = fixture(score('Joplin')); near(joplin.engine.clockOf(joplin.model).total, 48);
  // Switching while playing keeps the beat continuous.
  player.play();
  for (let time = 0; time < 5; time += 0.05) { context().currentTime = time; player.schedule(); }
  const before = player.beatAt(context().currentTime);
  player.setRubato(false); player.schedule();
  assert.ok(Math.abs(player.beatAt(context().currentTime) - before) < 0.01);
  assert.equal(player.clock, strict);
});

test('18th-century touch leaves air between unslurred moving notes, but holds long and slurred ones', () => {
  const { notes } = notesOf({ composer: 'Bach', staves: [{ notes: 'C5/8 D5/8 E5/8 F5/8 G5/4. A5/8', slurs: '1:0-1:0.5' }] });
  near(notes[0].dur, 0.5); assert.ok(notes[2].dur < 0.5 && notes[2].dur > 0.4); near(notes[4].dur, 1.5);
});

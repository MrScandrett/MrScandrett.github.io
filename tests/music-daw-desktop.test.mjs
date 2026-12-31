import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Project = require('../assets/js/music-daw-project.js');

test('web edits preserve desktop insert order, bypass, placement and opaque VST3 states', () => {
  const song = Project.create();
  const track = song.tracks[0];
  track.effects = [{ type: 'eq', params: {}, bypass: false, wet: 1 }];
  // Two instances of the same VST3 on either side of the built-in EQ.
  const inserts = [0, 1].map(place => ({
    id: 'slot-' + place, format: 'native', pluginId: 'VST3-Test', compatibility: 'desktop-app',
    state: { host: 'music-lab-studio', file: 'Test.vst3', uid: 42, bypass: place === 1,
      place, data: place ? '3.ABCD' : '3.EFGH', wet: 1, parameters: {} }
  }));
  track.pluginChain = structuredClone(inserts);
  const web = Project.parse(JSON.stringify(song));
  web.tracks[0].volume = 0.45;
  const saved = Project.parse(Project.stringify(web)).tracks[0];
  assert.equal(saved.volume, 0.45);
  const native = saved.pluginChain.filter(p => p.format === 'native');
  assert.deepEqual(native.map(({ id, pluginId, state }) => ({ id, pluginId, state })),
    inserts.map(({ id, pluginId, state }) => ({ id, pluginId, state })));
  assert.deepEqual(saved.effects.map(e => e.type), ['eq']);
});

test('Audio Unit registry identifiers and state survive a web resave on track and master', () => {
  const song = Project.create();
  const unit = {
    id: 'au-slot', format: 'native', pluginId: 'AudioUnit-Test', compatibility: 'desktop-app',
    state: { host: 'music-lab-studio', kind: 'au', file: 'AudioUnit:Effects/aufx,test,DEMO',
      uid: -129, bypass: true, data: '3.ABCD', place: 0 }
  };
  song.tracks[2].pluginChain = [unit];
  song.masterPluginChain = [{ ...unit, id: 'master-au' }];
  const saved = Project.parse(Project.stringify(song));
  assert.deepEqual(saved.tracks[2].pluginChain.find(p => p.id === unit.id).state, unit.state);
  assert.deepEqual(saved.masterPluginChain[0].state, unit.state);
});

test('desktop mix retains sends, shared returns, group output and keyed compression', () => {
  const song = Project.create();
  const [bass, kick, bus] = song.tracks;
  bass.sends = [0.23, 0.67];
  bass.studioDuck = { source: kick.id, threshold: -23, ratio: 5 };
  bass.patchMain = false;
  song.patchConnections = [{ from: bass.id, to: bus.id + '@input' }];
  song.returns[1] = { id: 'B', name: 'Wide', type: 'chorus', volume: 0.74, params: { depth: 0.3 } };
  const saved = Project.parse(Project.stringify(song));
  assert.deepEqual(saved.tracks[0].sends, bass.sends);
  assert.deepEqual(saved.tracks[0].studioDuck, bass.studioDuck);
  assert.equal(saved.tracks[0].patchMain, false);
  assert.deepEqual(saved.patchConnections, song.patchConnections);
  assert.deepEqual(saved.returns[1], song.returns[1]);
  bass.studioDuck.source = bass.id;
  assert.equal(Project.migrate(song).tracks[0].studioDuck, undefined);
});

test('desktop arrangement edits survive a web save without moving the crossfade', () => {
  const song = Project.create();
  song.bpm = 120;
  song.markers = [{ b: 0, name: 'Intro' }, { b: 8, name: 'Verse' }];
  const audio = { type: 'audio', gain: 0.8, duration: 2, offset: 0, fadeIn: 0, fadeOut: 0 };
  song.tracks[2].clips = [
    { ...audio, id: 'a', bufferId: 'original', start: 0, offset: 0.5, fadeOut: 0.05 },
    { ...audio, id: 'b', bufferId: 'stretched', start: 3.9, duration: 3, fadeIn: 0.05 }
  ];
  const saved = Project.parse(Project.stringify(song));
  assert.deepEqual(saved.markers, song.markers);
  assert.deepEqual(saved.tracks[2].clips, song.tracks[2].clips);
});

test('web saves preserve native parameter lanes alongside fader moves', () => {
  const song = Project.create();
  const track = song.tracks[0];
  track.automation = { volume: [{ b: 0, v: 0 }, { b: 4, v: 1.2 }], pan: [{ b: 3, v: -1 }] };
  track.studioLanes = [{ device: 'slot-3', key: 'cutoff', points: [{ b: 0, v: 0.2 }, { b: 8, v: 1 }] }];
  const saved = Project.parse(Project.stringify(song)).tracks[0];
  assert.deepEqual(saved.studioLanes, track.studioLanes);
  assert.deepEqual(saved.automation, track.automation);
  track.studioLanes[0].points.push({ b: 4, v: 8 });
  assert.deepEqual(Project.migrate(song).tracks[0].studioLanes[0].points[1], { b: 4, v: 1 });
});

test('sheet music voices, tuplets and meter changes survive a web save', () => {
  const song = Project.create();
  const note = { pitch: 60, start: 0, duration: 0.2, velocity: 0.9, scoreVoice: 2, division: 5, slot: 0 };
  song.tracks[0].clips.push({ id: 'score', type: 'midi', name: 'Score', start: 0, length: 4, notes: [note] });
  song.scoreMeters = [{ bar: 2, beats: 7, unit: 8 }, { bar: 3, beats: 0, unit: 4 }, { bar: -1, beats: 4, unit: 4 }, null];
  const saved = Project.parse(Project.stringify(Project.parse(JSON.stringify(song))));
  assert.deepEqual(saved.scoreMeters, [{ bar: 2, beats: 7, unit: 8 }]);
  const { scoreVoice, division, slot } = saved.tracks[0].clips[0].notes[0];
  assert.deepEqual({ scoreVoice, division, slot }, { scoreVoice: 2, division: 5, slot: 0 });
  assert.equal('scoreMeters' in Project.parse(Project.stringify(Project.create())), false);
});

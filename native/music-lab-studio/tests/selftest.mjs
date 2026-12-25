#!/usr/bin/env node
/* End-to-end check of Music Lab Studio: makes a song with the website's own code, runs the app without a window,
 * then measures the audio it wrote. Needs a built app (../build.sh).
 *   node native/music-lab-studio/tests/selftest.mjs [--effect X.vst3] [--instrument Y.vst3] [--device "Loopback device"]
 * --device must send its outputs back to its inputs (Pro Tools Audio Bridge, BlackHole); nothing is heard. */
import { createRequire } from 'node:module';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '../../..');
const Project = require(path.join(root, 'assets/js/music-daw-project.js'));
const IO = require(path.join(root, 'assets/js/music-daw-io.js'));
const JSZip = require(path.join(root, 'node_modules/jszip'));
const args = process.argv.slice(2), option = name => args.includes(name) ? args[args.indexOf(name) + 1] : '';
const app = option('--app') || path.join(homedir(), 'Library/Caches/MusicLabStudio/build/MusicLabStudio_artefacts/Release/Music Lab Studio.app/Contents/MacOS/Music Lab Studio');
const out = option('--out') || await mkdtemp(path.join(tmpdir(), 'music-lab-studio-'));

// ── The song: 120 bpm. Two noise bursts in the audio file, played from 0.25 s in, at beat 2 (1 s).
const RATE = 48000, burst = new Float32Array(RATE * 3);
let seed = 7;
const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
for (const at of [0.75, 2]) for (let i = 0; i < 4800; i++) burst[Math.round(at * RATE) + i] = noise() * 0.5;
const song = Project.create();
song.name = 'Self test'; song.bpm = 120;
const [keys, drums, vocals] = song.tracks;
const audio = (id, extra = {}) => ({ id, type: 'audio', name: id, bufferId: 'burst', start: 2, offset: 0.25, duration: 2.5, gain: 1, ...extra });
vocals.clips.push(audio('plays'), audio('muted', { start: 0, muted: true }));
vocals.volume = 1; vocals.effects.push({ type: 'eq', params: {}, bypass: false, wet: 1 });
keys.clips.push({ id: 'k', type: 'midi', name: 'Keys', start: 6, length: 4, notes: [60, 64, 67].map(pitch => ({ pitch, start: 0, duration: 2, velocity: 0.9 })) });
drums.clips.push({ id: 'd', type: 'midi', name: 'Beat', start: 12, length: 2, notes: [0, 1].map(start => ({ pitch: 36, start, duration: 0.25, velocity: 1 })) });
const zip = new JSZip();
zip.file('audio/burst.wav', IO.encodeWav([burst], RATE, 16));
zip.file('project.json', JSON.stringify({ ...JSON.parse(Project.stringify(song)), audio: [{ id: 'burst', name: 'burst', file: 'audio/burst.wav' }] }));
const songFile = path.join(out, 'song.mlab.zip');
await writeFile(songFile, await zip.generateAsync({ type: 'nodebuffer' }));

// ── Run it
const launch = (mode, extra = []) => new Promise(resolve => {
  const flags = [mode, '--song', songFile, '--out', out, '--audio-track', '2', '--midi-track', '0'];
  for (const name of ['--effect', '--instrument', '--device', '--ableton']) if (option(name)) flags.push(name, option(name));
  execFile(app, [...flags, ...extra], { timeout: 180000, maxBuffer: 1 << 26 }, (error, stdout, stderr) => resolve({ error, stdout, stderr }));
});
/** How many samples later the tone (1.4 to 1.7 s) is in `b` than in `a`: coarse search over a second each way, then sample by sample. */
function lag(a, b, rate) {
  const from = Math.round(1.4 * rate), to = Math.round(1.7 * rate);
  const score = (d, step) => { let t = 0; for (let i = from; i < to; i += step) t += (a[i] || 0) * (b[i + d] || 0); return t; };
  let best = 0, top = -Infinity;
  for (let d = -rate; d <= rate; d += 4) { const v = score(d, 8); if (v > top) { top = v; best = d; } }
  const near = best; top = -Infinity;
  for (let d = near - 60; d <= near + 60; d++) { const v = score(d, 1); if (v > top) { top = v; best = d; } }
  return best;
}

const chainOnly = args.includes('--chain');       // the device view by itself, so it can run beside the other groups
const run = await launch(chainOnly ? '--chaintest' : '--selftest');
if (chainOnly) {
  let bad = 0;
  for (const line of run.stdout.split('\n').filter(l => l.startsWith('{'))) { const s = JSON.parse(line); if (!s.ok) bad++; console.log(`${s.ok ? 'ok  ' : 'FAIL'} ${s.step}${s.detail ? ` (${s.detail})` : ''}`); }
  if (run.error) { bad++; console.log(`FAIL app finished (${run.error.signal || run.error.code} ${run.stderr.slice(-600)})`); }
  const file = path.join(out, 'chain.mlab.zip');
  if (existsSync(file)) {
    const data = JSON.parse(await (await JSZip.loadAsync(await readFile(file))).file('project.json').async('string')), back = Project.migrate(data);
    const kept = back.tracks[0].pluginChain.find(p => p.state.kind === 'ableton')?.state.parameters, ok = kept?.bright < 20000 && kept.level < 0;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} website keeps the sound's controls (${JSON.stringify(kept)})`);
  }
  console.log(`\n${bad ? bad + ' failed' : 'All passed'}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
}
if (option('--device') && option('--effect')) { const w = await launch('--uitest'); run.stdout += w.stdout; run.error ||= w.error; run.stderr += w.stderr; }
if (option('--device')) {
  // A pretend keyboard run as its own program, so notes arrive the way a real one sends them.
  const keyboard = path.join(out, 'midi-source');
  execFileSync('swiftc', ['-O', path.join(import.meta.dirname, 'midi-source.swift'), '-o', keyboard]);
  const m = await launch('--miditest', ['--midi-source', keyboard]);
  run.stdout += m.stdout; run.error ||= m.error; run.stderr += m.stderr;
}
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); };
for (const line of run.stdout.split('\n').filter(l => l.startsWith('{'))) { const s = JSON.parse(line); check(s.step, s.ok, s.detail); }
check('app finished', !run.error, run.error ? `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` : '');

// ── Measure
async function wav(name) {
  const file = path.join(out, name);
  if (!existsSync(file)) return null;
  const b = await readFile(file);
  let p = 12, fmt, data;
  while (p + 8 <= b.length) { const id = b.toString('latin1', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') fmt = p + 8; if (id === 'data') data = [p + 8, Math.min(n, b.length - p - 8)]; p += 8 + n + (n & 1); }
  const channels = b.readUInt16LE(fmt + 2), rate = b.readUInt32LE(fmt + 4), bytes = b.readUInt16LE(fmt + 14) / 8;
  const frames = Math.floor(data[1] / channels / bytes);
  const read = q => bytes === 3 ? b.readIntLE(q, 3) / 8388608 : bytes === 2 ? b.readInt16LE(q) / 32768 : b.readFloatLE(q);
  return { rate, ch: Array.from({ length: channels }, (_, c) => Float32Array.from({ length: frames }, (_, i) => read(data[0] + (i * channels + c) * bytes))) };
}
const rms = (x, a = 0, z = x.length) => { let s = 0; for (let i = a; i < z; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, z - a)); };
const onset = (x, from = 0) => { for (let i = from; i < x.length; i++) if (Math.abs(x[i]) > 0.01) return i; return -1; };
const difference = (a, b) => { const n = Math.min(a.length, b.length); let s = 0; for (let i = 0; i < n; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / n) / (rms(a) || 1); };

const dry = await wav('dry.wav');
if (dry) {
  const x = dry.ch[0], r = dry.rate, at = onset(x) / r;
  check('burst lands at 1.500 s', Math.abs(at - 1.5) < 0.002, `${at.toFixed(4)} s`);
  check('muted clip is silent', rms(x, 0, r) < 1e-5);
  check('piano notes sound', rms(x, Math.round(3.75 * r), Math.round(4 * r)) > 1e-3);
  check('drum hits sound', rms(x, 6 * r, Math.round(6.2 * r)) > 1e-3);
}
for (const name of option('--device') ? ['input-1', 'input-5', 'inputs-1-2'] : []) {
  const take = await wav(`${name}.wav`), clip = existsSync(path.join(out, `${name}.json`)) && JSON.parse(await readFile(path.join(out, `${name}.json`), 'utf8'));
  if (!take || !clip) { check(`${name} take`, false, 'missing'); continue; }
  check(`${name} channels`, take.ch.length === (name.includes('-1-2') ? 2 : 1), String(take.ch.length));
  if (name === 'input-5') { check('input-5 heard nothing', rms(take.ch[0]) < 1e-5, 'only inputs 1 and 2 carry sound'); continue; }
  // Slide the take against the export to find where the test tone really is, so a faint noise can't pass for it.
  const off = lag(dry.ch[0], take.ch[0], take.rate) / take.rate - clip.offset + clip.start * 0.5;
  check(`${name} lines up with the song`, Math.abs(off) < 0.002, `${(off * 1000).toFixed(2)} ms off`);
  const quiet = take.ch[0].slice(Math.round(0.1 * take.rate), Math.round(1.4 * take.rate)), peak = quiet.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  console.log(`info ${name} loudest sound before the tone: ${(20 * Math.log10(peak + 1e-9)).toFixed(1)} dB`);
}
// 3 to 5 s is the instrument track alone. (The Mac's own drum sounds, from 6 s, vary a little every time.)
if (option('--ableton')) for (const [file, name] of [['ableton-again.wav', 'exporting twice gives the same sound'], ['reopened.wav', 'it sounds the same after reopening']]) {
  const x = await wav('ableton.wav'), y = await wav(file), part = w => w.ch[0].slice(3 * w.rate, 5 * w.rate);
  check(name, !!x && !!y && difference(part(x), part(y)) < 0.001, x && y ? difference(part(x), part(y)).toFixed(6) : 'missing');
}
if (option('--ableton')) { const x = await wav('ableton.wav'), r = x?.rate; check('Ableton sound plays the notes', !!x && rms(x.ch[0], Math.round(3.05 * r), 4 * r) > 1e-4, x ? rms(x.ch[0], Math.round(3.05 * r), 4 * r).toFixed(4) : 'missing'); }
if (option('--effect')) { const wet = await wav('effect.wav'); check('effect changes the sound', !!wet && difference(dry.ch[0], wet.ch[0]) > 0.01, wet ? difference(dry.ch[0], wet.ch[0]).toFixed(3) : 'missing'); }
if (option('--instrument')) { const x = await wav('instrument.wav'), r = x?.rate; check('instrument plays the notes', !!x && rms(x.ch[0], Math.round(3.05 * r), 4 * r) > 1e-4, x ? rms(x.ch[0], Math.round(3.05 * r), 4 * r).toFixed(4) : 'missing'); }

// ── The website must still be able to open what the app saved, with nothing lost
const saved = path.join(out, 'saved.mlab.zip');
if (existsSync(saved)) {
  const z = await JSZip.loadAsync(await readFile(saved)), data = JSON.parse(await z.file('project.json').async('string')), back = Project.migrate(data);
  check('website opens the saved song', back.tracks[2].clips.length === 2 && back.tracks[0].clips[0].notes.length === 3);
  check('website effects are kept', back.tracks[2].effects[0]?.type === 'eq');
  check('every clip has its audio', data.tracks.flatMap(t => t.clips).filter(c => c.type === 'audio').every(c => z.file(data.audio.find(a => a.id === c.bufferId)?.file || '-')));
  if (option('--effect')) check('website keeps the plugin', back.tracks[2].pluginChain.some(p => p.format === 'native' && p.state.host === 'music-lab-studio' && p.state.data));
} else check('saved song exists', false);
const edited = path.join(out, 'edited.mlab.zip');
if (existsSync(edited)) {
  const data = JSON.parse(await (await JSZip.loadAsync(await readFile(edited))).file('project.json').async('string')), back = Project.migrate(data);
  const ours = track => track.pluginChain.filter(p => p.state.host === 'music-lab-studio').map(p => `${p.id} ${p.state.bypass}`).join();
  check('website keeps both inserts, their order and which are off', ours(back.tracks[2]) === ours(data.tracks[2]) && ours(data.tracks[2]).split(',').length === 2, ours(back.tracks[2]));
  check('website keeps the loop', back.loop.on && back.loop.start === 4 && back.loop.end === 8, JSON.stringify(back.loop));
  check('website keeps the edited clips and the mix', back.tracks.every((t, i) => t.volume === data.tracks[i].volume && t.pan === data.tracks[i].pan
    && t.clips.map(c => [c.start, c.offset, c.duration, c.length, ...(c.notes || []).map(n => `${n.pitch} ${n.start} ${n.duration} ${n.velocity}`)].join()).join('|') === data.tracks[i].clips.map(c => [c.start, c.offset, c.duration, c.length, ...(c.notes || []).map(n => `${n.pitch} ${n.start} ${n.duration} ${n.velocity}`)].join()).join('|')));
}

console.log(`\n${failures ? failures + ' failed' : 'All passed'}. Files: ${out}`);
process.exitCode = failures ? 1 : 0;

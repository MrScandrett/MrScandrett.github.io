#!/usr/bin/env node
/* End-to-end check of Music Lab Studio: makes a song with the website's own code, runs the app without a window,
 * then measures the audio it wrote. Needs a built app (../build.sh).
 *   node software/music-lab-studio/tests/selftest.mjs [--roll | --desk | --join | --export | --rack | --vu | --takes | --chain] [--effect X.vst3] [--instrument Y.vst3] [--device "Loopback device"]
 * --device must send its outputs back to its inputs (Pro Tools Audio Bridge, BlackHole); nothing is heard. */
import { createRequire } from 'node:module';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '../../..');
const Project = require(path.join(root, 'assets/js/music-daw-project.js'));
const IO = require(path.join(root, 'assets/js/music-daw-io.js'));
const JSZip = require(path.join(root, existsSync(path.join(root, 'node_modules/jszip')) ? 'node_modules/jszip' : 'assets/vendor/jszip.min.js'));
const args = process.argv.slice(2), option = name => args.includes(name) ? args[args.indexOf(name) + 1] : '';
if (args.includes('--phase1') && !existsSync(option('--effect'))) throw new Error('--phase1 needs --effect with an installed VST3 path');
const executable = option('--app') || path.join(homedir(), 'Library/Caches/MusicLabStudio/build/MusicLabStudio_artefacts/Release/Music Lab Studio.app/Contents/MacOS/Music Lab Studio');
const out = option('--out') || await mkdtemp(path.join(tmpdir(), 'music-lab-studio-'));

// A bundle-free run isolates engine checks from Launch Services. It cannot verify GUI startup.
let app = executable;
if (args.includes('--standalone')) {
  await mkdir(out, { recursive: true });
  app = path.join(await mkdtemp(path.join(out, 'engine-')), 'studio-test');
  await copyFile(executable, app);
  console.log('Standalone engine test. Run the bundled app separately for startup verification.');
}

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
if (args.includes('--roll')) {
  const run = await launch('--selftest', ['--roll']);
  const results = run.stdout.split('\n').filter(line => line.startsWith('{')).map(line => JSON.parse(line));
  console.log(run.stdout);
  if (run.error) console.error(run.error, run.stderr);
  process.exit(run.error || results.length < 70 || results.some(item => !item.ok) ? 1 : 0);
}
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

// ── The console, live takes and sheet music (--desk runs only this). What the app made is read back with the website's own code.
/** Web Audio's own filters (https://www.w3.org/TR/webaudio/#filters-characteristics), as music-daw-eq.js and mixer.mjs set them. */
function webCurve(v, hz, rate = 48000) {
  const filter = (type, f, q, gain) => {
    const w = 2 * Math.PI * f / rate, c = Math.cos(w), A = 10 ** (gain / 40), aq = Math.sin(w) / (2 * q), adb = Math.sin(w) / (2 * 10 ** (q / 20)), as = Math.sin(w) / 2 * Math.SQRT2, r = 2 * as * Math.sqrt(A);
    const [b0, b1, b2, a0, a1, a2] = {
      lowpass: () => [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + adb, -2 * c, 1 - adb], highpass: () => [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + adb, -2 * c, 1 - adb],
      peaking: () => [1 + aq * A, -2 * c, 1 - aq * A, 1 + aq / A, -2 * c, 1 - aq / A],
      lowshelf: () => [A * (A + 1 - (A - 1) * c + r), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - r), A + 1 + (A - 1) * c + r, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - r],
      highshelf: () => [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r],
    }[type]();
    const z = 2 * Math.PI * hz / rate, power = (x, y, w0) => (x + y * Math.cos(z) + w0 * Math.cos(2 * z)) ** 2 + (y * Math.sin(z) + w0 * Math.sin(2 * z)) ** 2;
    return 10 * Math.log10(power(b0, b1, b2) / power(a0, a1, a2));
  };
  return filter('highpass', 80, 0.707) + filter('lowshelf', v.loF, 1, v.lo) + filter('peaking', v.midF, v.midQ, v.mid) + filter('peaking', v.upperF, v.upperQ, v.upper) + filter('highshelf', v.hiF, 1, v.hi)
    + filter('lowpass', v.cutoff, 20 * Math.log10(v.resonance)) + filter('lowpass', v.cutoff, 20 * Math.log10(Math.SQRT1_2));
}
async function join() {
  const run = await launch('--jointest'), results = run.stdout.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
  const add = (step, ok, detail = '') => results.push({ step, ok, detail });
  add('join: app finished', !run.error, run.error ? `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` : '');
  const joinedFile = path.join(out, 'join.mlab.zip');
  if (existsSync(joinedFile)) {
    const z = await JSZip.loadAsync(await readFile(joinedFile)), raw = JSON.parse(await z.file('project.json').async('string')), song = Project.migrate(raw);
    const clip = song.tracks.at(-3).clips[0], sound = raw.audio?.find(a => a.id === clip.bufferId);
    add('join: website opens the joined clip', song.tracks.at(-3).clips.length === 1 && clip.type === 'audio' && !!z.file(sound?.file || '-'));
  } else add('join: saved song exists', false);
  const arranged = path.join(out, 'arrange.mlab.zip');
  if (existsSync(arranged)) {
    const raw = JSON.parse(await (await JSZip.loadAsync(await readFile(arranged))).file('project.json').async('string')), song = Project.migrate(raw), [first, copy] = song.tracks.slice(2);
    const ids = song.tracks.flatMap(t => [t.id, ...t.clips.map(c => c.id), ...(t.pluginChain || []).filter(p => p.id !== 'insert-0').map(p => p.id)]);        // the website's own name for its first effect, on every track
    add('arrange: website opens the copied track', copy.name === 'Vocals copy' && copy.clips.length === first.clips.length && new Set(ids).size === ids.length && song.patchConnections.filter(c => c.from === copy.id).length === 1);
  } else add('arrange: saved song exists', false);
  return results;
}
async function desk() {
  // Both suites use the same self-test settings and scratch song directory.
  const results = await join();
  const run = await launch('--desktest');
  const add = (step, ok, detail = '') => results.push({ step, ok, detail });
  for (const line of run.stdout.split('\n').filter(l => l.startsWith('{'))) {
    const s = JSON.parse(line);
    if (s.step === 'strip: curve') {
      const v = { lo: 5, loF: 120, mid: -6, midF: 700, midQ: 1.4, upper: 4, upperF: 3200, upperQ: 0.8, hi: -3, hiF: 9000, cutoff: 7000, resonance: 1.3 }, app = s.detail.split(' ').map(Number);
      const off = Math.max(...[40, 100, 300, 700, 2000, 5000, 12000].map((hz, i) => Math.abs(webCurve(v, hz) - app[i])));
      add('strip: the EQ is the website\'s EQ', app.length === 7 && off < 0.05, `at most ${off.toFixed(4)} dB apart`);
    } else add(s.step, s.ok, s.detail);
  }
  for (const line of run.stderr.split('\n')) if (line.includes('No display:')) console.warn('SKIP', line);
  add('desk: app finished', !run.error, run.error ? `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` : '');
  const passFile = path.join(out, 'touch.mlab.zip');
  if (existsSync(passFile)) {
    const data = JSON.parse(await (await JSZip.loadAsync(await readFile(passFile))).file('project.json').async('string'));
    const points = Project.migrate(data).tracks[2].automation.volume;
    add('automation: website preserves touch and return', Project.automationAt(points,3,0) === .5 && Project.automationAt(points,4,0) === 1);
  } else add('automation: captured pass archive', false);
  const file = path.join(out, 'desk.mlab.zip');
  if (existsSync(file)) {
    const data = JSON.parse(await (await JSZip.loadAsync(await readFile(file))).file('project.json').async('string')), back = Project.migrate(data);
    const cable = p => p.patchConnections?.map(c => `${c.from}>${c.to}`).join(), scores = p => JSON.stringify(p.tracks[0].clips.map(c => [c.score, c.notes?.map(n => [n.marks, n.written, n.duration, n.velocity])]));
    add('website keeps the routing', !!cable(data) && cable(back) === cable(data) && back.tracks[2].patchMain === false, cable(back));
    add('website keeps the sheet music\'s marks', scores(back) === scores(data) && scores(back).includes('staccato') && scores(back).includes('cresc'));
    add('website keeps key and channel EQ', back.key.root === data.key.root && back.key.scale === 'major' && back.tracks[2].strip.hi === 6);
    if (option('--effect')) add('website keeps the master\'s effects', back.masterPluginChain?.length === 1 && back.masterPluginChain[0].state.data === data.masterPluginChain[0].state.data);
  } else add('desk: saved song exists', false);
  return results;
}
if (args.includes('--vu')) {
  const run = await launch('--vutest'), results = run.stdout.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
  if (!results.length && !run.error) results.push({step:'VU diagnostic emitted results',ok:false});
  if (run.error) results.push({ step: 'app finished', ok: false, detail: `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` });
  const bad = results.filter(r => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.step}${r.detail ? ` (${r.detail})` : ''}`);
  console.log(`\n${bad ? bad + ' failed' : `All ${results.length} passed`}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
}
if (args.includes('--desk') || args.includes('--join')) {
  const results = await (args.includes('--join') ? join() : desk()), bad = results.filter(r => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.step}${r.detail ? ` (${r.detail})` : ''}`);
  console.log(`\n${bad ? bad + ' failed' : `All ${results.length} passed`}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
}

// ── Exporting from the command line (--export runs only this). With --instrument, a song that plays it.
async function exporting() {
  const results = [], add = (step, ok, detail = '') => results.push({ step: `export: ${step}`, ok: !!ok, detail: String(detail) });
  const at = name => path.join(out, name), bytes = async name => (await readFile(at(name))).toString('base64');
  const run = (...flags) => new Promise(resolve => execFile(app, flags, { timeout: 180000, maxBuffer: 1 << 26 }, (error, stdout, stderr) =>
    resolve({ code: error ? error.code ?? error.signal : 0, stdout, stderr })));
  const report = async name => { try { return JSON.parse(await readFile(at(name), 'utf8')); } catch { return {}; } };
  const copy = async (name, change) => {
    const z = await JSZip.loadAsync(await readFile(songFile)), data = JSON.parse(await z.file('project.json').async('string'));
    change(data);
    z.file('project.json', JSON.stringify(data));
    await writeFile(at(name), await z.generateAsync({ type: 'nodebuffer' }));
    return at(name);
  };
  const plugin = file => ({ id: 'cli-plugin', format: 'native', compatibility: 'desktop-app', pluginId: file, name: path.basename(file, '.vst3'), vendor: 'Test', latencySamples: 0,
    state: { host: 'music-lab-studio', bypass: false, wet: 1, parameters: {}, file: path.basename(file), uid: 0, data: '' } });
  const [looped, holed] = await Promise.all([copy('looped.mlab.zip', d => { d.loop = { on: true, start: 2, end: 4 }; }),
    copy('holed.mlab.zip', d => { d.tracks[0].pluginChain = [plugin('No Such Plugin.vst3')]; })]);
  await Promise.all([writeFile(at('broken.mlab.zip'), 'not a song'), writeFile(at('kept.wav'), 'mine')]);
  const before = await bytes('song.mlab.zip');

  // The window's own export, for comparison, at whatever rate this Mac's sound card has.
  const window = run('--selftest', '--song', songFile, '--out', out, '--audio-track', '2', '--midi-track', '0', '--repeat', '1');
  const main = await run('--export', looped, '--wav', at('cli.wav'), '--loop', at('cli-loop.wav'), '--stems', at('cli-stems'), '--midi', at('cli.mid'), '--report', at('cli.json'));
  const said = await report('cli.json'), mix = await wav('cli.wav'), loop = await wav('cli-loop.wav');
  add('one run writes the mix, loop, stems and MIDI', main.code === 0 && said.ok && mix && loop && existsSync(at('cli.mid')) && said.files.filter(f => f.kind === 'stem').length === 3, `${main.code} ${main.stderr.slice(-300)}`);
  const [keysOnly, drumsOnly, vocalsOnly] = await Promise.all(['01 - Keys', '02 - Drums', '03 - Vocals'].map(n => wav(`cli-stems/${n}.wav`)));
  const loud = (w, from, to) => w.ch[0].slice(from * w.rate, to * w.rate).some(v => Math.abs(v) > 0.005);           // noise at 1.5 s, chord at 3 s, drums at 6 s
  const heard = [keysOnly, drumsOnly, vocalsOnly].map(w => w ? [loud(w, 1.5, 1.6), loud(w, 3.05, 3.5), loud(w, 6, 6.2)].map(Number).join('') : 'missing').join(' ');
  add('each stem has its own channel and no other', heard === '010 001 100', heard);
  add('48 kHz unless told otherwise', mix?.rate === 48000 && said.files?.find(f => f.kind === 'wav')?.rate === 48000);
  add('the loop is exactly two beats', loop && Math.abs(loop.ch[0].length / loop.rate - 1) < 0.001, loop && loop.ch[0].length / loop.rate);
  add('the report says how loud each file is', said.files?.filter(f => f.kind !== 'midi').every(f => Number.isFinite(f.peakDb) && f.silent === false));
  const last = main.stdout.split('\n').filter(l => l.startsWith('{')).at(-1);
  add('the last line it prints is the same report', last && JSON.stringify(JSON.parse(last)) === JSON.stringify(said));

  await window;
  const own = await wav('repeat-0.wav');
  const [same, other, refused, holedRun, holedAllowed, broken, unknown, nothing, itself] = await Promise.all([
    run('--export', songFile, '--wav', at('same.wav'), '--rate', String(own?.rate || 48000)),
    run('--export', songFile, '--wav', at('other.wav'), '--rate', '44100'),
    run('--export', songFile, '--wav', at('kept.wav')),
    run('--export', holed, '--wav', at('holed.wav'), '--report', at('holed.json')),
    run('--export', holed, '--wav', at('allowed.wav'), '--report', at('allowed.json'), '--allow-missing'),
    run('--export', at('broken.mlab.zip'), '--wav', at('broken.wav'), '--report', at('broken.json')),
    run('--export', songFile, '--wav', at('x.wav'), '--louder'), run('--export', songFile), run('--export', songFile, '--wav', songFile, '--force')]);
  const mine = await wav('same.wav'), low = await wav('other.wav');
  const apart = own && mine && own.ch[0].length === mine.ch[0].length ? Math.max(...own.ch.map((c, k) => c.reduce((m, v, i) => Math.max(m, Math.abs(v - mine.ch[k][i])), 0))) : NaN;
  add('sounds the same as File, Export WAV', same.code === 0 && own.ch[0].some(v => Math.abs(v) > 0.01) && apart < 1e-4, `largest difference ${apart}`);
  add('--rate is used', other.code === 0 && low?.rate === 44100 && Math.abs(low.ch[0].length / 44100 - mix.ch[0].length / 48000) < 0.01);
  add('a file that is there is left alone', refused.code === 2 && await readFile(at('kept.wav'), 'utf8') === 'mine', refused.code);
  const forced = await run('--export', songFile, '--wav', at('kept.wav'), '--force');
  add('--force replaces it', forced.code === 0 && (await wav('kept.wav'))?.ch.length === 2);
  const hole = await report('holed.json'), allowed = await report('allowed.json');
  add('a missing plugin stops it, and nothing is written', holedRun.code === 3 && !hole.ok && hole.missing?.some(m => m.includes('No Such Plugin')) && !existsSync(at('holed.wav')), holedRun.code);
  add('--allow-missing exports and still says so', holedAllowed.code === 0 && allowed.ok && allowed.missing?.length === 1 && existsSync(at('allowed.wav')), holedAllowed.code);
  const bad = await report('broken.json');
  add('a file that is no song fails with a reason', broken.code === 1 && bad.ok === false && !!bad.error, bad.error);
  add('wrong options explain themselves', unknown.code === 2 && unknown.stderr.includes('--louder') && unknown.stderr.includes('Usage') && nothing.code === 2);
  add('the song itself is never written to', itself.code === 2 && before === await bytes('song.mlab.zip'));
  add('no working folders are left behind', !(await readdir(tmpdir())).some(f => f.startsWith('music-lab-export-')));

  if (option('--instrument')) {
    const file = await copy('played.mlab.zip', d => { d.tracks[0].pluginChain = [plugin(option('--instrument'))]; });
    const played = await run('--export', file, '--stems', at('played'), '--report', at('played.json')), told = await report('played.json');
    const stem = (told.files || []).find(f => path.basename(f.file).startsWith('01')), a = stem && await wav(path.relative(out, stem.file)), b = await wav(path.relative(out, said.files.find(f => path.basename(f.file).startsWith('01')).file));
    const differs = a && b && a.ch[0].some((v, i) => Math.abs(v - (b.ch[0][i] || 0)) > 0.01);
    add('it waits for the song\'s own instrument', played.code === 0 && told.missing.length === 0 && !stem.silent && differs, `${played.code} ${told.error || ''}`);
  } else console.warn('SKIP export: a song with its own instrument (add --instrument)');

  // Closed for the first two beats, open for the last two: the same chord has to come out brighter the second time.
  if (option('--ableton')) {
    const file = option('--ableton').replace(/^ableton:/, ''), sound = { ...plugin(file), id: 'cli-ableton', pluginId: `ableton:${file}` };
    Object.assign(sound.state, { kind: 'ableton', file });
    const swept = await copy('swept.mlab.zip', d => {
      const chord = start => [60, 64, 67].map(pitch => ({ pitch, start, duration: 1.5, velocity: 0.9 }));
      Object.assign(d.tracks[0], { pluginChain: [sound], clips: [{ id: 'k', type: 'midi', name: 'Keys', start: 0, length: 4, notes: [...chord(0), ...chord(2)] }],
        studioLanes: [{ device: 'cli-ableton', key: 'bright', points: [{ b: 0, v: 0.2 }, { b: 1.9, v: 0.2 }, { b: 2, v: 1 }] }] });
    });
    const ran = await run('--export', swept, '--stems', at('swept'), '--report', at('swept.json')), told = await report('swept.json');
    const first = told.files?.find(f => path.basename(f.file).startsWith('01')), w = first && await wav(path.relative(out, first.file));
    const level = from => { const x = w.ch[0].slice(Math.round(from * w.rate), Math.round((from + 0.7) * w.rate)); return Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length); };
    const [shut, open] = w ? [level(0), level(1)] : [NaN, NaN];
    add('a reopened Ableton sound follows its brightness automation', ran.code === 0 && open > 1e-4 && open > shut * 3, `${ran.code} closed ${shut} open ${open} ${told.error || ''}`);
  } else console.warn('SKIP export: automation on an Ableton sound (add --ableton)');
  return results;
}
if (args.includes('--export')) {
  const results = await exporting(), bad = results.filter(r => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.step}${r.detail && !r.ok ? ` (${r.detail})` : ''}`);
  console.log(`\n${bad ? bad + ' failed' : `All ${results.length} passed`}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
}

// ── Kaleido 8 and the rack (--rack runs only this); the website reads the song back.
if (args.includes('--rack')) {
  const run = await launch('--racktest'), results = run.stdout.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)), file = path.join(out, 'rack.mlab.zip');
  if (run.error) results.push({ step: 'app finished', ok: false, detail: `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` });
  const fixed = await wav('fixed.wav'), tracking = await wav('tracking.wav');
  results.push({ step: 'tracking export matches fixed playback sample for sample',
    ok: !!(fixed && tracking && fixed.rate === tracking.rate && fixed.ch.length === tracking.ch.length &&
      fixed.ch[0].some(v => Math.abs(v) > 0.0001) &&
      fixed.ch.every((ch, c) => ch.length === tracking.ch[c].length && ch.every((v, i) => v === tracking.ch[c][i]))) });
  const pinFile = path.join(out, 'pinned.mlab.zip');
  if (existsSync(pinFile)) {
    const project = JSON.parse(await (await JSZip.loadAsync(await readFile(pinFile))).file('project.json').async('string'));
    const params = Project.migrate(project).tracks[2].effects.find(e => e.type === 'browser-tube-pre')?.params;
    results.push({ step: 'website keeps pinned insert quality', ok: params?.studioQuality === 8 });
  } else results.push({ step: 'pin archive exists', ok: false });
  const tapeFile = path.join(out, 'tape.mlab.zip');
  if (existsSync(tapeFile)) {
    const song = JSON.parse(await (await JSZip.loadAsync(await readFile(tapeFile))).file('project.json').async('string'));
    const params = Project.migrate(song).tracks[2].effects.find(e => e.type === 'studio-tape')?.params;
    results.push({ step: 'website preserves Tape Machine', ok: params?.speed === 0 && params.wow === 20 && params.flutter === 10 && params.hiss === -70 && params.trim === -12 });
  } else results.push({ step: 'tape archive exists', ok: false });
  const sumFile = path.join(out, 'console.mlab.zip');
  if (existsSync(sumFile)) {
    const song = JSON.parse(await (await JSZip.loadAsync(await readFile(sumFile))).file('project.json').async('string'));
    const bus = Project.migrate(song).tracks.find(t => t.effects.some(e => e.type === 'studio-console'));
    const params = bus?.effects.find(e => e.type === 'studio-console')?.params;
    results.push({ step: 'website preserves Console Sum', ok: params?.drive === 18 && params.trim === -9 });
  } else results.push({ step: 'console archive exists', ok: false });
  const tubeFile = path.join(out, 'tube.mlab.zip');
  if (existsSync(tubeFile)) {
    const project = JSON.parse(await (await JSZip.loadAsync(await readFile(tubeFile))).file('project.json').async('string'));
    const params = Project.migrate(project).tracks[2].effects.find(e => e.type === 'browser-tube-pre')?.params;
    results.push({ step: 'website keeps analog controls', ok: params?.studioBias === -26 && params.studioCore === 65 && params.studioSag === 85 && params.studioModel === 2 });
  } else results.push({ step: 'triode: archive exists', ok: false });
  if (existsSync(file)) {
    const data = JSON.parse(await (await JSZip.loadAsync(await readFile(file))).file('project.json').async('string')), back = Project.migrate(data);
    results.push({ step: 'website keeps insert oversampling', ok: data.studioOversampling === 4 && back.studioOversampling === 4 });
    const units = p => JSON.stringify(p.tracks[2].effects.map(e => [e.type, e.params, e.bypass, e.wet])), places = p => JSON.stringify(p.tracks[2].pluginChain.filter(x => x.state?.host).map(x => [x.id, x.state.place]));
    results.push({ step: 'website keeps the units, their settings and where each VST3 goes', ok: units(back) === units(data) && places(back) === places(data) && units(back).includes('browser-kaleido'), detail: `${back.tracks[2].effects.map(e => e.type).join(', ')}; ${places(back)}` });
  } else results.push({ step: 'rack: saved song exists', ok: false });
  const bad = results.filter(r => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.step}${r.detail ? ` (${r.detail})` : ''}`);
  console.log(`\n${bad ? bad + ' failed' : `All ${results.length} passed`}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
}

// ── Safe recording (--takes runs only this): autosave, a real crash while recording, count-in, punch, takes, hearing yourself.
const lines = run => run.stdout.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)).concat(run.error ? [{ step: 'takes: app finished', ok: false, detail: `${run.error.signal || run.error.code} ${run.stderr.slice(-600)}` }] : []);
async function crash() {
  const home = path.join(out, 'crash'), results = [];
  await mkdir(home, { recursive: true });
  const flags = ['--taketest', '--song', songFile, '--out', home, '--device', option('--device'), ...(option('--effect') ? ['--effect', option('--effect')] : [])];
  const child = spawn(app, [...flags, '--crash']);
  let said = '';
  const recording = await new Promise(resolve => { child.stdout.on('data', d => { said += d; if (said.includes('"recording"')) resolve(said.includes('"ok": true') || said.includes('"ok":true')); }); child.on('exit', () => resolve(false)); setTimeout(() => resolve(false), 60000); });
  const began = Date.now();
  await new Promise(resolve => setTimeout(resolve, 9000));
  const ran = (Date.now() - began) / 1000;
  child.kill('SIGKILL');
  await new Promise(resolve => child.exitCode !== null || child.signalCode ? resolve() : child.on('exit', resolve));
  results.push({ step: 'recovery: the app was killed while recording', ok: recording && child.signalCode === 'SIGKILL', detail: said.trim().slice(-200) });
  const back = await new Promise(resolve => execFile(app, [...flags, '--recover'], { timeout: 120000, maxBuffer: 1 << 26 }, (error, stdout, stderr) => resolve({ error, stdout, stderr })));
  results.push(...lines(back));
  const file = path.join(home, 'crash-take.json'), saved = path.join(home, 'recovered.mlab.zip');
  if (existsSync(file)) {
    const clip = JSON.parse(await readFile(file, 'utf8')), take = await wav('crash/crash-take.wav'), mix = await wav('crash/recovered.wav');
    results.push({ step: 'recovery: almost nothing of the take is lost', ok: clip.duration > ran - 1, detail: `${clip.duration.toFixed(2)} s kept of about ${ran.toFixed(1)} s` });
    // The burst at 2.75 s, away from the notes' loudest starts, found by its shape.
    const off = lag(burstAlone(take.rate), take.ch[0], take.rate) / take.rate - clip.offset + clip.start * 0.5;
    results.push({ step: 'recovery: the take lines up with the song', ok: !!mix && Math.abs(off) < 0.002, detail: `${(off * 1000).toFixed(2)} ms off` });
  }
  if (existsSync(saved)) {
    const z = await JSZip.loadAsync(await readFile(saved)), data = JSON.parse(await z.file('project.json').async('string')), song = Project.migrate(data);
    results.push({ step: 'recovery: the website opens the recovered song', ok: song.tracks.length === 4 && data.audio.length === 2 && data.audio.every(a => z.file(a.file)) });
  }
  return results;
}
/** The song's noise as it should sound from the start of the song: bursts at 1.5 and 2.75 s. */
function burstAlone(rate) {
  return Float32Array.from({ length: rate * 4 }, (_, i) => { const at = (i / rate - 0.75) * RATE, k = Math.floor(at), part = at - k; return i < rate ? 0 : (burst[k] || 0) * (1 - part) + (burst[k + 1] || 0) * part; });
}
async function takes() {
  const jobs = [launch('--taketest', ['--part', 'keep']).then(lines)];
  if (option('--device')) jobs.push(crash());
  return (await Promise.all(jobs)).flat();
}
if (args.includes('--takes')) {
  const results = await takes(), bad = results.filter(r => !r.ok).length;
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.step}${r.detail ? ` (${r.detail})` : ''}`);
  console.log(`\n${bad ? bad + ' failed' : `All ${results.length} passed`}. Files: ${out}`);
  process.exit(bad ? 1 : 0);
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
const deskResults = args.includes('--phase1') ? [] : [...await desk(), ...await takes()];
if (!args.includes('--phase1')) { const c = await launch('--uitest', ['--close']); run.stdout += c.stdout; run.error ||= c.error; run.stderr += c.stderr; }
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
for (const r of deskResults) check(r.step, r.ok, r.detail);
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

const dry = await wav('dry.wav'), reopened = await wav('reopened.wav');
check('dry export exists', !!dry);
check('reopened export has audio', !!reopened && rms(reopened.ch[0]) > 1e-5);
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
if (option('--effect')) {
  // Isolate the first burst before MIDI and any later recorded material.
  const excerpt = w => w.ch[0].slice(w.rate, 2.5 * w.rate);
  for (const [label, render] of [['initial', await wav('effect.wav')], ['reopened', reopened]]) {
    const valid = dry && render && render.rate === dry.rate && render.ch[0].length >= 2.5 * render.rate;
    const delta = valid ? difference(excerpt(dry), excerpt(render)) : 0;
    check(label + ' export has audible processing', valid && rms(excerpt(render)) > 1e-5 && delta > 0.01,
      valid ? delta.toFixed(4) : 'missing, short or mismatched export');
  }
}
if (option('--instrument')) { const x = await wav('instrument.wav'), r = x?.rate; check('instrument plays the notes', !!x && rms(x.ch[0], Math.round(3.05 * r), 4 * r) > 1e-4, x ? rms(x.ch[0], Math.round(3.05 * r), 4 * r).toFixed(4) : 'missing'); }

// ── The website must still be able to open what the app saved, with nothing lost
const saved = path.join(out, 'saved.mlab.zip');
if (existsSync(saved)) {
  const z = await JSZip.loadAsync(await readFile(saved)), data = JSON.parse(await z.file('project.json').async('string')), back = Project.migrate(data);
  check('website opens the saved song', back.tracks[2].clips.length === 2 && back.tracks[0].clips[0].notes.length === 3);
  check('website effects are kept', back.tracks[2].effects[0]?.type === 'eq');
  check('every clip has its audio', data.tracks.flatMap(t => t.clips).filter(c => c.type === 'audio').every(c => z.file(data.audio.find(a => a.id === c.bufferId)?.file || '-')));
  if (option('--effect')) {
    const native = project => project.tracks[2].pluginChain.filter(p => p.format === 'native' && p.state.host === 'music-lab-studio');
    const original = native(data), resaved = native(Project.parse(Project.stringify(back)));
    check('website resaves the same plugin and state', original.length > 0 && original.length === resaved.length &&
      original.every((p, i) => p.state.data && p.pluginId === resaved[i].pluginId && p.state.data === resaved[i].state.data));
  }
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

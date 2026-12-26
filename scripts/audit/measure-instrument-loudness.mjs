// Measure the perceived loudness (EBU R128 integrated LUFS) of every bundled instrument
// recording and write it into assets/audio/instruments/manifest.json. Requires ffmpeg.
//
// The recordings were peak-normalized, which leaves notes of one instrument up to 16 dB apart in
// loudness (a breathy low viola root next to a bright high one). music-sampler.js reads these
// numbers to even out each bank's roots, and to hold up sustained notes whose recordings fade
// (a trumpet's loop is ~5 dB below its attack, so long brass chords used to sink under strings).
//
//   lufs       first 1.2 s: the attack and what a short note plays
//   loopLufs   1.3–3.8 s, sustained banks only: the loop a long note holds
//   level      what a note sounds like on average: lufs, or the mean of lufs and loopLufs
//   bank.level mean of its roots' level (the target each root is evened toward)
//
// Run after scripts/build/build-instrument-samples.py (which calls it).
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const dir = new URL('../../assets/audio/instruments/', import.meta.url);
const manifestUrl = new URL('manifest.json', dir);
const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));

async function lufs(file, from, seconds) {
  const args = ['-hide_banner', '-nostats'];
  if (from) args.push('-ss', String(from));
  args.push('-t', String(seconds), '-i', fileURLToPath(new URL(file, dir)), '-af', 'ebur128=framelog=quiet', '-f', 'null', '-');
  const { stderr } = await run('ffmpeg', args, { maxBuffer: 1 << 24 });
  const match = /\bI:\s+(-?[\d.]+) LUFS/.exec(stderr.slice(stderr.lastIndexOf('Summary')));
  const value = match ? Number(match[1]) : NaN;
  // ebur128 reports -70 for silence (or a window past the end of a short recording).
  return Number.isFinite(value) && value > -69 ? Math.round(value * 10) / 10 : null;
}

const jobs = [];
for (const bank of Object.values(manifest.banks)) for (const root of bank.roots) {
  jobs.push(async () => {
    root.lufs = await lufs(root.file, 0, 1.2);
    if (bank.sustain) {
      const loop = await lufs(root.file, 1.3, 2.5);
      if (loop != null) root.loopLufs = loop; else delete root.loopLufs;
    }
  });
}
const queue = jobs.slice();
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await queue.shift()(); }));

const round = (v) => Math.round(v * 10) / 10;
for (const [name, bank] of Object.entries(manifest.banks)) {
  bank.roots.forEach((r) => {
    if (r.lufs == null) delete r.level;
    else r.level = round(r.loopLufs != null ? (r.lufs + r.loopLufs) / 2 : r.lufs);
  });
  const values = bank.roots.map((r) => r.level).filter((v) => v != null);
  if (!values.length) throw new Error(name + ': no measurable recordings');
  delete bank.lufs;
  bank.level = round(values.reduce((a, b) => a + b, 0) / values.length);
}
await writeFile(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
console.log('loudness written for', jobs.length, 'recordings in', Object.keys(manifest.banks).length, 'banks');

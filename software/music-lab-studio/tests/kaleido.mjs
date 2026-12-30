#!/usr/bin/env node
/* Kaleido 8 without the app: checks the Mac's tables are up to date, then plays every algorithm, a run of programs and quick
 * changes through both engines and compares them.   node software/music-lab-studio/tests/kaleido.mjs */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const here = import.meta.dirname, DSP = createRequire(import.meta.url)(path.join(here, '../../../assets/js/kaleido-dsp.js')), dir = mkdtempSync(path.join(tmpdir(), 'kaleido-'));
const keys = Object.keys(DSP.PROGRAMS[0].params);
try {
  execFileSync(process.execPath, [path.join(here, '../tools/make-kaleido.mjs'), '--check'], { stdio: 'inherit' });
  const bin = path.join(dir, 'kaleido'), file = n => path.join(dir, n);
  execFileSync('clang++', ['-std=c++20', '-O2', '-Wall', '-ffp-contract=off', '-fsanitize=address,undefined', path.join(here, 'kaleido.cpp'), '-o', bin], { stdio: 'inherit' });
  const limits = execFileSync(bin, { encoding: 'utf8' }).trim(); console.log(`${limits === 'ok' ? 'ok  ' : 'FAIL'} limits`); if (limits !== 'ok') process.exitCode = 1;
  function compare(name, changes, rate = 48000, seconds = 1.5) {
    const n = Math.round(rate * seconds), sound = new Float32Array(n * 2); let seed = 5, a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      seed = seed * 16807 % 2147483647; const hiss = (seed / 1073741823.5 - 1) * .02, loud = .35 + .3 * Math.sin(i / rate * 9);
      a += (150 + 60 * Math.floor(i / rate * 3)) / rate; b += 331 / rate; let x = hiss, y = -hiss;
      for (let h = 1; h < 7; h++) { x += loud * Math.sin(6.283185307179586 * h * a) / h * .5; y += loud * Math.sin(6.283185307179586 * h * b) / h * .3; }
      sound[i] = x; sound[n + i] = y;
    }
    writeFileSync(file('in'), Buffer.from(sound.buffer));
    writeFileSync(file('set'), changes.map(([at, p]) => [Math.round(at * n), ...keys.map(k => DSP.normalize(p)[k])].join(' ')).join('\n') + '\n');
    execFileSync(bin, [String(rate), file('in'), file('set'), file('out')]);
    const bytes = readFileSync(file('out')), native = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    const unit = new DSP.Processor(rate, changes[0][1]), web = new Float32Array(n * 2), marks = [...changes.slice(1).map(([at, p]) => [Math.round(at * n), p]), [n]];
    let i = 0;
    for (const [end, p] of marks) { unit.process(sound.subarray(i, end), sound.subarray(n + i, n + end), web.subarray(i, end), web.subarray(n + i, n + end), end - i); i = end; if (p) unit.set(p); }
    let off = 0, power = 0;                       // the app fades the unit in over its first moments
    for (const ch of [0, n]) for (let k = Math.round(rate * .1); k < n; k++) { off += (web[ch + k] - native[ch + k]) ** 2; power += web[ch + k] ** 2; }
    const db = 10 * Math.log10(off / power + 1e-20), ok = db < -60 && power / n > 1e-4;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (difference ${db.toFixed(0)} dB)`); if (!ok) process.exitCode = 1;
  }
  DSP.ALGORITHMS.forEach((a, t) => t && compare(a.name, [[0, { ...DSP.load({}, 'a', t), aMix: 100, bType: 0 }]], [44100, 48000, 96000][t % 3]));
  for (const p of DSP.PROGRAMS) compare(p.name, [[0, p.params]]);
  compare('Changing programs while it plays', [0, 3, 7, 13, 15, 16].map((n, i) => [i / 6, DSP.PROGRAMS[n].params]), 48000, 3);
} finally { rmSync(dir, { recursive: true, force: true }); }

#!/usr/bin/env node
/* Live Choir's sound without the app: builds choir.cpp, runs its checks, then sings the same take through the website's processor and compares.
 *   node software/music-lab-studio/tests/choir.mjs */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const here = import.meta.dirname, dir = mkdtempSync(path.join(tmpdir(), 'choir-'));
try {
  const bin = path.join(dir, 'choir'), raw = path.join(dir, 'take.raw');
  execFileSync('clang++', ['-std=c++20', '-O2', '-Wall', '-fsanitize=address,undefined', path.join(here, 'choir.cpp'), '-o', bin], { stdio: 'inherit' });
  execFileSync(bin, { stdio: 'inherit' });
  execFileSync(bin, [raw]);
  const bytes = readFileSync(raw), native = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));

  const rate = 48000, size = rate * 3, input = new Float32Array(size);
  let phase = 0;
  for (let i = 0; i < size; i++) {
    phase += (180 + 20 * i / rate) / rate;
    let x = 0;
    for (let n = 1; n < 9; n++) x += Math.sin(6.283185307179586 * n * phase) / n;
    input[i] = x * .2;
  }
  let unit;
  vm.runInNewContext(readFileSync(path.join(here, '../../../assets/js/choir-processor.js'), 'utf8'), {
    sampleRate: rate, AudioWorkletProcessor: class { port = { postMessage() {} }; }, registerProcessor(_, P) { unit = new P(); } });
  const p = { mix: 85, glide: 20, width: 65, throat: 100, human: 0, breath: 100, hard: false, preserve: false,
    notes: [60, 64, 67], level: Array(6).fill(100), pan: Array(6).fill(0), cents: Array(6).fill(0) };
  const send = () => unit.port.onmessage({ data: { notes: p.notes, mix: p.mix / 100, glide: p.glide / 1000, hard: p.hard, preserve: p.preserve,
    throat: p.throat / 100, human: p.human / 100, breath: p.breath / 100, strips: p.notes.map((_, i, all) => ({ level: p.level[i] / 100, cents: p.cents[i],
      pan: Math.max(-1, Math.min(1, (p.pan[i] + (all.length > 1 ? p.width * (2 * i / (all.length - 1) - 1) : 0)) / 100)) })) } });
  send();
  const web = [new Float32Array(size), new Float32Array(size)];
  for (let i = 0; i < size; i += 128) {
    if (i === 48000) { Object.assign(p, { notes: [55, 60, 64, 71], preserve: true, throat: 120, human: 50, breath: 60 }); p.cents[1] = 12; p.level[2] = 40; send(); }
    if (i === 96000) { Object.assign(p, { notes: [62], hard: true, throat: 80 }); p.pan[0] = -40; send(); }
    unit.process([[input.subarray(i, i + 128)]], [web.map(c => c.subarray(i, i + 128))]);
  }
  // The app fades the effect in over the first moments, so compare from 0.1 s.
  let error = 0, power = 0;
  for (const ch of [0, 1]) for (let i = 4800; i < size; i++) { error += (web[ch][i] - native[ch * size + i]) ** 2; power += web[ch][i] ** 2; }
  const db = 10 * Math.log10(error / power);
  console.log(`${db < -40 ? 'ok  ' : 'FAIL'} the app and the website sing the same take (difference ${db.toFixed(1)} dB)`);
  if (!(db < -40)) process.exitCode = 1;
} finally { rmSync(dir, { recursive: true, force: true }); }

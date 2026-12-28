/* Lesson 6: the same event with and without feedback. The player runs to each thing with the engine's controller, the gate slides
   with the engine's own slide step, and the beacon is three real lamps. */
import { createCharacter } from '../rosetta3d/controller.mjs';
import { block, box, makeBody, makeScene, openStage } from './game-studio-stage.mjs';

const STEP = 1 / 60, HOLD = { words: 1.8, light: 1.6, flash: 0.5 };
const lamp = (id, y, color) => box(id, [-3, y, -1.6], [0.44, 0.44, 0.44], color, { solid: false, light: { kind: 'glow', color, power: 14, reach: 11 } });
const spikes = Array.from({ length: 12 }, (_, i) => box(`spike-${i}`, [-1.9 + (i % 4) * 0.34, 0.16, 1.5 + Math.floor(i / 4) * 0.34], [0.13, 0.42, 0.13], '#d3564b', { rot: [8 * ((i % 3) - 1), 45, 8 * ((i % 2) * 2 - 1)], solid: false }));
const YARD = makeScene('Feedback yard', [
  box('floor', [0, -0.5, 0], [44, 1, 26], '#6d8272'),
  block('back', -2.2, -3, 11.6, 0.3, 2.6, '#8a939c'), block('back-2', 7.6, -3, 3.2, 0.3, 2.6, '#8a939c'),
  block('post-l', 3.75, -3, 0.5, 0.6, 3.1, '#5d6b78'), block('post-r', 5.85, -3, 0.5, 0.6, 3.1, '#5d6b78'),
  box('door', [4.8, 1.25, -3], [1.7, 2.5, 0.2], '#c08a45'),
  block('pole', -3, -1.6, 0.16, 0.16, 2, '#3f4a55'), lamp('lamp-gold', 2.2, '#ffd166'), lamp('lamp-red', 2.7, '#ff6b5e'), lamp('lamp-green', 3.2, '#65d68f'),
  box('pit', [-1.4, 0.02, 1.85], [1.6, 0.04, 1.3], '#4a2f33', { solid: false }), ...spikes,
  box('cell', [2, 0.75, 1.7], [0.42, 0.42, 0.42], '#69e6ff', { rot: [45, 0, 35], solid: false, light: { kind: 'glow', color: '#69e6ff', power: 3, reach: 4 } }),
  block('panel', 3.1, -1.5, 0.7, 0.4, 1.1, '#3b86b8'),
], { spawn: { pos: [0.3, 0, 0.6], yaw: 20 }, sky: { time: 17.4, turn: 40, fog: 90, fill: 1.5 },
  vars: [], rules: [{ id: 'gate', when: { type: 'use', thing: 'panel', label: 'Power the gate' }, if: [], do: [{ type: 'slide', thing: 'door', by: [0, 2.35, 0], seconds: 1.5 }], else: [] }] });

/* Each event: where the player goes, what always happens, and what each kind of feedback adds. */
const EVENTS = {
  collect: { go: [2, 1.7], when: 'the player touches a “cell”', does: 'add 1 to Cells', tone: [660, 990], words: '', lamp: 'lamp-gold' },
  alert: { when: 'Guard: Chasing begins', does: '', tone: [420, 560], words: 'Stop right there!', lamp: 'lamp-red' },
  damage: { go: [-1.4, 1.8], when: 'the player touches a “spike”', does: 'take 1 heart', tone: [170, 80], words: 'Watch the floor!', lamp: 'lamp-red', hurt: true },
  win: { go: [3, -0.75], when: 'the player uses “Control panel”', does: 'finish the goal', tone: [523, 784, 1046], words: 'The gate has power!', lamp: 'lamp-green', door: true },
};
const HOME = [0.3, 0.6], POST = [-5.6, -0.6];

async function start(root) {
  const canvas = root.querySelector('canvas'), readout = root.querySelector('[data-feel-readout]');
  const opt = (name) => root.querySelector(`[data-feel-opt="${name}"]`).checked;
  readout.textContent = 'Press an event.';
  const stage = await openStage(canvas, YARD, { fov: 32 });
  const { world } = stage, player = createCharacter(world), guard = makeBody(), prev = [...player.pos];
  guard.pos = [POST[0], 0, POST[1]]; guard.yaw = 0.6;
  const lamps = ['lamp-gold', 'lamp-red', 'lamp-green'];
  for (const id of lamps) world.part(id).dark = true;
  const now = { cells: 0, hearts: 3, words: '', wordsLeft: 0, lampLeft: 0, flash: 0, cell: 0, alarm: 0, errand: null, rest: 0 };

  let audio = null;
  function tone(notes) {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
      notes.forEach((hz, i) => {
        const at = audio.currentTime + i * 0.12, osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = 'triangle'; osc.frequency.value = hz; osc.connect(gain); gain.connect(audio.destination);
        gain.gain.setValueAtTime(0.12, at); gain.gain.exponentialRampToValueAtTime(0.001, at + 0.3); osc.start(at); osc.stop(at + 0.32);
      });
    } catch { /* sound is blocked in this browser */ }
  }
  function happen(type) {
    const e = EVENTS[type], steps = [e.does];
    if (type === 'collect') { now.cells += 1; now.cell = 1.6; world.setOff('cell', true); steps.push('make it vanish'); }
    if (type === 'alert') { now.alarm = 2.2; world.slide(['door'], [0, 0, 0], 0.4); }
    if (e.hurt) { now.hearts = now.hearts > 1 ? now.hearts - 1 : 3; if (opt('flash')) now.flash = HOLD.flash; }
    if (opt('sound')) { tone(e.tone); steps.push('play a sound'); }
    if (opt('words') && e.words) { now.words = e.words; now.wordsLeft = HOLD.words; steps.push(`say “${e.words}”`); if (type === 'alert') stage.speak('guard', e.words); }
    if (opt('light')) { for (const id of lamps) world.part(id).dark = id !== e.lamp; now.lampLeft = HOLD.light; steps.push('switch the beacon on'); }
    if (e.door) { const smooth = opt('slide'); world.slide(['door'], [0, 2.35, 0], smooth ? 1.5 : 0.02); if (smooth) steps.push('slide the gate up'); }
    readout.textContent = `When ${e.when}: ${steps.filter(Boolean).join(', then ')}.`;
  }
  root.querySelectorAll('[data-feel-trigger]').forEach((b) => b.addEventListener('click', () => {
    const type = b.dataset.feelTrigger;
    if (type === 'win') world.slide(['door'], [0, 0, 0], 0.02);   // shut it first, so it can open again
    if (type === 'collect') { now.cell = 0; world.setOff('cell', false); }
    if (EVENTS[type].go) now.errand = { type, to: EVENTS[type].go, left: 2.5 }; else { now.errand = null; happen(type); }
  }));

  const step = () => {
    prev.splice(0, 3, ...player.pos);
    for (const key of ['wordsLeft', 'lampLeft', 'flash', 'alarm', 'rest']) now[key] = Math.max(0, now[key] - STEP);
    if (!now.lampLeft) for (const id of lamps) world.part(id).dark = true;
    if (now.cell > 0 && (now.cell -= STEP) <= 0) world.setOff('cell', false);
    const { errand } = now, to = errand?.to || HOME, x = to[0] - player.pos[0], z = to[1] - player.pos[2], far = Math.hypot(x, z);
    const go = errand ? far > 0.3 : !now.rest && far > 0.15, input = go ? { x: x / far, z: z / far, run: far > 0.8 } : { x: 0, z: 0, run: false };
    if (errand) { errand.left -= STEP; if (!go || errand.left <= 0) { now.errand = null; now.rest = 1.2; happen(errand.type); } }
    world.step(STEP); player.step(STEP, input);
    // The guard comes two steps closer, then goes back to the post.
    const aim = now.alarm > 0.9 ? [POST[0] + 2, POST[1] + 0.3] : POST, gx = aim[0] - guard.pos[0], gz = aim[1] - guard.pos[2], gap = Math.hypot(gx, gz), pace = now.alarm > 0.9 ? 3.6 : 1.4;
    guard.speed = gap > 0.05 ? Math.min(pace, gap / STEP) : 0; guard.state = guard.speed > 2.4 ? 'run' : guard.speed > 0 ? 'walk' : 'idle';
    if (guard.speed) { guard.pos[0] += gx / gap * guard.speed * STEP; guard.pos[2] += gz / gap * guard.speed * STEP; }
    const face = guard.speed ? Math.atan2(gx, gz) : now.alarm ? Math.atan2(player.pos[0] - guard.pos[0], player.pos[2] - guard.pos[2]) : 0.6, turn = Math.atan2(Math.sin(face - guard.yaw), Math.cos(face - guard.yaw));
    guard.yaw += turn * (1 - Math.exp(-10 * STEP)); guard.vel = [Math.sin(guard.yaw) * guard.speed, 0, Math.cos(guard.yaw) * guard.speed];
  };

  let lag = 0, shape = '';
  window.SimKit.loop((dt) => {
    lag += dt; while (lag >= STEP) { step(); lag -= STEP; }
    stage.size();
    const { ctx: g, width, height } = stage, size = `${width}x${height}`;
    if (size !== shape) { shape = size; stage.fit([[-6.2, 0, 2.2], [6.6, 0, 2.2], [-6.2, 3.2, -3], [6.6, 3.2, -3]], [0, 0.36, 1], [0.2, 1.1, 0], 0.95); }
    stage.people([{ id: 'player', color: '#2f7fd1', body: player, prev }, { id: 'guard', color: '#b8473d', body: guard }], dt, lag / STEP);
    stage.render(dt, { focus: [0, 0, 0] });
    stage.label(`Cells: ${now.cells}`, 10, 20, { align: 'left', color: '#ffe7a3' });
    stage.label('♥'.repeat(now.hearts) + '♡'.repeat(3 - now.hearts), 10, 44, { align: 'left', color: '#ff9c94' });
    if (now.wordsLeft > 0) {
      g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const wide = g.measureText(now.words).width + 32;
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(width / 2 - wide / 2, height - 48, wide, 34, 10); g.fill(); g.fillStyle = '#14303f'; g.fillText(now.words, width / 2, height - 30);
    }
    if (now.flash > 0) { g.fillStyle = `rgba(220,60,50,${now.flash / HOLD.flash * 0.3})`; g.fillRect(0, 0, width, height); }
  }, { el: canvas, maxDt: 0.1 });
}
document.querySelectorAll('[data-gs-lab="feedback"]').forEach((root) => start(root).catch((error) => console.warn(error)));

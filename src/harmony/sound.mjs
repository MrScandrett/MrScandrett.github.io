/* One player for every harmony tool, so the chord builder, the instrument deck and the progression studio sound alike and
 * starting one stops the others. Notes go through AudioKit and MusicSynth; a page without them gets a plain tone.
 */
export function createSound(root) {
  const stops = new Set();
  let turn = 0, live = [], own = null;

  const kit = () => root.AudioKit?.note && root.MusicSynth ? root.AudioKit : null;
  function context() {
    if (kit()) return kit().context();
    const Audio = root.AudioContext || root.webkitAudioContext;
    return (own ||= Audio ? new Audio() : null);
  }
  function stop() {
    turn++;
    const c = kit()?.peek?.() || own, now = c ? c.currentTime : 0;
    live.forEach(v => { try { v.kill(now); } catch { /* it already ended */ } });
    live = [];
    stops.forEach(fn => fn());
  }
  function tone(c, midi, at, length, level) {
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * .14, at + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(c.destination);
    osc.start(at); osc.stop(at + length + .02);
    return { kill: t => { gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(0, t, .012); osc.stop(t + .08); } };
  }
  // notes: [{ midi, at, length, level }], seconds from `start` on the audio clock.
  function schedule(notes, start, instrument) {
    const c = context();
    for (const n of notes) {
      const at = start + (n.at || 0), length = n.length || 1.3, level = n.level ?? .6;
      const v = kit() ? kit().note({ instrument, midi: n.midi, velocity: level, at, duration: length }) : tone(c, n.midi, at, length, level);
      if (v) live.push(v);
    }
    if (live.length > 240) live = live.slice(-160);
  }
  // Wakes the audio and loads the instrument. Gives the audio clock, or null if something else has started meanwhile.
  async function ready(instrument, pitches) {
    stop();
    const mine = turn, c = context();
    if (!c) throw new Error('Audio is unavailable in this browser.');
    await (kit() ? kit().resume() : c.resume());
    if (kit() && root.MusicSynth.prepare) await root.MusicSynth.prepare(c, [{ instrument, pitches }]);
    return mine === turn ? c : null;
  }
  async function play(notes, { instrument = 'piano' } = {}) {
    if (!notes.length) return false;
    const c = await ready(instrument, notes.map(n => n.midi));
    if (!c) return false;
    schedule(notes, c.currentTime + .03, instrument);
    return true;
  }
  // Several notes at once; `spread` staggers them like a strum.
  const chord = (midis, { spread = .012, length = 1.6, instrument } = {}) =>
    play(midis.map((midi, i) => ({ midi, at: i * spread, length, level: midis.length > 1 ? .58 : .75 })), { instrument });
  return { play, chord, ready, schedule, stop, context, onStop(fn) { stops.add(fn); return () => stops.delete(fn); } };
}

/*
 * sound — wood, stone, amber and animals, all synthesised; nothing downloads.
 * Audio starts on the first real key press or tap, and the on/off choice is remembered.
 */
const PREFERENCE = 'dinovalley.sound';

export function createSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  let enabled = true;
  try {
    enabled = localStorage.getItem(PREFERENCE) !== 'off';
  } catch {
    // Private windows may refuse storage; sound just starts on.
  }
  let context;
  let master;
  let hiss;

  function unlock() {
    if (!enabled || !Context) return;
    try {
      if (!context) {
        context = new Context();
        master = context.createGain();
        master.gain.value = 0.3;
        master.connect(context.destination);
        hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = hiss.getChannelData(0);
        for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {
      // Sound is a bonus; the game never depends on it.
    }
  }

  function envelope(at, attack, length, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(master);
    return gain;
  }

  function tone({ delay = 0, from, to = from, length, volume, type = 'sine', attack = 0.005, muffle = 0 }) {
    const at = context.currentTime + 0.005 + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = envelope(at, attack, length, volume);
    if (muffle) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = muffle;
      oscillator.connect(filter).connect(gain);
    } else {
      oscillator.connect(gain);
    }
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }

  function rustle({ delay = 0, frequency, length, volume, q = 0.8, attack = 0.005 }) {
    const at = context.currentTime + 0.005 + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = hiss;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    source.connect(filter).connect(envelope(at, attack, length, volume));
    source.start(at, Math.random() * 0.4);
    source.stop(at + length + 0.02);
  }

  const VOICES = {
    knock() {
      tone({ from: 310, to: 170, length: 0.08, volume: 0.25 });
      rustle({ frequency: 1500, length: 0.04, volume: 0.2 });
    },
    wood() {
      [0, 0.07, 0.11].forEach((delay, i) => rustle({ delay, frequency: 900 + i * 500, length: 0.06, volume: 0.5, q: 2 }));
      tone({ from: 190, to: 90, length: 0.13, volume: 0.35, type: 'triangle' });
    },
    amber() {
      [1318, 1976, 2637].forEach((from, i) => tone({ delay: i * 0.05, from, length: 0.5 - i * 0.08, volume: 0.13 }));
    },
    ferns() {
      [0, 0.08, 0.15].forEach((delay) => rustle({ delay, frequency: 4200, length: 0.11, volume: 0.2, q: 0.5, attack: 0.03 }));
    },
    eggs() {
      tone({ from: 880, to: 760, length: 0.09, volume: 0.25 });
      tone({ delay: 0.1, from: 1170, to: 1040, length: 0.14, volume: 0.22 });
    },
    gear() {
      [392, 523, 659].forEach((from, i) => tone({ delay: i * 0.1, from, length: 0.5, volume: 0.16, type: 'triangle' }));
    },
    dig() {
      [0, 0.16].forEach((delay) => rustle({ delay, frequency: 520, length: 0.14, volume: 0.6, q: 0.6, attack: 0.03 }));
    },
    build() {
      [0, 0.17, 0.34].forEach((delay) => {
        tone({ delay, from: 150, to: 70, length: 0.14, volume: 0.5 });
        rustle({ delay, frequency: 1300, length: 0.05, volume: 0.35, q: 2 });
      });
    },
    trust() {
      // A slow rumble in the chest of something large and content.
      tone({ from: 78, to: 96, length: 0.7, volume: 0.4, type: 'triangle', attack: 0.16 });
      tone({ delay: 0.06, from: 156, to: 190, length: 0.5, volume: 0.1, attack: 0.16 });
    },
    call() {
      // Parasaurolophus: a long low note through a hollow crest.
      tone({ from: 130, to: 208, length: 1.1, volume: 0.22, type: 'sawtooth', attack: 0.2, muffle: 520 });
      tone({ delay: 0.5, from: 208, to: 150, length: 1.1, volume: 0.2, type: 'sawtooth', attack: 0.2, muffle: 480 });
    },
    hurt() {
      tone({ from: 120, to: 38, length: 0.9, volume: 0.55, type: 'sawtooth', attack: 0.04, muffle: 420 });
      rustle({ frequency: 260, length: 0.8, volume: 0.7, q: 0.7, attack: 0.05 });
    },
    step(strength) {
      tone({ from: 58, to: 27, length: 0.3, volume: 0.15 + strength * 0.7 });
    },
    triumph() {
      [196, 262, 330, 392, 523].forEach((from, i) =>
        tone({ delay: i * 0.16, from, length: 0.9, volume: 0.2, type: 'sawtooth', attack: 0.05, muffle: 900 })
      );
    },
  };

  function play(name, strength = 1) {
    if (!enabled || !context || context.state !== 'running' || document.hidden) return;
    VOICES[name]?.(strength);
  }

  function setEnabled(next) {
    enabled = next;
    try {
      localStorage.setItem(PREFERENCE, enabled ? 'on' : 'off');
    } catch {
      // Not remembered this time.
    }
    if (enabled) unlock();
    if (master) master.gain.value = enabled ? 0.3 : 0;
  }

  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }

  return { play, setEnabled, isEnabled: () => enabled };
}

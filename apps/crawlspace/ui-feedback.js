/* Quiet, synthesized interface foley. No downloads or autoplay. This module
 * is isolated from the simulation (even its noise has its own private seed).
 * A stored preference controls the UI only, not the player's saved run. */
const PREF = "crawlspace.uiSound";
const MENU_BUTTONS = new Set(["menuBtn", "startBtn", "againBtn", "resumeBtn"]);

export function createUiFeedback(dialog, soundToggle) {
  let enabled = true;
  try { enabled = localStorage.getItem(PREF) !== "off"; } catch { /* private storage */ }
  soundToggle.checked = enabled;
  const Audio = window.AudioContext || window.webkitAudioContext;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let context, master, noise, resuming, pending;
  let lastHover = -Infinity;

  // A deterministic noise buffer, reused for rustling leather and iron.
  function makeNoise() {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .45), context.sampleRate);
    const samples = buffer.getChannelData(0);
    let seed = 0xc45c5ca9;
    for (let i = 0; i < samples.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      samples[i] = (seed >>> 0) / 2147483648 - 1;
    }
    return buffer;
  }

  function unlock() {
    if (!enabled || !Audio) return;
    try {
      if (!context) {
        context = new Audio();
        master = context.createGain();
        master.gain.value = .16; // quiet interface sounds, even at maximum volume
        master.connect(context.destination);
        noise = makeNoise();
      }
      if (context.state === "suspended" && !resuming) {
        resuming = context.resume().then(() => {
          resuming = undefined;
          const sound = pending;
          pending = undefined;
          if (sound && enabled && context.state === "running") speak(sound);
        }).catch(() => { resuming = undefined; pending = undefined; });
      }
    } catch { /* audio is optional; UI must always work */ }
  }

  const envelope = (node, at, duration, amplitude) => {
    node.gain.setValueAtTime(.0001, at);
    node.gain.exponentialRampToValueAtTime(amplitude, at + .006);
    node.gain.exponentialRampToValueAtTime(.0001, at + duration);
  };

  function thud(at, start, end, duration, volume) {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(start, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    envelope(gain, at, duration, volume);
    osc.connect(gain); gain.connect(master);
    osc.start(at); osc.stop(at + duration + .01);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  function scrape(at, frequency, duration, volume, q = .8) {
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = noise;
    filter.type = "bandpass"; filter.frequency.value = frequency; filter.Q.value = q;
    envelope(gain, at, duration, volume);
    source.connect(filter); filter.connect(gain); gain.connect(master);
    source.start(at); source.stop(at + duration + .01);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  function speak(kind) {
    const t = context.currentTime + .006;
    // No bright beeps: soft leather, an iron latch, and a low gate impact.
    if (kind === "hover") {
      scrape(t, 880, .065, .035, .7);
    } else if (kind === "latch") {
      thud(t, 146, 62, .11, .13);
      scrape(t + .012, 950, .075, .08, 1.2);
      thud(t + .025, 520, 290, .065, .027);
    } else if (kind === "gate-open") {
      scrape(t, 280, .25, .11, .6);
      thud(t + .03, 78, 41, .21, .13);
      thud(t + .13, 155, 86, .11, .065);
    } else if (kind === "gate-close") {
      scrape(t, 420, .17, .08, .6);
      thud(t + .08, 112, 38, .21, .20);
      scrape(t + .09, 700, .09, .08, 1.4);
    }
  }

  function play(kind) {
    if (!enabled || !context || !master || !noise || document.hidden) return;
    try {
      if (context.state === "running") speak(kind);
      else if (resuming && kind !== "hover") pending = kind;
    } catch { /* sound can never break an input action */ }
  }

  // The first trusted interaction starts the context; opening the initial
  // menu on page load is silent. Hover never tries to unlock audio.
  function activate(event) { if (event.isTrusted) unlock(); }
  document.addEventListener("pointerdown", activate, { capture: true, passive: true });
  document.addEventListener("keydown", activate, { capture: true });
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
    const surface = event.target.closest("button, summary, label.kind");
    if (!surface || surface.contains(event.relatedTarget) || performance.now() - lastHover < 135) return;
    lastHover = performance.now();
    play("hover");
  }, { passive: true });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const surface = event.target.closest("button, summary");
    if (!surface || MENU_BUTTONS.has(surface.id)) return;
    play("latch");
  });
  dialog.addEventListener("change", (event) => {
    if (event.target === soundToggle) {
      enabled = soundToggle.checked;
      try { localStorage.setItem(PREF, enabled ? "on" : "off"); } catch { /* optional */ }
      if (enabled && event.isTrusted) unlock();
      if (master) master.gain.setTargetAtTime(enabled ? .16 : 0, context.currentTime, .015);
      if (enabled) play("latch");
    } else if (event.target.matches?.('input[type="radio"], input[type="checkbox"]')) {
      play("latch");
    }
  });

  // The menu stays still. Only reflected light follows the pointer, and
  // reduced-motion/touch users get an entirely static material.
  dialog.addEventListener("pointermove", (event) => {
    if (reduced.matches || event.pointerType !== "mouse") return;
    const rect = dialog.getBoundingClientRect();
    dialog.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width * 100).toFixed(1)}%`);
    dialog.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height * 100).toFixed(1)}%`);
  }, { passive: true });
  const resetLight = () => {
    dialog.style.removeProperty("--mx");
    dialog.style.removeProperty("--my");
  };
  dialog.addEventListener("pointerleave", resetLight);
  reduced.addEventListener?.("change", resetLight);
  return { play };
}

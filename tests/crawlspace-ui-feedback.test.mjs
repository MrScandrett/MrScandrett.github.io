import test from "node:test";
import assert from "node:assert/strict";
import { createUiFeedback } from "../student-projects/Mr. Scandrett/crawlspace/ui-feedback.js";

// A narrow Web Audio stand-in, so the activation/mute contract can also be
// checked in CI environments that do not provide speakers or a real browser.
test("Crawlspace's foley requires a gesture and respects the persisted mute setting", () => {
  const descriptors = new Map();
  const replace = (name, value) => {
    descriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  };
  const capture = new Map(), changes = new Map(), saved = new Map();
  let contexts = 0, starts = 0;
  const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} };
  function node() {
    return { gain: { ...param }, frequency: { ...param }, Q: { ...param },
      connect() {}, disconnect() {}, start() { starts++; }, stop() {}, onended: null };
  }
  class Audio {
    constructor() {
      contexts++;
      this.state = "running"; this.sampleRate = 100; this.currentTime = 1; this.destination = {};
    }
    createGain() { return node(); }
    createBufferSource() { return node(); }
    createBiquadFilter() { return node(); }
    createOscillator() { return node(); }
    createBuffer(_channels, length) { return { getChannelData() { return new Float32Array(length); } }; }
  }
  try {
    replace("window", { AudioContext: Audio });
    replace("document", { hidden: false, addEventListener(name, fn) { capture.set(name, fn); } });
    replace("matchMedia", () => ({ matches: false, addEventListener() {} }));
    replace("localStorage", {
      getItem: (k) => saved.get(k) ?? null,
      setItem: (k, v) => saved.set(k, v),
    });
    const dialog = { addEventListener(name, fn) { changes.set(name, fn); }, style: { removeProperty() {} } };
    const toggle = { checked: false };

    const feedback = createUiFeedback(dialog, toggle);
    assert.equal(toggle.checked, true);
    feedback.play("gate-open");
    capture.get("pointerdown")({ isTrusted: false });
    assert.equal(contexts, 0, "page load and synthetic input cannot start sound");

    capture.get("pointerdown")({ isTrusted: true });
    assert.equal(contexts, 1);
    feedback.play("gate-open");
    assert.ok(starts > 0, "a trusted gesture enables synthesized foley");

    toggle.checked = false;
    changes.get("change")({ target: toggle, isTrusted: true });
    const silent = starts;
    feedback.play("gate-close");
    assert.equal(starts, silent);
    assert.equal(saved.get("crawlspace.uiSound"), "off");
    const reloadedToggle = { checked: true };
    createUiFeedback(dialog, reloadedToggle);
    assert.equal(reloadedToggle.checked, false, "mute survives reopening the game");
    assert.equal(contexts, 1, "opening muted UI must not create another context");
  } finally {
    for (const [name, original] of descriptors) {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    }
  }
});

// Short interface sounds positioned relative to the viewer at selection time.
export function selectionAudio(THREE, renderer, camera) {
  const button = document.getElementById('scene-sound');
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    button.hidden = true;
    return () => {};
  }
  let ctx, enabled = false;
  function cue(object, frequency = 620) {
    if (!enabled || ctx.state !== 'running' || document.hidden) return;
    const listener = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
    const point = object && listener.worldToLocal(object.getWorldPosition(new THREE.Vector3()));
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(frequency * .68, t + .11);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.055, t + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .16);
    osc.connect(gain);
    if (point && ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = point.normalize().x;
      gain.connect(pan).connect(ctx.destination);
    } else gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + .17);
  }
  button.onclick = async () => {
    button.disabled = true;
    try {
      ctx ??= new Context();
      if (enabled) await ctx.suspend();
      else await ctx.resume();
      enabled = ctx.state === 'running';
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? 'Sound on' : 'Sound off';
      cue(null);
    } catch {
      enabled = false;
      button.textContent = 'Retry sound';
      button.setAttribute('aria-pressed','false');
    } finally { button.disabled = false; }
  };
  return cue;
}

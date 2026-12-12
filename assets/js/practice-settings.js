(() => {
  const key = 'steam.music.settings.v1';
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }
  function write(changes) {
    try { localStorage.setItem(key, JSON.stringify({...read(), ...changes})); } catch {}
  }
  window.PracticeSettings = {key,read,write};
  const tempo = document.getElementById('pcTempo'), tonic = document.getElementById('pcKey');
  if (!tempo || !tonic) return;
  const prefs = read();
  if (prefs.tempo) tempo.value = prefs.tempo;
  if (prefs.tonic != null && tonic.options.length) {
    tonic.value = prefs.tonic;
    tonic.dispatchEvent(new Event('change'));
  }
  tempo.addEventListener('change', () => {
    if (tempo.value && tempo.checkValidity()) write({tempo:+tempo.value});
  });
  tonic.addEventListener('change', () => write({tonic:+tonic.value}));
})();

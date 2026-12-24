// Shared entry point. The listening shell owns the audio; pages inside it borrow its controls.
const base = new URL('../../', import.meta.url);
const storageKey = 'classroomos-music-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
let tracks = [];
let selected = saved.track || 'satie-1';
let noise = typeof saved.noise === 'string' ? saved.noise : null;
let volume = Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : 0.5;
let host;
try { if (parent !== window && parent.SiteMusic?.isHost) host = parent.SiteMusic; } catch {}

function open({ play = false, track, time = 0 } = {}) {
  if (host) {
    if (track) host.select(track, play, time);
    host.expand(true);
    return;
  }
  const url = new URL('listen.html', base);
  url.searchParams.set('browse', location.pathname + location.search + location.hash);
  // Leave the recording unnamed when the player's last source was a noise generator, so it resumes that.
  const chosen = track || selected;
  if (track || !noise) url.searchParams.set('track', chosen);
  if (play) url.searchParams.set('play', '1');
  if (time) url.searchParams.set('time', String(time));
  try { localStorage.setItem(storageKey, JSON.stringify({ ...saved, track: chosen, volume })); } catch {}
  location.assign(url);
}
function snapshot() {
  // Same shape as the player's noiseTrack(), without loading noise-colors.mjs on every page.
  const generator = noise && { id: `noise-${noise}`, title: `${noise[0].toUpperCase()}${noise.slice(1)} noise`, composer: 'Noise generator', noise: true };
  return host ? host.snapshot() : { track: generator || tracks.find(t => t.id === selected), playing: false, volume };
}
function notify() { window.dispatchEvent(new CustomEvent('site-music-change', { detail: snapshot() })); }
export const SiteMusic = host || {
  open, snapshot,
  toggle: () => open({ play: true }),
  previous: () => move(-1), next: () => move(1),
  setVolume(value) { volume = Math.min(1, Math.max(0, Number(value))); notify(); },
};
window.SiteMusic = SiteMusic;
const css = document.createElement('link');
css.rel = 'stylesheet'; css.href = new URL('assets/css/site-music.css', base);
document.head.append(css);
function move(direction) {
  if (!tracks.length) return;
  const index = Math.max(0, tracks.findIndex(t => t.id === selected));
  selected = tracks[(index + direction + tracks.length) % tracks.length].id;
  noise = null;
  notify();
}

if (host) {
  const forward = () => notify();
  parent.addEventListener('site-music-change', forward);
  window.addEventListener('pagehide', () => parent.removeEventListener('site-music-change', forward));
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    parent.addEventListener('site-music-change', forward);
    forward();
  });
  // Lesson recordings and Web Audio labs take the foreground when the visitor explicitly starts one.
  document.addEventListener('play', event => { if (event.target.matches('audio, video')) host.pause(); }, true);
  window.addEventListener('audiokit:play', () => host.pause());
  const sync = () => host.syncNavigation();
  addEventListener('hashchange', sync);
  addEventListener('popstate', sync);
  const origPushState = history.pushState;
  if (origPushState) {
    history.pushState = function () {
      const out = origPushState.apply(this, arguments);
      sync();
      return out;
    };
  }
  sync();
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href);
    if (/^https?:$/.test(url.protocol) && url.origin !== location.origin && !anchor.target) {
      anchor.target = '_blank'; anchor.rel = 'noopener';
    }
    if (url.origin === location.origin && ['_top', '_parent'].includes(anchor.target)) anchor.target = '_self';
  }, true);
} else {
  const launcher = document.createElement('a');
  launcher.className = 'site-music-launcher';
  launcher.href = new URL('listen.html', base);
  launcher.textContent = '♫ Music';
  launcher.setAttribute('aria-label', 'Open website music player');
  launcher.addEventListener('click', event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); open(); } });
  if (!document.getElementById('mPlayBtn')) { document.body.append(launcher); stepAside(launcher); }
}

// The floating button hides while it sits on something you can press. The header's Music button is still there, so
// a page without one keeps the floating button.
function stepAside(launcher) {
  const controls = 'a[href], button, input, select, textarea, summary, [role=button], [role=tab], [role=slider]';
  let timer = 0;
  const look = () => {
    timer = 0;
    const box = launcher.getBoundingClientRect();
    if (!box.width || !document.querySelector('.nav-music-btn')) { launcher.classList.remove('is-aside'); return; }
    let covers = false;
    for (let x = 0; x <= 4 && !covers; x++) for (let y = 0; y <= 2 && !covers; y++) {
      covers = document.elementsFromPoint(box.left + 2 + (box.width - 4) * x / 4, box.top + 2 + (box.height - 4) * y / 2)
        .some(el => { const control = el.closest(controls); return control && control !== launcher; });
    }
    launcher.classList.toggle('is-aside', covers && document.activeElement !== launcher);
  };
  const soon = () => { timer ||= setTimeout(look, 150); };
  addEventListener('scroll', soon, { passive: true, capture: true });
  addEventListener('resize', soon, { passive: true });
  addEventListener('load', soon);
  document.addEventListener('click', soon, true);
  document.addEventListener('toggle', soon, true);
  soon();
  setTimeout(soon, 2500); // sims and panels that build themselves
}

// Make the same library reachable from each existing lesson player without duplicating metadata.
async function boot() {
  try {
    const response = await fetch(new URL('data/recording-library.json', base));
    if (!response.ok) throw new Error('Recording library unavailable');
    tracks = (await response.json()).tracks;
    if (!tracks.some(t => t.id === selected)) selected = tracks[0]?.id;
    document.querySelectorAll('.fl-player').forEach(player => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'music-continue';
      button.textContent = 'Keep listening while exploring';
      button.addEventListener('click', () => {
        const audio = player.querySelector('audio');
        const track = tracks.find(t => t.src === audio?.src || t.fallback === audio?.src);
        if (!track) return;
        const time = audio.currentTime;
        audio.pause();
        open({ track: track.id, play: true, time });
      });
      player.append(button);
    });
    notify();
  } catch {
    // The launcher still opens the player, which offers a visible retry message.
  }
}
boot();

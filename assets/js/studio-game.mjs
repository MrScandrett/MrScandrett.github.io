// Include sim-kit.js and this module, then <studio-game level="rover" title="Rover course"></studio-game>.
const studio = new URL('../../game-studio.html', import.meta.url);

export async function starterProject(id) {
  const { LEVELS } = await import('./rosetta3d/starter-levels.mjs');
  const { collectWorld, packProject } = await import('./rosetta3d/project.mjs');
  const resolve = key => Object.hasOwn(LEVELS, key) ? LEVELS[key].scene : null;
  if (!resolve(id)) throw new Error('Unknown level');
  const [first, ...linked] = collectWorld(id, resolve(id), resolve);
  const response = await fetch(new URL('../models/animation-studio/quaternius-human.glb', import.meta.url));
  if (!response.ok) throw new Error('Missing character');
  return packProject(first, {
    bytes: new Uint8Array(await response.arrayBuffer()), filename: 'practice-dummy.glb', slots: {}, height: 1.7
  }, {}, linked);
}

class StudioGame extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const id = this.getAttribute('level');
    const url = new URL(studio);
    url.searchParams.set('level', id);
    root.innerHTML = `
      <style>
        :host{display:block;margin:1rem 0}
        section{background:#10233a;color:#eef7ff;border-radius:14px;overflow:hidden;font:500 1rem/1.45 system-ui}
        nav{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem;padding:.8rem}
        button,a{box-sizing:border-box;display:inline-flex;justify-content:center;align-items:center;min-height:44px;padding:.55rem .85rem;border:1px solid #7890a6;border-radius:9px;background:#19354e;color:inherit;font:600 .94rem/1.35 system-ui;text-decoration:none;cursor:pointer}
        [hidden]{display:none}
        button:first-child{background:#94ebc7;color:#10233a}
        :is(button,a):hover{border-color:white}
        :focus-visible{outline:3px solid #ffdb83;outline-offset:2px}
        p{margin:0;padding:0 1rem .9rem;font-size:.9rem;color:#d1e1ef}
        iframe{display:block;border:none;width:100%;height:clamp(340px,65svh,680px)}
        @media print{:host{display:none}}
      </style>
      <section><nav aria-label="Game controls">
        <button type="button">▶ Play</button>
        <a target="_blank" rel="noopener">Remix in Game Studio ↗</a>
        <button type="button">Download project</button>
        <button type="button" hidden>Full screen</button>
      </nav>
      <p>Move with WASD, the touch stick or a gamepad. Remix opens Build mode. Your first edit creates a copy.</p>
      <span role="status"></span></section>`;
    const section = root.querySelector('section');
    const [play, download, full] = root.querySelectorAll('button');
    root.querySelector('a').href = url + '&build';
    const status = root.querySelector('[role=status]');
    let frame;
    this.togglePlay = () => {
      if (frame) {
        frame.remove();
        frame = null;
        full.hidden = true;
        play.textContent = '▶ Play';
        this.dispatchEvent(new Event('gameclose'));
        return;
      }
      frame = document.createElement('iframe');
      frame.title = this.title || 'Game Studio 3D';
      frame.allow = 'gamepad; fullscreen';
      frame.src = url + '&embed';
      section.append(frame);
      full.hidden = false;
      play.textContent = 'Close game';
    };
    play.onclick = this.togglePlay;
    full.onclick = async () => {
      try { await frame.requestFullscreen(); }
      catch { window.open(frame.src, '_blank', 'noopener'); }
    };
    download.onclick = async () => {
      download.disabled = true;
      status.textContent = 'Preparing project…';
      try {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(await starterProject(id));
        link.download = id + '.game3d';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        status.textContent = 'Open the .game3d file in Game Studio to edit a copy.';
      } catch {
        status.textContent = 'Project unavailable. Check your connection and try again.';
      } finally { download.disabled = false; }
    };
  }
}
customElements.define('studio-game', StudioGame);

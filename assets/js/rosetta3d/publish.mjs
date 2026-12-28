// Build from the same player used for playtesting. No server or build tools on the student's machine.
import { HEALTH } from './quest.mjs';
import { goalsOf } from './rules.mjs';

export function exportScene(scene, { difficulty, win }) {
  const copy = { ...scene };
  if (difficulty) copy.health = { ...(scene.health || HEALTH), hearts: difficulty === 'easy' ? 5 : 1 };
  if (win) copy.zones = scene.zones.map(z => z.area ? z : { ...z, bonus: win === 'free' });
  return copy;
}

const root = new URL('../../../', import.meta.url);
async function resource(path) {
  const response = await fetch(new URL(path, root));
  if (!response.ok) throw new Error('Could not load ' + path);
  return response;
}
const read = async path => (await resource(path)).text();
function encode(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 24576) text += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return text;
}
const base64 = async blob => encode(new Uint8Array(await blob.arrayBuffer()));
const binary = async path => 'data:application/octet-stream;base64,' + await base64(await resource(path));
const js = text => 'data:text/javascript;base64,' + encode(new TextEncoder().encode(text));

// Give each module a stable bare name. The import map shares dependencies, including cycles.
export async function playerModules() {
  const imports = {};
  async function visit(path) {
    if (Object.hasOwn(imports, path)) return;
    imports[path] = null;
    const deps = [];
    let source = await read(path);
    if (!path.startsWith('assets/vendor/')) {
      source = source.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.\.?\/[^'"]+\.m?js)\2/g,
        (match, prefix, quote, relative) => {
          const dep = new URL(relative, new URL(path, root)).href.slice(root.href.length);
          if (dep === 'assets/js/rosetta3d/engine-export.mjs' || dep === 'assets/js/rosetta3d/editor.mjs' || dep === 'assets/js/rosetta3d/publish.mjs') return match;
          deps.push(dep);
          return prefix + quote + dep + quote;
        });
    }
    imports[path] = js(source);
    await Promise.all(deps.map(visit));
  }
  await visit('assets/js/game-studio.mjs');
  return imports;
}

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const style = `
body{margin:0;background:#0c1821;color:white;font:16px/1.5 system-ui}
.gs{height:100vh;height:100dvh}
.gs .gs-toolbar,.gs .gs-panel,.gs .gs-keys,.gs .gs-hud,.gs .gs-bar{display:none}
.gs .gs-layout{grid-template-columns:100%;grid-template-rows:100%}
.gs .gs-stage{padding:0}
.gs .gs-canvas-wrap{border-radius:0;min-height:0;height:100%}
#cover{position:fixed;inset:0;overflow:auto;background:radial-gradient(ellipse at top right,#225958,transparent 65%),#0c1821;display:grid;place-items:center}
#cover article{width:min(88vw,36rem);padding:2rem 0;overflow-wrap:anywhere}
#cover h1{font-size:clamp(2rem,7vw,4rem);line-height:1.06;margin:.25em 0}
#cover b{color:#87e4c4;letter-spacing:.12em;font-size:.8rem}
#cover p{white-space:pre-wrap}
#cover small{display:block;color:#bfd4db;margin:1rem 0}
#cover button{padding:.85rem 2rem;border:0;border-radius:2rem;background:#98efc1;color:#092b26;font:bold 1.1rem system-ui;cursor:pointer}
#cover button:focus-visible{outline:3px solid white;outline-offset:4px}
`;

export async function playable(project, details, scene) {
  const [imports, page, css, sim, dummy, wrapper, wasm, packed] = await Promise.all([
    playerModules(), read('game-studio.html'), read('assets/css/game-studio.css'), read('assets/js/sim-kit.js'),
    binary('assets/models/animation-studio/quaternius-human.glb'), binary('assets/vendor/draco/draco_wasm_wrapper.js'),
    binary('assets/vendor/draco/draco_decoder.wasm'), base64(project)
  ]);
  // Use pristine controls as binding targets. Never serialize the live editor or its other projects.
  const main = new DOMParser().parseFromString(page, 'text/html').querySelector('main.gs');
  if (!main?.querySelector('#gs-export')) throw new Error('Refresh Game Studio and try again.');
  main.querySelectorAll('script,link').forEach(node => node.remove());
  main.querySelector('#gs-keys').textContent = 'Move with WASD or the stick. Jump with Space. F for action.';
  const required = goalsOf(scene).filter(z => !z.bonus);
  const objective = required.length ? 'Complete ' + required.length + (required.length === 1 ? ' goal' : ' goals') : 'Free play';
  const title = escape(details.title);
  return new Blob([`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<!-- Three.js
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
-->
<style>${css}\n${style}</style>
<script type="importmap">${JSON.stringify({ imports })}</script></head>
<body><div id="player" hidden>${main.outerHTML}</div>
<div id="cover"><article><b>GAME STUDIO 3D</b><h1>${title}</h1>
${details.author ? '<p>By ' + escape(details.author) + '</p>' : ''}
<p>${escape(details.story)}</p>
<strong>${details.levelCount > 1 ? Number(details.levelCount) + ' linked levels · Start in ' : ''}${escape(scene.name)} · ${objective}${scene.health ? ' · ♥ ' + scene.health.hearts : ''}</strong>
<small>WASD or arrows to move · Shift to run · Space to jump · C to crouch · G to pick up · F to interact · 1–9 for items · Drag to look · V for camera · R to restart the level · N or tap a destination to travel</small>
<small>Rover · Stand on it and press X, tap Drive or click the left stick. Steer with movement controls and brake with C, Brake or gamepad B.</small>
<small>Touch controls appear on touchscreens. Drag to look and pinch to zoom.</small>
<button id="begin" autofocus>Play game</button><p role="status" id="error"></p>
<small>Built with Three.js · Practice model by Quaternius</small></article></div>
<script src="${js(sim)}"></script>
<script>
document.getElementById('begin').onclick = async function () {
  this.disabled = true;
  try {
    const data = atob('`, packed, `');
    const bytes = new Uint8Array(data.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = data.charCodeAt(i);
    window.studioPlayer = { project: new Blob([bytes]), dummy: '${dummy}',
      decoder: { 'draco_wasm_wrapper.js': '${wrapper}', 'draco_decoder.wasm': '${wasm}' } };
    document.getElementById('player').hidden = false;
    await import('assets/js/game-studio.mjs');
    document.getElementById('cover').remove();
  } catch (error) {
    document.getElementById('player').hidden = true;
    document.getElementById('error').textContent = 'Open this file in a modern browser with WebGL. ' + error.message;
    this.disabled = false;
  }
};
</script></body></html>`], { type: 'text/html;charset=utf-8' });
}

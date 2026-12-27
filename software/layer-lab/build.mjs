import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import JSZip from 'jszip';
import { SAMPLES } from '../../assets/js/lessons/layer-lab/io.mjs';

const root = new URL('../../', import.meta.url);
const photos = {};
for (const sample of SAMPLES.filter(s => s.kind === 'url')) {
  const bytes = await readFile(new URL(sample.url, root));
  photos[sample.id] = 'data:image/jpeg;base64,' + bytes.toString('base64');
}
const { outputFiles } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
    contents: `
      import { Studio } from '../../assets/js/lessons/layer-lab/studio.mjs';
      import { SAMPLES } from '../../assets/js/lessons/layer-lab/io.mjs';
      const photos = ${JSON.stringify(photos)};
      for (const sample of SAMPLES) if (sample.kind === 'url') sample.url = photos[sample.id];
      window.LayerLab = new Studio(document.getElementById('pe-studio'));
    `
  },
  format: 'iife', bundle: true, minify: true, write: false
});
const { version } = JSON.parse(await readFile(new URL('software/apps.json', root), 'utf8'))['layer-lab'];
const notice = await readFile(new URL('software/shared/update-notice.js', root), 'utf8');
const css = await readFile(new URL('assets/css/lessons/photo-editing-workshop.css', root), 'utf8');
const strip = await readFile(new URL('assets/js/design-workspace.js', root), 'utf8');
const stripCss = await readFile(new URL('assets/css/design-workspace.css', root), 'utf8');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Layer Lab · Offline</title>
<style>${css}
${stripCss}
body { margin:0; background:#22252b; display:flex; flex-direction:column; height:100vh; height:100dvh }
#pe-studio.lls { flex:1; min-height:440px; border-radius:0 }
</style></head>
<body class="pe-lesson"><main id="pe-studio" aria-label="Layer Lab photo editor"></main>
<script>${outputFiles[0].text}</script><script>${strip}</script>
<script data-app="layer-lab" data-version="${version}">${notice}</script></body></html>`;
const zip = new JSZip();
zip.file('Layer Lab.html', html, { date: new Date('2026-12-27T00:00:00Z') });
await writeFile(new URL('downloads/layer-lab.zip', root),
  await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));

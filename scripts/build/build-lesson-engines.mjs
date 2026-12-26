// Preserve the synchronous classic-script entry points used by lessons and Node tools.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const entries = ['script-explainer', 'formula-explainer', 'score-engine', 'music-daw', 'lessons/fake-book', 'lessons/water-cycle', 'harmony-deck', 'lessons/harmony'];
for (const entry of entries) {
  const source = 'src/' + entry.split('/').pop() + '/index.mjs';
  await build({
    absWorkingDir: root,
    entryPoints: [source],
    outfile: 'assets/js/' + entry + '.js',
    bundle: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    minify: true,
    banner: { js: '/* Generated from ' + source + ' by npm run build:engines. */' },
  });
}

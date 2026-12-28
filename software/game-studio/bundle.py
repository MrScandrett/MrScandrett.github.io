"""Collect local Game Studio resources for the Mac app."""
from pathlib import Path
import re, shutil, sys

root = Path(__file__).resolve().parents[2]
out = Path(sys.argv[1])
def copy(name):
    dest = out / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / name, dest)

for folder in ['assets/css','assets/fonts','assets/js/rosetta3d','assets/vendor/draco']:
    for source in (root/folder).rglob('*'):
        if source.is_file() and not source.name.startswith('.'):
            copy(source.relative_to(root))
for name in ['assets/images/favicon.svg','assets/models/animation-studio/quaternius-human.glb',
             'assets/js/rosetta2d/export/zip.mjs','assets/vendor/three-bundle.min.js','assets/vendor/three-extras.min.js']:
    copy(name)
for name in ['sim-kit.js','game-studio.mjs','handoff.mjs','sim-kit-three.mjs']:
    copy('assets/js/'+name)
html = (root/'game-studio.html').read_text()
html = re.sub(r'<header class="site-header">.*?</header>', '', html, flags=re.S)
html = re.sub(r'<a id="gs-mac".*?</a>', '', html)
for script in ['theme-registry','theme-lighting','creation-app','nav-mobile']:
    html = html.replace(f'<script src="assets/js/{script}.js"></script>', '')
html = re.sub(r'href="(showcase.html|lessons/[^"]+)"',r'href="https://mrscandrett.fun/\1"',html)
(out/'game-studio.html').write_text(html)

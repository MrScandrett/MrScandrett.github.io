"""Build the offline edition from the website source."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import os
import re

here = Path(__file__).resolve().parent
root = here.parents[1]
os.chdir(root)
version = json.loads(Path('software/apps.json').read_text())['model-studio']['version']
files = set()
def include(path):
    path = path.resolve()
    if not path.is_relative_to(root) or not path.is_file() or path in files:
        return
    files.add(path)
    if path.suffix not in ('.html', '.mjs', '.js') or 'vendor' in path.parts:
        return
    for ref in re.findall(r"""['"]([./\w-]+\.(?:m?js|wasm|json|svg))(?:\?[^'"]*)?['"]""", path.read_text()):
        include((root if ref.startswith(('/', 'assets/', 'data/')) else path.parent) / ref.lstrip('/'))

for page in ['workbench','forge','print-prep','model-studio','lessons/2d-design/perspective-city']:
    include(Path(page+'.html'))
for folder in ['lessons/3d-design','assets/js/design3d','assets/js/sculpture',
               'assets/js/forge','assets/js/workbench','assets/js/brick-studio',
               'assets/images/model-studio','assets/models/animation-studio','assets/css','assets/fonts','assets/vendor/manifold','assets/vendor/fonts',
               'assets/vendor/draco','assets/vendor/blockly-media']:
    for file in Path(folder).rglob('*'):
        if file.suffix and not file.name.startswith('.'):
            include(file)
for file in Path('assets/vendor').glob('three-*.js'):
    include(file)

with ZipFile('downloads/model-studio.zip','w') as archive:
    def add(name, data, mode=0o644):
        entry = ZipInfo('Model Studio/'+name)
        entry.create_system = 3
        entry.external_attr = (0o100000 | mode) << 16
        archive.writestr(entry,data,compress_type=ZIP_DEFLATED)
    add('start.py',(here/'start.py').read_bytes())
    add('Start Mac.command','#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec python3 start.py\n',0o755)
    add('Start Windows.bat','@echo off\r\ncd /d "%~dp0"\r\nwhere py >nul 2>nul && (py -3 start.py) || (python start.py)\r\npause\r\n')
    add('Read me.txt','Requires Python 3.9+ and a WebGL browser. Extract everything first. Run the Mac or Windows launcher or python3 start.py. Keep the terminal open. Save project files before switching or closing. Website saves are separate. Lesson links and reference media may require internet.')
    add('studio/update-notice.js',(root/'software/shared/update-notice.js').read_bytes())
    for path in sorted(files):
        data = path.read_bytes()
        if path.suffix == '.html':
            html = path.read_text()
            if path.name == 'model-studio.html':
                html = re.sub('<a id="download".*?</a>', '',html)
                html = re.sub('<p id="setup".*?</p>', '',html)
                html = html.replace('</body>','<script src="update-notice.js" data-app="model-studio" data-version="'+version+'"></script></body>')
            else:
                html = html.replace('</head>','<style>.site-header{display:none!important}</style></head>')
                html = re.sub(r'href="([^"]+\.html)([^"]*)"',lambda m: m[0] if (path.parent/m[1]).resolve() in files or ':' in m[1] else 'href="https://mrscandrett.fun/'+os.path.relpath(path.parent/m[1],root)+m[2]+'"',html)
            data = html
        add('studio/'+path.relative_to(root).as_posix(),data)
print(len(files),'files')

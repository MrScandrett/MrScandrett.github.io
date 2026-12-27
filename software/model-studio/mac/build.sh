#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
mac=software/model-studio/mac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/Model Studio.app"
res="$app/Contents/Resources"
mkdir -p "$res" "$app/Contents/MacOS"
cp "$mac/Info.plist" "$app/Contents/"
python3 software/model-studio/build.py
unzip -q downloads/model-studio.zip 'Model Studio/studio/*' -d "$tmp"
mv "$tmp/Model Studio/studio" "$res/"
python3 - "$res" <<'PY'
from pathlib import Path
import json,re,sys
res=Path(sys.argv[1])
root=res/'studio'
routes={}
for page in sorted((root/'lessons/3d-design').rglob('*.html')):
    for mode in re.findall('data-design3d-workshop="([^"]+)"',page.read_text()):
        routes.setdefault(mode,'/'+page.relative_to(root).as_posix())
(res/'routes.json').write_text(json.dumps(routes))
for editor in ['forge','workbench']:
    file=root/f'assets/js/{editor}/{editor}.mjs'
    source=file.read_text()
    assert source.rstrip().endswith('start();')
    file.write_text(source.rstrip()[:-8]+'start().then(() => { window.studioReady = true; });\n')
# The Mac app updates itself, so it doesn't need the portable edition's notice.
home=root/'model-studio.html'
page,found=re.subn('<script src="update-notice.js".*?</script>','',home.read_text())
assert found==1
home.write_text(page)
(root/'update-notice.js').unlink()
file=root/'assets/js/handoff.mjs'
file.write_text(file.read_text().replace('newTab = true','newTab = false'))
PY
node - "$res/AppIcon.icns" <<'JS'
const sharp = require('sharp');
const icon = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
<rect x="52" y="52" width="920" height="920" rx="210" fill="#142334"/>
<path fill="#abf5dc" d="M512 168 825 341 512 514 199 341Z"/>
<path fill="#36af9c" d="M192 378 496 547 496 867 192 696Z"/>
<path fill="#639be2" d="M832 378 528 547 528 867 832 696Z"/>
<ellipse cx="512" cy="341" rx="121" ry="68" fill="#142334"/></svg>`);
function chunk(tag, bytes) {
  const header = Buffer.alloc(8);
  header.write(tag);
  header.writeUInt32BE(bytes.length+8,4);
  return Buffer.concat([header,bytes]);
}
Promise.all(['icp4','icp5','icp6','ic07','ic08','ic09','ic10'].map(async (tag,i) =>
  chunk(tag,await sharp(icon).resize(16 << i).png().toBuffer())
)).then(parts => require('fs').writeFileSync(process.argv[2],chunk('icns',Buffer.concat(parts))));
JS
for arch in arm64 x86_64; do
  xcrun swiftc -module-cache-path "$tmp/cache" -swift-version 5 -target "$arch-apple-macos13.0" -O -module-name ModelStudio "$mac"/*.swift software/shared/AppUpdater.swift -o "$tmp/$arch"
done
exe="$app/Contents/MacOS/Model Studio"
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$exe"
software/shared/stamp.sh "$app" model-studio-mac --share
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
lipo -archs "$exe"
ditto -c -k --keepParent --norsrc "$app" "$tmp/model-studio-mac.zip"
mv "$tmp/model-studio-mac.zip" downloads/

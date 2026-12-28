#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
mac=software/game-studio/mac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/Game Studio 3D.app"
res="$app/Contents/Resources"
mkdir -p downloads "$res" "$app/Contents/MacOS"
cp "$mac/Info.plist" "$app/Contents/"
python3 software/game-studio/bundle.py "$res/studio"
node - "$res/AppIcon.icns" <<'JS'
const sharp = require('sharp');
const icon = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
<rect x="52" y="52" width="920" height="920" rx="210" fill="#142334"/>
<path fill="#abf5dc" d="M512 168 825 341 512 514 199 341Z"/>
<path fill="#36af9c" d="M192 378 496 547 496 867 192 696Z"/>
<path fill="#639be2" d="M832 378 528 547 528 867 832 696Z"/>
<path d="M436 340h152m-76-76v152" stroke="#142334" stroke-width="42" stroke-linecap="round"/></svg>`);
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
  xcrun swiftc -module-cache-path "$tmp/cache" -swift-version 5 -target "$arch-apple-macos13.0" -O -module-name GameStudio3D "$mac"/*.swift software/shared/AppUpdater.swift -o "$tmp/$arch"
done
exe="$app/Contents/MacOS/Game Studio 3D"
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$exe"
software/shared/stamp.sh "$app" game-studio-mac --share
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
lipo -archs "$exe"
ditto -c -k --keepParent --norsrc "$app" "$tmp/game-studio-mac.zip"
mv "$tmp/game-studio-mac.zip" downloads/

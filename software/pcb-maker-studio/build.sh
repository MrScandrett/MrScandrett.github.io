#!/bin/bash
# Builds "PCB Maker Studio.app" from the lesson's own files and the Mac window around them. --install also puts it in ~/Applications;
# --share makes the zip for the website, for Intel and Apple silicon. Build output stays outside the repository.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
NAME="PCB Maker Studio"
CACHE="${PCB_MAKER_STUDIO_CACHE:-$HOME/Library/Caches/PCBMakerStudio}"
OUT="$CACHE/build"; ARCHS=("$(uname -m)")
if [ "${1:-}" = "--share" ]; then OUT="$CACHE/share"; ARCHS=(arm64 x86_64); fi
APP="$OUT/$NAME.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$OUT/work"
cp "$HERE/mac/Info.plist" "$APP/Contents/Info.plist"
node "$HERE/tools/build-app.mjs" "$APP/Contents/Resources/studio"

SET="$OUT/work/AppIcon.iconset"; mkdir -p "$SET"
for size in 16 32 128 256 512; do
  sips -z $size $size "$HERE/icon.png" --out "$SET/icon_${size}x${size}.png" > /dev/null
  sips -z $((size * 2)) $((size * 2)) "$HERE/icon.png" --out "$SET/icon_${size}x${size}@2x.png" > /dev/null
done
iconutil -c icns "$SET" -o "$APP/Contents/Resources/AppIcon.icns"

# One compiler per kind of Mac, side by side.
cd "$HERE/mac" # short file names, so none from this Mac end up in the app
SDK="$(xcrun --sdk macosx --show-sdk-path)"; PIDS=(); PARTS=()
for arch in "${ARCHS[@]}"; do
  xcrun swiftc -O -swift-version 5 -module-name PCBMakerStudio -target "$arch-apple-macos13.0" -sdk "$SDK" \
    -framework AppKit -framework WebKit ./*.swift ../../shared/AppUpdater.swift -o "$OUT/work/$arch" & PIDS+=($!); PARTS+=("$OUT/work/$arch")
done
for pid in "${PIDS[@]}"; do wait "$pid"; done
lipo -create "${PARTS[@]}" -output "$APP/Contents/MacOS/$NAME"
strip -x "$APP/Contents/MacOS/$NAME"
"$HERE/../shared/stamp.sh" "$APP" pcb-maker-studio "${1:-}"
# A local signature. Without a Developer ID, other Macs ask before opening it the first time.
codesign --force --sign - --identifier org.classroomos.pcbmakerstudio "$APP"
echo "Built: $APP"

if [ "${1:-}" = "--share" ]; then
  ZIP="$OUT/PCB-Maker-Studio-Mac.zip"; rm -f "$ZIP"
  ditto -c -k --norsrc --noextattr --keepParent "$APP" "$ZIP"
  echo "To share: $ZIP"
fi
if [ "${1:-}" = "--install" ]; then
  HOME_APP="$HOME/Applications/$NAME.app"
  if pgrep -f "$HOME_APP/Contents/MacOS/" > /dev/null; then echo "$NAME is open. Quit it and run this again." >&2; exit 1; fi
  mkdir -p "$HOME/Applications"
  ditto "$APP" "$HOME_APP.new"; rm -rf "$HOME_APP"; mv "$HOME_APP.new" "$HOME_APP"
  echo "Installed: $HOME_APP"
fi

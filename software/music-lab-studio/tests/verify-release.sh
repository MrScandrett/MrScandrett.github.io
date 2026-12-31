#!/bin/bash
# Run from a complete project checkout on a Mac with a logged-in desktop.
set -euo pipefail
studio="$(cd "$(dirname "$0")/.." && pwd)"
cd "$studio/../.."
export MUSIC_LAB_STUDIO_CACHE="${MUSIC_LAB_STUDIO_CACHE:-$HOME/Library/Caches/MusicLabStudio}"
out="$(mktemp -d "${TMPDIR:-/tmp}/music-lab-check.XXXXXXXX")"
echo "Verification files: $out"
node --test tests/music-daw-*.test.mjs tests/music-patch*.test.mjs tests/music-motors.test.mjs tests/music-room.test.mjs tests/music-jog.test.mjs tests/music-bridge.test.mjs
python3 -B "$studio/tests/versioning.py"
bash "$studio/build.sh"
app="$MUSIC_LAB_STUDIO_CACHE/build/MusicLabStudio_artefacts/Release/Music Lab Studio.app"
codesign --verify --deep --strict "$app"
binary="$app/Contents/MacOS/Music Lab Studio"
failed=0
for mode in vu rack desk; do
  mkdir "$out/$mode"
  if ! node "$studio/tests/selftest.mjs" --app "$binary" --out "$out/$mode" "--$mode" 2>&1 | tee "$out/$mode.log"; then
    failed=1
  fi
  if ! grep -q '^All [1-9][0-9]* passed' "$out/$mode.log"; then failed=1; fi
done
if ! grep -q 'ok .*Command-F asks about every chosen clip' "$out/desk.log"; then
  echo "Full desktop fade-dialog coverage missing." >&2
  failed=1
fi
if [ "$failed" != 0 ]; then echo 'Release verification failed. No ZIP created.' >&2; exit 1; fi
ditto -c -k --keepParent --norsrc --noextattr "$app" "$out/Music-Lab-Studio.zip"
ditto -x -k "$out/Music-Lab-Studio.zip" "$out/extracted"
codesign --verify --deep --strict "$out/extracted/Music Lab Studio.app"
echo "Verified archive: $out/Music-Lab-Studio.zip"

#!/bin/bash
# Builds "Music Lab Studio.app"; with --install, also puts it in ~/Applications with an icon on the Desktop. With --share,
# makes the zip for the website instead: for Intel and Apple silicon, with no folder names from this Mac inside. The engine and all build output stay outside the repository.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CACHE="${MUSIC_LAB_STUDIO_CACHE:-$HOME/Library/Caches/MusicLabStudio}"
ENGINE="${MUSIC_LAB_TRACKTION_DIR:-$CACHE/tracktion_engine}"
ENGINE_COMMIT=0a5f4e6a5f53d09c89b414a44386a12df7fa1ec6   # v3.2.0

# A restored build cache may contain a symlink to an evicted user cache.
# Leave it untouched and use a private checkout instead.
if [ -z "${MUSIC_LAB_TRACKTION_DIR:-}" ] && [ -L "$ENGINE" ] && [ ! -d "$ENGINE" ]; then
  ENGINE="$CACHE/tracktion-v3.2.0"
fi
if [ ! -d "$ENGINE" ]; then
  if [ -n "${MUSIC_LAB_TRACKTION_DIR:-}" ]; then
    echo "Missing MUSIC_LAB_TRACKTION_DIR checkout: $ENGINE" >&2; exit 1
  fi
  mkdir -p "$CACHE"
  # Publish only complete checkouts. An interrupted submodule fetch can resume.
  stage="$ENGINE.partial"
  for attempt in 1 2 3; do
    if [ ! -d "$stage/.git" ]; then
      git clone --depth 1 --branch v3.2.0 --single-branch \
        https://github.com/Tracktion/tracktion_engine.git "$stage" || true
    fi
    if [ "$(git -C "$stage" rev-parse HEAD 2>/dev/null || true)" = "$ENGINE_COMMIT" ] &&
       git -C "$stage" submodule update --init --recursive --depth 1 &&
       [ -f "$stage/modules/juce/CMakeLists.txt" ]; then
      mv "$stage" "$ENGINE"
      break
    fi
    if [ "$attempt" = 3 ]; then
      echo "Tracktion unavailable. For an offline build set MUSIC_LAB_TRACKTION_DIR to a complete pinned v3.2.0 checkout with JUCE." >&2
      exit 1
    fi
    sleep "$attempt"
  done
fi
if [ "$(git -C "$ENGINE" rev-parse HEAD)" != "$ENGINE_COMMIT" ]; then
  echo "The engine in $ENGINE is not the pinned v3.2.0 release." >&2; exit 1
fi

if [ ! -f "$ENGINE/modules/juce/CMakeLists.txt" ] && [ -z "${MUSIC_LAB_TRACKTION_DIR:-}" ]; then
  git -C "$ENGINE" submodule update --init --recursive --depth 1
fi
if [ ! -f "$ENGINE/modules/juce/CMakeLists.txt" ] ||
   [ "$(git -C "$ENGINE" rev-parse HEAD:modules/juce)" != "$(git -C "$ENGINE/modules/juce" rev-parse HEAD)" ]; then
  echo "Missing or mismatched JUCE. Restore the pinned modules/juce submodule in $ENGINE." >&2; exit 1
fi
BUILD="$CACHE/build"; ARCHS="$(uname -m)"; FLAGS=""
if [ "${1:-}" = "--share" ]; then BUILD="$CACHE/share/build"; ARCHS="arm64;x86_64"; FLAGS="-ffile-prefix-map=$HOME=."; ENGINE="$(cd -P "$ENGINE" && pwd)"; fi

SOURCE_ID="$(python3 "$HERE/tools/version.py" --fingerprint)"

# The updater every Mac app here shares is Swift, so it is built first and linked in.
UPDATER="$BUILD/updater"; mkdir -p "$UPDATER"; PARTS=()
SDK="$(xcrun --sdk macosx --show-sdk-path)"
for arch in ${ARCHS//;/ }; do
  (cd "$HERE" && xcrun swiftc -O -swift-version 5 -parse-as-library -static -emit-library -module-name AppUpdater -target "$arch-apple-macos12.0" -sdk "$SDK" \
    ../shared/AppUpdater.swift -o "$UPDATER/$arch.a")
  PARTS+=("$UPDATER/$arch.a")
done
lipo -create "${PARTS[@]}" -output "$UPDATER/libAppUpdater.a"
cmake -S "$HERE" -B "$BUILD" -G Ninja -DCMAKE_MAKE_PROGRAM="$(command -v ninja)" \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES="$ARCHS" \
  -DCMAKE_C_FLAGS="$FLAGS" -DCMAKE_CXX_FLAGS="$FLAGS" -DCMAKE_OBJC_FLAGS="$FLAGS" -DCMAKE_OBJCXX_FLAGS="$FLAGS" \
  -DCMAKE_OSX_DEPLOYMENT_TARGET=12.0 -DTRACKTION_DIR="$ENGINE" \
  -DUPDATER="$UPDATER/libAppUpdater.a" -DSWIFT_LIBS="$SDK/usr/lib/swift;$(dirname "$(dirname "$(xcrun --find swiftc)")")/lib/swift/macosx"
cmake --build "$BUILD" --target MusicLabStudio
APP="$BUILD/MusicLabStudio_artefacts/Release/Music Lab Studio.app"
if [ "${1:-}" = "--share" ]; then strip -x "$APP/Contents/MacOS/Music Lab Studio"; fi
"$HERE/../shared/stamp.sh" "$APP" music-lab-studio "${1:-}"
python3 "$HERE/tools/version.py" "$APP" "$CACHE" "$SOURCE_ID"
# A local signature ties the microphone permission to this app. Without a Developer ID, other Macs ask before opening it.
codesign --force --sign - --identifier org.classroomos.musiclabstudio "$APP"
echo "Built: $APP"
if [ "${1:-}" = "--share" ]; then
  ZIP="$CACHE/share/Music-Lab-Studio-Mac.zip"; rm -f "$ZIP"
  ditto -c -k --norsrc --noextattr --keepParent "$APP" "$ZIP"
  echo "To share: $ZIP"
fi

if [ "${1:-}" = "--install" ]; then
  HOME_APP="$HOME/Applications/Music Lab Studio.app"; ICON="$HOME/Desktop/Music Lab Studio"
  if pgrep -f "$HOME_APP/Contents/MacOS/" > /dev/null; then echo "Music Lab Studio is open. Save, quit it, and run this again." >&2; exit 1; fi
  mkdir -p "$HOME/Applications"
  ditto "$APP" "$HOME_APP.new"
  rm -rf "$HOME_APP"
  mv "$HOME_APP.new" "$HOME_APP"
  if [ -L "$ICON" ] || [ ! -e "$ICON" ]; then ln -sfn "$HOME_APP" "$ICON"; fi
  echo "Installed: $HOME_APP"
fi

#!/bin/bash
# Builds "Music Lab Studio.app"; with --install, also puts it in ~/Applications with an icon on the Desktop. The engine and all build output stay outside the repository.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CACHE="${MUSIC_LAB_STUDIO_CACHE:-$HOME/Library/Caches/MusicLabStudio}"
ENGINE="$CACHE/tracktion_engine"
ENGINE_COMMIT=0a5f4e6a5f53d09c89b414a44386a12df7fa1ec6   # v3.2.0

if [ ! -d "$ENGINE" ]; then
  mkdir -p "$CACHE"
  git clone --depth 1 --branch v3.2.0 --recurse-submodules --shallow-submodules \
    https://github.com/Tracktion/tracktion_engine.git "$ENGINE"
fi
if [ "$(git -C "$ENGINE" rev-parse HEAD)" != "$ENGINE_COMMIT" ]; then
  echo "The engine in $ENGINE is not the pinned v3.2.0 release." >&2; exit 1
fi

cmake -S "$HERE" -B "$CACHE/build" -G Ninja -DCMAKE_MAKE_PROGRAM="$(command -v ninja)" \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES="$(uname -m)" \
  -DCMAKE_OSX_DEPLOYMENT_TARGET=12.0 -DTRACKTION_DIR="$ENGINE"
cmake --build "$CACHE/build" --target MusicLabStudio
APP="$CACHE/build/MusicLabStudio_artefacts/Release/Music Lab Studio.app"
# A local signature ties the microphone permission to this app. Sharing it with other Macs needs a Developer ID.
codesign --force --sign - --identifier org.classroomos.musiclabstudio "$APP"
echo "Built: $APP"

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

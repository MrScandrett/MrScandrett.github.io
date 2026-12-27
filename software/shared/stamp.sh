#!/bin/bash
# stamp.sh <app> <id> [--share]: tells a Mac app who it is in the website's list of updates, and whose signature to trust.
# Run it before codesign. A build to share must be able to update itself, so --share stops without the key.
set -euo pipefail
KEY="$(cd "$(dirname "$0")" && pwd)/update-key.pub"; PLIST="$1/Contents/Info.plist"
KEY="${CLASSROOM_UPDATE_KEY_FILE:-$KEY}" # the updater's test brings its own
if [ ! -f "$KEY" ]; then
  if [ "${3:-}" = "--share" ]; then echo "No update key yet. Run: node software/release.mjs keys" >&2; exit 1; fi
  echo "No update key, so this copy won't look for updates."; exit 0
fi
plutil -replace ClassroomUpdateID -string "$2" "$PLIST"
plutil -replace ClassroomUpdateKey -string "$(tr -d '\n' < "$KEY")" "$PLIST"

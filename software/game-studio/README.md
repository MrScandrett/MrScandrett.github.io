# Game Studio 3D for Mac

On macOS with Xcode, Python 3 and the repository dependencies installed, run `software/game-studio/mac/build.sh` and `node software/game-studio/check-mac.mjs` from the repository root. The output is `downloads/game-studio-mac.zip`, a universal, ad hoc signed preview for macOS 13+. Developer ID signing and notarization remain before general distribution.

The Mac app serves its bundled files on loopback port 48736. WebKit storage is separate from your browser. Use Save project in the browser and Open Project in the app to move linked levels and the character. The app writes downloads to ~/Downloads/Game Studio 3D. Show Files opens that folder.

## Release checks

- Extract the ZIP and verify the signature with `codesign --verify --deep --strict "Game Studio 3D.app"`.
- Test on a Mac desktop. Open the Rover course, enter Build, save a project, quit, relaunch and reopen it. Try a snapshot and a prop import. Check that HTML export plays offline.
- Run `node --test tests/rosetta3d*.test.mjs tests/class-downloads.test.mjs`. Import the engine archives in Godot 4 and Unity 6 using the included README. Verify start position, collisions, movement and travel in both engines.
- Engine exports are first-person starter scenes. They preserve the original editable world in Source.game3d. Use HTML to play with the full original rules and character animation.

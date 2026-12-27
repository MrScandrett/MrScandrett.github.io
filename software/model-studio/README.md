# Model Studio

Run `software/model-studio/mac/build.sh` from the repository root on a Mac with Xcode command line tools, Python 3.9+ and the repository's Node dependencies installed. It builds both ZIPs in downloads. For the portable edition alone, run `python3 software/model-studio/build.py`. The native app is ad hoc signed and needs Developer ID signing and notarization before broad school distribution.

The Mac app serves only its packaged site at 127.0.0.1:48732. Project Library opens local files from Downloads/Model Studio. Save Copy supports Forge, Workbench, clay, pottery, marble and shared Design3D workshops. Other editors use their own file controls. Downloads are numbered on collision. Browser drafts are separate per origin. The portable edition uses port 48731.

Updates and the release steps are in [the software README](../README.md#updates). The Mac build needs the update key.

## Release checks

- Run `node software/model-studio/check-mac.mjs` and `node --test tests/class-downloads.test.mjs tests/mesh-import.test.mjs tests/workbench-import.test.mjs`.
- On a desktop with a GUI, extract and open the app without internet. Confirm the studio grid appears. In Forge change a dimension, save twice and reopen each copy from Project Library. Check Send To → Workbench, then Print Prep and back. The imported mesh preserves geometry, while the original Forge project keeps its parameters.
- Reopen a saved vessel, clay sculpture, marble carving and character. Confirm the right workspace and edits return after quitting. Verify exports in Show Files. Test a canceled file dialog and full screen.

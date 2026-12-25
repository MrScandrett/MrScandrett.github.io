# NXT companion

Two helpers for the NXT Robot Lab lesson. More detail: `docs/nxt-robot-lab.md`.

| File | What it does | Run it |
| --- | --- | --- |
| `nxt-compiler-bridge.mjs` | Lets the lesson compile `.rxe` programs with the NBC compiler on this computer | `npm run nxt:compiler` |
| `nxt-phone-remote.mjs` | Lets a phone or tablet drive the robot through the teacher's computer | `npm run nxt:remote` |
| `windows/` | The launcher and instructions students get | Inside the zip |
| `build-nxt-companion.mjs` | Bundles the compiler helper and `windows/` into `downloads/nxt-compiler-windows.zip` | `npm run build:nxt-companion` |

The zip stays in `downloads/` because the lesson links to it there. Never edit it by hand; `npm run check:nxt-companion` fails when it is
older than its source, which includes the lesson's own `assets/js/nxt/`. Pushing a change to `main` tests the zip on a real Windows computer
(`.github/workflows/nxt-windows.yml`).

Tests: `node --test tests/nxt-*.test.mjs`

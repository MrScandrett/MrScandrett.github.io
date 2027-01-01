---
paths:
  - "software/music-lab-studio/**"
  - "music-lab.html"
  - "src/music-daw/**"
  - "assets/js/music-daw*"
  - "assets/js/pages/music-lab-download.js"
---

# Music Lab Studio

## Music Lab Studio (Mac app)

`software/music-lab-studio/` is the desktop companion to Music Lab (JUCE + Tracktion Engine, AGPL, not published with the site): it opens
a `.mlab.zip`, records from an audio interface and runs VST3s. Its README has the build command and rules;
`PLAN.md` maps every web feature to a phase, so a new Music Lab feature gets a row there. Its colors come from the web studio's `--daw-*` values.
Songs must survive a round trip, so a change to `assets/js/music-daw-project.js` means running
`node software/music-lab-studio/tests/selftest.mjs`, which builds its song with that file.
After changing an audio formula in `src/`, run `npm run check:audio-proofs` (needs Lean, a few seconds). `proofs/*.lean` quotes the C++ it copies, so a changed
line fails until the Lean formula and its quote are updated. It isn't part of the deploy.

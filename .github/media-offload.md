# Media offload for GitHub Pages

> **Update (2026-12-16):** `great-wave-full.webp` was re-encoded from lossless to WebP quality 94 (11.5 MB → 3.4 MB, same 3859 px). Batch 1 below now frees about 3.3 MiB, not 10.93 MiB, and the byte count and SHA-256 in step 2 describe the old lossless file.

Start with Hokusai’s full-resolution *Great Wave*. Moving one file frees **10.93 MiB** across two lessons. The 2,400-pixel preview already serves the page and the printmaking activity locally. Only students opening the full-size image need the media host.

## Baseline

A clean local `npm run build:dist` from commit `164b2f68` produced **572,412,666 bytes (545.9 MiB)**. `npm run check:dist` passed with **30.1 MiB** below the repo’s 576 MiB ceiling. GitHub’s published-site limit is 1 GB. The immediate constraint is the repo budget. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

`assets/images/` accounts for 262.3 MiB, followed among these candidates by `apps/` at 56.8 MiB, `assets/models/` at 30.5 MiB and `assets/audio/` at 19.3 MiB. These are built sizes after image pruning and model compression. Student app media has its own build path through `student-projects/`.

## Migration order

| Batch | Files to move | Pages space recovered | Classroom check |
| --- | --- | ---: | --- |
| 1 | `assets/images/lessons/hokusai/great-wave-full.webp` | 10.93 MiB | Open the 2D Design overview figure and both full-resolution figures in the Hokusai lesson. Check the print details, captions, credits and group navigation. |
| 2 | The 24 `*-full.webp` files under `assets/images/lessons/{blueprint-history,guitar,piano}/` | 4.49 MiB | Check both blueprint lessons, including Emily Roebling, and the guitar and piano galleries. Confirm each local preview still opens its matching enlargement. |
| 3 | `assets/media/lessons/walt-disney/steamboat-reel.mp4` and `assets/audio/lessons/seti/voyager-greetings-55.mp3` | 4.76 MiB | Step backward and forward through the Disney film reel. Seek within the Voyager audio and check its English caption track. |

All three batches together would recover about **20.2 MiB**, bringing this build to approximately **525.7 MiB** with **50.3 MiB** of budget headroom. Treat the first as a pilot. The photo batches share one lightbox integration. The media batch introduces byte-range requests and classroom playback. Keep radio recordings used as fallbacks on Pages. Defer 3D models until both the lesson viewer and VR museum can load the same published GLB. The build compresses Anomalocaris and Saturn before deployment, so their source sizes overstate the available savings.

## First cutover

1. Use a school-controlled media hostname. Cloudflare R2 with a custom domain is a candidate. Confirm domain control, account ownership and district-network access before choosing it. Upload public lesson assets under immutable keys containing their content digest. Keep an inventory mapping each original path to its object key, byte count, MIME type, digest and existing attribution record. [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)
2. Start with the exact lossless WebP from the repo. It is **11,465,280 bytes**, with SHA-256 `d474d5333c871a0a890b091394080f4ffb76b01cd96524273b33b573b5c364f0`. Fetch the uploaded object from the classroom network and verify that digest and its `image/webp` content type. The JPEG hash in the Hokusai credits identifies a different file. For cross-origin browser reads, allow the Pages origin and the preview origin used for testing. For audio and video, verify a range GET returns 206 and the requested bytes. [R2 CORS configuration](https://developers.cloudflare.com/r2/buckets/cors/)
3. In `scripts/build/build-dist.mjs`, rewrite the three matching `data-full` attributes in the published HTML by resolved asset path. Keep the existing source paths for local development. Update `assets/js/photo-lightbox.js` so a failed enlargement displays that figure’s local preview once. The service worker only caches same-origin assets. Test a blocked media host as well as a successful load.
4. Deploy the reference changes while retaining the old Pages copy for a release. Exercise the three figures from the built site, including keyboard navigation. Then omit the exact inventory entry from `dist/` before `writeServiceWorker()`. Verify the old path is absent from the artifact and its service-worker manifest, and that all three published references resolve to the verified object. Run `npm run check:dist`. Record the measured reduction against a build of the same revision. Previously bookmarked raw asset URLs need an explicit compatibility decision before removal.
5. Roll back by restoring the Pages copy and local references in the same deployment. Retain the immutable object so already-open pages still work. Repeat for later batches only after their classroom checks pass.

## Git storage

The pilot reduces the Pages upload. Keeping the source in Git makes the first release reversible. For future large assets, compare added or enlarged media blobs above 5 MiB against an explicit list of approved local assets in both pre-commit and CI. Preserve the existing thumbnail check. Store future media masters in backed-up object storage and keep their provenance, retrieval path and checksum in Git. Before removing a tracked source copy, verify that a fresh checkout can reproduce the build and that local lesson previews still work.

An LFS-tracked asset still consumes its full byte count in Pages when the build materializes and copies it into `dist/`. Old ZIPs absent from the current tree contribute zero bytes to the Pages artifact. Removing reachable historical blobs requires a coordinated history rewrite. Schedule that as a separate decision with a verified backup and a plan for existing clones. The deploy workflow already uses the default single-commit checkout. [Checkout behavior](https://github.com/actions/checkout#readme)

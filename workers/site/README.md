# ClassroomOS production infrastructure

**Primary address:** https://mrscandrett.fun. GitHub holds the source, and Cloudflare Workers serves the
minified `dist/` build. The old GitHub Pages address is a compatibility and saved-work migration bridge,
not the canonical site. Do not remove it or redirect it at the DNS level before work has been transferred.

## Environments

| Environment | Worker / address | Artifact | Indexing |
| --- | --- | --- | --- |
| Local source | `node serve-local.js` (:8080) | Source files | Local only |
| Local Worker | `npm run preview:cloudflare` (:8799) | `dist/` | Local only |
| Staging | `classroomos-site-staging`, Wrangler prints its workers.dev URL | `output/cloudflare-staging/` | Noindex; robots disallows crawling |
| Production | `classroomos-site`, mrscandrett.fun | `dist/` | Indexable |
| Old address | mrscandrett.github.io | `output/old-address/` | Migration bridge |

Production is the sole custom-domain route in `wrangler.jsonc` and does not expose its own workers.dev
alias. Staging uses `wrangler.staging.jsonc`, a separate Worker name, and a separate copy of the build.
It never binds the production domain. Noindex is not access control: avoid putting private student
data or credentials in either build. Protect staging with account-side Cloudflare Access if needed.
The file and request limits are shared across the account where applicable.

The build and sitemap validator share `scripts/tooling/site-origin.mjs`. Do not use the old origin
for new canonical URLs or default printed links. The old transfer and CORS compatibility origin are
deliberately retained. `workers/old-address/README.md` describes the transfer, including the files
that existing student websites still load from the old host.

## Release procedure

```bash
npm run build:dist
npm run check:dist
npm run preview:cloudflare      # http://localhost:8799
```

Stop the preview when finished. For a staging release:

```bash
npm run deploy:cloudflare-staging
# Use the actual HTTPS staging URL printed by Wrangler:
npm run check:cloudflare-staging -- https://classroomos-site-staging.YOUR-SUBDOMAIN.workers.dev
```

This builds a separate staging package, deploys it and verifies it when asked. Production remains
untouched. Test the home, curriculum, Fake Book, browser console, old work transfer (against production),
and a real iPhone/iPad before promoting a significant change.

After reviewing the staging result and ensuring the intended source changes are all in the release:

```bash
npm run deploy:cloudflare
```

This rebuilds, checks the artifact boundary, deploys, and verifies the production build. The live checker
compares the service worker, key pages, discovery files and a deterministic asset sample against the local
artifact; it also checks indexability, HTTP-to-HTTPS, folder and www redirects, custom 404 status/body, media byte ranges, and the daily
verse. It retries asset comparisons during propagation. A failure is visible and must be investigated;
it does **not** automatically roll back a release.

A production rollback must be deliberate:

```bash
npx wrangler@4.177.0 deployments list --config workers/site/wrangler.jsonc
npx wrangler@4.177.0 rollback --config workers/site/wrangler.jsonc
```

Review the target version in Wrangler before confirming, then re-run live checks against the matching
artifact. Do not roll back the site using the staging config or vice versa.

## Worker details

- `worker.js` preserves paths ending in .html, forwards `/page` to `/page.html`, and handles folder URLs, the custom 404 and byte-range media playback.
- `verse.mjs` serves a daily verse via a short cached upstream lookup, falling back to the published copy.
- `../www/` forwards www.mrscandrett.fun to the corresponding primary URL. Publish only when needed:
  `npx wrangler@4.177.0 deploy --config workers/www/wrangler.jsonc`.
- `_headers` is the production header source. Preparing staging adds noindex to its own copy and writes
  a disallow-all robots file. Preparing production refuses an old-domain sitemap or noindex header.
- The static artifact is checked against the 20,000-file and 25 MiB per-file free-plan limits.
- The book proxy (`workers/book-proxy`) is a separate Worker in the same Cloudflare account. Redeploy it
  separately when it changes.

## Automatic publishing

On since 26 December 2026. The GitHub Actions Cloudflare job is deliberately gated on `CLOUDFLARE_PUBLISH=on` and requires all
build, quality, test, dist and accessibility checks to pass. It is independent of GitHub Pages and
works even when the source repository is private.

1. Put the complete current production release on `main` before enabling automation; each deployment
   replaces the site, not just the changed files.
2. In Cloudflare, set up scoped Workers Scripts Edit and Workers Routes Edit permissions for the
   relevant account and zone. Use a dedicated limited token, not a global API key.
3. In GitHub Actions secrets, save `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never commit tokens.
4. Add the repository variable `CLOUDFLARE_PUBLISH=on`. Delete it to stop automatic publishing.
5. Confirm the next successful workflow deploys the intended commit and passes the live verification.
   Leave automatic publishing off while staging and migration are still being verified.

If the repository is private and Cloudflare handles the daily verse, disable the legacy GitHub
"Update Verse of the Day" workflow to avoid unnecessary full build runs.

## Phase 1 release checklist

- [x] Canonical discovery origin switched to mrscandrett.fun in source.
- [x] Production and staging configurations separated; staging assets and indexing policy isolated.
- [x] Release checks include discovery metadata, routes, media and saved-work transfer entry.
- [ ] Confirm DNS and HTTPS (including Always Use HTTPS), account authentication, production custom domain and www redirect in Cloudflare.
- [ ] Deploy and verify staging through the authenticated account.
- [ ] Verify the old-address transfer on each type of browser; keep the transition bridge available.
- [ ] Verify live production and the separate book proxy deployment.
- [ ] Verify or enable gated GitHub Actions publishing once the intended release is on main.
- [ ] Configure the public Google OAuth client ID and authorized origins for optional Drive sync.
  Keep sync disabled until its real consent flow has been tested; see `.claude/rules/drive-sync.md`.

The unchecked items require live account access and/or real browser testing. Do not infer their success
from local unit tests. Phase 2 is personal workspace synchronization; no database, billing upgrade,
student-account system or new cloud storage has been provisioned in Phase 1.

## Phase 3: public ClassroomOS API

The Worker now offers a small, versioned read-only JSON API. It is generated from the
same published catalog files as the static site; do not maintain a second curriculum
or app database. The same contract runs in `serve-local.js`. It does not expose the
local editor's write endpoints, internal lesson records, student attribution fields,
Google Drive files, private workspace data, or credentials.

| GET / HEAD endpoint | Purpose |
| --- | --- |
| `/api`, `/api/v1` | Discover the v1 contract |
| `/api/v1/health` | Verify the API route works (not a database check) |
| `/api/v1/lessons` | Published curriculum, paginated |
| `/api/v1/lessons/:id` | A single lesson by catalog ID, including encoded nested IDs |
| `/api/v1/modules` | Lesson counts by primary and cross-listed module |
| `/api/v1/projects` | Published showcase app metadata, paginated |
| `/api/v1/projects/:slug` | A single published app |

List queries support `q`, `limit` (1–100, default 30) and `offset` (0–10,000).
Lessons also support `grade` (K-2, 3-5, 6-8, 9-12) and exact case-insensitive
`module` (including cross-listed modules). Projects support `category`.
Search matches whole words or prefixes. The catalog's original order is preserved.
Pagination returns `meta.total`, `meta.limit`, `meta.offset`, and `meta.nextOffset`;
a null nextOffset means there are no further results.

Success: `{ "apiVersion": "v1", "data": ..., "meta": ... }` (meta only for lists).
Errors use `{ "apiVersion": "v1", "error": { "code": "...", "message": "..." } }`.
Unknown paths/items return 404, invalid or repeated parameters 400, unsupported
methods 405, and unavailable catalogs 503. Only safe read requests are allowed;
API responses are not indexable. Catalog responses may be cached for sixty seconds.

Browser modules can import `assets/js/classroom-api/client.mjs`:

```js
import { createClassroomApi } from "./assets/js/classroom-api/client.mjs";
const api = createClassroomApi();
const { data, meta, source } = await api.lessons({ grade: "6-8", module: "Music", q: "chord", limit: 20 });
```

The client resolves from the site's root, sends no credentials, and uses the exact
same public-catalog projection and query logic on static hosts or when the API
is unavailable. `source` tells callers whether the result came from the Worker
(`api`) or static files (`static`); offline data must already be cached to work.
Fallback health is marked `fallback`, never reported as a healthy Worker.
No page is required to use the API to continue working.

Unit/contract test: `node --test tests/classroom-api.test.mjs tests/cloudflare-site.test.mjs`.
The staging and production live check commands also test both health and lesson
pagination. New endpoints must pass staging before production. This phase adds
no D1 database, private account API, uploads, new analytics, or paid bindings.
Any later persistent API must separate public data from private data and define
verified identity, authorization, recovery, retention, and deletion first.

## Phase 4 — optional public R2 pilot

Keep the bucket private. Only the site's Worker should serve approved published objects.
The standard configs remain usable without R2. The pilot preserves static copies for rollback.
It selects 1–8 MiB models, audio, video and score PDFs from four published asset directories.
Review output/r2-staging/files.json before uploading. Exclude private work and uploads.
Objects use public/v1/<SHA-256> keys. Each GET verifies the entire object before serving
a range, so this pilot is unsuitable for large streams. HEAD checks size only.

After building and checking dist, prepare each environment separately. Local staging rehearsal:

```sh
node scripts/build/prepare-cloudflare.mjs --staging
node scripts/tooling/r2-media.mjs plan staging
npx wrangler@4.177.0 deploy --dry-run --config output/r2-staging/wrangler.json
node --test tests/r2-media.test.mjs tests/cloudflare-site.test.mjs tests/classroom-api.test.mjs
```

For an approved release, authenticate Wrangler and confirm the intended account and bucket.
Create classroomos-public-staging once if needed. The following commands write remote
objects, read each one back to verify the hash, then deploy the reviewed build.

```sh
node scripts/tooling/r2-media.mjs upload staging
npx wrangler@4.177.0 deploy --config output/r2-staging/wrangler.json
```

Use the staging smoke checks and confirm X-ClassroomOS-Source is r2 on a listed
path, including a GET with Range bytes=0-3 returning 206. A successful static fallback
alone does not verify R2. Run the tool with verify instead of upload for read-only
object checks. For production omit --staging from prepare-cloudflare, use production
instead of staging in the tool arguments, bucket name and output path, and review the
production plan separately. Re-plan after each build. Standard deployments disable
the pilot and retain the bucket contents. Retain keys for active and rollback releases,
then review unused objects manually. No automatic deletion or student upload route.

## Phase 5 — local D1 class links

Use the existing Teacher Queue Builder to copy a queue URL. A teacher with local shell
access can assign it a stable slug. Anyone with access to the preview can read a
published link. Use public lesson titles only, never student information. There is
no student roster, submission, tracking or public write endpoint.

With a current dist build, run:

```sh
npm run class-links -- init
npm run class-links -- save robotics-demo '?queue=robot-movement,robot-motors,robot-steering,robot-sensors&qtitle=Robot+Motion'
npm run class-links -- list
npm run preview:class-links
```

Open http://127.0.0.1:8797/class/robotics-demo during preview. Replace the quoted
query with the builder URL to update that same link. An optional final YYYY-MM-DD
argument expires the redirect at midnight UTC. Saving again without a date removes
expiry and republishes. Run `npm run class-links -- hide robotics-demo` to pause
or `npm run class-links -- delete robotics-demo` to remove the record.
Previously copied destination URLs still open public lessons. Preserve original
queue URLs for recovery. Local state lives under output/phase5-local and is disposable.
Stop the preview before editing local data. The CLI always uses --local.
The placeholder D1 ID is for local emulation only. Production and staging remain
unbound. Before remote use, review authentication for editors, request budgets,
rate limits for shared school networks, backup policy and separate database bindings.

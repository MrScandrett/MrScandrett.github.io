# mrscandrett.fun: the Cloudflare copy of the site

The same `dist/` that GitHub Pages publishes, served by a Cloudflare Worker. The GitHub site
(`mrscandrett.github.io`) keeps running and stays the main address for now.

GitHub Pages can't do this itself: giving it a custom domain makes `github.io` redirect there, and
everything students saved in their browsers belongs to the old address.

- `wrangler.jsonc`: settings. `.html` addresses are kept as they are.
- `worker.js`: folder addresses, the 404 page, and partial answers for audio and video.
- `verse.mjs`: the verse of the day. `worker.js` asks Our Manna for it (at most about once an hour) and
  falls back to the published `votd.json`, so a new verse needs no publish.
- `../www/`: a small Worker that sends `www.mrscandrett.fun` to `mrscandrett.fun`. Publish it with
  `npx wrangler@4 deploy --config workers/www/wrangler.jsonc`; it only needs that when it changes.
- `_headers`: copied into `dist/`. Includes `noindex` while this is a trial copy.

```bash
npm run build:dist
npm run preview:cloudflare   # http://localhost:8799
npm run deploy:cloudflare    # builds, checks, publishes, checks again (needs `npx wrangler login`)
```

Tests: `node --test tests/cloudflare-site.test.mjs`. Free plan limits: 20,000 files, 25 MiB a file
(`scripts/build/prepare-cloudflare.mjs` checks both), and 100,000 Worker requests a day. Ordinary files
don't count toward that; folder addresses, missing pages, audio and video do.

## Phases

1. **Copy, ready to publish.** Config, worker, tests, and the new address allowed by the book proxy
   and the robot car, NXT and VST bridges.
2. **Go live.** Test copy at `classroomos-site.escandrett4.workers.dev`, then `mrscandrett.fun` with
   `www` forwarding to it. Still to do: redeploy `workers/book-proxy`, or outside books won't open on the new address (it is in a
   different Cloudflare account).
3. **Automatic.** Built, switched off: the `cloudflare` job in `.github/workflows/deploy.yml`. See below.
4. **Choose the main address.** Then change `SITE_ORIGIN` in `build-dist.mjs`, `SITEMAP_ORIGIN` in
   `check-dist.mjs`, canonical links and printed links, and remove `noindex`. Saved work (My Stuff,
   Fake Book, songs) doesn't follow to a new address: students move it with the My Stuff backup file,
   which doesn't cover everything.

## Automatic publishing

Every push to `main` that passes all the checks is published to mrscandrett.fun, then compared with
the live site. A failed check publishes nothing, and the old version stays up.

To turn it on:

1. Put everything mrscandrett.fun already shows on `main` first. Publishing replaces the whole site
   with `main`, so newer work that is only on a branch or a computer would disappear from it.
2. In Cloudflare, My Profile > API Tokens > Create Custom Token: **Account / Workers Scripts / Edit**
   and **Zone / Workers Routes / Edit**, for this account and mrscandrett.fun only.
3. In GitHub, Settings > Secrets and variables > Actions, save the secrets `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID` (the long code in the dashboard address).
4. On the Variables tab there, add `CLOUDFLARE_PUBLISH` = `on`. Delete it to turn publishing off.

To go back to the version before: `npx wrangler@4 rollback --config workers/site/wrangler.jsonc`.

In a private repository the GitHub Pages steps skip themselves. Turn off the "Update Verse of the Day"
workflow then: each new verse would start a full run (about 44 minutes of Actions time, and a free
account gets 2,000 a month), and mrscandrett.fun doesn't need it.

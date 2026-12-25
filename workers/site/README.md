# mrscandrett.fun: the Cloudflare copy of the site

The same `dist/` that GitHub Pages publishes, served by a Cloudflare Worker. The GitHub site
(`mrscandrett.github.io`) keeps running and stays the main address for now.

GitHub Pages can't do this itself: giving it a custom domain makes `github.io` redirect there, and
everything students saved in their browsers belongs to the old address.

- `wrangler.jsonc`: settings. `.html` addresses are kept as they are.
- `worker.js`: folder addresses, the 404 page, and partial answers for audio and video.
- `../www/`: a small Worker that sends `www.mrscandrett.fun` to `mrscandrett.fun`. Publish it with
  `npx wrangler@4 deploy --config workers/www/wrangler.jsonc`; it only needs that when it changes.
- `_headers`: copied into `dist/`. Includes `noindex` while this is a trial copy.

```bash
npm run build:dist
npm run preview:cloudflare   # http://localhost:8799
npm run deploy:cloudflare    # builds, checks and publishes (needs `npx wrangler login`)
```

Tests: `node --test tests/cloudflare-site.test.mjs`. Free plan limits: 20,000 files, 25 MiB a file
(`scripts/prepare-cloudflare.mjs` checks both), and 100,000 Worker requests a day. Ordinary files
don't count toward that; folder addresses, missing pages, audio and video do.

## Phases

1. **Copy, ready to publish.** Config, worker, tests, and the new address allowed by the book proxy
   and the robot car, NXT and VST bridges.
2. **Go live.** Test copy at `classroomos-site.escandrett4.workers.dev`, then `mrscandrett.fun` with
   `www` forwarding to it. Still to do: redeploy `workers/book-proxy`, or outside books won't open on the new address (it is in a
   different Cloudflare account).
3. **Automatic.** Deploy from `.github/workflows/deploy.yml` beside GitHub Pages (needs a Cloudflare
   API token saved as a repository secret).
4. **Choose the main address.** Then change `SITE_ORIGIN` in `build-dist.mjs`, `SITEMAP_ORIGIN` in
   `check-dist.mjs`, canonical links and printed links, and remove `noindex`. Saved work (My Stuff,
   Fake Book, songs) doesn't follow to a new address: students move it with the My Stuff backup file,
   which doesn't cover everything.

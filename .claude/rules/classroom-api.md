---
paths:
  - "workers/site/api.mjs"
  - "workers/site/worker.js"
  - "workers/site/wrangler*.jsonc"
  - "assets/js/classroom-api/**"
  - "tests/classroom-api.test.mjs"
  - "serve-local.js"
---
# ClassroomOS API

The API is read-only and versioned under /api/v1. See workers/site/README.md.

- The authoritative public sources are data/lessons.json and apps/manifest.json.
  Use explicit public-field projections; exclude internal lessons, student
  attribution fields, and all workspace/Drive/account data. Never proxy arbitrary
  user paths or attach authorization headers to asset reads.
- Keep Worker, browser static fallback and local Node server on the same contract.
  The local editor's existing endpoints remain local; do not expose them publicly.
- Validate and bound inputs, return structured errors, preserve positional
  pagination, and allow only GET/HEAD. Search uses whole words/prefixes.
- Version incompatible changes. Do not add D1, R2, external tracking, or private
  mutations until identity, ownership, access controls, retention and deletion
  are designed, privacy is updated, and the user approves provisioning.
- Run the API and Worker contract tests, then the existing staging/live smoke
  checks. A local test or Wrangler dry run is not proof of a deployed API.

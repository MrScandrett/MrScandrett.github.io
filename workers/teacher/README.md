# Teacher desk

Private Worker for a single owner. The public build excludes workers/. Never put these
files or .dev.vars in dist. The checked-in Wrangler config has no public routes and a
local placeholder D1 ID. It cannot activate the dashboard by itself.

For launch, configure a Cloudflare Access self-hosted application covering all paths
on teacher.mrscandrett.fun. Use Google as the only identity provider, a single exact
email Allow policy and a short session (one hour). Remove any bypass or broad allow
policies. Keep workers.dev and preview URLs disabled.

Use the Access team origin (https://TEAM.cloudflareaccess.com, no trailing slash)
as ACCESS_ISSUER, the application's audience tag as ACCESS_AUD, and the same exact
Google email as OWNER_EMAIL. Configure these on the teacher Worker as secrets.
Local .dev.vars is ignored and never deployed. A valid signed Access application
token and matching owner are required for HTML, JS, QR and all API requests.

Bind CLASS_LINKS to the same real D1 ID on the public and teacher Workers only after
applying both migrations from workers/site/migrations. Add /class/* to the public
Worker's run_worker_first list. Route only the private Worker to teacher.mrscandrett.fun.
Keep R2 disabled. Verify anonymous and second-account denial before using a real queue.
Verify the owner's sign-in, logout, draft, schedule, QR and public redirect in staging.
Run node --test tests/teacher-desk.test.mjs tests/class-links.test.mjs after changes.

Only public lesson titles, IDs, slugs, publication times, status and revision numbers
belong in this database. Opening an active link shares its title and ordered IDs.
Expiry stops future redirects. Original lesson URLs and copied queue URLs remain usable.
Delete unused rows from the desk. There is no roster or student submission storage.

## Publishing

This Worker and workers/class-links each carry a copy of data/lessons.json. The `desk` job in deploy.yml
publishes both after every site release, so new lessons reach the desk and class links together. By hand:
`npm run publish:desk`, then `npm run check:desk-live`, which checks the sign-in redirect but can't sign in.
Deploys keep the secrets and variables already set in Cloudflare. The GitHub key needs Workers Scripts
Edit and Workers Routes Edit; if Cloudflare refuses the database binding, add D1 Read.

A lesson that leaves the catalog is skipped in class links, and the desk marks the link. If a link has no
lessons left, students see the unavailable message. When the sign-in ends, the desk keeps unsaved text on
the page and offers sign-in in a new tab. Unsaved text is never written to browser storage.

## Assignment handoff

Select an open class link, enter instructions, an optional response template and due date,
and keep a copy of the generated link. Each new link has its own assignment ID. Anyone
with the link can read and edit the fragment. Dates are reminders. Closing the class
link stops the lesson redirect but cannot revoke instructions or drafts.

Students add the task in My Work and download a response JSON with an optional
project ZIP up to 5 MiB. Exchange files privately through the school's existing
handoff channel. Review the JSON on the teacher desk and return feedback JSON.
Students import it in the same browser profile before editing their response.
Assignment IDs match attempts only. Files are unsigned and do not verify identity,
grades or publication consent. A Showcase recommendation never publishes work.

There is no upload inbox. Local drafts and feedback are outside Drive sync and workspace
backups. Remove them separately from My Work before leaving a shared profile. Downloads
also remain on the device. No R2 binding or new database migration is needed.

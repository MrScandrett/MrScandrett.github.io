---
paths:
  - "assets/js/drive-sync/**"
  - "assets/js/reader-files.mjs"
  - "my-work.html"
  - "assets/css/pages/my-work.css"
  - "tests/helpers/fake-drive.mjs"
---

# Google Drive sync and My Work

Optional. Someone signs in with Google and their books and saved work are kept in a "ClassroomOS" folder in their own
Drive. The site has no server, database or passwords for this. With `GOOGLE_CLIENT_ID` empty in `config.mjs`, sync is off:
nothing mentions it and Google is never contacted. `my-work.html` still lists saved work and every studio, hub and project.

- My Work's "Explore everything" shows one group at a time ("Start here" is the `TOOLS` list, the rest come from the homepage's
  folders and `apps/manifest.json`); search looks through every group. The open group is in the address (`#music`).
- `app-icon.mjs` draws the rounded app icons and picks each tool's color (`OWN`; a new tool gets a steady color from its id until it is
  listed there). Student projects show their manifest thumbnail. The hero's big card is the latest dated project on the shelf
  (`drawResume` in `project-shelf.mjs`); with none, it fans out icons. Keep text off gradients: the contrast guard can't read them.
- `google-drive.mjs`: sign-in and Drive calls. Permission is `drive.file`: only files this site made. The token lasts about
  an hour in `sessionStorage`, so it goes when the tab closes. It is bound to the verified account and browser connection; changing the account or signing out invalidates older tabs. Google's window can only open straight from a click.
- `sync.mjs` + `merge.mjs`: the reader's own books. Newest *moved-to* place wins (`stampPlace`), bookmarks and highlights
  from both sides are kept, deletions are remembered. `panel.mjs` is its box on the reader's shelf.
- `projects.mjs` + `work.mjs`: every other tool. One Drive file per tool; each item has a counter and a hash (`decide`).
  Both sides changed = ask, and keep the other as an earlier copy. Never make it choose silently.
- `tools.mjs`: which keys and databases belong to which tool. **A new tool that saves work needs a line here**, or it isn't
  synced or listed. Settings, caches, names and secrets must not match (`NOT_WORK`).
- `page.mjs`, started by `visitor-memory.js` on pages of someone signed in, only sends. Only My Work brings work down, and
  not into a tool open in another tab (the `classroomos:drive:ping` key).

Rules that prevent lost work: a cleared browser or a missing Drive file is never read as "delete everything"; work already on a
device isn't copied to a newly signed-in account without asking. Excluded work stays excluded until explicitly adopted, even if edited.
`clearDevice` verifies the actual cloud records and binary parts before removing local copies. Corrupt or duplicate cloud project
files are left untouched; recovery copies and attachments are not automatically purged. Reader books are retained unless
both local and remote content hashes match and the remote reading places include the current local state.

`backup.mjs` powers My Work's account-free Backup & recovery: portable project records and binary attachments, all or one tool,
up to 96 MiB per JSON file. It excludes credentials, device settings and nonportable permissions; imported books are managed in
the Reader. Restore requires sync to be off, checks hashes and tool ownership, previews conflicts, and only adds missing records.
Do not upgrade existing IndexedDB schemas or overwrite a record during local restoration.

Turning it on: in Google Cloud Console make a project, enable the Google Drive API, fill in the consent screen (scope
`drive.file`), create an OAuth client of type "Web application" with `https://mrscandrett.fun` (and `http://localhost:8080` for
testing) under Authorized JavaScript origins, and put its client ID in `config.mjs`.
The project is "ClassroomOS" (`classroomos-518905`), in testing: only listed test users can sign in. `Error 400: origin_mismatch`
means the page's exact address isn't registered. `https://mrscandrett.fun` and `localhost` / `127.0.0.1` on port 8080 are;
another port isn't. Don't publish with the ID filled in until the app is published in Google Cloud, which needs the
privacy page (`privacy.html`, a draft until its contact email is filled in). Change what the site sends anywhere, and update that page;
`tests/privacy-page.test.mjs` fails when a new page connects to an online database or adds tracking.

Tests: `node --test tests/drive-sync.test.mjs tests/drive-sync-work.test.mjs tests/drive-session.test.mjs tests/workspace-backup.test.mjs`, and `npm run test:browser -- drive` (two devices
against `tests/helpers/fake-drive.mjs`). They can't cover Google's real sign-in window or a real iPhone.

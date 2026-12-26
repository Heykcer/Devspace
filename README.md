# codekaisen
## A Developer Space

Personal and team workspace for competitive programming (ICPC, IICPC), hackathons, client & personal projects, documentation, and research.

## Workspace Structure

- `competitions/` — ICPC, IICPC, templates (`cpp`, `py`), and local test runner (`scripts/run_tests.py`).
- `projects/` — `clients/`, `hackathons/`, `personal/`, and starter `templates/`.
- `docs/` — Team documentation and `SDLC.md`.
- `research/` — `notes/` and `papers/`.

## Quick Start

### Competitive Programming Test Runner
```powershell
python competitions/scripts/run_tests.py path/to/solution.py
# or for C++
python competitions/scripts/run_tests.py path/to/solution.cpp
```

### Workspace collaboration (Patch 3)

- The page collaboration panel supports comments, `@username` mentions, and owner-managed role/member restrictions for editing and commenting. Accepted members can still read all workspace pages.
- Open pages check for remote updates every five seconds while online and visible. Conflicts pause autosave; merge independent block changes or explicitly select the local/server version. The latest 100 previous page snapshots are retained.
- Enable **Keep offline draft on this device** before editing offline. Drafts are stored unencrypted in this browser (one draft per account/workspace/page); do not use on shared devices or edit the same offline page in several tabs. Reconnect to save or recover the draft after signing in. The app itself cannot be opened fully offline.
- Back up PostgreSQL before starting the updated app. The versioned migration runner below now creates the baseline tables. Run `cd web` then `node --test tests/*.test.mjs`.
- Manual smoke test: use two accounts in the same workspace; test commenting/mentions, owner restrictions, independent and conflicting edits, revision restoration, disconnect/reconnect, and permission revocation. Use a disposable database before production deployment.

### Unified platform and production hardening (Patch 4)

- `/training`: three curated individual/team practice sets, server-timed manual submissions, shared saved results, retrospectives, Planner scheduling and Academy upsolving. A team owner needs a three-student same-institution roster to start team practice. Shared results refresh manually. No official qualification verification. Patch 5 adds an optional separate sample-code runner.
- `/account-security`: request email verification after sign-in, or recover a password. Configure `APP_ORIGIN`, `RESEND_API_KEY` and `MAIL_FROM` in `.env.local`; use an HTTPS public origin and a verified sending domain. Disable mail link click tracking so the fragment token is not rewritten. Mail delivery is not enabled without these settings. Verification is not enrollment verification and is not a login gate.
- Existing cookies require signing in again once after this upgrade; password changes/reset invalidate other pre-change cookies. Standard logout clears the current browser cookie but does not revoke a copied token. Keep `SESSION_SECRET` private. Email changes invalidate verification and old recovery tokens. Recovery responses are generic, but timing is not designed to resist all enumeration attacks.
- `RATE_LIMIT_IP_HEADER`: configure only a proxy-overwritten single client-IP header, otherwise route-level rate limits are shared. Patch 5 enables a shared PostgreSQL limiter in production. Mutation routes require matching Origin on browser requests with session cookies.
- Projects can explicitly copy a documentation snapshot to an editable Workspace. It is a copy, not two-way synchronization; review the selected workspace's membership before sharing.
- Back up PostgreSQL. New tables: `account_security`, `account_tokens`, `training_contests`; the versioned migration runner below creates or adopts these tables. Use a disposable DB first.
- **Public deployment blocker:** the inherited Next.js 15.3.2 lockfile has known vulnerabilities. The December 2026 advisory recommends `npm install next@15.5.31` for the maintained 15.x line (https://nextjs.org/blog/december-2026-security-release). Upgrade the dependency and lockfile on a network-enabled machine, check current advisories for Next/React and all dependencies, run `npm audit`, `npm run build`, and test before deploying. The patch does not silently modify an unresolved lockfile.
- Unit tests: `cd web && npm test`. Integration smoke: create a fresh local PostgreSQL database named `devspace_test`, point the server's `.env.local` at it and run `npm run dev`; in another terminal set `DATABASE_URL` to that same database, `DEVSPACE_INTEGRATION=1`, optionally `DEVSPACE_TEST_ORIGIN`, then run `npm run test:integration`. The integration script creates test records and inserts synthetic verification/reset tokens into the test DB to test consumption, without sending email. Do not run against real data. Test actual delivery, browsers/mobile, concurrent requests and backup restoration separately.

### Completion and stabilization (Patch 5)

**Setup:** Back up PostgreSQL and test a restored copy first. Use Node.js 22.12+ and run these commands in `web`:

```powershell
npm install --save-exact next@15.5.31
npm audit
npm run db:migrate
npm test
npm run build
npm run dev
```

Use the newest supported security-patched release if a later advisory applies. The inherited lockfile remains unchanged because network access failed during implementation; `npm start` now rejects the known vulnerable version. No generated dependency lockfile or vendor bundle is fabricated. `DATABASE_URL`, `APP_ORIGIN` and a strong `SESSION_SECRET` are required in production.

- `db:migrate` uses a transactional advisory lock and migration ledger. V1 adopts or creates baseline tables (checks column presence, not all constraints/types), V2 adds `devspace_rate_buckets`, V3 adds `academy_collections`. No force/alter/drop is used. Production requests verify the ledger instead of syncing models. Never edit an applied migration; add a new version. `npm run test:db` tests migration and concurrent rate limits against a disposable `_test` database using the same opt-in environment variables as the integration smoke test.
- Production rate limiting uses PostgreSQL atomically across processes; development can opt in with `RATE_LIMIT_BACKEND=postgres`. Configure a trusted proxy-overwritten IP header, otherwise the bucket is shared per route. Add an infrastructure-level request/size limit. Fixed windows can allow bursts at a boundary.
- Workspace relations can target a database on another page in the same workspace. Up to 20 referenced pages can be loaded; refresh manually or via the 60-second visible-page refresh. Rollups use loaded snapshots; transitive relationships are not automatically fetched, and missing targets return no calculated value. Page-level read restrictions are still not supported. Markdown export includes loaded related data.
- Visual mode edits bold/italic inline text while preserving the source editor. Complex/nested formatting, undo consistency, and browser behavior need further verification. Conflict merging handles single nonoverlapping contiguous edits per side; overlapping edits still pause and require review. This is not CRDT or character-by-character real-time editing.
- Opt in to keep an unsaved draft, install offline recovery from the workspace, then bookmark `/offline-drafts.html`. The worker caches only the public recovery shell, never authenticated pages/APIs. Reopen, edit text blocks, save local drafts, or export JSON offline. Browser storage is unencrypted and accessible on the device; account authorization is rechecked when recovering in the online workspace. This is not a full offline application.
- Academy → Personal sheets: paste permitted HTTPS problem URLs, one per line (max 1,000 per sheet, 20 sheets per account). Known LeetCode/Codeforces/CSES/AtCoder problems share progress; imported metadata only. No exact official sheet is bundled, no scraping.
- Account security displays verified institution-domain mailbox matching. `ICPC_REQUIRE_INSTITUTION_EMAIL=1` optionally enforces this for starting a new shared ICPC practice contest. It is not a trusted college directory or enrollment verification.
- `/code-lab`: optional external Judge0 CE adapter. Configure an isolated, patched, authenticated Judge0 deployment and review provider quotas, network isolation, sandbox limits and retention. Set `JUDGE0_ENABLED=1`, `JUDGE0_BASE_URL`, `JUDGE0_AUTH_TOKEN` and matching language IDs if necessary. Only email-verified users can submit; DevSpace requests CPU/memory/output/network limits but the runner must enforce them. Run sample input/output, not official hidden tests. No code runs inside Next.js. See https://ce.judge0.com/docs. Never send secrets to a runner.
- Full Mermaid preview: optionally run `npm install --save-exact mermaid@13` after checking current advisories and package provenance, then `npm run mermaid:install-local`. It copies the official single-file browser bundle into `public/vendor` (deploy that generated directory). The preview uses a sandboxed frame with strict rendering and displays SVG as an image. No external CDN is used. Without the bundle, basic flowcharts still work; the full renderer explicitly reports that installation is required. See https://mermaid.js.org/config/usage.html.

**Not verified in this environment:** Next.js build, live PostgreSQL, multi-user/browser/mobile behavior, actual mail or Judge0 calls, and optional Mermaid rendering. Do not publicly deploy until these pass. No CRDT engine, complete offline-first data synchronization, full WYSIWYG editor, official hidden-test judge, or independently verified enrollment is claimed.

### Patch 6 — additional feature work

- Code Lab: sequential user-authored suites (1–5 cases). Judge0 remains required. Cancel stops future requests, not submitted jobs. Existing rate limits apply, so a suite can stop early on a 429 or timeout. It is not an official hidden-test judge.
- Workspace: additional numeric formula operations and median/range rollups; new research review, security release review and engineering test plan templates.
- Offline recovery: add, remove and reorder local draft blocks. This is not a full offline-first app; database record editing and authenticated offline navigation are not supported.
- Academy: import a user-downloaded JSON metadata file from https://github.com/neetcode-gh/leetcode/blob/main/.problemSiteData.json into a personal collection. Requires exactly 150 distinct flagged links; input authenticity is not established. No official list is bundled, and Striver continues to use the link importer.
- Package files are intentionally untouched by this patch so local dependency upgrades are preserved. The source archive inherited Next.js 15.3.2; use your already upgraded local checkout and do not deploy the old archive dependencies. No new schema migration is required for these changes.
- CRDT collaboration, full WYSIWYG, verified enrollment, complete PDF tooling, complete offline-first workspace and production runtime certification remain outstanding.

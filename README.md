# devspace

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
- Back up PostgreSQL before starting the updated app. The existing `sequelize.sync()` creates three additive collaboration tables. Run `cd web` then `node --test tests/*.test.mjs`.
- Manual smoke test: use two accounts in the same workspace; test commenting/mentions, owner restrictions, independent and conflicting edits, revision restoration, disconnect/reconnect, and permission revocation. Use a disposable database before production deployment.

### Unified platform and production hardening (Patch 4)

- `/training`: three curated individual/team practice sets, server-timed manual submissions, shared saved results, retrospectives, Planner scheduling and Academy upsolving. A team owner needs a three-student same-institution roster to start team practice. Shared results refresh manually. No online judge or official qualification verification.
- `/account-security`: request email verification after sign-in, or recover a password. Configure `APP_ORIGIN`, `RESEND_API_KEY` and `MAIL_FROM` in `.env.local`; use an HTTPS public origin and a verified sending domain. Disable mail link click tracking so the fragment token is not rewritten. Mail delivery is not enabled without these settings. Verification is not enrollment verification and is not a login gate.
- Existing cookies require signing in again once after this upgrade; password changes/reset invalidate other pre-change cookies. Standard logout clears the current browser cookie but does not revoke a copied token. Keep `SESSION_SECRET` private. Email changes invalidate verification and old recovery tokens. Recovery responses are generic, but timing is not designed to resist all enumeration attacks.
- `RATE_LIMIT_IP_HEADER`: configure only a proxy-overwritten single client-IP header, otherwise route-level rate limits are shared. The limiter remains per process; production needs shared rate limiting at the proxy or database. Mutation routes require matching Origin on browser requests with session cookies.
- Projects can explicitly copy a documentation snapshot to an editable Workspace. It is a copy, not two-way synchronization; review the selected workspace's membership before sharing.
- Back up PostgreSQL. New tables: `account_security`, `account_tokens`, `training_contests`; existing `sequelize.sync()` creates them. Use a disposable DB first; versioned migrations are still required for controlled production deployment.
- **Public deployment blocker:** the inherited Next.js 15.3.2 lockfile has known vulnerabilities. The December 2026 advisory recommends `npm install next@15.5.31` for the maintained 15.x line (https://nextjs.org/blog/december-2026-security-release). Upgrade the dependency and lockfile on a network-enabled machine, check current advisories for Next/React and all dependencies, run `npm audit`, `npm run build`, and test before deploying. The patch does not silently modify an unresolved lockfile.
- Unit tests: `cd web && npm test`. Integration smoke: create a fresh local PostgreSQL database named `devspace_test`, point the server's `.env.local` at it and run `npm run dev`; in another terminal set `DATABASE_URL` to that same database, `DEVSPACE_INTEGRATION=1`, optionally `DEVSPACE_TEST_ORIGIN`, then run `npm run test:integration`. The integration script creates test records and inserts synthetic verification/reset tokens into the test DB to test consumption, without sending email. Do not run against real data. Test actual delivery, browsers/mobile, concurrent requests and backup restoration separately.

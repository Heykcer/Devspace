# Academy track engine (Patch 9.1)

`/learn` is the public track catalog; `/learn/dsa` retains the previous Academy interface and its progress API. The database holds tracks, paths, reusable courses, path-course memberships and per-user enrollments. Catalog IDs do not replace existing lesson or problem IDs. The single legacy DSA course is intentionally shared across three paths, with one enrollment per user/course. The other paths are planning entries, not delivered curricula. Existing progress remains intact; enrollment is optional for the legacy library.

Migration 6 adds five tables and seeds 12 tracks and 81 paths, under the existing migration transaction and lock. Run `npm run db:migrate` from `web` with the target database configured before deploying the new application. Back up production data first and verify using a disposable PostgreSQL database (`npm run test:db` with the existing integration environment configuration). Older application versions reject newer schema versions, so coordinate deployment; rolling back code alone is not a supported rollback. No existing tables are dropped or altered by migration 6.

Course editing/publishing UI, native course delivery, module/lesson records, shared problem bank and curriculum ingestion are deferred to subsequent patches. Catalog reads expose only published entries. Enrollment requires a signed-in user and a visible, supported course; identity is derived from the session. No CI or dependency changes.

Curriculum references for subsequent work: One Question Daily pattern cheat sheet, @codingdil's reverse-order guide, uploaded Striver A2Z solution repository (reuse rights unverified). Preserve attribution, deduplicate platform problem references and do not redistribute unlicensed code.

# AGENTS.md — `CodeKaisen` Engineering & Agent Guidelines

## Workspace Overview
`CodeKaisen` is a personal and team workspace for competitive programming (ICPC, IICPC), hackathons, client/personal projects, documentation, and research.

- `web/src/app/` — Next.js route entry points and layouts.
- `web/src/modules/` — feature implementations, including projects, code lab and account.
- `web/src/components/` — shared UI components.
- `web/src/core/` — shared infrastructure and models.
- `web/tests/` — unit and opt-in integration checks.
- `docs/` — architecture notes.

## Architecture & Coding Standards (`web/`)
1. **JavaScript Only**: Use `.js` / `.jsx` with `jsconfig.json` (`@/*` alias). Do not introduce TypeScript unless explicitly requested.
2. **Loose Coupling & Modularity**:
   - `web/src/core/` holds shared infrastructure: `db.js`, `models/`, `auth.js`, `rate-limit.js`, `pagination.js`, `events.js`, `registry.js`.
   - `web/src/modules/<feature>/` holds self-contained feature modules. Avoid coupling feature internals. Existing explicit cross-feature reuse (such as Workspace rendering in Projects) is permitted; do not introduce circular dependencies. Keep route entry points thin.
   - Register new routes in `web/src/core/registry.js` so `Navbar.jsx` picks them up automatically.
3. **Database (PostgreSQL + Sequelize)**:
   - All models live in `web/src/core/models/` and are initialized in `web/src/core/db.js`.
   - Define explicit B-Tree indexes on foreign keys, filter columns, and sort columns.
   - Use parameterized Sequelize queries; never interpolate user input into raw SQL.
4. **Security & Performance**:
   - Auth uses username + password (`scrypt` + random salt + `timingSafeEqual`) and `HttpOnly`, `SameSite=Lax` signed session cookies.
   - Use `checkRateLimit()` for rate-limited endpoints and `getPaginationParams()` for paginated lists; preserve authentication, authorization and mutation-origin checks.
   - Keep HTTP security headers configured in `web/next.config.mjs`.
5. **UI & Icons**:
   - **Never use `lucide-react` or Lucide icons.** Use custom minimal inline SVGs.
   - Maintain a restrained, high-contrast neutral developer UI—avoid generic gradients, glassmorphism, or decorative bloat.

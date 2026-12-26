# AGENTS.md — `CodeKaisen` Engineering & Agent Guidelines

## Workspace Overview
`CodeKaisen` is a personal and team workspace for competitive programming (ICPC, IICPC), hackathons, client/personal projects, documentation, and research.

- `competitions/` — ICPC/IICPC solutions, C++/Python templates, and `scripts/run_tests.py`.
- `projects/` — `clients/`, `hackathons/`, `personal/`, and `templates/`.
- `docs/` — Engineering documentation and `SDLC.md`.
- `research/` — `notes/` and `papers/`.
- `web/` — Next.js (App Router, JavaScript, Tailwind CSS) + PostgreSQL (Sequelize ORM) team hub.

## Architecture & Coding Standards (`web/`)
1. **JavaScript Only**: Use `.js` / `.jsx` with `jsconfig.json` (`@/*` alias). Do not introduce TypeScript unless explicitly requested.
2. **Loose Coupling & Modularity**:
   - `web/src/core/` holds shared infrastructure: `db.js`, `models/`, `auth.js`, `rate-limit.js`, `pagination.js`, `events.js`, `registry.js`.
   - `web/src/modules/<feature>/` holds self-contained feature modules. Modules must not import from each other directly; use `core/events.js` for cross-module communication.
   - Register new routes in `web/src/core/registry.js` so `Navbar.jsx` picks them up automatically.
3. **Database (PostgreSQL + Sequelize)**:
   - All models live in `web/src/core/models/` and are initialized in `web/src/core/db.js`.
   - Define explicit B-Tree indexes on foreign keys, filter columns, and sort columns.
   - Use parameterized Sequelize queries; never interpolate user input into raw SQL.
4. **Security & Performance**:
   - Auth uses username + password (`scrypt` + random salt + `timingSafeEqual`) and `HttpOnly`, `SameSite=Lax` signed session cookies.
   - All `/api/*` routes must enforce `rateLimit()` and `getPaginationParams()` for list endpoints.
   - Keep HTTP security headers configured in `web/next.config.mjs`.
5. **UI & Icons**:
   - **Never use `lucide-react` or Lucide icons.** Use custom minimal inline SVGs.
   - Maintain a restrained, high-contrast neutral developer UI—avoid generic gradients, glassmorphism, or decorative bloat.

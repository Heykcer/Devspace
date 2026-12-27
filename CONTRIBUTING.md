# Contributing to CodeKaisen

Thank you for your interest in contributing to **CodeKaisen**, a developer workspace!

## Getting Started

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/<your-username>/devspace.git
   cd devspace
   ```
2. **Web Hub Setup (`web/`)**:
   ```bash
   cd web
   cp .env.example .env.local
   # Set DATABASE_URL (PostgreSQL) and SESSION_SECRET in .env.local
   npm install
   npm run dev
   ```
3. **Competitive Programming Runner (`competitions/`)**:
   ```bash
   python competitions/scripts/run_tests.py path/to/solution.py
   ```

## Coding Standards

Please follow the guidelines in [AGENTS.md](AGENTS.md):
- **JavaScript Only (`web/`)**: Use `.js` / `.jsx` with `@/*` path aliases. Do not introduce TypeScript unless discussed in an issue.
- **Loose Coupling**: Keep feature code isolated inside `web/src/modules/<feature>/`. Register new routes in `web/src/core/registry.js`.
- **Database**: All Sequelize models live in `web/src/core/models/` with explicit B-Tree indexes on foreign keys, filter columns, and sort columns.
- **Security**: Enforce `checkRateLimit()` and `getPaginationParams()` on `/api/*` routes.
- **UI & Icons**: Never use `lucide-react` or Lucide icons—use custom minimal inline SVGs.

## Pull Request Process

1. Create a feature branch: `git checkout -b feat/your-feature` or `fix/your-bug`.
2. Run `npm run build` inside `web/` to ensure zero build errors.
3. Open a Pull Request describing what changed and how you tested it.

# CodeKaisen

A developer workspace for competitive programming (ICPC, IICPC), hackathons, client & personal projects, documentation, and research.

## Purpose & Aim

**CodeKaisen** is built to unify everything a developer or technical team needs into a single, distraction-free workspace. Instead of scattering competitive programming practice, hackathon prototypes, client deliverables, research papers, and team planning across disconnected tools, CodeKaisen aims to:

- **Accelerate Competitive Readiness**: Streamline ICPC, IICPC, and algorithmic training with structured problem tracking, local test runners, and typing speed practice.
- **Centralize Knowledge & Research**: Provide a Notion-like collaborative space for engineering specs, SDLC workflows, and research paper notes.
- **Enable Focused Team Collaboration**: Help small teams form squads, track contributions on shared leaderboards, schedule contests/deadlines, and ship projects consistently.

## Features

- **Competitions (`/competitions`, `/training`, `/code-lab`)**: ICPC/IICPC problem & topic tracker, curated practice sets, C++/Python templates, and optional Judge0 sample runner.
- **Docs & Research (`/docs`, `/research`)**: Shared Notion-like workspace engine with research templates, Markdown export and revision history. Existing private Markdown documents remain accessible through the legacy view and can be explicitly copied to a workspace.
- **Teams & Leaderboards (`/teams`)**: Username-based profiles, team formation, activity tracking, and team leaderboards.
- **Planner & Notifications (`/planner`)**: Schedule creator, plan & milestone tracker, and in-app notification center.
- **Typing Practice (`/typing`)**: Code (C++, Python, JS) and prose speed practice with WPM and accuracy tracking.
- **Projects (`/projects`)**: Organized tracks for client, hackathon, and personal projects.

## Workspace Structure

```text
codekaisen/
├── .github/          # Issue and pull request templates
├── docs/             # Architecture and compatibility notes
└── web/
    ├── public/       # Offline recovery and diagram assets
    ├── scripts/      # Migration and release utilities
    ├── src/
    │   ├── app/      # Next.js pages, layouts and API entry points
    │   ├── components/ # Shared UI
    │   ├── core/     # Database, auth, security and infrastructure
    │   └── modules/  # Feature implementations
    └── tests/        # Unit and opt-in integration checks
```

## Quick Start

Prerequisites: Node.js 22.12+ and PostgreSQL.

```bash
cd web
cp .env.example .env.local
# Configure DATABASE_URL, SESSION_SECRET and APP_ORIGIN
npm ci
npm run db:migrate
npm run dev
```

Use `/code-lab` for optional Judge0 execution (administrator configuration required). No standalone Python runner is included in this repository.

## Local validation

From `web/`:

```bash
npm test
npm run build
```

Database and integration smoke tests require a configured test environment; see `tests/db-migration-smoke.mjs` and `tests/integration-smoke.mjs` before running them. See [architecture notes](docs/architecture.md) for compatibility constraints.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [AGENTS.md](AGENTS.md) before opening a pull request.

## License

CodeKaisen is free to use and open for contributions, **but may not be published or redistributed under your own name**. See [LICENSE](LICENSE) for full terms.

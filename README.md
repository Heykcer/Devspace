# CodeKaisen

A developer workspace for competitive programming (ICPC, IICPC), hackathons, client & personal projects, documentation, and research.

## Purpose & Aim

**CodeKaisen** is built to unify everything a developer or technical team needs into a single, distraction-free workspace. Instead of scattering competitive programming practice, hackathon prototypes, client deliverables, research papers, and team planning across disconnected tools, CodeKaisen aims to:

- **Accelerate Competitive Readiness**: Streamline ICPC, IICPC, and algorithmic training with structured problem tracking, local test runners, and typing speed practice.
- **Centralize Knowledge & Research**: Provide a Notion-like collaborative space for engineering specs, SDLC workflows, and research paper notes.
- **Enable Focused Team Collaboration**: Help small teams form squads, track contributions on shared leaderboards, schedule contests/deadlines, and ship projects consistently.

## Features

- **Competitions (`/competitions`, `/training`, `/code-lab`)**: ICPC/IICPC problem & topic tracker, curated practice sets, C++/Python templates, and optional Judge0 sample runner.
- **Docs & Research (`/docs`, `/research`)**: Notion-like collaborative workspace for project documentation and research papers with Markdown export and revision history.
- **Teams & Leaderboards (`/teams`)**: Username-based profiles, team formation, activity tracking, and team leaderboards.
- **Planner & Notifications (`/planner`)**: Schedule creator, plan & milestone tracker, and in-app notification center.
- **Typing Practice (`/typing`)**: Code (C++, Python, JS) and prose speed practice with WPM and accuracy tracking.
- **Projects (`/projects`)**: Organized tracks for client, hackathon, and personal projects.

## Workspace Structure

```text
devspace/
├── competitions/   # ICPC/IICPC solutions, C++/Python templates, and scripts/run_tests.py
├── projects/       # clients/, hackathons/, personal/, and starter templates/
├── docs/           # Engineering documentation and SDLC.md
├── research/       # notes/ and papers/
└── web/            # Next.js (App Router, JavaScript, Tailwind CSS) + PostgreSQL (Sequelize)
```

## Quick Start

### Prerequisites
- **Node.js** 22.12+
- **PostgreSQL**
- **Python 3** (for `competitions/scripts/run_tests.py`)

### 1. Web Hub (`web/`)
```bash
cd web
cp .env.example .env.local
# Configure DATABASE_URL and SESSION_SECRET in .env.local
npm install
npm run db:migrate
npm run dev
```

### 2. Competitive Programming Test Runner
```powershell
python competitions/scripts/run_tests.py path/to/solution.py
# or for C++
python competitions/scripts/run_tests.py path/to/solution.cpp
```

### 3. Build & Test
```bash
cd web
npm test
npm run build
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [AGENTS.md](AGENTS.md) before opening a pull request.

## License

CodeKaisen is free to use and open for contributions, **but may not be published or redistributed under your own name**. See [LICENSE](LICENSE) for full terms.

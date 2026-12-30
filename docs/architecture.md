# Architecture — Patch 6

CodeKaisen remains a Next.js modular monolith with PostgreSQL and Sequelize. Routes retain their existing URLs and API methods. Project UI, task block preview and project-specific data access now live in the projects module. Code Lab and account screens also live in feature modules. Shared infrastructure and model definitions remain in core; shared UI remains in components.

## Compatibility contract

The internal `devspace` identifiers are intentionally retained: session cookie, migration and rate-limit tables, default database name, local drafts, theme/sidebar preferences, offline cache names, diagram message protocol and judge ticket signing namespace. They are not public branding. Renaming them without explicit migration and rollback design could break existing deployments. No database schema changes are required by this patch.

## Boundaries

Route handlers may delegate to feature server modules; server modules must not be imported by client components. Existing Workspace rendering reuse remains supported. Research and Workspace are not merged in this patch. No CI workflows, dependencies, new services or infrastructure have been added.

# Architecture — Patch 6

CodeKaisen remains a Next.js modular monolith with PostgreSQL and Sequelize. Routes retain their existing URLs and API methods. Project UI, task block preview and project-specific data access now live in the projects module. Code Lab and account screens also live in feature modules. Shared infrastructure and model definitions remain in core; shared UI remains in components.

## Compatibility contract

The internal `devspace` identifiers are intentionally retained: session cookie, migration and rate-limit tables, default database name, local drafts, theme/sidebar preferences, offline cache names, diagram message protocol and judge ticket signing namespace. They are not public branding. Renaming them without explicit migration and rollback design could break existing deployments. No database schema changes are required by this patch.

## Boundaries

Route handlers may delegate to feature server modules; server modules must not be imported by client components. Existing Workspace rendering reuse remains supported. Research and Workspace are not merged in this patch. No CI workflows, dependencies, new services or infrastructure have been added.

## Patch 7 — Unified knowledge entry points

`/docs` and `/research` both render `modules/workspace/Workspace.jsx`. Research is a research-oriented entry point, not an independently filtered or private collection: the workspace selector and page tree expose the same authorized pages. Creating a page from Research uses the existing research review template. The legacy Markdown editor is retained in `modules/workspace/LegacyDocuments.jsx` (with a compatibility export at its old path) so original personal documents remain editable. Copying an owned legacy document is explicit, retains the original, and preserves its Markdown and tags in workspace blocks; it is not a two-way sync. Existing imported pages are returned rather than overwritten. The import list is paginated. Sharing a copy exposes it to the destination workspace's members under the existing policy. No schema change, new dependency, CI workflow or automatic migration is introduced. Engineering project snapshots continue to use the same workspace engine.

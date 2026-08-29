# Augment Humankind — React/Node Rewrite

This is a private, unpublished migration lab for a future React application
with a Node.js backend and a properly managed database.

## Repository shape

- `legacy/` — read-only reference snapshot of the current PHP/MySQL app.
- `apps/web/` — future React frontend boundary.
- `apps/api/` — future Node.js backend boundary.
- `docs/` — architecture, hosting, security, and migration decisions.
- `docs/local-mvp-scope.md` — first secure local vertical-slice boundary.

## Current status

The repository is intentionally local-first. The approved local direction is
React/Vite/TypeScript in `apps/web/`, Express/Node/TypeScript in `apps/api/`,
and MySQL through `mysql2`. Hostinger deployment, production database access,
authentication providers, and public URL cutover remain deferred gates.

No GitHub remote, deployment target, or production database connection is
configured. The copied `.env` is ignored and must not be used by local work.

## Run locally

From the repository root:

```bash
npm install
npm run dev
```

The React frontend normally opens at `http://localhost:5173/`; the API health
check is available at `http://localhost:3001/health`. Use these checks before
feature work:

```bash
npm run typecheck
npm run test
npm run build
```

[`docs/github-issues.md`](docs/github-issues.md) is staging material for the
full implementation roadmap. It is not a substitute for actual issues in the
new repository's GitHub Issues tab. Those issues must be created after the
repository is privately published and authorized.

## Agentic project structure

- AGENTS.md — authoritative agent workflow and rewrite context.
- CLAUDE.md / GEMINI.md — tool-specific entry points.
- CONSTRAINTS.md — active rewrite boundaries.
- DECISIONS.md — durable decisions and open verification boundaries.
- BACKLOG.md / _docs/tasks.md — proposed and active work.
- DESIGN.md — creative identity and design decisions.
- .agents/memory/MEMORY.md — adapted durable context with linked topics.

## Local safety rule

The `legacy/` snapshot is a reference. New implementation work belongs in
`apps/` and must not modify the original application repository.

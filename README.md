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

The repository is intentionally scaffold-only. React, Node framework, database,
authentication, deployment, and vendor choices remain open until they are
checked against the user's Hostinger plan and security requirements.

No GitHub remote, deployment target, production credentials, or package
installation is configured.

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

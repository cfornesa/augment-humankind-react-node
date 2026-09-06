# Augment Humankind — React/Node Rewrite

Full-stack React and Node.js application rewrite with PostgreSQL persistence and Replit Cloud Run deployment.

## Repository Architecture

- `apps/web/` — React 19, Vite, TypeScript frontend application.
- `apps/api/` — Node.js, Express, TypeScript backend API, database adapters, and migrations.
- `legacy/` — **Read-only** historical PHP/MySQL snapshot (coexistence and migration reference; never modify).
- `docs/` — Architecture, database schemas, parity crosswalks, and migration contracts.
- `REPLIT.md` — Authoritative guide for Replit Agent, Replit AI, and deployment operators.

## Runtime & Target Architecture

- **Runtime Shape**: Single-process Node.js/Express application in production. Express serves all `/api/*` routes, `/health*` probes, media endpoints, and the compiled React SPA from `apps/web/dist` (`WEB_DIST_DIR`).
- **Deployment Platform**: Replit Cloud Run (`deploymentTarget = "cloudrun"` in `.replit`).
- **Primary Database**: PostgreSQL (via Replit PostgreSQL integration, supplying `DATABASE_URL` with dialect `postgres`). MySQL is also supported for legacy coexistence.
- **Port & Binding**: Listens on the environment-provided `PORT` and `HOST` (`0.0.0.0` or `127.0.0.1`), complying with Replit and container platforms.
- **Secret Isolation**: Secrets are loaded from Replit Secrets (or local environment) and automatically redacted from runtime logs. Never commit `.env` files.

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
npm run dev:verify
```

For a production-style single-process check after building:

```bash
npm run build
npm start
```

`npm run dev:verify` starts the local Vite/API pair on an alternate API port,
checks the API health response and Vite root, and terminates both processes.
It is a repeatable smoke check for the local development baseline.

For authorized parity inspection only, export the shared production MySQL
database's `DB_*` variables in the shell without committing them, then run:

```bash
READ_ONLY_LIVE_DB_CONFIRM=YES npm run db:inspect
```

This command performs metadata and exact row-count queries only. It refuses to
run without the explicit confirmation and never performs writes, migrations,
imports, or fixture cleanup.

For a local or shared rewrite backend, set either `LOCAL_DB_HOST`,
`LOCAL_DB_PORT` (optional, default `3306`), `LOCAL_DB_NAME`, `LOCAL_DB_USER`,
and `LOCAL_DB_PASS`, or the explicit
`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASS` variables. Partial
configuration is rejected. The latter form is the coexistence path when the
PHP application and React/Node application use the same MySQL database. The API
creates a bounded connection pool lazily and
uses it for the approved read APIs and database-backed authentication boundary.
`DB_POOL_SIZE` controls connections per Node process, `DB_WORKER_COUNT` makes
the aggregate budget explicit, and `DB_CONNECTION_BUDGET` rejects an unsafe
configuration when set. `DB_POOL_QUEUE_LIMIT=0` makes mysql2 wait for an
available connection instead of rejecting queued requests; set a finite limit
only when the operational environment requires a hard queue bound.
Set `SESSION_SECRET` to at least 32 characters and `DEV_AUTH_USER_ID` to an
explicit existing local-test user id to enable the development-only login
double; it is unavailable when `NODE_ENV=production`. No OAuth provider or
mail service is configured by the local MVP. The initial public read routes
are `/api/site`, `/api/navigation`, and `/api/pages`.
Scheduled publishing is available only when `CRON_SECRET` is explicitly set to
at least 32 characters; it is not enabled by default.

`npm run dev` starts the Vite web server and the API together. The API listens
on port 3001 by default (or `API_PORT` when supplied); Vite uses its default port 5173 or the next available port. When
the ignored `.env` contains an explicit `LOCAL_DB_*` or shared `DB_*` target,
the dev runner passes that configuration to the API. It does not silently
strip a configured database target; without database values, the API starts
database-independent. For example:

```bash
cp .env.example .env.local
set -a; source .env.local; set +a
npm run dev
```

If the default API port is already in use, run `API_PORT=3011 npm run dev`;
the Vite proxy follows that port automatically.

Create the named local database and user in the local MySQL installation before
starting the API. Verify the connection without any writes with:

```bash
npm run db:local:verify
```

Verify concurrent read access through the configured pool with:

```bash
npm run db:concurrency:verify
```

This issues read-only queries, uses the same pool settings as the API, and
reports the selected database without credentials. The pool is per Node
process; set `DB_WORKER_COUNT` and `DB_CONNECTION_BUDGET` so all Node workers
plus the coexisting PHP process remain within the MySQL connection ceiling.

Never place credentials in tracked files or logs. Use the explicit shared
database target only when the operator intends the React/Node process to use
that backend; automated destructive tests still use a disposable target.

[`docs/github-issues.md`](docs/github-issues.md) is the criterion-ready source
for this repository's GitHub Issues tab. Actionable tasks must be reconciled to
actual issue links using valid authenticated access.

## Replit Setup & Deployment Guide

When importing this repository into Replit:

1. **Import from GitHub**:
   - Repository URL: `https://github.com/cfornesa/augment-humankind-react-node`
   - Language/Runtime: **Node.js** (Node >= 20.19.0).
2. **Replit Checkpoints Configuration**:
   - **Run Command**: `npm start` (defined in `.replit`; runs the Express server and auto-builds frontend if missing).
   - **Build Command**: `npm run build` (builds `@augment-humankind/web`).
   - **Development Command**: `npm run dev` (for interactive dev with hot reloading).
   - **Entrypoint**: `apps/api/src/server.ts`.
   - **Deployment Target**: `cloudrun` (Google Cloud Run via Replit Deployments).
3. **Database Provisioning**:
   - In Replit, open **Tools → PostgreSQL**. Click **Create database**.
   - Replit automatically creates a PostgreSQL instance and injects the `DATABASE_URL` environment secret.
   - The backend automatically uses dialect `postgres` when `DATABASE_URL` points to PostgreSQL.
4. **Required Secrets (Tools → Secrets)**:
   - `DATABASE_URL`: Injected by Replit PostgreSQL.
   - `SESSION_SECRET`: Secure random string (minimum 32 characters).
   - `CRON_SECRET`: Secure random string (minimum 32 characters).
   - `NODE_ENV`: `production` (for published Cloud Run deployments).
5. **Deployment to Cloud Run**:
   - Click **Deploy** in the Replit interface.
   - Replit runs `npm run build` then launches `npm start`.
   - Liveness probe: `GET /health` returns HTTP 200 `{"status":"ok","service":"api","database":"configured"}`.
   - Database readiness probe: `GET /health/database` returns HTTP 200.

For full instructions and guidelines for the Replit Agent, see [`REPLIT.md`](REPLIT.md).

## Agentic project structure

- REPLIT.md — authoritative instructions for Replit Agent and deployment operators.
- AGENTS.md — authoritative agent workflow and rewrite context.
- CLAUDE.md / GEMINI.md — tool-specific entry points.
- CONSTRAINTS.md — active rewrite boundaries.
- DECISIONS.md — durable decisions and open verification boundaries.
- BACKLOG.md / _docs/tasks.md — proposed and active work.
- DESIGN.md — creative identity and design decisions.
- .agents/memory/MEMORY.md — adapted durable context with linked topics.
- .claude/memory/MEMORY.md — Claude-compatible mirror of durable memory.

## Local safety rule

The `legacy/` snapshot is a reference. New implementation work belongs in
`apps/` and must not modify the original application repository.

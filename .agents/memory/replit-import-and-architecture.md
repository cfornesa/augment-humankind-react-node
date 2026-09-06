# Replit Import, Runtime Architecture, and Checkpoints

This topic records durable operational memory and architectural checkpoints for importing and running the React/Node rewrite in Replit.

## 1. Import & Checkpoint Invariants

When importing the repository from GitHub into Replit:
- **Language / Runtime**: Node.js (Node >= 20.19.0).
- **Run Command**: `npm start` (starts the Node.js/Express production runtime; auto-builds the React bundle if `apps/web/dist` is not yet built).
- **Build Command**: `npm run build` (runs TypeScript typecheck and Vite build for `@augment-humankind/web`).
- **Development Command**: `npm run dev` (runs Vite dev server on port 5173 with proxy to Express on port 3001).
- **Entrypoint**: `apps/api/src/server.ts` (configured in `.replit`).
- **Port & Host**: Express dynamically reads `PORT` and `HOST` (defaulting to `0.0.0.0` or `127.0.0.1`), satisfying Replit's dynamic container port mapping.
- **Deployment Target**: Cloud Run (`deploymentTarget = "cloudrun"` in `.replit`).

## 2. Database Target & Checkpoints

- **Authoritative Target**: PostgreSQL.
- **Provisioning in Replit**: Use the native **Tools → PostgreSQL** integration. Replit generates a dedicated PostgreSQL instance and sets `DATABASE_URL`.
- **Dialect**: Express auto-detects `DB_DIALECT=postgres` when `DATABASE_URL` starts with `postgres://` or `postgresql://`.
- **Legacy Boundary**: `legacy/` is a read-only PHP/MySQL reference snapshot. Never run migrations against `legacy/` or expose Hostinger credentials.

## 3. Secrets & Environment Contract

Store secrets in the Replit **Secrets** tool (never in tracked `.env` files):
- `DATABASE_URL`: PostgreSQL connection string.
- `SESSION_SECRET`: 32+ character random string for signing sessions and cookies.
- `CRON_SECRET`: 32+ character random string for protecting `/api/cron/*` endpoints.
- `NODE_ENV`: `production` for published deployments.

## 4. Operational Verification

Run these verification commands in the Replit Shell to confirm healthy setup:
- `npm run typecheck`: verifies TypeScript types across web and API.
- `npm run test`: runs API Vitest suite.
- `npm run test --workspace @augment-humankind/web`: runs Web test suite.
- `npm run replit:verify`: automated Replit runtime verifier checking port binding, `/health`, `/health/database`, SPA shell, CORS preflight, and secret redaction.
- `npm run safety:verify`: scans workspace for secret leaks or prohibited files.

## 5. Agent Instructions in Replit

Replit Agent reads `REPLIT.md` and `README.md` upon initialization. Prompting Replit Agent should reference `REPLIT.md` to ensure it adheres to npm workspaces, single-process Express SPA serving, and PostgreSQL backing.
## 6. Remote Reconciliation Discipline

When importing a newer remote repository state through the managed GitHub connector, stage non-legacy blobs outside the workspace, limit concurrent blob requests, and reconcile runtime files instead of blindly replacing them. The remote branch may contain important product features while also carrying older `.replit`, startup, or verification behavior.

**Why:** connector throttling is easy to trigger with parallel blob reads, and feature commits can coexist with local Replit hardening or race fixes that must not be regressed.

**How to apply:** preserve `legacy/`, merge active source/tests/migrations, retain the working one-process Replit runtime, then run typecheck, full tests, runtime/dev verification, workflow checks, and a final legacy diff.

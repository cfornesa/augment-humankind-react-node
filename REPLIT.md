# Replit Agent Guide — Augment Humankind

This document provides authoritative guidance for Replit Agent, Replit AI, and deployment operators when working in this Replit workspace.

---

## 1. Project Overview & Architecture

- **Stack**: Full-stack TypeScript application organized as an npm workspaces monorepo:
  - `apps/web/`: React 19, Vite, TypeScript frontend.
  - `apps/api/`: Node.js, Express, TypeScript backend.
  - `legacy/`: **READ-ONLY** historical PHP/MySQL snapshot. **Never edit, delete, or run migrations in `legacy/`.**
  - `docs/`: Architecture, database schemas, API parity crosswalks, and migration contracts.
- **Production Runtime Shape**: Single-process Node.js/Express application.
  Express serves all `/api/*` REST routes, `/health*` probes, media endpoints, and the compiled React SPA from `apps/web/dist` (`WEB_DIST_DIR`).
- **Deployment Target**: Google Cloud Run via Replit Deployments (`deploymentTarget = "cloudrun"` in `.replit`).

---

## 2. Replit Run & Build Configuration

| Setting | Value | Notes |
|---|---|---|
| **Run Command** | `npm start` | Spawns API server; auto-builds frontend if `apps/web/dist` is missing |
| **Build Command** | `npm run build` | Builds `@augment-humankind/web` via `tsc` + Vite |
| **Development Command** | `npm run dev` | Launches hot-reloading Vite dev server (5173) + Express API (3001) |
| **Entrypoint** | `apps/api/src/server.ts` | Configured in `.replit` |
| **Host & Port** | Binds to `0.0.0.0` and `PORT` | Respects Replit environment-provided `PORT` and `HOST` |

---

## 3. Database Architecture

- **Authoritative Target**: **PostgreSQL** (provided natively via Replit's PostgreSQL tool).
- **Connection Variable**: `DATABASE_URL` (automatically injected by Replit PostgreSQL, or manually configured in Secrets).
- **Dialect**: `DB_DIALECT=postgres` (defaults to PostgreSQL when `DATABASE_URL` is postgresql://).
- **Safety Rule**: Never create SQLite databases as substitutes. Never run unisolated automated fixtures or destructive queries against live shared databases.

---

## 4. Replit Secrets & Environment Variables

Configure these in the **Tools → Secrets** panel:

### Required Secrets
- `DATABASE_URL`: PostgreSQL connection URI (e.g. `postgresql://user:pass@host:5432/dbname?sslmode=require`).
- `SESSION_SECRET`: Random string, minimum 32 characters (used for cookie signatures & token hashes).
- `CRON_SECRET`: Random string, minimum 32 characters (secures `/api/cron/*` endpoints).
- `NODE_ENV`: Set to `production` for published deployments (or `development` in workspace).

### Optional Secrets
- `ADMIN_GITHUB_USERNAMES`: Comma-separated list of GitHub usernames (e.g. `cfornesa`). Authenticating via GitHub OAuth with a matching handle automatically grants `admin` privileges and access to `/admin`.
- `ADMIN_EMAILS`: Comma-separated list of admin email addresses (e.g. `admin@example.com,lead@example.com`). Users authenticating via OAuth whose verified email matches an entry here are automatically granted `admin` privileges.
- `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`: GitHub OAuth application credentials. Omitting them hides the GitHub sign-in button without errors.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google OAuth 2.0 Web Client credentials. Omitting them hides the Google sign-in button without errors.
- `AI_SETTINGS_ENCRYPTION_KEY`: 32-character key for encrypting provider API keys and platform tokens stored in the database. (AI keys and models are configured in the Admin Settings UI, not in environment variables).
- `CORS_ALLOWED_ORIGINS`: Comma-separated allowlist for split-origin setups (e.g. `https://my-frontend.example.com`).
- `SMTP_*`: Optional/retired. Email delivery has been retired in favor of OAuth (#59 / #60); omitting SMTP starts the server cleanly with mail disabled.

### OAuth Provider Setup & Callback URLs

When registering OAuth applications in provider developer consoles:

1. **GitHub OAuth**:
   - In GitHub Settings → Developer Settings → OAuth Apps → New OAuth App:
   - **Homepage URL**: Your published application URL (e.g. `https://your-app.replit.app` or `http://localhost:3001` locally).
   - **Authorization callback URL**: `https://<your-published-domain>/auth/github/callback` (or `http://localhost:3001/auth/github/callback`).
   - Store the generated Client ID and Client Secret in Replit Secrets as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

2. **Google OAuth**:
   - In Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs (Web application):
   - **Authorized JavaScript origins**: `https://<your-published-domain>` (and `http://localhost:3001` or `http://localhost:5173`).
   - **Authorized redirect URIs**: `https://<your-published-domain>/auth/google/callback` (and `http://localhost:3001/auth/google/callback`).
   - Store the Client ID and Client Secret in Replit Secrets as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

3. **Graceful Provider Degradation**:
   - Unconfigured providers (e.g., WordPress, Microsoft, Facebook) and unconfigured SMTP can simply be omitted from Secrets.
   - The API server starts cleanly without errors when optional providers are absent.
   - The login UI dynamically checks `/api/auth/providers` and only displays sign-in buttons for actively configured OAuth providers.
   - If no SMTP credentials are provided, email sign-in is cleanly hidden from the UI.

**Security Invariant**: Never commit `.env` files. Secrets are automatically redacted from logs during startup.

---

## 5. Health Probes & Endpoint Routing

- **Liveness Probe**: `GET /health`
  - Returns `200 OK`: `{"status":"ok","service":"api","database":"configured"|"not_configured"}`
  - Credential-free. Stays healthy even before database connection pool initializes.
- **Readiness Probe**: `GET /health/database`
  - Returns `200 OK` when PostgreSQL probe query succeeds.
  - Returns `503 Unavailable` with `reason: "not_configured"` or `reason: "connection_failed"` if unreachable.
  - Never leaks database passwords or driver internals.
- **SPA Shell**: `GET /` and client routes return `apps/web/dist/index.html`.
- **API 404 Isolation**: `GET /api/*` requests for nonexistent endpoints return JSON `404 {"error":"not_found"}` and are **never** intercepted by the SPA HTML fallback.

---

## 6. Verification & Quality Commands

Always run these commands to verify changes before committing:

```bash
# Type check both web and API
npm run typecheck

# Run API unit & integration test suite
npm run test

# Run Web frontend unit tests
npm run test --workspace @augment-humankind/web

# Comprehensive Replit runtime verifier (verifies port binding, health, shell, CORS, cron auth, redaction)
npm run replit:verify

# Safety scanner (verifies no tracked .env, no prohibited files, no secret leaks)
npm run safety:verify
```

---

## 7. Rules for Replit Agent

1. **Do not modify `legacy/`**: The legacy PHP code is read-only reference.
2. **Preserve boundaries**: Active rewrite code lives strictly in `apps/web/` and `apps/api/`.
3. **No secret leaking**: Do not print, commit, or hardcode credentials.
4. **Follow task governance**: Track work in `_docs/tasks.md` and `BACKLOG.md`.

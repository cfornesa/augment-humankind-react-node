# Dependencies

The local stack was approved on 2026-08-29. Hostinger deployment is deferred;
these dependencies are for local development and testing only. Versions below
are the registry versions checked at approval time and will be pinned by the
lockfile during installation.

## Approved local runtime

| Package | Version | Purpose | Data leaving this repository | If it changes | Replacement/self-hosted path |
|---|---:|---|---|---|---|
| React | 19.2.8 | Browser UI runtime | None by itself | UI cannot build/run | Preact or another local UI runtime |
| React DOM | 19.2.8 | React browser renderer | None by itself | UI cannot render | Another React-compatible renderer |
| Vite | 8.2.2 | Frontend dev server and production bundler | None by itself | Frontend build/dev workflow breaks | Another local bundler |
| Express | 5.2.1 | Node HTTP API framework | Request data stays on the configured server | API routing/middleware requires adaptation | Fastify or NestJS, subject to a new decision |
| `mysql2` | 3.24.2 | MySQL driver | Only data sent to the explicitly configured MySQL host | Database access requires adaptation | Another MySQL driver or native SQL client |
| Zod | 4.5.2 | Runtime request/config validation | None by itself | Validation adapters require updates | Project-owned validation or another local validator |
| Helmet | 8.3.0 | Security response headers | None by itself | Header configuration requires review | Explicit project-owned headers |

The API will not connect at startup until a separate rewrite development
database is explicitly configured. The copied root `.env` is treated as live
PHP production access and is never a local runtime target.

## Approved development tooling

| Package | Version | Purpose |
|---|---:|---|
| TypeScript | 7.0.2 | Static typing for web and API |
| `@vitejs/plugin-react` | 6.1.1 | React support in Vite |
| `tsx` | 4.23.12 | Local TypeScript execution for the API |
| Vitest | 4.1.11 | Unit and API test runner |
| Supertest | 7.2.2 | In-process HTTP API tests |

Type packages are development-only declarations and do not transmit data.

## Deliberately deferred

- OAuth provider, email provider, AI provider, syndication provider, and
  reCAPTCHA integration: local deterministic doubles come first.
- ORM and migration package: migrations remain versioned SQL with a
  project-owned runner until the schema review gate is complete.
- Hostinger deployment adapter or SDK: no deployment work is authorized yet.

Before adding any new runtime, framework, database client, authentication
provider, hosting integration, or external service, record its purpose, data
exposure, failure impact, replacement path, and exact approved version here.

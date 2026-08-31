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
| `sharp` | 0.34.3 | Local rasterization of deterministic Open Graph cards | None; rendering is performed in the API process | PNG card generation requires this native image runtime | Keep the approved SVG fallback or use another locally installed PNG renderer |

The scaffold API does not connect at startup. The PHP and React/Node
applications may both connect to the same explicitly configured MySQL backend
during coexistence. The guarded `npm run db:inspect` utility remains a
read-only inspection tool; it is not the runtime configuration path.

The API prefers the four-variable local target
(`LOCAL_DB_HOST`, `LOCAL_DB_NAME`, `LOCAL_DB_USER`, `LOCAL_DB_PASS`) and also
accepts explicit `DB_*` variables or a validated `REWRITE_DATABASE_URL` using
the `mysql://` or `mariadb://` schemes. The root dev runner passes only the
explicit database configuration through to the API. Pool sizing is
configurable per process with `DB_POOL_SIZE`; `DB_WORKER_COUNT` and optional
`DB_CONNECTION_BUDGET` make the aggregate connection budget explicit, while
mysql2 waits for available connections by default.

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
AI provider execution is an opt-in external integration. When configured with
`AI_PROVIDER_ENDPOINT`, `AI_PROVIDER_API_KEY`, and `AI_PROVIDER_MODEL`, the
server sends bounded prompts to that endpoint; missing or failed configuration
returns a truthful bounded error. AI vendor-key persistence requires the
server-only `AI_SETTINGS_ENCRYPTION_KEY` environment variable. Node matches the legacy AES-256-GCM dot-separated format
(12-byte IV, 16-byte authentication tag, base64 fields), so the existing
database representation remains interoperable. Plaintext keys are accepted
only in the protected request body, encrypted before database insertion, and
never returned by an API or bundled into React. Provider execution is a
separate integration boundary.

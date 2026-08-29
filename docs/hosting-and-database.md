# Hosting and database decision record

Status: open discovery item.

The rewrite must be a React application hosted on Hostinger, with a secure
Node.js backend and a proper database. This repository does not yet encode a
framework, database engine, authentication provider, or deployment topology.

## Questions to answer before implementation

1. Which Hostinger plan is active, and does it provide a supported Node.js
   runtime for long-running backend processes, or only static/PHP hosting?
2. If Node.js is supported, how are process isolation, TLS, environment
   secrets, logs, restarts, and database network access configured?
3. Which managed or self-hosted database is available on that plan, and what
   backups, access controls, encryption, and migration workflow does it offer?
4. Can the React build be served as static assets while the API runs under a
   separate origin or reverse-proxied path without weakening cookies, CORS, or
   CSRF protections?

## Explicit non-decisions

- No database schema has been designed.
- No public URL structure has been selected.
- No OAuth provider or external vendor has been selected.
- No dependency has been installed.
- No deployment or GitHub publication has been performed.

## Candidate shapes to evaluate later

- Hostinger serves the React static build and Node API, with a Hostinger
  database if the plan supports secure Node execution and private DB access.
- Hostinger serves the React static build while the API and database run on a
  separately secured service, if the plan cannot safely run Node.
- A Hostinger-compatible PHP/static delivery remains a fallback only if Node
  hosting is unavailable; this would not satisfy the requested architecture
  without an explicit change of direction.

The next decision requires the exact Hostinger plan name and current product
capabilities. Verify those before adding runtime or database dependencies.


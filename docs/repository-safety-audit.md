# Repository Safety Audit

Audit scope: local rewrite repository before implementation.

## Verified

- Root `.env` is ignored by `.gitignore` and is not tracked.
- `.env.local` and `.env.production` patterns are also ignored.
- No Git remote is configured for the new repository.
- No `package.json`, lockfile, build output, or application dependency has
  been added yet.
- The `legacy/` directory is the intentional read-only source reference.
- SQL files under `legacy/` are source schema/migration material, not a
  database dump and not authorization to connect to any target.
- The guarded live database metadata audit was run with
  `READ_ONLY_LIVE_DB_CONFIRM=YES npm run db:inspect`; it issued only metadata
  and exact row-count reads and performed no write, export, import, migration,
  or deployment.
- `npm run safety:verify` performs a dependency-free scan of Git-visible files,
  confirms `.env` is not tracked, rejects dump/log/local-database filenames,
  and checks for high-confidence private-key and provider-key patterns without
  printing file contents.
- A clean `npm run dev` smoke test with database and secret variables removed
  started both local processes, returned API health with `database:
  not_configured`, and served the Vite HTML root. Stale rewrite processes that
  had loaded `.env` were stopped before the test.
- The dev runner passes only the approved local `LOCAL_DB_*` target to its API
  child and strips `DB_*` and `REWRITE_DATABASE_URL` production-style targets.
  This is an additional process-level guard against accidental live PHP
  database use.
- The dev runner starts each child in its own process group and tears down the
  groups on exit, preventing orphaned Vite/tsx/API processes after Ctrl-C.

## Required before implementation

- Verify archive/build procedures exclude `.env`, ignored environment files,
  database exports, runtime logs, and local database files.
- Create separate non-production environment files only after the development
  and test database credentials exist.
- Run `npm run safety:verify` in the CI/release checklist before issue
  publication and continued repository use.
- Re-run this audit after any package installation and before any database
  write, export, import, migration, or deployment.

## Boundary

This audit does not inspect or print the contents of any environment file. A
file being ignored proves only that Git excludes it; it does not prove that a
build tool, archive command, Hostinger upload, or editor plugin excludes it.

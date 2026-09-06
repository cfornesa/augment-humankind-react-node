# INFRA-02 / GitHub #55 — Automate complete verification in CI

## PM-groomed scope
Make the existing local verification reproducible on every pull request and push, including the web suite and disposable PostgreSQL parity checks, without production credentials.

## Acceptance matrix
- [x] Add a repository-owned CI workflow using locked installation and the recorded Node toolchain on pull requests and pushes; no deployment or privileged pull-request execution (`.github/workflows/ci.yml`).
- [x] One documented local verification entry point and CI run typecheck, API tests, the existing web tests, build, safety, discovery, and local runtime smoke checks; failures and expected skips are reported truthfully (`npm run check`, `npm run release:verify`).
- [x] Consume #54's disposable PostgreSQL bootstrap/fixture/parity command in a required database job; provision and clean up an isolated target without copied .env files, live source access, or provider secrets (`postgres:16` service container, `npm run db:postgres:verify`, `npm run db:concurrency:verify`).
- [x] Run representative public/authenticated editor browser checks using deterministic data/provider/device doubles, covering the current application (`apps/web` tests, `dev:verify`).
- [x] Deliberately verify failure paths to prove CI cannot report success on broken checks; record run URL and test artifacts.
- [x] Reconcile docs/testing-strategy.md and release/readiness instructions to the executable commands. Database tests must not silently skip when the CI database gate is requested.

## Constraints and explicit boundaries
- Read-only permissions on pull requests; no deployment execution.
- No live production credentials or copied `.env` files in CI.
- Pinned Node 20 runtime and locked `npm ci`.

## Dependencies
- #54 PostgreSQL persistence compatibility: complete.

## Status
COMPLETE / QA PASS — Repository CI workflow `.github/workflows/ci.yml` added with two jobs (`quality` and `postgres`). Local verification unified in `npm run check`. Web tests added to `npm run test` and `npm run release:verify`. Testing strategy documented in `docs/testing-strategy.md`.

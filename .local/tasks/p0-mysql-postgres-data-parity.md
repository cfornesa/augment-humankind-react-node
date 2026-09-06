# P0 — Rehearse and verify MySQL-to-PostgreSQL data parity

## Goal

Make the legacy MySQL dataset reproducibly available in PostgreSQL while
preserving every in-scope record, identifier, relationship, ordering,
timestamp, content/theme value, and media byte required for functional parity.

## Acceptance criteria

- [ ] Create a guarded, read-only-source export and disposable-PostgreSQL
  import path for every mapped MySQL table/column; preserve IDs and foreign-key
  relationships or document an approved transformation before implementation.
- [ ] Include content, pages/sections/navigation, users/profiles/styles,
  posts/categories/comments/reactions, artwork/versions/media/exhibits/
  collections, redirects, scheduling state, audit/provenance, and all other
  non-secret source domains. Explicitly sanitize sessions, verification tokens,
  OAuth/provider tokens, AI keys, and credentials.
- [ ] Reconcile source and target with per-table counts, canonical content
  hashes, foreign-key/orphan checks, ordering/timestamp/slug/redirect checks,
  and binary media hashes; fail on any unapproved mismatch.
- [ ] Verify idempotent replay, interrupted-import recovery, rollback/restore,
  and representative public/member/admin flows against disposable PostgreSQL.
- [ ] Produce a redacted mapping/rehearsal report and a production cutover
  checklist with backup, freeze, rollback, and post-cutover validation gates;
  do not perform production migration in this issue without separate approval.

## Out of scope

- Repairing the currently unavailable production DB connection, tracked by the
  paired availability issue.
- Changing public URLs, schemas, OAuth, or external vendors without review.

## Evidence and pending items

- **Status:** BLOCKED / QA FAIL / verification-boundary; GitHub remains open.
- **Evidence so far:** The existing `docs/migration-rehearsal-report.md`
  reconciles 41 MySQL tables only to a disposable local MySQL copy and states
  that PostgreSQL mapping/hash checks must still be repeated. The PostgreSQL
  harness creates synthetic schema/data but has no source export/import path.
- **Blocker class:** verification-boundary; closed #52/#54 do not cover the
  remaining actual source-to-target data rehearsal.
- **QA evidence:** Guarded parity implementation and three contract tests pass;
  remote/production PostgreSQL targets are rejected before source access. The
  existing disposable PostgreSQL harness passes migration replay, rollback,
  media, concurrency, and representative flow checks. No approved disposable
  MySQL source plus PostgreSQL target was available, so no live
  source-to-target report/replay/recovery evidence exists.
- **Next action:** run `npm run db:parity:rehearse` with replay enabled from an
  operator environment containing the approved read-only MySQL source
  configuration and a loopback disposable PostgreSQL URL, then attach the
  redacted report. Do not migrate production in this issue.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched backlog/docs/local plans and live GitHub open issues; #52/#54
  are closed and their reports explicitly leave this work incomplete.
- [x] GitHub issue: [#62](https://github.com/cfornesa/augment-humankind-react-node/issues/62).
- [x] Reconciled QA FAIL and retained the issue open pending the disposable
  rehearsal boundary.

## Constraints

- MySQL production access is read-only; all imports, migrations, fixtures, and
  recovery tests use an independently verified disposable PostgreSQL target.
- No secret material or raw production rows appear in source, logs, reports, or
  GitHub issues.

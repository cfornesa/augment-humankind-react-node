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

- **Status:** QA PASS / COMPLETE; GitHub [#62](https://github.com/cfornesa/augment-humankind-react-node/issues/62) is closed with state reason `completed`.
- **Evidence:** With the operator-provided read-only MySQL configuration loaded
  through Node's env-file support, the guarded rehearsal imported 41 mapped
  tables from `local_augment` into the explicitly named disposable PostgreSQL
  database `augment_humankind_parity_disposable_20260906`. It reported zero
  row-count or canonical digest mismatches and zero foreign-key orphans on both
  the first pass and the replay pass. The private redacted report is written
  with mode 0600 to `/private/tmp/postgres-parity-report-20260906.json` and
  contains no credentials or row contents.
- **QA evidence:** The parity contract tests pass; the independent PostgreSQL
  harness passes migration replay, rollback, binary BYTEA roundtrip, rate-limit
  upsert, representative flows, and 16 concurrent requests using 10
  connections. A forced abort after three imported tables left zero mapped rows,
  and a subsequent recovery/replay pass returned zero mismatches/orphans.
  Public, member, and admin probes passed against disposable PostgreSQL. The
  target guard rejects non-loopback or non-disposable URLs before source access.
- **Source safety:** The source export was guarded and read-only, mode 0600,
  and contained 41 tables after excluding rewrite-local state and sensitive
  domains. Retired secret/token columns were nulled, malformed JSON failed
  closed, and legacy identifiers without source foreign keys were preserved as
  text with their transformation documented. No production or shared target
  was written.
- **Blocker class:** None for the rehearsal acceptance criteria. Production
  content cutover remains explicitly out of scope and is still gated by #61.
- **Next action:** None for #62. Keep the production import/cutover unperformed;
  #61 must separately pass its published-content criteria before #63 can begin.
- **Durable memory link:** `.agents/memory/production-postgres-parity.md`.

## Discovery gate

- [x] Searched backlog/docs/local plans and live GitHub open issues; #52/#54
  are closed and their reports explicitly leave this work incomplete.
- [x] GitHub issue: [#62](https://github.com/cfornesa/augment-humankind-react-node/issues/62).
- [x] Reconciled QA PASS and closed the issue after the disposable rehearsal
  boundary passed.

## Constraints

- MySQL production access is read-only; all imports, migrations, fixtures, and
  recovery tests use an independently verified disposable PostgreSQL target.
- No secret material or raw production rows appear in source, logs, reports, or
  GitHub issues.

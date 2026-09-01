# AH-14 / GitHub #52 — reversible MySQL-to-PostgreSQL migration

## PM-groomed scope

The source is the existing Hostinger MySQL database used by the current PHP
application. The fixed rewrite target is Replit PostgreSQL. Hostinger is not a
deployment target for the rewrite; it is only the read-only migration source
during coexistence.

## Acceptance matrix

- [ ] Inventory all in-scope source tables/columns and records, including
  users, content, navigation, styles/themes, media, slugs/redirects,
  drafts/versions, ownership, provenance, scheduled/publication state, and
  operational records; assign each preserve/transform/sanitize/replace/retire.
- [ ] Document the separate-database topology: source reads are guarded and
  read-only; the Replit PostgreSQL target receives imported data; credentials,
  backups, network access, coexistence writes, and cutover implications are
  explicit. No in-place rewrite connection to Hostinger is part of this task.
- [ ] Produce a repeatable, secret-free export/import plan that preserves
  identifiers, relationships, ordering, timestamps, slugs, redirects, and
  media bytes or an explicitly durable portable media boundary. Rehearsals
  write only to disposable targets.
- [ ] Reconcile source and target with row counts, foreign-key/orphan checks,
  content and media hashes, styles/themes, pages/renderings, URLs/redirects,
  and representative authenticated/admin workflows.
- [ ] Rehearse repeatability/idempotence and rollback/restore on disposable
  data, then produce a redacted evidence report and go/no-go checklist.
- [ ] Define the later cutover sequence, freeze window, backup/restore point,
  rollback trigger, and post-cutover read/write checks without performing
  production migration or domain cutover.

## Dependencies and boundaries

- #51 is complete and records the Replit/PostgreSQL runtime, secret, durable
  data, origin, job, and rollback boundaries.
- Existing local migration machinery and source schema inventory are inputs;
  implementation must validate them against the target PostgreSQL design from
  #54 rather than assuming MySQL SQL is portable.
- #54 owns PostgreSQL driver/query/schema compatibility. #53 owns runtime,
  durable media/job implementation, and browser verification.
- No production writes, schema changes, domain changes, credential disclosure,
  external storage/vendor adoption, or changes to `legacy/` are allowed.
- Session, verification-token, OAuth/provider-token, AI-key, and other secret
  material must be excluded or invalidated in disposable copies while
  preserving approved user/content data.

## Verification plan

Engineering produces a source-to-target mapping matrix, procedure, disposable
rehearsal output, reconciliation queries/results, rollback evidence, and a
redacted report. QA reruns the procedure against a disposable target and
verifies every criterion. Production cutover remains a later explicit gate.

## Discovery gate

Searched `_docs/tasks.md`, `.local/tasks/`, the migration docs, and existing
GitHub issues. This reuses #51, #54, and the existing AH-12 migration machinery;
no duplicate issue is needed. Former #19 is closed as not planned and is not a
dependency or deployment task.

## Status

ACTIVE — engineering evidence complete; awaiting QA.

## Evidence

- `docs/migration-mapping-matrix.md` records source-to-Replit PostgreSQL
  mappings, dispositions, rehearsal sequence, and the later cutover gate.
- `docs/migration-rehearsal-report.md` records the redacted results.
- `LOCAL_DB_RECOVERY_CONFIRM=YES npm run db:recovery:verify` passed rollback,
  restore, interrupted-import resume, and idempotent replay on disposable data.
- `READ_ONLY_LIVE_DB_CONFIRM=YES LOCAL_DB_RECONCILE_CONFIRM=YES npm run
  db:reconcile:local` passed with 41 comparable tables and zero schema, row,
  content, foreign-key, or media-hash mismatches after an explicit refresh of
  three drifted local tables.

Next action: QA reruns the evidence and verifies each criterion, then the
orchestrator reconciles and closes #52 if QA passes.

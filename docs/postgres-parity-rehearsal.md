# MySQL → PostgreSQL parity rehearsal

This is the disposable rehearsal boundary for issue #62. It is deliberately
separate from the production application process and never writes to the
MySQL source.

## Commands

Set `READ_ONLY_LIVE_DB_CONFIRM=YES`, the existing read-only MySQL source
configuration (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`), and a
loopback disposable `PARITY_POSTGRES_URL`. Then run:

```bash
POSTGRES_PARITY_CONFIRM=YES PARITY_REPLAY_CONFIRM=YES \
  PARITY_REPORT_FILE=./tmp/postgres-parity-report.json \
  npm run db:parity:rehearse
```

The target guard accepts only PostgreSQL on `localhost`, `127.0.0.1`, or
`::1`, with a database name containing `test`, `dev`, `disposable`, `sandbox`,
or `preview`. The command applies the project-owned PostgreSQL migrations,
reads every mapped source table, and imports into the disposable target in
foreign-key order inside a transaction. A second pass is optional but
recommended; it truncates and replays the same allowlist so the report proves
convergence without duplicate rows.

The report contains table names, counts, SHA-256 digests, orphan counts, and
sanitization metadata only. It does not contain row values, binary payloads,
connection strings, or credentials. The excluded tables are sessions,
verification tokens, OAuth/provider accounts and connections, AI vendor
credentials/settings, and syndication credentials. Three explicitly retired
credential columns are written as `NULL` in the disposable target:
`forms.encrypted_recaptcha_secret`,
`art_piece_versions.attempt_sequence_token`, and
`site_theme_snapshots.attempt_sequence_token`.

## Reconciliation and recovery gates

The command fails on missing mapped tables/columns, count mismatches, canonical
content-digest mismatches, or PostgreSQL foreign-key orphans. The digest
covers ordering, timestamps, slugs, redirects, content, theme values, and
media bytes; binary columns are also named in the report for explicit review.
For PostgreSQL JSON/JSONB columns, whitespace-only source placeholders are
normalized to `NULL`; any nonempty malformed JSON fails the import. This is
reported as a sanitization transformation rather than silently coerced.
The legacy `ai_personas.user_id` value is preserved as text without a
PostgreSQL foreign key because the source has no FK and its numeric identifier
cannot be safely mapped to the UUID-based `users.id` values.

Run the existing disposable PostgreSQL harness after the import to verify
migration replay, transaction rollback, binary media roundtrip, concurrency,
and representative public/member/admin repository flows:

```bash
npm run db:postgres:verify
```

The parity target is never a published or shared database. An interrupted
import is rolled back by the transaction; the recovery procedure is to reset
the named disposable database, rerun migrations, and rerun the rehearsal. No
production migration or cutover is authorized by this command.

QA may set `PARITY_ABORT_AFTER_TABLE` to a positive table count on a fresh
disposable target to force a rollback and verify that no partial rows remain;
this is test evidence only and is not part of a production cutover command.

## Production cutover checklist (later, separately approved)

1. Freeze approved MySQL writes and record the freeze timestamp.
2. Take and independently verify a read-only source export/checksum.
3. Rehearse the exact allowlist and record the redacted report and migration
   version.
4. Obtain explicit approval for any production import and runtime switch.
5. Back up the target, import transactionally, and run public, member, admin,
   media, feed, redirect, scheduling, and audit validation gates.
6. If any gate fails, restore the target backup or roll back the application
   artifact according to the approved runbook; do not silently reverse data.

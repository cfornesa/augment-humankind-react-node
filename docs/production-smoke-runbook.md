# Credential-free published smoke runbook

Issue #63 owns the operator smoke contract. It is intentionally read-only and
does not log response bodies, credentials, content, or database diagnostics.

## Operator trigger

After every approved publish or restart, run the command from a trusted local
shell with only the published origin:

```bash
PUBLISHED_APP_URL=https://augmenthumankind.com npm run smoke:published
```

The probes check the shell, liveness, database readiness, site settings,
navigation, and page data. The output contains only HTTP statuses, bounded
parser results, and a classification. Exit status is nonzero for liveness,
database, empty-content, or route/schema failures.

## Handoff and rollback

- `liveness_failed`: hand off to the deployment operator; inspect the
  published revision and runtime logs without copying secrets.
- `database_connectivity_failed` or `database_unavailable`: stop public
  release promotion, verify the existing PostgreSQL binding and TLS mode, and
  roll back the application artifact if the prior revision was healthy.
- `empty_content`: do not copy a development database into production from
  this command. Hand off to the migration owner for the separately approved
  MySQL-to-PostgreSQL parity/cutover procedure.
- `route_schema_failed`: stop promotion and hand off to the API engineer;
  inspect the bounded response shape and artifact revision.

Store the redacted JSON output with the deployment evidence for the approved
release. No CI job sets `PUBLISHED_APP_URL`; local contract tests use synthetic
responses and cannot contact production.

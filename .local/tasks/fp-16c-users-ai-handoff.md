# FP-16c / GitHub #42 — users, profiles, and AI settings complete

Status: complete after local PM/engineering/QA review and GitHub closure.

The local React/Node implementation covers the issue-defined administration
surface: bounded admin user inventory/detail/editing; profile-photo
upload/removal through the inspected local blob boundary; allowlisted profile
style reads and writes; AI vendor-profile CRUD; persona CRUD; encrypted AI-key
CRUD with metadata-only reads and server-side encryption; vendor preference
selection; ownership checks; admin authorization; CSRF protection; bounded
validation; and audit records for protected writes. The React admin routes
expose the user/profile, AI profile, persona, key, and vendor-preference
surfaces and preserve empty/unavailable states.

Evidence:

- `apps/api/tests/health.test.ts` covers protected profile settings, admin user
  inventory/editing, profile photos, style validation, AI profiles, encrypted
  key refusal/redaction, personas, and vendor preferences.
- `apps/api/src/app.ts` and `apps/api/src/database.ts` enforce the protected
  route, input bounds, user ownership/existence checks, and metadata-only
  responses.
- `apps/web/src/main.tsx` provides the corresponding protected admin forms,
  upload/removal controls, empty states, and failure messages.
- Full API, typecheck, production build, diff, and repository safety checks
  pass in the current backlog session.

Provider credential/callback evidence remains outside this local CRUD issue.
QA PASS was posted to GitHub issue #42 and the issue was closed as COMPLETED;
the remote closure state was verified. No provider calls or production/shared
database writes were required or performed by the local test suite.

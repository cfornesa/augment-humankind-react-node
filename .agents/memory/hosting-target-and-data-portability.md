# Hosting Target and Data Portability

The rewrite has a decided primary path: Replit with PostgreSQL, Replit-managed
secrets, and portable runtime/storage boundaries. Hostinger hosts only the
current PHP implementation and its existing MySQL application; it is not the
deployment target for this React/Node rewrite. Hostinger deployment validation
is not a task or prerequisite for Replit implementation or readiness.

The user approved Replit/PostgreSQL as the architecture on 2026-09-01.
Account-specific Replit observations (plan limits, exact deployment controls,
logs, rollback, and scheduler behavior) are deployment-verification evidence,
not a platform-selection blocker. Implement against the documented Replit
contract and verify those account details when a deployment window is
available.

Treat the existing Hostinger MySQL as the authoritative content source until a
target decision and reversible migration rehearsal are complete. Exact pages,
sections, navigation, copy, theme/style fields, slugs, redirects, version
state, ownership, and media fidelity are product requirements. Credentials,
sessions, provider tokens, and other secrets must be sanitized or invalidated
outside the approved production target.

Never infer a PostgreSQL migration is safe because the frontend is React. The
database is behind the Node/API boundary; changing engines requires explicit
SQL, schema, data, media, transaction, and operational reconciliation.

Linked issues: AH-13/#51 (Replit runtime contract) and AH-14/#52 (reversible
target data migration). The former Hostinger issue #19 is closed as not planned;
Hostinger remains historical/current-PHP context only.

For the selected Replit target, AH-15/#54 must address the current
mysql2-only implementation and MySQL-specific SQL/schema semantics before a
PostgreSQL database can be authoritative. AH-16/#53 must address the current
relative same-origin frontend requests, session/CSRF cookie assumptions,
implicit server bind, database-backed LONGBLOB media, and HTTP cron endpoints
before a split-origin topology is safe. AH-14/#52 must rehearse the
Hostinger-MySQL-to-Replit-PostgreSQL migration against disposable data.

The user's explicit Replit/PostgreSQL direction authorizes the dependency
review needed for #54; any new package must still be recorded in that issue and
verified without connecting tests to the shared production database.

Disposable PostgreSQL verification can run locally; a Replit account is not a
prerequisite. Distinguish adapter/migration smoke evidence from a complete
application-schema bootstrap and dataset reconciliation. MySQL-only import,
recovery or concurrency commands do not verify PostgreSQL. #54 owns these
portable harness and data boundaries; #55 consumes them in CI. A confirmation
flag alone does not prove a target is disposable: verify target identity before
mutating migrations, fixtures or recovery operations. #53 retains published
deployment evidence as a later release gate.

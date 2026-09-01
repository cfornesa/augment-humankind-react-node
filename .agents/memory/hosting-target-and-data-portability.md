# Hosting Target and Data Portability

The rewrite has two materially different hosting paths: Hostinger can run the
existing React/Node application with hPanel-selected install/start settings,
Hostinger-managed secrets, and the existing MySQL source; Replit may provide
stronger autoscaling but requires account-specific publication evidence and a
deliberate database/storage decision; Appwrite is a backend-platform migration,
not a drop-in host for the Express/MySQL application.

Treat the existing Hostinger MySQL as the authoritative content source until a
target decision and reversible migration rehearsal are complete. Exact pages,
sections, navigation, copy, theme/style fields, slugs, redirects, version
state, ownership, and media fidelity are product requirements. Credentials,
sessions, provider tokens, and other secrets must be sanitized or invalidated
outside the approved production target.

Never infer a PostgreSQL migration is safe because the frontend is React. The
database is behind the Node/API boundary; changing engines requires explicit
SQL, schema, data, media, transaction, and operational reconciliation.

Linked issues: AH-13/#51 (hosting decision) and AH-14/#52 (reversible target
data migration), alongside AH-12c/#19 for the existing Hostinger path.

# Security and secrets

The legacy tree contains deployment examples and code that assumes Hostinger
and PHP. Never reuse its credentials, environment files, database access,
OAuth configuration, or production assumptions in the rewrite.

The browser receives public configuration only. Database credentials,
session-signing secrets, OAuth client secrets, provider keys, and privileged
authorization decisions stay on the Node server or hosting secret store.

Treat Hostinger as an unverified capability boundary until the exact plan's
Node runtime, process isolation, TLS, secret storage, logs, backups, and
database networking are documented. Do not add a vendor dependency to solve a
hosting gap without recording the failure mode, alternative, and approval.


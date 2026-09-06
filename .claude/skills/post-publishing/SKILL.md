---
name: post-publishing
description: Run the credential-free verification and backlog handoff after the user confirms a republish or redeploy.
---

# Post-Publishing

Use this skill when the user says that a deployment was republished,
redeployed, or published successfully and asks what to verify next. It is a
post-deployment verification workflow; it does not authorize another publish,
database write, destructive repair, or production configuration change.

## Workflow

1. Treat the user's republish statement as deployment evidence, not as proof
   that the application is healthy. Read the current issue/backlog state and
   identify the release issue or readiness gate still open.
2. Resolve the canonical public origin in this order:
   - an origin explicitly supplied by the user;
   - `PUBLISHED_APP_URL` in the verification shell/environment;
   - an authoritative project runbook or deployment record.

   Do not guess a preview, `*.replit.app`, or redirected domain when the
   canonical origin is not established. `PUBLISHED_APP_URL` is an operator
   smoke-test variable, not an application secret and not normally required
   in Replit production Secrets.
3. Run the repository smoke command from a trusted shell:

   ```bash
   PUBLISHED_APP_URL=<canonical-public-origin> npm run smoke:published
   ```

   The required probes are `/`, `/health`, `/health/database`, `/api/site`,
   `/api/navigation`, and `/api/pages`. Preserve only its redacted summary;
   never record response bodies, credentials, connection strings, or tokens.
4. Classify the result:
   - If all probes pass with valid bounded shapes, post criterion-level QA
     evidence to the linked issue and proceed through the repository's normal
     backlog/session-completion and production-readiness gates. Close the issue
     only after the required QA comment and remote-state verification.
   - If liveness or database readiness fails, keep the release issue open and
     hand off to deployment/runtime investigation. Do not copy development
     data to production or select a delete-data repair.
   - If public content is empty or route shapes fail, classify the failure as
     parity/API/content evidence and link it to the existing issue or create a
     follow-up through the discovery gate.
5. Report local, CI, browser, and published evidence separately. A passing
   local build does not replace the published smoke, and a successful publish
   does not replace route/content verification.

## Boundaries

- Never republish automatically.
- Never add `PUBLISHED_APP_URL` to the client bundle or use it as a secret.
- Never infer a successful database migration from a successful process start.
- Keep the workflow read-only against the published application.

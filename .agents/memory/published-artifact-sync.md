# Published artifact synchronization

The rewrite has four distinct release states: the local/GitHub `main` commit,
Replit’s fetched workspace, the Replit published artifact, and the custom
domain’s served artifact/cache. A clean branch and a successful local build do
not prove that the custom domain serves that revision.

When a user has initiated a republish, inspect the published route in a fresh
browser context after the deployment reports completion. Verify a
revision-specific behavior, not only an HTTP 200 or a generic shell. If the
custom domain still shows an older redirect or bundle, classify it as a
deployment verification boundary and pause at the required manual Replit
sync/publish/environment action rather than claiming parity or repeatedly
starting publishes.

Keep the PHP reference and production/shared databases read-only during this
comparison. Link the exact source commit, observed custom-domain behavior, and
the manual next action to the owning GitHub issue.

Linked issues: #65 public route/gallery parity, #66 public visual/theme parity,
and release verification for the Replit deployment boundary.

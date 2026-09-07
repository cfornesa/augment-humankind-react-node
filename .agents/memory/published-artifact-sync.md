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

Operational rule: whenever a source change is intended for manual Replit
republish, the agent must first commit it and push the commit to `main`. After
that push, pause the active goal at the manual sync/republish boundary and
wait for the user to confirm that republishing is complete before spending
additional investigation or QA effort against the published site. Never ask
the user to republish an unpushed commit, and never continue polling or
retesting while the user is away from the machine.

For this rewrite, a particularly useful stale-artifact diagnostic is to request
`/piece-runtime/piece-runtime.js` from the published origin. A successful HTTP
status is insufficient: the response must be JavaScript rather than the SPA
shell. If it is the shell, the deployment has not consumed the runtime asset
commit even when Replit reports a recent republish. The current source-side
runtime parity fix is `a9b4eb1`; Replit must pull/sync that commit before the
custom-domain piece route can be evaluated.

Linked issues: #65 public route/gallery parity, #66 public visual/theme parity,
and release verification for the Replit deployment boundary.

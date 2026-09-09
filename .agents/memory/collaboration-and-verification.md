# Collaboration and verification

Multiple agentic tools may edit the same working tree. Re-read current files,
Git state, tasks, and decisions before relying on an earlier report; a task or
issue marked complete may still exist only on an unmerged branch.

Static parity, source inspection, and mocked browser APIs are useful evidence
but do not prove real runtime behavior. Browser visibility, device permission,
network topology, and production configuration require the corresponding
visible-browser, real-device, or deployment check; record the boundary when it
cannot be exercised.

Keep evidence attached to the task and decision it supports. Do not convert a
passing narrow test into a broad readiness claim, and do not repeat a closed
investigation without new evidence.

The selected GitHub issue is the unit of implementation. Distillation may
discover, deduplicate, groom, and order work, but must hand off before code
changes begin. The backlog session must complete PM, engineer, QA, and
reconciliation for that issue and reach a terminal status before selecting the
next issue. Newly noticed gaps remain follow-up work unless they are already
covered by the active issue's acceptance criteria.

Git metadata writes may be denied by the default workspace sandbox even when
repository and GitHub permissions are valid. When the user has requested the
operation, retry the narrowly scoped Git command with elevated execution
approval. A pull request is a separate external write: create it only on an
explicit request and through authenticated GitHub access.

Treat `.local/tasks/` as checkpoint-local working state and never force-add its
files to Git. Preserve completed task evidence under `_docs/task-records/` and
link it from the canonical task map instead.

**Why:** Replit checkpoints remove completed local task records. If those files
are tracked, a missed checkpoint conflicts with later remote evidence updates
as a delete/modify rebase conflict.

**How to apply:** Keep `.local/tasks/` ignored. Before closing or publishing a
task whose detailed record must remain versioned, archive that record under
`_docs/task-records/` and update its canonical documentation link.

A shared component prop that gates behavior across multiple coupled routes
(for example `isolatedRoute` on `RuntimePieceFrame`, consumed by both the
ordinary `/pieces/:id` detail page and the isolated `/embed/`/`/immersive/`
routes) is a regression risk when an issue only asks for one route's contract
to change. GitHub #85's stage-2a diff correctly removed a self-linking
control from the ordinary route by inverting that shared boolean, but the
inversion silently added the same control to the isolated routes — a
contract those routes never asked to change and that a different memory
topic already forbade. QA caught it only because the accompanying test
assertion was diffed line-by-line against the prior commit and found to have
been retargeted to assert the new (wrong) condition rather than the old one,
under a test name that still claimed the old guarantee.

**Why:** a green test suite proves nothing about a shared-prop regression if
the test itself was edited to match the new behavior; "all tests still pass"
and "the diff only touches the named files" are both necessary but not
sufficient when a shared condition has more than one consumer.

**How to apply:** when a diff changes a boolean/condition/prop shared by more
than one route or component, grep every call site before accepting the
change, not just the one the issue names. During QA's test-quality audit,
treat a changed assertion on a *shared* condition as higher-risk than a
changed assertion on an issue-local one, and check what the assertion would
now permit, not only what it currently matches.

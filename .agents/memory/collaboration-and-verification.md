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

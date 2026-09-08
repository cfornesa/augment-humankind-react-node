---
name: production-readiness
description: Assess one project's complete backlog batch for local deployment, CI/browser verification, intended functionality, and production readiness.
---

# Production readiness

Evaluate the whole selected project and its issue manifest, not only the latest commit or issue. This is an evidence assessment, not permission to broaden implementation scope.

## Relationship to the per-issue gate

This skill is the batch-level assessment across a whole project backlog. The
per-issue merge verdict is
[stage-readiness-gate](../stage-readiness-gate/SKILL.md) (Claude Pro, `Claude
Opus 5` at Low effort), which this skill invokes or verifies per issue and never
substitutes for. Neither may be downgraded to a cheap-tier model, regardless of
how simple the batch looked (Rule 6).

Before assessing, load [handoff-contract](../handoff-contract/SKILL.md) and audit
stage provenance across the batch: every crossed stage boundary carries a
populated provenance record, every stage ran under its rostered service and model
from `LOOP-AGENTS.md` Section 2 or has a recorded deviation with a reason, and
every externally produced diff was independently re-derived by QA rather than
accepted on self-report. An unrecorded service or model substitution is a
readiness blocker, not a documentation gap. Where one session both implemented
and verified an issue, state that reduced independence in the readiness result
rather than reporting it as equivalent to a cross-service verification.

## Readiness dimensions

Assess separately:

- local web-app deployment;
- approved-browser and CI verification;
- intended functionality against the project backlog;
- Replit app publication, when that scenario is in scope;
- production readiness, when explicitly requested or required by session completion;
- multi-service stage integrity: roster conformance, provenance completeness,
  and independence of verification across the batch.

## Procedure

1. Load the complete issue manifest and reconcile it with `tasks.md`, GitHub, memory, open PRs, commits, and the current worktree.
2. Apply the project discovery gate and identify missing backlog entries, duplicate issues, stale statuses, unresolved dependencies, and unverified acceptance criteria.
3. Run the documented readiness checks appropriate to the project and record exact commands, environment, results, and limitations.
   For this rewrite, the local deployment/readiness gate must include the
   three root npm verification commands `npm run typecheck`, `npm run test`,
   and `npm run build`. Each command must execute successfully from a clean,
   dependency-installed checkout; a focused test or a user-operated terminal
   session does not substitute for any of these requirements. The local
   development smoke command `npm run dev` remains required when assessing
   local web-app deployment, but is not counted among these three verification
   commands.
4. Classify each finding as completed, blocker, dependency-blocker, verification boundary, follow-up, or non-actionable context.
5. Link each finding to the relevant issue and memory topic. Before creating a new issue or topic, check for an existing record.
6. Reconcile all surfaces before exit: backlog, GitHub issue state/comments, PR state, commits, memory, and readiness report.

## Output

Return:

- a readiness result for each requested dimension;
- evidence separated into local, approved-browser, CI, and production;
- every remaining issue and its status;
- every failed gate or verification boundary;
- exact next action for each blocker;
- confirmation that no issue is silently omitted or duplicated;
- a stage-integrity report: per issue, the service and model that owned each
  stage, any deviation from the roster, whether a second opinion ran on
  complex-logic diffs, and whether QA independently re-derived each externally
  produced diff.

Do not call the project production-ready while any required issue or acceptance criterion is incomplete, unverified, or blocked. If tools or environments are unavailable, record the attempted command/tool, exact failure, impact, and next action rather than treating missing evidence as a pass.

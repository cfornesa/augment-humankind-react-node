---
name: backlog-session
description: Process every remaining open backlog issue for one project sequentially, with explicit PM, engineering, QA, reconciliation, evidence, and handoff gates.
---

# Backlog session

Use this skill when the user asks to work through a project backlog and its GitHub issues. A session is a complete run for one project: discover every remaining open backlog issue, process issues one at a time in dependency order, and leave every issue with a terminal status. Never claim the project batch is complete when a required gate was skipped.

Invoking this skill is authorization to process the entire discovered backlog
for the project sequentially. Do not ask for separate approval before moving
from one issue to the next; advance automatically after the current issue's
full lifecycle reaches a terminal status. Pause only for a genuine blocker,
missing authority required for the requested operation, or new user direction.

## Non-negotiable issue unit

The selected GitHub issue is the unit of implementation. Do not implement a
gap, feature, route, or “next best” improvement merely because exploration
found it. Every code change must be mapped to the currently selected issue's
acceptance criterion before editing. If it is not covered, stop, classify it,
and link it to an existing issue or create a criterion-ready follow-up through
the discovery gate; do not absorb it into the current issue.

Do not select the next issue until the current issue has completed the full
PM -> engineer -> QA -> reconciliation loop and has a terminal status. A
passing focused test or an implementation comment is not a terminal status.
The issue must have criterion-level QA evidence, reconciled task/backlog
state, and the required GitHub state before advancing.

## Multi-service stage routing

Each pass below is a loop stage owned by a rostered service
(`LOOP-AGENTS.md` Section 2). This skill is the orchestration layer: it selects
and scopes the issue, dispatches each stage to its owner, and closes the issue
only after the owning stages return evidence. Load
[handoff-contract](../handoff-contract/SKILL.md) before the first dispatch.

| Pass | Stage skill | Rostered owner |
| --- | --- | --- |
| PM — groom | [stage-issue-scoping](../stage-issue-scoping/SKILL.md) | Codex (via ChatGPT Plus) |
| Engineer — mechanical | [stage-implementation-mechanical](../stage-implementation-mechanical/SKILL.md) | Opencode Go |
| Engineer — complex logic | [stage-implementation-complex](../stage-implementation-complex/SKILL.md) | Ollama Cloud |
| Review — second opinion (optional) | [stage-second-opinion](../stage-second-opinion/SKILL.md) | Mistral Vibe |
| QA — verify | [stage-qa](../stage-qa/SKILL.md) | Claude Pro (Sonnet 5, Medium) |
| Readiness — per-issue merge verdict | [stage-readiness-gate](../stage-readiness-gate/SKILL.md) | Claude Pro (Opus 5, Low) |

A stage never runs another stage's job, and a stage's own claims are never its
evidence. Every diff this session did not write is untrusted by default: QA
re-derives it against the acceptance criteria from scratch rather than relying on
the producing service's self-review. A missing provenance record blocks the
issue; it does not get waived because the diff looks fine.

If a rostered service is unavailable, the orchestrating session may stand in for
that stage. It must label the pass explicitly, record
`Service: <orchestrator, standing in for X>` in the provenance record, keep the
stages sequential rather than collapsed, and note the reduced independence in the
QA evidence. Never imply the rostered service ran, and never silently substitute
a different service or model (Rule 6).

## Scope and invariants

- Work in exactly one project per session. If the project is unclear, ask before changing files.
- At session start, discover and reconcile every open GitHub issue associated with that project against its `tasks.md`. Do not silently omit, duplicate, or invent an issue.
- Process issues sequentially, never in parallel. A blocker on one issue does not stop independent issues; dependency-blocked issues receive a documented handoff and are not implemented prematurely.
- Build an issue manifest before implementation. Every manifest item must end as `completed`, `blocked`, `dependency-blocked`, or `handed-off`.
- Inspect `git status --short --branch` before editing. Classify pre-existing changes as unrelated, user-owned relevant work, or session work. Preserve unrelated and user-owned changes; do not commit them without clear authorization.
- Do not add dependencies without the user's approval.
- Use the authenticated GitHub connector for issue, comment, and PR operations. Do not use a local `gh` token as a substitute.
- Read acceptance criteria before implementation and again during QA.
- Make verification automation-first: the agent or CI must execute local,
  browser, integration, and regression checks. Do not hand a local test
  command to the user as a prerequisite or substitute for QA. Manual checks
  are reserved for Replit deployment verification when the acceptance
  criteria explicitly require deployed behavior or a human visual judgment.
- Treat a blocker as a triage decision, not an automatic new issue: classify it as an implementation defect, verification boundary, workflow/infrastructure defect, dependency blocker, or non-actionable limitation. Any distinct actionable repository/workflow defect must be linked to an existing issue or created immediately when issue creation is authorized.

## Batch manifest

Record this manifest in the working notes and final handoff:

| Issue | URL | Backlog entry | Dependencies | Scope | Status | Blocker class / follow-up issue | Owner / next action |
| --- | --- | --- | --- | --- | --- | --- | --- |

Order by explicit dependencies, then project backlog order, then priority. If GitHub and `tasks.md` disagree, reconcile the records before implementation. Existing issues must be updated or reused; create a new issue only for genuinely new work authorized by the user.

## Per-issue loop

Run these passes for every manifest issue, labeling artifacts with the issue number. If delegation is unavailable, perform the passes yourself in sequence and say so; never imply another agent ran.

### PM pass — groom

Dispatch to [stage-issue-scoping](../stage-issue-scoping/SKILL.md)
(Codex) using the outbound package in the handoff contract, and verify the
returned issue definition against the criteria below before accepting it. The
returned scope must include the implementation routing decision — mechanical or
complex logic — and its reason.

Read the issue, relevant `tasks.md`, `_docs/process.md`, `_docs/team/pm.md`, and any required project guidance. Confirm or update:

- goal and checkable acceptance criteria;
- constraints, dependencies, files in scope, and out-of-scope follow-ups;
- duplicate/related issue links;
- blocker triage, including whether each blocker is covered by this issue, an existing issue, or a new follow-up;
- criterion-by-criterion implementation plan;
- automated verification commands and fixtures, including the local runner
  or CI job that owns execution; identify any Replit-only manual acceptance
  separately and do not make it a local development prerequisite;
- backlog entry and GitHub issue URL.

If the issue is not implementable because a dependency is unresolved, record `dependency-blocked`, its exact prerequisite, and its next action. Continue to the next independent issue.

If grooming discovers distinct actionable work outside the current issue, reuse an existing issue or create a criterion-ready follow-up immediately through the authenticated connector when authorized. Link it from the current issue and manifest. If creation is not authorized, mark the current work `handed-off` with `issue-creation-pending-authorization`, an owner, and the exact issue definition needed; do not silently absorb or omit the work.

### Engineer pass — implement

Dispatch to the stage the PM pass routed to:
[stage-implementation-mechanical](../stage-implementation-mechanical/SKILL.md)
(Opencode Go) for boilerplate, or
[stage-implementation-complex](../stage-implementation-complex/SKILL.md)
(Ollama Cloud) for auth, data-layer, and schema/business-logic translation. If
the mechanical stage escalates, re-route to the complex stage rather than
pressing on; escalation is the correct outcome, not a failure.

When the diff returns, verify the inbound package is complete — provenance
record, criterion-by-criterion statement, stop points, out-of-scope
observations — before advancing. An incomplete return is requested again, not
absorbed.

For a complex-logic diff, run
[stage-second-opinion](../stage-second-opinion/SKILL.md) (Mistral Vibe) before
QA whenever it is available, and record its absence with a reason when it is
not. Its findings go to QA to act on; the review stage does not fix them.

Read `_docs/team/software-engineer.md`. Before writing tests, read `_docs/testing-guidelines.md`; for UI work, also read `_docs/design-system.md` when those files exist. Implement only the current issue, add focused regression coverage, and run its documented checks through the repository's automated runner or CI-equivalent environment. If a required local check is manual or cannot be repeated, automate it in the repository or classify the missing automation as a workflow/infrastructure defect before advancing; never ask the user to perform it. Commit coherent issue-scoped changes before advancing. Do not close the issue.

If implementation is blocked, do not modify unrelated code. Record the attempted command or tool, exact failure, impact, and next action, then mark the issue `blocked` or `handed-off` and continue with independent issues.

When engineering discovers a new defect, decide whether it belongs to the current acceptance criteria. Fix and test it within the current issue when it does. Otherwise create or reuse a follow-up issue before advancing, link the dependency, and mark the current issue `handed-off` or `dependency-blocked` as appropriate. A code change does not complete an issue until its required verification is rerun.

### QA pass — verify

Run [stage-qa](../stage-qa/SKILL.md) (Claude Pro, Sonnet 5 at Medium) as its own
pass. Treat every diff this session did not write as untrusted: re-read it
against the acceptance criteria from scratch and independently re-derive the
checks rather than trusting reported output. Populate `Verified by` in the
provenance record.

After QA passes, run
[stage-readiness-gate](../stage-readiness-gate/SKILL.md) (Claude Pro, Opus 5 at
Low) as a separate pass, in a separate reply, for the per-issue merge verdict.
Switch both model and effort level between the two; never combine them, and
never downgrade the readiness gate to a cheap tier.

Read `_docs/team/qa-engineer.md` and the issue acceptance criteria again. Do not modify code during QA. Exercise every criterion against the running result using automated tests, browser automation, fixtures, and the exact commands/environment specified by the issue where possible. The agent owns local execution: provision disposable services, resolve ports, start/stop servers, install or reuse test browsers, and retain logs/traces through repository scripts or CI. Run focused tests and the full relevant suite, plus required builds/checks. Separate local automated, CI, and Replit deployment evidence; use manual verification only for Replit deployment acceptance that automation cannot faithfully establish.

Post a GitHub comment for the issue beginning with `## QA: PASS` or `## QA: FAIL`, including a criterion matrix, commands, results, environment, and exact next action. A focused test never substitutes for the full relevant suite. A failed issue does not prevent QA of later independent issues.

For every failed or unavailable check, classify the cause. First exhaust the automated runner's supported setup and cleanup paths; do not classify a check as unavailable merely because the user has not started a service or run a command. If the automated command fails because the required service, Compose stack, browser harness, fixture, or CI setup is absent or broken, treat that as a workflow/infrastructure defect when reproducible or required by the command: create or reuse a follow-up issue and link it from the parent. If the agent cannot execute the check because of a genuine host or platform boundary, record the exact automated attempt and retain a verification boundary; do not transfer the check to the user unless it is explicitly Replit deployment verification. Never report “focused tests pass” as sufficient when the full acceptance command failed.

### Issue handoff

Set the manifest status and reconcile the backlog entry, issue comment, commits, memory links, and next action. An issue is `completed` only when every acceptance criterion and required check passes. Otherwise use `blocked`, `dependency-blocked`, or `handed-off` with evidence.

When QA posts `## QA: PASS` and reconciliation confirms every criterion, the
orchestrator must close the actual GitHub issue immediately, then verify that
GitHub reports it closed and update the linked `_docs/tasks.md` entry to
`complete`. Never advance to another issue or report an issue as completed
while its GitHub issue is still open. If closure fails, keep the issue open,
record the exact command/error, and classify the workflow blocker.

Before assigning a terminal status, verify that every blocker has a class, owner/context, exact next action, and an existing/new follow-up issue or an explicit non-actionable/verification-boundary rationale. `handed-off` requires a linked owner issue unless issue creation is pending authorization.

The orchestrator must record the active issue number in the working plan and
reconfirm it before each implementation edit and each QA command. If
delegation is unavailable, the main session may perform PM, engineer, and QA
sequentially, but it must label those passes explicitly and must not collapse
them into a single gap-driven pass.

## Batch completion pass

After the per-issue loop, run [session-completion](../session-completion/SKILL.md) with the complete manifest. It must reconcile all issues, memory topics, decisions, lessons, constraints, blockers, verification boundaries, and the final verification boundary. Run [task-distillation](../task-distillation/SKILL.md) for newly discovered work or context changes, and [production-readiness](../production-readiness/SKILL.md) when its conditions require it.

Do not create a PR while any required issue is incomplete, unverified, or missing a terminal status. A PR may be created or updated only after the batch completion pass confirms that all intended issues pass and no required follow-up remains.

## Required evidence

Include per issue and as a batch rollup:

| Gate | Required evidence |
| --- | --- |
| Scope | Project, complete issue manifest, ordering, worktree classification |
| Stage routing | Owning service and exact model per stage, with any deviation from the `LOOP-AGENTS.md` roster and its reason |
| Provenance | A populated provenance record per crossed stage boundary, with `Verified by` filled in by QA |
| PM | Grooming result, issue URL, acceptance matrix, plan, implementation routing decision |
| Engineer | Changed files, focused tests, commits, dependency decisions, producing service and model |
| Second opinion | Mistral Vibe findings and their resolution, or a recorded reason for its absence on a complex-logic diff |
| Automation | Repository runner/CI ownership of local and browser verification, disposable-service setup, cleanup, and retained failure artifacts |
| QA | Exact automated focused/full commands, runner/CI environment, results, criterion verdicts, GitHub comment; any Replit-only manual evidence is explicitly labeled |
| Readiness (per issue) | GO/NO-GO verdict with the failed check named on NO-GO |
| Memory | Updated or explicitly unchanged topics, linked to issues |
| Session completion | Batch reconciliation result and remaining-item audit |
| Handoff | Every issue's status, blocker, owner/context, and exact next action |

The final rollup must state counts for discovered, completed, blocked, dependency-blocked, handed-off, and missing-terminal-status issues. Missing-terminal-status must be zero.
It must also state the number of newly discovered actionable follow-ups, how many were created/reused/pending authorization, and confirm that no failed full-suite gate remains unclassified.

## Completion gate

The project batch may be reported complete only when:

- every discovered issue has a terminal status;
- every issue reported as completed has all acceptance criteria passing;
- full relevant suites and required builds/checks pass for completed issues;
- all local and CI verification is executable by the agent or CI without a
  user-operated terminal/browser session; any remaining manual step is
  explicitly limited to Replit deployment acceptance;
- QA results are recorded on every processed issue, with independent verification
  of every externally produced diff rather than adopted self-review;
- every crossed stage boundary has a complete provenance record, and every stage
  ran under its rostered service and model or has a recorded deviation;
- the per-issue readiness gate returned GO under a frontier-tier model for every
  issue reported as completed;
- changes are committed without unrelated files;
- backlog, GitHub, and memory links are reconciled;
- session completion has run; and
- the issue/PR state reflects the actual batch result.
- every newly discovered actionable item is linked to an existing/new issue or explicitly recorded as pending authorization with an owner and next action.

If any issue is blocked or incomplete, report `INCOMPLETE` or `BLOCKED`, keep the issue open, list the failed gate, and give one concrete next action per issue. Do not imply that blocked work is complete.

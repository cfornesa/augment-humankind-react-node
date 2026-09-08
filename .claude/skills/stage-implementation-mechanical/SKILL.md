---
name: stage-implementation-mechanical
description: Implement one scoped issue's mechanical or boilerplate changes, strictly within its acceptance criteria. Loop stage owned by Opencode Go.
---

# Stage — implementation (mechanical / boilerplate)

Loop stage 2 (`LOOP-AGENTS.md` Section 1). Rostered owner: **Opencode Go** —
`kimi-k2.5` for frontend/React work, `qwen3.6-plus` for backend/API work. State
which model was selected and why. Load
[handoff-contract](../handoff-contract/SKILL.md) first.

This stage writes code. It does not run QA, does not run the readiness gate, and
does not close the issue.

## Inputs required

The outbound package from `stage-issue-scoping`, plus `AGENTS.md`,
`CONSTRAINTS.md`, the issue's acceptance criteria, `_docs/team/software-engineer.md`,
`_docs/testing-guidelines.md` before writing tests, and `_docs/design-system.md`
for UI work, where those files exist.

## Procedure

1. Record the active issue number and reconfirm it before each edit. Every hunk
   maps to a stated acceptance criterion.
2. Implement strictly within the issue's scope. A gap found during
   implementation is a discovery-gate item, not extra work to absorb.
3. Add focused regression coverage for the behavior changed.
4. Run the issue's documented checks through the repository's automated runner or
   its CI equivalent. If a required check is manual or unrepeatable, automate it
   in the repository or classify the missing automation as a
   workflow/infrastructure defect. Never hand the check to the user.
5. Commit coherent, issue-scoped changes. Preserve unrelated and user-owned
   working-tree changes; inspect `git status --short --branch` before editing and
   do not commit what this issue does not own.
6. Do not add a dependency without the user's approval and the Section 8 vendor
   question.

## Escalation

If the work turns out to require complex logic — authentication, data-layer
behavior, schema or business-logic translation, concurrency, or migration
semantics — stop and say so. That work is routed to
`stage-implementation-complex` (Ollama Cloud), not completed here. Escalating is
the correct outcome, not a failure.

## Stop conditions

Stop and flag rather than proceeding when: the change would touch anything in
the Irreversible Decisions table; the acceptance criteria are ambiguous enough
that two readings produce different code; a required dependency is unapproved;
or implementation cannot proceed without changing unrelated code.

## Output

Return an inbound package per the handoff contract: provenance record with the
exact model selected and why, the diff and commits, a criterion-by-criterion
statement of what was and was not satisfied, checks actually run with verbatim
output, every stop point, and every out-of-scope observation routed to the
discovery gate.

The self-reported checks in that package are claims. The QA stage will re-derive
them independently; do not present them as verification.

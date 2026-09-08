---
name: stage-readiness-gate
description: Frontier-tier go/no-go on merging one issue, after QA has passed. Loop stage owned by Claude Pro.
---

# Stage — production-readiness gate

Loop stage 4 (`LOOP-AGENTS.md` Section 1). Rostered owner: **Claude Pro**,
`Claude Opus 5` at Low effort. Load
[handoff-contract](../handoff-contract/SKILL.md) first.

**This stage is never downgraded to a cheap-tier model**, regardless of how
simple the issue looked. Running it on a lower tier invalidates the gate; say so
and stop rather than substituting (Rule 6).

What is protected is the model *tier*, not the effort level. This stage's work
is verifying that the required gates ran and that their evidence supports the
claim — a pass over existing artifacts rather than fresh reasoning — so `Low`
effort on a frontier model is the right shape. Raise the effort for an unusually
large or high-stakes merge; never drop below the frontier tier.

Run it as its own pass, in its own reply, after `stage-qa` — not combined with
it, and not before it.

## What this stage is

A go/no-go verdict on merging one issue. It does not re-implement, does not
re-run the full QA pass, and does not broaden scope. It checks that the gates
which were supposed to run actually ran, and that their evidence supports the
claim being made.

## Checks

1. **QA passed.** A `## QA: PASS` comment exists on the issue, with a criterion
   matrix and exact commands — not a narrative assertion that things work.
2. **Provenance is complete.** Every artifact in the loop carries a populated
   provenance record; each stage was performed by its rostered service and model,
   or its deviation is recorded with a reason. An unrecorded substitution is a
   no-go.
3. **Independence held.** The QA stage did not modify code. An externally
   produced diff was independently re-derived, not accepted on self-report. Where
   one session both implemented and verified, that reduced independence is stated.
4. **Second opinion.** For a complex-logic diff, `stage-second-opinion` ran or its
   absence is explicitly justified, and its findings were resolved rather than
   noted.
5. **Irreversible Decisions.** Nothing in the table was touched without prior
   explicit confirmation. If something was, that confirmation is cited.
6. **Documentation.** `MEMORY.md` / `DECISIONS.md` — or this repo's mapped
   equivalent and archive convention — is updated. `docs/api.md` reflects any
   public API change; `docs/dependencies.md` reflects any new vendor, with the
   Section 8 question asked and answered.
7. **Scope.** Every change maps to a stated acceptance criterion. Out-of-scope
   work found along the way is linked to an issue, not absorbed.
8. **Public interfaces.** No live route, endpoint, or exported signature breaks
   without a confirmed redirect or shim plan (Rule 5).

## Verdict

Return one of:

- **GO** — every check above passes; state what may be merged and on what evidence.
- **NO-GO** — name each failed check, its blocker class, its owner, and one
  concrete next action. Keep the issue open.

Do not hedge a NO-GO into a conditional GO. Do not issue a GO because remaining
work is small; issue a NO-GO and say what it is. Missing evidence is a NO-GO, not
a pass — record the attempted command or tool, the exact failure, and its impact.

## Relationship to the batch-level skill

This stage gates **one issue**. The batch-level assessment across a whole project
backlog — local deployment, CI and browser verification, intended functionality,
publication readiness — is [production-readiness](../production-readiness/SKILL.md),
which invokes this stage per issue and never substitutes for it.

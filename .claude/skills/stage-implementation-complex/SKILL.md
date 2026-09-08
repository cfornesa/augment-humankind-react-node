---
name: stage-implementation-complex
description: Implement one scoped issue's complex logic — auth, data layer, schema and business-logic translation — against a cited source of truth. Loop stage owned by Ollama Cloud.
---

# Stage — implementation (complex logic)

Loop stage 2 (`LOOP-AGENTS.md` Section 1). Rostered owner: **Ollama Cloud**,
`qwen3-coder:cloud`. Load [handoff-contract](../handoff-contract/SKILL.md) first.

Scope: authentication, the data layer, schema and business-logic translation, and
anything where correctness depends on reasoning rather than boilerplate. This
stage writes code. It does not run QA or the readiness gate, and does not close
the issue.

## Inputs required

The outbound package from `stage-issue-scoping`, plus `AGENTS.md`,
`CONSTRAINTS.md`, `.agents/memory/MEMORY.md` and the memory topics covering the
boundary being changed, the issue's acceptance criteria, and every cited source
of truth — `legacy/` for parity work, the relevant `docs/` decision record, or an
`ALGORITHMS.md`-equivalent.

## Source-of-truth rule

When translating existing behavior, the cited source is authoritative. If the
source and the current code disagree, **stop and ask which one wins** — this is a
Rule 1 question and an entry in the Irreversible Decisions table. Do not pick,
and do not encode a guess as an implementation detail to be discovered later.

`legacy/` is read-only. Read it for behavior; never modify it, never run
destructive or unisolated fixtures against shared data, and never surface
credentials from it.

## Procedure

1. Record the active issue number and reconfirm it before each edit. Every hunk
   maps to a stated acceptance criterion.
2. Read the cited source of truth before writing, not after.
3. Implement strictly within the issue's scope, preserving existing behavior that
   the criteria do not ask you to change. Never knowingly regress working
   behavior, and never substitute a different mechanism silently when the
   specified one is unavailable (Rule 6).
4. Add regression coverage that exercises the translated logic's edge cases, not
   only its happy path — the cases that motivated the source's original design.
5. Run the issue's documented checks through the repository's automated runner or
   CI equivalent, with disposable non-production services only. Production
   database access is read-only for reconciliation and never appears in tests or
   migration commands.
6. Commit coherent, issue-scoped changes; preserve unrelated and user-owned
   working-tree changes.

## Stop conditions

Stop and flag rather than proceeding when: source and code disagree; the change
would touch anything in the Irreversible Decisions table, especially schema
migrations, public API contracts, OAuth configuration, URL structure, or secrets;
correctness depends on an undocumented assumption about production data; or a
required dependency is unapproved.

## Output

Return an inbound package per the handoff contract: provenance record, the diff
and commits, a criterion-by-criterion statement, the exact source-of-truth
sections relied on and where the translation departs from them, checks actually
run with verbatim output, every stop point, and every out-of-scope observation
routed to the discovery gate.

Because this stage's output is where untrusted-diff review matters most,
`stage-second-opinion` should be run on it before QA whenever Mistral Vibe is
available.

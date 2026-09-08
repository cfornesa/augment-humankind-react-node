---
name: stage-issue-scoping
description: Draft or groom one GitHub issue as a single testable outcome with acceptance criteria, before any implementation. Loop stage owned by Codex.
---

# Stage — issue scoping / spec drafting

Loop stage 1 (`LOOP-AGENTS.md` Section 1). Rostered owner: **Codex (via ChatGPT
Plus)**, `GPT-5.6 Sol` at Medium effort; escalate to `GPT-6 Astra` at Low/Medium
only for unusually ambiguous or high-stakes scoping. Load
[handoff-contract](../handoff-contract/SKILL.md) first.

This stage produces a specification. It does not implement, does not run tests,
and does not open a PR. If scoping reveals that the work is already done, say so
and close the loop rather than manufacturing an issue.

## Inputs required

- `AGENTS.md`, the governing process file (`LOOP-AGENTS.md` or `GRAPH-AGENTS.md`),
  and `CONSTRAINTS.md`;
- `_docs/tasks.md` and `docs/github-issues.md`, plus `BACKLOG.md` where present;
- existing open GitHub issues, for the duplicate check;
- any source-of-truth cited by the work: `legacy/` for parity translation, an
  `ALGORITHMS.md`-equivalent, or the relevant `docs/` decision record.

## Procedure

1. **Duplicate check first.** Search the backlog, `_docs/tasks.md`, and open
   GitHub issues before writing anything. Reuse or update an existing issue when
   one covers the work. Creating a second issue for covered work is a defect.
2. **Reduce to one testable outcome.** An issue is one outcome, not a feature
   bundle. If the ask contains several independent outcomes, say so and propose
   the split rather than writing a bundle.
3. **Write checkable acceptance criteria.** Each criterion must be verifiable by
   a named command, an observable behavior, or a specific artifact. "Works
   correctly" is not a criterion.
4. **Name the files and modules expected to change**, and state what is
   explicitly out of scope with links to the issues that own it.
5. **Cite the source of truth** for translated business logic as part of the
   acceptance criteria. Where the cited source and the current code disagree,
   flag the conflict — do not resolve it here; that resolution is a Rule 1
   question and appears in the Irreversible Decisions table.
6. **Name the verification owner.** State which automated runner or CI job
   executes each criterion. Any acceptance that genuinely requires deployed
   behavior or human visual judgment is labeled separately and must not become a
   local development prerequisite.
7. **Route the implementation.** Classify the work as mechanical/boilerplate
   (→ `stage-implementation-mechanical`, Opencode Go) or complex logic — auth,
   data layer, schema/business-logic translation (→ `stage-implementation-complex`,
   Ollama Cloud). State the routing and the reason in the issue.
8. **Ask one Rule 1 question** before finalizing if anything material is
   ambiguous. One question exposing the biggest unstated assumption, not a
   checklist.
9. **File or update the actual GitHub issue** through the authenticated path
   (`gh auth login`'s browser flow; never a token pasted into chat or source),
   and link it back to the `_docs/tasks.md` entry.

## Output

Return an inbound package per the handoff contract containing:

- the issue number and URL, or the exact issue body if creation is unauthorized;
- acceptance criteria, files in scope, out-of-scope links, dependencies;
- the implementation routing decision and its reason;
- the verification-owner mapping per criterion;
- the duplicate-check result;
- any Rule 1 question still unanswered.

## Stop conditions

Stop and hand back rather than proceeding when: the work touches the
Irreversible Decisions table; the outcome cannot be reduced to something
testable; a cited source of truth conflicts with the code; or the ask is really
several issues. Do not implement to resolve any of these.

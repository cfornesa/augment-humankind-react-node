---
name: stage-second-opinion
description: Independently review a diff produced by another model against the issue's acceptance criteria, flagging without fixing. Optional loop stage owned by Mistral Vibe.
---

# Stage — second-opinion patch review (optional)

Sits between implementation and QA (`LOOP-AGENTS.md` Section 1). Rostered owner:
**Mistral Vibe**, `devstral-2` — deliberately a different model family from the
implementation stages, which is the entire point. Load
[handoff-contract](../handoff-contract/SKILL.md) first.

Optional in general; **run it whenever `stage-implementation-complex` produced
the diff and Mistral Vibe is available.** Complex-logic translation is where a
model's self-review is least reliable.

## What this stage is

Independent review only. Read the diff with fresh eyes, looking specifically for
the assumptions the diff's own author would have carried into its own review and
therefore could not see.

## What this stage is not

Not re-implementation. Do not fix what you find, do not refactor, do not "while
I'm here" anything, and do not commit. Findings go back for the QA stage to act
on. Not QA either: this stage does not run the acceptance suite or issue a
pass/fail verdict on the issue.

## Procedure

1. Read the issue's acceptance criteria before the diff, so the criteria frame
   the reading rather than the diff framing the criteria.
2. Read every changed hunk against the criterion it claims to satisfy.
3. Look specifically for: an assumption stated nowhere in the issue; a criterion
   satisfied in the happy path but not at its edges; a regression in adjacent
   unchanged code; behavior that departs from a cited source of truth; scope the
   diff quietly widened; a test that asserts the implementation rather than the
   requirement; error and failure paths left unhandled.
4. Check whether anything in the Irreversible Decisions table was touched.
5. Treat the implementing service's commit messages and self-review notes as
   claims to test, not context to accept.

## Output

Return an inbound package per the handoff contract containing:

- the provenance record for the review itself, and the provenance of the diff reviewed;
- each finding with its location, the criterion or rule it bears on, and its severity;
- an explicit list of what was checked and found sound, so QA knows the coverage;
- anything you could not evaluate, and why.

Distinguish a defect from a preference, and say which each finding is. Do not
inflate preferences into blockers; do not soften a real defect into a note.

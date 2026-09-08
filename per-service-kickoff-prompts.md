# Per-Service Kickoff Prompts

> Use in either `ai-dev-tools-zoomcamp-1` or `augment-humankind-react-node` —
> both already have the roster finalized in `LOOP-AGENTS.md` Section 2
> (single-service loop) and `GRAPH-AGENTS.md` Section 5 (graph coordinator).
> Fill in `[REPO]` and `[ISSUE]` per session. Each prompt is scoped to exactly
> one stage — don't let a service drift into another stage's job.

## How these prompts pair with the stage skills

Each stage has a skill that is its full specification; the prompt below is the
dispatch wording that carries the work to the service that owns it. The skills
live at `.agents/skills/<name>/SKILL.md`, mirrored to `.claude/skills/` (which
is gitignored — `.agents/` is the tracked, authoritative copy).

| Stage | Service | Model | Stage skill | How it is invoked |
| --- | --- | --- | --- | --- |
| 1. Issue scoping / spec drafting | Codex (via ChatGPT Plus) | `GPT-5.6 Sol` @ Medium | `stage-issue-scoping` | Paste the prompt; Codex reads the skill file from the repo |
| 2. Implementation — mechanical | Opencode Go | `kimi-k2.5` (frontend) / `qwen3.6-plus` (backend) | `stage-implementation-mechanical` | Paste the prompt; Opencode reads the skill file from the repo |
| 2. Implementation — complex logic | Ollama Cloud | `qwen3-coder:cloud` | `stage-implementation-complex` | Paste the prompt; Ollama reads the skill file from the repo |
| 3. Second opinion (optional) | Mistral Vibe | `devstral-2` | `stage-second-opinion` | Paste the prompt; Vibe reads the skill file from the repo |
| 4. QA self-review | Claude Pro | `Claude Sonnet 5` @ Medium | `stage-qa` | `Skill(skill: "stage-qa")` in Claude Code |
| 5. Production-readiness gate | Claude Pro | `Claude Opus 5` @ Low | `stage-readiness-gate` | `Skill(skill: "stage-readiness-gate")` in Claude Code |
| — Shared contract | all of the above | — | `handoff-contract` | `Skill(skill: "handoff-contract")`, or read the file |

**Only Claude Code loads skills as skills.** `Skill(...)` calls work in Claude
Pro sessions running Claude Code. Codex, Opencode Go, Ollama Cloud, and Mistral
Vibe do not have a skill loader — for those, the skill file is a document they
are told to read, which is why each prompt below names its exact path. Never
tell a non-Claude service to "invoke the skill"; tell it to read the file.

The orchestration layer that dispatches all of this is `backlog-session`
(`Skill(skill: "backlog-session")`), which selects the issue, sends each stage
out, and closes the issue only after the owning stages return evidence.

## The two rules every prompt below enforces

**Provenance.** Every artifact that crosses a stage boundary carries the
provenance record defined in `.agents/skills/handoff-contract/SKILL.md`: issue,
stage, service, exact model and effort, roster match, what was produced, and
what the stage claims it ran. A missing or unverifiable record blocks the
issue — it is not waived because the diff looks fine.

**Untrusted by default.** A diff the verifying session did not itself write is
untrusted. QA re-derives it against the acceptance criteria from scratch. A
producing service's self-review, its reported test output, and its account of
what the change does are claims to be tested, never evidence.

If a rostered service is unavailable, the orchestrating session may stand in —
but it must label the pass as a stand-in, record
`Service: <orchestrator, standing in for X>`, keep the stages sequential, and
state the reduced independence in the QA evidence. Never silently substitute a
different service or model; that is a Rule 6 stop.

---

## Codex (via ChatGPT Plus) — Issue Scoping / Spec Drafting

**Stage skill: `.agents/skills/stage-issue-scoping/SKILL.md`**

**Recommended model: `GPT-5.6 Sol` at `Medium` reasoning effort** — the
default for scoping work; strong enough for scope boundaries and acceptance
criteria without the extra cost of the top tier. Escalate to **`GPT-6 Astra`**
(if available on your plan) at `Low` or `Medium` effort only for unusually
ambiguous or high-stakes scoping decisions — treat Astra as an escalation,
not the default, since it costs more than Sol for most scoping work. Skip
`Terra` and `Luna` for this role: both are cost/speed-optimized tiers, and
this role's job is reasoning quality, not throughput — Terra/Luna are already
redundant here since Opencode Go and Ollama Cloud own the cheap-tier work
elsewhere in this roster.

> You are working in `[REPO]`. Your assigned role, per `LOOP-AGENTS.md`
> Section 2, is issue scoping and spec drafting — nothing else.
>
> Read these first, before writing anything:
> `.agents/skills/stage-issue-scoping/SKILL.md` (your full specification),
> `.agents/skills/handoff-contract/SKILL.md` (the return format you owe me),
> `AGENTS.md`, `LOOP-AGENTS.md`, `CONSTRAINTS.md`, and `BACKLOG.md` if this
> repo has one.
>
> Draft a single GitHub issue for: `[ISSUE — one testable outcome]`.
>
> Do the duplicate check first — search the backlog, `_docs/tasks.md`, and open
> GitHub issues before writing. Reuse an existing issue if one covers this.
>
> Include acceptance criteria that are checkable by a named command, an
> observable behavior, or a specific artifact, and the specific files/modules
> expected to change. If this touches translated business logic, cite the
> relevant source-of-truth doc (an `ALGORITHMS.md`-equivalent, a `docs/`
> decision record, or the legacy code in `legacy/`) as part of the acceptance
> criteria.
>
> Route the implementation explicitly: mechanical/boilerplate (Opencode Go) or
> complex logic — auth, data layer, schema/business-logic translation (Ollama
> Cloud). State the routing and your reason in the issue. Anything whose
> correctness depends on a cited source of truth routes to complex logic
> regardless of how small the diff looks.
>
> Name which automated runner or CI job verifies each criterion. Label any
> acceptance that genuinely requires deployed behavior or human visual judgment
> separately — it must not become a local development prerequisite.
>
> Ask one Rule 1 question before finalizing scope if anything is ambiguous.
>
> Do not implement. Return the inbound package the handoff contract specifies,
> including your provenance record with the exact model and effort you used.

**I run afterward:** verify the returned scope, then `Skill(skill:
"backlog-session")` continues the loop by dispatching stage 2.

---

## Opencode Go — Implementation (Mechanical/Boilerplate)

**Stage skill: `.agents/skills/stage-implementation-mechanical/SKILL.md`**

**Recommended model: `kimi-k2.5`** for frontend/React work, **`qwen3.6-plus`**
for backend/API work — pick based on which side of the codebase the issue
touches; state which one you selected and why.

> You are working in `[REPO]` on issue: `[ISSUE]`. Your assigned role, per
> `LOOP-AGENTS.md` Section 2, is mechanical/boilerplate implementation.
>
> Read these before starting:
> `.agents/skills/stage-implementation-mechanical/SKILL.md` (your full
> specification), `.agents/skills/handoff-contract/SKILL.md` (the return format
> you owe me), the issue's acceptance criteria, `AGENTS.md`, `CONSTRAINTS.md`,
> and `_docs/team/software-engineer.md`. Before writing tests read
> `_docs/testing-guidelines.md`; for UI work also read `_docs/design-system.md`.
>
> State which model you selected and why before you start.
>
> Implement strictly within the issue's stated scope. Every hunk maps to a
> stated acceptance criterion — reconfirm the issue number before each edit.
> Run `git status --short --branch` before editing and preserve unrelated or
> user-owned working-tree changes; commit only what this issue owns.
>
> Add focused regression coverage. Run the issue's documented checks through
> the repository's automated runner or CI equivalent — never hand a check back
> to a human as a prerequisite. If a required check is manual or unrepeatable,
> either automate it or classify the missing automation as a
> workflow/infrastructure defect.
>
> If the work turns out to need complex logic (auth, data layer, schema
> translation, concurrency, migration semantics) beyond boilerplate, stop and
> say so — that work routes to Ollama Cloud, not this session. Escalating is
> the correct outcome, not a failure.
>
> Stop and flag rather than proceeding if you hit anything in
> `LOOP-AGENTS.md`'s Irreversible Decisions table, if a dependency would need
> adding without approval, or if the criteria are ambiguous enough that two
> readings produce different code.
>
> Do not run the QA or readiness-gate stages yourself. Return the inbound
> package the handoff contract specifies — provenance record with the exact
> model selected, the diff and commits, a criterion-by-criterion statement,
> verbatim output of every check you ran, every stop point, and anything you
> noticed outside scope.
>
> Your reported checks are claims, not verification. QA will re-derive them.

**I run afterward:** `Skill(skill: "stage-qa")` — or `Skill(skill:
"stage-second-opinion")` first if this diff turned out to carry complex logic.

---

## Ollama Cloud — Implementation (Complex Logic)

**Stage skill: `.agents/skills/stage-implementation-complex/SKILL.md`**

**Recommended model: `qwen3-coder:cloud`** — strongest reasoning available in
this tier for auth, data-layer, and schema/business-logic translation work.

> You are working in `[REPO]` on issue: `[ISSUE]`. Your assigned role, per
> `LOOP-AGENTS.md` Section 2, is complex-logic implementation — auth, data
> layer, schema/business-logic translation.
>
> Read these before starting:
> `.agents/skills/stage-implementation-complex/SKILL.md` (your full
> specification), `.agents/skills/handoff-contract/SKILL.md` (the return format
> you owe me), the issue's acceptance criteria, `AGENTS.md`, `CONSTRAINTS.md`,
> `.agents/memory/MEMORY.md` plus the memory topics covering the boundary you
> are changing, and every cited source-of-truth document (legacy code in
> `legacy/`, the relevant `docs/` decision record, business-logic docs).
>
> Read the cited source of truth before writing, not after.
>
> If translating existing behavior, treat the cited source as authoritative. If
> the source and the current code disagree, stop and ask which one wins — that
> is a Rule 1 question and an entry in the Irreversible Decisions table. Do not
> pick, and do not encode a guess as an implementation detail.
>
> `legacy/` is read-only. Read it for behavior; never modify it, never run
> destructive or unisolated fixtures against shared data, never surface
> credentials from it. Production database access is read-only for
> reconciliation and never appears in tests or migration commands.
>
> Implement strictly within scope, preserving behavior the criteria do not ask
> you to change. Never knowingly regress working behavior, and never silently
> substitute a different mechanism when the specified one is unavailable
> (Rule 6). Add regression coverage for the translated logic's edge cases — the
> cases that motivated the source's original design — not only its happy path.
>
> Run the issue's documented checks through the repository's automated runner
> or CI equivalent, against disposable non-production services only.
>
> Stop at anything in the Irreversible Decisions table, especially schema
> migrations, public API contracts, OAuth configuration, URL structure, and
> secrets.
>
> Do not run QA or the readiness gate. Return the inbound package the handoff
> contract specifies — provenance record, the diff and commits, a
> criterion-by-criterion statement, the exact source-of-truth sections you
> relied on and where your translation departs from them, verbatim check
> output, every stop point, and anything outside scope you noticed.

**I run afterward:** `Skill(skill: "stage-second-opinion")` whenever Mistral
Vibe is available — complex-logic translation is where a model's self-review is
least reliable — then `Skill(skill: "stage-qa")`.

---

## Mistral Vibe — Second-Opinion Patch Review (optional stage)

**Stage skill: `.agents/skills/stage-second-opinion/SKILL.md`**

**Recommended model: `devstral-2`** — independent model family from the
implementation stages above, which is the point of this review. Optional in
general; **run it on every Ollama Cloud complex-logic diff when available.**

> You are reviewing a diff in `[REPO]` for issue: `[ISSUE]`, produced by
> another model.
>
> Read `.agents/skills/stage-second-opinion/SKILL.md` (your full specification)
> and `.agents/skills/handoff-contract/SKILL.md` (the return format you owe me)
> before starting. Read the issue's acceptance criteria *before* the diff, so
> the criteria frame your reading rather than the diff framing the criteria.
>
> Your job is independent review only — not re-implementation. Do not fix what
> you find, do not refactor, do not commit. You are also not QA: do not run the
> acceptance suite and do not issue a pass/fail verdict on the issue.
>
> Read every changed hunk against the criterion it claims to satisfy, with
> fresh eyes: look for assumptions the diff's own author would have carried
> into its self-review and therefore could not see. Specifically look for an
> assumption stated nowhere in the issue; a criterion satisfied in the happy
> path but not at its edges; a regression in adjacent unchanged code; behavior
> departing from a cited source of truth; scope the diff quietly widened; a
> test asserting the implementation rather than the requirement; unhandled
> error and failure paths. Check whether anything in the Irreversible Decisions
> table was touched.
>
> Treat the implementing service's commit messages and self-review notes as
> claims to test, not context to accept.
>
> Distinguish a defect from a preference and say which each finding is. Don't
> inflate preferences into blockers; don't soften a real defect into a note.
>
> Return the inbound package the handoff contract specifies — your own
> provenance record and the provenance of the diff you reviewed, each finding
> with location and severity, an explicit list of what you checked and found
> sound so QA knows your coverage, and anything you could not evaluate.

**I run afterward:** `Skill(skill: "stage-qa")`, which verifies each finding
rather than adopting it.

---

## Claude Pro — QA Self-Review, then Production-Readiness Gate

**Stage skills: `stage-qa`, then `stage-readiness-gate`**

You own two sequential stages here, per `LOOP-AGENTS.md` Section 2 — run them
in order, in separate replies, not combined into one pass. Each stage uses a
different model **and** a different effort level; switch both between them.
These are the two stages that load as actual skills, since Claude Code has a
skill loader.

### Stage 4 — QA self-review

**Recommended model: `Claude Sonnet 5` at `Medium` effort** (Anthropic's own
recommended default — best balance of speed, cost, and performance for routine
work).

**Invoke:** `Skill(skill: "stage-qa")`

> You are working in `[REPO]` on issue: `[ISSUE]`.
>
> Treat the diff as untrusted — you did not write it. Re-read it against the
> acceptance criteria from scratch and independently re-derive its correctness.
> The producing service's self-review, its reported test output, and its
> account of what the change does are claims to test, not evidence. If its
> provenance record is missing or unverifiable, that blocks the issue: request
> it rather than proceeding on assumption.
>
> Do not modify code during QA. A fix you find goes back to the implementing
> stage — making it yourself destroys the independence this stage exists for.
>
> Exercise every criterion against the running result using the exact commands
> and environment the issue specifies. You own execution: provision disposable
> services, resolve ports, start and stop servers, install or reuse test
> browsers, retain logs and traces. Never hand a local command to the user as a
> prerequisite for QA.
>
> Run the focused tests *and* the full relevant suite, plus required builds. A
> focused pass never substitutes for the full suite, and "focused tests pass" is
> never sufficient when the full acceptance command failed. Check adjacent and
> unchanged code for regressions the implementing service had no reason to
> examine. Incorporate any Mistral Vibe findings by verifying them, not adopting
> them.
>
> Post `## QA: PASS` or `## QA: FAIL` on the issue with the criterion matrix,
> exact commands and verbatim results, the diff's provenance with `Verified by`
> now populated, and an explicit statement of what independent verification you
> performed beyond the diff's self-reported checks.

### Stage 5 — Production-readiness gate

**Recommended model: `Claude Opus 5` at `Low` effort.** What
`LOOP-AGENTS.md` protects here is the *model tier*, not the effort level: this
stage never gets downgraded to a cheap-tier model, regardless of how small the
change looks. Opus 5 satisfies that. The gate's work is checking that the
required gates actually ran and that their evidence supports the claim — a
verification pass over existing artifacts, not fresh reasoning — so `Low`
effort on a frontier model is the right shape for it. Raise the effort for an
unusually large or high-stakes merge; never drop below Opus 5 for this stage.

**Invoke:** `Skill(skill: "stage-readiness-gate")`

> This is a go/no-go verdict on merging issue `[ISSUE]` in `[REPO]`. Do not
> re-implement, do not re-run the full QA pass, do not broaden scope. Check
> that the gates which were supposed to run actually ran, and that their
> evidence supports the claim being made.
>
> Confirm QA passed with a real criterion matrix and exact commands, not a
> narrative assertion. Confirm provenance is complete and every stage ran under
> its rostered service and model, or its deviation is recorded with a reason —
> an unrecorded substitution is a no-go. Confirm independence held: QA did not
> modify code, and an externally produced diff was re-derived rather than
> accepted on self-report; where one session both implemented and verified, say
> so. Confirm a second opinion ran on any complex-logic diff or its absence is
> justified and its findings resolved. Confirm nothing in the Irreversible
> Decisions table was touched without prior explicit confirmation. Confirm
> `MEMORY.md`/`DECISIONS.md` (or this repo's equivalent) is updated, `docs/api.md`
> reflects any public API change, and `docs/dependencies.md` reflects any new
> vendor with the Section 8 question asked and answered. Confirm every change
> maps to a stated criterion and no public interface breaks without a confirmed
> redirect or shim plan.
>
> Return **GO** with what may be merged and on what evidence, or **NO-GO** with
> each failed check, its blocker class, its owner, and one concrete next action.
> Do not hedge a NO-GO into a conditional GO, and do not issue a GO because the
> remaining work is small. Missing evidence is a NO-GO.

**I run afterward:** `Skill(skill: "session-completion")` once the batch is
done, which audits roster conformance, provenance completeness, and
verification independence across every issue in the run.

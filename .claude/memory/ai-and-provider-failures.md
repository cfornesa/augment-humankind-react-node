# AI and provider failure evidence

Provider failures can be caused by timeout ceilings, proxy behavior, malformed
structured output, authentication, or client/runtime assumptions. Do not infer
the cause from a truncated audit log or friendly UI error; reproduce the
smallest path using the same provider boundary and preserve the real error
category without exposing secrets.

Keep provider calls server-side, validate structured output before preview or
save, bound prompt and response size, and make retry behavior explicit. A
retry is a recovery mechanism, not evidence that the provider will eventually
succeed.

If a renderer, model, or external service is unavailable, preserve authored
state and provide a truthful fallback. Do not silently substitute a provider or
change the output contract.

## Authoring approval and scope

The user confirmed plan → preview → approve for agentic authoring on
2026-09-05. A proposal is bound to its base version and exact changes;
approval must be checked server-side and repeated when the proposal or base
changes. Rejection/cancellation preserves accepted content. Reuse bounded
provider operations, private recoverable drafts and existing version history.
Prompt/model output never grants additional tool, media or publishing authority.

Legacy source refinement is not a universal editable layer graph. Scope initial
agentic targets to explicit template regions/components or source selections;
the target vocabulary remains a PM design proposal. A persistent general graph
requires separate architecture/schema review. Preserve unaffected sonic/camera
settings, generation context and media intent rather than copying form defaults.

Context: [#56](https://github.com/cfornesa/augment-humankind-react-node/issues/56)
owns integrated legacy authoring parity; [#57](https://github.com/cfornesa/augment-humankind-react-node/issues/57)
adds bounded orchestration. Closed #14/#15/#34 remain reusable foundations.

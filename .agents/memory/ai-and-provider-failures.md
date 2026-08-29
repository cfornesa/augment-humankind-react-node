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


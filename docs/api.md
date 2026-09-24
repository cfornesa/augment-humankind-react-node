# API contract notes

Piece writes accept only the supported rendering engines `p5`, `c2`,
`c2_interactive`, `three`, `svg`, and `aframe`. New admin and AI-created pieces
without an engine, or with an unsupported engine, return a 4xx response.

Read surfaces resolve legacy null/custom engine values deterministically from
stored source when possible and expose `engineResolution` with the resolved
engine, status, reason, and candidates. Ambiguous legacy rows remain visible
for admin review and are not silently exported.

`scripts/backfill-piece-engines.mjs --plan` produces a reviewed, reversible
plan. Applying or rolling back a plan requires explicit environment guards and
is never part of application startup or deployment.

# FP-07a / GitHub #30 — feed, search, import, and job handoff

Local implementation and tests cover the issue acceptance surface: feed
formats and aliases, category/page feeds, bounded published-only search,
SSRF-safe feed fetching, idempotent pending imports, moderation and approval,
cron-secret scheduled publishing/refresh, audit records, and bounded failures.

The remaining evidence requires external feed endpoints or deployment cron
execution. No live remote provider was contacted in local tests.

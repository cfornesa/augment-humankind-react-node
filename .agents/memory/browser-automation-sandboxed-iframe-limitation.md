---
name: browser-automation-sandboxed-iframe-limitation
description: This session's own browser-automation tool fails to load a cross-origin script inside a sandboxed opaque-origin iframe targeting localhost, producing a false-negative render failure unrelated to the app.
metadata:
  type: collaboration
---

When QA-ing anything that renders inside `sandbox="allow-scripts"` (no
`allow-same-origin`) `srcDoc` iframes — the piece runtime at
`apps/web/public/piece-runtime/piece-runtime.js` is the concrete case — this
session's primary Browser-pane automation tool can fail to load the runtime's
own `<script src="...">` tag when it targets `http://localhost:<port>`. The
symptom is indistinguishable from a real app bug: the iframe stays in the
`loading` state, then the 10-second client-side timeout fires the
"Interactive artwork unavailable" fallback.

**Why:** found while re-verifying the #74 fix (global-mode p5 pieces never
rendering). The underlying JS fix was correct and verified in isolation
(indirect eval scoping, p5 global-mode boot), but the automation tool's own
sandboxed iframe still showed the fallback. Traced precisely by adding a
diagnostic `onerror` handler to the script tag in an isolated reproduction:
the script load itself failed, only inside the sandboxed opaque-origin
context, only targeting `localhost` — consistent with, but not conclusively
proven to be, Chrome's Private Network Access policy. The same fix rendered
correctly and stably when re-tested with a genuinely different engine (real
Chrome via the Claude-in-Chrome extension) against the identical local dev
server.

**How to apply:** if a QA pass on an isolated-route/runtime-iframe issue shows
a render failure that contradicts a fix that traces cleanly in source, don't
conclude the fix is wrong from the automation tool alone — cross-check with a
second, independent browser engine (Claude-in-Chrome, or ask the user) before
filing a FAIL. This is a tool limitation local to this evidence environment,
not something known to affect real (non-`localhost`) deployments.

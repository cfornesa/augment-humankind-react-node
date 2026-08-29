# Collaboration and verification

Multiple agentic tools may edit the same working tree. Re-read current files,
Git state, tasks, and decisions before relying on an earlier report; a task or
issue marked complete may still exist only on an unmerged branch.

Static parity, source inspection, and mocked browser APIs are useful evidence
but do not prove real runtime behavior. Browser visibility, device permission,
network topology, and production configuration require the corresponding
visible-browser, real-device, or deployment check; record the boundary when it
cannot be exercised.

Keep evidence attached to the task and decision it supports. Do not convert a
passing narrow test into a broad readiness claim, and do not repeat a closed
investigation without new evidence.


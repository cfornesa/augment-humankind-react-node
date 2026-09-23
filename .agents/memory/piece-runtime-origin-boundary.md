# Piece runtime origin boundary

The regular stored-piece runtime has an owner-approved PHP compatibility
exception: it may use `sandbox="allow-scripts allow-same-origin"` so legacy
camera and gesture behavior can render correctly with minimal translation.
This is not a general relaxation of runtime isolation. Custom theme code and
other untrusted projections remain opaque-origin `allow-scripts` frames.

Same-origin access is compatibility plumbing, not authorization. Keep the
piece capability contract, restrictive CSP, no forms/popups/top navigation or
nested frames, explicit permission policy, source-checked messages, bounded
server-validated inputs, no secrets in the frame, and complete media-track
cleanup on every camera lifecycle path.

# Public theme runtime boundary

The visitor React shell may consume persisted copy and theme tokens, but stored
custom CSS, HTML, and JavaScript must remain outside the parent document. Use
an opaque-origin sandboxed iframe with `sandbox="allow-scripts"`, restrictive
CSP, no same-origin permission, no network/form/nested-frame capability, and a
bounded payload. Reject oversized or failed runtimes visibly and keep the
default shell usable. A new security review is required before broadening this
capability.

Applies to: FP-17b / GitHub #50.

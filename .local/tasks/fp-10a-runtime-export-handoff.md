# FP-10a / GitHub #32 — runtime assets and export handoff

The local rewrite resolves attached media references inside the isolated
runtime and complete ZIP exports, rewrites CSS/HTML/JavaScript references with
safe archive paths, enforces sandbox/CSP boundaries, and validates bounded PNG
capture inputs. Automated artifact and API coverage passes.

Hardware-specific canvas/scene capture and browser capability evidence remain
verification boundaries. No external runtime or provider was added.

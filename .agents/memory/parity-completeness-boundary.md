# Parity completeness boundary

API compatibility and a catalogued route handler do not prove user-facing
parity. A preserved PHP route needs an explicit React route classifier,
component, populated/empty/error behavior, and visible browser evidence. The
same applies to workflow and visual contracts: a protected endpoint or generic
form does not establish parity with a dedicated public gallery or admin
console.

For this project, “parity” means full-stack parity by default: preserve the
PHP capability in the React/Node context and preserve the PHP interaction and
visual intent unless an intentional improvement is documented. Functional
route/API coverage and styling/layout resemblance are separate evidence
requirements, and a route is not complete while either side is materially
missing.

The 2026-09-06 audit found three separate work streams: public route/gallery
behavior (#65), public design system plus a local visitor-controlled
light/dark/system preference (#66), and operator-console IA/workflow/visual
parity (#67). Keep these separate so visual work does not mask missing
behavior, and do not claim a route complete from server coverage alone.

The legacy PHP source is the visual/interaction reference. The legacy
application remains read-only, and visual captures must not expose private
admin or production data. Existing theme runtime sandbox, URL, schema, OAuth,
and provider decision gates still apply.

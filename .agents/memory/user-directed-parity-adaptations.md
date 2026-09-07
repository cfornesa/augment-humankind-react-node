# User-directed parity adaptations

The project owner uses “parity” to mean functional parity plus the PHP
application’s visual intent, not literal markup duplication. When the owner
explicitly prefers a React enhancement, preserve it while applying the
requested interaction contract.

Durable examples from the public art surfaces:

- Keep the React collection slideshow, thumbnail chooser, keyboard/arrow
  navigation, and ordered list when they improve the PHP presentation.
- Keep only one visitor light/dark icon in the lower-right corner. `system` is
  an admin-selected initial mode, not a visitor-facing third choice.
- Cards for exhibits, exhibit collections, and intentional site-content
  listings use thumbnails plus bounded supporting text; do not dump full
  descriptions into card grids or narrow text columns.
- Piece detail and embed surfaces should be stage-first. Controls that belong
  to the artwork belong inside the stage or as compact overlays. Avoid
  redundant outer worded controls.
- The ordinary piece page has one Embed action that copies a valid iframe
  snippet, a functional Share action with a copy fallback, and no redundant
  detail/download links that point to the current page or duplicate stage
  controls.
- Embedded and immersive piece routes are artwork-only surfaces; they must not
  render site-content cards, footer chrome, or a redundant “View piece details”
  link unless the owner explicitly requests a transparent in-stage overlay.
- Runtime readiness is proven by an inner scene/canvas and bounded startup
  diagnostics, not by the iframe's generic `load` event, a runtime-started
  message emitted before canvas creation, or HTTP 200 responses from the
  render API and static bundles. A blank artwork frame must become a truthful
  recoverable failure state.
- Public route loading must be truthful and recoverable: a temporary
  Blog-only shell is not evidence that CMS content is absent, and populated
  content must be verified after hydration as well as during loading/error
  states.

These decisions are linked to GitHub #56, #66, #72, #73, #74, #75, and #76.

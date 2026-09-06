# Deterministic rendering

Generated artwork, previews, thumbnails, and exports make a successful save
insufficient evidence that the visual artifact can be reproduced later.

Keep scene data versioned and validated, bound work and payload size, use
explicit seeds where randomness is intentional, and make preview/export
differences observable. Never hide renderer failures behind a plausible
placeholder without preserving the error and fallback reason.

Test cleanup, context loss, slow-load, and repeated mount/unmount behavior for
resource-heavy rendering, not only a happy-path screenshot.


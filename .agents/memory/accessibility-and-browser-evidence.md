# Accessibility and browser evidence

Accessibility is a product requirement: semantic structure, labels, visible
focus, keyboard alternatives, sufficient contrast, reduced-motion behavior,
and screen-reader status must be designed with each feature.

Static tests and a hidden browser tab cannot prove animation, camera, audio,
pointer, or permission behavior. Browser animation frames may be throttled or
frozen when a tab is hidden, so runtime acceptance must use a visible,
foregrounded browser and real-device checks where hardware or permissions are
part of the claim.

When a tool cannot exercise a surface, record the exact verification boundary
and keep the item open instead of converting source parity into acceptance.


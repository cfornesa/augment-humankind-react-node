# Media and runtime lifecycle

The former application exposed camera, microphone, audio, WebGL, and vision
resources across multiple surfaces. Give each resource one clear owner, release
it on unmount or explicit stop, and avoid short-lived controllers attaching
listeners to longer-lived UI elements.

Sensitive capture is opt-in, visibly explained, locally processed by default,
and must degrade to a non-camera experience when permission, hardware, browser,
or secure-context requirements fail.

Test replacement, denial, unmount, and repeated enable/disable sequences. When
a shared runtime survives a view change, retain resource identity and lease
semantics deliberately; otherwise stop tracks and remove listeners.


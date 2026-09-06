# Legacy product contracts

The former app is a behavior reference, not an implementation template. Before
recreating a surface, identify its public URL, roles, content semantics, error
behavior, accessibility expectations, and acceptance evidence from code, tests,
documentation, and observed use.

Existing public URLs are migration inputs: preserve them or provide permanent
redirects after an explicit URL decision. Never delete or rename a route merely
because the React router or Node API uses a cleaner shape.

The former app has unresolved physical acceptance items around hand steering,
mic sequencing, exports, collections, device tilt, and cold-start perception.
These are evidence gaps, not proof that the rewrite should reproduce an
unverified behavior.

